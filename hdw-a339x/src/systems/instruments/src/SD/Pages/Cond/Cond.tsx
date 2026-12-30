// SPDX-License-Identifier: GPL-3.0
// CEB DSC-21-10-50 / 21-40-30. The current cabin plant has three temperature zones.
import React from 'react';
import { usePersistentSetting, useSimVar } from '@flybywiresim/fbw-sdk-react';
import { PageTitle } from '../../Common/PageTitle';
import { EcamPage } from '../../Common/EcamPage';
import '../../Common/CommonStyles.scss';

const white = '#fff';
const green = '#00fd3d';
const amber = '#ffa800';
const ink = (fill = white, fontSize = 20) => ({ fill, fontSize, textAnchor: 'middle' as const });
const line = (stroke = white) => ({ stroke, strokeWidth: 2, fill: 'none' });
const useCond = (name: string): number => useSimVar('L:A32NX_' + name, 'number', 200)[0];

function Valve({ x, y, angle, bad }: { x: number; y: number; angle: number; bad: boolean }) {
  const stroke = bad ? amber : green;
  return <g transform={'translate(' + x + ' ' + y + ')'}>
    <circle r={15} stroke={stroke} strokeWidth={2} fill="black" />
    <path d="M-14 0 H14" transform={'rotate(' + angle + ')'} style={line(stroke)} />
  </g>;
}

function Zone({ name, x, cargo, metric }: { name: string; x: number; cargo: boolean; metric: boolean }) {
  const prefix = (cargo ? 'A339_' : 'COND_') + name + '_';
  const zone = useCond(prefix + 'TEMP');
  const duct = useCond(prefix + (cargo ? 'DUCT' : 'DUCT_TEMP'));
  const hot = !!useCond('A339_' + name + (cargo ? '_DUCT_AMBER' : '_CAB_AMBER'));
  const position = useCond(prefix + (cargo ? 'HEAT' : 'TRIM_AIR_VALVE_POSITION'));
  const fault = !!useCond('A339_' + name + '_HEAT_FAULT');
  const show = (v: number) => Math.round(metric ? v : 32 + v * 1.8);
  return <g transform={'translate(' + x + ' ' + (cargo ? 341 : 95) + ')'}>
    <text style={ink()}>{name}</text>
    <text y={31} style={ink(green, 26)}>{show(zone)}</text>
    <text y={70} style={ink(hot ? amber : green, 22)}>{show(duct)}</text>
    <path d="M-27 90 Q0 66 27 90" style={line()} />
    <text x={-40} y={98} style={ink(green, 17)}>C</text>
    <text x={40} y={98} style={ink(green, 17)}>H</text>
    <path d="M0 113 V85 M-5 94 L0 85 L5 94" transform={'rotate(' + (position * 0.9 - 45) + ' 0 113)'}
      style={line(cargo && fault ? amber : green)} />
  </g>;
}

function Feed({ n, x }: { n: number; x: number }) {
  const open = !!useCond('COND_HOT_AIR_' + n + '_OPEN');
  const pb = 'OVHD_COND_HOT_AIR_' + (n === 1 ? '' : '2_') + 'PB_';
  const selected = !!useCond(pb + 'IS_ON');
  const fault = !!useCond(pb + 'HAS_FAULT');
  const flow = !!useCond('COND_PACK_FLOW_VALVE_' + n + '_IS_OPEN');
  // CEB DSC-21-10-50 p.14. The label follows the FCV, the symbol follows the hot-air valve.
  const commanded = !!useCond('COND_HOT_AIR_' + n + '_COMMAND');
  const abnormal = !flow || !selected || fault || open !== commanded;
  return <g>
    <text x={x} y={277} style={ink(flow ? green : amber, 17)}>HOT AIR {n}</text>
    <path d={'M' + (n === 1 ? 12 : 588) + ' 239 H' + x} style={line(flow ? green : amber)} />
    <Valve x={x} y={239} angle={open ? 0 : 90} bad={abnormal} />
  </g>;
}

export const CondPage = () => {
  const [metric] = usePersistentSetting('CONFIG_USING_METRIC_UNIT');
  const left = !!useCond('A339_CAB_FAN_L');
  const right = !!useCond('A339_CAB_FAN_R');
  const cold = useCond('A339_COLD_POSITION');
  const coldBad = !!useCond('A339_COLD_AMBER');
  const packLimit = !!useCond('A339_PACK_LIMIT');
  const cross = !!useCond('A339_HOT_X_OPEN');
  const crossFault = !!useCond('A339_HOT_X_FAULT');
  const hot1 = !!useCond('COND_HOT_AIR_1_OPEN');
  const hot2 = !!useCond('COND_HOT_AIR_2_OPEN');
  const supplied1 = hot1 || (cross && hot2);
  const supplied2 = hot2 || (cross && hot1);
  return <EcamPage name="cond-page">
    <PageTitle x={6} y={18} text="COND" />
    <text x={526} y={23} style={ink()}>TEMP<tspan fill="cyan">{metric ? ' °C' : ' °F'}</tspan></text>
    {!left && <text x={205} y={50} style={ink(amber)}>FAN</text>}
    {!right && <text x={395} y={50} style={ink(amber)}>FAN</text>}
    <path d="M553 66 H102 Q21 95 21 135 Q21 141 49 141 H554 M204 66 V141 M397 66 V141" style={line()} />
    <path d="M57 239 H380 M110 209 V239 M300 209 V239" style={line(supplied1 ? green : amber)} />
    <path d="M410 239 H543 M490 209 V239" style={line(supplied2 ? green : amber)} />
    <Valve x={395} y={239} angle={cross ? 0 : 90} bad={crossFault} />
    <Feed n={1} x={57} /><Feed n={2} x={543} />
    {['CKPT', 'FWD', 'AFT'].map((name, i) =>
      <Zone key={name} name={name} x={110 + i * 190} cargo={false} metric={!!metric} />)}
    <text x={300} y={298} style={ink()}>CARGO</text>
    <path d="M90 315 H510 V387 H90 Z M330 315 V387" style={line()} />
    <Zone name="FWD" x={179} cargo metric={!!metric} />
    <Zone name="BULK" x={423} cargo metric={!!metric} />
    <path d="M90 350 H51 V431" style={line(packLimit ? amber : green)} />
    <Valve x={51} y={402} angle={cold * 0.9} bad={coldBad} />
    <text x={51} y={455} style={ink(white, 17)}>COLD</text>
  </EcamPage>;
};
