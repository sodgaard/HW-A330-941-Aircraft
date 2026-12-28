// SPDX-License-Identifier: GPL-3.0
// CEB DSC-23-40-10, DSC-24-10-30-30, DSC-24-20 and DSC-34-20-40-40.
const getLeft = (key: string) => SimVar.GetSimVarValue('L:A32NX_' + key, 'number');
const selected = (key: string) => !!getLeft(key);
const setLeft = (key: string, value: boolean) => SimVar.SetSimVarValue('L:A32NX_' + key, 'Bool', Number(value));

export class LeftOverhead {
  private cabinHeld = false;
  private cabinAlert = false;
  private cockpitAlert = false;
  private hornSeconds = 0;
  private flashSeconds = 0;
  private pumpShed = false;
  private readonly last = new Map<string, boolean>();

  private output(key: string, value: boolean) {
    if (this.last.get(key) !== value) {
      this.last.set(key, value);
      setLeft('A339_' + key, value);
    }
  }

  private take(key: string) {
    const pressed = selected('A339_' + key);
    if (pressed) {
      setLeft('A339_' + key, false);
    }
    return pressed;
  }

  private evacuation(dt: number, powered: boolean) {
    const captainOnly = selected('EVAC_CAPT_TOGGLE');
    const cabin = selected('A339_EVAC_CABIN_CMD');
    const command = this.take('EVAC_PRESS');
    const silence = this.take('EVAC_HORN_OFF');
    const reset = this.take('EVAC_CABIN_RESET');
    this.hornSeconds = Math.max(0, this.hornSeconds - dt);

    if (!powered || (command && (this.cockpitAlert || this.cabinAlert))) {
      this.cockpitAlert = this.cabinAlert = false;
      this.hornSeconds = 0;
    } else if (command) {
      this.cockpitAlert = true;
      this.hornSeconds = 0;
    } else if (reset && this.cabinAlert) {
      this.cabinAlert = false;
      this.hornSeconds = 0;
    } else if (cabin && !this.cabinHeld && !this.cockpitAlert) {
      if (!captainOnly) {
        this.cabinAlert = true;
      }
      this.hornSeconds = this.cabinAlert ? Infinity : 3;
    }
    this.cabinHeld = cabin;
    if (silence) {
      this.hornSeconds = 0;
    }
    const alert = this.cabinAlert || this.cockpitAlert;
    this.flashSeconds = alert ? (this.flashSeconds + dt) % 1 : 0;
    this.output('EVAC_ACTIVE', alert);
    this.output('EVAC_FLASH', alert && this.flashSeconds < 0.5);
    this.output('EVAC_HORN', this.hornSeconds > 0);
    this.output('EVAC_CABIN_TONE', alert);
    this.output('EVAC_CABIN_RESET_LIGHT', alert && this.flashSeconds < 0.5);
  }

  update(dt: number) {
    const alerts = new Set<string>();
    const ac = selected('ELEC_AC_1_BUS_IS_POWERED');
    const dc = selected('ELEC_DC_ESS_BUS_IS_POWERED');
    this.evacuation(dt, dc || selected('ELEC_AC_STAT_INV_BUS_IS_POWERED'));

    // The FBW harness uses GPWS_FLAPS3 together with measured SFCC FAP 5.
    // The MCDU selects the threshold. Only the manual inhibit produces the FLP OFF memo.
    const three = selected('SPEEDS_LANDING_CONF3');
    if (three !== selected('GPWS_FLAPS3')) {
      setLeft('GPWS_FLAPS3', three);
    }
    const sysOff = selected('GPWS_SYS_OFF');
    const terrOff = selected('GPWS_TERR_OFF');
    const sysFail = ac && !sysOff && selected('GPWS_SYS_FAULT');
    const terrFail = ac && !terrOff && selected('GPWS_TERR_FAULT');
    const standby = ac && !terrFail && !terrOff &&
      ![1, 2, 3].some((i) => getLeft('ADIRS_ADIRU_' + i + '_STATE') === 2);
    this.output('GPWS_SYS_FAIL', sysFail);
    this.output('GPWS_TERR_FAIL', terrFail);
    if (ac && (sysOff || sysFail)) alerts.add('GPWS_SYS');
    if (terrFail) alerts.add('GPWS_TERR');
    this.output('TERR_STBY', standby);
    if (standby || terrFail || terrOff) {
      for (const side of [1, 2]) {
        const name = 'EFIS_TERR_' + side + '_ACTIVE';
        if (selected(name)) setLeft(name, false);
      }
    }

    // Distribution follows actual 2XE and ESS bus feedback, never the switch alone.
    const emer = selected('ELEC_CONTACTOR_2XE_IS_CLOSED');
    const recovery = selected('A339_LAND_RECOVERY');
    const normal = selected('ELEC_AC_1_BUS_IS_POWERED') || selected('ELEC_AC_2_BUS_IS_POWERED');
    const rat = emer && !selected('ELEC_AC_ESS_SHED_BUS_IS_POWERED');
    const fault = selected('OVHD_EMER_ELEC_RAT_AND_EMER_GEN_HAS_FAULT');
    if (fault) alerts.add('EMER_GEN');
    this.output('EMER_FAULT', fault);
    const emergency = !normal && emer;
    this.pumpShed = emergency && (this.pumpShed || recovery ||
      (rat && SimVar.GetSimVarValue('AIRSPEED INDICATED', 'knots') < 260));
    this.output('EMER_FUEL_SUPPLY', emergency && !this.pumpShed);
    this.output('EMER_ADR3_SHED', emergency && recovery);
    if (selected('A339_CG_EXCESS_AFT')) alerts.add('EXCESS_AFT_CG');
    return { alerts, standby };
  }
}
