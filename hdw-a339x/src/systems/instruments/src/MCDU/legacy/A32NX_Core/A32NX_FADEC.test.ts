// SPDX-License-Identifier: GPL-3.0
import { afterEach, describe, expect, it, vi } from 'vitest';
import { A32NX_FADEC } from './A32NX_FADEC';

const selector = 'L:XMLVAR_ENG_MODE_SEL';
const ground = 'SIM ON GROUND';
const clock = 'E:ABSOLUTE TIME';
const bus = 'L:A32NX_ELEC_DC_ESS_BUS_IS_POWERED';
const switch1 = 'L:A32NX_OVHD_FADEC_1';
const switch2 = 'L:A32NX_OVHD_FADEC_2';
const lamp1 = 'L:A32NX_A339_FADEC_GND_ON:1';
const lamp2 = 'L:A32NX_A339_FADEC_GND_ON:2';
const engine1 = 'L:A32NX_FADEC_POWERED_ENG1';

function setup() {
  const values: Record<string, number> = { [bus]: 1, [selector]: 1, [clock]: 100, [ground]: 1 };
  vi.spyOn(SimVar, 'GetSimVarValue').mockImplementation((name) => values[name] ?? 0);
  vi.spyOn(SimVar, 'SetSimVarValue').mockImplementation(async (name, _unit, value) => {
    values[name] = Number(value);
  });
  const computers = [new A32NX_FADEC(1), new A32NX_FADEC(2)];
  const tick = (seconds = 0) => {
    values[clock] += seconds;
    computers.forEach((unit) => unit.update(100));
  };
  computers.forEach((unit) => unit.init());
  tick(301);
  return { values, tick };
}

afterEach(() => vi.restoreAllMocks());

describe('A330-941 285VU maintenance power', () => {
  it('times the two engines independently in simulation seconds', () => {
    const { values, tick } = setup();
    expect(values[engine1]).toBe(0);
    values[switch1] = 1;
    tick();
    expect(values[engine1]).toBe(1);
    tick(1.9);
    expect(values[lamp1]).toBe(0);
    tick(0.1);
    expect(values[lamp1]).toBe(1);
    tick(100);
    values[switch2] = 1;
    tick();
    expect(values[lamp2]).toBe(0);
    tick(1697);
    expect(values[lamp1]).toBe(1);
    tick(1);
    expect(values[lamp1]).toBe(0);
    expect(values[engine1]).toBe(0);
    expect(values[lamp2]).toBe(1);
    tick(102);
    expect(values[lamp2]).toBe(0);
  });

  it.each([
    [ground, 0],
    [bus, 0],
    ['L:A32NX_FIRE_BUTTON_ENG1', 1],
    ['TURB ENG N2:1', 32],
  ] as const)('inhibits or interrupts ground power with %s and requires reselection', (signal, level) => {
    const { values, tick } = setup();
    values[switch1] = 1;
    tick();
    tick(3);
    expect(values[lamp1]).toBe(1);
    const previous = values[signal] ?? 0;
    values[signal] = level;
    tick(1);
    expect(values[lamp1]).toBe(0);
    expect(values[engine1]).toBe(signal === 'TURB ENG N2:1' ? 1 : 0);
    values[signal] = previous;
    tick(5);
    expect(values[lamp1]).toBe(0);
    values[switch1] = 0;
    tick();
    values[switch1] = 1;
    tick();
    tick(2);
    expect(values[lamp1]).toBe(1);
  });

  it('keeps auto supply separate and gives the fire handle priority', () => {
    const { values, tick } = setup();
    values[selector] = 2;
    tick();
    expect(values[engine1]).toBe(1);
    values[selector] = 1;
    tick();
    tick(29);
    expect(values[engine1]).toBe(1);
    tick(1);
    expect(values[engine1]).toBe(0);
    values['TURB ENG N2:1'] = 40;
    values['L:A32NX_FIRE_BUTTON_ENG1'] = 1;
    tick();
    expect(values[engine1]).toBe(0);
  });
});
