// SPDX-License-Identifier: GPL-3.0
import {
  LimitingFactor,
  RunwayCondition,
  TakeoffAntiIceSetting,
  TakeoffPerfomanceError,
  TakeoffPerformanceResult,
} from '@flybywiresim/fbw-sdk';
import { chartStructuralLimitKg, estimateDryRunwayChartLimit } from './a339x_takeoff_runway_calibration';

const feetToMetres = 0.3048;
const shortRunway = 10_000 * feetToMetres;
const longRunway = 10_794 * feetToMetres;
const crossedRunway = 10_250 * feetToMetres;
const lightWeight = 226_395;
const crossedWeight = 238_000;
const heavyWeight = 240_000;
const coldOat = -3;
const warmOat = 30;
const referencePressureAltitude = pressureAltitudeAt(17, 1011);
const pressureRange = pressureAltitudeAt(17, 1000) - referencePressureAltitude;
const referenceHeadwind = 8;
const flexCeiling = 47;
const minimumFlex = 30;
// Cold TOGA captures 205351 and 205651 have the same TORA and V1.
// The corresponding shorter-runway pair is 205559 and 205629.
const togaStopWindExponent = 1.94;

const fieldLimitLengthMetres = {
  atReference: 2824.6,
  runwaySlopeAt10KtTailwind: 2.084,
  runwaySlopeAt5KtTailwind: 1.181,
  windCreditMetresFrom10To5KtTailwind: 383.4,
  furtherHeadwindCreditMetresPerKt: 20,
  warmLossMetres: 208.0,
  pressureLossMetresPerFootAt10KtTailwind: 0.2175,
  pressureLossMetresAt5KtTailwind: 52.1, // 224305 / 224320 and 220119 / 224326
};

// Accelerate-stop reference points at the captured FLEX settings, normalized by
// decision ground speed. Use the same curve as FLEX, wind, pressure and weight vary.
const flexStopPoints = [
  { flex: 32, v1: 147, wind: -10, stop: 10184 }, // 220051
  { flex: 34, v1: 147, wind: -10, stop: 10185 }, // 214420
  { flex: 41, v1: 148, wind: -5, stop: 9699 }, // 214445
  { flex: 44, v1: 148, wind: -5, stop: 10061 }, // 220119
  { flex: flexCeiling, v1: 149, wind: referenceHeadwind, stop: 9960 }, // 210937
].map(({ flex, v1, wind, stop }) => ({
  flex,
  stopPerGroundSpeedSquared: stop / groundSpeed(v1, flex, referencePressureAltitude, wind) ** 2,
}));

// 223141/223129 vs the corresponding dry controls, and 224345 vs 224320.
const wetFieldLengthLossMetres = { short: 65.0, long: 4.7, lowPressureLong: 37.9 };

function clampFraction(fraction: number): number {
  return Math.min(1, Math.max(0, fraction));
}

function blend(low: number, high: number, fraction: number): number {
  return low + (high - low) * fraction;
}

function pressureAltitudeAt(elevation: number, qnh: number): number {
  return elevation + 145442.15 * (1 - (qnh / 1013.25) ** 0.190263);
}

function groundSpeed(cas: number, temperature: number, pressureAltitude: number, headwind: number): number {
  const pressureRatio = (1 - 0.00000687535 * pressureAltitude) ** 5.25588;
  const densityRatio = pressureRatio * 288.15 / (temperature + 273.15);
  return cas / Math.sqrt(densityRatio) - headwind;
}

/**
 * Local low-altitude CONF 1+F fit for the simulator. The captures supply a
 * combined field limit. The wet fit uses the crossed conditions around 12 °C.
 */
export function applyEkch04rConf1Fit(result: TakeoffPerformanceResult): TakeoffPerformanceResult {
  const { inputs } = result;
  const { tow, tora, wind, oat } = inputs;
  const wet = inputs.runwayCondition === RunwayCondition.Wet;
  if (
    inputs.conf !== 1 || (!wet && inputs.runwayCondition !== RunwayCondition.Dry) ||
    !inputs.packs || !inputs.forwardCg || inputs.antiIce !== TakeoffAntiIceSetting.Off || inputs.lineupAngle !== 0 ||
    ![tow, tora, wind, oat, inputs.qnh, inputs.elevation, inputs.slope].every(Number.isFinite) ||
    tow < lightWeight || inputs.elevation < 15 || inputs.elevation > 18 ||
    inputs.slope < -0.06 || inputs.slope > 0.01 ||
    tora < shortRunway - 0.55 || tora > longRunway + 0.55 ||
    oat < coldOat || oat > warmOat || wind < -10 || wind > referenceHeadwind ||
    (wet && (tora > crossedRunway + 0.55 || oat !== 12 || wind < -7 || wind > -5 || inputs.qnh < 999.45 || inputs.qnh > 1011.55))
  ) {
    return result;
  }

  const pressureAltitude = pressureAltitudeAt(inputs.elevation, inputs.qnh);
  if (!Number.isFinite(pressureAltitude) || pressureAltitude < 0 || pressureAltitude > 400) {
    return result;
  }

  const length = Math.min(wet ? crossedRunway : longRunway, Math.max(shortRunway, tora));
  const lengthFromReference = length - crossedRunway;
  const pressureFromReference = pressureAltitude - referencePressureAltitude;
  const pressureFraction = pressureFromReference / pressureRange;
  const tailwindRelief = Math.min(1, (wind + 10) / 5);
  const warmerFraction = Math.min(1, (oat - coldOat) / 15);
  const shortLengthFraction = clampFraction((length - shortRunway) / (crossedRunway - shortRunway));
  const wetFieldPenalty = wet ? blend(wetFieldLengthLossMetres.short, wetFieldLengthLossMetres.long, shortLengthFraction)
    + (wetFieldLengthLossMetres.lowPressureLong - wetFieldLengthLossMetres.long) * pressureFraction : 0;
  const pressureLossPerFoot = blend(fieldLimitLengthMetres.pressureLossMetresPerFootAt10KtTailwind,
    fieldLimitLengthMetres.pressureLossMetresAt5KtTailwind / pressureRange, tailwindRelief);
  // Cold tailwind runs set the reference and the initial runway slope. Runs 11
  // and 12 and A1–A4 identify the warm, weaker-tailwind and pressure response.
  // A1 is only a lower bound because the result is capped at structural MTOW.
  const lengthAtSeaLevel = fieldLimitLengthMetres.atReference
    + lengthFromReference * blend(fieldLimitLengthMetres.runwaySlopeAt10KtTailwind, fieldLimitLengthMetres.runwaySlopeAt5KtTailwind, tailwindRelief)
    + tailwindRelief * fieldLimitLengthMetres.windCreditMetresFrom10To5KtTailwind
    + Math.max(0, wind + 5) * fieldLimitLengthMetres.furtherHeadwindCreditMetresPerKt
    - warmerFraction * fieldLimitLengthMetres.warmLossMetres
    - pressureFromReference * pressureLossPerFoot - wetFieldPenalty;
  const limit = estimateDryRunwayChartLimit(lengthAtSeaLevel, 0, Math.max(15, oat));
  if (!('weightKg' in limit)) {
    return result;
  }

  const mtow = Math.round(limit.weightKg);
  const withLimit: TakeoffPerformanceResult = {
    ...result,
    params: {
      ...result.params,
      pressureAlt: pressureAltitude,
      isaTemp: 15 - pressureAltitude * 0.0019812,
    },
    mtow,
    ...(mtow < chartStructuralLimitKg ? { oatLimitingFactor: LimitingFactor.Runway } : {}),
  };
  if (tow > mtow) {
    return { ...withLimit, error: TakeoffPerfomanceError.TooHeavy };
  }
  if (tow > (wet ? crossedWeight : heavyWeight)) {
    return withLimit;
  }

  const loading = (tow - lightWeight) / (heavyWeight - lightWeight);
  const crossedLoading = (tow - lightWeight) / (crossedWeight - lightWeight);
  const ambientFraction = (oat - coldOat) / (warmOat - coldOat);
  // Blend the A2–A5 mass/length and mass/pressure effects around their measured
  // tailwind and runway lengths, retaining the existing dry response at the other anchors.
  const crossedInfluence = wet ? 1 : (1 - clampFraction(Math.abs(wind + 5) / 5))
    * (1 - clampFraction(lengthFromReference / (longRunway - crossedRunway)));
  const crossedTempLoss = blend(15, 12, shortLengthFraction) * crossedLoading
    + blend(2, 3, crossedLoading) * pressureFraction;
  const wetTempLoss = wet ? shortLengthFraction + 4 * (1 - shortLengthFraction) * crossedLoading
    + crossedLoading * pressureFraction : 0;
  const temperatureLoss = blend(6 * loading + 0.0092 * pressureFromReference, crossedTempLoss, crossedInfluence) + wetTempLoss;
  const crossedMassInfluence = crossedInfluence * crossedLoading;
  // The cold 10 kt tailwind captures bracket the first viable FLEX setting.
  // The 5 kt tailwind and 8 kt headwind captures set the other length responses.
  const lengthFraction = (length - shortRunway) / (longRunway - shortRunway);
  const metresFromShortRunway = length - shortRunway;
  const coldTailwindFlex = 19 + Math.min(metresFromShortRunway / (250 * feetToMetres), 1) * 13
    + Math.max(0, lengthFromReference) / (544 * feetToMetres) * 9;
  const weakerTailwindFlex = 41 + Math.min(metresFromShortRunway / (250 * feetToMetres), 1) * 3
    + Math.max(0, lengthFromReference) / (544 * feetToMetres) * 3;
  const fieldTemp = wind <= -5
    ? blend(coldTailwindFlex, weakerTailwindFlex, tailwindRelief)
    : blend(weakerTailwindFlex, blend(45, flexCeiling, lengthFraction), (wind + 5) / 13);
  // The EFB accepts rounded pressure values in hPa or inHg.
  const assumedTemp = Math.min(flexCeiling, Math.floor(fieldTemp - temperatureLoss + 0.15));
  if (!inputs.forceToga) {
    for (let flex = assumedTemp; flex >= minimumFlex && flex > oat; flex--) {
      const solution = wet
        ? wetSpeedsAndStop(loading, crossedLoading, shortLengthFraction, pressureAltitude, oat, wind, flex)
        : flexSpeedsAndStop(loading, pressureAltitude, wind, flex, crossedMassInfluence,
          crossedInfluence * clampFraction(1 - crossedLoading) * pressureFraction);
      if (solution.asd <= tora) {
        return { ...withLimit, ...solution, error: TakeoffPerfomanceError.None };
      }
    }
  }

  const toga = wet
    ? wetSpeedsAndStop(loading, crossedLoading, shortLengthFraction, pressureAltitude, oat, wind)
    : togaSpeedsAndStop(loading, ambientFraction, pressureAltitude, oat, wind, crossedMassInfluence * pressureFraction);
  return toga.asd <= tora ? { ...withLimit, ...toga, error: TakeoffPerfomanceError.None } : withLimit;
}

type TakeoffSolution = Pick<TakeoffPerformanceResult, 'v1' | 'vR' | 'v2' | 'asd' | 'flex'> & { asd: number };

function flexStopCoefficient(flex: number): number {
  const upperIndex = flexStopPoints.findIndex((point) => point.flex >= flex);
  const low = flexStopPoints[Math.max(0, upperIndex - 1)];
  const high = flexStopPoints[upperIndex];
  return low === high ? low.stopPerGroundSpeedSquared
    : blend(low.stopPerGroundSpeedSquared, high.stopPerGroundSpeedSquared, (flex - low.flex) / (high.flex - low.flex));
}

const crossedHeavyLoading = (crossedWeight - lightWeight) / (heavyWeight - lightWeight);
// A3 and A5 measure the dry FLEX stopping response at higher mass and lower pressure.
const crossedHeavyStopFactor = 9717 / (flexStopCoefficient(32)
  * groundSpeed(147, 32, referencePressureAltitude, -5) ** 2 * blend(1, 7537 / 7389, crossedHeavyLoading));
const crossedLowPressureStopFactor = 9932 / (flexStopCoefficient(42)
  * groundSpeed(148, 42, referencePressureAltitude + pressureRange, -5) ** 2);

function flexSpeedsAndStop(
  loading: number,
  pressureAltitude: number,
  headwind: number,
  flex: number,
  crossedMassInfluence: number,
  crossedPressureInfluence: number,
): TakeoffSolution {
  const lowerFlexFraction = clampFraction((flex - 34) / 10);
  const highFlexFraction = Math.max(0, (flex - 44) / 3);
  const vR = Math.round(149 + 6 * loading + 2 * lowerFlexFraction + 2 * highFlexFraction);
  const v2 = Math.round(154 + 5 * loading + 5 * highFlexFraction);
  const v1 = Math.min(vR, Math.round(147 + 4 * loading + lowerFlexFraction + highFlexFraction - 4 * crossedHeavyLoading * crossedMassInfluence));

  const decisionSpeed = groundSpeed(v1, flex, pressureAltitude, headwind);
  const asd = flexStopCoefficient(flex) * decisionSpeed ** 2 * feetToMetres * blend(1, 7537 / 7389, loading)
    * blend(1, crossedHeavyStopFactor, crossedMassInfluence) * blend(1, crossedLowPressureStopFactor, crossedPressureInfluence);
  return { v1, vR, v2, asd, flex };
}

// Coefficients from the wet light short/long pair and crossed wet heavy B1–B3.
const wetFlexStopShort = 9950 / groundSpeed(138, 41, referencePressureAltitude, -5) ** 2;
const wetFlexStopLong = 10115 / groundSpeed(139, 43, referencePressureAltitude, -5) ** 2;
const wetFlexStopHeavy = 10146 / groundSpeed(140, 31, referencePressureAltitude, -5) ** 2;
const wetTogaStopShort = 9971 / groundSpeed(142, 12, referencePressureAltitude, -5) ** 2;
const wetTogaStopLong = 10221 / groundSpeed(143, 12, referencePressureAltitude + pressureRange, -5) ** 2;

function wetSpeedsAndStop(
  loading: number,
  crossedLoading: number,
  lengthFraction: number,
  pressureAltitude: number,
  oat: number,
  headwind: number,
  flex?: number,
): TakeoffSolution {
  const lowerFlexFraction = flex === undefined ? 0 : clampFraction((flex - 34) / 10);
  const vR = Math.round(149 + 6 * loading + 2 * lowerFlexFraction);
  const v2 = Math.round(154 + 5 * loading);
  const v1 = Math.min(vR, Math.round(138 + lengthFraction + (flex === undefined ? 4 : 1) * crossedLoading));
  const stopCoefficient = flex === undefined
    ? blend(wetTogaStopShort, wetTogaStopLong, lengthFraction)
    : blend(wetFlexStopShort, wetFlexStopLong, lengthFraction) + (wetFlexStopHeavy - wetFlexStopLong) * crossedLoading;
  const asd = stopCoefficient * groundSpeed(v1, flex ?? oat, pressureAltitude, headwind) ** 2 * feetToMetres;
  return { v1, vR, v2, asd, flex };
}

function togaSpeedsAndStop(
  loading: number,
  ambientFraction: number,
  pressureAltitude: number,
  oat: number,
  headwind: number,
  crossedPressureInfluence: number,
): TakeoffSolution {
  const vR = Math.round(149 + 6 * loading);
  const v2 = Math.round(154 + 5 * loading);
  const v1 = Math.min(vR, Math.round(149 + 4 * loading - (3 + 4 * loading) * ambientFraction - crossedPressureInfluence));

  // The four TOGA corners give the load and temperature response independently.
  const refSpeed = groundSpeed(149, coldOat, referencePressureAltitude, referenceHeadwind);
  const decisionSpeed = groundSpeed(v1, oat, pressureAltitude, headwind);
  const baseStopFeet = blend(blend(7389, 7537, loading), blend(7275, 7660, loading), ambientFraction);
  const windAtReference = groundSpeed(v1, oat, pressureAltitude, referenceHeadwind);
  const windCorrection = (decisionSpeed / windAtReference) ** (togaStopWindExponent - 2);
  const asd = baseStopFeet * feetToMetres * (decisionSpeed / refSpeed) ** 2 * windCorrection;
  return { v1, vR, v2, asd };
}
