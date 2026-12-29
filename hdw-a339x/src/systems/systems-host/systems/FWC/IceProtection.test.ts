// SPDX-License-Identifier: GPL-3.0
import { describe, expect, it } from 'vitest';
import { engineIceMemo, IceDetection } from './IceProtection';

describe('A330-941 ice indications', () => {
  it('distinguishes command from delivery on each inlet', () => {
    for (const n of [1, 2] as const) {
      expect(engineIceMemo(n, false, false)).toBeNull();
      expect(engineIceMemo(n, false, true)).toBeNull();
      expect(engineIceMemo(n, true, true)).toBe(n - 1);
      expect(engineIceMemo(n, true, false)).toBe(n + 1);
    }
  });
  it('uses 130 seconds, including wing only, without an extra 60 second gate', () => {
    for (const channel of [0, 1, 2]) {
      const d = new IceDetection();
      const active: [boolean, boolean, boolean] = [false, false, false];
      active[channel] = true;
      const tick = (ms: number) => d.update(ms, [true, true], 0, 3, active).clear;
      expect(tick(129999)).toBe(false);
      expect(tick(1)).toBe(true);
      active[channel] = false;
      expect(tick(1)).toBe(false);
    }
  });
  it('does not give a new selection credit for another inlet', () => {
    const d = new IceDetection();
    d.update(129900, [true, false], 0, -2, [true, false, false]);
    expect(d.update(100, [true, false], 0, -2, [false, true, false]).clear).toBe(false);
  });
  it('resets the clock on ice and monitors with either sensor supply', () => {
    const d = new IceDetection();
    const update = (ms: number, ice: number, power: [boolean, boolean]) =>
      d.update(ms, power, ice, -5, [true, true, true]);
    expect(update(130000, 0, [true, false]).clear).toBe(true);
    expect(update(1, 0.1, [false, true])).toEqual({ clear: false, detected: true, severe: false });
    expect(update(1, 0.5, [true, true]).severe).toBe(true);
    expect(update(129999, 0, [true, true]).clear).toBe(false);
    expect(update(130000, 0, [false, false]).clear).toBe(false);
    expect(update(130000, NaN, [true, true]).clear).toBe(false);
  });
});
