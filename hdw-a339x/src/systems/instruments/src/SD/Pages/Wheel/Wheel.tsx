// Copyright (c) 2021-2023 FlyByWire Simulations
//
// SPDX-License-Identifier: GPL-3.0

import React, { useState } from 'react';
import { useSimVar, useArinc429Var, Arinc429Word } from '@flybywiresim/fbw-sdk-react';
import { HydraulicsProvider, useHydraulics } from '../../Common/HydraulicsProvider';
import { HydraulicIndicator } from '../../Common/HydraulicIndicator';
import { ComponentPositionProps } from '../../Common/ComponentPositionProps';
import { SvgGroup } from '../../Common/SvgGroup';
import { Spoilers } from '../../Common/Spoilers';

import { brakeReleased, hottestBrake } from './BrakeIndications';
import '../../Common/CommonStyles.scss';
import '../../Common/animations.scss';

const roundTemperature = (rawTemp: number): number => Math.min(995, Math.max(0, Math.round(rawTemp / 5) * 5));

const maxStaleness = 300;

export const WheelPage = () => {
  const tempBrake1 = useArinc429Var('L:A32NX_REPORTED_BRAKE_TEMPERATURE_1', maxStaleness);
  const tempBrake2 = useArinc429Var('L:A32NX_REPORTED_BRAKE_TEMPERATURE_2', maxStaleness);
  const tempBrake3 = useArinc429Var('L:A32NX_REPORTED_BRAKE_TEMPERATURE_3', maxStaleness);
  const tempBrake4 = useArinc429Var('L:A32NX_REPORTED_BRAKE_TEMPERATURE_4', maxStaleness);
  const tempBrake5 = useArinc429Var('L:A32NX_REPORTED_BRAKE_TEMPERATURE_5', maxStaleness);
  const tempBrake6 = useArinc429Var('L:A32NX_REPORTED_BRAKE_TEMPERATURE_6', maxStaleness);
  const tempBrake7 = useArinc429Var('L:A32NX_REPORTED_BRAKE_TEMPERATURE_7', maxStaleness);
  const tempBrake8 = useArinc429Var('L:A32NX_REPORTED_BRAKE_TEMPERATURE_8', maxStaleness);

  // Compare before rounding for display. Two different sensors can show the same 5 °C increment.
  const hottest = hottestBrake([
    tempBrake1, tempBrake2, tempBrake3, tempBrake4, tempBrake5, tempBrake6, tempBrake7, tempBrake8,
  ].map((temp) => temp.isNormalOperation() ? temp.value : null));
  const { active } = useBrakeControl();
  const [ground] = useSimVar('SIM ON GROUND', 'bool', maxStaleness);
  const [leftGear] = useSimVar('GEAR LEFT POSITION', 'percent over 100', maxStaleness);
  const [rightGear] = useSimVar('GEAR RIGHT POSITION', 'percent over 100', maxStaleness);
  const [normalLeft] = useSimVar('L:A32NX_HYD_BRAKE_NORM_LEFT_PRESS', 'number', maxStaleness);
  const [normalRight] = useSimVar('L:A32NX_HYD_BRAKE_NORM_RIGHT_PRESS', 'number', maxStaleness);
  const [alternateLeft] = useSimVar('L:A32NX_HYD_BRAKE_ALTN_LEFT_PRESS', 'number', maxStaleness);
  const [alternateRight] = useSimVar('L:A32NX_HYD_BRAKE_ALTN_RIGHT_PRESS', 'number', maxStaleness);
  const releasedLeft = brakeReleased(active, ground, leftGear, normalLeft, alternateLeft);
  const releasedRight = brakeReleased(active, ground, rightGear, normalRight, alternateRight);

  const lgciu1DiscreteWord1 = useArinc429Var('L:A32NX_LGCIU_1_DISCRETE_WORD_1');
  const lgciu2DiscreteWord1 = useArinc429Var('L:A32NX_LGCIU_2_DISCRETE_WORD_1');
  const lgciu1DiscreteWord3 = useArinc429Var('L:A32NX_LGCIU_1_DISCRETE_WORD_3');
  const lgciu2DiscreteWord3 = useArinc429Var('L:A32NX_LGCIU_2_DISCRETE_WORD_3');

  return (
    <svg
      id="main-wheel"
      className="ecam-common-styles"
      viewBox="0 0 768 768"
      style={{ marginTop: '-60px' }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <text className="Title UnderlineWhite" x={15} y={149}>
        WHEEL
      </text>

      <HydraulicsProvider>
        <Spoilers x={110} y={64} />

        <NoseWheelSteering x={271} y={235} />
        <LandingGearCtl
          x={326}
          y={320}
          lgciu1DiscreteWord1={lgciu1DiscreteWord1}
          lgciu2DiscreteWord1={lgciu2DiscreteWord1}
        />
        <AntiSkid x={302} y={380} />

        <NormalBraking x={276} y={393} />
        <AlternateBraking x={276} y={433} />
      </HydraulicsProvider>

      <AutoBrake x={318} y={545} />

      <Gear
        x={40}
        y={272}
        location="left"
        lgciu1DiscreteWord1={lgciu1DiscreteWord1}
        lgciu2DiscreteWord1={lgciu2DiscreteWord1}
        lgciu1DiscreteWord3={lgciu1DiscreteWord3}
        lgciu2DiscreteWord3={lgciu2DiscreteWord3}
      />
      <Wheels
        x={36}
        released={releasedLeft}
        y={350}
        left={{ number: 1, temperature: tempBrake1, hottest: hottest === 0 }}
        right={{ number: 2, temperature: tempBrake2, hottest: hottest === 1 }}
      />

      <Wheels
        x={36}
        released={releasedLeft}
        y={500}
        left={{ number: 5, temperature: tempBrake5, hottest: hottest === 4 }}
        right={{ number: 6, temperature: tempBrake6, hottest: hottest === 5 }}
      />

      <Gear
        x={294}
        y={137}
        location="center"
        lgciu1DiscreteWord1={lgciu1DiscreteWord1}
        lgciu2DiscreteWord1={lgciu2DiscreteWord1}
        lgciu1DiscreteWord3={lgciu1DiscreteWord3}
        lgciu2DiscreteWord3={lgciu2DiscreteWord3}
      />
      <WheelArch x={294} y={218} type="bottom" />
      <WheelArch x={416} y={218} type="bottom" />

      <Gear
        x={550}
        y={272}
        location="right"
        lgciu1DiscreteWord1={lgciu1DiscreteWord1}
        lgciu2DiscreteWord1={lgciu2DiscreteWord1}
        lgciu1DiscreteWord3={lgciu1DiscreteWord3}
        lgciu2DiscreteWord3={lgciu2DiscreteWord3}
      />
      <Wheels
        x={551}
        released={releasedRight}
        y={350}
        left={{ number: 3, temperature: tempBrake3, hottest: hottest === 2 }}
        right={{ number: 4, temperature: tempBrake4, hottest: hottest === 3 }}
      />

      <Wheels
        x={551}
        released={releasedRight}
        y={500}
        left={{ number: 7, temperature: tempBrake7, hottest: hottest === 6 }}
        right={{ number: 8, temperature: tempBrake8, hottest: hottest === 7 }}
      />
    </svg>
  );
};

// The switch can remain ON after loss of both BSCU supplies.
function useBrakeControl() {
  const [ch1] = useSimVar('L:A32NX_A339_BSCU_1_POWERED', 'bool', maxStaleness);
  const [ch2] = useSimVar('L:A32NX_A339_BSCU_2_POWERED', 'bool', maxStaleness);
  const [selected] = useSimVar('ANTISKID BRAKES ACTIVE', 'bool', maxStaleness);
  const [active] = useSimVar('L:A32NX_A339_ANTISKID_AVAILABLE', 'bool', maxStaleness);
  return { ch1, ch2, selected, active, powered: ch1 || ch2 };
}

const NoseWheelSteering = ({ x, y }: ComponentPositionProps) => {
  const { selected, powered } = useBrakeControl();
  return !selected || !powered ? (
    <SvgGroup x={x} y={y}>
      <HydraulicIndicator x={0} y={0} type="G" />
      <text x={38} y={21} className="Large Amber">N/W STRG</text>
    </SvgGroup>
  ) : null;
};

const AntiSkid = ({ x, y }: ComponentPositionProps) => {
  const { ch1, ch2, selected, active, powered } = useBrakeControl();
  const [onGround] = useSimVar('SIM ON GROUND', 'bool', maxStaleness);
  const [eng1] = useSimVar('ENG COMBUSTION:1', 'bool', maxStaleness);
  const [eng2] = useSimVar('ENG COMBUSTION:2', 'bool', maxStaleness);
  return !selected || !powered || (!onGround && (eng1 || eng2) && !active) ? (
    <SvgGroup x={x} y={y}>
      <text x={0} y={0} className="Large Amber">ANTISKID</text>
      <path className="LightGreyLine" d="m 166 5 h 22 v -27" />
      <text className={ch1 ? 'Large Green' : 'Large Amber'} x={171} y={0}>1</text>
      <path className="LightGreyLine" d="m 196 5 h 22 v -27" />
      <text className={ch2 ? 'Large Green' : 'Large Amber'} x={200} y={0}>2</text>
    </SvgGroup>
  ) : null;
};

interface LandingGearCtlProps extends ComponentPositionProps {
  lgciu1DiscreteWord1: Arinc429Word;
  lgciu2DiscreteWord1: Arinc429Word;
}

const LandingGearCtl = ({ x, y, lgciu1DiscreteWord1, lgciu2DiscreteWord1 }: LandingGearCtlProps) => {
  const anyLgciuValid = lgciu1DiscreteWord1.isNormalOperation() || lgciu2DiscreteWord1.isNormalOperation();

  const leftMainGearNotDownlockedAndSelectedDown = lgciu1DiscreteWord1.bitValue(14) || lgciu2DiscreteWord1.bitValue(14);
  const rightMainGearNotDownlockedAndSelectedDown =
    lgciu1DiscreteWord1.bitValue(15) || lgciu2DiscreteWord1.bitValue(15);
  const noseGearNotDownlockedAndSelectedDown = lgciu1DiscreteWord1.bitValue(16) || lgciu2DiscreteWord1.bitValue(16);

  const leftMainGearNotUplockedAndNotSelectedDown =
    lgciu1DiscreteWord1.bitValue(11) || lgciu2DiscreteWord1.bitValue(11);
  const rightMainGearNotUplockedAndNotSelectedDown =
    lgciu1DiscreteWord1.bitValue(12) || lgciu2DiscreteWord1.bitValue(12);
  const noseGearNotUplockedAndNotSelectedDown = lgciu1DiscreteWord1.bitValue(13) || lgciu2DiscreteWord1.bitValue(13);

  const landingGearInTransit =
    anyLgciuValid &&
    (leftMainGearNotDownlockedAndSelectedDown ||
      rightMainGearNotDownlockedAndSelectedDown ||
      noseGearNotDownlockedAndSelectedDown ||
      leftMainGearNotUplockedAndNotSelectedDown ||
      rightMainGearNotUplockedAndNotSelectedDown ||
      noseGearNotUplockedAndNotSelectedDown);

  return landingGearInTransit ? (
    <text id="center-lg-ctl" x={x} y={y} className="Large Amber">
      L/G CTL
    </text>
  ) : null;
};

const NormalBraking = ({ x, y }: ComponentPositionProps) => {
  const hydraulics = useHydraulics();
  const { powered, selected } = useBrakeControl();

  return !hydraulics.G.available || !powered || !selected ? (
    <SvgGroup x={x} y={y}>
      <HydraulicIndicator x={0} y={0} type="G" />

      <text x={42} y={27} className="Large Amber">
        NORM BRK
      </text>
    </SvgGroup>
  ) : null;
};

const AlternateBraking = ({ x, y }: ComponentPositionProps) => {
  const hydraulics = useHydraulics();
  const { powered, selected } = useBrakeControl();
  const [accumulatorPsi] = useSimVar('L:A32NX_HYD_BRAKE_ALTN_ACC_PRESS', 'number', maxStaleness);
  // Match ALTERNATE_BRAKE_ACCUMULATOR_GAS_PRE_CHARGE. An empty circuit still reports ambient pressure.
  const prechargePsi = 1000;
  const accumulatorOnly = !hydraulics.B.available && accumulatorPsi > prechargePsi;
  const alternate = hydraulics.B.available || accumulatorOnly;

  return !hydraulics.G.available || !powered || !selected ? (
    <SvgGroup x={x} y={y}>
      <HydraulicIndicator x={0} y={0} type="B" />

      <text x={42} y={28} className={alternate ? 'Large Green' : 'Large Amber'}>
        ALTN BRK
      </text>
      {accumulatorOnly && <AccumulatorOnly x={53} y={45} />}
    </SvgGroup>
  ) : null;
};

const AccumulatorOnly = ({ x, y }: ComponentPositionProps) => (
  <SvgGroup x={x} y={y}>
    {/* <!-- Arrow --> */}
    <polygon className="GreenLine" points="0,0 14,0 7,-10" />
    <path className="GreenLine" d="m 7 0 v 14 h 15" />

    <text x={38} y={24} className="Large Green">
      ACCU ONLY
    </text>
  </SvgGroup>
);

const AutoBrake = ({ x, y }: ComponentPositionProps) => {
  const { powered, active: available } = useBrakeControl();

  const [autoBrakeLevel] = useSimVar('L:A32NX_AUTOBRAKES_ARMED_MODE', 'Number', maxStaleness);
  const [autoBrakeActive] = useSimVar('L:A32NX_AUTOBRAKES_ACTIVE', 'boolean', maxStaleness);

  const [wasAutoBrakeActive, setAutoBrakeWasActive] = useState(!!autoBrakeActive);
  const [isAutoBrakeBlinking, setAutoBrakeIsBlinking] = useState(false);

  const shouldAutoBrakeBlink = !autoBrakeActive && autoBrakeLevel === 0 && (isAutoBrakeBlinking || wasAutoBrakeActive);

  if (shouldAutoBrakeBlink !== isAutoBrakeBlinking) {
    setAutoBrakeIsBlinking(shouldAutoBrakeBlink);
  }

  if (!!autoBrakeActive !== wasAutoBrakeActive) {
    setAutoBrakeWasActive(!!autoBrakeActive);
  }

  if (!powered) {
    return <text x={x} y={y} className="Large Amber">AUTO BRK</text>;
  }
  if (autoBrakeLevel !== 0) {
    return (
      <SvgGroup x={x} y={y}>
        <text className={`Large ${available ? 'Green' : 'Amber'}`}>AUTO BRK</text>

        {available && <SvgGroup x={40} y={32}>
          {autoBrakeLevel === 1 ? <AutoBrakeLevel text="LO" available={available} /> : null}
          {autoBrakeLevel === 2 ? <AutoBrakeLevel text="MED" available={available} /> : null}
          {autoBrakeLevel === 3 ? <AutoBrakeLevel text="MAX" available={available} /> : null}
        </SvgGroup>}
      </SvgGroup>
    );
  }

  if (isAutoBrakeBlinking) {
    return (
      <SvgGroup x={x} y={y}>
        <text className="Large Green Transparent Blink10Seconds">AUTO BRK</text>
      </SvgGroup>
    );
  }

  return null;
};

interface AutoBrakeLevelProps {
  text: string;
  available: boolean;
}

const AutoBrakeLevel = ({ text, available }: AutoBrakeLevelProps) => (
  <text className={`Large ${available ? 'Green' : 'Amber'}`}>{text}</text>
);

const GearDoorJoint = ({ x, y }: ComponentPositionProps) => (
  <ellipse className="WhiteLine" cx={x} cy={y} rx={4.5} ry={4.5} />
);

type GearLocation = 'left' | 'center' | 'right';

interface GearDoorProps extends ComponentPositionProps {
  location: GearLocation;
  lgciu1DiscreteWord1: Arinc429Word;
  lgciu2DiscreteWord1: Arinc429Word;
  lgciu1DiscreteWord3: Arinc429Word;
  lgciu2DiscreteWord3: Arinc429Word;
}

const GearDoor = ({
  x,
  y,
  location,
  lgciu1DiscreteWord1,
  lgciu2DiscreteWord1,
  lgciu1DiscreteWord3,
  lgciu2DiscreteWord3,
}: GearDoorProps) => {
  const anyLgciuValid = lgciu1DiscreteWord1.isNormalOperation() || lgciu2DiscreteWord1.isNormalOperation();

  if (location === 'center') {
    const leftDoorFullyOpen = lgciu1DiscreteWord3.bitValue(27) || lgciu2DiscreteWord3.bitValue(27);
    const rightDoorFullyOpen = lgciu1DiscreteWord3.bitValue(28) || lgciu2DiscreteWord3.bitValue(28);
    const doorNotLockedUp = lgciu1DiscreteWord1.bitValue(19) || lgciu2DiscreteWord1.bitValue(19);

    let leftGearDoorSymbol: JSX.Element | null;
    let rightGearDoorSymbol: JSX.Element | null;
    if (anyLgciuValid && !doorNotLockedUp && !leftDoorFullyOpen) {
      leftGearDoorSymbol = <line className="GreenLine" x1={34} x2={78} y1={0} y2={0} />;
    } else if (anyLgciuValid && doorNotLockedUp && leftDoorFullyOpen) {
      leftGearDoorSymbol = <line className="AmberLine" x1={34} x2={78} y1={0} y2={0} transform="rotate(120, 29, 0)" />;
    } else if (anyLgciuValid && doorNotLockedUp && !leftDoorFullyOpen) {
      leftGearDoorSymbol = <line className="AmberLine" x1={34} x2={78} y1={0} y2={0} transform="rotate(55, 29, 0)" />;
    } else {
      leftGearDoorSymbol = (
        <text x={44} y={6} className="Amber Medium">
          XX
        </text>
      );
    }

    if (anyLgciuValid && !doorNotLockedUp && !rightDoorFullyOpen) {
      rightGearDoorSymbol = <line className="GreenLine" x1={106} x2={150} y1={0} y2={0} />;
    } else if (anyLgciuValid && doorNotLockedUp && rightDoorFullyOpen) {
      rightGearDoorSymbol = (
        <line className="AmberLine" x1={106} x2={150} y1={0} y2={0} transform="rotate(-120, 155, 0)" />
      );
    } else if (anyLgciuValid && doorNotLockedUp && !rightDoorFullyOpen) {
      rightGearDoorSymbol = (
        <line className="AmberLine" x1={106} x2={150} y1={0} y2={0} transform="rotate(-55, 155, 0)" />
      );
    } else {
      rightGearDoorSymbol = (
        <text x={116} y={6} className="Amber Medium">
          XX
        </text>
      );
    }

    return (
      <SvgGroup x={x} y={y}>
        <path className="WhiteLine" d="m 0 0 h 22" />
        <path className="WhiteLine" d="m 161 0 h 22" />

        {leftGearDoorSymbol}
        {rightGearDoorSymbol}

        <GearDoorJoint x={29} y={0} />
        <GearDoorJoint x={155} y={0} />
      </SvgGroup>
    );
  }
  let doorFullyOpen: boolean;
  let doorNotLockedUp: boolean;
  if (location === 'left') {
    doorFullyOpen = lgciu1DiscreteWord3.bitValue(25) || lgciu2DiscreteWord3.bitValue(25);
    doorNotLockedUp = lgciu1DiscreteWord1.bitValue(17) || lgciu2DiscreteWord1.bitValue(17);
  } else {
    doorFullyOpen = lgciu1DiscreteWord3.bitValue(26) || lgciu2DiscreteWord3.bitValue(26);
    doorNotLockedUp = lgciu1DiscreteWord1.bitValue(18) || lgciu2DiscreteWord1.bitValue(18);
  }

  let gearDoorSymbol: JSX.Element | null;
  if (anyLgciuValid && !doorNotLockedUp && !doorFullyOpen) {
    gearDoorSymbol = <line className="GreenLine" x1={33} x2={149} y1={0} y2={0} />;
  } else if (anyLgciuValid && doorNotLockedUp && doorFullyOpen) {
    gearDoorSymbol = (
      <line
        className="AmberLine"
        x1={location === 'left' ? 72 : 33}
        x2={location === 'left' ? 149 : 105}
        y1={0}
        y2={0}
        transform={`rotate(${location === 'left' ? -110 : 110},${location === 'left' ? 154 : 29},0)`}
      />
    );
  } else if (anyLgciuValid && doorNotLockedUp && !doorFullyOpen) {
    gearDoorSymbol = (
      <line
        className="AmberLine"
        x1={location === 'left' ? 72 : 33}
        x2={location === 'left' ? 149 : 105}
        y1={0}
        y2={0}
        transform={`rotate(${location === 'left' ? -55 : 55},${location === 'left' ? 154 : 29},0)`}
      />
    );
  } else {
    gearDoorSymbol = (
      <text x={80} y={6} className="Amber Medium">
        XX
      </text>
    );
  }

  return (
    <SvgGroup x={x} y={y}>
      <path className="WhiteLine" d="m0 0 h24" />
      <path className="WhiteLine" d="m159 0 h24" />

      {gearDoorSymbol}

      <GearDoorJoint x={location === 'left' ? 154 : 29} y={0} />
    </SvgGroup>
  );
};

interface LandingGearPositionIndicatorsProps extends ComponentPositionProps {
  location: GearLocation;
  lgciu1DiscreteWord1: Arinc429Word;
  lgciu2DiscreteWord1: Arinc429Word;
  lgciu1DiscreteWord3: Arinc429Word;
  lgciu2DiscreteWord3: Arinc429Word;
}

const LandingGearPositionIndicators = ({
  x,
  y,
  location,
  lgciu1DiscreteWord1,
  lgciu2DiscreteWord1,
  lgciu1DiscreteWord3,
  lgciu2DiscreteWord3,
}: LandingGearPositionIndicatorsProps) => {
  const lgciu1DataValid = lgciu1DiscreteWord1.isNormalOperation();
  const lgciu2DataValid = lgciu2DiscreteWord1.isNormalOperation();

  let lgciu1GearNotUplocked: boolean;
  let lgciu2GearNotUplocked: boolean;
  let lgciu1GearDownlocked: boolean;
  let lgciu2GearDownlocked: boolean;
  let upLockFlagShown = lgciu1DataValid && lgciu2DataValid;
  if (location === 'left') {
    lgciu1GearNotUplocked = lgciu1DiscreteWord3.bitValue(11);
    lgciu2GearNotUplocked = lgciu2DiscreteWord3.bitValue(11);
    lgciu1GearDownlocked = lgciu1DiscreteWord1.bitValue(23);
    lgciu2GearDownlocked = lgciu2DiscreteWord1.bitValue(23);
    upLockFlagShown = upLockFlagShown && lgciu1DiscreteWord1.bitValue(20) && lgciu2DiscreteWord1.bitValue(20);
  } else if (location === 'right') {
    lgciu1GearNotUplocked = lgciu1DiscreteWord3.bitValue(12);
    lgciu2GearNotUplocked = lgciu2DiscreteWord3.bitValue(12);
    lgciu1GearDownlocked = lgciu1DiscreteWord1.bitValue(24);
    lgciu2GearDownlocked = lgciu2DiscreteWord1.bitValue(24);
    upLockFlagShown = upLockFlagShown && lgciu1DiscreteWord1.bitValue(21) && lgciu2DiscreteWord1.bitValue(21);
  } else {
    lgciu1GearNotUplocked = lgciu1DiscreteWord3.bitValue(13);
    lgciu2GearNotUplocked = lgciu2DiscreteWord3.bitValue(13);
    lgciu1GearDownlocked = lgciu1DiscreteWord1.bitValue(25);
    lgciu2GearDownlocked = lgciu2DiscreteWord1.bitValue(25);
    upLockFlagShown = upLockFlagShown && lgciu1DiscreteWord1.bitValue(22) && lgciu2DiscreteWord1.bitValue(22);
  }

  let lgciu1Color = '';
  let lgciu2Color = '';
  if (lgciu1GearDownlocked && lgciu1GearNotUplocked) {
    lgciu1Color = 'Green';
  } else if (!lgciu1GearDownlocked && lgciu1GearNotUplocked) {
    lgciu1Color = 'Red';
  }
  if (lgciu2GearDownlocked && lgciu2GearNotUplocked) {
    lgciu2Color = 'Green';
  } else if (!lgciu2GearDownlocked && lgciu2GearNotUplocked) {
    lgciu2Color = 'Red';
  }

  return (
    <SvgGroup x={x} y={y}>
      {lgciu1DataValid && lgciu1GearNotUplocked && (
        <g className={`${lgciu1Color}Line`}>
          <path d="m 0 0 h 27 v 37 z" />
          <path d="m 6 0 v 8" />
          <path d="m 13 0 v 17" />
          <path d="m 20 0 v 27" />
        </g>
      )}

      {lgciu2DataValid && lgciu2GearNotUplocked && (
        <g className={`${lgciu2Color}Line`}>
          <path d="m 63 0 h -27 v 37 z" />
          <path d="m 43 0 v 27" />
          <path d="m 50 0 v 17" />
          <path d="m 57 0 v 8" />
        </g>
      )}

      {!lgciu1DataValid && (
        <g>
          <path className="AmberLine" d="m 0 0 h 27" />

          <text className="Amber Standard" x={1} y={22}>
            XX
          </text>
        </g>
      )}

      {!lgciu2DataValid && (
        <g>
          <path className="AmberLine" d="m 63 0 h -27" />

          <text className="Amber Standard" x={36} y={22}>
            XX
          </text>
        </g>
      )}

      {upLockFlagShown && (
        <text className="Amber Standard" x={-16} y={-22}>
          UP LOCK
        </text>
      )}
    </SvgGroup>
  );
};

interface GearProps extends ComponentPositionProps {
  location: GearLocation;
  lgciu1DiscreteWord1: Arinc429Word;
  lgciu2DiscreteWord1: Arinc429Word;
  lgciu1DiscreteWord3: Arinc429Word;
  lgciu2DiscreteWord3: Arinc429Word;
}

const Gear = ({
  x,
  y,
  location,
  lgciu1DiscreteWord1,
  lgciu2DiscreteWord1,
  lgciu1DiscreteWord3,
  lgciu2DiscreteWord3,
}: GearProps) => (
  <SvgGroup x={x} y={y}>
    <GearDoor
      x={0}
      y={0}
      location={location}
      lgciu1DiscreteWord1={lgciu1DiscreteWord1}
      lgciu2DiscreteWord1={lgciu2DiscreteWord1}
      lgciu1DiscreteWord3={lgciu1DiscreteWord3}
      lgciu2DiscreteWord3={lgciu2DiscreteWord3}
    />
    <LandingGearPositionIndicators
      x={60}
      y={9}
      location={location}
      lgciu1DiscreteWord1={lgciu1DiscreteWord1}
      lgciu2DiscreteWord1={lgciu2DiscreteWord1}
      lgciu1DiscreteWord3={lgciu1DiscreteWord3}
      lgciu2DiscreteWord3={lgciu2DiscreteWord3}
    />
  </SvgGroup>
);

interface WheelArchProps extends ComponentPositionProps {
  type: 'top' | 'bottom';
  green?: boolean;
  amber?: boolean;
}

const WheelArch = ({ x, y, type, green, amber }: WheelArchProps) => {
  let classes = 'ThickGreyLine';
  if (green && !amber) {
    classes = 'GreenLine';
  } else if (amber) {
    classes = 'AmberLine';
  }

  return <path className={classes} d={`m${x} ${y} a -62 -62 0 0 ${type === 'bottom' ? 0 : 1} 60 0`} />;
};

interface Brake {
  number: number;
  temperature: Arinc429Word;
  hottest: boolean;
}

interface WheelsProps extends ComponentPositionProps {
  released: boolean;
  left: Brake;
  right: Brake;
}

const Wheels = ({ x, y, left, right, released }: WheelsProps) => {
  const brakeAmberThreshold = 300;
  const leftTemperature = left.temperature.valueOr(NaN);
  const rightTemperature = right.temperature.valueOr(NaN);

  return (
    <SvgGroup x={x} y={y}>
      <WheelArch
        x={0}
        y={0}
        type="top"
        green={left.hottest && leftTemperature > 100}
        amber={left.hottest && leftTemperature > 300}
      />
      <WheelArch
        x={124}
        y={0}
        type="top"
        green={right.hottest && rightTemperature > 100}
        amber={right.hottest && rightTemperature > 300}
      />

      <WheelArch x={0} y={103} type="bottom" />
      <WheelArch x={124} y={103} type="bottom" />

      <text className="Cyan Standard" x={73} y={40}>
        °C
      </text>
      {released && (
        <path className="GreenLine" d="M56 49v17 M63 49v17 M70 49v17 M114 49v17 M121 49v17 M128 49v17" />
      )}
      <text className="Standard" x={87} y={66}>
        R
      </text>

      <text
        className={`${!left.temperature.isNormalOperation() || left.temperature.value > brakeAmberThreshold ? 'Amber' : 'Green'} Large End`}
        x={57}
        y={33}
      >
        {left.temperature.isNormalOperation() ? roundTemperature(left.temperature.value) : 'XX'}
      </text>
      <text
        className={`${!right.temperature.isNormalOperation() || right.temperature.value > brakeAmberThreshold ? 'Amber' : 'Green'} Large End`}
        x={181}
        y={33}
      >
        {right.temperature.isNormalOperation() ? roundTemperature(right.temperature.value) : 'XX'}
      </text>

      <text className="Large" x={22} y={66}>
        {left.number}
      </text>
      <text className="Large" x={146} y={66}>
        {right.number}
      </text>
    </SvgGroup>
  );
};
