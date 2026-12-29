import React from 'react';
import { NXUnits } from '@flybywiresim/fbw-sdk';
import { useSimVar, usePersistentSetting } from '@flybywiresim/fbw-sdk-react';
import { fuelForDisplay, fuelInTanksForDisplay } from '../../Common/FuelFunctions';
import { Triangle } from '../../Common/Shapes';
import { PageTitle } from '../../Common/PageTitle';
import { EcamPage } from '../../Common/EcamPage';

import './Fuel.scss';

export const FuelPage = () => {
  const [crossFeedPosition] = useSimVar('FUELSYSTEM VALVE OPEN:3', 'percent over 100', 500);

  const [tankLeftOuter] = useSimVar('FUEL TANK LEFT AUX QUANTITY', 'gallons', 500);
  const [leftInnerLow] = useSimVar('L:A32NX_A339_L_INNER_LOW', 'number', 250);
  const [tankLeftInner] = useSimVar('FUEL TANK LEFT MAIN QUANTITY', 'gallons', 500);
  const [tankCenter] = useSimVar('FUEL TANK CENTER QUANTITY', 'gallons', 500);
  const [trimFlow] = useSimVar('L:A32NX_A339_TRIM_TO_CENTER_GPS', 'number', 250);
  const [tankTrim] = useSimVar('FUELSYSTEM TANK QUANTITY:6', 'gallons', 500);
  const [rightInnerLow] = useSimVar('L:A32NX_A339_R_INNER_LOW', 'number', 250);
  const [tankRightInner] = useSimVar('FUEL TANK RIGHT MAIN QUANTITY', 'gallons', 500);
  const [tankRightOuter] = useSimVar('FUEL TANK RIGHT AUX QUANTITY', 'gallons', 500);
  const [leftOuterFlow] = useSimVar('L:A32NX_A339_L_OUTR_GPS', 'number', 250);
  const [rightOuterFlow] = useSimVar('L:A32NX_A339_R_OUTR_GPS', 'number', 250);
  const [outerManual] = useSimVar('L:A32NX_A339_OUTR_MAN', 'bool', 250);
  const [outerFault] = useSimVar('L:A32NX_A339_OUTR_FAULT', 'bool', 250);
  const [centerFault] = useSimVar('L:A32NX_A339_CTR_FAULT', 'bool', 250);
  const [modelSelectManual] = useSimVar('L:A32NX_OVHD_FUEL_MODESEL_MANUAL', 'bool', 250);
  const [centerLeft] = useSimVar('L:A32NX_A339_CENTER_TO_LEFT_GPS', 'number', 250);
  const [centerRight] = useSimVar('L:A32NX_A339_CENTER_TO_RIGHT_GPS', 'number', 250);
  const [trimLeft] = useSimVar('L:A32NX_A339_TRIM_TO_LEFT_GPS', 'number', 250);
  const [trimRight] = useSimVar('L:A32NX_A339_TRIM_TO_RIGHT_GPS', 'number', 250);
  const [manual] = useSimVar('L:A32NX_A339_T_TANK_FWD', 'bool', 250);
  const [excess] = useSimVar('L:A32NX_A339_CG_EXCESS_AFT', 'bool', 500);
  const [cg] = useSimVar('CG PERCENT', 'percent', 500);
  // Use the status strip's inputs and quantization in the selected user unit.
  const [emptyWeight] = useSimVar('EMPTY WEIGHT', 'kg', 500);
  const [fuelWeight] = useSimVar('FUEL TOTAL QUANTITY WEIGHT', 'kg', 500);
  const [stations] = useSimVar('PAYLOAD STATION COUNT', 'number', 1000);
  let payloadWeight = 0;
  for (let i = 1; i <= stations; ++i) {
    payloadWeight += SimVar.GetSimVarValue('PAYLOAD STATION WEIGHT:' + i, 'kg');
  }
  const weight = Math.round(NXUnits.kgToUser(emptyWeight + fuelWeight + payloadWeight));
  const [valid] = useSimVar('L:A32NX_A339_ZFW_VALID', 'bool', 500);
  // DSC-28-20. The symbol combines trim inlet and isolation. Ground filling is not a tank transfer.
  const [inlet] = useSimVar('L:A32NX_A339_TRIM_INLET_OPEN', 'bool', 100);
  const [isolation] = useSimVar('L:A32NX_A339_TRIM_ISO_OPEN', 'bool', 100);
  const [inletCommand] = useSimVar('L:A32NX_A339_TRIM_INLET_CMD', 'bool', 100);
  const [isoCommand] = useSimVar('L:A32NX_A339_TRIM_ISO_CMD', 'bool', 100);
  const trimPathOpen = inlet || isolation;
  const abnormal = trimPathOpen ? (inlet && !inletCommand) || (isolation && !isoCommand) : inletCommand || isoCommand;

  const [useMetric] = usePersistentSetting('CONFIG_USING_METRIC_UNIT');

  const [leftConsumption] = useSimVar('L:A32NX_FUEL_USED:1', 'number', 1000); // Note these values are in KG
  const [rightConsumption] = useSimVar('L:A32NX_FUEL_USED:2', 'number', 1000);

  const leftFuelUsed = fuelForDisplay(leftConsumption, useMetric);
  const rightFuelUsed = fuelForDisplay(rightConsumption, useMetric);

  const [fuelWeightPerGallon] = useSimVar('FUEL WEIGHT PER GALLON', 'kilogram', 60_000);

  const [onGround] = useSimVar('SIM ON GROUND', 'bool', 500);
  const computed = valid || !onGround;
  const iso = abnormal ? '#ffb500' : '#00ff00';

  return (
    // This is already in an svg so we should remove the containing one - TODO remove style once we are not in the Asobo ECAM
    <EcamPage name="sd-fuel-page">
      <PageTitle x={14} y={16} text="FUEL" />

      {/* Engines */}
      <>
        <text className="FuelUsed" x={300} y={28}>
          F.USED
        </text>
        <text className="FuelUsed" x={300} y={50}>
          1+2
        </text>
        <text className="UsedQuantity" x={301} y={76}>
          {leftFuelUsed + rightFuelUsed}
        </text>
        <text className="Unit" textAnchor="middle" x={301} y={98}>
          {useMetric ? 'KG' : 'LBS'}
        </text>

        {/* Left engine */}
        <line className="EngineLine" x1="200" y1="31" x2="250" y2="21" />
        <EngineStatus x={160} y={41} engineNumber={1} fuelUsed={leftFuelUsed} />

        {/* Right engine */}
        <line className="EngineLine" x1="400" y1="31" x2="350" y2="21" />
        <EngineStatus x={440} y={41} engineNumber={2} fuelUsed={rightFuelUsed} />
      </>

      {/* Wings */}
      <Wings />

      {/* APU */}
      <Apu />

      {/* Left */}
      <>
        {/* Main ducts */}
        <line className="FlowShape" x1={160} y1={84} x2={160} y2={76} />

        {/* Left engine LP valve */}
        <EngineLpValve x={160} y={100} engineNumber={1} />

        {/* Ducts to left inner pumps */}
        <line className="FlowShape" x1={160} y1={215} x2={160} y2={116} />
        <line className="FlowShape" x1={160} y1={190} x2={196} y2={190} />
        <line className="FlowShape" x1={195} y1={190} x2={195} y2={215} />

        {/* Pumps */}
        <path className="FlowShape" d="M125 215V190H160" />
        <Pump x={110} y={215} pump="L_STBY" />
        <Pump x={145} y={215} pump="L1" />
        <Pump x={180} y={215} pump="L2" />

        {/* Quantities */}
        <text className="TankQuantity" x={50} y={285} style={{ textAnchor: 'middle' }}>
          {fuelInTanksForDisplay(tankLeftOuter, useMetric, fuelWeightPerGallon)}
        </text>
        <text className="TankQuantity" x={153} y={285} style={{ textAnchor: 'middle', fill: leftInnerLow ? '#ffb500' : undefined }}>
          {fuelInTanksForDisplay(tankLeftInner, useMetric, fuelWeightPerGallon)}
        </text>

        <Transfer x={77} y={319} flow={leftOuterFlow} manual={outerManual} fault={outerFault} />


      </>

      {/* Center */}
      <>
        {/* CrossFeed valve */}
        <CrossFeedValve x={300} y={150} />

        {crossFeedPosition >= 0.99 && (
          <>
            {/* Center valve lines */}
            <line className="FlowShape" x1="317" y1="150" x2="440" y2="150" />
            <line className="FlowShape" x1="160" y1="150" x2="283" y2="150" />
          </>
        )}

        <Pump x={267} y={222} pump="CTR_L" />
        <Pump x={303} y={222} pump="CTR_R" />
        <Transfer x={233} y={275} flow={-centerLeft} manual={modelSelectManual || outerManual} fault={centerFault} />
        <Transfer x={367} y={275} flow={centerRight} manual={modelSelectManual || outerManual} fault={centerFault} />
        <text className="TankQuantity" x={300} y={291} style={{ textAnchor: 'middle' }}>
          {fuelInTanksForDisplay(tankCenter, useMetric, fuelWeightPerGallon)}
        </text>
      </>

      {/* Right */}
      <>
        {/* Main duct */}
        <line className="FlowShape" x1={440} y1={84} x2={440} y2={76} />

        {/* Right engine LP valve */}
        <EngineLpValve x={440} y={100} engineNumber={2} />

        {/* Ducts to right inner pumps */}
        <line className="FlowShape" x1={440} y1={215} x2={440} y2={116} />
        <line className="FlowShape" x1={440} y1={190} x2={404} y2={190} />
        <line className="FlowShape" x1={405} y1={190} x2={405} y2={215} />

        {/* Pumps */}
        <Pump x={390} y={215} pump="R1" />
        <path className="FlowShape" d="M475 215V190H440" />
        <Pump x={460} y={215} pump="R_STBY" />
        <Pump x={425} y={215} pump="R2" />

        {/* Quantities */}
        <text className="TankQuantity" x={447} y={285} style={{ textAnchor: 'middle', fill: rightInnerLow ? '#ffb500' : undefined }}>
          {fuelInTanksForDisplay(tankRightInner, useMetric, fuelWeightPerGallon)}
        </text>
        <text className="TankQuantity" x={550} y={285} style={{ textAnchor: 'middle' }}>
          {fuelInTanksForDisplay(tankRightOuter, useMetric, fuelWeightPerGallon)}
        </text>
        <Transfer x={522} y={319} flow={-rightOuterFlow} manual={outerManual} fault={outerFault} />


      </>

      {/* Signed flow is positive out of the stabiliser. Draw only the active branches. */}
      <g>
        <TrimArrow x={180} flow={trimLeft} />
        <TrimArrow x={420} flow={trimRight} />
        <TrimArrow x={300} flow={trimFlow} manual={!!manual} />
        <g transform="translate(300 380)" stroke={iso} strokeWidth={2.5} fill="none">
          <circle r={12} />
          <path d={trimPathOpen ? 'M0 -12V12' : 'M-12 0H12'} />
        </g>
        <path className="ThickShape" d="M240 400 H360 L347 439 H253 Z" />
        <text className="TankQuantity" x={300} y={420} style={{ textAnchor: 'middle' }}>
          {fuelInTanksForDisplay(tankTrim, useMetric, fuelWeightPerGallon)}
        </text>
        <g fontSize={20} fill="white">
          <text x={420} y={453}>GW</text>
          <text x={420} y={482}>CG</text>
          <text x={548} y={453} textAnchor="end" fill={computed ? 'lime' : 'cyan'}>
            {computed ? Math.floor(weight / 100) * 100 : '--'}
          </text>
          <text x={548} y={482} textAnchor="end" fill={!computed ? 'cyan' : excess ? 'red' : 'lime'}>
            {computed ? Number(cg).toFixed(1) : '--'}
          </text>
          <text x={557} y={453} fill="cyan" fontSize={16}>{useMetric ? 'KG' : 'LB'}</text>
          <text x={557} y={482} fill="cyan" fontSize={16}>%</text>
        </g>
      </g>

      {/* F. FLOW */}
      <FuelFlow useMetric={useMetric} />

      {/* FOB */}
      <FOB useMetric={useMetric} />
    </EcamPage>
  );
};

const Apu = () => {
  const [valve] = useSimVar('FUELSYSTEM VALVE OPEN:8', 'percent over 100', 200);
  const [command] = useSimVar('L:A32NX_A339_APU_LP_CMD', 'bool', 200);
  const [asu] = useSimVar('L:A32NX_ASU_TURNED_ON', 'bool', 200);
  const [supply] = useSimVar('L:A32NX_A339_APU_SUPPLY', 'number', 200);
  const [settled, setSettled] = React.useState(false);
  React.useEffect(() => {
    setSettled(false);
    // Native valve 8 has a three second stroke. Allow one readback interval.
    const timer = setTimeout(() => setSettled(true), 3250);
    return () => clearTimeout(timer);
  }, [command, asu]);
  const failedOpen = settled && !command && !asu && valve > 0.01;
  const failedClosed = settled && command && valve < 0.99;
  const color = failedOpen ? 'Amber' : command && supply > 0 && valve >= 0.99 ? 'Green' : 'White';
  return (
    <g id="APU">
      <text className={failedClosed || failedOpen ? 'Amber' : 'White'} x="122" y="150" textAnchor="end" alignmentBaseline="central">APU</text>
      {!failedClosed && <Triangle x={129} y={150} colour={color} fill={failedOpen ? 1 : 0} orientation={-90} />}
      {color !== 'White' && <path id="apuFuelLine" className={color + 'Line'} d="M147,150 l13,0" />}
    </g>
  );
};

type FuelFlowProps = {
  useMetric: boolean;
};

const FuelFlow = ({ useMetric }: FuelFlowProps) => {
  const [leftFuelFlow] = useSimVar('L:A32NX_ENGINE_FF:1', 'number', 1000); // KG/HR
  const [rightFuelFlow] = useSimVar('L:A32NX_ENGINE_FF:2', 'number', 1000);

  return (
    <>
      <text className="FuelFlowLabel" x={46} y={443}>
        F.FLOW
      </text>
      <text className="FuelFlowLabel" x={46} y={461}>
        1+2
      </text>

      <text id="FuelFlowColon" x={83} y={461}>
        :
      </text>

      <text id="FuelFlowValue" x={160} y={455}>
        {fuelForDisplay(leftFuelFlow + rightFuelFlow, useMetric, 60)}
      </text>

      <text id="FuelFlowUnit" x={172} y={455}>
        {useMetric ? 'KG' : 'LBS'}
        /MIN
      </text>
    </>
  );
};

type FOBProps = {
  useMetric: boolean;
};

const FOB = ({ useMetric }: FOBProps) => {
  const [fob] = useSimVar('L:A32NX_TOTAL_FUEL_QUANTITY', 'number', 1000);

  return (
    <>
      <text id="FobLabel" x={18} y={491}>
        FOB
      </text>
      <text id="FobColon" x={83} y={490}>
        :
      </text>

      <text id="FobValue" x={204} y={485}>
        {fuelForDisplay(fob, useMetric, 1, 2)}
      </text>

      <text id="FobUnit" x={215} y={487}>
        {useMetric ? 'KG' : 'LBS'}
      </text>
    </>
  );
};

const Wings = () => (
  <>
    {/* Bottom line */}
    <path className="ThickShape" d="M 15, 255 l 0, 75 l 570, 0 l 0,-75" strokeLinecap="round" />

    {/* Top line */}
    <path className="ThickShape" d="M 585, 255 l -94, -16.3" />
    <path className="ThickShape" d="M 15,  255 l 94, -16.3" />
    <path className="ThickShape" d="M 245, 215 l 110, 0" />
    <path className="ThickShape" d="M 245, 215 l -29.9, 5.2" />
    <path className="ThickShape" d="M 355, 215 l 29.9, 5.2" />

    {/* Tank lines */}
    <path className="ThickShape" d="M 85,  243 L 85,  330" />
    <path className="ThickShape" d="M 245, 215 L 230, 330" />
    <path className="ThickShape" d="M 355, 215 L 370, 330" />
    <path className="ThickShape" d="M 515, 243 L 515, 330" />
  </>
);

type EngineStatusProps = {
  x: number;
  y: number;
  engineNumber: number;
  fuelUsed: number;
};

const EngineStatus = ({ x, y, engineNumber, fuelUsed }: EngineStatusProps) => {
  const [EngN2] = useSimVar(`TURB ENG N2:${engineNumber}`, 'Percent', 1000);

  return (
    <>
      <text className={EngN2 > 15 ? 'EngineNumber EngineNumberOn' : 'EngineNumber EngineNumberOff'} x={x} y={y}>
        {engineNumber}
      </text>
      <text className="UsedQuantity" x={x} y={y + 27}>
        {fuelUsed}
      </text>
    </>
  );
};

type EngineValveProps = {
  x: number;
  y: number;
  position: number;
};

const EngineLpValveLine = ({ x, y, position = 0 }: EngineValveProps) => {
  if (position === 0) {
    return <line x1={x - 15} y1={y} x2={x + 15} y2={y} />;
  }

  if (position > 0 && position < 100) {
    return <line x1={x - 11} y1={y - 11} x2={x + 11} y2={y + 11} />;
  }

  return <line x1={x} y1={y - 15} x2={x} y2={y + 15} />;
};

type EngineLpValveProps = {
  x: number;
  y: number;
  engineNumber?: number;
};

const EngineLpValve = ({ x, y, engineNumber }: EngineLpValveProps) => {
  const [position] = useSimVar(`FUELSYSTEM VALVE OPEN:${engineNumber}`, 'percent', 500);

  return (
    <g className={`ThickShape ${position < 100 ? 'ValveAmber' : 'ValveGreen'}`}>
      <circle cx={x} cy={y} r={15} />

      <EngineLpValveLine x={x} y={y} position={position} />
    </g>
  );
};

const CrossFeedValveLine = ({ x, y, position }: EngineValveProps) => {
  if (position === 0) {
    return <line x1={x} y1={y - 15} x2={x} y2={y + 15} />;
  }

  if (position > 0 && position < 100) {
    return <line x1={x - 11} y1={y - 11} x2={x + 11} y2={y + 11} />;
  }

  return <line x1={x - 15} y1={y} x2={x + 15} y2={y} />;
};

const CrossFeedValve = ({ x, y }: EngineLpValveProps) => {
  const [position] = useSimVar('FUELSYSTEM VALVE OPEN:3', 'percent', 500);
  const [command] = useSimVar('FUELSYSTEM VALVE SWITCH:3', 'bool', 500);
  const disagree = command ? position < 100 : position > 0;

  return (
    <g className={`ThickShape ${disagree ? 'ValveAmber' : 'ValveGreen'}`}>
      <circle cx={x} cy={y} r={15} />

      <CrossFeedValveLine x={x} y={y} position={position} />
    </g>
  );
};

type PumpProps = { x: number; y: number; pump: string };

const Pump = ({ x, y, pump }: PumpProps) => {
  const [state] = useSimVar('L:A32NX_A339_' + pump + '_STATE', 'number', 250);
  const colour = state === 1 || state === 2 ? 'lime' : '#ffb500';
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} stroke={colour} fill="black" strokeWidth={2.4}>
      <rect width="30" height="30" />
      {state === 3 ? <text x={15} y={21} textAnchor="middle" stroke="none" fill={colour} fontSize={17}>LO</text>
        : <path d={state === 0 || state === 1 ? 'M0 15H30' : 'M15 0V30'} />}
    </g>
  );
};

type TransferProps = { x: number; y: number; flow: number; manual: boolean; fault: boolean };
const Transfer = ({ x, y, flow, manual, fault }: TransferProps) => {
  if (!flow) return null;
  const colour = fault ? '#ffb500' : 'lime';
  return (
    <path transform={'translate(' + x + ' ' + y + ')'} stroke={colour} strokeWidth={2.4}
      fill={manual || fault ? colour : 'none'} d={flow > 0 ? 'M12 0L-8 10V-10Z' : 'M-12 0L8 10V-10Z'} />
  );
};

const TrimArrow = ({ x, flow, manual }: { x: number; flow: number; manual?: boolean }) => {
  if (!flow) return null;
  // Point towards the receiving tank. A 60Â° roll reverses the apparent tip of a near-equilateral symbol.
  const arrow = flow > 0 ? 'M0 -12 L10 8 H-10 Z' : 'M0 12 L10 -8 H-10 Z';
  return (
    <g transform={`translate(${x} 351)`}>
      <path d={arrow} stroke="lime" strokeWidth={2.4} fill={manual ? 'lime' : 'none'} />
    </g>
  );
};
