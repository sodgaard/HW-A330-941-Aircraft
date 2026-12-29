// SPDX-License-Identifier: GPL-3.0
import { describe, expect, it } from 'vitest';
import { flapOverspeedVfe } from './FlapOverspeed';

describe('A330 flap overspeed warning', () => {
  it('keeps the warning clear during the recorded CONF 1* selection and release', () => {
    expect(flapOverspeedVfe(3, true, true, 201.09)).toBe(0);
    expect(flapOverspeedVfe(3, true, true, 194.42)).toBe(0);
    expect(flapOverspeedVfe(3, true, false, 193.39)).toBe(0);
  });

  it('annunciates the applicable VFE from exactly four knots above it', () => {
    for (const [index, vfe] of [[1, 240], [2, 215], [3, 196], [3, 205], [4, 186], [5, 180]]) {
      const relief = vfe === 205;
      expect(flapOverspeedVfe(index, index === 3, relief, vfe + 3.99)).toBe(0);
      expect(flapOverspeedVfe(index, index === 3, relief, vfe + 4)).toBe(vfe);
    }
  });

  it('applies the 205 kt limit only to the relieved lever 2 configuration', () => {
    expect(flapOverspeedVfe(3, false, true, 201)).toBe(196);
    expect(flapOverspeedVfe(4, false, true, 191)).toBe(186);
    expect(flapOverspeedVfe(5, false, true, 185)).toBe(180);
    expect(flapOverspeedVfe(0, false, false, 300)).toBe(0);
  });
});
