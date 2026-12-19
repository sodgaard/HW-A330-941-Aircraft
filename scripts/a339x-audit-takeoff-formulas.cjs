// SPDX-License-Identifier: GPL-3.0
const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const { join, resolve } = require('node:path');
const vm = require('node:vm');

const repository = resolve(__dirname, '..');
const dependencyRoot = resolve(process.argv[2] ?? repository);
const requireDependency = createRequire(join(dependencyRoot, 'package.json'));
const ts = requireDependency('typescript');
const sdkPath = requireDependency.resolve('@microsoft/msfs-sdk');

function loadSource(path, imports) {
  const { outputText } = ts.transpileModule(readFileSync(join(repository, path), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const exports = {};
  const requireImport = (name) => {
    if (!Object.hasOwn(imports, name)) {
      throw new Error('Unsupported takeoff calculator import: ' + name);
    }
    return imports[name];
  };
  vm.runInNewContext(outputText, { exports, require: requireImport }, { filename: path });
  return exports;
}

// Load the SDK's math code without starting its simulator-dependent subsystems.
const sdkNames = ['MathUtils', 'Vec2Math', 'Vec3Math', 'VecNMath', 'LerpLookupTable', 'LerpVectorLookupTable', 'SortedArray', 'ArrayUtils'];
const sdkSource = ts.createSourceFile(sdkPath, readFileSync(sdkPath, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
const sdkCode = sdkSource.statements
  .map((statement) => statement.getText(sdkSource))
  .filter((statement) => sdkNames.some((name) => statement.startsWith('class ' + name + ' ') || statement.startsWith(name + '.')))
  .join('\n');
const sdk = vm.runInNewContext(sdkCode + '\n({' + sdkNames.join(',') + '})', {}, { filename: sdkPath });

const api = loadSource('flybywire/fbw-common/src/systems/shared/src/performance/takeoff.ts', {});

function antiIceFor(trial) {
  const setting = api.TakeoffAntiIceSetting[trial.antiIce];
  if (!Number.isInteger(setting)) throw new Error('Unsupported anti-ice setting in capture ' + trial.source);
  return setting;
}
const performanceDirectory = 'hdw-a339x/src/systems/shared/src/performance/';
const { A330941TakeoffPerformanceCalculator } = loadSource(performanceDirectory + 'a339x_takeoff.ts', {
  '@microsoft/msfs-sdk': sdk,
  '@flybywiresim/fbw-sdk': api,
});
const { takeoffBenchmarkCases } = loadSource(performanceDirectory + 'a339x_takeoff_benchmark_data.ts', {});
const { takeoffCalibrationTrials } = loadSource(performanceDirectory + 'a339x_takeoff_calibration_trials.ts', {});
const { chartStructuralLimitKg, estimateDryRunwayChartLimit, estimateDryRunwayChartFieldLength } = loadSource(
  performanceDirectory + 'a339x_takeoff_runway_calibration.ts', {},
);
const calculator = new A330941TakeoffPerformanceCalculator();
const conf1Calibration = loadSource(performanceDirectory + 'a339x_takeoff_conf1_calibration.ts', {
  '@flybywiresim/fbw-sdk': api,
  './a339x_takeoff_runway_calibration': { chartStructuralLimitKg, estimateDryRunwayChartLimit },
});
const denverCalibration = loadSource(performanceDirectory + 'a339x_takeoff_kden16r_calibration.ts', { '@flybywiresim/fbw-sdk': api });
const { A330941TakeoffBenchmark } = loadSource(performanceDirectory + 'a339x_takeoff_benchmark.ts', {
  '@flybywiresim/fbw-sdk': api,
  './a339x_takeoff': { A330941TakeoffPerformanceCalculator },
  './a339x_takeoff_conf1_calibration': conf1Calibration,
  './a339x_takeoff_kden16r_calibration': denverCalibration,
  './a339x_takeoff_benchmark_data': loadSource(performanceDirectory + 'a339x_takeoff_benchmark_data.ts', {}),
});
const efbCalculator = new A330941TakeoffBenchmark();
const metresPerFoot = 0.3048;
const hpaPerInHg = 33.8638866667;
const metresPerSecondPerKnot = 1852 / 3600;
const standardGravity = 9.80665;
const twinEngineSecondSegmentGradient = 0.024;

function pressureAltitude(sample) {
  return sample.elevation + 145442.15 * (1 - (sample.qnh * hpaPerInHg / 1013.25) ** 0.190263);
}

function chartLimit(sample, temperature = sample.temperature) {
  return estimateDryRunwayChartLimit(sample.length * metresPerFoot, pressureAltitude(sample), temperature);
}

function matchesCalibrationConditions(sample, reference) {
  return sample.selectedFlap === reference.selectedFlap
    && sample.surface === reference.surface
    && sample.elevation === reference.elevation
    && sample.temperature === reference.temperature
    && sample.qnh === reference.qnh
    && sample.headwind === reference.headwind
    && sample.slope === reference.slope
    && sample.packs === reference.packs;
}

// Infer a local configuration correction from one uncapped, field-length-limited
// dry TOGA trial for each flap. Use 100 kg increments for the chart-derived fit.
const calibration = ['115443', '103145'].map((source) => {
  const reference = takeoffBenchmarkCases.find((sample) => sample.source === source);
  if (!reference?.forceToga || reference.surface !== 'Dry' || reference.maxWeight >= chartStructuralLimitKg) {
    throw new Error('Expected an uncapped dry TOGA calibration capture: ' + source);
  }
  const planning = chartLimit(reference);
  if (planning.weightKg === undefined) {
    throw new Error('Calibration capture outside the Airbus chart: ' + source);
  }
  const observedLengths = takeoffBenchmarkCases
    .filter((sample) => matchesCalibrationConditions(sample, reference))
    .map((sample) => sample.length);
  return {
    reference,
    correctionKg: 100 * Math.round((reference.maxWeight - planning.weightKg) / 100),
    minLengthFeet: Math.min(...observedLengths),
    maxLengthFeet: Math.max(...observedLengths),
  };
});

function compareDryRunwayLimit(sample, legacyLimits) {
  if (sample.surface !== 'Dry') {
    return null;
  }

  const planning = chartLimit(sample);
  const localFit = calibration.find(({ reference, minLengthFeet, maxLengthFeet }) =>
    matchesCalibrationConditions(sample, reference) && sample.length >= minLengthFeet && sample.length <= maxLengthFeet,
  );
  const weightKg = planning.weightKg;
  const fittedKg = weightKg === undefined || !localFit
    ? null
    : Math.min(chartStructuralLimitKg, weightKg + localFit.correctionKg);
  const remainingLimits = Object.entries(legacyLimits)
    .filter(([factor, limit]) => factor !== api.LimitingFactor.Runway && Number.isFinite(limit.oatLimit))
    .sort(([, left], [, right]) => left.oatLimit - right.oatLimit);
  const [limitingFactor, limit] = remainingLimits[0] ?? [];
  const isaPlus15WeightKg = planning.reason === 'temperature' && planning.isaDeviationC > 15
    ? chartLimit(sample, 30 - planning.pressureAltitudeFeet * 0.0019812).weightKg
    : undefined;
  const weightLimitKg = fittedKg === null || !limit ? null : Math.min(fittedKg, limit.oatLimit);
  return {
    pressureAltitudeFeet: Math.round(planning.pressureAltitudeFeet),
    isaDeviationC: Math.round(planning.isaDeviationC * 100) / 100,
    planningLimitKg: weightKg === undefined ? null : Math.round(weightKg),
    planningOutsideChart: planning.reason ?? null,
    planningAtIsaPlus15Kg: isaPlus15WeightKg === undefined ? null : Math.round(isaPlus15WeightKg),
    fitCapture: localFit?.reference.source ?? null,
    fittedRunwayLimitKg: fittedKg === null ? null : Math.round(fittedKg),
    fittedRunwayResidualKg: fittedKg === null ? null : Math.round(fittedKg - sample.maxWeight),
    weightLimitWithLegacyBranchesKg: weightLimitKg === null ? null : Math.round(weightLimitKg),
    remainingWeightLimitsAtOatKg: fittedKg === null ? null : Object.fromEntries(
      remainingLimits.map(([factor, limit]) => [factor, Math.round(limit.oatLimit)]),
    ),
    limitingFactorWithLegacyBranches: weightLimitKg === null
      ? null
      : fittedKg <= limit.oatLimit ? api.LimitingFactor.Runway : limitingFactor,
  };
}

function compareClimbAndBraking(sample, legacyLimits) {
  const gradientAngle = Math.atan(twinEngineSecondSegmentGradient);
  const requiredExcessThrustKn = sample.weight * standardGravity * Math.sin(gradientAngle) / 1000;
  if (sample.v1 === null || sample.vr === null || sample.v2 === null) {
    return {
      requiredSecondSegmentExcessThrustKn: Math.round(requiredExcessThrustKn * 10) / 10,
      estimatedDecisionGroundSpeedKt: null,
      estimatedAircraftKineticEnergyAtV1Mj: null,
      legacyBranchShortfallAtAcceptedWeightKg: null,
    };
  }

  // Treat CAS as EAS for this low-Mach check. V1 is a decision point, so this is
  // whole-aircraft kinetic energy at V1. Wheel-brake work needs a stop trace.
  const staticPressureRatio = (1 - 0.00000687535 * pressureAltitude(sample)) ** 5.25588;
  const densityRatio = staticPressureRatio * 288.15 / (sample.temperature + 273.15);
  const groundSpeedKt = Math.max(0, sample.v1 / Math.sqrt(densityRatio) - sample.headwind);
  const groundSpeed = groundSpeedKt * metresPerSecondPerKnot;
  const energyMj = 0.5 * sample.weight * groundSpeed ** 2 / 1e6;
  const checkedBranches = [api.LimitingFactor.SecondSegment, api.LimitingFactor.BrakeEnergy, api.LimitingFactor.Vmcg];
  const shortfalls = Object.fromEntries(checkedBranches.map((factor) => {
    const limit = legacyLimits[factor]?.oatLimit;
    return [factor, Number.isFinite(limit) ? Math.max(0, Math.round(sample.weight - limit)) : null];
  }));

  return {
    requiredSecondSegmentExcessThrustKn: Math.round(requiredExcessThrustKn * 10) / 10,
    estimatedDecisionGroundSpeedKt: Math.round(groundSpeedKt * 10) / 10,
    estimatedAircraftKineticEnergyAtV1Mj: Math.round(energyMj),
    legacyBranchShortfallAtAcceptedWeightKg: shortfalls,
  };
}

function valuesFor(result) {
  return {
    configuration: result.inputs.conf,
    speedsKt: [result.v1 ?? null, result.vR ?? null, result.v2 ?? null],
    flexC: result.flex ?? null,
    accelerateStopFt: result.asd === undefined ? null : Math.round(result.asd / metresPerFoot),
    weightLimitKg: Number.isFinite(result.mtow) ? Math.round(result.mtow) : null,
  };
}

function compare(sample) {
  const loading = [sample.weight, true];
  const conditions = [
    sample.length * metresPerFoot, sample.slope, 0, sample.headwind, sample.elevation, sample.qnh * hpaPerInHg,
    sample.temperature, api.TakeoffAntiIceSetting.Off, sample.packs, sample.forceToga, sample.surface,
  ];
  const result = sample.configuration === 0
    ? calculator.calculateTakeoffPerformanceOptConf(...loading, ...conditions)
    : calculator.calculateTakeoffPerformance(...loading, sample.configuration, ...conditions);
  // For Optimum, compare remaining branches using the same flap as the captured result.
  const comparableResult = sample.configuration === 0 && result.inputs.conf !== sample.selectedFlap
    ? calculator.calculateTakeoffPerformance(...loading, sample.selectedFlap, ...conditions)
    : result;
  return {
    capture: sample.source,
    inputs: {
      weightKg: sample.weight,
      runwayLengthFt: sample.length,
      qnhInHg: sample.qnh,
      temperatureC: sample.temperature,
      elevationFt: sample.elevation,
      headwindKt: sample.headwind,
      slopePercent: sample.slope,
      surface: sample.surface,
      requestedConfiguration: sample.configuration,
      packs: sample.packs,
      forceToga: sample.forceToga,
    },
    simbrief: {
      configuration: sample.selectedFlap,
      speedsKt: [sample.v1, sample.vr, sample.v2],
      flexC: sample.flex,
      accelerateStopFt: sample.stop,
      weightLimitKg: sample.maxWeight,
    },
    dryRunway: compareDryRunwayLimit(sample, comparableResult.limits ?? {}),
    climbAndBraking: compareClimbAndBraking(sample, comparableResult.limits ?? {}),
    formula: {
      ...valuesFor(result),
      status: result.error,
      limitingFactorAtOat: result.oatLimitingFactor ?? null,
      limitingFactorAtFlex: result.params?.flexLimitingFactor ?? null,
      weightLimitsAtOatKg: Object.fromEntries(
        Object.entries(result.limits ?? {}).map(([factor, limit]) => [factor, Math.round(limit.oatLimit)]),
      ),
    },
  };
}

const comparisons = takeoffBenchmarkCases.map(compare);
const summary = {
  captures: comparisons.length,
  simbriefWithSpeeds: comparisons.filter(({ simbrief }) => simbrief.speedsKt.every(Number.isFinite)).length,
  formulaWithSpeeds: comparisons.filter(({ formula }) => formula.speedsKt.every(Number.isFinite)).length,
  formulaRejectedForWeight: comparisons.filter(({ formula }) => formula.status === api.TakeoffPerfomanceError.TooHeavy).length,
  dryWithPlanningLimit: comparisons.filter(({ dryRunway }) => Number.isFinite(dryRunway?.planningLimitKg)).length,
  dryWithFittedRunwayLimit: comparisons.filter(({ dryRunway }) => Number.isFinite(dryRunway?.fittedRunwayLimitKg)).length,
  dryStillAboveWeightLimit: comparisons.filter(({ dryRunway, inputs }) =>
    Number.isFinite(dryRunway?.weightLimitWithLegacyBranchesKg) && inputs.weightKg > dryRunway.weightLimitWithLegacyBranchesKg,
  ).length,
};
const dryRunwayFits = calibration.map(({ reference, correctionKg, minLengthFeet, maxLengthFeet }) => ({
  capture: reference.source,
  configuration: reference.selectedFlap,
  correctionKg: Math.round(correctionKg),
  minLengthFeet,
  maxLengthFeet,
}));
function compareCalibrationTrial(trial) {
  // For a rejected Auto-bleed run, the OFF display is recorded in the source,
  // but there is no solution to confirm which bleed mode drove the weight limit.
  const bleedSettings = trial.bleedRequest === 'Auto' && trial.v1 === null
    ? [true, false]
    : [trial.reportedBleed === 'On'];
  const qnhHpa = trial.qnhUnit === 'hPa' ? trial.qnh : trial.qnh * hpaPerInHg;
  const legacyProjections = bleedSettings.map((packs) => {
    const result = calculator.calculateTakeoffPerformance(
      trial.weight, true, trial.requestedFlap, trial.toraFt * metresPerFoot, trial.slope, 0,
      trial.headwind, trial.elevation, qnhHpa, trial.temperature,
      antiIceFor(trial), packs, !trial.flexAllowed, trial.surface,
    );
    return {
      packs,
      status: result.error,
      limitingFactorAtOat: result.oatLimitingFactor,
      weightLimitsAtOatKg: Object.fromEntries(
        Object.entries(result.limits ?? {}).map(([factor, limit]) => [factor, Math.round(limit.oatLimit)]),
      ),
      climbAndBraking: compareClimbAndBraking(trial, result.limits ?? {}),
    };
  });
  return { ...trial, legacyProjections };
}

// This local curve describes SimBrief's Auto-bleed, Improved-Climb-off result.
// Both points are rejected and show OFF in the result panel, so their actual
// limiting bleed mode is unresolved. The curve is for diagnostics only.
const climbTemperatureAnchors = takeoffCalibrationTrials.filter(
  ({ source }) => source === '170311' || source === '170327',
);
const [cool, hot] = climbTemperatureAnchors;
const checkFields = [
  'airport', 'runway', 'weight', 'requestedFlap', 'toraFt', 'todaFt', 'asdaFt', 'surface',
  'elevation', 'slope', 'qnh', 'headwind', 'bleedRequest', 'flexAllowed', 'improvedClimb',
];
if (!cool || !hot || cool.temperature >= hot.temperature
  || climbTemperatureAnchors.some(({ limitedBy }) => limitedBy !== 'Climb Gradient')
  || checkFields.some((field) => cool[field] !== hot[field])) {
  throw new Error('SimBrief climb temperature anchors must differ only in temperature');
}
const climbTemperatureFit = {
  captures: [cool.source, hot.source],
  minTemperatureC: cool.temperature,
  maxTemperatureC: hot.temperature,
  weightLimitAtMinTemperatureKg: cool.maxWeight,
  weightLimitAtMaxTemperatureKg: hot.maxWeight,
  changeKgPerC: (hot.maxWeight - cool.maxWeight) / (hot.temperature - cool.temperature),
};
const validationCapture = takeoffCalibrationTrials.find(({ source }) => source === '172637');
if (!validationCapture || validationCapture.limitedBy !== 'Climb Gradient'
  || checkFields.some((field) => validationCapture[field] !== cool[field])
  || validationCapture.temperature <= cool.temperature || validationCapture.temperature >= hot.temperature) {
  throw new Error('The validation capture must match the climb fit conditions at an interior temperature');
}
const predictedLimitKg = cool.maxWeight
  + (validationCapture.temperature - cool.temperature) * climbTemperatureFit.changeKgPerC;
const climbTemperatureValidation = {
  capture: validationCapture.source,
  temperatureC: validationCapture.temperature,
  predictedLimitKg,
  reportedLimitKg: validationCapture.maxWeight,
  reportedMinusPredictedKg: validationCapture.maxWeight - predictedLimitKg,
};
const calibrationTrials = takeoffCalibrationTrials.map(compareCalibrationTrial);


function compareRunwayFit(trial) {
  const result = efbCalculator.forRunway(trial.airport, trial.runway).calculateTakeoffPerformance(
    trial.weight, true, trial.requestedFlap, trial.toraFt * metresPerFoot, trial.slope, 0,
    trial.headwind, trial.elevation, trial.qnhUnit === 'hPa' ? trial.qnh : trial.qnh * hpaPerInHg, trial.temperature,
    antiIceFor(trial), trial.reportedBleed === 'On', !trial.flexAllowed, trial.surface,
  );
  const actual = valuesFor(result);
  const difference = (value, expected) => value === null || expected === null ? null : value - expected;
  return {
    run: trial.run,
    capture: trial.source,
    holdout: trial.holdout,
    status: result.error,
    actual: { ...actual, thrust: result.error === api.TakeoffPerfomanceError.None ? result.flex === undefined ? 'TOGA' : 'FLEX' : null },
    expected: {
      thrust: trial.thrust,
      speedsKt: [trial.v1, trial.vr, trial.v2],
      flexC: trial.flex,
      accelerateStopFt: trial.stop,
      weightLimitKg: trial.maxWeight,
    },
    delta: {
      speedsKt: [trial.v1, trial.vr, trial.v2].map((speed, i) => difference(actual.speedsKt[i], speed)),
      flexC: difference(actual.flexC, trial.flex),
      accelerateStopFt: difference(actual.accelerateStopFt, trial.stop),
      weightLimitKg: difference(actual.weightLimitKg, trial.maxWeight),
    },
  };
}

const ekch04rCalibration = takeoffCalibrationTrials
  .filter(trial => trial.airport === 'EKCH' && trial.runway === '04R')
  .map(compareRunwayFit);


const kden16rCalibration = takeoffCalibrationTrials
  .filter(trial => trial.airport === 'KDEN' && trial.runway === '16R' && !trial.improvedClimb)
  .map(compareRunwayFit);

const runwayCalibrations = [...ekch04rCalibration, ...kden16rCalibration];
const holdoutCaptures = runwayCalibrations
  .filter(({ holdout }) => holdout)
  .map(({ capture }) => capture);
if (holdoutCaptures.join(',') !== '205754,211328,224437,224442,224447') {
  throw new Error('Both versions of EKCH 04R run 8 and all three crossed validation cases must remain held out');
}

const crossedFitCaptures = [
  '224219', '224247', '224305', '224320', '224326', // A: dry EKCH
  '223129', '223141', '224335', '224340', '224345', // B: wet EKCH and the light controls
  '224404', '224416', '224423', '224429', // C: KDEN CONF 1 and 3
];
for (const capture of crossedFitCaptures) {
  const evaluation = runwayCalibrations.find((entry) => entry.capture === capture);
  if (!evaluation || evaluation.holdout || evaluation.status !== api.TakeoffPerfomanceError.None
    || evaluation.actual.thrust !== evaluation.expected.thrust
    || evaluation.actual.flexC !== evaluation.expected.flexC
    || !evaluation.delta.speedsKt.every(delta => Number.isFinite(delta) && Math.abs(delta) <= 1)
    || !Number.isFinite(evaluation.delta.accelerateStopFt) || Math.abs(evaluation.delta.accelerateStopFt) > 60
    || !Number.isFinite(evaluation.delta.weightLimitKg) || Math.abs(evaluation.delta.weightLimitKg) > 2) {
    throw new Error('Crossed calibration result did not meet the capture bounds: ' + JSON.stringify(evaluation));
  }
}

const wetControl = takeoffCalibrationTrials.find(trial => trial.source === '224340');
const wetLimit = runwayCalibrations.find(entry => entry.capture === wetControl.source).actual.weightLimitKg;
const denverConf3 = takeoffCalibrationTrials.find(trial => trial.source === '224423');
for (const { trial, changes, error } of [
  { trial: wetControl, changes: { temperature: 8 }, error: 'IncompleteCalculations' },
  { trial: wetControl, changes: { weight: wetLimit + 1 }, error: api.TakeoffPerfomanceError.TooHeavy },
  { trial: denverConf3, changes: { temperature: 34 }, error: 'IncompleteCalculations' },
  { trial: denverConf3, changes: { reportedBleed: 'Off' }, error: 'IncompleteCalculations' },
  { trial: denverConf3, changes: { weight: denverConf3.maxWeight + 1 }, error: api.TakeoffPerfomanceError.TooHeavy },
]) {
  const evaluation = compareRunwayFit({ ...trial, ...changes });
  if (evaluation.status !== error || evaluation.actual.speedsKt.some(Number.isFinite)) {
    throw new Error('Crossed calibration returned an unexpected result outside its speed fit: ' + JSON.stringify(evaluation));
  }
}

for (const capture of ['220051', '220106', '220119', '220134', '220234', '220249', '220705', '220525']) {
  const evaluation = runwayCalibrations.find((entry) => entry.capture === capture);
  if (!evaluation || evaluation.status !== api.TakeoffPerfomanceError.None
    || evaluation.actual.thrust !== evaluation.expected.thrust
    || evaluation.actual.flexC !== evaluation.expected.flexC
    || !evaluation.actual.speedsKt.every(Number.isFinite)
    || !Number.isFinite(evaluation.delta.weightLimitKg) || Math.abs(evaluation.delta.weightLimitKg) > 25) {
    throw new Error('Calibrated result did not meet the capture bounds: ' + JSON.stringify(evaluation));
  }
}


const denverBenchmark = takeoffBenchmarkCases.find(sample => sample.source === '104339');
const denverExisting = efbCalculator.forRunway('KDEN', '16R').calculateTakeoffPerformance(
  denverBenchmark.weight, true, denverBenchmark.configuration, denverBenchmark.length * metresPerFoot, denverBenchmark.slope, 0,
  denverBenchmark.headwind, denverBenchmark.elevation, denverBenchmark.qnh * hpaPerInHg, denverBenchmark.temperature,
  api.TakeoffAntiIceSetting.Off, denverBenchmark.packs, denverBenchmark.forceToga, denverBenchmark.surface,
);
if (denverExisting.error !== api.TakeoffPerfomanceError.None || denverExisting.mtow !== denverBenchmark.maxWeight ||
  denverExisting.v1 !== denverBenchmark.v1 || denverExisting.vR !== denverBenchmark.vr || denverExisting.v2 !== denverBenchmark.v2) {
  throw new Error('Existing KDEN 16R benchmark changed');
}
const denverBracket = efbCalculator.forRunway('KDEN', '16R').calculateTakeoffPerformance(
  230000, true, denverBenchmark.configuration, denverBenchmark.length * metresPerFoot, denverBenchmark.slope, 0,
  denverBenchmark.headwind, denverBenchmark.elevation, denverBenchmark.qnh * hpaPerInHg, denverBenchmark.temperature,
  api.TakeoffAntiIceSetting.Off, denverBenchmark.packs, denverBenchmark.forceToga, denverBenchmark.surface,
);
if (denverBracket.error !== api.TakeoffPerfomanceError.None || denverBracket.mtow !== 251000 ||
  denverBracket.v1 !== 148 || denverBracket.vR !== 155 || denverBracket.v2 !== 159) {
  throw new Error('Existing KDEN 16R weight bracket changed');
}

const denverHot = takeoffCalibrationTrials.find(trial => trial.source === '220249');
const nearClimbLimit = compareRunwayFit({ ...denverHot, weight: denverHot.maxWeight });
if (nearClimbLimit.status !== api.TakeoffPerfomanceError.None || !nearClimbLimit.actual.speedsKt.every(Number.isFinite)) {
  throw new Error('The measured KDEN climb limit should permit speeds at the boundary');
}
const denverOverweight = compareRunwayFit({ ...denverHot, weight: denverHot.maxWeight + 1 });
if (denverOverweight.status !== api.TakeoffPerfomanceError.TooHeavy || denverOverweight.actual.speedsKt.some(Number.isFinite)) {
  throw new Error('The KDEN climb limit must reject an overweight case without speeds');
}
for (const outOfScope of [{ runway: '17R' }, { toraFt: 15000 }, { headwind: 3 }]) {
  const evaluation = compareRunwayFit({ ...denverHot, ...outOfScope });
  if (evaluation.status !== 'IncompleteCalculations' || evaluation.actual.speedsKt.some(Number.isFinite)) {
    throw new Error('The KDEN calibration must remain within its measured conditions');
  }
}

const run6 = takeoffCalibrationTrials.find(trial => trial.run === '04R-6-FLEX-IC');
const accepted = compareRunwayFit(run6);
if (accepted.status !== api.TakeoffPerfomanceError.None || !accepted.actual.speedsKt.every(Number.isFinite)) {
  throw new Error('Expected the calibrated 04R tailwind case to return speeds');
}
const tooHeavy = compareRunwayFit({ ...run6, weight: accepted.actual.weightLimitKg + 1 });
if (tooHeavy.status !== api.TakeoffPerfomanceError.TooHeavy || tooHeavy.actual.speedsKt.some(Number.isFinite)) {
  throw new Error('Expected the calibrated 04R tailwind weight limit to reject an overweight case without speeds');
}
const unsupported = compareRunwayFit({ ...run6, slope: 0.2 });
if (unsupported.status !== 'IncompleteCalculations' || unsupported.actual.speedsKt.some(Number.isFinite)) {
  throw new Error('Expected the calibrated 04R fit to reject a slope outside the capture envelope');
}
const wrongRunway = compareRunwayFit({ ...run6, runway: '22R' });
if (wrongRunway.status !== 'IncompleteCalculations' || wrongRunway.actual.speedsKt.some(Number.isFinite)) {
  throw new Error('Expected the 04R calibration to stay scoped to EKCH 04R');
}
const known = takeoffBenchmarkCases.find(sample => sample.source === '114728');
const existing = efbCalculator.calculateTakeoffPerformance(
  known.weight, true, known.configuration, known.length * metresPerFoot, known.slope, 0,
  known.headwind, known.elevation, known.qnh * hpaPerInHg, known.temperature,
  api.TakeoffAntiIceSetting.Off, known.packs, known.forceToga, known.surface,
);
if (existing.error !== api.TakeoffPerfomanceError.None ||
    existing.v1 !== known.v1 || existing.vR !== known.vr || existing.v2 !== known.v2 || existing.flex !== known.flex) {
  throw new Error('Existing EKCH 22R benchmark changed');
}


function fitLine(points) {
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const x = mean(points.map((point) => point.x));
  const y = mean(points.map((point) => point.y));
  const variance = points.reduce((sum, point) => sum + (point.x - x) ** 2, 0);
  if (variance === 0) {
    throw new Error('Field-length fit needs distinct runway lengths');
  }
  const slope = points.reduce((sum, point) => sum + (point.x - x) * (point.y - y), 0) / variance;
  return { intercept: y - slope * x, slope };
}

function runwayChartLength(sample, weight, useIsaForCold = false) {
  const qnh = sample.qnhUnit === 'hPa' ? sample.qnh : sample.qnh * hpaPerInHg;
  const altitude = sample.elevation + 145442.15 * (1 - (qnh / 1013.25) ** 0.190263);
  const isa = 15 - altitude * 0.0019812;
  const temp = useIsaForCold ? Math.max(sample.temperature, isa) : sample.temperature;
  return estimateDryRunwayChartFieldLength(weight, altitude, temp);
}

function trialForFieldFit(source) {
  const sample = takeoffCalibrationTrials.find((trial) => trial.source === source);
  if (
    !sample || sample.holdout || sample.limitedBy !== 'Field Length' ||
    sample.maxWeight >= chartStructuralLimitKg ||
    sample.airport !== 'EKCH' || sample.runway !== '04R' ||
    sample.requestedFlap !== 1 || sample.surface !== 'Dry' || sample.reportedBleed !== 'On' ||
    sample.antiIce !== 'Off' || sample.weight !== 226395 || sample.qnh !== 1011 || sample.elevation !== 17 ||
    sample.slope !== -0.04 || sample.toraFt !== sample.todaFt || sample.toraFt !== sample.asdaFt
  ) {
    throw new Error('Expected an uncapped matched 04R field fit capture: ' + source);
  }
  return sample;
}

function fitEkch04rFieldLength() {
  const [baseline, ...longer] = ['211351', '214342', '214420'].map(trialForFieldFit);
  const [warmStrongerTailwind, warmWeakerTailwind] = ['214435', '214445'].map(trialForFieldFit);
  const coldSamples = [baseline, ...longer];
  if (
    coldSamples.some((row) => row.headwind !== baseline.headwind || row.temperature !== baseline.temperature) ||
    warmStrongerTailwind.temperature !== warmWeakerTailwind.temperature ||
    warmStrongerTailwind.temperature <= baseline.temperature ||
    warmStrongerTailwind.headwind !== baseline.headwind ||
    warmWeakerTailwind.headwind <= baseline.headwind
  ) {
    throw new Error('Expected matched cold runway brackets and two warm tailwind strengths');
  }

  const x = (sample) => (sample.toraFt - baseline.toraFt) * metresPerFoot;
  const chartDistance = (sample) => {
    const length = runwayChartLength(sample, sample.maxWeight, true);
    if (length === undefined) throw new Error('Missing planning length for ' + sample.source);
    return length;
  };
  const points = coldSamples.map((sample) => ({ x: x(sample), y: chartDistance(sample) }));
  const coldFit = fitLine(points);
  // Both warm points share temperature. Transfer the cold length slope so their
  // distance difference can estimate a provisional wind response at 12 °C.
  const wind = (chartDistance(warmWeakerTailwind) - chartDistance(warmStrongerTailwind)
    - coldFit.slope * (x(warmWeakerTailwind) - x(warmStrongerTailwind)))
    / (warmWeakerTailwind.headwind - warmStrongerTailwind.headwind);
  const temperature = (chartDistance(warmStrongerTailwind) - coldFit.intercept
    - coldFit.slope * x(warmStrongerTailwind)) / (warmStrongerTailwind.temperature - baseline.temperature);
  const projection = (sample, line = coldFit) => line.intercept + line.slope * x(sample)
    + wind * (sample.headwind - baseline.headwind)
    + temperature * (sample.temperature - baseline.temperature);
  const compareLimit = (sample, effectiveLength) => {
    const lengthAt = (weight) => runwayChartLength(sample, weight, true);
    let low = 155000;
    let high = chartStructuralLimitKg;
    const minLength = lengthAt(low);
    const capLength = lengthAt(high);
    if (minLength === undefined || capLength === undefined || effectiveLength < minLength) {
      return null;
    }
    if (effectiveLength >= capLength) {
      return chartStructuralLimitKg;
    }
    while (high - low > 1) {
      const weight = (low + high) / 2;
      if (lengthAt(weight) <= effectiveLength) {
        low = weight;
      } else {
        high = weight;
      }
    }
    return Math.round((low + high) / 2);
  };
  const compare = (sample, line) => {
    const planningLength = projection(sample, line);
    const weight = compareLimit(sample, planningLength);
    return {
      capture: sample.source,
      predictedKg: weight,
      reportedKg: sample.maxWeight,
      residualKg: weight === null ? null : weight - sample.maxWeight,
      chartEquivalentLengthMetres: Math.round(planningLength),
      weightCapped: sample.maxWeight === chartStructuralLimitKg,
      outsideFittedInputs: sample.headwind < baseline.headwind || sample.headwind > warmWeakerTailwind.headwind
        || sample.qnh !== baseline.qnh || sample.temperature > warmWeakerTailwind.temperature
        || sample.temperature < baseline.temperature || sample.toraFt < baseline.toraFt
        || sample.toraFt > longer[longer.length - 1].toraFt,
    };
  };
  const fitSamples = [...coldSamples, warmStrongerTailwind, warmWeakerTailwind];
  const capped = takeoffCalibrationTrials.filter((trial) => trial.airport === 'EKCH' && trial.runway === '04R'
    && !trial.holdout && trial.maxWeight === chartStructuralLimitKg
    && trial.temperature <= warmWeakerTailwind.temperature);
  return {
    baseline: {
      toraFeet: baseline.toraFt, headwindKt: baseline.headwind, oatC: baseline.temperature,
    },
    coefficients: {
      chartEquivalentLengthAtBaselineMetres: coldFit.intercept,
      chartMetresPerRunwayMetre: coldFit.slope,
      chartMetresPerHeadwindKnotAt12C: wind,
      chartMetresPerDegreeAt10KtTailwind: temperature,
    },
    fit: fitSamples.map((sample) => compare(sample)),
    leaveOneOutCold: coldSamples.map((sample, index) => compare(sample, fitLine(points.filter((_, i) => i !== index)))),
    cappedChecks: capped.map((sample) => compare(sample)),
    holdout: takeoffCalibrationTrials.filter((sample) =>
      sample.holdout && sample.airport === 'EKCH' && sample.runway === '04R',
    ).map((sample) => compare(sample)),
  };
}

function compareLocalFlapDistances() {
  return [
    { anchor: '115443', checks: ['115740', '115424'] },
    { anchor: '103145', checks: ['114745', '114728'] },
  ].map(({ anchor, checks }) => {
    const reference = takeoffBenchmarkCases.find((sample) => sample.source === anchor);
    const samples = checks.map((id) => takeoffBenchmarkCases.find((sample) => sample.source === id));
    if (
      !reference?.forceToga || reference.maxWeight >= chartStructuralLimitKg ||
      samples.some((sample) => !sample || !matchesCalibrationConditions(sample, reference))
    ) {
      throw new Error('Expected matched dry flap-distance captures for ' + anchor);
    }
    const offset = runwayChartLength(reference, reference.maxWeight) - reference.length * metresPerFoot;
    if (!Number.isFinite(offset)) {
      throw new Error('Planning chart does not support dry flap fit ' + anchor);
    }
    return {
      flap: reference.selectedFlap,
      anchor,
      chartLengthMinusCapturedLengthMetres: Math.round(offset * 10) / 10,
      checks: samples.map((sample) => {
        const adjustedLength = sample.length * metresPerFoot + offset;
        const required = runwayChartLength(sample, sample.maxWeight);
        return {
          capture: sample.source,
          structuralCap: sample.maxWeight === chartStructuralLimitKg,
          excessChartLengthMetres: required === undefined ? null : Math.round(adjustedLength - required),
        };
      }),
    };
  });
}


function compareTogaStopWindFit() {
  const sources = ['205351', '205651'];
  const [headwind, tailwind] = sources.map((id) => takeoffCalibrationTrials.find((trial) => trial.source === id));
  const windCheckFields = [
    'airport', 'runway', 'weight', 'toraFt', 'todaFt', 'asdaFt', 'elevation', 'qnh', 'qnhUnit',
    'temperature', 'slope', 'surface', 'selectedFlap', 'reportedBleed', 'antiIce', 'v1',
  ];
  if (
    !headwind || !tailwind || headwind.holdout || tailwind.holdout ||
    headwind.thrust !== 'TOGA' || tailwind.thrust !== 'TOGA' ||
    windCheckFields.some((field) => headwind[field] !== tailwind[field]) ||
    headwind.headwind <= tailwind.headwind || !headwind.v1 || !headwind.stop || !tailwind.stop
  ) {
    throw new Error('Expected matched TOGA stopping wind captures');
  }

  const altitude = pressureAltitude({ ...headwind, qnh: headwind.qnh / hpaPerInHg });
  const density = (1 - 0.00000687535 * altitude) ** 5.25588 * 288.15 / (headwind.temperature + 273.15);
  const airspeed = headwind.v1 / Math.sqrt(density);
  const windSpeedRatio = (airspeed - tailwind.headwind) / (airspeed - headwind.headwind);
  return {
    captures: sources,
    groundSpeedExponent: Math.log(tailwind.stop / headwind.stop) / Math.log(windSpeedRatio),
    shorterRunwayCheck: ['205559', '205629'].map((source) => {
      const row = ekch04rCalibration.find((result) => result.capture === source);
      return { capture: source, stopResidualFt: row.delta.accelerateStopFt };
    }),
  };
}

const ekch04rFieldLengthCandidate = fitEkch04rFieldLength();
const togaStopWindFit = compareTogaStopWindFit();
const dryFlapDistanceOffsets = compareLocalFlapDistances();

process.stdout.write(JSON.stringify({ summary, dryRunwayFits, comparisons, climbTemperatureFit, climbTemperatureValidation,
  calibrationTrials, ekch04rCalibration, kden16rCalibration, ekch04rFieldLengthCandidate, dryFlapDistanceOffsets, togaStopWindFit }, null, 2) + '\n');

