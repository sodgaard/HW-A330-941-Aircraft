// SPDX-License-Identifier: GPL-3.0
// A330-941, CEB DSC-21-10/30/40, DSC-26-30/50. Called by the FWC in simulation seconds.
// AC 1/2 assignments for the cabin fans follow the existing Rust plant. Auxiliary
// equipment feeds, transit times, temperature response and cooling rates are provisional.
const read = (key: string) => SimVar.GetSimVarValue('L:A32NX_' + key, 'number');
const input = (key: string) => read('A339_' + key);
const on = (key: string) => !!input(key);
const approach = (a: number, b: number, rate: number) => a + Math.max(-rate, Math.min(rate, b - a));
const limited = (n: number, max: number) => Math.max(0, Math.min(n, max));
const channels = [1, 2];

class Compartment {
  inlet = 0;
  outlet = 0;
  stuckTime = 0;
  heatTrip = false;
  fanTrip = false;
  heat = 0;
  duct = 15;
  air = 15;
  overheatTime = 0;
}

export class Ventilation {
  private readonly last = new Map<string, number>();
  private readonly zones = [new Compartment(), new Compartment()];
  private readonly alerts = new Set<string>();
  private readonly ducts = [false, false, false];
  private ovbd = 0;
  private valveTime = 0;
  private cooling = 0;
  private testTime = 0;
  private avionicsTime = 0;
  private readonly bottleTime = [0, 0];
  private readonly routed = [0, 0];
  private readonly pressed = [false, false];
  private reset = false;

  private put(key: string, value: boolean | number) {
    const n = Math.round(Number(value) * 100) / 100;
    if (this.last.get(key) === n) return;
    this.last.set(key, n);
    SimVar.SetSimVarValue('L:A32NX_A339_' + key, 'number', n);
  }

  private caution(name: string, active: boolean) {
    if (active) this.alerts.add(name);
  }

  // R03. The existing ACSC words supply the two fan failures. Pack fallback
  // represents the available fresh-air path, not a third recirculation fan.
  private ventilation(dt: number, dc: boolean, ac: boolean[], ditch: boolean, packs: boolean[], faults: boolean[]) {
    const cab = !!read('OVHD_VENT_CAB_FANS_PB_IS_ON');
    const running = ac.map((bus, i) => cab && bus && !faults[i]);
    const failed = running.map((run, i) => dc && cab && ac.some(Boolean) && (!run || faults[i]));
    this.put('CAB_FAN_L', running[0]);
    this.put('CAB_FAN_R', running[1]);
    this.put('PACK_BACKUP', !running.some(Boolean) && packs.some(Boolean));
    this.caution('CAB_L', failed[0] && !failed[1]);
    this.caution('CAB_R', failed[1] && !failed[0]);
    this.caution('CAB_BOTH', failed[0] && failed[1]);

    const computer = dc && !on('RESET_AEVC');
    const ground = !!SimVar.GetSimVarValue('SIM ON GROUND', 'bool');
    const engines = channels.some(n => !!SimVar.GetSimVarValue('GENERAL ENG COMBUSTION:' + n, 'bool'));
    const override = on('EXTRACT_OVRD');
    const demand = ditch ? 0 : override ? 0.5 : ground && !engines ? 1 : 0;
    if (computer && !on('OVBD_JAM')) this.ovbd = approach(this.ovbd, demand, dt / 2);
    const valid = computer && !on('OVBD_SIGNAL_LOST');
    this.valveTime = valid && this.ovbd !== demand ? this.valveTime + dt : 0;
    const jam = this.valveTime > 3;
    const fan = ac.some(Boolean) && !on('EXTRACT_FAIL');
    const supply = running.some(Boolean) || packs.some(Boolean);
    const low = computer && ac.some(Boolean) && (!fan || on('EXTRACT_LOW_FLOW'));
    this.put('AVNCS_FLOW', fan && supply);
    this.put('EXTRACT_RUNNING', fan);
    this.put('OVBD_POSITION', this.ovbd * 100);
    this.put('OVBD_VALID', valid);
    this.put('OVBD_FAULT', jam);
    this.put('UNDERFLOOR_OPEN', computer && demand === 0);
    this.put('EXTRACT_LOW', low);
    this.put('EXTRACT_FAULT', low && !override);
    this.caution('EXTRACT', low && !override);
    this.caution('OVBD', dc && (jam || !valid));
  }


  // R05. Two independent actuator pairs. An isolated compartment must not
  // report a disagreement merely because its overhead pushbutton is still on.
  private cargo(dt: number, dc: boolean, ac: boolean[], ditch: boolean, packs: boolean[], smoke: boolean[]) {
    const reset = on('COND_FANS_RESET');
    const door = SimVar.GetSimVarValue('INTERACTIVE POINT OPEN:4', 'percent') > 0;
    const controller = dc && channels.some(n => !on('RESET_VENT_LANE_' + n));
    const both = packs.every(Boolean);
    const coldFail = on('COOL_FAIL') || on('COLD_JAM');
    const coldDemand = controller && both && !smoke[0] && !on('COOL_FAIL') && !ditch && !on('FWD_ISOL_OFF')
      ? limited(input('COOLING'), 2) / 2 : 0;
    if (!on('COLD_JAM')) this.cooling = approach(this.cooling, coldDemand, dt / 2);
    this.put('COLD_POSITION', this.cooling * 100);
    this.put('COLD_AMBER', coldFail || !both);
    this.put('PACK_LIMIT', !both);
    this.caution('LANES', dc && !controller);
    const hot1 = !!read('COND_HOT_AIR_1_OPEN');
    const hot2 = !!read('COND_HOT_AIR_2_OPEN');
    const cross = hot1 !== hot2 && !on('HOT_X_JAM');
    this.put('HOT_X_OPEN', cross);
    this.put('HOT_X_FAULT', hot1 !== hot2 && !cross);
    this.zones.forEach((zone, i) => {
      const bulk = i === 1;
      const k = bulk ? 'BULK_' : 'FWD_';
      const fan = bulk ? 'AFT_' : 'FWD_'; // Existing 285VU thermal cut-out inputs.
      const open = controller && !on(k + 'ISOL_OFF') && !smoke[i];
      // DSC-21-40-20 specifies outlet-only isolation for BULK during ditching.
      const inlet = Number(open && (bulk || !ditch));
      const outlet = Number(open && !ditch);
      if (dc && !on(k + 'INLET_JAM')) zone.inlet = approach(zone.inlet, inlet, dt / 2);
      if (dc && !on(k + 'OUTLET_JAM')) zone.outlet = approach(zone.outlet, outlet, dt / 2);
      const mismatch = zone.inlet !== inlet || zone.outlet !== outlet;
      zone.stuckTime = controller && mismatch ? zone.stuckTime + dt : 0;
      const fault = zone.stuckTime > 3;
      this.put(k + 'INLET', zone.inlet * 100);
      this.put(k + 'OUTLET', zone.outlet * 100);
      this.put(k + 'ISOL_FAULT', fault);
      this.caution(k + 'ISOL', fault);

      if (on(fan + 'FAN_OVHT')) zone.fanTrip = true;
      else if (dc && reset && !this.reset) zone.fanTrip = false;
      const available = ac[i] && !zone.fanTrip && !on(k + 'FAN_FAIL');
      const demand = !!outlet && !mismatch;
      const flow = demand && available;
      this.put(fan + 'FAN_AVAILABLE', available);
      this.put(fan + 'FAN_RUNNING', flow);
      this.caution(k + 'VENT', demand && !available && ac.some(Boolean));

      // The centre detent is zero on the LVar, signed travel is +/-10 degrees.
      const selected = 5 + limited(10 + input(k + 'TEMP_SEL'), 20);
      const doorMask = input('DOOR_UNLOCKED_MASK') | input('DOOR_NOT_LOCKED_MASK') | input('DOOR_INVALID_MASK');
      const doorOpen = door || on(k + 'DOOR_OPEN') || !!(doorMask & (bulk ? 1024 : 256));
      const hot = !on('BULK_HOT_OFF');
      const supply = bulk ? hot : !!read('OVHD_COND_HOT_AIR_PB_IS_ON')
        && (hot1 || (hot2 && cross));
      const broken = on(k + 'HEAT_FAIL');
      const enabled = flow && supply && !doorOpen && !zone.heatTrip && !broken;
      zone.heat = enabled ? (bulk ? Number(zone.air < selected) : limited((selected - zone.air) / 6, 1)) : 0;
      const cabin = read(bulk ? 'COND_AFT_TEMP' : 'COND_FWD_TEMP');
      const outside = SimVar.GetSimVarValue('AMBIENT TEMPERATURE', 'celsius');
      const altitude = SimVar.GetSimVarValue('PRESSURE ALTITUDE', 'feet');
      const cold = Math.max(altitude < 20000 ? 5 : -50, read('COND_PACK_2_OUTLET_TEMPERATURE'));
      const mixed = bulk || !packs[1] ? cabin : cabin + (cold - cabin) * this.cooling * 0.8;
      const source = flow ? mixed + zone.heat * 24 : zone.air;
      zone.duct += (source - zone.duct) * (1 - Math.exp(-dt / 9));
      const sensed = on(k + 'DUCT_SENSOR_OVERRIDE') ? input(k + 'DUCT_SENSOR_C') : zone.duct;
      const target = doorOpen ? outside : flow ? 0.88 * sensed + 0.12 * outside : outside;
      zone.air += (target - zone.air) * (1 - Math.exp(-dt / (doorOpen ? 50 : flow ? 240 : 2400)));
      zone.overheatTime = sensed > 88 ? zone.overheatTime + dt : 0;
      if (bulk && sensed > 88) {
        zone.heatTrip = true;
        zone.heat = 0;
      } else if (bulk && sensed < 70 && !hot) zone.heatTrip = false;
      this.put(k + 'SELECTED', selected);
      this.put(k + 'TEMP', zone.air);
      this.put(k + 'DUCT', sensed);
      this.put(k + 'HEAT', 100 * zone.heat);
      this.put(k + 'HEAT_FAULT', broken || zone.heatTrip);
      this.put(k + 'DUCT_AMBER', zone.overheatTime >= 5);
      this.caution(k + 'HEAT', dc && broken);
      this.caution(k + 'OVHT', dc && (bulk ? zone.heatTrip : zone.overheatTime >= 5));
    });
    this.put('COND_FAN_FAULT', dc && this.zones.some(z => z.fanTrip));
    this.reset = reset;
  }


  // R04. Each bit is one detector, adjacent pairs share a ceiling cavity.
  // A single valid vote is enough only if its partner has failed.
  private detect(k: string, count: number) {
    const bad = input(k + '_DET_FAIL');
    const active = input(k + '_DETECTORS') & ~bad;
    let votes = 0;
    for (let i = 0; i < count; i++) {
      if (!(active & (1 << i))) continue;
      if (bad & (1 << (i ^ 1))) return true;
      votes++;
    }
    return votes >= 2;
  }

  private protection(dt: number, dc: boolean) {
    const sdf = channels.map(n => dc && !on('RESET_SDF_' + n) && !on('RESET_CIDS_' + n));
    const valid = sdf.some(Boolean);
    const testHeld = valid && on('SMOKE_TEST');
    this.testTime = testHeld ? this.testTime + dt : 0;
    const test = this.testTime >= 3;
    // Model the two approximately 25 s SDF warning windows, 30 s apart.
    // The test sequencer spacing within each window is an approximation.
    const windows = sdf.map((ok, i) => ok ? this.testTime - 3 - 30 * i : -1);
    const signal = (i: number) => windows.some(t => t >= i && t < 25);
    this.avionicsTime = valid && this.detect('AVNCS', 2) ? this.avionicsTime + dt : 0;
    const fwd = signal(0) || (valid && this.detect('FWD', 4));
    const aft = signal(1) || (valid && this.detect('AFT', 4));
    const bulk = signal(2) || (valid && this.detect('BULK', 2));
    const avncs = signal(3) || this.avionicsTime > 5;
    this.put('FWD_SMOKE', fwd);
    this.put('AFT_SMOKE', aft || bulk);
    this.put('BULK_SMOKE', bulk);
    this.put('AVNCS_SMOKE', avncs);
    this.put('SDF_TEST', test);
    this.caution('FWD_SMOKE', fwd);
    this.caution('AFT_SMOKE', aft || bulk);
    this.caution('AVNCS_SMOKE', avncs);
    this.caution('SDF_FAIL', dc && !valid);
    this.caution('FWD_DET', valid && !!input('FWD_DET_FAIL'));
    this.caution('AFT_DET', valid && (!!input('AFT_DET_FAIL') || !!input('BULK_DET_FAIL')));
    this.caution('AVNCS_DET', valid && !!input('AVNCS_DET_FAIL'));

    // Both compartments compete for the same two bottles. Once a discharge
    // head fires its route is irreversible for this flight, even across a bus loss.
    for (const [j, route] of this.routed.entries()) {
      if (route) this.bottleTime[j] += dt;
    }
    for (const [i, k] of ['FWD', 'AFT'].entries()) {
      const press = on(k + '_AGENT');
      const fire = dc && press && !this.pressed[i] && !!read('CARGOSMOKE_DISCH' + (i + 1) + 'LOCK_TOGGLE');
      this.pressed[i] = press;
      const squibs = channels.map(n => (input(k + '_SQUIB_FAIL_' + n) & 3) !== 3);
      this.put(k + '_SQUIB', test && squibs.every(Boolean));
      for (const [j, n] of channels.entries()) {
        const empty = on('BTL_' + n + '_LOW');
        this.caution(k + '_BTL_' + n, valid && (!squibs[j] || empty));
        if (fire && !this.routed[j] && squibs[j] && !empty) this.routed[j] = i + 1;
      }
    }
    const b1 = this.routed[0] ? limited(this.bottleTime[0] / 60, 1) : 0;
    const b2 = this.routed[1] ? limited((this.bottleTime[1] - 60) / (260 * 60), 1) : 0;
    for (const [j, fraction] of [b1, b2].entries()) {
      const k = 'BTL_' + (j + 1);
      this.put(k + '_ROUTE', this.routed[j]);
      this.put(k + '_PCT', on(k + '_LOW') ? 0 : 100 * (1 - fraction));
      this.put(k + '_DISCH', dc && (test || fraction >= 1));
    }
    return [test || fwd, test || aft || bulk];
  }

  update(dt: number, fanFaults: boolean[]) {
    this.alerts.clear();
    const ac = channels.map(n => !!read('ELEC_AC_' + n + '_BUS_IS_POWERED'));
    const dc = !!read('ELEC_DC_ESS_BUS_IS_POWERED');
    const ditch = !!read('OVHD_PRESS_DITCHING_PB_IS_ON');
    const packs = channels.map(n => !!read('COND_PACK_FLOW_VALVE_' + n + '_IS_OPEN'));
    for (const [i, key] of ['CKPT', 'FWD', 'AFT'].entries()) {
      const t = read('COND_' + key + '_DUCT_TEMP');
      this.ducts[i] = t > 88 || (this.ducts[i] && t >= 70);
      this.put(key + '_CAB_AMBER', this.ducts[i]);
    }
    this.ventilation(dt, dc, ac, ditch, packs, fanFaults);
    const smoke = this.protection(dt, dc);
    this.cargo(dt, dc, ac, ditch, packs, smoke);
    return this.alerts;
  }
}
