// SPDX-License-Identifier: GPL-3.0
import { it, expect } from 'vitest';
import { hottestBrake, brakeReleased } from './BrakeIndications';

it('requires released normal and alternate brakes on the ground, including parking pressure', () => {
  expect(brakeReleased(true, true, 1, 0, 0)).toBe(true);
  expect(brakeReleased(true, true, 1, 0, 2000)).toBe(false);
  expect(brakeReleased(true, true, 1, 800, 0)).toBe(false);
  expect(brakeReleased(false, true, 1, 0, 0)).toBe(false);
});
it('uses actual leg extension and valid antiskid in flight', () => {
  expect(brakeReleased(true, false, 1, 100, 0)).toBe(true);
  expect(brakeReleased(false, false, 1, 0, 0)).toBe(false);
  expect(brakeReleased(true, false, 0.7, 0, 0)).toBe(false);
});
it('shows only the hottest valid wheel, before readout rounding', () => {
  expect(hottestBrake([null, 100, 0])).toBe(-1);
  expect(hottestBrake([null, 301, 302, 301, 299])).toBe(2);
  expect(hottestBrake([100.1, 100.1])).toBe(0);
});
