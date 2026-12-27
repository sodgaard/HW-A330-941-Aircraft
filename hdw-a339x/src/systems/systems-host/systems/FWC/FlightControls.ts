// SPDX-License-Identifier: GPL-3.0
// Cebu DSC-27-10-20, -20-10-60 and -20-30. Adapter for the existing FBW actuator model.
// PRIM 3 switches only the third spoiler channel. Authority below is a supervisory
// calculation, not a third set of control laws. Keep both underlying FACs in service.
const channels = [
  ['PRIM_1', 'ELAC_1', 'ESS'],
  ['PRIM_2', 'ELAC_2', '2'],
  ['PRIM_3', 'SEC_3', '2'],
  ['SEC_1', 'SEC_1', 'ESS'],
  ['SEC_2', 'SEC_2', '2'],
] as const;
const read = (key: string) => SimVar.GetSimVarValue('L:A32NX_' + key, 'number');

export class FlightControls {
  private readonly last = new Map<string, number>();
  private readonly lanes = channels.map(() => ({ powered: false, elapsed: 0, flash: false }));
  private dampFault = false;

  private put(key: string, value: boolean | number) {
    const n = Number(value);
    if (this.last.get(key) !== n) {
      this.last.set(key, n);
      SimVar.SetSimVarValue('L:A32NX_A339_' + key, 'number', n);
    }
  }

  update(dt: number, normalLaw: boolean, fcdcFaults: boolean[]) {
    const ground = !!SimVar.GetSimVarValue('SIM ON GROUND', 'bool');
    const alerts = new Set<string>();
    const available = channels.map(([key, native, bus], i) => {
      const lane = this.lanes[i];
      const powered = !!read('ELEC_DC_' + bus + '_BUS_IS_POWERED');
      const selected = !!read(native + '_PUSHBUTTON_PRESSED');
      const primary = key.startsWith('PRIM');
      const invalid = native.startsWith('ELAC')
        ? !read(native + '_DIGITAL_OP_VALIDATED')
        : !!read(native + '_FAULT_LIGHT_ON');
      if (powered && !lane.powered) lane.flash = !primary && selected;
      lane.powered = powered;
      if (!powered || !selected) lane.flash = false;
      lane.elapsed = powered && selected ? lane.elapsed + dt : 0;
      // Provisional lamp timing. Keep the computer unavailable until its own feedback is healthy.
      const testing = lane.elapsed < 1;
      const failed = selected && powered && (invalid || fcdcFaults[i]);
      const flash = lane.flash && !testing && !failed && lane.elapsed < 1.35;
      const healthy = powered && selected && !testing && !failed;
      this.put(key + '_FAULT', powered && selected && (failed || (primary && testing) || flash));
      this.put(key + '_AVAILABLE', healthy);
      if (failed && !testing) alerts.add(key);
      return healthy;
    });

    // Authority codes 1..3 PRIM, 4..5 SEC, 0 none. Hydraulic jack faults not yet modelled here.
    const [p1, p2, p3, s1, s2] = available;
    const first = p1 ? 1 : p2 ? 2 : 0;
    this.put('FCTL_ELEV_SOURCE', first || (s1 ? 4 : 0));
    this.put('FCTL_THS_SOURCE', first || (p3 ? 3 : 0));
    this.put('FCTL_OUTER_L_SOURCE', p3 ? 3 : s1 ? 4 : 0);
    this.put('FCTL_OUTER_R_SOURCE', p3 ? 3 : s2 ? 5 : 0);

    const off = !!read('A339_TURB_DAMP_OFF');
    const fault = !!read('A339_TURB_DAMP_FAILURE');
    this.dampFault = fault || (this.dampFault && !ground);
    if (this.dampFault && (p1 || p2 || p3)) alerts.add('TURB_DAMP');
    const speed = SimVar.GetSimVarValue('AIRSPEED INDICATED', 'knots');
    const vmax = read('SPEEDS_VMAX');
    const vls = read('SPEEDS_VLS');
    const inEnvelope = speed > 200 && speed <= vmax && vls > 0 && speed >= vls;
    // Enable signal only. Nz/Ny structural feedback awaits an airframe response model.
    this.put('TURB_DAMP_ENABLED', !ground && inEnvelope && (normalLaw || !!read('AUTOPILOT_ACTIVE')) &&
      (p1 || p2 || p3) && !off && !this.dampFault);
    return { alerts, off };
  }
}
