// Copyright (c) 2023-2024 FlyByWire Simulations
// SPDX-License-Identifier: GPL-3.0

/* eslint-disable max-len */
import React, { useCallback, useEffect } from 'react';
import { round } from 'lodash';
import { CloudArrowDown, PlayFill, StopCircleFill } from 'react-bootstrap-icons';
import {
  useSimVar,
  Units,
  usePersistentNumberProperty,
  usePersistentProperty,
  GsxServiceStates,
} from '@flybywiresim/fbw-sdk-react';
import Slider from 'rc-slider';
import {
  useAppDispatch,
  useAppSelector,
  t,
  TooltipWrapper,
  SelectGroup,
  SelectItem,
  ProgressBar,
  SimpleInput,
  setFuelImported,
} from '@flybywiresim/flypad';

interface TankReadoutProps {
  title: string;
  current: number;
  target: number;
  capacity: number;
  currentUnit: string;
  tankValue: number;
  convertedFuelValue: number;
  className?: string;
  inlinedTitle?: boolean;
  width?: number;
}

const TankReadoutWidget = ({
  title,
  current,
  target,
  capacity,
  currentUnit,
  tankValue,
  convertedFuelValue,
  className,
  inlinedTitle,
  width = 366,
}: TankReadoutProps) => {
  const getFuelBarPercent = (curr: number, max: number) => (Math.max(curr, 0) / max) * 100;

  return (
    <div className={`w-min space-y-3 overflow-hidden bg-theme-body p-4 ${className}`} style={{ width: `${width}px` }}>
      <div className={inlinedTitle ? 'flex flex-row items-center justify-between' : undefined}>
        <h2>{title}</h2>
        <p>{`${convertedFuelValue}/${round(tankValue)} ${currentUnit}`}</p>
      </div>
      <ProgressBar
        height="20px"
        width={`${width - 40}px`}
        displayBar={false}
        completedBarBegin={getFuelBarPercent(target, capacity)}
        isLabelVisible={false}
        bgcolor="var(--color-highlight)"
        completed={(Math.max(current, 0) / capacity) * 100}
      />
    </div>
  );
};

// The airframe is schematic. Each polygon has the same area per US gallon.
// Linear interpolation along both vertical edges scales a trapezoid's area
// exactly, including where the wing narrows. The two tail halves share one tank.
const AREA_PER_GALLON = (108 * 210) / 10979;

function tankShape(x: number, y: number, span: number, sweep: number, rootDepth: number,
  gallons: number, fraction: number) {
  const tipDepth = (2 * gallons * AREA_PER_GALLON) / span - rootDepth;
  const empty = 1 - Math.min(1, Math.max(0, fraction));
  return 'M' + x + ' ' + (y + rootDepth * empty) +
    ' L' + (x + span) + ' ' + (y + sweep + tipDepth * empty) +
    ' L' + (x + span) + ' ' + (y + sweep + tipDepth) + ' L' + x + ' ' + (y + rootDepth) + ' Z';
}

function FuelPlanform({ left, right, center, trim }: {
  left: number[]; right: number[]; center: number; trim: number;
}) {
  const tank = (x: number, y: number, span: number, sweep: number, depth: number, capacity: number, quantity: number) => (
    <g>
      <path d={tankShape(x, y, span, sweep, depth, capacity, 1)} fill="currentColor" fillOpacity="0.15" />
      {quantity > 0 && (
        <path d={tankShape(x, y, span, sweep, depth, capacity, quantity / capacity)} fill="var(--color-highlight)" />
      )}
    </g>
  );
  return (
    <svg viewBox="0 0 1280 460" width="100%" role="img" aria-label="Fuel on board by volume, including the tail trim tank">
      <g transform="translate(640 0)">
        {[left, right].map(([inner, outer], i) => (
          <g key={i} transform={i === 0 ? 'scale(-1 1)' : undefined}>
            <g stroke="currentColor" fill="none" strokeWidth="2.4" strokeLinejoin="round" opacity="0.8">
              <path d="M60 2 V42 L592 266 L617 278 L629 308 L604 295 L398 240 L232 193 L60 160
                       C60 244 47 281 29 317 L190 407 L207 427 L18 387 L7 426 L0 434" />
              <path d="M60 42 V160 M402 186 L402 241 M483 220 L483 263 M29 317 L18 387" opacity="0.56" />
              <path d="M208 104 L205 54 Q205 43 217 43 H258 Q269 43 269 54 L266 128 M206 59 H268
                       M220 191 L225 214 L248 214 L254 199" />
              <path d="M312 216 l9 25 6 -21 M399 241 l8 20 5 -17 M486 264 l7 15 5 -12" />
            </g>
            {tank(68, 55, 330, 139, 100, 11095, inner)}
            {tank(406, 198, 72, 30, 34, 964, outer)}
            {tank(0, 322, 70, 39, 32, 823, trim / 2)}
          </g>
        ))}
        {tank(-54, 9, 108, 0, 210, 10979, center)}
        <path d="M0 228 V312 M0 363 V420" stroke="currentColor" strokeDasharray="6 6" opacity="0.42" />
        <path d="M72 369 H154 L181 385 H280" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.65" />
        <circle cx="72" cy="369" r="4" fill="currentColor" />
      </g>
    </svg>
  );
}

enum RefuelRateSetting {
  REAL = '0',
  FAST = '1',
  INSTANT = '2',
}

interface FuelProps {
  simbriefDataLoaded: boolean;
  simbriefPlanRamp: number;
  simbriefUnits: string;
  massUnitForDisplay: string;
  convertUnit: number;
  isOnGround: boolean;
}
export const A330Fuel: React.FC<FuelProps> = ({
  simbriefDataLoaded,
  simbriefPlanRamp,
  simbriefUnits,
  massUnitForDisplay,
  convertUnit,
  isOnGround,
}) => {
  const [TOTAL_FUEL_GALLONS] = useSimVar('FUEL TOTAL CAPACITY', 'Gallons', 1_000);
  const [OUTER_CELL_GALLONS] = useSimVar('FUEL TANK LEFT AUX CAPACITY', 'Gallons', 1_000);
  const [INNER_CELL_GALLONS] = useSimVar('FUEL TANK LEFT MAIN CAPACITY', 'Gallons', 1_000);
  const [CENTER_TANK_GALLONS] = useSimVar('FUEL TANK CENTER CAPACITY', 'Gallons', 1_000);
  const TRIM_CAPACITY = 1646;

  const [singleHose, setSingleHose] = useSimVar<boolean>('L:A32NX_A339_REFUEL_SINGLE', 'Bool');

  const [galToKg] = useSimVar('FUEL WEIGHT PER GALLON', 'kilograms', 1_000);
  const outerCell = () => OUTER_CELL_GALLONS * galToKg * convertUnit;
  const outerCells = () => outerCell() * 2;
  const innerCell = () => INNER_CELL_GALLONS * galToKg * convertUnit;
  const innerCells = () => innerCell() * 2;
  const centerTank = () => CENTER_TANK_GALLONS * galToKg * convertUnit;
  const totalFuel = () => centerTank() + innerCells() + outerCells() + TRIM_CAPACITY * galToKg * convertUnit;
  const [eng1Running] = useSimVar('ENG COMBUSTION:1', 'Bool', 1_000);
  const [eng2Running] = useSimVar('ENG COMBUSTION:2', 'Bool', 1_000);
  const [refuelRate, setRefuelRate] = usePersistentProperty('REFUEL_RATE_SETTING');
  const [sliderValue, setSliderValue] = useSimVar('L:A32NX_FUEL_DESIRED_PERCENT', 'Number');
  const [, setInputValue] = useSimVar('L:A32NX_FUEL_DESIRED', 'Number');
  const [totalTarget, setTotalTarget] = useSimVar('L:A32NX_FUEL_TOTAL_DESIRED', 'Number');
  const [refuelStartedByUser, setRefuelStartedByUser] = useSimVar('L:A32NX_REFUEL_STARTED_BY_USR', 'Bool');
  const [serviceCompleted] = useSimVar('L:A32NX_A339_REFUEL_COMPLETED', 'Bool');
  const [centerTarget, setCenterTarget] = useSimVar('L:A32NX_FUEL_CENTER_DESIRED', 'Number');
  const [LInnTarget, setLInnTarget] = useSimVar('L:A32NX_FUEL_LEFT_MAIN_DESIRED', 'Number');
  const [LOutTarget, setLOutTarget] = useSimVar('L:A32NX_FUEL_LEFT_AUX_DESIRED', 'Number');
  const [RInnTarget, setRInnTarget] = useSimVar('L:A32NX_FUEL_RIGHT_MAIN_DESIRED', 'Number');
  const [ROutTarget, setROutTarget] = useSimVar('L:A32NX_FUEL_RIGHT_AUX_DESIRED', 'Number');
  const [centerCurrent] = useSimVar('FUEL TANK CENTER QUANTITY', 'Gallons', 1_000);
  const [trimTarget, setTrimTarget] = useSimVar('L:A32NX_FUEL_TRIM_DESIRED', 'Number');
  const [trimCurrent] = useSimVar('FUELSYSTEM TANK QUANTITY:6', 'Gallons', 1_000);
  const [LInnCurrent] = useSimVar('FUEL TANK LEFT MAIN QUANTITY', 'Gallons', 1_000);
  const [LOutCurrent] = useSimVar('FUEL TANK LEFT AUX QUANTITY', 'Gallons', 1_000);
  const [RInnCurrent] = useSimVar('FUEL TANK RIGHT MAIN QUANTITY', 'Gallons', 1_000);
  const [ROutCurrent] = useSimVar('FUEL TANK RIGHT AUX QUANTITY', 'Gallons', 1_000);

  // GSX
  const [gsxFuelSyncEnabled] = usePersistentNumberProperty('GSX_FUEL_SYNC', 0);
  const [gsxFuelHoseConnected] = useSimVar('L:FSDT_GSX_FUELHOSE_CONNECTED', 'Number');
  const [gsxRefuelState] = useSimVar('L:FSDT_GSX_REFUELING_STATE', 'Number');

  const dispatch = useAppDispatch();
  const fuelImported = useAppSelector((state) => state.simbrief.fuelImported);

  useEffect(() => {
    if (simbriefDataLoaded && !fuelImported && !refuelStartedByUser && galToKg > 0 && TOTAL_FUEL_GALLONS > 0 &&
        CENTER_TANK_GALLONS > 0 && INNER_CELL_GALLONS > 0 && OUTER_CELL_GALLONS > 0) {
      if (handleFuelAutoFill()) dispatch(setFuelImported(true));
    }
  }, [simbriefDataLoaded, simbriefPlanRamp, simbriefUnits, fuelImported, galToKg, convertUnit,
    TOTAL_FUEL_GALLONS, CENTER_TANK_GALLONS, INNER_CELL_GALLONS, OUTER_CELL_GALLONS]);

  const showSimbriefButton = useCallback(() => {
    return simbriefDataLoaded && !(isDesiredEqualTo(getSimbriefPlanRamp()) || refuelStartedByUser);
  }, [simbriefDataLoaded, simbriefPlanRamp, totalTarget, refuelStartedByUser, galToKg, convertUnit, simbriefUnits]);

  const gsxRefuelActive = () =>
    gsxRefuelState === GsxServiceStates.REQUESTED || gsxRefuelState === GsxServiceStates.ACTIVE;

  const gsxRefuelCallable = () => gsxRefuelState === GsxServiceStates.CALLABLE;

  const onlyInstantRefuelAllowed = useCallback(
    () => eng1Running || eng2Running || !isOnGround,
    [eng1Running, eng2Running, isOnGround],
  );

  const isRefuelAllowed = useCallback(() => {
    if (gsxFuelSyncEnabled === 1) {
      return refuelStartedByUser || gsxFuelHoseConnected === 1 || refuelRate === RefuelRateSetting.INSTANT;
    } else {
      return (
        refuelStartedByUser ||
        !onlyInstantRefuelAllowed() ||
        (onlyInstantRefuelAllowed() && refuelRate === RefuelRateSetting.INSTANT)
      );
    }
  }, [eng1Running, eng2Running, isOnGround, refuelRate, refuelStartedByUser, gsxFuelSyncEnabled, gsxFuelHoseConnected]);

  const isFuelEqualTo = (fuel: number, targetFuel: number): boolean => {
    return Math.abs(fuel - targetFuel) < 10;
  };

  const isDesiredEqualTo = (targetFuel: number): boolean => {
    return isFuelEqualTo(totalTarget * galToKg * convertUnit, targetFuel);
  };

  const convertToGallon = (curr: number) => curr * (1 / convertUnit) * (1 / galToKg);
  const totalCurrentGallon = () => Math.max(LInnCurrent + LOutCurrent + RInnCurrent + ROutCurrent + centerCurrent + trimCurrent, 0);
  const totalCurrent = () => convertFuelValue(totalCurrentGallon());
  const tanksAtTarget = [
    LInnCurrent - LInnTarget, RInnCurrent - RInnTarget, LOutCurrent - LOutTarget,
    ROutCurrent - ROutTarget, centerCurrent - centerTarget, trimCurrent - trimTarget,
  ].every((delta) => Math.abs(delta) < 0.001);

  // The target edit reaches React before the next controller sample.
  const [completionDismissed, setCompletionDismissed] = React.useState(false);
  useEffect(() => {
    if (!serviceCompleted || refuelStartedByUser) setCompletionDismissed(false);
  }, [serviceCompleted, refuelStartedByUser]);

  const showCompletion = !completionDismissed && !refuelStartedByUser && serviceCompleted && !onlyInstantRefuelAllowed() &&
    !(gsxFuelSyncEnabled === 1 && gsxRefuelState === GsxServiceStates.REQUESTED);

  const formatRefuelStatusLabel = () => {
    if (showCompletion) return `(${t('Ground.Fuel.Completed')})`;
    if (isRefuelAllowed()) {
      if (refuelStartedByUser) {
        return totalTarget > totalCurrentGallon()
          ? `(${t('Ground.Fuel.Refueling')}...)`
          : `(${t('Ground.Fuel.Defueling')}...)`;
      }


      if (gsxFuelSyncEnabled === 1) {
        if (gsxRefuelActive()) {
          return `(${t('Ground.Fuel.GSXFuelRequested')})`;
        }
        if (gsxRefuelCallable() && refuelRate !== RefuelRateSetting.INSTANT) {
          return `(${t('Ground.Fuel.GSXFuelSyncEnabled')})`;
        }
      }

      return `(${t('Ground.Fuel.ReadyToStart')})`;
    }

    return `(${t('Ground.Fuel.Unavailable')})`;
  };

  const formatRefuelStatusClass = () => {
    if (refuelStartedByUser) return totalTarget > totalCurrentGallon() ? 'text-green-500' : 'text-yellow-500';
    return showCompletion || isRefuelAllowed() ? 'text-theme-highlight' : 'text-theme-accent';
  };

  const formatRefuelRateStatusClass = useCallback(
    (rate) => {
      if (onlyInstantRefuelAllowed()) {
        if (rate === refuelRate) {
          return 'bg-theme-highlight opacity-40 text-theme-highlight';
        } else {
          return 'opacity-20';
        }
      }
    },
    [refuelRate, eng1Running, eng2Running, isOnGround],
  );

  const getFuelMultiplier = () => galToKg * convertUnit;

  // Convert the unrounded tank quantity once. Do not substitute the requested load for a readback.
  const convertFuelValue = (curr: number) => round(Math.max(curr, 0) * getFuelMultiplier());

  const setDesiredFuel = (fuel: number) => {
    // DSC-28-10-110, RP-C3900 group. The intermediate curve is an estimate,
    // constrained by the 23,900 kg threshold and the 100 t loading example.
    if (!(galToKg > 0) || !(TOTAL_FUEL_GALLONS > 0)) return;
    const total = Math.min(TOTAL_FUEL_GALLONS, Math.max(0, fuel));
    const kg = total * galToKg;
    const trimAt100 = Math.min(TRIM_CAPACITY, 3800 / galToKg);
    const fraction = Math.max(0, Math.min(1, (kg - 23900) / (100000 - 23900)));
    const upper = Math.max(0, Math.min(1, (kg - 100000) / Math.max(1, TOTAL_FUEL_GALLONS * galToKg - 100000)));
    const wingCapacity = 2 * (OUTER_CELL_GALLONS + INNER_CELL_GALLONS);
    const trim = Math.min(TRIM_CAPACITY, Math.max(total - wingCapacity - CENTER_TANK_GALLONS,
      fraction * trimAt100 + upper * (TRIM_CAPACITY - trimAt100)));
    const remaining = total - trim;
    // Initial 3 t per side from the Airbus A330-200 WBM example. This
    // low-load breakpoint is provisional for the -941. Outer limits are volumetric.
    const outer = Math.min(OUTER_CELL_GALLONS, Math.max(0, remaining / 2 - 3000 / galToKg));
    const inboard = remaining - 2 * outer;
    // The accessible 100 t example sums to 96.33 t. Keep the two stated
    // inner masses and trim, then conserve the selected FOB in the centre.
    const innerAt100 = Math.min(INNER_CELL_GALLONS, 32200 / galToKg);
    const innerLimit = innerAt100 + upper * (INNER_CELL_GALLONS - innerAt100);
    const inner = Math.min(inboard / 2, Math.max(innerLimit, (inboard - CENTER_TANK_GALLONS) / 2));
    setTrimTarget(trim);
    setLOutTarget(outer);
    setROutTarget(outer);
    setLInnTarget(inner);
    setRInnTarget(inner);
    setCenterTarget(Math.max(0, inboard - 2 * inner));
  };

  const updateDesiredFuel = (value: string) => {
    // A blank, invalid input or transient missing capacity must never
    // replace a valid preselection with a drain request or partial tank set.
    if (
      refuelStartedByUser ||
      !/^\d+$/.test(value.trim()) ||
      !Number.isSafeInteger(Number(value)) ||
      ![galToKg, convertUnit, TOTAL_FUEL_GALLONS, OUTER_CELL_GALLONS, INNER_CELL_GALLONS, CENTER_TANK_GALLONS]
        .every((v) => Number.isFinite(v) && v > 0)
    ) return false;
    const maxMass = round(totalFuel());
    const selected = Math.min(Number(value), maxMass);
    const fuel = selected === maxMass ? TOTAL_FUEL_GALLONS : Math.min(TOTAL_FUEL_GALLONS, convertToGallon(selected));
    if (serviceCompleted && fuel !== totalTarget) setCompletionDismissed(true);
    setInputValue(selected);
    setTotalTarget(fuel);
    setSliderValue((fuel / TOTAL_FUEL_GALLONS) * 100);
    setDesiredFuel(fuel);
    return true;
  };

  const updateSlider = (value: number) => {
    const fuel = value < 2 ? 0 : Math.round(totalFuel() * (value / 100));
    updateDesiredFuel(fuel.toString());
  };

  const calculateEta = () => {
    if (showCompletion || tanksAtTarget || refuelRate === RefuelRateSetting.INSTANT) {
      // instant
      return ' 0';
    }
    const transfer = [LInnCurrent - LInnTarget, RInnCurrent - RInnTarget, LOutCurrent - LOutTarget,
      ROutCurrent - ROutTarget, centerCurrent - centerTarget, trimCurrent - trimTarget]
      .reduce((sum, d) => sum + Math.abs(d), 0);
    let estimatedTimeSeconds = transfer / (36743 / (33 * 60)) * (singleHose ? 2 : 1);
    if (refuelRate === RefuelRateSetting.FAST) {
      // fast
      estimatedTimeSeconds /= 5;
    }
    if (estimatedTimeSeconds < 35) {
      return ' 0.5';
    }
    return ` ${Math.round(estimatedTimeSeconds / 60)}`;
  };

  const switchRefuelState = () => {
    if (refuelStartedByUser || isRefuelAllowed()) {
      setRefuelStartedByUser(!refuelStartedByUser);
    }
  };

  const getSimbriefPlanRamp = () => {
    if (Units.usingMetric) {
      if (simbriefUnits === 'kgs') {
        return roundUpNearest100(simbriefPlanRamp);
      } else {
        return roundUpNearest100(Units.poundToKilogram(simbriefPlanRamp));
      }
    } else if (simbriefUnits === 'kgs') {
      return roundUpNearest100(Units.kilogramToPound(simbriefPlanRamp));
    } else {
      return roundUpNearest100(simbriefPlanRamp);
    }
  };

  const handleFuelAutoFill = () => {
    if (!Number.isFinite(Number(simbriefPlanRamp)) || Number(simbriefPlanRamp) <= 0) return false;
    return updateDesiredFuel(getSimbriefPlanRamp().toString());
  };

  const roundUpNearest100 = (plannedFuel: number) => Math.ceil(plannedFuel / 100) * 100;

  return (
    <div className="relative mt-6 flex h-content-section-reduced flex-col justify-between">
      <div className="z-30">
        <div className="absolute inset-x-0 top-0 mx-auto flex flex-col items-center space-y-3">
          <TankReadoutWidget
            title={t('Ground.Fuel.TotalFuel')}
            current={totalCurrentGallon()}
            target={totalTarget}
            capacity={TOTAL_FUEL_GALLONS}
            currentUnit={massUnitForDisplay}
            tankValue={totalFuel()}
            convertedFuelValue={totalCurrent()}
            className="overflow-hidden rounded-2xl border-2 border-theme-accent"
            inlinedTitle
            width={420}
          />
          <TankReadoutWidget
            title={t('Ground.Fuel.CenterTank')}
            current={centerCurrent}
            target={centerTarget}
            capacity={CENTER_TANK_GALLONS}
            currentUnit={massUnitForDisplay}
            tankValue={centerTank()}
            convertedFuelValue={convertFuelValue(centerCurrent)}
            className="overflow-hidden rounded-2xl border-2 border-theme-accent"
            inlinedTitle
            width={420}
          />

        </div>
        <div className="absolute inset-x-0 top-0 flex flex-row justify-between">
          <div className="w-min divide-y divide-theme-accent overflow-hidden rounded-2xl border-2 border-theme-accent">
            <TankReadoutWidget
              title={t('Ground.Fuel.LeftInnerTank')}
              inlinedTitle
              width={390}
              current={LInnCurrent}
              target={LInnTarget}
              capacity={INNER_CELL_GALLONS}
              currentUnit={massUnitForDisplay}
              tankValue={innerCell()}
              convertedFuelValue={convertFuelValue(LInnCurrent)}
            />
            <TankReadoutWidget
              title={t('Ground.Fuel.LeftOuterTank')}
              inlinedTitle
              width={390}
              current={LOutCurrent}
              target={LOutTarget}
              capacity={OUTER_CELL_GALLONS}
              currentUnit={massUnitForDisplay}
              tankValue={outerCell()}
              convertedFuelValue={convertFuelValue(LOutCurrent)}
            />
          </div>
          <div className="w-min divide-y divide-theme-accent overflow-hidden rounded-2xl border-2 border-theme-accent">
            <TankReadoutWidget
              title={t('Ground.Fuel.RightInnerTank')}
              inlinedTitle
              width={390}
              current={RInnCurrent}
              target={RInnTarget}
              capacity={INNER_CELL_GALLONS}
              currentUnit={massUnitForDisplay}
              tankValue={innerCell()}
              convertedFuelValue={convertFuelValue(RInnCurrent)}
            />
            <TankReadoutWidget
              title={t('Ground.Fuel.RightOuterTank')}
              inlinedTitle
              width={390}
              current={ROutCurrent}
              target={ROutTarget}
              capacity={OUTER_CELL_GALLONS}
              currentUnit={massUnitForDisplay}
              tankValue={outerCell()}
              convertedFuelValue={convertFuelValue(ROutCurrent)}
            />
          </div>
        </div>
      </div>
      <div className="flex flex-col items-center justify-end">
        <div className="absolute inset-x-0" style={{ bottom: '124px' }}>
          <FuelPlanform
            left={[LInnCurrent, LOutCurrent]}
            right={[RInnCurrent, ROutCurrent]}
            center={centerCurrent}
            trim={trimCurrent}
          />
          <div className="absolute right-0" style={{ top: '72%' }}>
            <TankReadoutWidget
              title="Trim Tank"
              current={trimCurrent}
              target={trimTarget}
              capacity={TRIM_CAPACITY}
              currentUnit={massUnitForDisplay}
              tankValue={TRIM_CAPACITY * galToKg * convertUnit}
              convertedFuelValue={convertFuelValue(trimCurrent)}
              className="overflow-hidden rounded-2xl border-2 border-theme-accent"
              inlinedTitle
              width={350}
            />
          </div>
        </div>

        <div className="border-theme-accent absolute bottom-0 left-0 z-10 flex max-w-4xl flex-row overflow-x-hidden rounded-2xl border">
          <div className="space-y-4 px-5 py-3">
            <div className="flex flex-row items-center justify-between">
              <div className="flex flex-row items-center space-x-3">
                <h2 className="font-medium">{t('Ground.Fuel.Refuel')}</h2>
                <p className={formatRefuelStatusClass()}>{formatRefuelStatusLabel()}</p>
              </div>
              <p>{`${t('Ground.Fuel.EstimatedDuration')}: ${calculateEta()}`}</p>
            </div>
            <div className={`flex flex-row items-center space-x-32 ${refuelStartedByUser && 'opacity-50'}`}>
              <Slider
                disabled={refuelStartedByUser}
                style={{ width: '28rem' }}
                trackStyle={{ backgroundColor: 'var(--color-highlight)' }}
                railStyle={{ backgroundColor: 'var(--color-accent)' }}
                handleStyle={{ backgroundColor: 'var(--color-highlight)' }}
                value={sliderValue}
                onChange={updateSlider}
              />
              <div className="flex flex-row">
                <div className="relative">
                  <SimpleInput
                    disabled={refuelStartedByUser}
                    className={`w-32 ${!refuelStartedByUser && 'rounded-r-none'}`}
                    placeholder={round(totalFuel()).toString()}
                    number
                    min={0}
                    max={round(totalFuel())}
                    value={convertFuelValue(totalTarget)}
                    onChange={(x) => updateDesiredFuel(x)}
                  />
                  <div className="absolute right-4 top-2 text-lg text-gray-400">{massUnitForDisplay}</div>
                </div>
                {showSimbriefButton() && (
                  <TooltipWrapper text={t('Ground.Fuel.TT.FillBlockFuelFromSimBrief')}>
                    <div
                      className={`${refuelStartedByUser && 'invisible'} flex h-auto items-center justify-center rounded-md rounded-l-none border-2 border-theme-highlight bg-theme-highlight px-2 text-theme-body transition duration-100 hover:bg-theme-body hover:text-theme-highlight`}
                      onClick={handleFuelAutoFill}
                    >
                      <CloudArrowDown size={26} />
                    </div>
                  </TooltipWrapper>
                )}
              </div>
            </div>
          </div>

          {(refuelStartedByUser || !gsxFuelSyncEnabled || (refuelRate === RefuelRateSetting.INSTANT && !gsxRefuelActive())) && (
            <div
              className={`flex w-20 items-center justify-center ${formatRefuelStatusClass()} bg-current`}
              onClick={() => switchRefuelState()}
            >
              <div className={`${isRefuelAllowed() ? 'text-white' : 'text-theme-unselected'}`}>
                <PlayFill size={50} className={refuelStartedByUser ? 'hidden' : ''} />
                <StopCircleFill size={50} className={refuelStartedByUser ? '' : 'hidden'} />
              </div>
            </div>
          )}
        </div>

        <div className="absolute bottom-0 right-6 flex flex-col items-center justify-center space-y-2 overflow-x-hidden rounded-2xl border border-theme-accent px-6 py-3">
          <div className="flex items-center space-x-3">
            <h2 className="font-medium">{t('Ground.Fuel.RefuelTime')}</h2>
            <button type="button" className="rounded border border-theme-accent px-2 text-theme-highlight"
              disabled={refuelStartedByUser} onClick={() => setSingleHose(!singleHose)}
              title="Simulated supply at 50 psi. Single hose flow is estimated.">
              {singleHose ? '1 hose' : '2 hoses'}
            </button>
          </div>

          <SelectGroup>
            <SelectItem
              disabled={refuelStartedByUser}
              selected={refuelRate === RefuelRateSetting.INSTANT}
              onSelect={() => setRefuelRate(RefuelRateSetting.INSTANT)}
            >
              {t('Settings.Instant')}
            </SelectItem>

            <TooltipWrapper
              text={`${!isRefuelAllowed() && t('Ground.Fuel.TT.AircraftMustBeColdAndDarkToChangeRefuelTimes')}`}
            >
              <div>
                <SelectItem
                  className={`${formatRefuelRateStatusClass(RefuelRateSetting.FAST)}`}
                  disabled={refuelStartedByUser || onlyInstantRefuelAllowed()}
                  selected={refuelRate === RefuelRateSetting.FAST}
                  onSelect={() => setRefuelRate(RefuelRateSetting.FAST)}
                >
                  {t('Settings.Fast')}
                </SelectItem>
              </div>
            </TooltipWrapper>

            <TooltipWrapper
              text={`${!isRefuelAllowed() && t('Ground.Fuel.TT.AircraftMustBeColdAndDarkToChangeRefuelTimes')}`}
            >
              <div>
                <SelectItem
                  className={`${formatRefuelRateStatusClass(RefuelRateSetting.REAL)}`}
                  disabled={refuelStartedByUser || onlyInstantRefuelAllowed()}
                  selected={refuelRate === RefuelRateSetting.REAL}
                  onSelect={() => setRefuelRate(RefuelRateSetting.REAL)}
                >
                  {t('Settings.Real')}
                </SelectItem>
              </div>
            </TooltipWrapper>
          </SelectGroup>
        </div>
      </div>
    </div>
  );
};
