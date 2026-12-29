// Copyright (c) 2021-2023 FlyByWire Simulations
// SPDX-License-Identifier: GPL-3.0
// Headwind A330-941 CAB PRESS. CEB DSC-21-20, SD indications.
import React, { useEffect, useState } from 'react';
import { useArinc429Var, useSimVar } from '@flybywiresim/fbw-sdk-react';
import { PageTitle } from '../../Common/PageTitle';
import { EcamPage } from '../../Common/EcamPage';
import '../../Common/CommonStyles.scss';
import './Press.scss';

const white = '#fff';
const green = '#00fd3d';
const amber = '#ffa800';
const red = '#ff2222';
const cyan = '#00ffff';
const ink = (fill = white, fontSize = 21) => ({ fill, fontSize, textAnchor: 'middle' as const });
const line = (stroke = white, strokeWidth = 2) => ({ stroke, strokeWidth, fill: 'none' });
const usePress = (key: string): number => useSimVar('L:A32NX_' + key, 'number', 150)[0];
const nearest = (n: number, step = 50) => Math.round(n / step) * step;

function Dial({ x, title, unit, value, min, max, ticks, colour, pulse, valid, limits = [] }: {
  x: number; title: string; unit: string; value: number; min: number; max: number;
  ticks: number[]; colour: string; pulse: boolean; valid: boolean; limits?: number[];
}) {
  const angle = (v: number) => -116 + 232 * (Math.max(min, Math.min(max, v)) - min) / (max - min);
  const point = (v: number, r: number) => {
    const a = angle(v) * Math.PI / 180;
    return [r * Math.sin(a), -r * Math.cos(a)];
  };
  const arc = (a: number, b: number) =>
    'M' + point(a, 69) + ' A69 69 0 ' + (angle(b) - angle(a) > 180 ? 1 : 0) + ' 1 ' + point(b, 69);
  return (
    <g transform={'translate(' + x + ' 172)'}>
      {title === 'P' && <path d="M-46 -98 L-39 -113 L-32 -98 Z" style={line(white, 2)} />}
      <text y={-97} style={ink()}>{title}<tspan style={ink(cyan, 16)}> {unit}</tspan></text>
      <path d={arc(min, max)} style={line()} />
      {limits.map((v, i) => <path key={v} d={i === 0 && limits.length > 1 ? arc(min, v) : arc(v, max)}
        style={line(limits.length === 1 ? red : amber, 5)} />)}
      {ticks.map(v => (
        <g key={v}>
          <path d={'M' + point(v, 69) + ' L' + point(v, 59)} style={line()} />
          <text x={point(v, 46)[0]} y={point(v, 46)[1] + 6} style={ink(white, 17)}>{Math.abs(max >= 1000 ? v / 1000 : v)}</text>
        </g>
      ))}
      {valid && <path d={'M0 0 L' + point(value, 73)} style={line(colour, 4)} />}
      <text y={54} className={valid && pulse ? 'GreenTextPulse' : ''} style={ink(valid ? colour : amber, 26)}>
        {!valid ? 'XX' : unit === 'PSI' ? value.toFixed(1) : nearest(value)}
      </text>
    </g>
  );
}

function Outflow({ side, x, airborne }: { side: string; x: number; airborne: boolean }) {
  const position = usePress('PRESS_' + side + '_POSITION');
  const manual = !!usePress('PRESS_' + side + '_MANUAL');
  const jam = !!usePress('PRESS_' + side + '_JAM');
  const warn = !manual && (jam || (airborne && position > 95));
  const rotation = -90 * Math.max(0, Math.min(position, 100)) / 100;
  return (
    <g transform={'translate(' + x + ' 413)'}>
      {manual && <text x={27} y={-88} style={ink(green)}>MAN</text>}
      <text x={27} y={-61} style={ink(warn ? amber : white)}>{side}</text>
      <path d="M0 -49 V-57 M34 -34 L40 -40 M49 0 H57 M0 -49 A49 49 0 0 1 49 0" style={line()} />
      <path d="M0 0 H51" transform={'rotate(' + rotation + ')'} style={line(warn ? amber : green, 5)} />
      <circle r={4} fill={white} />
    </g>
  );
}

function Pack({ n, x }: { n: number; x: number }) {
  const open = !!usePress('COND_PACK_FLOW_VALVE_' + n + '_IS_OPEN');
  const running = usePress('ENGINE_N2:' + n) >= 60;
  const fault = !!usePress('OVHD_COND_PACK_' + n + '_PB_HAS_FAULT');
  const warn = fault || (running && !open);
  return (
    <g transform={'translate(' + x + ' 453)'}>
      <path d="M0 -22 L-11 -3 H11 Z" style={line(warn ? amber : green, 3)} />
      <text y={25} style={ink(warn ? amber : white)}>PACK {n}</text>
    </g>
  );
}

function Vent() {
  const valid = !!usePress('A339_OVBD_VALID');
  const jam = !!usePress('A339_OVBD_FAULT');
  const low = !!usePress('A339_EXTRACT_LOW');
  const angle = usePress('A339_OVBD_POSITION') * 0.9;
  return (
    <g transform="translate(300 350)">
      <text y={0} style={ink(low ? amber : white, 18)}>VENT</text>
      <text y={26} style={ink(jam || !valid ? amber : white, 17)}>EXTRACT</text>
      {valid ? <g transform="translate(0 63)">
        <circle r={15} fill="black" stroke={jam ? amber : green} strokeWidth={2} />
        <path d="M-14 0 H14" transform={'rotate(' + angle + ')'} style={line(jam ? amber : green, 3)} />
      </g> : <text y={62} style={ink(amber)}>XX</text>}
    </g>
  );
}

export const PressPage = () => {
  const active = usePress('PRESS_ACTIVE_SYSTEM') === 2 ? 2 : 1;
  const man = !usePress('OVHD_PRESS_MODE_SEL_PB_IS_AUTO');
  const selector = usePress('OVHD_PRESS_VALVE_SEL');
  const both = man && selector === 0;
  const sys1 = useArinc429Var('L:A32NX_PRESS_CPC_1_DISCRETE_WORD');
  const sys2 = useArinc429Var('L:A32NX_PRESS_CPC_2_DISCRETE_WORD');
  const prefix = 'L:A32NX_PRESS_CPC_' + active;
  const alt = useArinc429Var(prefix + '_CABIN_ALTITUDE', 200);
  const vs = useArinc429Var(prefix + '_CABIN_VS', 200);
  const dp = useArinc429Var(prefix + '_CABIN_DELTA_PRESSURE', 200);
  const backupAlt = usePress('PRESS_MAN_CABIN_ALTITUDE');
  const backupVs = usePress('PRESS_MAN_CABIN_VS');
  const backupDp = usePress('PRESS_MAN_CABIN_DELTA_PRESSURE');
  const altitude = both ? backupAlt : alt.value;
  const rate = both ? backupVs : vs.value;
  const pressure = both ? backupDp : dp.value;
  const valid = both || dp.isNormalOperation();
  const phase = usePress('FWC_FLIGHT_PHASE');
  const [approach, setApproach] = useState(false);
  useEffect(() => {
    setApproach(prev => valid && phase === 7 && (pressure > 1.5 || (prev && pressure > 1)));
  }, [valid, phase, pressure]);
  const [ground] = useSimVar('SIM ON GROUND', 'bool', 250);
  const knob = usePress('OVHD_PRESS_LDG_ELEV_KNOB');
  const auto = knob < -2100;
  const fm = useArinc429Var('L:A32NX_FM1_LANDING_ELEVATION', 500);
  const landing = auto ? fm.value : Math.min(14000, Math.max(-2000, knob));
  const missing = auto && !fm.isNormalOperation();
  const relief = usePress('PRESS_SAFETY_VALVE_OPEN_PERCENTAGE') > 0;
  const dpAmber = pressure <= -0.2 || pressure >= 8.85;
  return (
    <EcamPage name="main-press">
      <PageTitle x={6} y={18} text="CAB PRESS" />
      {!both && Number.isFinite(knob) && <g>
        <text x={276} y={23} style={ink()}>LDG ELEV</text>
        <text x={391} y={23} style={ink(missing ? amber : green)}>{auto ? 'AUTO' : 'MAN'}</text>
        <text x={494} y={23} style={ink(missing ? amber : green, 23)}>{missing ? 'XX' : nearest(landing)}</text>
        <text x={566} y={23} style={ink(cyan, 17)}>FT</text>
      </g>}
      <Dial x={98} title="P" unit="PSI" min={-1} max={10} ticks={[0, 5, 10]} value={pressure}
        valid={valid} colour={dpAmber ? amber : green} pulse={!dpAmber && approach} limits={[-0.2, 8.85]} />
      <Dial x={300} title="V/S" unit="FT/MIN" min={-2000} max={2000} ticks={[-2000, 0, 2000]} value={rate}
        valid={both || vs.isNormalOperation()} colour={green} pulse={Math.abs(rate) > 1800} />
      <Dial x={502} title="CAB ALT" unit="FT" min={0} max={11000} ticks={[0, 5000, 10000]} value={altitude}
        valid={both || alt.isNormalOperation()} colour={altitude > 9550 ? red : green}
        pulse={altitude >= 8800 && altitude <= 9550} limits={[9550]} />
      <path d="M66 413 H163 M220 413 H383 M440 413 H546 V342 M546 306 V290 Q546 265 521 265 H66 Q18 336 66 413" style={line()} />
      <text x={300} y={309} style={ink(!both && (active === 1 ? sys1 : sys2).isFailureWarning() ? amber : green, 24)}>
        {both ? 'MAN' : 'SYS ' + active}
      </text>
      <text x={489} y={299} style={ink(relief ? amber : white, 19)}>SAFETY</text>
      <path d={relief ? 'M546 306 L526 334' : 'M546 306 V342'} style={line(relief ? amber : green, 4)} />
      <Vent />
      <Outflow side="FWD" x={163} airborne={!ground} />
      <Outflow side="AFT" x={383} airborne={!ground} />
      <Pack n={1} x={90} />
      <Pack n={2} x={510} />
    </EcamPage>
  );
};
