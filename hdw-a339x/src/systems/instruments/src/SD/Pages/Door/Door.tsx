import React from 'react';
import { useSimVar, useArinc429Var } from '@flybywiresim/fbw-sdk-react';

import './Door.scss';

// DSC-52-20. Each symbol, leader, caption and slide uses the same sample.
function DoorIndications() {
  const [unlocked] = useSimVar('L:A32NX_A339_DOOR_NOT_LOCKED_MASK', 'number', 100);
  const [invalid] = useSimVar('L:A32NX_A339_DOOR_INVALID_MASK', 'number', 100);
  const [slides] = useSimVar('L:A32NX_SLIDES_ARMED', 'bool', 250);
  const hatches = ['FwdLeft', 'FwdRight', 'FwdMiddleLeft', 'FwdMiddleRight',
    'AftMiddleLeft', 'AftMiddleRight', 'AftLeft', 'AftRight', 'FwdCargo', 'AftCargo', 'BulkCargo'];
  return (
    <g id="DoorIndications" textAnchor="middle" alignmentBaseline="central">
      {hatches.map((name, i) => {
        const cabin = i < 8;
        const left = cabin && i % 2 === 0;
        const y = [135, 135, 210, 210, 334, 334, 437, 437, 175, 375, 406][i];
        const x = left ? 270 : cabin ? 330 : i === 10 ? 322 : 327;
        const width = cabin ? 12 : 17;
        const unknown = !!(invalid & (1 << i));
        const open = !!(unlocked & (1 << i));
        const caption = cabin ? 'CABIN' : i === 10 ? 'BULK' : 'CARGO';
        const color = unknown ? 'DoorInvalidText' : 'DoorAmberText';
        return (
          <g id={'Door' + name} key={name}>
            {unknown ? (
              <path className="DoorCross" d={`M${x - 6},${y - 9}l12,18m0,-18l-12,18`} />
            ) : (
              <rect className={open ? 'WarningShape' : 'DoorShape'} x={x - width / 2} y={y - 10} width={width} height={20} />
            )}
            {(open || unknown) && (
              <g className={color}>
                <path className="DoorLeader" d={`M${left ? 144 : 397},${y}h${left ? 54 : 51}`} />
                <text x={left ? 99 : 497} y={y + 6}>{caption}</text>
              </g>
            )}
            {cabin && (unknown || slides || open) && (
              <text className={unknown || !slides ? 'DoorAmberText' : 'DoorInvalidText'} x={left ? 231 : 369} y={y + 6}>
                {unknown ? 'XX' : slides ? 'SLIDE' : '- - -'}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

export const DoorPage = () => {
  const [supplyOff] = useSimVar('L:PUSH_OVHD_OXYGEN_CREW', 'bool', 200);
  const [capt] = useSimVar('L:A32NX_A339_OXY_PSI:1', 'number', 200);
  const [fo] = useSimVar('L:A32NX_A339_OXY_PSI:2', 'number', 200);
  const [low1] = useSimVar('L:A32NX_A339_OXY_REG_LOW:1', 'bool', 200);
  const [low2] = useSimVar('L:A32NX_A339_OXY_REG_LOW:2', 'bool', 200);
  const oxygen = supplyOff || low1 || low2 || Math.min(capt, fo) < 200;
  const [cockpit] = useSimVar('L:A32NX_COCKPIT_DOOR_LOCKED', 'bool', 1000);

  const cpc1DiscreteWord = useArinc429Var('L:A32NX_PRESS_CPC_1_DISCRETE_WORD');

  const [autoMode] = useSimVar('L:A32NX_OVHD_PRESS_MODE_SEL_PB_IS_AUTO', 'Bool', 1000);

  const activeCpcNumber = cpc1DiscreteWord.bitValueOr(11, false) ? 1 : 2;
  const arincCabinVs = useArinc429Var(`L:A32NX_PRESS_CPC_${activeCpcNumber}_CABIN_VS`, 500);
  const [manCabinVs] = useSimVar('L:A32NX_PRESS_MAN_CABIN_VS', 'feet per minute', 500);
  const cabinVs = arincCabinVs.isNormalOperation() ? arincCabinVs.value : manCabinVs;

  const [left1LandingGear] = useSimVar('L:A32NX_LGCIU_1_LEFT_GEAR_COMPRESSED', 'bool', 1000);
  const [right1LandingGear] = useSimVar('L:A32NX_LGCIU_1_RIGHT_GEAR_COMPRESSED', 'bool', 1000);
  const aircraftOnGround: boolean = left1LandingGear === 1 || right1LandingGear === 1;

  return (
    <>
      {/* This is already in an svg so we should remove the containing one - TODO remove style once we are not in the Asobo ECAM */}
      <svg id="door-page" viewBox="0 0 600 600" style={{ marginTop: '-60px' }} xmlns="http://www.w3.org/2000/svg">
        <g id="fuselage">
          <path className="MainShape" d="M 267 473 l -5 -13 l 0 -340 C 260,102 276,52 300,40" />
          <path className="MainShape" d="M 333 473 l 5 -13 l 0 -340 C 340,102 324,52 300,40" />
          <line className="MainShape" x1="262" y1="225" x2="160" y2="260" />
          <line className="MainShape" x1="338" y1="225" x2="440" y2="260" />
        </g>

        <g id="hatches">
          <path id="DoorCockpit" className={cockpit ? 'DoorShape' : 'WarningShape'} d="M295 105 l0 -15 l9 0 l0 15Z" />
          <DoorIndications />
          <g
            id="vsArrow"
            className={!aircraftOnGround && (cabinVs * 60 <= -50 || cabinVs * 60 >= 50) && autoMode ? '' : 'Hide'}
            transform={cabinVs * 60 <= -50 ? 'translate(-340, 890) scale(1, -1)' : 'translate(-340, 100) scale(1, 1)'}
          >
            <path d="M433,405 h7 L446,395" className="VsIndicator" strokeLinejoin="miter" />
            <polygon points="452,388 447,396 457,396" transform="rotate(38,452,388)" className="VsIndicator" />
          </g>
        </g>

        {/* Texts */}
        <g id="texts">
          <text
            id="PageTitle"
            className="Title"
            x="300"
            y="16"
            textAnchor="middle"
            alignmentBaseline="central"
            textDecoration="underline"
          >
            DOOR/OXY
          </text>

          <text
            id="oxy"
            className={oxygen ? 'OxyWarn' : 'Oxygen'}
            x="490"
            y="18"
            textAnchor="middle"
            alignmentBaseline="central"
          >
            CKPT OXY
          </text>

          {[capt, fo].map((psi, i) => (
            <g key={i} transform={`translate(${i ? 552 : 426} 48)`}>
              {psi < 800 && <path d="M-32 -16 V14 H32" className="OxyBracket" />}
              <text className={psi < 200 ? 'OxyWarn' : psi < 500 ? 'Value OxyPulse' : 'Value'}
                textAnchor="middle" alignmentBaseline="central">{psi}</text>
            </g>
          ))}
          <text className="Unit" x="489" y="48" textAnchor="middle" alignmentBaseline="central">PSI</text>
          {!!(low1 || low2) && (
            <text className="Warning" x="489" y="86" textAnchor="middle">
              REGUL {low1 && low2 ? '1+2' : low1 ? '1' : '2'} LO PR
            </text>
          )}

          <text
            id="cab_vs"
            x="41"
            y="497"
            className={aircraftOnGround ? 'Hide' : 'Oxygen'}
            textAnchor="middle"
            alignmentBaseline="central"
          >
            V/S
          </text>
          <text
            id="CabinVerticalSpeed"
            className={aircraftOnGround ? 'Hide' : 'Value'}
            x="158.5"
            y="503.5"
            textAnchor="middle"
          >
            {!autoMode ? Math.round(cabinVs / 50) * 50 : Math.abs(Math.round(cabinVs / 50) * 50)}
          </text>
          <text
            id="vs_unit"
            className={aircraftOnGround ? 'Hide' : 'Unit'}
            x="217"
            y="497"
            textAnchor="middle"
            alignmentBaseline="central"
          >
            FT/MIN
          </text>
        </g>
      </svg>
    </>
  );
};
