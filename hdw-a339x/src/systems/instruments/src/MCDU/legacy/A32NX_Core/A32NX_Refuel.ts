// Copyright (c) 2021-2025 FlyByWire Simulations
//
// SPDX-License-Identifier: GPL-3.0

import { GsxServiceStates, NXDataStore, NXUnits } from '@flybywiresim/fbw-sdk';

// flyPad acknowledgement of the last service. Never used to control flow.
const COMPLETION_VAR = 'L:A32NX_A339_REFUEL_COMPLETED';
const COMPLETION_DISPLAY_MS = 30_000;

// DSC-28-10-110. Nominal two-coupling flow at 50 psi. The one-coupling
// estimate assumes equal supply from each side. All volumes are US gallons.
const TANK_TOLERANCE_GAL = 0.001;
const GALLERY_GPS = 36743 / (33 * 60);
const TANKS = [
  ['CENTER', 'FUEL TANK CENTER QUANTITY', 10979],
  ['LEFT_MAIN', 'FUEL TANK LEFT MAIN QUANTITY', 11095],
  ['RIGHT_MAIN', 'FUEL TANK RIGHT MAIN QUANTITY', 11095],
  ['LEFT_AUX', 'FUEL TANK LEFT AUX QUANTITY', 964],
  ['RIGHT_AUX', 'FUEL TANK RIGHT AUX QUANTITY', 964],
  ['TRIM', 'FUELSYSTEM TANK QUANTITY:6', 1646],
] as const;

// Split the gallery budget between the open branches. Close short branches
// at their target and redistribute unused flow during this same update.
// Mixed loads share the budget by direction to keep total mass monotonic.
function distributeFuel(delta: number[], budget: number): number[] {
  const demand = delta.reduce((sum, d) => sum + Math.abs(d), 0);
  if (demand <= budget) return delta;
  const step = delta.map(() => 0);
  for (const sign of [-1, 1]) {
    const branches = delta.map((d, i) => ({ i, need: d * sign }))
      .filter(({ need }) => need > 0).sort((a, b) => a.need - b.need);
    let remaining = budget * branches.reduce((sum, b) => sum + b.need, 0) / demand;
    branches.forEach(({ i, need }, j) => {
      const flow = Math.min(need, remaining / (branches.length - j));
      step[i] = sign * flow;
      remaining -= flow;
    });
  }
  return step;
}

enum RefuelRateNumeric {
  REAL = 0,
  FAST = 1,
  INSTANT = 2,
}

// FIXME move to systems host
export class A32NX_Refuel {
  private startupTargets?: number[];
  private previousLoad?: number[];
  private stableMs = 0;

  private targets(): number[] {
    return TANKS.map(([name]) =>
      SimVar.GetSimVarValue(`L:A32NX_FUEL_${name}_DESIRED`, 'number'),
    );
  }

  // FADEC restores its per-registration fuel after the MCDU starts. Only reconcile
  // untouched defaults, once, and never write fuel into the simulator here.
  private reconcile(deltaMs: number, refuelling: boolean) {
    const same = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]) < 0.01);
    if (!this.startupTargets || refuelling || !SimVar.GetSimVarValue('SIM ON GROUND', 'bool') ||
        !same(this.targets(), this.startupTargets)) {
      this.startupTargets = undefined;
      return;
    }
    if (!SimVar.GetSimVarValue('L:A32NX_A339_FUEL_RESTORED', 'number')) return;
    const load = [1, 2, 3, 4, 5, 6].map((i) => SimVar.GetSimVarValue(`FUELSYSTEM TANK QUANTITY:${i}`, 'gallons'));
    this.stableMs = this.previousLoad && same(load, this.previousLoad) ? this.stableMs + deltaMs : 0;
    this.previousLoad = load;
    if (this.stableMs < 800) return;
    if (!same(load, this.startupTargets)) this.seedFromAircraft();
    this.startupTargets = undefined;
  }

  init() {
    this.completion = undefined;
    SimVar.SetSimVarValue(COMPLETION_VAR, 'Bool', false);
    this.pendingLeftTarget = undefined;
    this.gsxTimedService = false;
    this.setValves(0);
    this.stableMs = 0;
    this.previousLoad = undefined;
    SimVar.SetSimVarValue('L:A32NX_REFUEL_STARTED_BY_USR', 'Bool', false);
    this.seedFromAircraft();
  }

  private seedFromAircraft() {
    const totalFuelGallons = 36743;
    const fuelWeight = SimVar.GetSimVarValue('FUEL WEIGHT PER GALLON', 'kilograms');
    const centerCurrentSimVar = SimVar.GetSimVarValue('FUEL TANK CENTER QUANTITY', 'Gallons');
    const trimCurrentSimVar = SimVar.GetSimVarValue('FUELSYSTEM TANK QUANTITY:6', 'Gallons');
    const LInnCurrentSimVar = SimVar.GetSimVarValue('FUEL TANK LEFT MAIN QUANTITY', 'Gallons');
    const LOutCurrentSimVar = SimVar.GetSimVarValue('FUEL TANK LEFT AUX QUANTITY', 'Gallons');
    const RInnCurrentSimVar = SimVar.GetSimVarValue('FUEL TANK RIGHT MAIN QUANTITY', 'Gallons');
    const ROutCurrentSimVar = SimVar.GetSimVarValue('FUEL TANK RIGHT AUX QUANTITY', 'Gallons');
    const total = Math.max(LInnCurrentSimVar + LOutCurrentSimVar + RInnCurrentSimVar + ROutCurrentSimVar + centerCurrentSimVar + trimCurrentSimVar, 0);
    const totalConverted = Math.round(NXUnits.kgToUser(total * fuelWeight));
    this.startupTargets = [centerCurrentSimVar, LInnCurrentSimVar, RInnCurrentSimVar,
      LOutCurrentSimVar, ROutCurrentSimVar, trimCurrentSimVar];
    SimVar.SetSimVarValue('L:A32NX_FUEL_TOTAL_DESIRED', 'Number', total);
    SimVar.SetSimVarValue('L:A32NX_FUEL_DESIRED', 'Number', totalConverted); // TODO this looks sus... should not be user units in simvars
    SimVar.SetSimVarValue('L:A32NX_FUEL_DESIRED_PERCENT', 'Number', Math.round((total / totalFuelGallons) * 100));
    SimVar.SetSimVarValue('L:A32NX_FUEL_CENTER_DESIRED', 'Number', centerCurrentSimVar);
    SimVar.SetSimVarValue('L:A32NX_FUEL_TRIM_DESIRED', 'Number', trimCurrentSimVar);
    SimVar.SetSimVarValue('L:A32NX_FUEL_LEFT_MAIN_DESIRED', 'Number', LInnCurrentSimVar);
    SimVar.SetSimVarValue('L:A32NX_FUEL_LEFT_AUX_DESIRED', 'Number', LOutCurrentSimVar);
    SimVar.SetSimVarValue('L:A32NX_FUEL_RIGHT_MAIN_DESIRED', 'Number', RInnCurrentSimVar);
    SimVar.SetSimVarValue('L:A32NX_FUEL_RIGHT_AUX_DESIRED', 'Number', ROutCurrentSimVar);
  }

  // Only a final write to the left collector can be followed by an APU draw
  // before the next readback. Never credit the burn to another tank or target.
  private pendingLeftTarget?: number;
  private gsxTimedService = false;
  private valveState = -1;
  private valveCommand = -1;
  private disagreementMs = 0;

  // One bit per TANKS entry. WASM owns actuator positions and failures.
  // Never infer an open path from a tank write or from the request itself.
  private setValves(command: number): number {
    if (this.valveCommand !== command) {
      this.valveCommand = command;
      this.disagreementMs = 0;
      SimVar.SetSimVarValue('L:A32NX_A339_REFUEL_COMMAND', 'Number', command);
    }
    const mask = SimVar.GetSimVarValue('L:A32NX_A339_REFUEL_POSITION', 'Number');
    if (this.valveState === mask) return mask;
    TANKS.forEach(([name], i) => {
      SimVar.SetSimVarValue('L:A32NX_A339_REFUEL_' + name + '_OPEN', 'Bool', !!(mask & (1 << i)));
    });
    this.valveState = mask;
    return mask;
  }

  // The APU may change fuel quantity before the next flyPad sample. Remember
  // a successful readback briefly, only while the same selection remains.
  private completion?: { targets: number[]; remainingMs: number; shown: boolean; attached: boolean };

  private updateCompletion(started: boolean, deltaMs: number) {
    const result = this.completion;
    if (!result) return;

    if (Number.isFinite(deltaMs) && deltaMs > 0) result.remainingMs -= deltaMs;
    // GSX may leave the hose connected longer than the normal indication.
    // Once detached, a later connection cannot prolong this acknowledgement.
    const synced = NXDataStore.getLegacy('GSX_FUEL_SYNC', '0') === '1';
    const state = synced ? SimVar.GetSimVarValue('L:FSDT_GSX_REFUELING_STATE', 'number') : undefined;
    result.attached = result.attached && state === GsxServiceStates.ACTIVE &&
      SimVar.GetSimVarValue('L:FSDT_GSX_FUELHOSE_CONNECTED', 'number') === 1;
    const valid = !started && state !== GsxServiceStates.REQUESTED &&
      (result.remainingMs > 0 || (result.shown && result.attached)) &&
      SimVar.GetSimVarValue('SIM ON GROUND', 'Bool') &&
      !SimVar.GetSimVarValue('ENG COMBUSTION:1', 'Bool') &&
      !SimVar.GetSimVarValue('ENG COMBUSTION:2', 'Bool') &&
      this.targets().every((value, i) => value === result.targets[i]);

    if (!valid || (result.shown && this.valveState !== 0)) {
      if (result.shown) SimVar.SetSimVarValue(COMPLETION_VAR, 'Bool', false);
      this.completion = undefined;
    } else if (!result.shown && this.valveState === 0) {
      result.shown = true;
      SimVar.SetSimVarValue(COMPLETION_VAR, 'Bool', true);
    }
  }

  private stop() {
    this.gsxTimedService = false;
    this.setValves(0);
    SimVar.SetSimVarValue('L:A32NX_REFUEL_STARTED_BY_USR', 'Bool', false);
  }

  update(deltaMs: number) {
    const pendingLeftTarget = this.pendingLeftTarget;
    this.pendingLeftTarget = undefined;
    const started = SimVar.GetSimVarValue('L:A32NX_REFUEL_STARTED_BY_USR', 'Bool');
    if (this.startupTargets) this.reconcile(deltaMs, started);
    if (!started) {
      this.gsxTimedService = false;
      this.setValves(0);
      this.updateCompletion(false, deltaMs);
      return;
    }
    this.updateCompletion(true, deltaMs);
    const rate = SimVar.GetSimVarValue('L:A32NX_EFB_REFUEL_RATE_SETTING', 'number');
    const instant = rate === RefuelRateNumeric.INSTANT;
    // A timed transfer belongs to the connected hose until stop. Disabling
    // sync must not silently convert an active GSX delivery to a local one.
    const synced = NXDataStore.getLegacy('GSX_FUEL_SYNC', '0') === '1';
    if (this.gsxTimedService && (!synced || instant)) return this.stop();
    this.gsxTimedService = !instant && synced;
    if (this.gsxTimedService && SimVar.GetSimVarValue('L:FSDT_GSX_FUELHOSE_CONNECTED', 'number') !== 1) {
      return this.stop();
    }
    if (!instant && (!SimVar.GetSimVarValue('SIM ON GROUND', 'Bool') ||
        SimVar.GetSimVarValue('ENG COMBUSTION:1', 'Bool') || SimVar.GetSimVarValue('ENG COMBUSTION:2', 'Bool') ||
        SimVar.GetSimVarValue('GPS GROUND SPEED', 'knots') > 0.1 ||
        !(SimVar.GetSimVarValue('L:A32NX_ELEC_DC_2_BUS_IS_POWERED', 'Bool') ||
          SimVar.GetSimVarValue('L:A32NX_ELEC_DC_HOT_1_BUS_IS_POWERED', 'Bool')))) {
      // Close and disarm the service. Restoring power alone must not
      // restart a stopped uplift or lose the original preselection.
      return this.stop();
    }

    const current = TANKS.map(([, sim]) => SimVar.GetSimVarValue(sim, 'Gallons'));
    const targets = this.targets();
    // Reject malformed preselection as a batch before touching any branch.
    // Allow only rounding at the capacity limits.
    if (
      ![...current, ...targets].every(Number.isFinite) ||
      targets.some((value, i) => value < -TANK_TOLERANCE_GAL || value > TANKS[i][2] + TANK_TOLERANCE_GAL)
    ) {
      return this.stop();
    }
    // Line 18 measures demand, not the source. During ground servicing
    // the initial aft pump can draw through the pipe from the left collector
    // before the forward pump takes over. Never credit a trim-tank draw.
    let leftTolerance = TANK_TOLERANCE_GAL;
    if (pendingLeftTarget === targets[1] && !SimVar.GetSimVarValue('L:A32NX_A339_APU_TRIM_FEED', 'Bool')) {
      const collector =
        SimVar.GetSimVarValue('L:A32NX_A339_APU_FWD_RUN', 'Bool') ||
        (SimVar.GetSimVarValue('SIM ON GROUND', 'Bool') &&
          SimVar.GetSimVarValue('L:A32NX_A339_APU_AFT_RUN', 'Bool') &&
          SimVar.GetSimVarValue('L:A32NX_A339_APU_PIPE_FEED', 'Bool'));
      const flow = SimVar.GetSimVarValue('FUELSYSTEM LINE FUEL FLOW:18', 'Gallons per hour');
      if (collector && Number.isFinite(flow) && flow > 0 && Number.isFinite(deltaMs) && deltaMs > 0) {
        leftTolerance = Math.min(0.01, TANK_TOLERANCE_GAL + (flow * deltaMs) / 3_600_000);
      }
    }
    const delta = TANKS.map(([, , capacity], i) => {
      const d = Math.min(capacity, Math.max(0, targets[i])) - current[i];
      const tolerance = i === 1 && d > 0 ? leftTolerance : TANK_TOLERANCE_GAL;
      return Math.abs(d) < tolerance ? 0 : d;
    });
    // Finish only on confirmed simulator readback, including the trim tank.
    if (delta.every((d) => d === 0)) {
      this.completion = { targets, remainingMs: COMPLETION_DISPLAY_MS, shown: false, attached: this.gsxTimedService };
      return this.stop();
    }
    const single = SimVar.GetSimVarValue('L:A32NX_A339_REFUEL_SINGLE', 'Bool');
    const rateFactor = rate === RefuelRateNumeric.FAST ? 5 : 1;
    const seconds = Math.max(0, Math.min(deltaMs, 1000)) / 1000;
    const budget = seconds * GALLERY_GPS * (single ? 0.5 : 1) * rateFactor;
    const steps = instant ? delta : distributeFuel(delta, budget);
    const request = instant ? 0 : steps.reduce((mask, step, i) => step !== 0 ? mask | (1 << i) : mask, 0);
    const position = this.setValves(request);
    if (!instant && position !== request) {
      // Hold the entire batch so a missing branch cannot skew a mixed load.
      // Five seconds is a simulator watchdog, not a specified valve travel time.
      this.disagreementMs += seconds * 1000;
      if (this.disagreementMs >= 5000) this.stop();
      return;
    }
    this.disagreementMs = 0;
    if (steps[1] !== 0 && steps[1] === delta[1]) {
      this.pendingLeftTarget = targets[1];
    }
    TANKS.forEach(([, sim], i) => {
      if (steps[i] !== 0) SimVar.SetSimVarValue(sim, 'Gallons', current[i] + steps[i]);
    });
  }
}
