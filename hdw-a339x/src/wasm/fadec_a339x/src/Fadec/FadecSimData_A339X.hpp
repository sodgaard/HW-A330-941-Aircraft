// Copyright (c) 2023-2024 FlyByWire Simulations
// SPDX-License-Identifier: GPL-3.0

#ifndef FLYBYWIRE_AIRCRAFT_FADECSIMDATA_A339X_HPP
#define FLYBYWIRE_AIRCRAFT_FADECSIMDATA_A339X_HPP

#include <MSFS/Legacy/gauges.h>

#include "DataManager.h"
#include "TrimControl.hpp"
#include "WingControl.hpp"
#include "InnerFuel.hpp"

// Make access to variables more readable
enum EngineAndSide {
  L        = 0,  //
  E1       = L,  //
  ENGINE_1 = L,  //
  R        = 1,  //
  E2       = R,  //
  ENGINE_2 = R,  //
};

/**
 * @class FadecSimData_A339X
 * @brief This class manages the simulation data for the FADEC (Full Authority Digital Engine Control)
 *        simulation for the A339X aircraft.
 */
class FadecSimData_A339X {
 public:
  // Notification groups for events
  enum NotificationGroup { NOTIFICATION_GROUP_0 };

  struct AtcIdData {
    char atcID[32];  // MSFS docs say this is max 10 chars - we use 32 for safety
  };
  DataDefinitionVector atcIdDataDef = {
      {"ATC ID", 0, UNITS.None, SIMCONNECT_DATATYPE_STRING32}  //
  };
  /**
   * @struct AtcID
   * @brief This struct represents the ATC ID of the aircraft which we use to create the filename to store and load the fuel configuration.
   * @var char atcID[32] The ATC ID of the aircraft.
   * @note MSFS docs say that the ATC ID is a string of max 10 characters. We use 32 for safety.
   * @see https://docs.flightsimulator.com/html/Programming_Tools/SimVars/Aircraft_SimVars/Aircraft_RadioNavigation_Variables.htm#ATC%20ID
   */
  DataDefinitionVariablePtr<AtcIdData> atcIdDataPtr;

  struct FuelFeedTankData {
    FLOAT64 fuelLeftMain;   // Gallons
    FLOAT64 fuelRightMain;  // Gallons
  };
  DataDefinitionVector fuelLRDataDef = {
      {"FUEL TANK LEFT MAIN QUANTITY",  0, UNITS.Gallons}, //
      {"FUEL TANK RIGHT MAIN QUANTITY", 0, UNITS.Gallons}  //
  };
  DataDefinitionVariablePtr<FuelFeedTankData> fuelFeedTankDataPtr;

  struct FuelTankData {
    FLOAT64 fuelCenter;    // Gallons
    FLOAT64 fuelTrim;    // Gallons
    FLOAT64 fuelLeftAux;   // Gallons
    FLOAT64 fuelRightAux;  // Gallons
  };
  DataDefinitionVector fuelCandAuxDataDef = {
      {"FUEL TANK CENTER QUANTITY",    0, UNITS.Gallons}, //
      {"FUELSYSTEM TANK QUANTITY",    6, UNITS.Gallons}, //
      {"FUEL TANK LEFT AUX QUANTITY",  0, UNITS.Gallons}, //
      {"FUEL TANK RIGHT AUX QUANTITY", 0, UNITS.Gallons}  //
  };
  DataDefinitionVariablePtr<FuelTankData> fuelCandAuxDataPtr;

  // Oil Temp Data in separate Data Definitions as they are updated separately
  // clang-format off
  struct OliTempData {
    FLOAT64 oilTemp; // Celsius
  };
  DataDefinitionVector oilTempE1DataDef = { {"GENERAL ENG OIL TEMPERATURE", 1, UNITS.Celsius}  };
  DataDefinitionVector oilTempE2DataDef = { {"GENERAL ENG OIL TEMPERATURE", 2, UNITS.Celsius}  };
  DataDefinitionVariablePtr<OliTempData> oilTempDataPtr[2];

  struct CorrectedN1Data {
    FLOAT64 correctedN1;  // Percent
  };
  DataDefinitionVector correctedN1E1DataDef = { {"TURB ENG CORRECTED N1", 1, UNITS.Percent}} ;
  DataDefinitionVector correctedN1E2DataDef = { {"TURB ENG CORRECTED N1", 2, UNITS.Percent}} ;
  DataDefinitionVariablePtr<CorrectedN1Data> correctedN1DataPtr[2];

  struct CorrectedN2Data {
    FLOAT64 correctedN2;  // Percent
  };
  DataDefinitionVector correctedN2E1DataDef = { {"TURB ENG CORRECTED N2", 1, UNITS.Percent} };
  DataDefinitionVector correctedN2E2DataDef = { {"TURB ENG CORRECTED N2", 2, UNITS.Percent} };
  DataDefinitionVariablePtr<CorrectedN2Data> correctedN2DataPtr[2];
  // Oil Psi Data in separate Data Definitions as they are updated separately
  struct OilPsiData {
    FLOAT64 oilPsi; // Psi
  };
  DataDefinitionVector oilPsiE1DataDef = { {"GENERAL ENG OIL PRESSURE", 1, UNITS.Psi} };
  DataDefinitionVector oilPsiE2DataDef = { {"GENERAL ENG OIL PRESSURE", 2, UNITS.Psi} };
  DataDefinitionVariablePtr<OilPsiData> oilPsiDataPtr[2];
  // clang-format on

  // Various simvars we require each tick
  struct SimVarsData {
    FLOAT64 airSpeedMach;              // Mach
    FLOAT64 ambientPressure;           // Millibars
    FLOAT64 ambientTemperature;        // Celsius
    FLOAT64 animationDeltaTime;        // Seconds
    FLOAT64 apuValvePosition;
    FLOAT64 apuFuelConsumption;        // Gallons per hour
    FLOAT64 engineAntiIce[2];          // Bool
    FLOAT64 engineFuelValveOpen[2];    // Number
    FLOAT64 hpPosition[2];
    FLOAT64 master[2];
    FLOAT64 combustion[2];
    FLOAT64 engineIgniter[2];          // Number
    FLOAT64 engineStarter[2];          // Bool
    FLOAT64 fuelPump1[2];              // Number
    FLOAT64 fuelPump2[2];              // Number
    FLOAT64 fuelTankQuantityCenter;    // Gallons
    FLOAT64 fuelTankQuantityTrim;    // Gallons
    FLOAT64 fuelTankQuantityLeft;      // Gallons
    FLOAT64 fuelTankQuantityLeftAux;   // Gallons
    FLOAT64 fuelTankQuantityRight;     // Gallons
    FLOAT64 fuelTankQuantityRightAux;  // Gallons
    FLOAT64 fuelWeightPerGallon;       // Pounds
    FLOAT64 lineToCenterFlow[2];       // Gallons per hour
    FLOAT64 speedbrake;
    FLOAT64 cgPercent;
    FLOAT64 grossPounds;
    FLOAT64 pressureAltitude;          // Feet
    FLOAT64 mainSelected[4];
    FLOAT64 ctrActive[2];
    FLOAT64 standbyActive[2];
    FLOAT64 pumpPressure[8];
    FLOAT64 simEngineN1[2];            // Percent
    FLOAT64 simEngineN2[2];            // Percent
    FLOAT64 xFeedValve;                // Number
    FLOAT64 xfrCenterManual[2];        // Number
    FLOAT64 xfrValveCenterAuto[2];     // Number
    FLOAT64 xfrValveCenterOpen[2];     // Number
    FLOAT64 xfrValveOuter1[2];         // Number
    FLOAT64 xfrValveOuter2[2];         // Number
  };
  DataDefinitionVector simVarsDataDef = {
      {"AIRSPEED MACH",                0,  UNITS.Mach     }, // airSpeedMach
      {"AMBIENT PRESSURE",             0,  UNITS.Millibars}, // ambientPressure
      {"AMBIENT TEMPERATURE",          0,  UNITS.Celsius  }, // ambientTemperature
      {"ANIMATION DELTA TIME",         0,  UNITS.Seconds  }, // animationDeltaTime
      {"FUELSYSTEM VALVE OPEN",        8,  UNITS.Number   }, // apuValvePosition
      {"FUELSYSTEM LINE FUEL FLOW",    18, UNITS.Gph      }, // apuFuelConsumption
      {"ENG ANTI ICE",                 1,  UNITS.Bool     }, // engineAntiIce[0]
      {"ENG ANTI ICE",                 2,  UNITS.Bool     }, // engineAntiIce[1]
      {"FUELSYSTEM VALVE OPEN",        1,  UNITS.Number   }, // engineFuelValveOpen[0]
      {"FUELSYSTEM VALVE OPEN",        2,  UNITS.Number   }, // engineFuelValveOpen[1]
      {"FUELSYSTEM VALVE OPEN",       13,  UNITS.Number   },
      {"FUELSYSTEM VALVE OPEN",       14,  UNITS.Number   },
      {"FUELSYSTEM VALVE SWITCH",      1,  UNITS.Bool     },
      {"FUELSYSTEM VALVE SWITCH",      2,  UNITS.Bool     },
      {"GENERAL ENG COMBUSTION",       1,  UNITS.Bool     },
      {"GENERAL ENG COMBUSTION",       2,  UNITS.Bool     },
      {"TURB ENG IGNITION SWITCH EX1", 1,  UNITS.Number   }, // engineIgniter[0]
      {"TURB ENG IGNITION SWITCH EX1", 2,  UNITS.Number   }, // engineIgniter[1]
      {"GENERAL ENG STARTER",          1,  UNITS.Bool     }, // engineStarter[0]
      {"GENERAL ENG STARTER",          2,  UNITS.Bool     }, // engineStarter[1]
      {"FUELSYSTEM PUMP ACTIVE",       2,  UNITS.Number   }, // fuelPump1[0]
      {"FUELSYSTEM PUMP ACTIVE",       3,  UNITS.Number   }, // fuelPump1[1]
      {"FUELSYSTEM PUMP ACTIVE",       5,  UNITS.Number   }, // fuelPump2[0]
      {"FUELSYSTEM PUMP ACTIVE",       6,  UNITS.Number   }, // fuelPump2[1]
      {"FUELSYSTEM TANK QUANTITY",     1,  UNITS.Gallons  }, // fuelTankQuantityCenter
      {"FUELSYSTEM TANK QUANTITY",     6,  UNITS.Gallons  }, // fuelTankQuantityTrim
      {"FUELSYSTEM TANK QUANTITY",     2,  UNITS.Gallons  }, // fuelTankQuantityLeft
      {"FUELSYSTEM TANK QUANTITY",     4,  UNITS.Gallons  }, // fuelTankQuantityLeftAux
      {"FUELSYSTEM TANK QUANTITY",     3,  UNITS.Gallons  }, // fuelTankQuantityRight
      {"FUELSYSTEM TANK QUANTITY",     5,  UNITS.Gallons  }, // fuelTankQuantityRightAux
      {"FUEL WEIGHT PER GALLON",       0,  UNITS.Pounds   }, // fuelWeightPerGallon
      {"FUELSYSTEM LINE FUEL FLOW",    27, UNITS.Gph      }, // lineToCenterFlow[0]
      {"FUELSYSTEM LINE FUEL FLOW",    28, UNITS.Gph      }, // lineToCenterFlow[1]
      {"SPOILERS HANDLE POSITION", 0, UNITS.Percent},
      {"CG PERCENT", 0, UNITS.Percent},
      {"TOTAL WEIGHT", 0, UNITS.Pounds},
      {"PRESSURE ALTITUDE",            0,  UNITS.Feet     }, // pressureAltitude
      {"FUELSYSTEM PUMP SWITCH", 2, UNITS.Number}, // mainSelected[0]
      {"FUELSYSTEM PUMP SWITCH", 3, UNITS.Number}, // mainSelected[1]
      {"FUELSYSTEM PUMP SWITCH", 5, UNITS.Number}, // mainSelected[2]
      {"FUELSYSTEM PUMP SWITCH", 6, UNITS.Number}, // mainSelected[3]
      {"FUELSYSTEM PUMP ACTIVE", 1, UNITS.Number}, // ctrActive[0]
      {"FUELSYSTEM PUMP ACTIVE", 4, UNITS.Number}, // ctrActive[1]
      {"FUELSYSTEM PUMP ACTIVE", 8, UNITS.Number}, // standbyActive[0]
      {"FUELSYSTEM PUMP ACTIVE", 9, UNITS.Number}, // standbyActive[1]
      {"FUELSYSTEM LINE FUEL PRESSURE", 7, UNITS.Psi}, // pumpPressure[0]
      {"FUELSYSTEM LINE FUEL PRESSURE", 8, UNITS.Psi}, // pumpPressure[1]
      {"FUELSYSTEM LINE FUEL PRESSURE", 9, UNITS.Psi}, // pumpPressure[2]
      {"FUELSYSTEM LINE FUEL PRESSURE", 10, UNITS.Psi}, // pumpPressure[3]
      {"FUELSYSTEM LINE FUEL PRESSURE", 40, UNITS.Psi}, // pumpPressure[4]
      {"FUELSYSTEM LINE FUEL PRESSURE", 42, UNITS.Psi}, // pumpPressure[5]
      {"FUELSYSTEM LINE FUEL PRESSURE", 21, UNITS.Psi}, // pumpPressure[6]
      {"FUELSYSTEM LINE FUEL PRESSURE", 22, UNITS.Psi}, // pumpPressure[7]
      {"TURB ENG N1",                  1,  UNITS.Percent  }, // simEngineN1[0]
      {"TURB ENG N1",                  2,  UNITS.Percent  }, // simEngineN1[1]
      {"TURB ENG N2",                  1,  UNITS.Percent  }, // simEngineN2[0]
      {"TURB ENG N2",                  2,  UNITS.Percent  }, // simEngineN2[1]
      {"FUELSYSTEM VALVE OPEN",        3,  UNITS.Number   }, // xFeedValve
      {"FUELSYSTEM JUNCTION SETTING",  4,  UNITS.Number   }, // xfrCenterManual[0]
      {"FUELSYSTEM JUNCTION SETTING",  5,  UNITS.Number   }, // xfrCenterManual[1]
      {"FUELSYSTEM VALVE OPEN",        11, UNITS.Number   }, // xfrValveCenterAuto[0]
      {"FUELSYSTEM VALVE OPEN",        12, UNITS.Number   }, // xfrValveCenterAuto[1]
      {"FUELSYSTEM VALVE SWITCH",        9,  UNITS.Number   }, // xfrValveCenterOpen[0]
      {"FUELSYSTEM VALVE SWITCH",        10, UNITS.Number   }, // xfrValveCenterOpen[1]
      {"FUELSYSTEM VALVE OPEN",        6,  UNITS.Number   }, // xfrValveOuter1[0]
      {"FUELSYSTEM VALVE OPEN",        7,  UNITS.Number   }, // xfrValveOuter1[1]
      {"FUELSYSTEM VALVE OPEN",        4,  UNITS.Number   }, // xfrValveOuter2[0]
      {"FUELSYSTEM VALVE OPEN",        5,  UNITS.Number   }, // xfrValveOuter2[1]
  };
  DataDefinitionVariablePtr<SimVarsData> simVarsDataPtr;

  // Client events
  ClientEventPtr toggleEngineStarter1Event;
  ClientEventPtr toggleEngineStarter2Event;
  CallbackID     toggleEngineStarter1EventCallback{};
  CallbackID     toggleEngineStarter2EventCallback{};
  ClientEventPtr setNativeIgnition[2];
  ClientEventPtr setStarterHeldEvent[2];
  ClientEventPtr setStarterEvent[2];

  // SimVars
  AircraftVariablePtr engineCombustion[2];  // Bool
  AircraftVariablePtr engineTime[2];        // Seconds

  // LVars
  NamedVariablePtr airlinerToFlexTemp;  // Celsius
  NamedVariablePtr apuRpmPercent;       // Percent
  NamedVariablePtr engineEgt[2];
  NamedVariablePtr igniterA[2];
  NamedVariablePtr igniterB[2];
  NamedVariablePtr hpFuelCommand[2];
  NamedVariablePtr startAir[2];
  NamedVariablePtr startFeed[2];
  NamedVariablePtr startFault[2];
  NamedVariablePtr startAttempt[2];
  NamedVariablePtr startPhase[2];
  NamedVariablePtr startAvail[2];
  NamedVariablePtr startFailures[2];
  NamedVariablePtr engineFF[2];
  NamedVariablePtr engineFuelUsed[2];
  NamedVariablePtr engineIdleEGT;
  NamedVariablePtr engineIdleFF;
  NamedVariablePtr engineIdleN1;
  NamedVariablePtr engineIdleN2;
  NamedVariablePtr engineIdleN3;
  NamedVariablePtr engineImbalance;
  NamedVariablePtr engineN1[2];
  NamedVariablePtr engineN2[2];
  NamedVariablePtr engineN3[2];
  NamedVariablePtr engineOilTotal[2];
  NamedVariablePtr engineOil[2];
  NamedVariablePtr enginePreFF[2];
  NamedVariablePtr engineStarterPressurized[2];
  NamedVariablePtr manualStartRequest[2];
  NamedVariablePtr starterValveOpen[2];
  NamedVariablePtr engineState[2];
  NamedVariablePtr engineTimer[2];
  NamedVariablePtr fuelAuxLeftPre;   // Pounds
  NamedVariablePtr fuelAuxRightPre;  // Pounds
  NamedVariablePtr fuelCenterPre;    // Pounds
  NamedVariablePtr trimManualFwd;
  NamedVariablePtr trimFwdFlow;
  InnerFuel innerFuel{};
  NamedVariablePtr splitShut[2];
  NamedVariablePtr frontKg[2];
  NamedVariablePtr aftKg[2];
  NamedVariablePtr engineDraw[2];
  NamedVariablePtr apuUsed;
  NamedVariablePtr emergencyPump;
  NamedVariablePtr apuSupply;
  NamedVariablePtr apuForward;
  NamedVariablePtr apuIsol;
  NamedVariablePtr apuLp;
  NamedVariablePtr apuPipe;
  NamedVariablePtr apuFwdFailed;
  NamedVariablePtr apuAftFailed;
  NamedVariablePtr apuMaster;
  NamedVariablePtr apuEcb;
  NamedVariablePtr apuFire;
  NamedVariablePtr apuAft;
  NamedVariablePtr apuTrim;
  WingControl wingControl{};
  NamedVariablePtr ctrManual;
  NamedVariablePtr autoFailed;
  NamedVariablePtr pipeOpen;
  NamedVariablePtr standbyOff[2];
  NamedVariablePtr inletShut[2];
  NamedVariablePtr inletOpen[2];
  NamedVariablePtr outerShut[2];
  NamedVariablePtr outerOpen[2];
  NamedVariablePtr drySensor[2];
  NamedVariablePtr pumpFailed[8];
  NamedVariablePtr pumpSymbol[8];
  NamedVariablePtr pumpFault[8];
  NamedVariablePtr pumpRun[4];
  NamedVariablePtr innerLow[2];
  NamedVariablePtr innerValve[2];
  NamedVariablePtr outerValve[2];
  NamedVariablePtr outerGPS[2];
  NamedVariablePtr centerFault;
  NamedVariablePtr outerFault;
  NamedVariablePtr outerDone;
  TrimControl trimControl{};
  NamedVariablePtr wingAC2;
  NamedVariablePtr emergencyFuelSupply;
  NamedVariablePtr trimAC;
  NamedVariablePtr trClean;
  NamedVariablePtr trPitch;
  NamedVariablePtr trEmergency;
  NamedVariablePtr trMinutes;
  NamedVariablePtr trZfw;
  NamedVariablePtr trExcess;
  NamedVariablePtr trLimit;
  NamedVariablePtr trCaution;
  NamedVariablePtr trDegraded;
  NamedVariablePtr trFailed;
  NamedVariablePtr refuelCommand;
  NamedVariablePtr refuelPosition;
  NamedVariablePtr refuelShut;
  NamedVariablePtr refuelOpen;
  NamedVariablePtr trimIsoShut;
  NamedVariablePtr trimIsoOpen;
  NamedVariablePtr trimIsoCmd;
  NamedVariablePtr trimInletCmd;
  NamedVariablePtr trimIsoPosition;
  NamedVariablePtr trimInletPosition;
  NamedVariablePtr ctrPressureLoss;
  NamedVariablePtr ctrDelivery;
  NamedVariablePtr trIsol;
  NamedVariablePtr trOuter;
  NamedVariablePtr trLowTemp;
  NamedVariablePtr trRestored;
  NamedVariablePtr trL;
  NamedVariablePtr trR;
  NamedVariablePtr trPump;
  NamedVariablePtr trTarget;
  NamedVariablePtr trMode;
  NamedVariablePtr trFault;
  NamedVariablePtr trCL;
  NamedVariablePtr trCR;

  NamedVariablePtr fuelTrimPre;    // Pounds
  NamedVariablePtr fuelLeftPre;      // Pounds
  NamedVariablePtr fuelPumpState[2];
  NamedVariablePtr fuelRightPre;
  NamedVariablePtr packsState[2];
  NamedVariablePtr refuelRate;
  NamedVariablePtr refuelStartedByUser;
  NamedVariablePtr startState;
  NamedVariablePtr thrustLimitClimb;
  NamedVariablePtr thrustLimitFlex;
  NamedVariablePtr thrustLimitIdle;
  NamedVariablePtr thrustLimitMct;
  NamedVariablePtr thrustLimitToga;
  NamedVariablePtr thrustLimitType;
  NamedVariablePtr wingAntiIce;

  NamedVariablePtr aircraftPresetQuickMode;  // 0 or 1
  // ===============================================================================================

  /**
   * @brief Initializes the FadecSimData_A339X object.
   * @param dm Pointer to the DataManager object. This object is used to create the data definition
   *           variable for the ATC ID data.
   */
  void initialize(DataManager* dm) {
    initDataDefinitions(dm);
    initEvents(dm);
    initSimvars(dm);
    initLvars(dm);
    LOG_INFO("Fadec::FadecSimData_A339X initialized");
  }

  void initDataDefinitions(DataManager* dm) {
    atcIdDataPtr        = dm->make_datadefinition_var<AtcIdData>("ATC ID DATA", atcIdDataDef, NO_AUTO_UPDATE);
    fuelFeedTankDataPtr = dm->make_datadefinition_var<FuelFeedTankData>("FUEL LR DATA", fuelLRDataDef, NO_AUTO_UPDATE);
    fuelCandAuxDataPtr  = dm->make_datadefinition_var<FuelTankData>("FUEL CAND AUX DATA", fuelCandAuxDataDef, NO_AUTO_UPDATE);
    oilTempDataPtr[L]   = dm->make_datadefinition_var<OliTempData>("OIL TEMP LEFT DATA", oilTempE1DataDef, NO_AUTO_UPDATE);
    oilTempDataPtr[R]   = dm->make_datadefinition_var<OliTempData>("OIL TEMP RIGHT DATA", oilTempE2DataDef, NO_AUTO_UPDATE);
    oilPsiDataPtr[L]    = dm->make_datadefinition_var<OilPsiData>("OIL PSI LEFT DATA", oilPsiE1DataDef, NO_AUTO_UPDATE);
    oilPsiDataPtr[R]    = dm->make_datadefinition_var<OilPsiData>("OIL PSI RIGHT DATA", oilPsiE2DataDef, NO_AUTO_UPDATE);

    correctedN1DataPtr[L] = dm->make_datadefinition_var<CorrectedN1Data>("CORRECTED N1 LEFT DATA", correctedN1E1DataDef, NO_AUTO_UPDATE);
    correctedN1DataPtr[L]->requestPeriodicDataFromSim(SIMCONNECT_PERIOD_VISUAL_FRAME);
    correctedN1DataPtr[R] = dm->make_datadefinition_var<CorrectedN1Data>("CORRECTED N1 RIGHT DATA", correctedN1E2DataDef, NO_AUTO_UPDATE);
    correctedN1DataPtr[R]->requestPeriodicDataFromSim(SIMCONNECT_PERIOD_VISUAL_FRAME);

    correctedN2DataPtr[L] = dm->make_datadefinition_var<CorrectedN2Data>("CORRECTED N2 LEFT DATA", correctedN2E1DataDef, NO_AUTO_UPDATE);
    correctedN2DataPtr[L]->requestPeriodicDataFromSim(SIMCONNECT_PERIOD_VISUAL_FRAME);
    correctedN2DataPtr[R] = dm->make_datadefinition_var<CorrectedN2Data>("CORRECTED N2 RIGHT DATA", correctedN2E2DataDef, NO_AUTO_UPDATE);
    correctedN2DataPtr[R]->requestPeriodicDataFromSim(SIMCONNECT_PERIOD_VISUAL_FRAME);

    simVarsDataPtr = dm->make_datadefinition_var<SimVarsData>("SIMVARS DATA", simVarsDataDef);
    simVarsDataPtr->setSkipChangeCheck(true);  // we don't need to check for changes as this basically always changes
    simVarsDataPtr->requestPeriodicDataFromSim(SIMCONNECT_PERIOD_VISUAL_FRAME);
  }

  void initEvents(DataManager* dm) {
    // Create the client events for the engine starter toggles
    // we just want to mask the events, not do anything with them
    toggleEngineStarter1Event = dm->make_client_event("TOGGLE_STARTER1", true);
    toggleEngineStarter1Event->addClientEventToNotificationGroup(NOTIFICATION_GROUP_0, true);
    toggleEngineStarter2Event = dm->make_client_event("TOGGLE_STARTER2", true);
    toggleEngineStarter2Event->addClientEventToNotificationGroup(NOTIFICATION_GROUP_0, true);

    setNativeIgnition[L] = dm->make_client_event("TURBINE_IGNITION_SWITCH_SET1", true, NOTIFICATION_GROUP_0);
    setNativeIgnition[R] = dm->make_client_event("TURBINE_IGNITION_SWITCH_SET2", true, NOTIFICATION_GROUP_0);
    setStarterHeldEvent[L] = dm->make_client_event("SET_STARTER1_HELD", true, NOTIFICATION_GROUP_0);
    setStarterHeldEvent[R] = dm->make_client_event("SET_STARTER2_HELD", true, NOTIFICATION_GROUP_0);

    setStarterEvent[L] = dm->make_client_event("STARTER1_SET", true, NOTIFICATION_GROUP_0);
    setStarterEvent[R] = dm->make_client_event("STARTER2_SET", true, NOTIFICATION_GROUP_0);
  }

  void initSimvars(DataManager* dm) {
    // not read each tick (mainly only once in initialization) - will be updated in code
    engineCombustion[L] = dm->make_aircraft_var("GENERAL ENG COMBUSTION", 1, "", nullptr, UNITS.Bool, NO_AUTO_UPDATE);
    engineCombustion[R] = dm->make_aircraft_var("GENERAL ENG COMBUSTION", 2, "", nullptr, UNITS.Bool, NO_AUTO_UPDATE);

    engineTime[L] = dm->make_aircraft_var("GENERAL ENG ELAPSED TIME", 1, "", nullptr, UNITS.Seconds, NO_AUTO_UPDATE);
    engineTime[R] = dm->make_aircraft_var("GENERAL ENG ELAPSED TIME", 2, "", nullptr, UNITS.Seconds, NO_AUTO_UPDATE);
  }

  void initLvars(DataManager* dm) {
    // TODO: consider DataDefinition for the groups tha are read/write each tick

    startState = dm->make_named_var("A32NX_START_STATE", UNITS.Number, NO_AUTO_UPDATE);

    engineEgt[L] = dm->make_named_var("A32NX_ENGINE_EGT:1", UNITS.Number, AUTO_READ_WRITE);
    engineEgt[R] = dm->make_named_var("A32NX_ENGINE_EGT:2", UNITS.Number, AUTO_READ_WRITE);

    igniterA[L] = dm->make_named_var("A32NX_FADEC_IGNITER_A_ACTIVE_ENG1", UNITS.Number, AUTO_WRITE);
    igniterA[R] = dm->make_named_var("A32NX_FADEC_IGNITER_A_ACTIVE_ENG2", UNITS.Number, AUTO_WRITE);
    igniterB[L] = dm->make_named_var("A32NX_FADEC_IGNITER_B_ACTIVE_ENG1", UNITS.Number, AUTO_WRITE);
    igniterB[R] = dm->make_named_var("A32NX_FADEC_IGNITER_B_ACTIVE_ENG2", UNITS.Number, AUTO_WRITE);
    hpFuelCommand[L] = dm->make_named_var("A32NX_A339_HP_FUEL_CMD:1", UNITS.Number, AUTO_WRITE);
    hpFuelCommand[R] = dm->make_named_var("A32NX_A339_HP_FUEL_CMD:2", UNITS.Number, AUTO_WRITE);
    startAir[L] = dm->make_named_var("A32NX_A339_START_AIR:1", UNITS.Number, AUTO_WRITE);
    startAir[R] = dm->make_named_var("A32NX_A339_START_AIR:2", UNITS.Number, AUTO_WRITE);
    startFeed[L] = dm->make_named_var("A32NX_A339_START_FEED:1", UNITS.Number, AUTO_WRITE);
    startFeed[R] = dm->make_named_var("A32NX_A339_START_FEED:2", UNITS.Number, AUTO_WRITE);
    startFault[L] = dm->make_named_var("A32NX_A339_START_FAULT:1", UNITS.Number, AUTO_WRITE);
    startFault[R] = dm->make_named_var("A32NX_A339_START_FAULT:2", UNITS.Number, AUTO_WRITE);
    startAttempt[L] = dm->make_named_var("A32NX_A339_START_ATTEMPT:1", UNITS.Number, AUTO_WRITE);
    startAttempt[R] = dm->make_named_var("A32NX_A339_START_ATTEMPT:2", UNITS.Number, AUTO_WRITE);
    startPhase[L] = dm->make_named_var("A32NX_A339_START_PHASE:1", UNITS.Number, AUTO_WRITE);
    startAvail[L] = dm->make_named_var("A32NX_A339_START_AVAIL:1", UNITS.Number, AUTO_WRITE);
    startPhase[R] = dm->make_named_var("A32NX_A339_START_PHASE:2", UNITS.Number, AUTO_WRITE);
    startAvail[R] = dm->make_named_var("A32NX_A339_START_AVAIL:2", UNITS.Number, AUTO_WRITE);
    startFailures[L] = dm->make_named_var("A32NX_A339_START_FAILURES:1", UNITS.Number, AUTO_READ);
    startFailures[R] = dm->make_named_var("A32NX_A339_START_FAILURES:2", UNITS.Number, AUTO_READ);
    engineFF[L] = dm->make_named_var("A32NX_ENGINE_FF:1", UNITS.Number, AUTO_READ_WRITE);
    engineFF[R] = dm->make_named_var("A32NX_ENGINE_FF:2", UNITS.Number, AUTO_READ_WRITE);

    engineFuelUsed[L] = dm->make_named_var("A32NX_FUEL_USED:1", UNITS.Number, AUTO_READ_WRITE);
    engineFuelUsed[R] = dm->make_named_var("A32NX_FUEL_USED:2", UNITS.Number, AUTO_READ_WRITE);

    engineIdleEGT = dm->make_named_var("A32NX_ENGINE_IDLE_EGT", UNITS.Number, AUTO_READ_WRITE);
    engineIdleFF  = dm->make_named_var("A32NX_ENGINE_IDLE_FF", UNITS.Number, AUTO_READ_WRITE);

    engineIdleN1 = dm->make_named_var("A32NX_ENGINE_IDLE_N1", UNITS.Number, AUTO_READ_WRITE);
    engineIdleN2 = dm->make_named_var("A32NX_ENGINE_IDLE_N2", UNITS.Number, AUTO_READ_WRITE);
    engineIdleN3 = dm->make_named_var("A32NX_ENGINE_IDLE_N2", UNITS.Number, AUTO_READ_WRITE);

    engineImbalance = dm->make_named_var("A32NX_ENGINE_IMBALANCE", UNITS.Number, AUTO_READ_WRITE);

    engineN1[L] = dm->make_named_var("A32NX_ENGINE_N1:1", UNITS.Number, AUTO_READ_WRITE);
    engineN1[R] = dm->make_named_var("A32NX_ENGINE_N1:2", UNITS.Number, AUTO_READ_WRITE);

    engineN2[L] = dm->make_named_var("A32NX_ENGINE_N2:1", UNITS.Number, AUTO_READ_WRITE);
    engineN2[R] = dm->make_named_var("A32NX_ENGINE_N2:2", UNITS.Number, AUTO_READ_WRITE);

    engineN3[L] = dm->make_named_var("A32NX_ENGINE_N3:1", UNITS.Number, AUTO_READ_WRITE);
    engineN3[R] = dm->make_named_var("A32NX_ENGINE_N3:2", UNITS.Number, AUTO_READ_WRITE);

    engineOil[L] = dm->make_named_var("A32NX_ENGINE_OIL_QTY:1", UNITS.Number, AUTO_READ_WRITE);
    engineOil[R] = dm->make_named_var("A32NX_ENGINE_OIL_QTY:2", UNITS.Number, AUTO_READ_WRITE);

    engineOilTotal[L] = dm->make_named_var("A32NX_ENGINE_OIL_TOTAL:1", UNITS.Number, AUTO_READ_WRITE);
    engineOilTotal[R] = dm->make_named_var("A32NX_ENGINE_OIL_TOTAL:2", UNITS.Number, AUTO_READ_WRITE);

    enginePreFF[L] = dm->make_named_var("A32NX_ENGINE_PRE_FF:1", UNITS.Number, AUTO_READ_WRITE);
    enginePreFF[R] = dm->make_named_var("A32NX_ENGINE_PRE_FF:2", UNITS.Number, AUTO_READ_WRITE);

    engineState[L] = dm->make_named_var("A32NX_ENGINE_STATE:1", UNITS.Number, AUTO_READ_WRITE);
    engineState[R] = dm->make_named_var("A32NX_ENGINE_STATE:2", UNITS.Number, AUTO_READ_WRITE);

    engineTimer[L] = dm->make_named_var("A32NX_ENGINE_TIMER:1", UNITS.Number, AUTO_READ_WRITE);
    engineTimer[R] = dm->make_named_var("A32NX_ENGINE_TIMER:2", UNITS.Number, AUTO_READ_WRITE);

    manualStartRequest[L] = dm->make_named_var("A32NX_A339_MAN_START_REQ:1", UNITS.Number, AUTO_READ);
    manualStartRequest[R] = dm->make_named_var("A32NX_A339_MAN_START_REQ:2", UNITS.Number, AUTO_READ);
    starterValveOpen[L] = dm->make_named_var("A32NX_PNEU_ENG_1_STARTER_VALVE_OPEN", UNITS.Number, AUTO_READ);
    starterValveOpen[R] = dm->make_named_var("A32NX_PNEU_ENG_2_STARTER_VALVE_OPEN", UNITS.Number, AUTO_READ);
    engineStarterPressurized[L] = dm->make_named_var("A32NX_PNEU_ENG_1_STARTER_PRESSURIZED", UNITS.Number, AUTO_READ);
    engineStarterPressurized[R] = dm->make_named_var("A32NX_PNEU_ENG_2_STARTER_PRESSURIZED", UNITS.Number, AUTO_READ);

    fuelAuxLeftPre   = dm->make_named_var("A32NX_FUEL_AUX_LEFT_PRE", UNITS.Number, AUTO_READ_WRITE);
    fuelAuxRightPre  = dm->make_named_var("A32NX_FUEL_AUX_RIGHT_PRE", UNITS.Number, AUTO_READ_WRITE);
    fuelCenterPre    = dm->make_named_var("A32NX_FUEL_CENTER_PRE", UNITS.Number, AUTO_READ_WRITE);
    trimManualFwd = dm->make_named_var("A32NX_A339_T_TANK_FWD", UNITS.Number, AUTO_READ);
    trClean = dm->make_named_var("A32NX_A339_TRIM_CLEAN", UNITS.Number, AUTO_READ);
    trPitch = dm->make_named_var("A32NX_A339_TRIM_PITCH", UNITS.Number, AUTO_READ);
    trEmergency = dm->make_named_var("A32NX_A339_TRIM_EMER", UNITS.Number, AUTO_READ);
    trMinutes = dm->make_named_var("A32NX_A339_DEST_MIN", UNITS.Number, AUTO_READ);
    trZfw = dm->make_named_var("A32NX_A339_ZFW_VALID", UNITS.Number, AUTO_READ);
    trExcess = dm->make_named_var("A32NX_A339_CG_EXCESS_AFT", UNITS.Number, AUTO_WRITE);
    trLimit = dm->make_named_var("A32NX_A339_CG_AFT_LIMIT", UNITS.Number, AUTO_WRITE);
    trCaution = dm->make_named_var("A32NX_A339_CG_AFT_CAUTION", UNITS.Number, AUTO_WRITE);
    trDegraded = dm->make_named_var("A32NX_A339_FQI_DEGRADED", UNITS.Number, AUTO_READ);
    trFailed = dm->make_named_var("A32NX_A339_TRIM_PUMP_FAILED", UNITS.Number, AUTO_READ);
    refuelCommand = dm->make_named_var("A32NX_A339_REFUEL_COMMAND", UNITS.Number, AUTO_READ);
    refuelPosition = dm->make_named_var("A32NX_A339_REFUEL_POSITION", UNITS.Number, AUTO_WRITE);
    refuelShut = dm->make_named_var("A32NX_A339_REFUEL_FAILED_SHUT", UNITS.Number, AUTO_READ);
    refuelOpen = dm->make_named_var("A32NX_A339_REFUEL_FAILED_OPEN", UNITS.Number, AUTO_READ);
    trimIsoShut = dm->make_named_var("A32NX_A339_TRIM_ISO_FAILED_SHUT", UNITS.Number, AUTO_READ);
    trimIsoOpen = dm->make_named_var("A32NX_A339_TRIM_ISO_FAILED_OPEN", UNITS.Number, AUTO_READ);
    trimIsoCmd = dm->make_named_var("A32NX_A339_TRIM_ISO_CMD", UNITS.Number, AUTO_WRITE);
    trimInletCmd = dm->make_named_var("A32NX_A339_TRIM_INLET_CMD", UNITS.Number, AUTO_WRITE);
    trimIsoPosition = dm->make_named_var("A32NX_A339_TRIM_ISO_OPEN", UNITS.Number, AUTO_WRITE);
    trimInletPosition = dm->make_named_var("A32NX_A339_TRIM_INLET_OPEN", UNITS.Number, AUTO_WRITE);
    ctrPressureLoss = dm->make_named_var("A32NX_A339_CTR_PRESSURE_LOSS", UNITS.Number, AUTO_READ);
    ctrDelivery = dm->make_named_var("A32NX_A339_CTR_PRESSURE_OK", UNITS.Number, AUTO_WRITE);
    trIsol = dm->make_named_var("A32NX_A339_TRIM_ISOL", UNITS.Number, AUTO_READ);
    trOuter = dm->make_named_var("A32NX_A339_OUTR_MAN", UNITS.Number, AUTO_READ);
    trLowTemp = dm->make_named_var("A32NX_A339_FUEL_LO_TEMP", UNITS.Number, AUTO_READ);
    trRestored = dm->make_named_var("A32NX_A339_FUEL_RESTORED", UNITS.Number, AUTO_WRITE);
    trL = dm->make_named_var("A32NX_A339_TRIM_TO_LEFT_GPS", UNITS.Number, AUTO_WRITE);
    trR = dm->make_named_var("A32NX_A339_TRIM_TO_RIGHT_GPS", UNITS.Number, AUTO_WRITE);
    trPump = dm->make_named_var("A32NX_A339_TRIM_PUMP", UNITS.Number, AUTO_WRITE);
    trTarget = dm->make_named_var("A32NX_A339_TRIM_TARGET", UNITS.Number, AUTO_WRITE);
    trMode = dm->make_named_var("A32NX_A339_TRIM_MODE", UNITS.Number, AUTO_WRITE);
    trFault = dm->make_named_var("A32NX_A339_TRIM_FAULT", UNITS.Number, AUTO_WRITE);
    trCL = dm->make_named_var("A32NX_A339_CENTER_TO_LEFT_GPS", UNITS.Number, AUTO_WRITE);
    trCR = dm->make_named_var("A32NX_A339_CENTER_TO_RIGHT_GPS", UNITS.Number, AUTO_WRITE);
    trRestored->setAndWriteToSim(0);
    ctrManual = dm->make_named_var("A32NX_OVHD_FUEL_MODESEL_MANUAL", UNITS.Number, AUTO_READ);
    autoFailed = dm->make_named_var("A32NX_A339_CTR_AUTO_FAILED", UNITS.Number, AUTO_READ);
    pipeOpen = dm->make_named_var("A32NX_A339_TRIM_PIPE_FAILED_OPEN", UNITS.Number, AUTO_READ);
    splitShut[0] = dm->make_named_var("A32NX_A339_INR_SPLIT_L_SHUT", UNITS.Number, AUTO_READ);
    splitShut[1] = dm->make_named_var("A32NX_A339_INR_SPLIT_R_SHUT", UNITS.Number, AUTO_READ);
    frontKg[0] = dm->make_named_var("A32NX_A339_L_INR_FWD_KG", UNITS.Number, AUTO_WRITE);
    frontKg[1] = dm->make_named_var("A32NX_A339_R_INR_FWD_KG", UNITS.Number, AUTO_WRITE);
    aftKg[0] = dm->make_named_var("A32NX_A339_L_INR_AFT_KG", UNITS.Number, AUTO_WRITE);
    aftKg[1] = dm->make_named_var("A32NX_A339_R_INR_AFT_KG", UNITS.Number, AUTO_WRITE);
    engineDraw[0] = dm->make_named_var("A32NX_A339_L_INR_DRAW_KG", UNITS.Number, AUTO_WRITE);
    engineDraw[1] = dm->make_named_var("A32NX_A339_R_INR_DRAW_KG", UNITS.Number, AUTO_WRITE);
    apuUsed = dm->make_named_var("A32NX_A339_APU_USED_KG", UNITS.Number, AUTO_WRITE);
    emergencyPump = dm->make_named_var("A32NX_A339_EMER_PUMP", UNITS.Number, AUTO_WRITE);
    apuSupply = dm->make_named_var("A32NX_A339_APU_SUPPLY", UNITS.Number, AUTO_WRITE);
    apuForward = dm->make_named_var("A32NX_A339_APU_FWD_RUN", UNITS.Number, AUTO_WRITE);
    apuIsol = dm->make_named_var("A32NX_A339_APU_ISOL_OPEN", UNITS.Number, AUTO_WRITE);
    apuLp = dm->make_named_var("A32NX_A339_APU_LP_CMD", UNITS.Number, AUTO_WRITE);
    apuPipe = dm->make_named_var("A32NX_A339_APU_PIPE_FEED", UNITS.Number, AUTO_WRITE);
    apuFwdFailed = dm->make_named_var("A32NX_A339_APU_FWD_FAIL", UNITS.Number, AUTO_READ);
    apuAftFailed = dm->make_named_var("A32NX_A339_APU_AFT_FAIL", UNITS.Number, AUTO_READ);
    apuMaster = dm->make_named_var("A32NX_OVHD_APU_MASTER_SW_PB_IS_ON", UNITS.Number, AUTO_READ);
    apuEcb = dm->make_named_var("A32NX_ELEC_APU_ECB_FEED", UNITS.Number, AUTO_READ);
    apuFire = dm->make_named_var("A32NX_FIRE_BUTTON_APU", UNITS.Number, AUTO_READ);
    apuAft = dm->make_named_var("A32NX_A339_APU_AFT_RUN", UNITS.Number, AUTO_WRITE);
    apuTrim = dm->make_named_var("A32NX_A339_APU_TRIM_FEED", UNITS.Number, AUTO_WRITE);
    standbyOff[0] = dm->make_named_var("A32NX_A339_L_STBY_OFF", UNITS.Number, AUTO_READ);
    standbyOff[1] = dm->make_named_var("A32NX_A339_R_STBY_OFF", UNITS.Number, AUTO_READ);
    inletShut[0] = dm->make_named_var("A32NX_A339_L_INLET_FAILED_SHUT", UNITS.Number, AUTO_READ);
    inletShut[1] = dm->make_named_var("A32NX_A339_R_INLET_FAILED_SHUT", UNITS.Number, AUTO_READ);
    inletOpen[0] = dm->make_named_var("A32NX_A339_L_INLET_FAILED_OPEN", UNITS.Number, AUTO_READ);
    inletOpen[1] = dm->make_named_var("A32NX_A339_R_INLET_FAILED_OPEN", UNITS.Number, AUTO_READ);
    outerShut[0] = dm->make_named_var("A32NX_A339_L_OUTR_FAILED_SHUT", UNITS.Number, AUTO_READ);
    outerShut[1] = dm->make_named_var("A32NX_A339_R_OUTR_FAILED_SHUT", UNITS.Number, AUTO_READ);
    outerOpen[0] = dm->make_named_var("A32NX_A339_L_OUTR_INLET_FAILED_OPEN", UNITS.Number, AUTO_READ);
    outerOpen[1] = dm->make_named_var("A32NX_A339_R_OUTR_INLET_FAILED_OPEN", UNITS.Number, AUTO_READ);
    drySensor[0] = dm->make_named_var("A32NX_A339_L_DRY", UNITS.Number, AUTO_READ);
    drySensor[1] = dm->make_named_var("A32NX_A339_R_DRY", UNITS.Number, AUTO_READ);
    pumpFailed[0] = dm->make_named_var("A32NX_A339_L1_FAILED", UNITS.Number, AUTO_READ);
    pumpFailed[1] = dm->make_named_var("A32NX_A339_R1_FAILED", UNITS.Number, AUTO_READ);
    pumpFailed[2] = dm->make_named_var("A32NX_A339_L2_FAILED", UNITS.Number, AUTO_READ);
    pumpFailed[3] = dm->make_named_var("A32NX_A339_R2_FAILED", UNITS.Number, AUTO_READ);
    pumpFailed[4] = dm->make_named_var("A32NX_A339_L_STBY_FAILED", UNITS.Number, AUTO_READ);
    pumpFailed[5] = dm->make_named_var("A32NX_A339_R_STBY_FAILED", UNITS.Number, AUTO_READ);
    pumpFailed[6] = dm->make_named_var("A32NX_A339_CTR_L_FAILED", UNITS.Number, AUTO_READ);
    pumpFailed[7] = dm->make_named_var("A32NX_A339_CTR_R_FAILED", UNITS.Number, AUTO_READ);
    pumpSymbol[0] = dm->make_named_var("A32NX_A339_L1_STATE", UNITS.Number, AUTO_WRITE);
    pumpSymbol[1] = dm->make_named_var("A32NX_A339_R1_STATE", UNITS.Number, AUTO_WRITE);
    pumpSymbol[2] = dm->make_named_var("A32NX_A339_L2_STATE", UNITS.Number, AUTO_WRITE);
    pumpSymbol[3] = dm->make_named_var("A32NX_A339_R2_STATE", UNITS.Number, AUTO_WRITE);
    pumpSymbol[4] = dm->make_named_var("A32NX_A339_L_STBY_STATE", UNITS.Number, AUTO_WRITE);
    pumpSymbol[5] = dm->make_named_var("A32NX_A339_R_STBY_STATE", UNITS.Number, AUTO_WRITE);
    pumpSymbol[6] = dm->make_named_var("A32NX_A339_CTR_L_STATE", UNITS.Number, AUTO_WRITE);
    pumpSymbol[7] = dm->make_named_var("A32NX_A339_CTR_R_STATE", UNITS.Number, AUTO_WRITE);
    pumpFault[0] = dm->make_named_var("A32NX_A339_L1_FAULT", UNITS.Number, AUTO_WRITE);
    pumpFault[1] = dm->make_named_var("A32NX_A339_R1_FAULT", UNITS.Number, AUTO_WRITE);
    pumpFault[2] = dm->make_named_var("A32NX_A339_L2_FAULT", UNITS.Number, AUTO_WRITE);
    pumpFault[3] = dm->make_named_var("A32NX_A339_R2_FAULT", UNITS.Number, AUTO_WRITE);
    pumpFault[4] = dm->make_named_var("A32NX_A339_L_STBY_FAULT", UNITS.Number, AUTO_WRITE);
    pumpFault[5] = dm->make_named_var("A32NX_A339_R_STBY_FAULT", UNITS.Number, AUTO_WRITE);
    pumpFault[6] = dm->make_named_var("A32NX_A339_CTR_L_FAULT", UNITS.Number, AUTO_WRITE);
    pumpFault[7] = dm->make_named_var("A32NX_A339_CTR_R_FAULT", UNITS.Number, AUTO_WRITE);
    pumpRun[0] = dm->make_named_var("A32NX_A339_L_STBY_RUN", UNITS.Number, AUTO_WRITE);
    pumpRun[1] = dm->make_named_var("A32NX_A339_R_STBY_RUN", UNITS.Number, AUTO_WRITE);
    pumpRun[2] = dm->make_named_var("A32NX_A339_CTR_L_RUN", UNITS.Number, AUTO_WRITE);
    pumpRun[3] = dm->make_named_var("A32NX_A339_CTR_R_RUN", UNITS.Number, AUTO_WRITE);
    innerLow[0] = dm->make_named_var("A32NX_A339_L_INNER_LOW", UNITS.Number, AUTO_WRITE);
    innerLow[1] = dm->make_named_var("A32NX_A339_R_INNER_LOW", UNITS.Number, AUTO_WRITE);
    innerValve[0] = dm->make_named_var("A32NX_A339_L_INNER_VALVE", UNITS.Number, AUTO_WRITE);
    innerValve[1] = dm->make_named_var("A32NX_A339_R_INNER_VALVE", UNITS.Number, AUTO_WRITE);
    outerValve[0] = dm->make_named_var("A32NX_A339_L_OUTR_VALVE", UNITS.Number, AUTO_WRITE);
    outerValve[1] = dm->make_named_var("A32NX_A339_R_OUTR_VALVE", UNITS.Number, AUTO_WRITE);
    outerGPS[0] = dm->make_named_var("A32NX_A339_L_OUTR_GPS", UNITS.Number, AUTO_WRITE);
    outerGPS[1] = dm->make_named_var("A32NX_A339_R_OUTR_GPS", UNITS.Number, AUTO_WRITE);
    centerFault = dm->make_named_var("A32NX_A339_CTR_FAULT", UNITS.Number, AUTO_WRITE);
    outerFault = dm->make_named_var("A32NX_A339_OUTR_FAULT", UNITS.Number, AUTO_WRITE);
    outerDone = dm->make_named_var("A32NX_A339_OUTR_XFRD", UNITS.Number, AUTO_WRITE);
    wingAC2 = dm->make_named_var("A32NX_ELEC_AC_2_BUS_IS_POWERED", UNITS.Number, AUTO_READ);
    emergencyFuelSupply = dm->make_named_var("A32NX_A339_EMER_FUEL_SUPPLY", UNITS.Number, AUTO_READ);
    trimAC = dm->make_named_var("A32NX_ELEC_AC_1_BUS_IS_POWERED", UNITS.Number, AUTO_READ);
    trimFwdFlow = dm->make_named_var("A32NX_A339_TRIM_TO_CENTER_GPS", UNITS.Number, AUTO_WRITE);
    fuelTrimPre    = dm->make_named_var("A32NX_FUEL_TRIM_PRE", UNITS.Number, AUTO_READ_WRITE);
    fuelLeftPre      = dm->make_named_var("A32NX_FUEL_LEFT_PRE", UNITS.Number, AUTO_READ_WRITE);
    fuelPumpState[L] = dm->make_named_var("A32NX_PUMP_STATE:1", UNITS.Number, AUTO_READ_WRITE);
    fuelPumpState[R] = dm->make_named_var("A32NX_PUMP_STATE:2", UNITS.Number, AUTO_READ_WRITE);
    fuelRightPre     = dm->make_named_var("A32NX_FUEL_RIGHT_PRE", UNITS.Number, AUTO_READ_WRITE);

    thrustLimitType  = dm->make_named_var("A32NX_AUTOTHRUST_THRUST_LIMIT_TYPE", UNITS.Number, AUTO_READ);
    thrustLimitIdle  = dm->make_named_var("A32NX_AUTOTHRUST_THRUST_LIMIT_IDLE", UNITS.Number, AUTO_WRITE);
    thrustLimitClimb = dm->make_named_var("A32NX_AUTOTHRUST_THRUST_LIMIT_CLB", UNITS.Number, AUTO_WRITE);
    thrustLimitFlex  = dm->make_named_var("A32NX_AUTOTHRUST_THRUST_LIMIT_FLX", UNITS.Number, AUTO_WRITE);
    thrustLimitMct   = dm->make_named_var("A32NX_AUTOTHRUST_THRUST_LIMIT_MCT", UNITS.Number, AUTO_WRITE);
    thrustLimitToga  = dm->make_named_var("A32NX_AUTOTHRUST_THRUST_LIMIT_TOGA", UNITS.Number, AUTO_WRITE);

    packsState[L]       = dm->make_named_var("A32NX_COND_PACK_FLOW_VALVE_1_IS_OPEN", UNITS.Number, AUTO_READ);
    packsState[R]       = dm->make_named_var("A32NX_COND_PACK_FLOW_VALVE_2_IS_OPEN", UNITS.Number, AUTO_READ);
    wingAntiIce         = dm->make_named_var("A32NX_PNEU_WING_ANTI_ICE_SYSTEM_ON", UNITS.Number, AUTO_READ);
    refuelRate          = dm->make_named_var("A32NX_EFB_REFUEL_RATE_SETTING", UNITS.Number, AUTO_READ);
    refuelStartedByUser = dm->make_named_var("A32NX_REFUEL_STARTED_BY_USR", UNITS.Number, AUTO_READ);
    airlinerToFlexTemp  = dm->make_named_var("A32NX_AIRLINER_TO_FLEX_TEMP", UNITS.Number, AUTO_READ);
    apuRpmPercent       = dm->make_named_var("A32NX_APU_N_RAW", UNITS.Number, AUTO_READ);

    aircraftPresetQuickMode = dm->make_named_var("A32NX_AIRCRAFT_PRESET_QUICK_MODE", UNITS.Number, AUTO_READ);

    // reset LVars to 0
    aircraftPresetQuickMode->setAndWriteToSim(0);
    engineEgt[L]->setAndWriteToSim(0);
    engineEgt[R]->setAndWriteToSim(0);
    igniterA[L]->setAndWriteToSim(0);
    igniterA[R]->setAndWriteToSim(0);
    igniterB[L]->setAndWriteToSim(0);
    igniterB[R]->setAndWriteToSim(0);
    hpFuelCommand[L]->setAndWriteToSim(0);
    hpFuelCommand[R]->setAndWriteToSim(0);
    startAir[L]->setAndWriteToSim(0);
    startAir[R]->setAndWriteToSim(0);
    startFeed[L]->setAndWriteToSim(0);
    startFeed[R]->setAndWriteToSim(0);
    startFault[L]->setAndWriteToSim(0);
    startFault[R]->setAndWriteToSim(0);
    startAttempt[L]->setAndWriteToSim(0);
    startAttempt[R]->setAndWriteToSim(0);
    startPhase[L]->setAndWriteToSim(0);
    startAvail[L]->setAndWriteToSim(0);
    startPhase[R]->setAndWriteToSim(0);
    startAvail[R]->setAndWriteToSim(0);
    engineFF[L]->setAndWriteToSim(0);
    engineFF[R]->setAndWriteToSim(0);
    engineFuelUsed[L]->setAndWriteToSim(0);
    engineFuelUsed[R]->setAndWriteToSim(0);
    engineIdleEGT->setAndWriteToSim(0);
    engineIdleFF->setAndWriteToSim(0);
    engineIdleN1->setAndWriteToSim(0);
    engineIdleN2->setAndWriteToSim(0);
    engineIdleN3->setAndWriteToSim(0);
    engineImbalance->setAndWriteToSim(0);
    engineN1[L]->setAndWriteToSim(0);
    engineN1[R]->setAndWriteToSim(0);
    engineN2[L]->setAndWriteToSim(0);
    engineN2[R]->setAndWriteToSim(0);
    engineN3[L]->setAndWriteToSim(0);
    engineN3[R]->setAndWriteToSim(0);
    engineOilTotal[L]->setAndWriteToSim(0);
    engineOilTotal[R]->setAndWriteToSim(0);
    engineOil[L]->setAndWriteToSim(0);
    engineOil[R]->setAndWriteToSim(0);
    enginePreFF[L]->setAndWriteToSim(0);
    enginePreFF[R]->setAndWriteToSim(0);
    engineState[L]->setAndWriteToSim(0);
    engineState[R]->setAndWriteToSim(0);
    engineTimer[L]->setAndWriteToSim(0);
    engineTimer[R]->setAndWriteToSim(0);
    fuelAuxLeftPre->setAndWriteToSim(0);
    fuelAuxRightPre->setAndWriteToSim(0);
    fuelCenterPre->setAndWriteToSim(0);
    fuelTrimPre->setAndWriteToSim(0);
    fuelLeftPre->setAndWriteToSim(0);
    fuelPumpState[L]->setAndWriteToSim(0);
    fuelPumpState[R]->setAndWriteToSim(0);
    fuelRightPre->setAndWriteToSim(0);
    thrustLimitClimb->setAndWriteToSim(0);
    thrustLimitFlex->setAndWriteToSim(0);
    thrustLimitIdle->setAndWriteToSim(0);
    thrustLimitMct->setAndWriteToSim(0);
    thrustLimitToga->setAndWriteToSim(0);
  }
};

#endif  // FLYBYWIRE_AIRCRAFT_FADECSIMDATA_A339X_HPP
