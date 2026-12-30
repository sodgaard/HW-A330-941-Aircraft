// SPDX-License-Identifier: GPL-3.0

import { afterEach, describe, expect, it, vi } from 'vitest';
import { A32NX_Refuel } from './A32NX_Refuel';

const command = 'L:A32NX_A339_REFUEL_COMMAND';
const position = 'L:A32NX_A339_REFUEL_POSITION';
const started = 'L:A32NX_REFUEL_STARTED_BY_USR';
const center = 'FUEL TANK CENTER QUANTITY';
const left = 'FUEL TANK LEFT MAIN QUANTITY';
const right = 'FUEL TANK RIGHT MAIN QUANTITY';

function setup(rate: number) {
  const values: Record<string, number> = {
    [started]: 1,
    'L:A32NX_EFB_REFUEL_RATE_SETTING': rate,
    'SIM ON GROUND': 1,
    'L:A32NX_ELEC_DC_2_BUS_IS_POWERED': 1,
  };
  vi.spyOn(SimVar, 'GetSimVarValue').mockImplementation((name) => values[name] ?? 0);
  // Queue writes without echoing them into the simulator's readback.
  const write = vi.spyOn(SimVar, 'SetSimVarValue').mockResolvedValue(undefined);
  const controller = new A32NX_Refuel();
  return { values, write, controller };
}

describe('A339X refuel completion', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([0, 1, 2])('waits for both inner tanks to confirm the final write at rate %i', (rate) => {
    const { values, write, controller } = setup(rate);
    const target = 10843.86648;
    values['L:A32NX_FUEL_LEFT_MAIN_DESIRED'] = target;
    values['L:A32NX_FUEL_RIGHT_MAIN_DESIRED'] = target;
    values[position] = 6;
    values[left] = target - 0.4;
    values[right] = target - 0.4;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(left, 'Gallons', target);
    expect(write).not.toHaveBeenCalledWith(started, 'Bool', false);
    values[left] = Math.fround(target);
    controller.update(150);
    expect(write).not.toHaveBeenCalledWith(started, 'Bool', false);
    values[right] = Math.fround(target);
    write.mockClear();
    controller.update(150);
    expect(write.mock.calls.filter(([name]) => name.includes('QUANTITY'))).toHaveLength(0);
    expect(write).toHaveBeenCalledWith(started, 'Bool', false);
  });

  it('drains the last fraction of a gallon before completing', () => {
    const { values, write, controller } = setup(0);
    values[position] = 1;
    values[center] = 3.5;
    controller.update(150);
    expect(write).not.toHaveBeenCalledWith(started, 'Bool', false);
    values[center] = 0.7;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(center, 'Gallons', 0);
    expect(write).not.toHaveBeenCalledWith(started, 'Bool', false);
    values[center] = 0;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(started, 'Bool', false);
  });

  it.each([0, 1])('shares one budget across six branches and shuts each inlet at target, single=%i', (single) => {
    const { values, controller } = setup(0);
    const names = ['LEFT_MAIN','RIGHT_MAIN','CENTER','LEFT_AUX','RIGHT_AUX','TRIM'];
    const tanks = names.map((name) => name === 'TRIM' ? 'FUELSYSTEM TANK QUANTITY:6' :
      'FUEL TANK ' + name.replace('_', ' ') + ' QUANTITY');
    values['L:A32NX_A339_REFUEL_SINGLE'] = single;
    vi.mocked(SimVar.SetSimVarValue).mockImplementation((name, _, v) => {
      if (name === command) values[position] = Number(v);
      values[name] = Number(v);
      return Promise.resolve();
    });
    for (const n of names) values['L:A32NX_FUEL_' + n + '_DESIRED'] = n === 'TRIM' ? 0.1 : 100;
    controller.update(150);
    expect(tanks.every((k) => values[k] > 0)).toBe(true);
    expect(tanks.reduce((s, k) => s + values[k], 0)).toBeCloseTo(36743 / 1980 * 0.15 / (1 + single), 8);
    controller.update(150);
    expect(values['L:A32NX_A339_REFUEL_TRIM_OPEN']).toBe(0);
    expect(values['L:A32NX_A339_REFUEL_CENTER_OPEN']).toBe(1);
    values['L:A32NX_ELEC_DC_2_BUS_IS_POWERED'] = 0;
    const before = values[center];
    controller.update(150);
    expect(values[center]).toBe(before);
    expect(values['L:A32NX_A339_REFUEL_CENTER_OPEN']).toBe(0);
    expect(values[started]).toBe(0);
    values['L:A32NX_ELEC_DC_HOT_1_BUS_IS_POWERED'] = 1;
    controller.update(150);
    expect(values[center]).toBe(before);
    values[started] = 1;
    controller.update(150);
    expect(values[center]).toBeGreaterThan(before);
  });

  it.each([0, 1])('closes on manual stop and resumes only outstanding tanks at rate %i', (rate) => {
    const { values, controller } = setup(rate);
    vi.mocked(SimVar.SetSimVarValue).mockImplementation((name, _, v) => {
      if (name === command) values[position] = Number(v);
      values[name] = Number(v);
      return Promise.resolve();
    });
    values['L:A32NX_FUEL_CENTER_DESIRED'] = 100;
    values['L:A32NX_FUEL_TRIM_DESIRED'] = 0.1;
    controller.update(150);
    const before = values[center];
    values[started] = 0;
    controller.update(150);
    expect(values['L:A32NX_A339_REFUEL_CENTER_OPEN']).toBe(0);
    expect(values['L:A32NX_A339_REFUEL_TRIM_OPEN']).toBe(0);
    expect(values[center]).toBe(before);
    values[started] = 1;
    controller.update(150);
    expect(values['L:A32NX_A339_REFUEL_TRIM_OPEN']).toBe(0);
    expect(values['L:A32NX_A339_REFUEL_CENTER_OPEN']).toBe(1);
    expect(values[center]).toBeGreaterThan(before);
    expect(values['L:A32NX_FUEL_CENTER_DESIRED']).toBe(100);
  });

  it.each([1, 2, 4, 8, 16, 32])('requires independent feedback for refuel bit %i', (bit) => {
    const { values, controller, write } = setup(1);
    for (const n of ['CENTER', 'LEFT_MAIN', 'RIGHT_MAIN', 'LEFT_AUX', 'RIGHT_AUX', 'TRIM']) {
      values['L:A32NX_FUEL_' + n + '_DESIRED'] = 100;
    }
    values[position] = 63 ^ bit;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(command, 'Number', 63);
    expect(write.mock.calls.some(([name]) => name.includes('QUANTITY'))).toBe(false);
    values[position] = 63;
    controller.update(150);
    expect(write.mock.calls.filter(([name]) => name.includes('QUANTITY'))).toHaveLength(6);
  });

  it('stops timed flow on a stuck-open branch without rewriting the targets', () => {
    const { values, controller, write } = setup(0);
    values['L:A32NX_FUEL_CENTER_DESIRED'] = 100;
    values[position] = 33;
    for (let i = 0; i < 34; i++) controller.update(150);
    expect(write.mock.calls.some(([name]) => name.includes('QUANTITY') || name.includes('DESIRED'))).toBe(false);
    expect(write).toHaveBeenCalledWith(command, 'Number', 0);
    expect(write).toHaveBeenCalledWith(started, 'Bool', false);
  });

  it('does not acknowledge an unconfirmed trim write', () => {
    const { values, write, controller } = setup(2);
    values['L:A32NX_FUEL_TRIM_DESIRED'] = 123.45;
    controller.update(150);
    expect(write).toHaveBeenCalledWith('FUELSYSTEM TANK QUANTITY:6', 'Gallons', 123.45);
    expect(write).not.toHaveBeenCalledWith(started, 'Bool', false);
    values['FUELSYSTEM TANK QUANTITY:6'] = Math.fround(123.45);
    controller.update(150);
    expect(write).toHaveBeenCalledWith(started, 'Bool', false);
  });
});
