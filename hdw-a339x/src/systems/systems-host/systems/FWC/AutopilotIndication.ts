// SPDX-License-Identifier: GPL-3.0

/** Fmgc::getDiscreteOutputs pulses the AP lights during its ground self-test.
 *  Qualify each channel independently before detecting a falling edge in the FWC.
 *  Airborne disconnect detection continues to use the raw engagement discretes.
 */
export function apEngagedForWarnings(
  onGround: boolean,
  ap1: boolean,
  fmgc1Healthy: boolean,
  ap2: boolean,
  fmgc2Healthy: boolean,
): boolean {
  return (ap1 && (!onGround || fmgc1Healthy)) || (ap2 && (!onGround || fmgc2Healthy));
}
