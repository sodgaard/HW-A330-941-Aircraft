// SPDX-License-Identifier: GPL-3.0
// CEB DSC-30-20/30/70. The detector never selects anti-ice.
// MSFS supplies a single structural ice sample for the two powered detectors.
export class IceDetection {
  private clearMs = [0, 0, 0];

  update(
    deltaMs: number,
    power: [boolean, boolean],
    accretion: number,
    tat: number,
    active: [boolean, boolean, boolean],
  ) {
    const valid = power.some(Boolean) && Number.isFinite(accretion) && Number.isFinite(tat);
    // Retain the simulator's thresholds for detected and severe icing.
    const detected = valid && tat < 10 && accretion >= 0.1;
    const severe = detected && accretion >= 0.5;
    const elapsed = Number.isFinite(deltaMs) ? Math.max(0, deltaMs) : 0;
    for (let i = 0; i < active.length; i++) {
      this.clearMs[i] = valid && !detected && active[i] ? Math.min(130000, this.clearMs[i] + elapsed) : 0;
    }
    return { detected, severe, clear: this.clearMs.some((ms) => ms >= 130000) };
  }
}

// Index into ENG 1/2 green, then ENG 1/2 amber. A deselected inlet has no memo.
export function engineIceMemo(engine: 1 | 2, selected: boolean, operational: boolean) {
  return selected ? engine - 1 + (operational ? 0 : 2) : null;
}
