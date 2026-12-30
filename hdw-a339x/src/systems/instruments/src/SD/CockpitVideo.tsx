// CEB DSC-52-30-30. These are schematic views of the simulated entry area.
// There is no live camera source. Do not represent a generated occupant.
import React from 'react';
import { useSimVar } from '@flybywiresim/fbw-sdk-react';

const Caption = ({ x, y, label }: { x: number; y: number; label: string }) => (
  <text x={x} y={y} fill="white" textAnchor="middle" fontFamily="monospace" fontSize={17}>{label}</text>
);

const Passage = ({ reverse }: { reverse: boolean }) => (
  <g transform={reverse ? 'translate(300 0) scale(-1 1)' : ''}>
    <rect width="300" height="505" fill="#666" />
    <path d="M0 0 H300 L198 120 H95Z" fill="#bbb" />
    <path d="M0 505 L95 288 H198 L300 505Z" fill="#3c3c3c" />
    <path d="M0 0 L95 120 V288 L0 505Z" fill="#969696" />
    <path d="M300 0 L198 120 V288 L300 505Z" fill="#aaa" />
    <path d="M22 51 L81 119 V290 L22 419Z" fill="#484848" stroke="#ddd" strokeWidth="3" />
    <path d="M215 121 L287 41 V422 L215 290Z" fill="#bbb" stroke="#777" strokeWidth="3" />
    <path d="M223 166 L279 132 V224 L223 222Z" fill="#555" />
    <path d="M243 265 L263 272 M34 234 L57 229" stroke="#ddd" strokeWidth="6" />
    <path d="M95 120 H198 V288 H95Z" fill="#282828" />
    {[0, 1, 2, 3].map((i) => (
      <g key={i} transform={'translate(146 182) scale(' + (1 - 0.21 * i) + ')'}>
        <path d="M-50 72 V-39 Q0 -62 50 -39 V72" fill="none" stroke="#888" strokeWidth="4" />
        <path d="M-10 -38 H10" stroke="white" strokeWidth="4" />
      </g>
    ))}
    <path d="M80 26 H230 L220 42 H92Z" fill="#eee" />
  </g>
);

export const CockpitVideo = ({ view }: { view: number }) => {
  const [leftLost] = useSimVar('L:A32NX_A339_CAM2_FAIL', 'bool', 150);
  const [rightLost] = useSimVar('L:A32NX_A339_CAM3_FAIL', 'bool', 150);
  const [entry] = useSimVar('L:A32NX_A339_ENTRY_REQUEST', 'bool', 150);
  return (
    <g>
      <rect width="600" height="600" fill="black" />
      {view === 1 && (
        <g>
          <rect y="38" width="600" height="470" fill="#444" />
          <path d="M0 38 H600 L397 128 H203Z" fill="#ddd" />
          <path d="M0 38 L203 128 V323 L0 508Z" fill="#8d8d8d" />
          <path d="M600 38 L397 128 V323 L600 508Z" fill="#bcbcbc" />
          <path d="M0 508 L203 323 H397 L600 508Z" fill="#303030" />
          <path d="M19 58 L149 125 V343 L19 459Z" fill="#555" stroke="#ccc" strokeWidth="4" />
          <path d="M460 127 L575 70 V446 L460 349Z" fill="#666" stroke="#ccc" strokeWidth="4" />
          <path d="M219 319 V137 H381 V319Z" fill="#888" stroke="#eee" strokeWidth="2" />
          {[0, 1, 2].map((i) => <rect key={i} x={231 + i * 49} y={147} width={40} height={94} fill="#555" />)}
          <path d="M236 266 H364 M236 291 H364 M46 252 L89 246 M490 238 L539 242" stroke="#bbb" strokeWidth="7" />
          <path d="M169 73 H431 L409 87 H191Z" fill="white" />
          <rect x="161" y="214" width="31" height="48" rx="4" fill="#333" />
          <circle cx="176" cy="228" r="5" fill={entry ? 'white' : '#777'} />
          <Caption x={300} y={26} label="CAM 1" />
        </g>
      )}
      {view === 2 && [leftLost, rightLost].map((failed, i) => (
        <g key={i} transform={'translate(' + 300 * i + ' 0)'}>
          {failed ? <Caption x={150} y={267} label="VIDEO NOT AVAIL" /> :
            <g transform="translate(0 38) scale(1 0.93)"><Passage reverse={i === 1} /></g>}
          <Caption x={150} y={26} label={'CAM ' + (2 + i)} />
          <path d="M0 38 V508" stroke="black" strokeWidth="4" />
        </g>
      ))}
      {view < 3 && <Caption x={300} y={542} label="SIMULATED VIEW" />}
      {view >= 3 && <Caption x={300} y={290} label={view === 3 ? 'PLEASE WAIT' : 'VIDEO NOT AVAIL'} />}
    </g>
  );
};
