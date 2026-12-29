// SPDX-License-Identifier: GPL-3.0
// CEB DSC-32-30-20 p.6. There is one pressure measurement per side and circuit.
// Use the simulated brake actuator's 50 psi threshold as the release deadband.
export function brakeReleased(
  antiSkid: boolean,
  ground: boolean,
  gear: number,
  normalPsi: number,
  alternatePsi: number,
): boolean {
  if (!antiSkid) return false;
  if (!ground) return gear > 0.99;
  return normalPsi >= 0 && normalPsi <= 50 && alternatePsi >= 0 && alternatePsi <= 50;
}

// Mark one actual maximum. Prefer the lowest wheel number in an exact tie.
export function hottestBrake(temperatures: (number | null)[]): number {
  let index = -1;
  let maximum = 100;
  temperatures.forEach((value, i) => {
    if (value !== null && Number.isFinite(value) && value > maximum) {
      index = i;
      maximum = value;
    }
  });
  return index;
}
