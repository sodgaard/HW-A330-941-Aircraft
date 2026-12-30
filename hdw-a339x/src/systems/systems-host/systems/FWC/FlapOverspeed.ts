// SPDX-License-Identifier: GPL-3.0
// Cebu Pacific A330 FCOM DSC-27-30-10 p. 3/6. Use the actual VFE + 4 kt,
// not the airspeed rounded for display. SFCC keeps index 3 during CONF 1*.
const limits = [0, 240, 215, 196, 186, 180] as const;

// Airbus Safety First 20, slat/flap retraction. On the A330 the PFD follows the lever,
// but the overspeed warning must still protect slats during retraction.
export function flapOverspeedVfe(
  index: number,
  leverTwo: boolean,
  relief: boolean,
  cas: number,
  slatsOut = false,
): number {
  // The SFCC holds CONF 1 during alpha/speed lock. At unlock the index
  // becomes clean immediately, before the slats reach the retracted band.
  const protectedIndex = index === 0 && slatsOut ? 1 : index;
  const vfe = protectedIndex === 3 && leverTwo && relief ? 205 : limits[protectedIndex];
  return vfe && cas >= vfe + 4 ? vfe : 0;
}
