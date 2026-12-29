// SPDX-License-Identifier: GPL-3.0
import { describe, expect, it } from 'vitest';
import { apEngagedForWarnings } from './AutopilotIndication';

describe('AP engagement seen by the warning computer', () => {
  it('does not create disconnects from the two FMGC lamp sequences', () => {
    const pulses = [false, true, false, true, false, true, false];
    for (const pulse of pulses) {
      expect(apEngagedForWarnings(true, pulse, false, pulse, false)).toBe(false);
      expect(apEngagedForWarnings(true, pulse, false, false, true)).toBe(false);
      expect(apEngagedForWarnings(true, false, true, pulse, false)).toBe(false);
    }
  });

  it('retains a valid engagement through touchdown until the last AP disengages', () => {
    expect(apEngagedForWarnings(true, true, true, true, true)).toBe(true);
    expect(apEngagedForWarnings(true, true, true, false, true)).toBe(true);
    expect(apEngagedForWarnings(true, false, true, true, true)).toBe(true);
    expect(apEngagedForWarnings(true, false, true, false, true)).toBe(false);
  });

  it('preserves both airborne engagement inputs independently of the test lamps', () => {
    for (const first of [false, true]) {
      for (const second of [false, true]) {
        expect(apEngagedForWarnings(false, first, false, second, false)).toBe(first || second);
      }
    }
  });
});
