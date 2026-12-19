// SPDX-License-Identifier: GPL-3.0
import {
  baseCoefficients as base,
  distanceCoefficients as regional,
  equations,
  improvedClimbSpeeds,
  normalSpeeds,
  SpeedFit,
  weatherCoefficients as weather,
} from './a339x_takeoff_model_data';

export const feetToMetres = 0.3048;
const groundRollFraction = 0.86;
const lineupMetres = { 0: 0, 90: 20.5, 180: 41 };

type Speeds = [v1: number, vr: number, v2: number];
type Flap = 1 | 2 | 3;
type Features = Record<string, number>;
type Status = 'ok' | 'invalid' | 'altitude' | 'wind' | 'weight' | 'distance';

interface RunwayDistances {
  tora: number;
  toda: number;
  asda: number;
}

export interface A339TakeoffInput extends RunwayDistances {
  weight: number;
  cg: number;
  flap: number;
  lineup: 0 | 90 | 180;
  elevation: number;
  slope: number;
  headwind: number;
  crosswind: number;
  temperature: number;
  qnh: number;
  surface: string;
  packs: 'Auto' | 'On' | 'Off';
  antiIce: 0 | 1 | 2;
  flexAllowed: boolean;
  improvedClimb: boolean;
}

interface Surface {
  wet: number;
  goFactor: number;
  stopFactor: number;
  massFactor: number;
  v1Reduction: number;
  flexAllowed: boolean;
  crosswind: number;
}

const surfaces: Record<string, Surface> = {
  Dry: { wet: 0, goFactor: 1, stopFactor: 1, massFactor: 1, v1Reduction: 0, flexAllowed: true, crosswind: 38 },
  Wet: { wet: 1, goFactor: 1, stopFactor: 1, massFactor: 1, v1Reduction: 0, flexAllowed: true, crosswind: 32 },
  Contaminated6mmWater: { wet: 1, goFactor: 1.10, stopFactor: 1.25, massFactor: 0.94, v1Reduction: 3, flexAllowed: false, crosswind: 22 },
  Contaminated13mmWater: { wet: 1, goFactor: 1.21, stopFactor: 1.44, massFactor: 0.88, v1Reduction: 5, flexAllowed: false, crosswind: 18 },
  Contaminated6mmSlush: { wet: 1, goFactor: 1.13, stopFactor: 1.30, massFactor: 0.92, v1Reduction: 4, flexAllowed: false, crosswind: 20 },
  Contaminated13mmSlush: { wet: 1, goFactor: 1.27, stopFactor: 1.52, massFactor: 0.85, v1Reduction: 6, flexAllowed: false, crosswind: 16 },
  ContaminatedCompactedSnow: { wet: 1, goFactor: 1.04, stopFactor: 1.31, massFactor: 0.94, v1Reduction: 3, flexAllowed: false, crosswind: 22 },
  Contaminated5mmWetSnow: { wet: 1, goFactor: 1.08, stopFactor: 1.24, massFactor: 0.95, v1Reduction: 3, flexAllowed: false, crosswind: 21 },
  Contaminated15mmWetSnow: { wet: 1, goFactor: 1.17, stopFactor: 1.39, massFactor: 0.89, v1Reduction: 5, flexAllowed: false, crosswind: 19 },
  Contaminated30mmWetSnow: { wet: 1, goFactor: 1.26, stopFactor: 1.53, massFactor: 0.84, v1Reduction: 7, flexAllowed: false, crosswind: 17 },
  Contaminated10mmDrySnow: { wet: 1, goFactor: 1.07, stopFactor: 1.22, massFactor: 0.95, v1Reduction: 3, flexAllowed: false, crosswind: 22 },
  Contaminated100mmDrySnow: { wet: 1, goFactor: 1.30, stopFactor: 1.55, massFactor: 0.83, v1Reduction: 7, flexAllowed: false, crosswind: 16 },
};

interface Candidate {
  status: 'ok' | 'weight' | 'distance';
  flap: Flap;
  packsOn: boolean;
  speeds: Speeds;
  flex: number;
  takeoff: number;
  stop: number;
  limit: number;
  score: number;
}

export interface A339TakeoffEstimate {
  status: Status;
  available: RunwayDistances;
  pressureAltitude: number;
  isa: number;
  thrustReference: number;
  crosswindLimit: number;
  provisionalSurface: boolean;
  candidate?: Candidate;
}

interface Conditions {
  input: A339TakeoffInput;
  surface: Surface;
  available: RunwayDistances;
  shortest: number;
  pa: number;
  isa: number;
  flatRated: number;
  flatAllowance: number;
  sqrtDensity: number;
  windCredit: number;
  pressureCorrection: number;
}

const sum = (coefficients: Features, terms: Features): number =>
  Object.entries(coefficients).reduce((total, [key, coefficient]) => total + coefficient * terms[key], 0);
const ramp = (value: number): number => Math.max(0, Math.min(1, value));

export const a339CrosswindLimit = (surface: string): number => surfaces[surface]?.crosswind ?? 0;

export function a339AdjustedDistance(distance: number, lineup: A339TakeoffInput['lineup']): number {
  return Math.max(0, distance - lineupMetres[lineup]);
}

function speedResiduals(fit: SpeedFit, x: number[]): Speeds {
  const [mass, altitude, temperature, distance, wind, flap2, flap3, wet] = x;
  const reserve = Math.max(0, 0.28 + 0.9 * distance - 0.60 * mass + 0.24 * wind - 0.16 * wet - 0.20 * altitude - 0.12 * temperature);
  const trend = [
    1, ...x, reserve, flap3 * reserve, flap2 * reserve, wet * reserve, altitude * reserve,
    flap3 * wet, flap2 * wet, altitude * flap2, altitude * flap3, wet * wind, wet * Math.max(0, -wind), altitude * temperature,
  ];
  const predicted: Speeds = [0, 0, 0];
  for (const [i, term] of trend.entries()) {
    for (let k = 0; k < 3; k++) predicted[k] += fit.trend[i][k] * term;
  }
  for (const point of fit.points) {
    const separation = x.reduce((total, value, i) => total + ((point.x[i] - value) * fit.scale[i]) ** 2, 0);
    const influence = Math.exp(-separation / (2 * fit.sigma ** 2));
    for (let k = 0; k < 3; k++) predicted[k] += influence * point.alpha[k];
  }
  return predicted;
}

function flexFromDistance(available: number, distance: number, slope: number, flatAllowance: number): number {
  const active = (20 * Math.log(Math.max(0.03, available / Math.max(1, distance)))) / Math.max(0.045, slope);
  const subFlat = base.subFlatFlexFraction;
  return active <= flatAllowance * subFlat ? active / subFlat : active + (1 - subFlat) * flatAllowance;
}

function makeCandidate(c: Conditions, flap: Flap, climbOption: number): Candidate {
  const { input, surface, available, shortest, pa, isa, flatRated, flatAllowance, sqrtDensity, windCredit, pressureCorrection } = c;
  const { weight, cg, temperature, headwind } = input;
  const flap2 = Number(flap === 2);
  const flap3 = Number(flap === 3);
  const wet = surface.wet;
  const disa = (temperature - isa) / 20;
  const mass10 = (Math.sqrt(weight / base.refWeight) - 1) * 145;
  const head = headwind / 10;
  const tail = Math.max(0, -head);
  const terms: Features = {
    base: 1,
    flap2,
    flap3,
    mass10,
    flexMass: mass10 / 10,
    logMass: Math.log(weight / base.refWeight),
    pa,
    disa,
    warm: Math.max(0, (20 * disa - 24) / 10),
    hotAir: Math.max(0, (temperature - 30) / 10),
    wet,
    short: Math.max(0, (12000 * (weight / 226395) ** 1.2 - Math.min(available.tora, available.asda)) / 2000),
    wetTail: wet * tail,
    head,
    slope: input.slope,
    off: 0,
    ai: input.antiIce,
    ic: 0,
    flex: 0,
    logField: Math.log(Math.max(1, Math.min(available.toda, available.tora / groundRollFraction, available.asda / (1 + 0.045 * wet))) / 11000),
  };
  const climbWithPacks = 1000 * sum(equations.climb, terms);
  const fieldWithPacks = base.refWeight * Math.exp(sum(equations.field, terms)) * surface.massFactor;
  terms.off = Number(input.packs === 'Off' || (input.packs === 'Auto' && weight > Math.min(climbWithPacks, fieldWithPacks)));

  const minV1 = Math.max(107, 121 - 0.58 * Math.max(0, pa) + 0.4 * wet);
  const cgAdjustment = (25 - cg) * base.cgSpeedPerMac;
  const baseVr = Math.max(minV1 + 2, 130 + 2 * flap3 - 0.55 * Math.max(0, pa), sum(equations.vr, terms) + cgAdjustment);
  const baseV2 = Math.max(baseVr + 3, 139 - 0.60 * Math.max(0, pa), sum(equations.v2, terms) + 0.5 * cgAdjustment);
  const baseGap = Math.max(0, sum(equations.gap, terms) + surface.v1Reduction);
  const prior: Speeds = [baseVr - baseGap, baseVr, baseV2];
  const speedInputs = [mass10 / 10, pa / 2.5, (temperature - 20) / 15, (shortest - 11000) / 2000, head, flap2, flap3, wet, Number(input.flexAllowed)];
  const normal = surface.flexAllowed ? speedResiduals(normalSpeeds, speedInputs) : [0, 0, 0];
  const highWet = Number(input.surface === 'Wet') * flap3 *
    ramp((pa - regional.dAltitude) / Math.max(0.1, regional.qAltitude - regional.dAltitude - regional.dAltitudeSpan));
  const uphillDry = Number(input.surface === 'Dry') * flap2 * Math.max(0, Math.min(
    1, (input.slope - regional.lControlSlope) / (regional.lRunwaySlope - regional.lControlSlope),
    pa / (0.8 * regional.lAltitude), (regional.dAltitude - pa) / (regional.dAltitude - 1.25 * regional.lAltitude),
  ));
  const climbFraction = surface.flexAllowed ? climbOption * (input.flexAllowed ? 1 : 1 - highWet) : 0;
  const improved = climbFraction > 0 ? speedResiduals(improvedClimbSpeeds, speedInputs) : normal;
  const speed = prior.map((value, i) => value + (1 - climbFraction) * normal[i] + climbFraction * improved[i]);
  const climbBoost = Math.max(0, speed[1] - (baseVr + normal[1]));
  const climbUsed = Math.max(climbBoost, speed[0] - (prior[0] + normal[0])) >= 1.5;
  terms.ic = Number(climbUsed);

  const highWetSpeed = highWet * (climbUsed ? regional.qImprovedVr : regional.qNormalVr);
  const vr = Math.round(Math.max(minV1 + 2, speed[1] + highWetSpeed));
  const v2 = Math.round(Math.max(vr + 3 - highWet * (3 - regional.qMinimumV2Gap), speed[2] + highWetSpeed));
  const uphillMass = (weight - regional.lRefMass) / 20000;
  const uphillDecision = climbUsed
    ? regional.lImprovedV1 + regional.lImprovedV1Mass * uphillMass + regional.lImprovedV1Wind * (head - 1)
    : Math.min(regional.lNormalV1, regional.lNormalV1Base + regional.lNormalV1Mass * uphillMass);
  const wetToga = input.surface === 'Wet' && !input.flexAllowed && !input.improvedClimb;
  const wetStop = wetToga ? Math.max(0, 1 - Math.max(0, input.elevation) / weather.referenceElevation) *
    (weather.wetStopLog + weather.wetTailLogPerTen * tail) : 0;
  const dryStop = uphillDry * Math.max(0, regional.lStopOffset + regional.lStopMass * uphillMass + regional.lStopImproved * terms.ic);
  const goSlope = equations.go.flex + highWet * (1 - terms.ic) * regional.qGoFlexSlope;
  const stopSlope = equations.stop.flex + highWet * (1 - terms.ic) * regional.qStopFlexSlope;
  const goLog = sum(equations.go, terms) + weather.pressureGoLog * pressureCorrection + uphillDry * regional.lGoOffset +
    highWet * (climbUsed ? regional.qGoImproved : regional.qGoNormal);
  const stopLog = sum(equations.stop, terms) + weather.pressureStopLog * pressureCorrection + wetStop + dryStop +
    highWet * (climbUsed ? regional.qStopImproved : regional.qStopNormal);

  const stopScale = (flex: number): number => Math.exp(stopLog + stopSlope * flex) * surface.stopFactor;
  const windAdjustedGroundspeed = (speedKt: number): number => Math.max(35, speedKt / sqrtDensity - windCredit);
  const stopCapacity = (flex: number, reserve = 0): number => Math.max(
    minV1, Math.floor((145 * Math.sqrt(Math.max(0, (available.asda - reserve) / stopScale(flex))) + windCredit) * sqrtDensity),
  );
  const target = (1 - uphillDry) * speed[0] + highWet * (1 - terms.ic) * regional.qNormalVr + uphillDry * uphillDecision;
  const normalTarget = wetToga ? Math.max(target, stopCapacity(0, weather.wetDecisionReserveFt)) : target;
  const v1Target = Math.round(Math.max(minV1, Math.min(vr, normalTarget)));
  const atThrust = (flex: number) => {
    const v1 = Math.min(v1Target, stopCapacity(flex));
    const takeoff = Math.exp(goLog + goSlope * flex) * (windAdjustedGroundspeed(vr) / 145) ** 2 *
      surface.goFactor * (1 + 0.004 * Math.max(0, v1Target - v1));
    const stop = stopScale(flex) * (windAdjustedGroundspeed(v1) / 145) ** 2;
    return { v1, takeoff, stop };
  };
  const toga = atThrust(0);

  const field = base.refWeight * Math.exp(sum(equations.field, terms)) * surface.massFactor;
  const climb = Math.max(0, 1000 * sum(equations.climb, terms) + climbBoost * base.icClimbKgPerKt);
  const rejectGroundspeed = Math.max(35, toga.v1 / sqrtDensity - headwind);
  const energy = Math.max(1, 0.5 * weight * (rejectGroundspeed * 0.514444) ** 2 / 1000000);
  const brake = weight * Math.sqrt(base.energyMJ / energy);
  const tire = weight * (base.tireKt / Math.max(35, baseVr / sqrtDensity - headwind)) ** 2;
  const mainLimit = Math.min(base.maxWeight, field, climb, brake, tire);

  const wetAltitudeWeight = Math.max(0, 1 - Math.max(0, Math.abs(pa - regional.dAltitude) - regional.dAltitudeSpan) /
    (regional.qAltitude - regional.dAltitude));
  const wetRunwayWeight = ramp((regional.dLongRunway - shortest) / (regional.dLongRunway - regional.dUpperFitLength));
  const shortWet = Number(input.surface === 'Wet') * flap2 * wetAltitudeWeight * wetRunwayWeight;
  const shortWetTemp = temperature - regional.dOat + 1.9812 * (pa - regional.dAltitude);
  const wetField = (input.improvedClimb ? regional.dFieldImproved : regional.dFieldNormal) +
    regional.dFieldLength * (shortest - regional.dRefLength) / 1000 +
    regional.dFieldWind * (headwind - regional.dHead) / 10 + regional.dFieldTemp * shortWetTemp;
  const wetClimb = input.improvedClimb ? base.maxWeight : regional.dClimbAnchor + regional.dClimbSlope * shortWetTemp;
  const limit = Math.floor(Math.max(0, mainLimit - shortWet * Math.max(0, mainLimit - Math.min(wetField, wetClimb))));

  const generalFlex = sum(equations.flex, terms) - wet + highWet * (climbUsed ? regional.qImprovedTemp : regional.qNormalTemp);
  const dryFlex = regional.lFlexBase + regional.lFlexMass * uphillMass + terms.ic *
    (regional.lFlexClimb + regional.lFlexHead * Math.max(0, head));
  const flexCeiling = Math.min(base.observedFlexCap, isa + base.maxFlex, generalFlex - uphillDry * Math.max(0, generalFlex - dryFlex));
  const climbTempRate = Math.max(750, -1000 * equations.climb.disa / 20 - (terms.warm > 0 ? 1000 * equations.climb.warm / 10 : 0));
  const flexDelta = Math.max(0, Math.min(
    flexCeiling - temperature,
    flexFromDistance(available.toda, toga.takeoff, goSlope, flatAllowance),
    flexFromDistance(available.tora, toga.takeoff * groundRollFraction, goSlope, flatAllowance),
    // ASDA is enforced by the V1 capacity and by the final runway checks at each candidate thrust.
    (climb - weight) / climbTempRate,
  ));
  const fitsRunway = (takeoff: number, stop: number): boolean =>
    takeoff <= available.toda && takeoff * groundRollFraction <= available.tora && stop <= available.asda;
  let flex = 0;
  let selected = toga;
  if (input.flexAllowed && surface.flexAllowed && weight <= limit) {
    const proposed = Math.floor(temperature + flexDelta + 1e-9);
    const minimum = Math.round(base.minFlex + highWet * (regional.qMinFlex - base.minFlex));
    for (const t of [proposed, Math.max(0, proposed - 2)]) {
      if (t < minimum || t - temperature < 2) continue;
      const active = (base.subFlatFlexFraction * Math.max(0, t - temperature) +
        (1 - base.subFlatFlexFraction) * Math.max(0, t - Math.max(temperature, flatRated))) / 20;
      const option = atThrust(active);
      if (fitsRunway(option.takeoff, option.stop)) {
        selected = option;
        flex = t;
        break;
      }
    }
  }

  const status = weight > limit ? 'weight' : fitsRunway(selected.takeoff, selected.stop) ? 'ok' : 'distance';
  const score = (status === 'ok' ? 1e9 + flex * 1e4 + climbOption * 1e6 + limit / 100 : limit) - flap / 100 - climbOption / 1000;
  return { status, flap, packsOn: !terms.off, speeds: [selected.v1, vr, v2], flex, takeoff: selected.takeoff, stop: selected.stop, limit, score };
}

export function calculateA339Takeoff(input: A339TakeoffInput): A339TakeoffEstimate {
  const surface = Object.prototype.hasOwnProperty.call(surfaces, input.surface) ? surfaces[input.surface] : undefined;
  const availableMetres = {
    tora: a339AdjustedDistance(input.tora, input.lineup),
    toda: a339AdjustedDistance(input.toda, input.lineup),
    asda: a339AdjustedDistance(input.asda, input.lineup),
  };
  const available = { tora: availableMetres.tora / feetToMetres, toda: availableMetres.toda / feetToMetres, asda: availableMetres.asda / feetToMetres };
  const shortest = Math.min(available.tora, available.toda, available.asda);
  const pa = (input.elevation + 145442.15 * (1 - (Math.max(500, input.qnh) / 1013.25) ** 0.190263)) / 1000;
  const isa = 15 - 1.9812 * pa;
  const flatRated = Math.max(10, base.flatRatedSea - base.flatRatedLapse * Math.max(0, pa));
  const result: A339TakeoffEstimate = {
    status: 'invalid',
    available: availableMetres,
    pressureAltitude: pa * 1000,
    isa,
    thrustReference: flatRated,
    crosswindLimit: surface?.crosswind ?? 0,
    provisionalSurface: surface?.flexAllowed === false,
  };
  const { weight, cg, temperature, elevation, slope, qnh, headwind, crosswind, flap } = input;
  if (!surface || ![weight, cg, temperature, elevation, slope, qnh, headwind, crosswind, shortest].every(Number.isFinite) ||
      weight < 125000 || cg < 15 || cg > 40 || temperature < -60 || temperature > 60 || qnh < 850 || qnh > 1100 ||
      Math.abs(slope) > 3 || crosswind < 0 || ![0, 1, 2, 3].includes(flap) || shortest <= 0) return result;
  if (Math.max(pa * 1000, elevation) > base.maxPressureAlt || pa < -2) return { ...result, status: 'altitude' };
  if (headwind < -base.maxTailwind || headwind > base.maxHeadwind || crosswind > surface.crosswind) return { ...result, status: 'wind' };

  const c: Conditions = {
    input, surface, available, shortest, pa, isa, flatRated,
    flatAllowance: Math.max(0, flatRated - temperature),
    sqrtDensity: Math.sqrt(Math.max(0.15, (1 - 0.00687535 * Math.min(18, pa)) ** 5.25588 * 288.15 / (Math.max(-80, temperature) + 273.15))),
    windCredit: Math.max(0, headwind) * 0.55 + Math.min(0, headwind) * 1.10,
    pressureCorrection: (pa - elevation / 1000) * Math.max(0, elevation) / weather.referenceElevation,
  };
  const configurations: Flap[] = flap === 0 ? [1, 2, 3] : [flap as Flap];
  let candidate: Candidate | undefined;
  for (const conf of configurations) {
    for (const option of input.improvedClimb ? [0, 0.5, 1] : [0]) {
      const proposed = makeCandidate(c, conf, option);
      if (candidate === undefined || proposed.score > candidate.score) candidate = proposed;
    }
  }
  return { ...result, status: candidate?.status ?? 'invalid', candidate };
}
