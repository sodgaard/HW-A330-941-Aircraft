// SPDX-License-Identifier: GPL-3.0
import { describe, expect, it } from 'vitest';
import { SdPages as Page } from '@shared/SdPages';
import { SdPageLogic, checkControls, startInProgress, systemPages, type PageInputs } from './SdPageLogic';

const base: PageInputs = {
  phase: 2, apuMaster: false, apuN: null, starting: false, controlsMoved: false, gearDown: true,
  cruiseDelayed: false, failure: Page.NONE, oxygenAdvisory: false, selection: Page.NONE,
  all: false, statusNormal: true, clear: false,
};

function panel() {
  const logic = new SdPageLogic();
  let selected = Page.NONE;
  return (input: Partial<PageInputs> = {}, dt = 0) => {
    const result = logic.update({ ...base, selection: selected, ...input }, dt);
    selected = result.selection;
    return result.display;
  };
}

describe('A330 normal ECAM page control', () => {
  it('uses the ECP key order and holds each page for three seconds, including FUEL', () => {
    const display = panel();
    expect(systemPages).toEqual([0, 1, 2, 3, 4, 5, 14, 6, 7, 8, 9, 10, 11]);
    for (const page of systemPages) {
      expect(display({ all: true }, page === Page.ENG ? 0 : 1)).toBe(page);
      expect(display({ all: true }, 2999)).toBe(page);
    }
    expect(display({ all: true }, 1)).toBe(Page.ENG);
    expect(display()).toBe(Page.ENG);
    expect(display({ selection: Page.NONE })).toBe(Page.WHEEL);
  });

  it('restores automatic operation after NORMAL status, including a change of phase', () => {
    const display = panel();
    expect(display({ phase: 1 })).toBe(Page.DOOR);
    expect(display({ phase: 1, selection: Page.STS })).toBe(Page.STS);
    expect(display({}, 2999)).toBe(Page.STS);
    expect(display({}, 1)).toBe(Page.WHEEL);
    expect(display({ phase: 3 })).toBe(Page.ENG);
  });

  it('returns to the selected page on CLR and does not time out a populated STATUS page', () => {
    const display = panel();
    expect(display({ selection: Page.BLEED })).toBe(Page.BLEED);
    expect(display({ selection: Page.STS })).toBe(Page.STS);
    expect(display({ statusNormal: false }, 7000)).toBe(Page.STS);
    expect(display({ clear: true })).toBe(Page.BLEED);
    expect(display({ selection: Page.STS })).toBe(Page.STS);
    expect(display({}, 3000)).toBe(Page.BLEED);
  });

  it('uses strict 3 and 22 degree thresholds and a retriggerable 20 s delay', () => {
    const display = panel();
    expect(display()).toBe(Page.WHEEL);
    expect(checkControls(-3, 3, 22)).toBe(false);
    for (const controlsMoved of [checkControls(3.1, 0, 0), checkControls(0, -3.1, 0), checkControls(0, 0, -22.1)]) {
      expect(controlsMoved).toBe(true);
      expect(display({ controlsMoved })).toBe(Page.FCTL);
      expect(display({}, 19999)).toBe(Page.FCTL);
    }
    expect(display({}, 1)).toBe(Page.WHEEL);
  });

  it('counts ten continuous seconds strictly above 95% including time behind a manual page', () => {
    const display = panel();
    const high = { apuMaster: true, apuN: 96 };
    expect(display({ apuMaster: true })).toBe(Page.APU);
    expect(display(high, 9999)).toBe(Page.APU);
    expect(display({ apuMaster: true, apuN: 95 }, 1)).toBe(Page.APU);
    expect(display({ ...high, selection: Page.HYD }, 9999)).toBe(Page.HYD);
    expect(display({ ...high, selection: Page.NONE })).toBe(Page.APU);
    expect(display(high, 1)).toBe(Page.WHEEL);
    expect(display({ apuMaster: true, apuN: 60 })).toBe(Page.APU);
    expect(display()).toBe(Page.WHEEL);
  });

  it('uses CRANK and either start channel, without a stale ENG page after completion', () => {
    const display = panel();
    for (const starting of [startInProgress(0, 0, 0), startInProgress(2, 1, 0), startInProgress(1, 6, 2)]) {
      expect(display({ starting })).toBe(Page.ENG);
    }
    expect(display({ starting: startInProgress(2, 6, 6) })).toBe(Page.WHEEL);
  });

  it('keeps failure priority, manual inspection and advisory return distinct', () => {
    const display = panel();
    expect(display({ oxygenAdvisory: true })).toBe(Page.DOOR);
    expect(display({ oxygenAdvisory: true, selection: Page.FUEL })).toBe(Page.FUEL);
    expect(display({ failure: Page.ENG, all: true })).toBe(Page.ENG);
    expect(display({ failure: Page.ENG, all: true }, 7000)).toBe(Page.ENG);
    expect(display({ failure: Page.ENG, selection: Page.HYD })).toBe(Page.HYD);
    expect(display({ failure: Page.ENG, selection: Page.NONE })).toBe(Page.ENG);
    expect(display()).toBe(Page.WHEEL);
  });

  it('restarts the departure delay on a second sector', () => {
    const display = panel();
    for (let sector = 0; sector < 2; sector++) {
      expect(display({ phase: 5 })).toBe(Page.ENG);
      const air = { phase: 6, gearDown: false, cruiseDelayed: true };
      expect(display(air, 59999)).toBe(Page.ENG);
      expect(display(air, 1)).toBe(Page.CRZ);
      expect(display({ phase: 7 })).toBe(Page.WHEEL);
    }
  });
});
