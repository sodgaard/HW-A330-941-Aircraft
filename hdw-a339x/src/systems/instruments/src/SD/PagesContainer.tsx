// Copyright (c) 2021-2023 FlyByWire Simulations
//
// SPDX-License-Identifier: GPL-3.0

import React, { useState } from 'react';
import { useUpdate, useSimVar, useArinc429Var } from '@flybywiresim/fbw-sdk-react';
import { EngPage } from './Pages/Eng/Eng';
import { BleedPage } from './Pages/Bleed/Bleed';
import { PressPage } from './Pages/Press/Press';
import { ElecAcPage, useGeneratorLoads } from './Pages/ElecAc/ElecAc';
import { ElecDcPage } from './Pages/ElecDc/ElecDc';
import { HydPage } from './Pages/Hyd/Hyd';
import { FuelPage } from './Pages/Fuel/Fuel';
import { ApuPage } from './Pages/Apu/Apu';
import { CondPage } from './Pages/Cond/Cond';
import { DoorPage } from './Pages/Door/Door';
import { WheelPage } from './Pages/Wheel/Wheel';
import { FctlPage } from './Pages/Fctl/Fctl';
import { StatusPage } from './Pages/Status/Status';
import { CrzPage } from './Pages/Crz/Crz';
import { CBPage } from './Pages/CB/CB';

import { CockpitVideo } from './CockpitVideo';
import { SdPages } from '@shared/SdPages';
import { Arinc429Word } from '@flybywiresim/fbw-sdk';
import { SdPageLogic, checkControls, startInProgress } from './SdPageLogic';

function controlsMoved(): boolean {
  const degrees = (signal: string) => {
    for (const computer of [1, 2]) {
      const raw = SimVar.GetSimVarValue('L:A32NX_FCDC_' + computer + '_' + signal, 'number');
      const word = new Arinc429Word(raw);
      if (word.isNormalOperation()) return word.value;
    }
    return 0;
  };
  return checkControls(degrees('CAPT_PITCH_COMMAND'), degrees('CAPT_ROLL_COMMAND'), degrees('RUDDER_PEDAL_POS'))
    || checkControls(degrees('FO_PITCH_COMMAND'), degrees('FO_ROLL_COMMAND'), 0);
}

export const PagesContainer = () => {
  const [logic] = useState(() => new SdPageLogic());
  const [currentPage, setCurrentPage] = useState(SdPages.DOOR);
  const [oxygenAdvisory] = useSimVar('L:A32NX_A339_OXY_ADVISORY', 'bool', 200);
  const [fwcFlightPhase] = useSimVar('L:A32NX_FWC_FLIGHT_PHASE', 'Enum', 200);
  const [normalStatusLine] = useSimVar('L:A32NX_STATUS_LEFT_LINE_8', 'number', 100);
  const apuRpm = useArinc429Var('L:A32NX_APU_N', 100);
  const baroCorrectedAltitude1 = useArinc429Var('L:A32NX_ADIRS_ADR_1_BARO_CORRECTED_ALTITUDE_1', 300);

  useUpdate((deltaTime: number) => {
    const read = (name: string) => SimVar.GetSimVarValue('L:A32NX_' + name, 'number');
    const page = read('ECAM_SD_CURRENT_PAGE_INDEX');
    const airborne = fwcFlightPhase >= 6 && fwcFlightPhase <= 9;
    const takeoffPower = airborne && Math.max(read('AUTOTHRUST_TLA:1'), read('AUTOTHRUST_TLA:2')) >= 35
      && SimVar.GetSimVarValue('ENG N1 RPM:1', 'Percent') > 15 && SimVar.GetSimVarValue('ENG N1 RPM:2', 'Percent') > 15;
    const result = logic.update({
      phase: fwcFlightPhase,
      selection: page,
      failure: read('ECAM_SFAIL'),
      all: !!read('ECP_DISCRETE_OUT_ALL'),
      clear: !!read('ECP_DISCRETE_OUT_CLR'),
      statusNormal: normalStatusLine === 1,
      oxygenAdvisory: !!oxygenAdvisory,
      apuMaster: !!read('OVHD_APU_MASTER_SW_PB_IS_ON'),
      apuN: apuRpm.isNormalOperation() ? apuRpm.value : null,
      starting: startInProgress(
        SimVar.GetSimVarValue('L:XMLVAR_ENG_MODE_SEL', 'number'),
        read('A339_START_PHASE:1'),
        read('A339_START_PHASE:2'),
      ),
      controlsMoved: fwcFlightPhase === 2 && controlsMoved(),
      gearDown: airborne && SimVar.GetSimVarValue('GEAR TOTAL PCT EXTENDED', 'Percent over 100') > 0.95
        && baroCorrectedAltitude1.value < 16000,
      cruiseDelayed: airborne && (takeoffPower || read('FLAPS_HANDLE_INDEX') !== 0 || read('SPOILERS_HANDLE_POSITION') !== 0),
    }, deltaTime);
    if (result.selection !== page) {
      SimVar.SetSimVarValue('L:A32NX_ECAM_SD_CURRENT_PAGE_INDEX', 'number', result.selection);
    }
    if (result.display !== currentPage) setCurrentPage(result.display);
  });

  // Keep the 10-second overload timers alive while another SD page is selected.
  const loads = useGeneratorLoads();
  const [camera] = useSimVar('L:A32NX_A339_CDSS_VIEW', 'number', 100);
  if (camera) return <CockpitVideo view={camera} />;

  const pages = {
    0: <EngPage />,
    1: <BleedPage />,
    2: <PressPage />,
    [SdPages.ELECAC]: <ElecAcPage loads={loads} />,
    [SdPages.ELECDC]: <ElecDcPage />,
    5: <HydPage />,
    6: <ApuPage />,
    7: <CondPage />,
    8: <DoorPage />,
    9: <WheelPage />,
    10: <FctlPage />,
    11: <FuelPage />,
    12: <CrzPage />,
    13: <StatusPage />,
    14: <CBPage />,
  };

  return (
    pages[currentPage] || (
      <text x={300} y={300} fill="white" fontSize={18} textAnchor="middle">
        invalid page
      </text>
    )
  );
};
