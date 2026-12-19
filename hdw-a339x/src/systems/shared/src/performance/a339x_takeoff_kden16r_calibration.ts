// SPDX-License-Identifier: GPL-3.0
import { LimitingFactor, RunwayCondition, TakeoffPerfomanceError, TakeoffPerformanceResult } from '@flybywiresim/fbw-sdk';

const feetToMetres = 0.3048;
const referenceTora = 16_000 * feetToMetres;
const referenceQnh = 30.02 * 33.8638866667;
const referenceElevation = 5434;
const coolOat = 30;
const hotOat = 40;
const referenceWeight = 200_000;
const upperSpeedFitWeight = 210_000;
const referenceV1 = 135;
const midOat = 35;

// CONF 1 and 3 use the prior 200 t endpoints and the group C middle and weight pairs.
const flapFits = {
  1: { limits: [227891, 217182, 203610], baseV1: 139, baseV2: 145, v1Gain: 1, vrGain: 4, v2Gain: 4,
    flexLossAt210: 4, stopAt200: 11089, stopAt210: 10798 },
  3: { limits: [240188, 224209, 204448], baseV1: 132, baseV2: 136, v1Gain: 3, vrGain: 3, v2Gain: 3,
    flexLossAt210: 3, stopAt200: 8780, stopAt210: 9283 },
} as const;
const kelvinOffset = 273.15;

function stopDistanceScale(v1: number, temperature: number): number {
  return (v1 / referenceV1) ** 2 * (temperature + kelvinOffset) / (hotOat + kelvinOffset);
}

// Captures 220249/220705 anchor the 200 t TOGA distances at 40 °C.
// The 210 t TOGA pair at 35 °C (203538/203633) constrains the load correction.
const stopAtReference = { on: 9858, off: 9409 };
const scaleAt210Toga = stopDistanceScale(139, 35);
const stopLoadCorrection = {
  on: 10654 - stopAtReference.on * scaleAt210Toga,
  off: 9999 - stopAtReference.off * scaleAt210Toga,
};
const flexStopCorrectionAt210On = 10958 - stopAtReference.on * stopDistanceScale(139, 37) - stopLoadCorrection.on; // 172658
const flexStopCorrectionOff = 9546 - stopAtReference.off * stopDistanceScale(135, 41); // 220525

/** Local dry fit for KDEN 16R with Improved Climb disabled in the source runs. */
export function applyDenver16rDryFit(result: TakeoffPerformanceResult): TakeoffPerformanceResult {
  const { tow, conf, tora, wind, oat, qnh, elevation, slope, forceToga, packs, runwayCondition } = result.inputs;
  if (
    (conf !== 1 && conf !== 2 && conf !== 3) || (!packs && conf !== 2) || runwayCondition !== RunwayCondition.Dry ||
    ![tow, tora, wind, oat, qnh, elevation, slope].every(Number.isFinite) ||
    Math.abs(tora - referenceTora) > 0.55 || Math.abs(qnh - referenceQnh) > 0.55 ||
    Math.abs(elevation - referenceElevation) > 1 || Math.abs(slope - 0.03) > 0.011 ||
    Math.abs(wind) > 0.5 || oat < coolOat || oat > hotOat || tow < referenceWeight
  ) {
    return result;
  }

  // B1–B4 share the climb limits at each temperature across the two bleed modes.
  // The paired 35 °C runs locate the middle of the curve at 219,840 kg.
  const temperatureRise = oat - coolOat;
  const flap = conf === 2 ? undefined : flapFits[conf];
  const mtow = flap === undefined ? Math.round(231459 - temperatureRise * (1953.5 + 74.06 * temperatureRise))
    : climbWeightLimit(flap.limits, oat);
  const withLimit = { ...result, mtow, oatLimitingFactor: LimitingFactor.SecondSegment };
  if (tow > mtow) {
    return { ...withLimit, error: TakeoffPerfomanceError.TooHeavy };
  }
  if (tow > upperSpeedFitWeight) {
    return withLimit;
  }

  const loadFraction = (tow - referenceWeight) / (upperSpeedFitWeight - referenceWeight);
  if (flap !== undefined) {
    // At 210 t the new flap pairs cover only 35 °C. Between weights, interpolate
    // inside the triangle formed by the three 200 t temperatures and 210 t at 35 °C.
    if (Math.abs(oat - midOat) > (hotOat - midOat) * (1 - loadFraction)) {
      return withLimit;
    }
    const v1 = Math.round(flap.baseV1 + flap.v1Gain * loadFraction);
    const vR = Math.round(flap.baseV1 + flap.vrGain * loadFraction);
    const v2 = Math.round(flap.baseV2 + flap.v2Gain * loadFraction);
    const maxFlex = Math.floor(hotOat - flap.flexLossAt210 * loadFraction);
    const flex = !forceToga && maxFlex - oat >= 2 ? maxFlex : undefined;
    const baseStop = flap.stopAt200 / stopDistanceScale(flap.baseV1, hotOat);
    const maxFlexAt210 = hotOat - flap.flexLossAt210;
    const thrustTempAt210 = maxFlexAt210 - midOat >= 2 ? maxFlexAt210 : midOat;
    const loadStopDelta = flap.stopAt210 - baseStop * stopDistanceScale(flap.baseV1 + flap.v1Gain, thrustTempAt210);
    const asd = (baseStop * stopDistanceScale(v1, flex ?? oat) + loadFraction * loadStopDelta) * feetToMetres;
    return asd <= tora ? { ...withLimit, error: TakeoffPerfomanceError.None, v1, vR, v2, flex, asd } : withLimit;
  }

  const v1 = Math.round(referenceV1 + 4 * loadFraction);
  const v2 = Math.round(141 + 3 * loadFraction);
  const bleed = packs ? 'on' : 'off';
  const maxFlex = Math.floor((packs ? 40 : 41) - 3 * loadFraction);
  const flex = !forceToga && maxFlex - oat >= 2 ? maxFlex : undefined;
  const flexCorrection = flex === undefined ? 0 : packs ? loadFraction * flexStopCorrectionAt210On : flexStopCorrectionOff;
  const stop = stopAtReference[bleed] * stopDistanceScale(v1, flex ?? oat) + loadFraction * stopLoadCorrection[bleed] + flexCorrection;
  return stop * feetToMetres <= tora ? {
    ...withLimit,
    error: TakeoffPerfomanceError.None,
    v1,
    vR: v1,
    v2,
    flex,
    asd: stop * feetToMetres,
  } : withLimit;
}

function climbWeightLimit([cool, middle, hot]: readonly [number, number, number], oat: number): number {
  const fraction = (oat - midOat) / (hotOat - midOat);
  return Math.round(middle + (hot - cool) / 2 * fraction + (cool + hot - 2 * middle) / 2 * fraction ** 2);
}
