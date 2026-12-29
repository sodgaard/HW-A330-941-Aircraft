// SPDX-License-Identifier: GPL-3.0
// Cebu Pacific A330 FCOM DSC-27-30-10 p. 3/6. Use the actual VFE + 4 kt,
// not the airspeed rounded for display. SFCC keeps index 3 during CONF 1*.
const limits = [0, 240, 215, 196, 186, 180] as const;

export function flapOverspeedVfe(index: number, leverTwo: boolean, relief: boolean, cas: number): number {
  const vfe = index === 3 && leverTwo && relief ? 205 : limits[index];
  return vfe && cas >= vfe + 4 ? vfe : 0;
}
