// SPDX-License-Identifier: GPL-3.0
import { describe, it, expect } from 'vitest';
import { CargoService, cargoUnlocked, DoorMonitoring, allDoors, combineDoorWarnings } from './DoorMonitoring';

function scenario() {
  const box = new DoorMonitoring();
  const inputs = {
    feeds: 3, ground: true, engine: false, resets: 0,
    guard: false, press: false, unlocked: 0, failed: 0, invalid: 0, multiple: false,
  };
  const tick = (dt = 0.1) => box.update(dt, inputs);
  const click = () => {
    inputs.press = true;
    tick();
    inputs.press = false;
    return tick();
  };
  const cycle = (mask: number, seconds: number) => {
    inputs.unlocked = mask;
    for (let i = 0; i < seconds; i++) tick(1);
    inputs.unlocked = 0;
    return tick();
  };
  return { inputs, tick, click, cycle };
}

describe('281VU and door monitoring', () => {
  it('distinguishes a proximity fault from physical travel, independently on each door', () => {
    for (let mask = 1; mask <= allDoors; mask *= 2) {
      const { inputs, tick, click, cycle } = scenario();
      inputs.failed = mask;
      expect(tick().notLocked).toBe(mask);
      expect(click().armed).toBe(0);
      inputs.guard = true;
      expect(click().armed).toBe(mask);
      expect(click().overridden).toBe(0);
      expect(cycle(mask, 29).checked).toBe(false);
      expect(cycle(mask === 1 ? 2 : 1, 31).checked).toBe(false);
      expect(cycle(mask, 30).checked).toBe(true);
      expect(click().overridden).toBe(mask);
      expect(tick().inhibit).toBe(false);
      inputs.engine = true;
      expect(tick().alert).toBe(0);
      inputs.unlocked = mask;
      expect(tick().overridden).toBe(0);
      expect(tick().alert).toBe(mask);
      inputs.unlocked = 0;
      expect(tick().inhibit).toBe(true);
    }
  });

  it('rejects power loss, bad data, multiple faults, engine running and airborne requests', () => {
    const { inputs, tick, click } = scenario();
    inputs.guard = true;
    inputs.failed = 3;
    expect(click().armed).toBe(0);
    inputs.failed = 2;
    inputs.multiple = true;
    expect(click().armed).toBe(0);
    inputs.multiple = false;
    inputs.invalid = 2;
    expect(click().notLocked).toBe(0);
    expect(tick().inhibit).toBe(true);
    inputs.invalid = 0;
    inputs.feeds = 0;
    expect(click().invalid).toBe(allDoors);
    inputs.feeds = 1;
    inputs.engine = true;
    expect(click().armed).toBe(0);
    inputs.engine = false;
    inputs.ground = false;
    expect(click().armed).toBe(0);
    expect(tick().alert).toBe(2);
  });

  it('cannot switch the target after arming or reuse an override after flight', () => {
    const { inputs, tick, click, cycle } = scenario();
    inputs.guard = true;
    inputs.failed = 8;
    click();
    cycle(8, 30);
    inputs.failed = 4;
    expect(tick().armed).toBe(0);
    expect(click().overridden).toBe(0);
    cycle(4, 30);
    inputs.press = true;
    expect(tick().overridden).toBe(4);
    inputs.engine = true;
    inputs.ground = false;
    expect(tick().notLocked).toBe(0);
    inputs.ground = true;
    expect(tick().overridden).toBe(4);
    inputs.engine = false;
    expect(tick().overridden).toBe(0);
    expect(tick().armed).toBe(0);
  });

  it('retains the other PSCU channel and requires overlap to initiate a restart', () => {
    const { inputs, tick } = scenario();
    inputs.resets = 1;
    expect(tick().channels).toBe(2);
    inputs.resets = 2;
    expect(tick().channels).toBe(1);
    inputs.resets = 3;
    expect(tick(0.75).invalid).toBe(allDoors);
    inputs.resets = 0;
    expect(tick().channels).toBe(3);
    inputs.resets = 3;
    tick(1);
    inputs.resets = 0;
    for (let i = 0; i < 59; i++) expect(tick(1).channels).toBe(0);
    expect(tick(1).channels).toBe(3);
  });
});

describe('Door messages after CLR and recall', () => {
  const cabin = '529810301';
  const cargo = '529810901';
  const pressure = '529800001';

  it('keeps both titles but shows the common pressure consequence once', () => {
    const input = [cabin, pressure, cargo, pressure];
    expect(combineDoorWarnings(input)).toEqual([cabin, pressure, cargo]);
    expect(input).toHaveLength(4);
  });

  it('retains the consequence for the remaining alert without touching unrelated repeats', () => {
    const other = '221072001';
    expect(combineDoorWarnings([cargo, pressure])).toEqual([cargo, pressure]);
    expect(combineDoorWarnings([other, cabin, pressure, other, cargo, pressure]))
      .toEqual([other, cabin, pressure, other, cargo]);
  });

  it('leaves airborne titles and the cleared list untouched', () => {
    expect(combineDoorWarnings([cabin, cargo])).toEqual([cabin, cargo]);
    expect(combineDoorWarnings([])).toEqual([]);
  });
});

describe('A339 cargo servicing', () => {
  it('operates every combination independently and consumes held inputs only once', () => {
    const c = new CargoService();
    for (const [button, selected] of [[1, 1], [2, 3], [1, 2], [4, 6], [1, 7], [2, 5], [1, 4], [4, 0]]) {
      expect(c.update(button, true, false)).toBe(selected);
      expect(c.update(button, true, false)).toBe(selected);
      expect(c.update(0, true, false)).toBe(selected);
    }
  });

  it('hands both loaders to GSX without opening or closing the manual door', () => {
    const c = new CargoService();
    expect(c.update(1, true, false)).toBe(1);
    expect(c.update(0, true, true)).toBe(0);
    expect(c.update(2, true, true)).toBe(0);
    c.update(0, true, true);
    expect(c.update(4, true, true)).toBe(4);
    expect(c.update(0, true, false)).toBe(4);
    expect(c.update(0, false, false)).toBe(0);
    expect(c.update(1, false, false)).toBe(0);
    expect(c.update(1, true, false)).toBe(0);
  });

  it('waits for physical closure and downlock after removing a request', () => {
    expect(cargoUnlocked(true, 0, true)).toBe(true);
    expect(cargoUnlocked(false, 0.4, true)).toBe(true);
    expect(cargoUnlocked(false, 0, false)).toBe(true);
    expect(cargoUnlocked(false, 0, true)).toBe(false);
  });
});
