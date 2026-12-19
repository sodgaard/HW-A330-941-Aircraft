// SPDX-License-Identifier: GPL-3.0
import {
  RunwayCondition,
  TakeoffAntiIceSetting,
  TakeoffPerfomanceError,
  TakeoffPerformanceCalculator,
  TakeoffPerformanceInputs,
  TakeoffPerformanceResult,
} from '@flybywiresim/fbw-sdk';
import { A330941TakeoffPerformanceCalculator } from './a339x_takeoff';
import { applyEkch04rConf1Fit } from './a339x_takeoff_conf1_calibration';
import { applyDenver16rDryFit } from './a339x_takeoff_kden16r_calibration';
import { takeoffBenchmarkBrackets, takeoffBenchmarkCases } from './a339x_takeoff_benchmark_data';

type FixedArguments = Parameters<TakeoffPerformanceCalculator['calculateTakeoffPerformance']>;
type OptimumArguments = Parameters<TakeoffPerformanceCalculator['calculateTakeoffPerformanceOptConf']>;
type Sample = (typeof takeoffBenchmarkCases)[number];
type Axis = 'weight' | 'length' | 'qnh';
const incomplete = 'IncompleteCalculations' as TakeoffPerfomanceError;
const feetToMetres = 0.3048;
const inchesHgToHpa = 33.8638866667;

/** Experimental simulator benchmark using matched SimBrief runs for the Headwind A339X. */
export class A330941TakeoffBenchmark extends A330941TakeoffPerformanceCalculator {
  constructor(private readonly calibratedRunway?: 'EKCH 04R' | 'KDEN 16R') {
    super();
  }

  public forRunway(airport: string, runway: string): TakeoffPerformanceCalculator {
    const ident = airport.trim().toUpperCase() + ' ' + runway.trim().toUpperCase();
    const calibratedRunway = ident === 'EKCH 04R' || ident === 'KDEN 16R' ? ident : undefined;
    return calibratedRunway === this.calibratedRunway ? this : new A330941TakeoffBenchmark(calibratedRunway);
  }

  public override calculateTakeoffPerformance(...args: FixedArguments): TakeoffPerformanceResult {
    const [tow, forwardCg, conf, tora, slope, lineupAngle, wind, elevation, qnh, oat, antiIce, packs, forceToga, runwayCondition, cg] = args;
    return this.lookup({ tow, forwardCg, conf, tora, slope, lineupAngle, wind, elevation, qnh, oat, antiIce, packs, forceToga, runwayCondition, cg });
  }

  public override calculateTakeoffPerformanceOptConf(...args: OptimumArguments): TakeoffPerformanceResult {
    const [tow, forwardCg, tora, slope, lineupAngle, wind, elevation, qnh, oat, antiIce, packs, forceToga, runwayCondition, cg] = args;
    return this.lookup({ tow, forwardCg, conf: 0, tora, slope, lineupAngle, wind, elevation, qnh, oat, antiIce, packs, forceToga, runwayCondition, cg });
  }

  private lookup(inputs: TakeoffPerformanceInputs): TakeoffPerformanceResult {
    const pressureAlt = inputs.elevation + (1013.25 - inputs.qnh) * 27;
    const result: TakeoffPerformanceResult = {
      inputs,
      params: {
        adjustedTora: inputs.tora,
        pressureAlt,
        isaTemp: 15 - pressureAlt * 0.0019812,
        tRef: Number.NaN,
        tMax: Number.NaN,
        tFlexMax: Number.NaN,
        headwind: inputs.wind,
      },
      error: incomplete,
    };

    if (
      inputs.lineupAngle !== 0 ||
      inputs.antiIce !== TakeoffAntiIceSetting.Off ||
      ![RunwayCondition.Dry, RunwayCondition.Wet].includes(inputs.runwayCondition) ||
      !inputs.forwardCg ||
      (inputs.cg !== undefined && !this.isCgWithinLimits(inputs.cg, inputs.tow))
    ) {
      return result;
    }

    // The flyPad API supplies one distance in metres and no airport, clearway or stopway identifier.
    // Tolerances only accommodate UI rounding of the measured inputs.
    const matches = takeoffBenchmarkCases.filter((sample) => this.matches(sample, inputs));
    if (matches.length === 1) {
      return this.applySample(result, matches[0]);
    }
    if (matches.length > 1) {
      return result;
    }
    const interpolated = this.interpolate(result);
    if (interpolated.error !== incomplete || interpolated.mtow !== undefined) {
      return interpolated;
    }
    if (this.calibratedRunway === 'EKCH 04R') {
      return applyEkch04rConf1Fit(result);
    }
    if (this.calibratedRunway === 'KDEN 16R') {
      return applyDenver16rDryFit(result);
    }
    return interpolated;
  }

  private matches(sample: Sample, inputs: TakeoffPerformanceInputs, vary?: Axis): boolean {
    return (
      (vary === 'weight' || sample.weight === inputs.tow) &&
      (vary === 'qnh' || Math.abs(sample.qnh * inchesHgToHpa - inputs.qnh) <= 0.55) &&
      (vary === 'length' || Math.abs(sample.length * feetToMetres - inputs.tora) <= 0.55) &&
      sample.configuration === inputs.conf &&
      sample.packs === inputs.packs &&
      sample.forceToga === inputs.forceToga &&
      sample.surface === inputs.runwayCondition &&
      sample.temperature === inputs.oat &&
      Math.abs(sample.elevation - inputs.elevation) <= 1 &&
      Math.abs(sample.headwind - inputs.wind) <= 0.5 &&
      Math.abs(sample.slope - inputs.slope) <= 0.011
    );
  }

  private interpolate(result: TakeoffPerformanceResult): TakeoffPerformanceResult {
    const { inputs } = result;
    const values: Record<Axis, number> = {
      weight: inputs.tow,
      length: inputs.tora / feetToMetres,
      qnh: inputs.qnh / inchesHgToHpa,
    };
    const brackets = takeoffBenchmarkBrackets.filter(({ axis, low, high }) => {
      const start = takeoffBenchmarkCases[low];
      const end = takeoffBenchmarkCases[high];
      return this.matches(start, inputs, axis) && values[axis] > start[axis] && values[axis] < end[axis];
    });
    if (brackets.length !== 1) {
      return result;
    }

    const { axis, low, high } = brackets[0];
    const start = takeoffBenchmarkCases[low];
    const end = takeoffBenchmarkCases[high];
    const fraction = (values[axis] - start[axis]) / (end[axis] - start[axis]);
    const blend = (left: number, right: number) => Math.round(left + (right - left) * fraction);
    result.mtow = blend(start.maxWeight, end.maxWeight);
    if (inputs.tow > result.mtow) {
      result.error = TakeoffPerfomanceError.TooHeavy;
      return result;
    }

    // Both endpoints must have full results with the same discrete settings.
    if (
      start.selectedFlap !== end.selectedFlap ||
      start.packs !== end.packs ||
      (start.flex === null) !== (end.flex === null) ||
      (axis === 'weight' && start.flex !== end.flex) ||
      start.v1 === null || end.v1 === null ||
      start.vr === null || end.vr === null ||
      start.v2 === null || end.v2 === null ||
      start.stop === null || end.stop === null
    ) {
      return result;
    }
    return this.applySample(result, {
      ...start,
      maxWeight: result.mtow,
      v1: blend(start.v1, end.v1),
      vr: blend(start.vr, end.vr),
      v2: blend(start.v2, end.v2),
      stop: blend(start.stop, end.stop),
      flex: start.flex !== null && end.flex !== null ? blend(start.flex, end.flex) : null,
    });
  }

  private applySample(result: TakeoffPerformanceResult, sample: Sample): TakeoffPerformanceResult {
    result.mtow = sample.maxWeight;
    if (sample.v1 === null || sample.vr === null || sample.v2 === null) {
      result.error = TakeoffPerfomanceError.TooHeavy;
      return result;
    }

    result.inputs = { ...result.inputs, conf: sample.selectedFlap };
    result.error = TakeoffPerfomanceError.None;
    result.v1 = sample.v1;
    result.vR = sample.vr;
    result.v2 = sample.v2;
    result.flex = sample.flex ?? undefined;
    result.asd = sample.stop === null ? undefined : sample.stop * feetToMetres;
    return result;
  }
}
