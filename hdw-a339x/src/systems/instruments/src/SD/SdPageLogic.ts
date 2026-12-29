// SPDX-License-Identifier: GPL-3.0
import { SdPages as Page } from '@shared/SdPages';

// Follow the system keys in ECP bus order. CRZ is automatic and STS has its own key.
export const systemPages = [
  Page.ENG, Page.BLEED, Page.PRESS, Page.ELECAC, Page.ELECDC, Page.HYD, Page.CB,
  Page.APU, Page.COND, Page.DOOR, Page.WHEEL, Page.FCTL, Page.FUEL,
];

export interface PageInputs {
  phase: number;
  apuMaster: boolean;
  apuN: number | null;
  starting: boolean;
  controlsMoved: boolean;
  gearDown: boolean;
  cruiseDelayed: boolean;
  oxygenAdvisory: boolean;
  failure: Page;
  selection: Page;
  all: boolean;
  clear: boolean;
  statusNormal: boolean;
}

// CEB DSC-31-20 p.3. The FCDC reports angular demand, not normalized joystick travel.
export function checkControls(pitch: number, roll: number, pedals: number): boolean {
  return Math.abs(pitch) > 3 || Math.abs(roll) > 3 || Math.abs(pedals) > 22;
}

export function startInProgress(mode: number, left: number, right: number): boolean {
  return mode === 0 || (left > 0 && left < 6) || (right > 0 && right < 6);
}

function nextPage(page: Page): Page {
  return systemPages[(systemPages.indexOf(page) + 1) % systemPages.length];
}

/** Keeps automatic timing running behind manual selections. All times are in simulation ms. */
export class SdPageLogic {
  private apuAbove = 0;
  private controlsLeft = 0;
  private cruiseLeft = 60000;
  private cruiseReached = false;
  private lastFailure = Page.NONE;
  private lastClear = false;
  private previous = Page.NONE;
  private beforeStatus = Page.NONE;
  private normalMs = 0;
  private cycle = Page.NONE;
  private cycleMs = 0;
  private inhibitCycle = false;

  private automatic(i: PageInputs, dt: number): Page {
    if (!i.apuMaster || i.apuN === null || i.apuN <= 95) {
      this.apuAbove = 0;
    } else {
      this.apuAbove = Math.min(10000, this.apuAbove + dt);
    }

    if (i.phase !== 2) {
      this.controlsLeft = 0;
    } else if (i.controlsMoved) {
      this.controlsLeft = 20000;
    } else {
      this.controlsLeft = Math.max(0, this.controlsLeft - dt);
    }

    // Preserve the existing departure delay. Never carry it over to the next sector.
    if (i.phase < 6 || i.phase >= 10) {
      this.cruiseLeft = 60000;
      this.cruiseReached = false;
    } else if (!i.gearDown && !this.cruiseReached) {
      this.cruiseLeft = Math.max(0, this.cruiseLeft - dt);
      this.cruiseReached = !i.cruiseDelayed || this.cruiseLeft === 0;
    }

    if (i.starting || (i.phase >= 3 && i.phase <= 5)) return Page.ENG;
    if (i.apuMaster && this.apuAbove < 10000) return Page.APU;
    if (i.phase === 2) return this.controlsLeft > 0 ? Page.FCTL : Page.WHEEL;
    if (i.phase >= 6 && i.phase <= 9) {
      if (i.gearDown || i.phase === 9) return Page.WHEEL;
      return this.cruiseReached ? Page.CRZ : Page.ENG;
    }
    return Page.DOOR;
  }

  update(i: PageInputs, deltaMs: number): { display: Page; selection: Page } {
    const dt = Number.isFinite(deltaMs) ? Math.max(deltaMs, 0) : 0;
    const automatic = this.automatic(i, dt);
    const fault = i.failure !== Page.NONE;
    const newFault = fault && this.lastFailure !== i.failure;
    const clearPressed = i.clear && !this.lastClear;
    this.lastClear = i.clear;
    this.lastFailure = i.failure;
    let selection = i.selection;

    // DSC-31-30 pp.1–2. A new failure takes priority even during an ALL scan.
    if (!i.all) this.inhibitCycle = false;
    if (newFault || this.inhibitCycle) {
      selection = Page.NONE;
      this.cycle = Page.NONE;
      this.inhibitCycle = i.all;
    } else if (i.all) {
      if (this.cycle === Page.NONE) {
        this.cycle = nextPage(selection);
        this.cycleMs = 0;
      } else {
        this.cycleMs += dt;
        const steps = Math.floor(this.cycleMs / 3000) % systemPages.length;
        this.cycleMs %= 3000;
        for (let n = 0; n < steps; n++) this.cycle = nextPage(this.cycle);
      }
      selection = this.cycle;
    } else if (this.cycle !== Page.NONE) {
      selection = this.cycle;
      this.cycle = Page.NONE;
    }

    if (selection === Page.STS) {
      if (this.previous !== Page.STS) {
        this.beforeStatus = this.previous;
        this.normalMs = 0;
      } else {
        this.normalMs = i.statusNormal ? this.normalMs + dt : 0;
      }
      if (clearPressed || this.normalMs >= 3000) selection = this.beforeStatus;
    }

    this.previous = selection;
    const fallback = fault ? i.failure : i.oxygenAdvisory ? Page.DOOR : automatic;
    return { display: selection === Page.NONE ? fallback : selection, selection };
  }
}
