// SPDX-License-Identifier: GPL-3.0
// A330-941, CEB DSC-52-10-80 and DSC-52-20. Bit order shared with DOOR/OXY:
// 1L, 1R, 2L, 2R, 3L, 3R, 4L, 4R, forward cargo, aft cargo, bulk.
export const allDoors = 0x7ff;
export const doorPressWarning = '529800001';

// Each visible door alert requests the same ground consequence. Combine it
// after CLR/recall processing so the next door can keep the line displayed.
export function combineDoorWarnings(codes: string[]): string[] {
  const first = codes.indexOf(doorPressWarning);
  if (first < 0 || first === codes.lastIndexOf(doorPressWarning)) return codes;
  return codes.filter((code, index) => code !== doorPressWarning || index === first);
}

interface Sample {
  feeds: number;
  resets: number;
  ground: boolean;
  engine: boolean;
  guard: boolean;
  press: boolean;
  unlocked: number;
  failed: number;
  invalid: number;
  multiple: boolean;
}

export class DoorMonitoring {
  private resetHeld = 0;
  private rebootSeconds = 0;
  private armed = 0;
  private overridden = 0;
  private wasAirborne = false;
  private openSeconds = 0;
  private checked = false;
  private pressed = false;

  private cancelArm() {
    this.armed = 0;
    this.openSeconds = 0;
    this.checked = false;
  }

  update(dt: number, input: Sample) {
    const { ground, engine, guard, press, multiple, feeds, resets } = input;
    // ATA 52 training data: paired reset for at least 1 s, approximately
    // 60 s of unavailable data. Count the restart from switch restoration.
    const delta = Math.max(0, Math.min(dt, 1));
    this.resetHeld = resets === 3 ? this.resetHeld + delta : 0;
    if (this.resetHeld >= 1) this.rebootSeconds = 60;
    if (feeds && !resets) this.rebootSeconds = Math.max(0, this.rebootSeconds - delta);
    const channels = this.rebootSeconds > 0 ? 0 : (feeds & ~resets & 3);
    const dc = channels !== 0;
    const edge = guard && press && !this.pressed;
    this.pressed = press;
    const unlocked = input.unlocked & allDoors;
    const failed = input.failed & allDoors;
    const invalid = dc ? input.invalid & allDoors : allDoors;
    const eligible = dc && !invalid && !multiple && failed !== 0 && (failed & (failed - 1)) === 0;
    const beforeStart = ground && !engine;

    // Model end of flight as returning to the ground and shutting down both engines.
    if (!ground) this.wasAirborne = true;
    if (this.wasAirborne && beforeStart) {
      this.overridden = 0;
      this.wasAirborne = false;
    }
    // Never hide a real unlock, a lost signal or a changed fault.
    if (!eligible || failed !== this.overridden || (unlocked & this.overridden)) this.overridden = 0;
    if (!eligible || !beforeStart || failed !== this.armed) this.cancelArm();
    if (this.armed) {
      // AAR MEL 52-71-03, 30 OCT 19. Door travel and dwell are a simulator
      // proxy for the maintenance check, not a sensor for a human inspection.
      if (unlocked & this.armed) {
        this.openSeconds += delta;
        this.checked = false;
      } else {
        this.checked ||= this.openSeconds >= 30;
        this.openSeconds = 0;
      }
    }
    if (edge && beforeStart && eligible && !unlocked && !this.overridden) {
      if (!this.armed) {
        this.armed = failed;
      } else if (this.checked) {
        this.overridden = this.armed;
        this.cancelArm();
      }
    }
    const unsafe = unlocked | (failed & ~this.overridden);
    const notLocked = unsafe & ~invalid;
    const inhibit = !!(unsafe || invalid);
    return {
      channels,
      rebootSeconds: Math.ceil(this.rebootSeconds),
      armed: this.armed,
      overridden: this.overridden,
      checked: this.checked,
      notLocked, invalid, inhibit,
      alert: !ground || engine ? notLocked : 0,
    };
  }
}

const read = (key: string) => SimVar.GetSimVarValue('L:A32NX_A339_' + key, 'number');
const point = (index: number) => SimVar.GetSimVarValue('INTERACTIVE POINT OPEN:' + index, 'percent') > 0;

export class DoorSystem {
  private readonly monitor = new DoorMonitoring();
  private readonly previous = new Map<string, number>();

  private publish(key: string, value: number | boolean) {
    const n = Number(value);
    if (this.previous.get(key) === n) return;
    this.previous.set(key, n);
    SimVar.SetSimVarValue('L:A32NX_A339_' + key, 'number', n);
  }

  update(dt: number, engine: boolean) {
    // Preserve all five native openings. The one cargo animation drives all
    // three indications. Separate door and sensor inputs remain available.
    const unlocked = read('DOOR_UNLOCKED_MASK')
      | (point(0) ? 4 : 0) | (point(1) ? 2 : 0) | (point(2) ? 64 : 0) | (point(3) ? 8 : 0)
      | (point(4) ? 0x700 : 0)
      | (read('FWD_DOOR_OPEN') ? 256 : 0) | (read('BULK_DOOR_OPEN') ? 1024 : 0);
    // Provisional substitutes for the flight/ground and battery/ASPSU feeds.
    const feeds = (SimVar.GetSimVarValue('L:A32NX_ELEC_DC_1_BUS_IS_POWERED', 'bool') ? 1 : 0)
      | (SimVar.GetSimVarValue('L:A32NX_ELEC_DC_ESS_BUS_IS_POWERED', 'bool') ? 2 : 0);
    const press = !!read('DOOR_SW_PRESS');
    // Consume a latched click so short inputs survive the FWC update interval.
    if (press) SimVar.SetSimVarValue('L:A32NX_A339_DOOR_SW_PRESS', 'bool', 0);
    const state = this.monitor.update(dt, {
      ground: !!SimVar.GetSimVarValue('SIM ON GROUND', 'bool'),
      engine,
      feeds,
      resets: (read('RESET_PSCU_1') ? 1 : 0) | (read('RESET_PSCU_2') ? 2 : 0),
      guard: !!read('DOOR_SW_GUARD'),
      press,
      failed: read('DOOR_PROX_FAIL_MASK'),
      invalid: read('DOOR_DATA_INVALID_MASK'),
      multiple: !!read('DOOR_MULTIPLE_PROX_FAIL'),
      unlocked,
    });
    this.publish('PSCU_CHANNELS', state.channels);
    this.publish('PSCU_RESTART_SECONDS', state.rebootSeconds);
    this.publish('DOOR_SW_ARM', !!state.armed);
    this.publish('DOOR_SW_OVRD', !!state.overridden);
    this.publish('DOOR_SW_CHECKED', state.checked);
    this.publish('DOOR_OVERRIDDEN_MASK', state.overridden);
    this.publish('DOOR_NOT_LOCKED_MASK', state.notLocked);
    this.publish('DOOR_INVALID_MASK', state.invalid);
    this.publish('DOOR_PRESS_INHIBIT', state.inhibit);
    return state;
  }
}
