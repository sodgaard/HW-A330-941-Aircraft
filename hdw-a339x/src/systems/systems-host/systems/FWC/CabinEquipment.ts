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

  private oversteer = false;
  private wheelSignalValid = false;

  // 285VU. Service jacks are independent of the mechanical call horn.
  private maintenance(ground: boolean, dc: boolean) {
    const override = cabinSwitch('A32NX_SVGEINT_OVRD_ON');
    const compressed = cabinSwitch('A32NX_LGCIU_1_LEFT_GEAR_COMPRESSED')
      || cabinSwitch('A32NX_LGCIU_1_RIGHT_GEAR_COMPRESSED');
    const service = dc && ((ground && compressed) || override);
    this.write('A339_SERVICE_INTERPHONE', service);
    this.write('A339_SERVICE_JACK_CONNECTED', service && equipmentInput('SERVICE_JACK'));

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
    this.maintenance(ground, dc);
    this.calls(dt, dc, phase);
    this.surveillance(dt, ac, dc);
    this.doorStatus(dc);
    this.locator(dt);
    const emitting = this.audio(dt);
    const cvr = this.recorder(dt, ac, ground);
    const oxygen = this.oxygen(dt, dc, ground, altitude, cpc1, cpc2);
    return { emitting, cvr, dfdr: ac && equipmentInput('DFDR_FAIL'), oxygen };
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
    const acpReset = equipmentInput('ACP_RESET_L') || equipmentInput('ACP_RESET_R') ||
      (cabinSwitch('A32NX_ELEC_DC_1_BUS_IS_POWERED') && !equipmentInput('ACP3_FAIL') && equipmentInput('ACP_RESET_3'));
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
    // CEB DSC-23-20-20 pp.2–3. White ON is steady in either direction.
    this.write('A339_EMER_ON_LIGHT', priority);
    this.write('A339_EMER_LAMPS', incoming ? this.flash < 0.5 : outgoing);
    this.write('A339_CALL_DEST', this.destination);
    this.write('A339_CALL_CHIMES', outgoing ? 3 : this.destination && !priority ? 1 : 0);
    this.write('A339_CALL_FWD_SOUND', this.chime > 0 && ![5, 6, 7].includes(this.chimeStation));
    this.write('A339_CALL_AFT_SOUND', this.chime > 0 && [5, 6, 7, 8].includes(this.chimeStation));
    this.write('A339_CALL_EMER_SOUND', outgoing);
    this.write('A339_ACP_ATT', (this.att > 0 || outgoing) && this.flash < 0.5);
    this.write('A339_ACP_MECH', this.mech > 0 && this.flash < 0.5);
    this.write('A339_CALL_BUZZER', (ground && !this.silenced) || (!inhibited && this.buzz > 0 && (this.buzz - 0.001) % 1 > 0.45));
  }

  // CEB DSC-23-10-40/50 and 23-20-40. Selection, reception, and transmitting
  // are independent. Simulator radios have a single shared mix. Never key a
  // real microphone or send an ATC message from the simulated PTT.
  private readonly txKeys = ['VHF1', 'VHF2', 'VHF3', 'HF1', 'HF2', 'INT', 'CAB', 'SAT1', 'SAT2'];
  private readonly receivers = ['VHF1', 'VHF2', 'VHF3', 'HF1', 'HF2', 'INT', 'CAB', 'SAT1', 'SAT2',
    'PA', 'VOR1', 'VOR2', 'ADF1', 'ADF2', 'ILS', 'MKR'];
  private selectedTx = 0;
  private emitting = 0;
  private emissionTime = 0;
  private readonly callsWaiting = new Set<string>();
  private previousAssignment = 1;
  private previousRoute = -1;
  private previousLeft = -1;
  private previousRight = -1;
  private backupActive = false;
  private savedLock = false;
  private identInputs = 0;

  private audio(dt: number) {
    const powered = cabinSwitch('A32NX_ELEC_DC_1_BUS_IS_POWERED') && !equipmentInput('ACP3_FAIL');
    const assignment = readCabinValue('A32NX_AUDIO_SWITCHING_KNOB');
    const captain = assignment === 0;
    const firstOfficer = assignment === 2;
    const transferred = captain || firstOfficer;
    const reset = equipmentInput('ACP_RESET_L') || equipmentInput('ACP_RESET_R') ||
      (powered && equipmentInput('ACP_RESET_3'));
    if (!powered) this.selectedTx = 0;
    let buzzer = false;
    this.txKeys.forEach((name, index) => {
      const press = this.rising('tx' + name, equipmentInput('ACP3_KEY_' + name));
      if (powered && press) this.selectedTx = this.selectedTx === index + 1 ? 0 : index + 1;
      const call = this.rising('call' + name, equipmentInput('SELCAL_' + name));
      if (powered && call) this.callsWaiting.add(name);
      if (!powered || reset) this.callsWaiting.delete(name);
      const pending = this.callsWaiting.has(name);
      buzzer ||= pending;
      const flash = this.flash < 0.5;
      const light = name === 'INT' ? this.mech > 0 : name === 'CAB' ? this.att > 0 || this.emergency : pending;
      this.write('A339_CALL_' + name + '_ACP3', powered && light && flash);
    });
    this.write('A339_SELCAL_BUZZER', buzzer);
    this.write('A339_ACP3_POWERED', powered);
    this.write('A339_ACP3_TX', this.selectedTx);
    this.write('A339_ACP3_OBSERVER', powered && !transferred);
    this.write('A339_AUDIO_CAPT', captain ? (powered ? 3 : 0) : equipmentInput('ACP1_FAIL') ? 0 : 1);
    this.write('A339_AUDIO_FO', firstOfficer ? (powered ? 3 : 0) : equipmentInput('ACP2_FAIL') ? 0 : 2);
    const voice = powered && equipmentInput('ACP3_VOICE');
    let mask = 0;
    let ident = 0;
    this.receivers.forEach((name, i) => {
      const knob = i < 3 ? 'VHF_' + 'LCR'[i] : name;
      const enabled = powered && cabinSwitch('XMLVAR_COM_3_' + knob + '_Switch_Down');
      const heard = enabled && !(voice && i >= 10 && i <= 13);
      if (heard) mask |= 1 << i;
      if (heard && i >= 10 && i <= 13) ident |= 1 << (i - 10);
      const volume = Math.min(1, Math.max(0, readCabinValue('XMLVAR_COM_3_Volume_' + knob)));
      this.write('A339_ACP3_LEVEL_' + name, heard ? volume : 0);
    });
    this.write('A339_ACP3_RX_MASK', mask);
    // DSC-23-10-50. Each ACP filters its own ident. MSFS combines the listeners.
    // Reconcile on input edges only, including a change on the displaced ACP.
    const sources = ['VOR1', 'VOR2', 'ADF1', 'ADF2'];
    const panelMask = (side: string) => sources.reduce((bits, name, i) =>
      bits | (cabinSwitch('XMLVAR_NAV_' + side + '_' + name + '_Switch_Down') ? 1 << i : 0), 0);
    const leftIdent = panelMask('L');
    const rightIdent = panelMask('R');
    const leftVoice = cabinSwitch('XMLVAR_NAV_L_VOICE_Switch_Down');
    const rightVoice = cabinSwitch('XMLVAR_NAV_R_VOICE_Switch_Down');
    const inputs = ident | (leftIdent << 4) | (rightIdent << 8) | (+leftVoice << 12) | (+rightVoice << 13);
    if (inputs !== this.identInputs || assignment !== this.previousAssignment) {
      const audible = ident | (captain || leftVoice ? 0 : leftIdent) | (firstOfficer || rightVoice ? 0 : rightIdent);
      const relevant = inputs | this.identInputs;
      sources.forEach((name, i) => {
        if (!(relevant & (0x111 << i))) return;
        const action = audible & (1 << i) ? 'ENABLE' : 'DISABLE';
        const radio = name === 'ADF1' ? 'ADF' : name;
        SimVar.SetSimVarValue('K:RADIO_' + radio + '_IDENT_' + action, 'number', 1);
      });
      this.identInputs = inputs;
    }

    // Only reroute transmitters on takeover, selection change, or restoration.
    // The pilot event also affects the FO. Always apply the FO selection last.
    const vhf = this.selectedTx >= 1 && this.selectedTx <= 3 ? this.selectedTx - 1 : 4;
    const left = readCabinValue('XMLVAR_COM_PANEL1_Transmit_Channel');
    const right = readCabinValue('XMLVAR_COM_PANEL2_Transmit_Channel');
    const lever = equipmentInput('ACP3_INT');
    const pa = powered && equipmentInput('ACP3_PA');
    const rad = powered && (equipmentInput('ACP3_RAD') || equipmentInput('ACP3_STICK_PTT'));
    const route = powered && !pa && (!lever || rad) ? vhf : 4;
    const changed = assignment !== this.previousAssignment;
    if (changed || (transferred && (route !== this.previousRoute ||
      this.previousLeft !== left || this.previousRight !== right))) {
      SimVar.SetSimVarValue('K:PILOT_TRANSMITTER_SET', 'number', captain ? route : left);
      SimVar.SetSimVarValue('K:COPILOT_TRANSMITTER_SET', 'number', firstOfficer ? route : right);
    }
    this.previousLeft = left;
    this.previousRight = right;
    this.previousRoute = route;
    this.write('A339_ACP3_MIX', mask & 7);
    this.previousAssignment = assignment;
    this.txKeys.forEach((name, i) => {
      const waiting = name.startsWith('SAT') && (equipmentInput(name + '_HOLD') || equipmentInput(name + '_DIAL'));
      this.write('A339_TX_' + name, powered && !pa && this.selectedTx === i + 1 && (!waiting || this.flash < 0.5));
    });
    this.write('A339_TX_PA', pa);
    this.write('A339_PA_ACTIVE', !!this.director && (pa || equipmentInput('PA_HANDSET') ||
      equipmentInput('PA_L') || equipmentInput('PA_R')));
    this.write('A339_VOICE', voice);
    const active = !powered ? 0 : pa ? 10 : rad ? this.selectedTx : lever ? 6 : 0;
    this.write('A339_ACP3_MIC', active);
    const radio = active >= 1 && active <= 5 ? active : 0;
    this.emissionTime = radio && radio === this.emitting ? this.emissionTime + dt : 0;
    this.emitting = radio;
    // CEB PRO-ABN-COM I. Timing cross-checked against LNI PRO-ABN-COM I.
    const prolonged = this.emissionTime > (radio <= 3 ? 30 : 60) ? radio : 0;
    this.write('A339_COM_EMITTING', prolonged);
    return prolonged;
  }

  private camera = 1;
  private cameraDelay = 0;
  private sinceRequest = Infinity;
  private lastPage = -1;
  private lastFailure = -1;
  private wasAdvisory = false;
  private videoInterrupted = false;
  private lastSelection = false;

  // CEB DSC-52-30-30. An ECAM page call takes priority until the crew
  // deliberately reselects video. Monitor the selector even with SD unpowered.
  private surveillance(dt: number, ac: boolean, dc: boolean) {
    const enabled = cabinSwitch('A32NX_OVHD_COCKPITDOORVIDEO_TOGGLE');
    const selected = cabinSwitch('PUSH_DOORPANEL_VIDEO');
    const available = ac && enabled && !equipmentInput('CDSS_FAIL');
    const displays = cabinSwitch('A32NX_ELEC_AC_2_BUS_IS_POWERED') &&
      cabinSwitch('A32NX_ELEC_AC_ESS_BUS_IS_POWERED') && !equipmentInput('EWD_FAIL') && !equipmentInput('SD_FAIL');
    const manual = readCabinValue('A32NX_ECAM_SD_CURRENT_PAGE_INDEX');
    const fail = readCabinValue('A32NX_ECAM_SFAIL');
    const advisory = equipmentInput('OXY_ADVISORY') || equipmentInput('SD_ADVISORY');
    const select = this.rising('cam', equipmentInput('CAM_SEL'));
    const request = this.rising('entry', equipmentInput('ENTRY_REQUEST'));
    this.sinceRequest += dt;
    this.cameraDelay = Math.max(0, this.cameraDelay - dt);
    if (!selected || !this.lastSelection) {
      this.camera = 1;
      this.cameraDelay = 0;
      this.videoInterrupted = false;
    }
    if (selected && this.lastSelection && (manual !== this.lastPage ||
      (fail >= 0 && fail !== this.lastFailure) || (advisory && !this.wasAdvisory) ||
      cabinSwitch('A32NX_ECP_DISCRETE_OUT_ALL') || !displays)) this.videoInterrupted = true;
    if (selected && available && displays && !this.videoInterrupted) {
      if (select && this.cameraDelay === 0) {
        this.camera = this.camera === 1 ? 2 : 1;
        this.cameraDelay = 0.8;
      }
      if (request && this.camera === 2 && this.sinceRequest >= 30) {
        this.camera = 1;
        this.cameraDelay = 0;
      }
    }
    if (request) this.sinceRequest = 0;
    this.lastPage = manual;
    this.lastFailure = fail;
    this.wasAdvisory = advisory;
    this.lastSelection = selected;
    if (!available) {
      this.camera = 1;
      this.cameraDelay = 0;
    }
    const lost = this.camera === 1 ? equipmentInput('CAM1_FAIL') :
      equipmentInput('CAM2_FAIL') && equipmentInput('CAM3_FAIL');
    const view = !displays || !selected || this.videoInterrupted ? 0 :
      !available || lost ? 4 : this.cameraDelay > 0 ? 3 : this.camera;
    this.write('A339_CDSS_VIEW', view);
    this.write('A339_CDSS_POWERED', available);
    this.write('A339_VIDEO_OFF', !enabled);
    // TAP-fit backup controls are optional. The model exposes status in
    // the simulator only. It has no connection to a physical lock or camera.
    const mode = readCabinValue('A32NX_A339_LKG_MODE');
    const backup = mode === 1;
    const fault = backup && equipmentInput('LKG_BKUP_FAIL');
    const operative = dc && backup && !fault;
    this.write('A339_LKG_FAULT', fault);
    const requestOpen = operative && equipmentInput('LKG_GUARD') && equipmentInput('LKG_CTL');
    if (requestOpen && !this.backupActive) this.savedLock = cabinSwitch('A32NX_COCKPIT_DOOR_LOCKED');
    if (requestOpen !== this.backupActive) {
      SimVar.SetSimVarValue('L:A32NX_COCKPIT_DOOR_LOCKED', 'bool', requestOpen ? 0 : Number(this.savedLock));
      this.backupActive = requestOpen;
    }
    this.write('A339_LKG_OPEN', operative && (requestOpen || equipmentInput('DOOR_OPEN')));
    this.write('A339_LKG_BACKUP', operative);
    this.write('A339_LKG_NORMAL', dc && mode === 0 && !equipmentInput('LKG_NORMAL_FAIL'));
  }

  // CEB DSC-52-30-20. The five normal-channel lights identify failures,
  // not the door position. Backup and normal controller faults are separate.
  private readonly doorMonitors = ['TOP', 'MID', 'BOT', 'CHAN1', 'CHAN2'];

  private doorStatus(dc: boolean) {
    const normal = dc && readCabinValue('A32NX_A339_LKG_MODE') === 0;
    let fault = normal && equipmentInput('LKG_NORMAL_FAIL');
    for (const item of this.doorMonitors) {
      const bad = normal && equipmentInput('CDLS_' + item + '_FAIL');
      this.write('A339_CDLS_' + item, bad);
      fault ||= bad;
    }
    this.write('A339_CDLS_FAULT', fault);
  }

  // CEB DSC-23-40-30. Self-contained simulated ELT. No external transmission.
  // Local selector positions 0 ON, 1 ARMED and 2 momentary TEST/RESET.
  private eltInitialized = false;
  private impactLatched = false;
  private eltTestRemaining = 0;

  private locator(dt: number) {
    const selector = 'A32NX_A339_ELT_SELECTOR';
    const guarded = !equipmentInput('ELT_GUARD');
    let position = readCabinValue(selector);
    if (!this.eltInitialized || (position === 0 && guarded)) {
      this.eltInitialized = true;
      position = 1;
      SimVar.SetSimVarValue('L:' + selector, 'number', position);
    }
    const available = !equipmentInput('ELT_BATTERY_FAIL');
    const impact = this.rising('elt-impact', equipmentInput('ELT_IMPACT') ||
      SimVar.GetSimVarValue('CRASH FLAG', 'Enum') > 0);
    const reset = this.rising('elt-reset', position === 2 || cabinSwitch('A32NX_ELT_TEST_RESET'));
    this.eltTestRemaining = Math.max(0, this.eltTestRemaining - dt);
    if (!available || reset) {
      this.impactLatched = false;
      // The exact self-test duration is unverified.
      this.eltTestRemaining = available ? 1 : 0;
    } else if (position === 1 && impact) {
      this.impactLatched = true;
    }
    const active = available && (position === 0 || this.impactLatched);
    if (active) this.eltTestRemaining = 0;
    this.write('ELT_ON', active);
    this.write('A339_ELT_AUTO', available && this.impactLatched);
    this.write('A339_ELT_TESTING', this.eltTestRemaining > 0);
    this.write('A339_ELT_ON_TEST', active || this.eltTestRemaining > 0);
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
