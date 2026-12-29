// Copyright (c) 2021-2023 FlyByWire Simulations
// SPDX-License-Identifier: GPL-3.0
// A330-941 BLEED, CEB DSC-36-20 and DSC-21-10. Indicate feedback, not just commands.
import React from 'react';
import { useSimVar } from '@flybywiresim/fbw-sdk-react';
import { PageTitle } from '../../Common/PageTitle';
import { EcamPage } from '../../Common/EcamPage';
import '../../Common/CommonStyles.scss';

const green = '#00fd3d';
const amber = '#ffa800';
const white = '#ffffff';
const cyan = '#00ffff';
const useAir = (name: string): number => useSimVar('L:A32NX_' + name, 'number', 200)[0];
const ink = (fill = white, fontSize = 19) => ({ fill, fontSize, textAnchor: 'middle' as const });
const line = (stroke = green, strokeWidth = 2.5) => ({ stroke, strokeWidth, fill: 'none' });
const status = (warning: boolean) => (warning ? amber : green);

function Valve({ x, y, open, fault, transit = false, horizontal = false }: {
  x: number; y: number; open: boolean; fault: boolean; transit?: boolean; horizontal?: boolean;
}) {
  const colour = status(fault || transit);
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <circle r={14} style={{ ...line(colour), fill: '#040404' }} />
      <path d={transit ? 'M-10 10 L10 -10' : open !== horizontal ? 'M0 -14 V14' : 'M-14 0 H14'} style={line(colour)} />
    </g>
  );
}

function Gauge({ x, y, value, flow = false }: { x: number; y: number; value: number; flow?: boolean }) {
  const angle = Math.max(-65, Math.min(65, flow ? (value - 100) * 2.6 : (value - 0.5) * 110));
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <path d="M-31 -14 A34 34 0 0 1 31 -14 M0 -34 V-28" style={line(white, 2)} />
      <text x={-44} y={-7} style={ink(white, 15)}>{flow ? 'LO' : 'C'}</text>
      <text x={44} y={-7} style={ink(white, 15)}>{flow ? 'HI' : 'H'}</text>
      <path d="M0 0 V-35" transform={'rotate(' + angle + ')'} style={line(green, 3)} />
    </g>
  );
}

// DSC-36-20 p.10. Each valve has its own pressure, position and ground-open clock.
function useWingValve(channel: number, selected: boolean, ground: boolean) {
  const name = 'PNEU_WING_ANTI_ICE_' + channel + '_';
  const open = !useAir(name + 'VALVE_CLOSED');
  const high = !!useAir(name + 'HIGH_PRESSURE');
  const low = !!useAir(name + 'LOW_PRESSURE');
  const seconds = useAir(name + 'GROUND_OPEN_SECONDS');
  return { open, amber: open && (!selected || low || high || (ground && seconds > 35)) };
}

function Side({ n, ground }: { n: number; ground: boolean }) {
  const side = n === 1 ? -1 : 1;
  const eng = 'PNEU_ENG_' + n + '_';
  const pack = 'COND_PACK_' + n + '_';
  const open = !!useAir('COND_PACK_FLOW_VALVE_' + n + '_IS_OPEN');
  const flow = useAir(pack + 'FLOW_PCT');
  const outlet = useAir(pack + 'OUTLET_TEMPERATURE');
  const compressor = useAir(pack + 'COMP_C');
  const tcv = useAir(pack + 'TCV');
  const compHot = !!useAir(pack + 'COMP_HOT');
  const outletHot = !!useAir(pack + 'OUTLET_HOT');
  const pr = !!useAir(eng + 'PR_VALVE_OPEN');
  const hp = !!useAir(eng + 'HP_VALVE_OPEN');
  const prDisagree = !!useAir(eng + 'PR_DISAGREE');
  const hpDisagree = !!useAir(eng + 'HP_DISAGREE');
  const enabled = !!useAir('OVHD_PNEU_ENG_' + n + '_BLEED_PB_IS_AUTO');
  const pressure = useAir(eng + 'OUTLET_PSI');
  const temp = useAir(eng + 'BLEED_TEMPERATURE_SENSOR_TEMPERATURE');
  const overheat = !!useAir(eng + 'OVERHEAT');
  const low = !!useAir(eng + 'LOW_TEMPERATURE');
  const overpressure = !!useAir(eng + 'OVERPRESSURE');
  const [rpm] = useSimVar('TURB ENG N2:' + n, 'percent', 250);
  const stopped = rpm < 55;
  const selected = !!useAir('PNEU_WING_ANTI_ICE_SYSTEM_SELECTED');
  const commanded = !!useAir('PNEU_WING_ANTI_ICE_SYSTEM_ON');
  const valves = [useWingValve(n, selected, ground), useWingValve(n + 2, selected, ground)];
  const showWing = commanded || valves.some((v) => v.open);
  const wingAmber = valves.some((v) => v.open !== commanded || v.amber);
  const invalid = temp <= -100 || !Number.isFinite(temp);
  return (
    <g transform={'translate(' + (300 + side * 166) + ' 0)'}>
      <rect x={-66} y={61} width={132} height={147} rx={8} style={line(white, 1.5)} />
      <path d="M0 43 V61 M0 208 V277 M0 346 V430" style={line()} />
      <text x={-12} y={85} style={ink(status(outletHot), 22)}>{Math.round(outlet)}</text>
      <text x={32} y={85} style={ink(cyan, 16)}>°C</text>
      <Gauge x={0} y={126} value={tcv} />
      <text x={-12} y={150} style={ink(status(compHot), 22)}>{Math.round(compressor)}</text>
      <text x={32} y={150} style={ink(cyan, 16)}>°C</text>
      <Gauge x={0} y={198} value={flow} flow />
      <Valve x={0} y={226} open={open} fault={!open} />
      <rect x={-58} y={277} width={116} height={69} style={line(white, 1.5)} />
      <text x={-18} y={305} style={ink(status(pressure < 4 || pressure > 60 || overpressure), 24)}>
        {Math.max(0, Math.round(pressure))}
      </text>
      <text x={29} y={305} style={ink(cyan, 17)}>PSI</text>
      <text x={-18} y={335} style={ink(status(invalid || low || overheat), 24)}>{invalid ? 'XX' : Math.round(temp)}</text>
      <text x={29} y={335} style={ink(cyan, 17)}>°C</text>
      <Valve x={0} y={374} open={pr} fault={prDisagree || (stopped && !pr)} />
      <path d={'M0 407 h' + 86 * side + ' v23'} style={line()} />
      <Valve x={side * 48} y={407} open={hp} horizontal fault={hpDisagree || stopped || !enabled} />
      <text x={0} y={451} style={ink()}>IP</text>
      <text x={86 * side} y={451} style={ink()}>HP</text>
      <text x={43 * side} y={487} style={ink(stopped ? amber : white, 28)}>{n}</text>
      {showWing && (
        <text x={side * 79} y={247} style={ink(wingAmber ? amber : white, 16)}>ANTI ICE</text>
      )}
      <g transform={'scale(' + side + ' 1)'}>
        {valves.map((v, index) => v.open && (
          <path key={index} d={index === 0 ? 'M0 261 H72 L62 255 M72 261 L62 267' : 'M79 261 H110 L100 255 M110 261 L100 267'}
            style={line(status(v.amber))} />
        ))}
      </g>
    </g>
  );
}

export const BleedPage = () => {
  const open = !!useAir('PNEU_XBLEED_VALVE_FULLY_OPEN');
  const closed = !!useAir('PNEU_XBLEED_VALVE_FULLY_CLOSED');
  const command = !!useAir('PNEU_XBLEED_COMMAND');
  const apu = !!useAir('APU_BLEED_AIR_VALVE_OPEN');
  const master = !!useAir('OVHD_APU_MASTER_SW_PB_IS_ON');
  const bleed = !!useAir('OVHD_PNEU_APU_BLEED_PB_IS_ON');
  const pack1 = !!useAir('COND_PACK_FLOW_VALVE_1_IS_OPEN');
  const pack2 = !!useAir('COND_PACK_FLOW_VALVE_2_IS_OPEN');
  const ram = useAir('COND_RAM_POSITION');
  const selected = !!useAir('AIRCOND_RAMAIR_TOGGLE');
  const [ground] = useSimVar('SIM ON GROUND', 'bool', 250);
  const users = status(!pack1 && !pack2 && ram <= 0);
  return (
    <EcamPage name="main-bleed">
      <PageTitle x={6} y={18} text="BLEED" />
      <path d="M134 43 H466" style={line(users)} />
      {[186, 262, 338, 414].map(x => (
        <path key={x} transform={'translate(' + x + ' 43)'} d="M0 0 V-9 H-9 L0 -24 L9 -9 H0" style={line(users)} />
      ))}
      {ram > 0 && <path d="M300 43 V92" style={line()} />}
      <Valve x={300} y={92} open={ram >= 1} transit={ram > 0 && ram < 1} fault={selected !== (ram >= 1) || (!!ground && ram >= 1)} />
      <text x={300} y={135} style={ink()}>RAM AIR</text>
      <Side n={1} ground={!!ground} />
      <Side n={2} ground={!!ground} />
      {!closed && <path d="M134 261 H466" style={line()} />}
      {closed && apu && <path d="M134 261 H231" style={line()} />}
      <Valve x={300} y={261} horizontal open={open} transit={!closed && !open} fault={open === closed || open !== command} />
      {!!ground && (
        <g>
          <path d="M260 288 L251 303 H269 Z" style={line(white, 2)} />
          <text x={260} y={326} style={ink()}>GND</text>
        </g>
      )}
      {master && (
        <g>
          {apu && <path d="M231 261 V370" style={line()} />}
          <Valve x={231} y={370} open={apu} fault={!apu && bleed} />
          <text x={231} y={410} style={ink()}>APU</text>
        </g>
      )}
    </EcamPage>
  );
};
