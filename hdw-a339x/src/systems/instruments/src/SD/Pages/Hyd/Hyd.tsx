// SPDX-License-Identifier: GPL-3.0
import React from 'react';
import { useSimVar } from '@flybywiresim/fbw-sdk-react';
import '../../Common/CommonStyles.scss';

const green = '#00fd3d';
const amber = '#ffa800';
const white = '#ffffff';
const cyan = '#00ffff';
const useHyd = (name: string) => useSimVar('L:A32NX_' + name, 'number', 250)[0];
const ink = (fill: string, fontSize = 25) => ({ fill, fontSize, textAnchor: 'middle' as const });
const line = (stroke: string) => ({ stroke, strokeWidth: 3, fill: 'none' });

function EnginePump({ name, engine, index, x }: { name: string; engine: number; index: number; x: number }) {
  const section = 'HYD_' + name + '_PUMP_' + index;
  const off = useHyd('A339_HYD_' + name[0] + engine + '_OFF');
  const press = useHyd(section + '_SECTION_PRESSURE_SWITCH');
  const open = useHyd(section + '_FIRE_VALVE_OPENED');
  const [rpm] = useSimVar('TURB ENG N2:' + engine, 'percent', 250);
  const normal = !off && press;
  const color = normal ? green : amber;
  return (
    <g transform={'translate(' + x + ' 0)'}>
      <path d="M0 302 V338 M0 391 V436" style={line(color)} />
      <rect x={-29} y={338} width={58} height={53} style={line(color)} />
      {off ? <path d="M-29 364 h58" style={line(amber)} /> : press ?
        <path d="M0 338 v53" style={line(green)} /> : <text y={374} style={ink(amber)}>LO</text>}
      <text x={-43} y={375} style={ink(rpm >= 55 ? white : amber, 29)}>{engine}</text>
      <circle cy={457} r={21} style={line(open ? green : amber)} />
      <path d={open ? 'M0 436 v42' : 'M-21 457 h42'} style={line(open ? green : amber)} />
      <path d="M0 478 V503" style={line(open ? green : amber)} />
    </g>
  );
}

function Rat() {
  const pos = useHyd('RAT_STOW_POSITION');
  const rpm = useHyd('RAT_RPM');
  const out = pos > 0.1;
  const color = out ? (rpm > 3000 ? green : amber) : white;
  return (
    <g>
      <text x={39} y={229} style={ink(out && rpm <= 3000 ? amber : white)}>RAT</text>
      <path d="M73 204 L101 220 L73 236 Z" style={{ ...line(color), fill: out ? color : 'none' }} />
      {!!out && <path d="M101 220 H136" style={line(color)} />}
      {rpm > 100 && <text x={62} y={270} style={ink(green, 21)}>{Math.round(rpm)} RPM</text>}
    </g>
  );
}

function System({ name, x, nominal }: { name: string; x: number; nominal: number }) {
  const prefix = 'HYD_' + name;
  const elec = 'A339_HYD_' + name[0];
  const psi = useHyd(prefix + '_SYSTEM_1_SECTION_PRESSURE');
  const normal = useHyd(prefix + '_SYSTEM_1_SECTION_PRESSURE_SWITCH');
  const low = useHyd(prefix + '_RESERVOIR_LEVEL_IS_LOW');
  const level = useHyd(prefix + '_RESERVOIR_LEVEL');
  const air = useHyd(prefix + '_RESERVOIR_AIR_PRESSURE_IS_LOW');
  const hot = useHyd(prefix + '_RESERVOIR_OVHT');
  const motorHot = useHyd(prefix + '_EPUMP_OVHT');
  const off = useHyd(elec + '_OFF');
  const cmd = useHyd(elec + '_CMD');
  const power = useHyd(elec + '_POWERED');
  const run = useHyd(elec + '_RUN');
  const dual = name === 'GREEN';
  const delivery = useHyd(prefix + '_PUMP_' + (dual ? 3 : 2) + '_SECTION_PRESSURE_SWITCH');
  const color = normal ? green : amber;
  const pumpColor = off ? amber : cmd ? (run && normal ? green : amber) : white;
  const quantity = Math.min(115, Math.max(0, (level / nominal) * 92));
  return (
    <g transform={'translate(' + x + ' 0)'}>
      <text y={88} style={ink(normal ? white : amber, 31)}>{name}</text>
      <text y={136} style={ink(psi < 1450 ? amber : green, 34)}>{Math.round(psi / 50) * 50}</text>
      <path d="M-17 181 L0 151 L17 181 Z M0 181 V302" style={line(color)} />
      <path d="M30 204 L4 220 L30 236 Z" style={{ ...line(pumpColor), fill: run ? pumpColor : 'none' }} />
      <text x={74} y={229} style={ink(!power || (cmd && !delivery) ? amber : white)}>ELEC</text>
      {!!motorHot && <text x={73} y={258} style={ink(amber)}>OVHT</text>}
      {dual && <path d="M-56 302 H56" style={line(color)} />}
      <EnginePump name={name} index={1} engine={name === 'YELLOW' ? 2 : 1} x={dual ? -56 : 0} />
      {dual && <EnginePump name={name} index={2} engine={2} x={56} />}
      {dual && <path d="M-56 503 H56" style={line(low ? amber : green)} />}
      <path d="M0 503 V530" style={line(low ? amber : green)} />
      <path d="M-28 530 H28 M-19 530 V650 H19 V530" style={line(white)} />
      <rect x={-15} y={650 - quantity} width={30} height={quantity} style={{ fill: low ? amber : green }} />
      <path d="M-22 629 H22" style={line(amber)} />
      {/* Nominal bracket remains white until return-temperature data is available. */}
      <path d="M24 546 H34 V568 H24" style={line(white)} />
      {!!air && <text x={-76} y={572} style={ink(amber, 21)}>LO AIR</text>}
      {!!air && <text x={-76} y={598} style={ink(amber, 21)}>PRESS</text>}
      {!!hot && <text x={77} y={620} style={ink(amber, 21)}>OVHT</text>}
    </g>
  );
}

export const HydPage = () => (
  <svg id="hyd-page" className="ecam-common-styles" viewBox="0 0 768 768" style={{ marginTop: '-60px' }}>
    <text className="Title UnderlineWhite" x={351} y={39}>HYD</text>
    <text x={260} y={136} style={ink(cyan, 22)}>PSI</text>
    <text x={508} y={136} style={ink(cyan, 22)}>PSI</text>
    <System x={136} name="GREEN" nominal={3.6} />
    <System x={384} name="BLUE" nominal={1.56} />
    <System x={632} name="YELLOW" nominal={3.8} />
    <Rat />
  </svg>
);
