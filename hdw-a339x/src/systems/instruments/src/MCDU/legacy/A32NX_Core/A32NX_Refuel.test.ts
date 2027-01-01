// SPDX-License-Identifier: GPL-3.0

import { afterEach, describe, expect, it, vi } from 'vitest';
import { GsxServiceStates, NXDataStore } from '@flybywiresim/fbw-sdk';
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

  it.each([0, 1, 2])('ends a confirmed load despite one tick of forward APU consumption at rate %i', (rate) => {
    const { values, controller, write } = setup(rate);
    const target = 4817.713094;
    values['L:A32NX_FUEL_LEFT_MAIN_DESIRED'] = target;
    values['L:A32NX_A339_APU_FWD_RUN'] = 1;
    values['FUELSYSTEM LINE FUEL FLOW:18'] = 55;
    values[position] = 2;
    values[left] = target - 0.4;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(left, 'Gallons', target);
    values[left] = Math.fround(target) - (55 * 0.15) / 3600;
    write.mockClear();
    controller.update(150);
    expect(write.mock.calls.some(([name]) => name.includes('QUANTITY'))).toBe(false);
    expect(write).toHaveBeenCalledWith(started, 'Bool', false);
    if (rate !== 2) expect(write).toHaveBeenCalledWith(command, 'Number', 0);
  });

  it.each([
    { forward: 0, flow: 55, deficit: 0.0025 },
    { forward: 1, flow: 0, deficit: 0.0025 },
    { forward: 1, flow: NaN, deficit: 0.0025 },
    { forward: 1, flow: 55, deficit: -0.0025 },
    { forward: 1, flow: 55, deficit: 0.006 },
    { forward: 1, flow: 1000, deficit: 0.011 },
  ])('keeps strict readback outside plausible forward burn ($forward, $flow, $deficit)', ({ forward, flow, deficit }) => {
    const { values, controller, write } = setup(1);
    values['L:A32NX_FUEL_LEFT_MAIN_DESIRED'] = 100;
    values['L:A32NX_A339_APU_FWD_RUN'] = forward;
    values['FUELSYSTEM LINE FUEL FLOW:18'] = flow;
    values[position] = 2;
    values[left] = 99;
    controller.update(150);
    values[left] = 100 - deficit;
    write.mockClear();
    controller.update(150);
    expect(write).not.toHaveBeenCalledWith(started, 'Bool', false);
    expect(write).toHaveBeenCalledWith(left, 'Gallons', 100);
  });

  it('does not extend the APU allowance to a new target or another tank', () => {
    const { values, controller, write } = setup(1);
    values['L:A32NX_A339_APU_FWD_RUN'] = 1;
    values['FUELSYSTEM LINE FUEL FLOW:18'] = 55;
    values['L:A32NX_FUEL_LEFT_MAIN_DESIRED'] = 100;
    values[position] = 2;
    values[left] = 99.998;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(left, 'Gallons', 100);
    values['L:A32NX_FUEL_LEFT_MAIN_DESIRED'] = 101;
    values[left] = 100.998;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(left, 'Gallons', 101);
    values['L:A32NX_FUEL_RIGHT_MAIN_DESIRED'] = 100;
    values[right] = 99.998;
    values[position] = 4;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(right, 'Gallons', 100);
    expect(write).not.toHaveBeenCalledWith(started, 'Bool', false);
  });

it.each([0, 1, 2])('recognises measured pipe feed after the final left write at rate %i', (rate) => {
    const { values, controller, write } = setup(rate);
    Object.assign(values, {
      'L:A32NX_A339_APU_PIPE_FEED': 1,
      'L:A32NX_A339_APU_AFT_RUN': 1,
      'FUELSYSTEM LINE FUEL FLOW:18': 55,
      'L:A32NX_FUEL_LEFT_MAIN_DESIRED': 100,
      [left]: 99.9,
      [position]: 2,
    });
    controller.update(150);
    expect(write).toHaveBeenCalledWith(left, 'Gallons', 100);
    values[left] = 100 - (55 * 0.15) / 3600;
    write.mockClear();
    controller.update(150);
    expect(write).toHaveBeenCalledWith(started, 'Bool', false);
    expect(write.mock.calls.some(([name]) => name.includes('QUANTITY'))).toBe(false);
  });

  it.each([
    { aft: 1, pipe: 0, trim: 0, ground: 1 },
    { aft: 0, pipe: 1, trim: 0, ground: 1 },
    { aft: 1, pipe: 1, trim: 1, ground: 1 },
    { aft: 1, pipe: 1, trim: 0, ground: 0 },
  ])('does not infer a left draw from ambiguous supply %#', ({ aft, pipe, trim, ground }) => {
    const { values, controller, write } = setup(2);
    Object.assign(values, {
      'L:A32NX_A339_APU_PIPE_FEED': pipe,
      'L:A32NX_A339_APU_AFT_RUN': aft,
      'L:A32NX_A339_APU_TRIM_FEED': trim,
      'SIM ON GROUND': ground,
      'FUELSYSTEM LINE FUEL FLOW:18': 55,
      'L:A32NX_FUEL_LEFT_MAIN_DESIRED': 100,
      [left]: 99.9,
    });
    controller.update(150);
    values[left] = 99.9978;
    write.mockClear();
    controller.update(150);
    expect(write).toHaveBeenCalledWith(left, 'Gallons', 100);
    expect(write).not.toHaveBeenCalledWith(started, 'Bool', false);
  });

  it.each([0, 1])('preserves all targets on GSX disconnect and resumes on fresh start at rate %i', (rate) => {
    const { values, controller, write } = setup(rate);
    vi.spyOn(NXDataStore, 'getLegacy').mockReturnValue('1');
    const hose = 'L:FSDT_GSX_FUELHOSE_CONNECTED';
    values[hose] = 1;
    values[position] = 33;
    values['L:A32NX_FUEL_CENTER_DESIRED'] = 100;
    values['L:A32NX_FUEL_TRIM_DESIRED'] = 20;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(command, 'Number', 33);
    values[hose] = 0;
    write.mockClear();
    controller.update(150);
    expect(write).toHaveBeenCalledWith(command, 'Number', 0);
    expect(write).toHaveBeenCalledWith(started, 'Bool', false);
    values[started] = 0;
    values[hose] = 1;
    controller.update(150);
    expect(write.mock.calls.some(([name]) => /QUANTITY|DESIRED/.test(name))).toBe(false);
    values[started] = 1;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(command, 'Number', 33);
    expect(write).toHaveBeenCalledWith(center, 'Gallons', expect.any(Number));
  });

  it.each(['sync', 'rate', 'hose'])('stops a timed GSX service on a change of %s', (change) => {
    const { values, controller, write } = setup(1);
    const sync = vi.spyOn(NXDataStore, 'getLegacy').mockReturnValue('1');
    const hose = 'L:FSDT_GSX_FUELHOSE_CONNECTED';
    values[hose] = 1;
    values[position] = 1;
    values['L:A32NX_FUEL_CENTER_DESIRED'] = 100;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(command, 'Number', 1);
    write.mockClear();
    if (change === 'sync') sync.mockReturnValue('0');
    if (change === 'rate') values['L:A32NX_EFB_REFUEL_RATE_SETTING'] = 2;
    if (change === 'hose') values[hose] = -1;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(command, 'Number', 0);
    expect(write).toHaveBeenCalledWith(started, 'Bool', false);
    expect(write.mock.calls.some(([name]) => /QUANTITY|DESIRED/.test(name))).toBe(false);
  });

  it.each([-1, 1647, NaN, Infinity])('rejects the entire load for invalid trim target %s', (bad) => {
    const { values, controller, write } = setup(2);
    values['L:A32NX_FUEL_TRIM_DESIRED'] = bad;
    values['L:A32NX_FUEL_RIGHT_MAIN_DESIRED'] = 400;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(started, 'Bool', false);
    expect(write.mock.calls.some(([name]) => /QUANTITY|DESIRED/.test(name))).toBe(false);
  });

  const completed = 'L:A32NX_A339_REFUEL_COMPLETED';

  it('only acknowledges a confirmed service after closure and tolerates subsequent APU use', () => {
    const { values, controller, write } = setup(0);
    values[left] = 50;
    values['L:A32NX_FUEL_LEFT_MAIN_DESIRED'] = 50;
    values[position] = 2;
    controller.update(150);
    values[started] = 0;
    controller.update(150);
    expect(write).not.toHaveBeenCalledWith(completed, 'Bool', true);
    values[position] = 0;
    values[left] -= 0.003;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(completed, 'Bool', true);
    write.mockClear();
    controller.update(29_699);
    expect(write).not.toHaveBeenCalled();
    controller.update(1);
    expect(write.mock.calls).toEqual([[completed, 'Bool', false]]);
  });

  it.each([
    ['L:A32NX_FUEL_TRIM_DESIRED', 1],
    [started, 1],
    [position, 2],
    ['ENG COMBUSTION:1', 1],
    ['ENG COMBUSTION:2', 1],
    ['SIM ON GROUND', 0],
  ] as const)('clears acknowledgement when %s changes', (key, value) => {
    const { values, controller, write } = setup(0);
    controller.update(150);
    values[started] = 0;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(completed, 'Bool', true);
    write.mockClear();
    values[key] = value;
    controller.update(150);
    expect(write).toHaveBeenCalledWith(completed, 'Bool', false);
  });

  it('does not acknowledge a disconnected GSX service even when quantities match', () => {
    vi.spyOn(NXDataStore, 'getLegacy').mockReturnValue('1');
    const { controller, values, write } = setup(1);
    controller.update(150);
    values[started] = 0;
    controller.update(150);
    expect(write).not.toHaveBeenCalledWith(completed, 'Bool', true);
  });

  it.each(['hose', 'sync', 'state', 'request'] as const)(
    'holds completion only for the same late GSX disconnect and clears it on %s',
    (reason) => {
      const sync = vi.spyOn(NXDataStore, 'getLegacy').mockReturnValue('1');
      const { controller, values, write } = setup(1);
      const hose = 'L:FSDT_GSX_FUELHOSE_CONNECTED';
      const service = 'L:FSDT_GSX_REFUELING_STATE';
      values[hose] = 1;
      values[service] = GsxServiceStates.ACTIVE;
      controller.update(150);
      values[started] = 0;
      controller.update(150);
      expect(write).toHaveBeenCalledWith(completed, 'Bool', true);
      write.mockClear();
      controller.update(50_800);
      expect(write).not.toHaveBeenCalled();
      if (reason === 'hose') values[hose] = 0;
      if (reason === 'sync') sync.mockReturnValue('0');
      if (reason === 'state') values[service] = 0;
      if (reason === 'request') values[service] = GsxServiceStates.REQUESTED;
      controller.update(150);
      values[hose] = 1;
      values[service] = GsxServiceStates.ACTIVE;
      sync.mockReturnValue('1');
      controller.update(150);
      expect(write.mock.calls).toEqual([[completed, 'Bool', false]]);
    },
  );
});
