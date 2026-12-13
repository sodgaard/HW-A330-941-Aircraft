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
import { takeoffBenchmarkCases } from './a339x_takeoff_benchmark_data';

type FixedArguments = Parameters<TakeoffPerformanceCalculator['calculateTakeoffPerformance']>;
type OptimumArguments = Parameters<TakeoffPerformanceCalculator['calculateTakeoffPerformanceOptConf']>;

/** Experimental simulator benchmark using matched SimBrief runs for the Headwind A339X. */
export class A330941TakeoffBenchmark extends A330941TakeoffPerformanceCalculator {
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
      error: TakeoffPerfomanceError.InvalidData,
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
    const matches = takeoffBenchmarkCases.filter(
      (sample) =>
        sample.weight === inputs.tow &&
        sample.configuration === inputs.conf &&
        sample.packs === inputs.packs &&
        sample.forceToga === inputs.forceToga &&
        sample.surface === inputs.runwayCondition &&
        sample.temperature === inputs.oat &&
        Math.abs(sample.elevation - inputs.elevation) <= 1 &&
        Math.abs(sample.qnh * 33.8638866667 - inputs.qnh) <= 0.55 &&
        Math.abs(sample.headwind - inputs.wind) <= 0.5 &&
        Math.abs(sample.slope - inputs.slope) <= 0.011 &&
        Math.abs(sample.length * 0.3048 - inputs.tora) <= 0.55,
    );
    if (matches.length !== 1) {
      return result;
    }

    const sample = matches[0];
    result.mtow = sample.maxWeight;
    if (sample.v1 === null || sample.vr === null || sample.v2 === null) {
      result.error = TakeoffPerfomanceError.TooHeavy;
      return result;
    }

    result.inputs = { ...inputs, conf: sample.selectedFlap };
    result.error = TakeoffPerfomanceError.None;
    result.v1 = sample.v1;
    result.vR = sample.vr;
    result.v2 = sample.v2;
    result.flex = sample.flex ?? undefined;
    result.asd = sample.stop === null ? undefined : sample.stop * 0.3048;
    return result;
  }
}
