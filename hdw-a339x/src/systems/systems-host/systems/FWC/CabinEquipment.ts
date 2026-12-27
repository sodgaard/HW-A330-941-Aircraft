// A330-941 CEB DSC-23-10-40, 23-20-20/30, 31-60 and 35-20/30.
// The FWC schedules the update. Controls and receiving stations use independent
// inputs so a call or lamp test cannot write a pressure, a fault or a reply.
const readCabinValue = (name: string) => SimVar.GetSimVarValue('L:' + name, 'number');
const cabinSwitch = (name: string) => !!readCabinValue(name);
const equipmentInput = (name: string) => cabinSwitch('A32NX_A339_' + name);
const cabinStations = ['FLT_REST', 'CAB_REST', 'PURS', 'FWD', 'MID', 'EXIT', 'AFT', 'ALL'];

export class CabinEquipment {
  private readonly last = new Map<string, number>();
  private readonly controls = new Map<string, boolean>();
  private destination = 0;
  private director = 0;
  private groundLight = false;
  private att = 0;
  private mech = 0;
  private buzz = 0;
  private silenced = false;
  private flash = 0;
  private chime = 0;
  private chimeStation = 0;
  private emergency = false;
  private elapsed = 0;
  private eraseTime = 0;
  private testTime = 0;
  private testFault = false;
  private previousPower = false;
  private previousEngine = false;
  private lastReset = false;
  private doors = false;
  private latchTime = 0;
  private generator = 0;
  private spent = false;
  private readonly cylinders = [1700, 1700];

  private write(name: string, value: boolean | number) {
    const n = Number(value);
    if (this.last.get(name) !== n) {
      this.last.set(name, n);
      SimVar.SetSimVarValue('L:A32NX_' + name, 'number', n);
    }
  }

  private rising(key: string, level: boolean) {
    const edge = level && !this.controls.get(key);
    this.controls.set(key, level);
    return edge;
  }

  private fanTrips = [false, false];
  private oversteer = false;
  private wheelSignalValid = false;

  // 285VU. Service jacks are independent of the mechanical call horn.
  private maintenance(ground: boolean, dc: boolean, ac: boolean) {
    const override = cabinSwitch('A32NX_SVGEINT_OVRD_ON');
    const compressed = cabinSwitch('A32NX_LGCIU_1_LEFT_GEAR_COMPRESSED')
      || cabinSwitch('A32NX_LGCIU_1_RIGHT_GEAR_COMPRESSED');
    const service = dc && ((ground && compressed) || override);
    this.write('A339_SERVICE_INTERPHONE', service);
    this.write('A339_SERVICE_JACK_CONNECTED', service && equipmentInput('SERVICE_JACK'));

    // The FWD and AFT thermal cut-outs can trip separately. Resetting while hot
    // cannot force a fan to run. The two cargo ventilation controls are separate.
    const reset = this.rising('fan_reset', equipmentInput('COND_FANS_RESET'));
    const feeds = [ac, cabinSwitch('A32NX_ELEC_AC_2_BUS_IS_POWERED')];
    for (const [i, zone] of ['FWD', 'AFT'].entries()) {
      if (equipmentInput(zone + '_FAN_OVHT')) this.fanTrips[i] = true;
      else if (dc && reset) this.fanTrips[i] = false;
      const available = feeds[i] && !this.fanTrips[i];
      this.write('A339_' + zone + '_FAN_AVAILABLE', available);
      this.write('A339_' + zone + '_FAN_RUNNING', available && equipmentInput(zone + '_FAN_DEMAND'));
    }
    this.write('A339_COND_FAN_FAULT', dc && this.fanTrips.some(Boolean));

    // DSC-32-20-20. The steering animation maps 0.5 to straight ahead. Ignore
    // uninitialised zero until a valid centred or moving sample has arrived.
    const animation = readCabinValue('A32NX_NOSE_WHEEL_POSITION');
    if (animation > 0 && animation < 1) this.wheelSignalValid = true;
    const towAngle = Math.abs(readCabinValue('A32NX_A339_TOW_ANGLE_DEG'));
    const angle = Math.max(towAngle, this.wheelSignalValid ? Math.abs(animation - 0.5) * 360 : 0);
    const exceeded = this.rising('oversteer', ground && dc && angle > 93);
    const acknowledge = this.rising('towing_reset', equipmentInput('NWS_TOWING_RESET'));
    if (exceeded) this.oversteer = true;
    if (ground && dc && acknowledge) this.oversteer = false;
    this.write('A339_NWS_OVERSTEER', dc && ground && this.oversteer);
    this.write('A339_NLG_OVERSTEER_LIGHT', dc && ground && this.oversteer);

    // Independent simulator fire detection, with a separate failure input.
    this.write('A339_APU_FIRE_SIGNAL', !!SimVar.GetSimVarValue('APU ON FIRE DETECTED', 'bool')
      || equipmentInput('APU_FIRE_DETECTED'));
  }

  update(dt: number, phase: number, altitude: number, cpc1: number, cpc2: number) {
    const ground = !!SimVar.GetSimVarValue('SIM ON GROUND', 'bool');
    // Provisional bus assignments pending the aircraft wiring manual.
    const dc = cabinSwitch('A32NX_ELEC_DC_ESS_BUS_IS_POWERED');
    const ac = cabinSwitch('A32NX_ELEC_AC_1_BUS_IS_POWERED');
    this.maintenance(ground, dc, ac);
    this.calls(dt, dc, phase);
    const cvr = this.recorder(dt, ac, ground);
    const oxygen = this.oxygen(dt, dc, ground, altitude, cpc1, cpc2);
    return { cvr, dfdr: ac && equipmentInput('DFDR_FAIL'), oxygen };
  }

  private calls(dt: number, power: boolean, phase: number) {
    // 261VU / 262VU. Only the cabin-call path uses the simulated CIDS
    // directors. The independent MECH horn and its ground latch remain powered.
    const d1 = power && !equipmentInput('RESET_CIDS_1');
    const d2 = power && !equipmentInput('RESET_CIDS_2');
    if (!d1 || !d2 || !this.director) this.director = d1 ? 1 : d2 ? 2 : 0;
    this.write('A339_CIDS_DIRECTOR', this.director);
    const reset = !power || equipmentInput('HANDSET_RESET');
    const cabinReset = reset || !this.director;
    const acpReset = equipmentInput('ACP_RESET_L') || equipmentInput('ACP_RESET_R');
    const incoming = !cabinReset && equipmentInput('EMER_IN');
    const outgoing = !cabinReset && cabinSwitch('A32NX_CALLS_EMER_ON');
    const priority = outgoing || incoming;
    const cabin = !cabinReset && equipmentInput('CAB_CALL_IN');
    const ground = !reset && equipmentInput('MECH_IN');
    const fromCabin = this.rising('att', cabin);
    const fromGround = this.rising('mech', ground);
    const fromEmergency = this.rising('priority', incoming);
    const inhibited = [3, 4, 5, 7, 8].includes(phase);
    this.flash = (this.flash + dt) % 1;
    this.chime = Math.max(0, this.chime - dt);
    this.buzz = Math.max(0, this.buzz - dt);
    this.att = Math.max(0, this.att - dt);
    this.mech = Math.max(0, this.mech - dt);
    if (fromGround || fromCabin || fromEmergency) this.silenced = false;
    if (fromCabin || fromEmergency) {
      this.att = 60;
      this.buzz = inhibited ? 0 : fromEmergency ? 3 : 1;
    }
    if (ground && !this.silenced) this.mech = 60;
    if (acpReset || reset) {
      this.silenced = true;
      this.mech = this.att = this.buzz = 0;
    }
    if (reset) {
      if (cabinSwitch('A32NX_CALLS_EMER_ON')) SimVar.SetSimVarValue('L:A32NX_CALLS_EMER_ON', 'bool', 0);
      if (equipmentInput('EMER_IN')) SimVar.SetSimVarValue('L:A32NX_A339_EMER_IN', 'bool', 0);
    }
    if (cabinReset) {
      this.att = this.buzz = 0;
      this.chime = this.destination = 0;
    }
    if (priority !== this.emergency) {
      this.destination = priority ? 9 : 0;
      this.chime = 0;
      this.emergency = priority;
    }
    const horn = power && cabinSwitch('PUSH_OVHD_CALLS_MECH');
    if (!power || equipmentInput('HORN_RESET')) this.groundLight = false;
    else if (horn) this.groundLight = true;
    this.write('A339_GROUND_CALL', horn && !equipmentInput('HORN_RESET'));
    this.write('A339_EXT_COCKPIT_CALL', this.groundLight);
    cabinStations.forEach((station, i) => {
      const pressed = this.rising(station, cabinSwitch('PUSH_OVHD_CALLS_' + station));
      if (!cabinReset && !priority && pressed && (i > 1 || !equipmentInput(station + '_ABSENT'))) {
        this.destination = this.chimeStation = i + 1;
        this.chime = 0.35;
        // Preserve the existing simulator's cabin-ready shortcut for the original three stations.
        if ([4, 7, 8].includes(this.destination)) SimVar.SetSimVarValue('L:A32NX_CABIN_READY', 'bool', 1);
      }
    });
    cabinStations.slice(0, 7).forEach((station, i) => {
      const fitted = i > 1 || !equipmentInput(station + '_ABSENT');
      this.write('A339_CALL_' + station, fitted && (this.destination === i + 1 || this.destination >= 8));
    });
    this.write('A339_CALL_PRIORITY', priority);
    this.write('A339_EMER_LAMPS', incoming ? this.flash < 0.5 : outgoing);
    this.write('A339_CALL_DEST', this.destination);
    this.write('A339_CALL_CHIMES', outgoing ? 3 : this.destination && !priority ? 1 : 0);
    this.write('A339_CALL_FWD_SOUND', this.chime > 0 && ![5, 6, 7].includes(this.chimeStation));
    this.write('A339_CALL_AFT_SOUND', this.chime > 0 && [5, 6, 7].includes(this.chimeStation));
    this.write('A339_CALL_EMER_SOUND', outgoing);
    this.write('A339_ACP_ATT', (this.att > 0 || outgoing) && this.flash < 0.5);
    this.write('A339_ACP_MECH', this.mech > 0 && this.flash < 0.5);
    this.write('A339_CALL_BUZZER', (ground && !this.silenced) || (!inhibited && this.buzz > 0 && (this.buzz - 0.001) % 1 > 0.45));
  }

  private recorder(dt: number, power: boolean, ground: boolean) {
    const engine = !!SimVar.GetSimVarValue('GENERAL ENG COMBUSTION:1', 'bool') ||
      !!SimVar.GetSimVarValue('GENERAL ENG COMBUSTION:2', 'bool');
    if (!power || engine) this.elapsed = 0;
    else if (!this.previousPower || this.previousEngine) this.elapsed = 300;
    else this.elapsed = Math.max(0, this.elapsed - dt);
    this.previousPower = power;
    this.previousEngine = engine;
    const manual = cabinSwitch('A32NX_RCDR_GROUND_CONTROL_ON');
    if (manual && (!power || engine || !ground)) SimVar.SetSimVarValue('L:A32NX_RCDR_GROUND_CONTROL_ON', 'bool', 0);
    const active = power && (manual || this.elapsed > 0 || engine || !ground);
    const fail = equipmentInput('CVR_FAIL');
    const test = active && cabinSwitch('A32NX_RCDR_TEST');
    if (!active) {
      this.testFault = false;
      this.testTime = 0;
    } else if (this.rising('test', test)) {
      this.testTime = 5;
    } else if (this.testTime > 0) {
      this.testTime = Math.max(0, this.testTime - dt);
      if (!this.testTime) this.testFault = fail || equipmentInput('CVR_TEST_FAIL');
    }
    const erase = active && !fail && ground && cabinSwitch('A32NX_PARK_BRAKE_LEVER_POS') &&
      cabinSwitch('A32NX_RCDR_ERASE');
    this.eraseTime = erase ? Math.min(2, this.eraseTime + dt) : 0;
    // Simulate only the CVR control state. Never capture audio or touch flight logs.
    this.write('A339_CVR_ERASE_COMPLETE', this.eraseTime >= 2);
    this.write('A339_CVR_TONE', (erase || (test && !fail && !equipmentInput('CVR_TEST_FAIL'))) && !equipmentInput('HEADSET_UNPLUGGED'));
    this.write('A339_RCDR_TIMER', Math.ceil(this.elapsed));
    this.write('A339_CVR_ACTIVE', active && !fail);
    this.write('A339_DFDR_ACTIVE', active && !equipmentInput('DFDR_FAIL'));
    return active && (this.testFault || (fail && !this.testTime));
  }

  // CPC vote values are -1 failed, 0 normal, 1 excessive. A separate pressure
  // switch releases the masks. The two CPC votes only select the memo colour.
  private oxygen(dt: number, power: boolean, ground: boolean, altitude: number, a: number, b: number) {
    const supply = !cabinSwitch('PUSH_OVHD_OXYGEN_CREW');
    let advisory = false;
    for (let i = 0; i < 2; i++) {
      const id = i + 1;
      const demand = Number(equipmentInput('MASK_IN_USE:' + id)) + Number(equipmentInput('MASK_IN_USE:' + (id + 2)));
      const valve = supply && !equipmentInput('OXY_VALVE_FAIL:' + id);
      // Nominal source and draw are simulator estimates. The regulator is upstream of the shutoff.
      if (this.rising('service' + id, ground && equipmentInput('OXY_SERVICE:' + id))) {
        this.cylinders[i] = Math.min(2000, Math.max(0, readCabinValue('A32NX_A339_OXY_FILL:' + id)));
      }
      const rate = (valve && !equipmentInput('OXY_REG_FAIL:' + id) ? demand * 0.25 : 0) + (equipmentInput('OXY_LEAK:' + id) ? 5 : 0);
      const psi = Math.max(0, this.cylinders[i] - dt * rate);
      this.cylinders[i] = psi;
      const regulated = equipmentInput('OXY_REG_FAIL:' + id) ? 0 : Math.min(psi, 70);
      this.write('A339_OXY_PSI:' + id, Math.floor(psi));
      this.write('A339_OXY_REG_LOW:' + id, regulated < 50);
      this.write('A339_OXY_FEED:' + id, valve ? regulated : 0);
      advisory = advisory || psi < 500;
    }
    this.write('A339_OXY_ADVISORY', advisory);
    const reset = cabinSwitch('A32NX_OXYGEN_TMR_RESET');
    const release = power && !reset && (altitude > 14000 || equipmentInput('MASK_MAN_ON'));
    if (release && !this.doors) {
      this.doors = true;
      this.latchTime = 0;
    }
    if (equipmentInput('MASK_MAN_ON')) SimVar.SetSimVarValue('L:A32NX_A339_MASK_MAN_ON', 'bool', 0);
    if (power && reset && !this.lastReset) this.latchTime = 0;
    this.lastReset = power && reset;
    if (ground && reset && equipmentInput('MASKS_RESTOWED') && altitude < 14000) this.doors = false;
    if (this.doors && power && !reset) this.latchTime += dt;
    const solenoid = power && !reset && this.doors && (this.latchTime <= 30 || equipmentInput('MASK_TIMER_FAIL'));
    if (ground && !this.doors && equipmentInput('GENERATORS_REPLACED')) {
      this.spent = false;
      this.generator = 0;
    }
    if (this.doors && !this.spent && equipmentInput('PAX_MASK_PULL')) {
      this.generator = 900;
      this.spent = true;
    }
    this.generator = Math.max(0, this.generator - dt);
    this.write('A339_PAX_OXY_SECONDS', Math.ceil(this.generator));
    this.write('A339_MASK_SOLENOIDS', solenoid);
    this.write('A339_MASK_PA', power && !reset && this.doors && this.latchTime < 15);
    this.write('OXYGEN_TMR_RESET_FAULT', solenoid && this.latchTime > 30);
    this.write('OXYGEN_MASKS_DEPLOYED', this.doors);
    this.write('OXYGEN_PASSENGER_LIGHT_ON', this.doors && !reset);
    const confirmed = (a === 1 && b !== 0) || (b === 1 && a !== 0);
    const memo = this.doors && !reset ? (confirmed ? 1 : 2) : 0;
    this.write('A339_OXY_MEMO', memo);
    return memo;
  }
}
