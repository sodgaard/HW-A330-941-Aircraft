// Copyright (c) 2021-2023 FlyByWire Simulations
//
// SPDX-License-Identifier: GPL-3.0

// EngineControlA339X owns ignition. Keep maintenance power distinct from
// automatic aircraft power and from the engine-driven alternator.
export class A32NX_FADEC {
  private automaticSeconds = 0;
  private maintenanceSeconds = 0;
  private wasEnergized = false;
  private wasStopping = false;
  private wasIgnition = false;
  private wasSelected = false;
  private lastTime = NaN;
  private powered = false;

  constructor(private readonly engine: number) {}

  init() {
    this.update(0);
  }

  update(deltaTime: number) {
    // MCDU scheduling uses wall time. Maintenance time follows simulator time.
    const now = SimVar.GetSimVarValue('E:ABSOLUTE TIME', 'seconds');
    const elapsed = Number.isFinite(now) && Number.isFinite(this.lastTime)
      ? Math.max(0, now - this.lastTime)
      : Math.max(0, deltaTime / 1000);
    this.lastTime = now;

    const dc = !!SimVar.GetSimVarValue('L:A32NX_ELEC_DC_ESS_BUS_IS_POWERED', 'Bool');
    const selector = SimVar.GetSimVarValue('L:XMLVAR_ENG_MODE_SEL', 'Enum');
    const stopping = SimVar.GetSimVarValue(`L:A32NX_ENGINE_STATE:${this.engine}`, 'Number') === 4;
    const fire = !!SimVar.GetSimVarValue(`L:A32NX_FIRE_BUTTON_ENG${this.engine}`, 'Bool');
    // Retain the inherited alternator cut-in and aircraft feed pending a Trent 7000 wiring reference.
    const alternator = SimVar.GetSimVarValue(`TURB ENG N2:${this.engine}`, 'Percent') > 15;
    const onGround = !!SimVar.GetSimVarValue('SIM ON GROUND', 'Bool');
    const selected = !!SimVar.GetSimVarValue(`L:A32NX_OVHD_FADEC_${this.engine}`, 'Bool');

    this.automaticSeconds = Math.max(0, this.automaticSeconds - elapsed);
    if (!dc) {
      this.automaticSeconds = 0;
    } else if (!this.wasEnergized || (stopping && !this.wasStopping)) {
      this.automaticSeconds = 300;
    } else if (this.wasIgnition && selector !== 2) {
      this.automaticSeconds = Math.max(30, this.automaticSeconds);
    }

    // CEB DSC-70-90-30, 00019012.0003001. A held selection cannot restart
    // an expired or interrupted ground session when the inhibit clears.
    if (!selected || !dc || !onGround || fire || alternator) {
      this.maintenanceSeconds = 0;
    } else if (!this.wasSelected) {
      this.maintenanceSeconds = 30 * 60;
    } else {
      this.maintenanceSeconds = Math.max(0, this.maintenanceSeconds - elapsed);
    }

    this.wasEnergized = dc;
    this.wasStopping = stopping;
    this.wasIgnition = selector === 2;
    this.wasSelected = selected;
    const groundPower = this.maintenanceSeconds > 0;
    this.powered = !fire && (alternator || (dc && (selector !== 1 || this.automaticSeconds > 0 || groundPower)));
    SimVar.SetSimVarValue(`L:A32NX_FADEC_POWERED_ENG${this.engine}`, 'Bool', Number(this.powered));
    SimVar.SetSimVarValue(`L:A32NX_A339_FADEC_GND_ON:${this.engine}`, 'Bool',
      Number(groundPower && this.maintenanceSeconds <= 1798));
    SimVar.SetSimVarValue(`L:A32NX_A339_FADEC_GND_TIME:${this.engine}`, 'seconds', Math.ceil(this.maintenanceSeconds));
  }

  isPowered() {
    return this.powered;
  }
}
