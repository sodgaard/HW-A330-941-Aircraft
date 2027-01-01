// Copyright (c) 2023-2024 FlyByWire Simulations
// SPDX-License-Identifier: GPL-3.0

#include "logging.h"
#include "lvar_encoder.hpp"
#include "simple_assert.h"

#ifdef PROFILING
#include "ScopedTimer.hpp"
#include "SimpleProfiler.hpp"
#endif

#include "EngineControlA339X.h"
#include "EngineRatios.hpp"
#include "Polynomials_A339X.hpp"
#include "Tables1502_A339X.hpp"
#include "ThrustLimits_A339X.hpp"

#include <algorithm>

void EngineControl_A339X::initialize(MsfsHandler* msfsHandler) {
  this->msfsHandlerPtr = msfsHandler;
  this->dataManagerPtr = &msfsHandler->getDataManager();
  this->simData.initialize(dataManagerPtr);
  fuelConfiguration.setConfigFilename(FILENAME_FADEC_CONF_DIRECTORY + atcId + FILENAME_FADEC_CONF_FILE_EXTENSION);
  LOG_INFO("Fadec::EngineControl_A339X::initialize() - initialized");
}

void EngineControl_A339X::shutdown() {
  LOG_INFO("Fadec::EngineControl_A339X::shutdown()");
}

void EngineControl_A339X::update() {
#ifdef PROFILING
  profilerUpdate.start();
#endif

  bool isSimulationReady = msfsHandlerPtr->getAircraftIsReadyVar();

  if (!isSimulationReady) {
    // still request atc id so it is ready once the initialization starts
    simData.atcIdDataPtr->requestUpdateFromSim(msfsHandlerPtr->getTimeStamp(), msfsHandlerPtr->getTickCounter());
    return;
  }

  if (!fadecInitialized) {
    loadFuelConfigIfPossible();
    initializeEngineControlData();
    fadecInitialized = true;
  }

  const double deltaTime          = std::max(0.002, msfsHandlerPtr->getSimulationDeltaTime());
  const double simTime            = msfsHandlerPtr->getSimulationTime();
  const double mach               = simData.simVarsDataPtr->data().airSpeedMach;
  const double pressureAltitude   = simData.simVarsDataPtr->data().pressureAltitude;
  const double ambientTemperature = simData.simVarsDataPtr->data().ambientTemperature;
  const double ambientPressure    = simData.simVarsDataPtr->data().ambientPressure;
  const double imbalance          = simData.engineImbalance->get();
  const double idleN3             = simData.engineIdleN3->get();

  generateIdleParameters(pressureAltitude, mach, ambientTemperature, ambientPressure);

  double simN1highest;

  for (int engine = 1; engine <= 2; engine++) {
    const int engineIdx = engine - 1;

    double simCN1 = simData.correctedN1DataPtr[engineIdx]->data().correctedN1;
    double simN1  = simData.simVarsDataPtr->data().simEngineN1[engineIdx];
    double simN3  = simData.simVarsDataPtr->data().simEngineN2[engineIdx];

    double       engineTimer   = simData.engineTimer[engineIdx]->get();
    const int    engineIgniter = static_cast<int>(simData.simVarsDataPtr->data().engineIgniter[engineIdx]);  // 0: crank, 1:norm, 2: ign
    bool         engineStarter = static_cast<bool>(simData.simVarsDataPtr->data().engineStarter[engineIdx]);
    const double engineStarterPressurized   = simData.engineStarterPressurized[engineIdx]->get();
    const double engineFuelValveOpen        = simData.simVarsDataPtr->data().engineFuelValveOpen[engineIdx];
    const bool   engineFuelValveFullyClosed = engineFuelValveOpen == 0;
    const bool   engineFuelValveFullyOpen   = engineFuelValveOpen == 1;

    // simulates delay to start valve open through fuel valve travel time
    const bool engineMasterTurnedOn  = (prevEngineMasterPos[engineIdx] < 1 && engineFuelValveFullyOpen);
    const bool engineMasterTurnedOff = (prevEngineMasterPos[engineIdx] > 0 && engineFuelValveFullyClosed);

    // The host starter flag sustains a running MSFS turbine. The physical
    // starter air valve has a separate command and pneumatic feedback.
    auto& seq = startIgnition[engineIdx];
    using Start = StartIgnition_A339X;
    const bool ground = msfsHandlerPtr->getSimOnGround();
    const bool master = simData.simVarsDataPtr->data().master[engineIdx] != 0;
    const bool burning = simData.simVarsDataPtr->data().combustion[engineIdx] != 0;
    const bool wasRunning = simData.engineState[engineIdx]->get() == ON;
    const bool hpOpen = simData.simVarsDataPtr->data().hpPosition[engineIdx] > 0.95;
    const bool valve = simData.starterValveOpen[engineIdx]->getAsBool();
    const bool airAvailable = valve && engineStarterPressurized > 0;
    const double lastEgt = simData.engineEgt[engineIdx]->get();
    const double lastN2 = simData.engineN2[engineIdx]->get();
    const auto previousPhase = seq.phase;
    seq.update({deltaTime, lastN2, lastEgt, engineIgniter,
                static_cast<int>(simData.startFailures[engineIdx]->get()), ground,
                simData.manualStartRequest[engineIdx]->getAsBool(), master, engineFuelValveFullyOpen,
                valve, airAvailable, burning, wasRunning && (burning || simN3 > 50), hpOpen});
    const int nativeIgnition = seq.nativeIgnition(engineIgniter);
    if (nativeIgnition >= 0) simData.setNativeIgnition[engineIdx]->trigger(nativeIgnition);
    simData.startAir[engineIdx]->set(seq.air ? 1 : 2);
    simData.startFault[engineIdx]->set(seq.fault);
    simData.startAttempt[engineIdx]->set(seq.attempt);
    simData.startPhase[engineIdx]->set(seq.phase);
    simData.startAvail[engineIdx]->set(seq.availability(previousPhase, deltaTime, ground, burning));
    const bool starting = seq.phase == Start::Starting;
    // CEB DSC-70-90-40, FUEL USED. Clear once on entry to a new ground
    // start, before the first fuel debit. Valve travel is not a new start.
    if (ground && starting && (previousPhase == Start::Idle || previousPhase == Start::Cranking)) {
      simData.engineFuelUsed[engineIdx]->set(0);
    }
    const bool motoring = seq.air && airAvailable;
    const bool sustaining = master && (seq.phase == Start::Running ||
                            (starting && seq.fuelPath && (simN3 >= 20 || (!ground && lastN2 >= 30))));
    const bool drive = motoring || sustaining;
    if (drive != engineStarter) {
      simData.setStarterHeldEvent[engineIdx]->trigger(drive ? 1 : 0);
      if (!drive) simData.setStarterEvent[engineIdx]->trigger(0);
      engineStarter = drive;
    }
    const bool engineStarterTurnedOff = prevEngineStarterState[engineIdx] == 1 && !engineStarter;
    // Continue on the indicated spool-down curve after a dry crank. The
    // raw turbine RPM and the A339 indicated N2 use different scales.
    if (previousPhase == Start::Cranking && seq.phase == Start::Idle) {
      simData.engineState[engineIdx]->set(SHUTTING);
      simData.engineTimer[engineIdx]->set(1.8);
      engineTimer = 1.8;
    }
    const bool startEdge = starting && (engineMasterTurnedOn || previousPhase != seq.phase);
    EngineState engineState = engineStateMachine(engine, starting ? 2 : engineIgniter, engineStarter,
                                                 engineStarterTurnedOff, startEdge,
                                                 engineMasterTurnedOff || !master || seq.phase == Start::Abort,
                                                 simN3, idleN3, ambientTemperature);
    if (starting && engineState != ON) {
      // An air interruption or a retry can occur without another MASTER edge.
      if (engineState != STARTING && engineState != RESTARTING) {
        engineState = RESTARTING;
        simData.engineState[engineIdx]->set(engineState);
      }
    }
    switch (engineState) {
      case STARTING:
      case RESTARTING:
        if (engineStarter) {
          engineStartProcedure(engine, engineState, imbalance, deltaTime, engineTimer, simN3, pressureAltitude, ambientTemperature);
          break;
        }
      case SHUTTING:
        engineShutdownProcedure(engine, ambientTemperature, simN1, deltaTime, engineTimer);
        updateFF(engine, imbalance, simCN1, mach, pressureAltitude, ambientTemperature, ambientPressure);
        break;
      default:
        updatePrimaryParameters(engine, imbalance, simN1, simN3);
        const double correctedFuelFlow = updateFF(engine, imbalance, simCN1, mach, pressureAltitude, ambientTemperature, ambientPressure);
        updateEGT(engine, imbalance, deltaTime, msfsHandlerPtr->getSimOnGround(), engineState, simCN1, correctedFuelFlow, mach,
                  pressureAltitude, ambientTemperature);
        // updateOil(engine, imbalance, thrust, simN3, deltaN2, deltaTime, ambientTemp);
    }

    const bool running = simData.engineState[engineIdx]->get() == ON && master;
    const bool purge = seq.phase == Start::Cranking || seq.phase == Start::Ventilating;
    if (!running && (purge || (starting && (!seq.fuelPath || !burning)))) {
      // Motoring must neither synthesise a light-off from the start polynomial
      // nor jump between native and indicated spool speeds at MASTER ON.
      // Avoid switching to native RPM for one frame during valve transit.
      const double target = motoring ? Polynomial_A339X::startN2(simN3, 0., idleN3) : simN3;
      const double prior = (std::max)(0., lastN2 - 0.7);
      const double limit = 5. * deltaTime;
      const double n3 = (std::max)(prior - limit, (std::min)(prior + limit, target));
      simData.engineN3[engineIdx]->set(n3);
      simData.engineN2[engineIdx]->set(n3 > 0 ? n3 + 0.7 : 0.);
      const double decay = motoring ? 0.025 : 0.002;
      simData.engineEgt[engineIdx]->set(ambientTemperature + (std::max)(0., lastEgt - ambientTemperature) *
                                       std::exp(-decay * deltaTime));
    } else if (!ground && !master) {
      simData.engineN2[engineIdx]->set((std::max)(simN3, simData.engineN2[engineIdx]->get()));
    }
    if (starting && burning && !simData.aircraftPresetQuickMode->getAsBool()) {
      // Preserve residual temperature through the transition from motoring
      // to the polynomial light-off curve, including an airborne restart.
      const double limit = 45. * deltaTime;
      const double target = simData.engineEgt[engineIdx]->get();
      simData.engineEgt[engineIdx]->set((std::max)(lastEgt - limit, (std::min)(lastEgt + limit, target)));
    }
    if (!master || !hpOpen || (!running && (!seq.hp || !engineFuelValveFullyOpen || !seq.fuelPath))) {
      simData.engineFF[engineIdx]->set(0);
    }
    // The light-off polynomial is inapplicable to wet motoring. Estimate fuel
    // flow from spool speed only after the actual HP valve has opened.
    if (seq.phase == Start::Cranking && seq.fuelPath && hpOpen && !burning) {
      simData.engineFF[engineIdx]->set((std::min)(1., lastN2 / 25.) * simData.engineIdleFF->get());
    }
    simData.igniterA[engineIdx]->set(seq.ignitionA);
    simData.igniterB[engineIdx]->set(seq.ignitionB);
    simData.hpFuelCommand[engineIdx]->set(seq.hp || running);
    simData.startFeed[engineIdx]->set((seq.fuelPath || running) && !simData.innerFuel.blocked[engineIdx]);
    // set highest N1 from either engine
    simN1highest                      = (std::max)(simN1highest, simN1);
    prevEngineMasterPos[engineIdx]    = engineFuelValveOpen;
    prevEngineStarterState[engineIdx] = engineStarter;
  }

  // update fuel & tank data
  updateFuel(deltaTime);

  // Obtain Bleed Variables and update Thrust Limits
  const int packs = (simData.packsState[L]->get() > 0.5 || simData.packsState[R]->get() > 0.5) ? 1 : 0;
  const int nai = (simData.simVarsDataPtr->data().engineAntiIce[L] > 0.5 || simData.simVarsDataPtr->data().engineAntiIce[R] > 0.5) ? 1 : 0;
  const int wai = simData.wingAntiIce->getAsInt64();
  updateThrustLimits(simTime, pressureAltitude, ambientTemperature, ambientPressure, mach, simN1highest, packs, nai, wai);

#ifdef PROFILING
  profilerUpdate.stop();
  if (msfsHandlerPtr->getTickCounter() % 100 == 0) {
    profilerUpdate.print();
  }
#endif
}

// =============================================================================
// PRIVATE
// =============================================================================

void EngineControl_A339X::loadFuelConfigIfPossible() {
#ifdef PROFILING
  profilerEnsureFadecIsInitialized.start();
#endif
  const FLOAT64 simTime     = msfsHandlerPtr->getSimulationTime();
  const UINT64  tickCounter = msfsHandlerPtr->getTickCounter();

  if (!hasLoadedFuelConfig) {
    bool isSimulationReady = msfsHandlerPtr->getAircraftIsReadyVar();

    // we only receive the data one tick later as we request it via simconnect. But it should be enought to only perform the check after
    // isSimulationReady as this is set by the JS instruments after spawn
    if (isSimulationReady) {
      if (simData.atcIdDataPtr->data().atcID[0] != '\0') {
        atcId = simData.atcIdDataPtr->data().atcID;
        LOG_INFO("Fadec::EngineControl_A339X::ensureFadecIsInitialized() - received ATC ID: " + atcId);
        initializeFuelTanks(simTime, tickCounter);
      } else {
        LOG_INFO("Fadec::EngineControl_A339X::ensureFadecIsInitialized() - no ATC ID received, taking default: " + atcId);
      }
      // if ATC ID is empty, we take the default and still set hasLoadedFuelConfig to as it won't change anymore
      hasLoadedFuelConfig = true;
    }
  }

#ifdef PROFILING
  profilerEnsureFadecIsInitialized.stop();
  if (msfsHandlerPtr->getTickCounter() % 100 == 0) {
    profilerEnsureFadecIsInitialized.print();
  }
#endif
}
/**
 * @brief Initializes the engine control data.
 *
 * This function initializes the engine control data for the aircraft. It is called when the ATC ID
 * is received from the simulator.
 */
void EngineControl_A339X::initializeEngineControlData() {
  refuelHandoverSeconds = 0.;
  LOG_INFO("Fadec::EngineControl_A339X::initializeEngineControlData()");

#ifdef PROFILING
  ScopedTimer timer("Fadec::EngineControl_A339X::initializeEngineControlData()");
#endif

  const FLOAT64 timeStamp   = msfsHandlerPtr->getTimeStamp();
  const UINT64  tickCounter = msfsHandlerPtr->getTickCounter();

  // prepare random number generator for engine imbalance
  srand(time(0));

  // Initialize Engine Imbalance
  const double imbalance = generateEngineImbalance();
  simData.engineImbalance->set(imbalance);
  const double engineImbalanced = imbalanceExtractor(imbalance, 1);
  const double oilQtyImbalance  = imbalanceExtractor(imbalance, 5) / 10;

  // Setting initial Oil with some randomness and imbalance
  const double idleOilL = (rand() % (MAX_OIL - MIN_OIL + 1) + MIN_OIL) / 10;
  simData.engineOilTotal[L]->set(idleOilL - ((engineImbalanced == 1) ? oilQtyImbalance : 0));
  const double idleOilR = (rand() % (MAX_OIL - MIN_OIL + 1) + MIN_OIL) / 10;
  simData.engineOilTotal[R]->set(idleOilR - ((engineImbalanced == 2) ? oilQtyImbalance : 0));

  const bool engine1Combustion = static_cast<bool>(simData.engineCombustion[L]->updateFromSim(timeStamp, tickCounter));
  const bool engine2Combustion = static_cast<bool>(simData.engineCombustion[R]->updateFromSim(timeStamp, tickCounter));

  double oilTemperaturePre[2];
  if (msfsHandlerPtr->getSimOnGround() && engine1Combustion && engine2Combustion) {
    oilTemperaturePre[L] = 75.0;
    oilTemperaturePre[R] = 75.0;
  } else if (!msfsHandlerPtr->getSimOnGround() && engine1Combustion && engine2Combustion) {
    oilTemperaturePre[L] = 85.0;
    oilTemperaturePre[R] = 85.0;
  } else {
    oilTemperaturePre[L] = simData.simVarsDataPtr->data().ambientTemperature;
    oilTemperaturePre[R] = simData.simVarsDataPtr->data().ambientTemperature;
  }
  simData.oilTempDataPtr[L]->data().oilTemp = oilTemperaturePre[L];
  simData.oilTempDataPtr[L]->writeDataToSim();
  simData.oilTempDataPtr[R]->data().oilTemp = oilTemperaturePre[R];
  simData.oilTempDataPtr[R]->writeDataToSim();

  // Initialize Engine State
  simData.engineState[L]->set(engine1Combustion ? ON : OFF);
  simData.engineState[R]->set(engine2Combustion ? ON : OFF);

  // Resetting Engine Timers
  simData.engineTimer[L]->set(0);
  simData.engineTimer[R]->set(0);

  initializeFuelTanks(timeStamp, tickCounter);
  simData.trRestored->set(simData.startState->get() == 2);

  // Initialize Pump State
  simData.fuelPumpState[L]->set(0);
  simData.fuelPumpState[R]->set(0);

  // Initialize Thrust Limits
  simData.thrustLimitIdle->set(0);
  simData.thrustLimitClimb->set(0);
  simData.thrustLimitFlex->set(0);
  simData.thrustLimitMct->set(0);
  simData.thrustLimitToga->set(0);
}

void EngineControl_A339X::initializeFuelTanks(FLOAT64 timeStamp, UINT64 tickCounter) {
  LOG_INFO("Fadec::EngineControl_A339X::initializeFuelTanks()");

#ifdef PROFILING
  ScopedTimer timer("Fadec::EngineControl_A339X::initializeFuelTanks()");
#endif
  const double fuelWeightGallon = simData.simVarsDataPtr->data().fuelWeightPerGallon;  // weight of gallon of jet A in lbs

  const double centerQuantity   = simData.simVarsDataPtr->data().fuelTankQuantityCenter;    // gal
  const double trimQuantity   = simData.simVarsDataPtr->data().fuelTankQuantityTrim;    // gal
  const double leftQuantity     = simData.simVarsDataPtr->data().fuelTankQuantityLeft;      // gal
  const double rightQuantity    = simData.simVarsDataPtr->data().fuelTankQuantityRight;     // gal
  const double leftAuxQuantity  = simData.simVarsDataPtr->data().fuelTankQuantityLeftAux;   // gal
  const double rightAuxQuantity = simData.simVarsDataPtr->data().fuelTankQuantityRightAux;  // gal

  // only loads saved fuel quantity on C/D spawn
  if (simData.startState->updateFromSim(timeStamp, tickCounter) == 2) {
    // Load fuel configuration from file
    fuelConfiguration.setConfigFilename(FILENAME_FADEC_CONF_DIRECTORY + atcId + FILENAME_FADEC_CONF_FILE_EXTENSION);
    fuelConfiguration.loadConfigurationFromIni();

    simData.fuelCenterPre->set(fuelConfiguration.getFuelCenter() * fuelWeightGallon);      // in Pounds
    simData.fuelTrimPre->set(fuelConfiguration.getFuelTrim() * fuelWeightGallon);      // in Pounds
    simData.fuelLeftPre->set(fuelConfiguration.getFuelLeft() * fuelWeightGallon);          // in Pounds
    simData.fuelRightPre->set(fuelConfiguration.getFuelRight() * fuelWeightGallon);        // in Pounds
    simData.fuelAuxLeftPre->set(fuelConfiguration.getFuelLeftAux() * fuelWeightGallon);    // in Pounds
    simData.fuelAuxRightPre->set(fuelConfiguration.getFuelRightAux() * fuelWeightGallon);  // in Pounds

    // set fuel levels from configuration to the sim
    simData.fuelFeedTankDataPtr->data().fuelLeftMain  = fuelConfiguration.getFuelLeft();
    simData.fuelFeedTankDataPtr->data().fuelRightMain = fuelConfiguration.getFuelRight();
    simData.fuelFeedTankDataPtr->writeDataToSim();
    simData.fuelCandAuxDataPtr->data().fuelCenter   = fuelConfiguration.getFuelCenter();
    simData.fuelCandAuxDataPtr->data().fuelTrim   = fuelConfiguration.getFuelTrim();
    simData.fuelCandAuxDataPtr->data().fuelLeftAux  = fuelConfiguration.getFuelLeftAux();
    simData.fuelCandAuxDataPtr->data().fuelRightAux = fuelConfiguration.getFuelRightAux();
    simData.fuelCandAuxDataPtr->writeDataToSim();
  }
  // on a non C/D spawn, set fuel levels from the sim
  else {
    simData.fuelCenterPre->set(centerQuantity * fuelWeightGallon);      // in Pounds
    simData.fuelTrimPre->set(trimQuantity * fuelWeightGallon);      // in Pounds
    simData.fuelLeftPre->set(leftQuantity * fuelWeightGallon);          // in Pounds
    simData.fuelRightPre->set(rightQuantity * fuelWeightGallon);        // in Pounds
    simData.fuelAuxLeftPre->set(leftAuxQuantity * fuelWeightGallon);    // in Pounds
    simData.fuelAuxRightPre->set(rightAuxQuantity * fuelWeightGallon);  // in Pounds
  }
}

double EngineControl_A339X::generateEngineImbalance() {
  // TODO: Improve by assigning an imbalance to each engine to avoid one engine always having the default values

  double imbalanceCode;

  // Be aware the encode8Int8ToDouble function only allows a 15bit value for the first parameter
  // and 7bit for the other 7 parameters

  // Decide Engine with imbalance
  const uint8_t engine = (rand() % 2) + 1;

  // Obtain EGT imbalance (Max 20 degree C)
  const uint8_t egtImbalance = (rand() % 20) + 1;

  // Obtain FF imbalance (Max 36 Kg/h)
  const uint8_t ffImbalance = (rand() % 36) + 1;

  // Obtain N3 imbalance (Max 0.3%)
  const uint8_t n3Imbalance = (rand() % 30) + 1;

  // Obtain Oil Qty imbalance (Max 2.0 qt)
  const uint8_t oilQtyImbalance = (rand() % 20) + 1;

  // Obtain Oil Pressure imbalance (Max 3.0 PSI)
  const uint8_t oilPressureImbalance = (rand() % 30) + 1;

  // Obtain Oil Pressure Random Idle (-6 to +6 PSI)
  const uint8_t oilPressureIdle = (rand() % 12) + 1;

  // Obtain Oil Temperature (85 to 95 Celsius)
  const uint8_t oilTemperature = (rand() % 10) + 86;

  imbalanceCode = LVarEncoder::encode8Int8ToDouble(engine,                //
                                                   egtImbalance,          //
                                                   ffImbalance,           //
                                                   n3Imbalance,           //
                                                   oilQtyImbalance,       //
                                                   oilPressureImbalance,  //
                                                   oilPressureIdle,       //
                                                   oilTemperature         //
  );

  LOG_INFO("Fadec::EngineControl_A339X::generateEngineImbalance() - Values:\n Engine: " +
           std::to_string(LVarEncoder::extract8Int8FromDouble(imbalanceCode, 1)) + "\n" +
           "EGT Imbalance: " + std::to_string(LVarEncoder::extract8Int8FromDouble(imbalanceCode, 2)) + "\n" +
           "FF Imbalance: " + std::to_string(LVarEncoder::extract8Int8FromDouble(imbalanceCode, 3)) + "\n" +
           "N3 Imbalance: " + std::to_string(LVarEncoder::extract8Int8FromDouble(imbalanceCode, 4)) + "\n" +
           "Oil Quantity Imbalance: " + std::to_string(LVarEncoder::extract8Int8FromDouble(imbalanceCode, 5)) + "\n" +
           "Oil Pressure Imbalance: " + std::to_string(LVarEncoder::extract8Int8FromDouble(imbalanceCode, 6)) + "\n" +
           "Oil Pressure Idle: " + std::to_string(LVarEncoder::extract8Int8FromDouble(imbalanceCode, 7)) + "\n" +
           "Oil Temperature Max: " + std::to_string(LVarEncoder::extract8Int8FromDouble(imbalanceCode, 8)));

  return imbalanceCode;
}

double EngineControl_A339X::imbalanceExtractor(double imbalanceCode, int parameter) {
  return LVarEncoder::extract8Int8FromDouble(imbalanceCode, parameter);
}

void EngineControl_A339X::generateIdleParameters(double pressAltitude, double mach, double ambientTemp, double ambientPressure) {
  const double idleCN1 = Table1502_A339X::iCN1(pressAltitude, mach, ambientTemp);
  const double idleN1  = idleCN1 * sqrt(EngineRatios::theta2(0, ambientTemp));
  const double idleN3  = Table1502_A339X::iCN2(pressAltitude, mach) * sqrt(EngineRatios::theta(ambientTemp));
  const double idleCFF = Polynomial_A339X::correctedFuelFlow(idleCN1, 0, pressAltitude);  // lbs/hr
  const double idleFF =
      idleCFF * Fadec::LBS_TO_KGS * EngineRatios::delta2(0, ambientPressure) * sqrt(EngineRatios::theta2(0, ambientTemp));  // Kg/hr
  const double idleEGT = Polynomial_A339X::correctedEGT(idleCN1, idleCFF, 0, pressAltitude) * EngineRatios::theta2(0, ambientTemp);

  simData.engineIdleN1->set(idleN1);
  simData.engineIdleN3->set(idleN3);
  simData.engineIdleFF->set(idleFF);
  simData.engineIdleEGT->set(idleEGT);
}

EngineControl_A339X::EngineState EngineControl_A339X::engineStateMachine(int    engine,                  //
                                                                         double engineIgniter,           //
                                                                         bool   engineStarter,           //
                                                                         bool   engineStarterTurnedOff,  //
                                                                         bool   engineMasterTurnedOn,    //
                                                                         bool   engineMasterTurnedOff,   //
                                                                         double simN3,                   //
                                                                         double idleN3,                  //
                                                                         double ambientTemperature) {    //
#ifdef PROFILING
  profilerEngineStateMachine.start();
#endif

  const int engineIdx = engine - 1;

  bool resetTimer = false;

  EngineState engineState = static_cast<EngineState>(simData.engineState[engineIdx]->get());

  // Current State: OFF
  if (engineState == OFF) {
    if (engineIgniter == 1 && engineStarter && simN3 > 20 && simData.simVarsDataPtr->data().combustion[engineIdx]) {
      engineState = ON;
    } else if (engineIgniter == 2 && engineMasterTurnedOn) {
      engineState = STARTING;
    } else {
      engineState = OFF;
    }
  }
  // Current State: ON
  else if (engineState == ON) {
    if (engineStarter && (simData.simVarsDataPtr->data().combustion[engineIdx] || simN3 > 50)) {
      engineState = ON;
    } else {
      engineState = SHUTTING;
    }
  }
  // Current State: Starting.
  else if (engineState == STARTING) {
    if (engineStarter && simData.simVarsDataPtr->data().combustion[engineIdx] && simN3 >= (idleN3 - 0.1)) {
      engineState = ON;
      resetTimer  = true;
    } else if (engineStarterTurnedOff || engineMasterTurnedOff) {
      engineState = SHUTTING;
      resetTimer  = true;
    } else {
      engineState = STARTING;
    }
  }
  // Current State: Re-Starting.
  else if (engineState == RESTARTING) {
    if (engineStarter && simData.simVarsDataPtr->data().combustion[engineIdx] && simN3 >= (idleN3 - 0.1)) {
      engineState = ON;
      resetTimer  = true;
    } else if (engineStarterTurnedOff || engineMasterTurnedOff) {
      engineState = SHUTTING;
      resetTimer  = true;
    } else {
      engineState = RESTARTING;
    }
  }
  // Current State: Shutting
  else if (engineState == SHUTTING) {
    if (engineIgniter == 2 && engineMasterTurnedOn) {
      engineState = RESTARTING;
      resetTimer  = true;
    } else if (!engineStarter && simN3 < 0.05 && simData.engineEgt[engineIdx]->get() <= ambientTemperature) {
      engineState = OFF;
      resetTimer  = true;
    } else if (engineStarter && simN3 > 50) {
      engineState = RESTARTING;
      resetTimer  = true;
    } else {
      engineState = SHUTTING;
    }
  }

  simData.engineState[engineIdx]->set(engineState);
  if (resetTimer) {
    simData.engineTimer[engineIdx]->set(0);
  }

  return engineState;

#ifdef PROFILING
  profilerEngineStateMachine.stop();
  if (msfsHandlerPtr->getTickCounter() % 100 == 0) {
    profilerEngineStateMachine.print();
  }
#endif
}

void EngineControl_A339X::engineStartProcedure(int                     engine,
                                               EngineState             engineState,
                                               double                  imbalance,
                                               double                  deltaTime,
                                               [[maybe_unused]] double engineTimer,
                                               double                  simN3,
                                               [[maybe_unused]] double pressureAltitude,
                                               double                  ambientTemperature) {
#ifdef PROFILING
  profilerEngineStartProcedure.start();
#endif

  const int engineIdx = engine - 1;

  const double idleN1  = simData.engineIdleN1->get();
  const double idleN3  = simData.engineIdleN3->get();
  const double idleFF  = simData.engineIdleFF->get();
  const double idleEGT = simData.engineIdleEGT->get();

  // Check which engine is imbalanced and set the imbalance parameters
  double n3Imbalance      = 0;
  double ffImbalance      = 0;
  double egtImbalance     = 0;
  double engineImbalanced = imbalanceExtractor(imbalance, 1);
  if (engineImbalanced == engine) {
    n3Imbalance  = imbalanceExtractor(imbalance, 4) / 100;
    ffImbalance  = imbalanceExtractor(imbalance, 3);
    egtImbalance = imbalanceExtractor(imbalance, 2);
  }

  // Quick Start for expedited engine start for Aircraft Presets
  if (simData.aircraftPresetQuickMode->getAsBool() && startIgnition[engineIdx].fault == StartIgnition_A339X::None && simData.correctedN2DataPtr[engineIdx]->data().correctedN2 < idleN3) {
    LOG_INFO("Fadec::EngineControl_A339X::engineStartProcedure() - Quick Start");
    simN3                                                     = idleN3;
    simData.correctedN2DataPtr[engineIdx]->data().correctedN2 = idleN3;
    simData.correctedN2DataPtr[engineIdx]->writeDataToSim();
    simData.correctedN1DataPtr[engineIdx]->data().correctedN1 = idleN1;
    simData.correctedN1DataPtr[engineIdx]->writeDataToSim();
    simData.engineN1[engineIdx]->set(idleN1);
    simData.engineN2[engineIdx]->set(idleN3 + 0.7);
    simData.engineN3[engineIdx]->set(idleN3);
    simData.engineFF[engineIdx]->set(idleFF);
    simData.engineEgt[engineIdx]->set(idleEGT);
    simData.engineState[engineIdx]->set(ON);
    return;
  }

  const double preN3Fbw       = simData.engineN3[engineIdx]->get();
  const double preEgtFbw      = simData.engineEgt[engineIdx]->get();
  const double newN3Fbw       = Polynomial_A339X::startN2(simN3, preN3Fbw, idleN3 - n3Imbalance);
  const double startN1Fbw     = Polynomial_A339X::startN1(newN3Fbw, idleN3 - n3Imbalance, idleN1);
  const double startFfFbw     = Polynomial_A339X::startFF(newN3Fbw, idleN3 - n3Imbalance, idleFF - ffImbalance);
  const double startEgtFbw    = Polynomial_A339X::startEGT(newN3Fbw, idleN3 - n3Imbalance, ambientTemperature, idleEGT - egtImbalance);
  const double shutdownEgtFbw = Polynomial_A339X::shutdownEGT(preEgtFbw, ambientTemperature, deltaTime);

  simData.engineN3[engineIdx]->set(newN3Fbw);
  simData.engineN2[engineIdx]->set(newN3Fbw + 0.7);
  simData.engineN1[engineIdx]->set(startN1Fbw);
  simData.engineFF[engineIdx]->set(startFfFbw);

  if (engineState == RESTARTING) {
    if ((std::abs)(startEgtFbw - preEgtFbw) <= 1.5) {
      simData.engineEgt[engineIdx]->set(startEgtFbw);
      simData.engineState[engineIdx]->set(STARTING);
    } else if (startEgtFbw > preEgtFbw) {
      simData.engineEgt[engineIdx]->set(preEgtFbw + (0.75 * deltaTime * (idleN3 - newN3Fbw)));
    } else {
      simData.engineEgt[engineIdx]->set(shutdownEgtFbw);
    }
  } else {
    simData.engineEgt[engineIdx]->set(startEgtFbw);
  }

  simData.oilTempDataPtr[engineIdx]->data().oilTemp = Polynomial_A339X::startOilTemp(newN3Fbw, idleN3, ambientTemperature);
  simData.oilTempDataPtr[engineIdx]->writeDataToSim();

#ifdef PROFILING
  profilerEngineStartProcedure.stop();
  if (msfsHandlerPtr->getTickCounter() % 100 == 0) {
    profilerEngineStartProcedure.print();
  }
#endif
}

void EngineControl_A339X::engineShutdownProcedure(int    engine,              //
                                                  double ambientTemperature,  //
                                                  double simN1,               //
                                                  double deltaTime,           //
                                                  double engineTimer) {       //
#ifdef PROFILING
  profilerEngineShutdownProcedure.start();
#endif

  const int engineIdx = engine - 1;

  // Quick Shutdown for expedited engine shutdown for Aircraft Presets
  if (simData.aircraftPresetQuickMode->getAsBool() && simData.correctedN2DataPtr[engineIdx]->data().correctedN2 > 0.0) {
    LOG_INFO("Fadec::EngineControl_A339X::engineShutdownProcedure() - Quick Shutdown");
    simData.correctedN2DataPtr[engineIdx]->data().correctedN2 = 0;
    simData.correctedN2DataPtr[engineIdx]->writeDataToSim();
    simData.correctedN1DataPtr[engineIdx]->data().correctedN1 = 0;
    simData.correctedN1DataPtr[engineIdx]->writeDataToSim();
    simData.engineN1[engineIdx]->set(0);
    simData.engineN2[engineIdx]->set(0);
    simData.engineN3[engineIdx]->set(0);
    simData.engineFF[engineIdx]->set(0);
    simData.engineEgt[engineIdx]->set(ambientTemperature);
    simData.engineTimer[engineIdx]->set(2.0);  // to skip the delay further down
    return;
  }

  if (engineTimer < 1.8) {
    simData.engineTimer[engineIdx]->set(engineTimer + deltaTime);
  } else {
    const double preN1Fbw  = simData.engineN1[engineIdx]->get();
    const double preN3Fbw  = simData.engineN3[engineIdx]->get();
    const double preEgtFbw = simData.engineEgt[engineIdx]->get();

    double newN1Fbw = Polynomial_A339X::shutdownN1(preN1Fbw, deltaTime);
    if (simN1 < 5 && simN1 > newN1Fbw) {  // Takes care of windmilling
      newN1Fbw = simN1;
    }
    const double newN3Fbw  = Polynomial_A339X::shutdownN2(preN3Fbw, deltaTime);
    const double newEgtFbw = Polynomial_A339X::shutdownEGT(preEgtFbw, ambientTemperature, deltaTime);

    simData.engineN1[engineIdx]->set(newN1Fbw);
    simData.engineN2[engineIdx]->set(newN3Fbw + 0.7);
    simData.engineN3[engineIdx]->set(newN3Fbw);
    simData.engineEgt[engineIdx]->set(newEgtFbw);
  }

#ifdef PROFILING
  profilerEngineShutdownProcedure.stop();
  if (msfsHandlerPtr->getTickCounter() % 100 == 0) {
    profilerEngineShutdownProcedure.print();
  }
#endif
}

double EngineControl_A339X::updateFF(int    engine,
                                     double imbalance,
                                     double simCN1,
                                     double mach,
                                     double pressureAltitude,
                                     double ambientTemperature,
                                     double ambientPressure) {
#ifdef PROFILING
  profilerUpdateFF.start();
#endif

  const double correctedFuelFlow = Polynomial_A339X::correctedFuelFlow(simCN1, mach, pressureAltitude);  // in lbs/hr.

  // Check which engine is imbalanced and set the imbalance parameter
  const double engineImbalanced = imbalanceExtractor(imbalance, 1);
  double       ffImbalance      = 0;
  if (engineImbalanced == engine && correctedFuelFlow >= 1) {
    ffImbalance = imbalanceExtractor(imbalance, 3);
  }

  // Checking Fuel Logic and final Fuel Flow
  double outFlow = 0;
  if (correctedFuelFlow >= 1) {
    outFlow = std::max(0.0,                                                                                  //
                       (correctedFuelFlow * Fadec::LBS_TO_KGS * EngineRatios::delta2(mach, ambientPressure)  //
                        * (std::sqrt)(EngineRatios::theta2(mach, ambientTemperature)))                       //
                           - ffImbalance);                                                                   //
  }
  simData.engineFF[engine - 1]->set(outFlow);

#ifdef PROFILING
  profilerUpdateFF.stop();
  if (msfsHandlerPtr->getTickCounter() % 100 == 0) {
    profilerUpdateFF.print();
  }
#endif

  return correctedFuelFlow;
}

void EngineControl_A339X::updatePrimaryParameters(int engine, double imbalance, double simN1, double simN3) {
#ifdef PROFILING
  profilerUpdatePrimaryParameters.start();
#endif

  const int engineIdx = engine - 1;

  // Check which engine is imbalanced and set the imbalance parameter
  const double engineImbalanced = imbalanceExtractor(imbalance, 1);
  double       n3Imbalance      = 0;
  if (engineImbalanced == engine) {
    n3Imbalance = imbalanceExtractor(imbalance, 4) / 100;
  }
  simData.engineN1[engineIdx]->set(simN1);
  simData.engineN2[engineIdx]->set((std::max)(0.0, simN3 - n3Imbalance));
  simData.engineN3[engineIdx]->set(simN3);

#ifdef PROFILING
  profilerUpdatePrimaryParameters.stop();
  if (msfsHandlerPtr->getTickCounter() % 100 == 0) {
    profilerUpdatePrimaryParameters.print();
  }
#endif
}

void EngineControl_A339X::updateEGT(int         engine,
                                    double      imbalance,
                                    double      deltaTime,
                                    double      simOnGround,
                                    EngineState engineState,
                                    double      simCN1,
                                    double      customFuelFlow,
                                    double      mach,
                                    double      pressureAltitude,
                                    double      ambientTemperature) {
#ifdef PROFILING
  profilerUpdateEGT.start();
#endif

  const int engineIdx = engine - 1;

  if (simOnGround == 1 && engineState == OFF) {
    simData.engineEgt[engineIdx]->set(ambientTemperature);
  } else {
    // Check which engine is imbalanced and set the imbalance parameter
    const double engineImbalanced = imbalanceExtractor(imbalance, 1);
    double       egtImbalance     = 0;
    if (engineImbalanced == engine) {
      egtImbalance = imbalanceExtractor(imbalance, 2);
    }
    const double correctedEGT      = Polynomial_A339X::correctedEGT(simCN1, customFuelFlow, mach, pressureAltitude);
    const double egtFbwPreviousEng = simData.engineEgt[engineIdx]->get();
    double       egtFbwActualEng   = (correctedEGT * EngineRatios::theta2(mach, ambientTemperature)) - egtImbalance;
    egtFbwActualEng                = egtFbwActualEng + (egtFbwPreviousEng - egtFbwActualEng) * (std::exp)(-0.1 * deltaTime);
    simData.engineEgt[engineIdx]->set(egtFbwActualEng);
  }

#ifdef PROFILING
  profilerUpdateEGT.stop();
  if (msfsHandlerPtr->getTickCounter() % 100 == 0) {
    profilerUpdateEGT.print();
  }
#endif
}

void EngineControl_A339X::updateFuel(double deltaTimeSeconds) {
#ifdef PROFILING
  profilerUpdateFuel.start();
#endif

  bool uiFuelTamper = false;

  const double pumpStateLeft           = simData.fuelPumpState[L]->get();
  const double pumpStateRight          = simData.fuelPumpState[R]->get();
  const double engine1PreFF = simData.enginePreFF[L]->get();
  const double engine2PreFF = simData.enginePreFF[R]->get();

  const double engine1FF = simData.engineFF[L]->get();
  const double engine2FF = simData.engineFF[R]->get();

  /// weight of one gallon of fuel in pounds
  const double weightLbsPerGallon = simData.simVarsDataPtr->data().fuelWeightPerGallon;

  double fuelLeftPre     = simData.fuelLeftPre->get();
  double fuelRightPre    = simData.fuelRightPre->get();
  double fuelAuxLeftPre  = simData.fuelAuxLeftPre->get();
  double fuelAuxRightPre = simData.fuelAuxRightPre->get();
  double fuelCenterPre   = simData.fuelCenterPre->get();
  double fuelTrimPre   = simData.fuelTrimPre->get();

  const double leftQuantity     = simData.simVarsDataPtr->data().fuelTankQuantityLeft * weightLbsPerGallon;      // Pounds
  const double rightQuantity    = simData.simVarsDataPtr->data().fuelTankQuantityRight * weightLbsPerGallon;     // Pounds
  const double leftAuxQuantity  = simData.simVarsDataPtr->data().fuelTankQuantityLeftAux * weightLbsPerGallon;   // Pounds
  const double rightAuxQuantity = simData.simVarsDataPtr->data().fuelTankQuantityRightAux * weightLbsPerGallon;  // Pounds
  const double centerQuantity   = simData.simVarsDataPtr->data().fuelTankQuantityCenter * weightLbsPerGallon;    // Pounds
  const double trimQuantity   = simData.simVarsDataPtr->data().fuelTankQuantityTrim * weightLbsPerGallon;    // Pounds

  const double fuelTotalActual = leftQuantity + rightQuantity + leftAuxQuantity + rightAuxQuantity + centerQuantity + trimQuantity;    // Pounds
  const double fuelTotalPre    = fuelLeftPre + fuelRightPre + fuelAuxLeftPre + fuelAuxRightPre + fuelCenterPre + fuelTrimPre;         // Pounds

  const EngineState engine1State = static_cast<EngineState>(simData.engineState[L]->get());
  const EngineState engine2State = static_cast<EngineState>(simData.engineState[R]->get());

  const double xFeedValve  = simData.simVarsDataPtr->data().xFeedValve;
  const double apuNpercent = simData.apuRpmPercent->get();

  auto& inner = simData.innerFuel;

  /// Delta time for this update in hours
  const double deltaTimeHours = deltaTimeSeconds / 3600;

  // Pump State Logic for Left Wing
  // TODO: unclear why a timer is used here
  const double time        = msfsHandlerPtr->getSimulationTime();
  const double elapsedLeft = time - pumpStateLeftTimeStamp;
  if (pumpStateLeft == 0 && elapsedLeft >= 1.0) {
    if (fuelLeftPre - leftQuantity > 0 && leftQuantity == 0) {
      pumpStateLeftTimeStamp = time;
      simData.fuelPumpState[L]->set(1);
    } else if (fuelLeftPre == 0 && leftQuantity - fuelLeftPre > 0) {
      pumpStateLeftTimeStamp = time;
      simData.fuelPumpState[L]->set(2);
    } else {
      simData.fuelPumpState[L]->set(0);
    }
  } else if (pumpStateLeft == 1 && elapsedLeft >= 2.1) {
    pumpStateLeftTimeStamp = time;
    simData.fuelPumpState[L]->set(0);
  } else if (pumpStateLeft == 2 && elapsedLeft >= 2.7) {
    pumpStateLeftTimeStamp = time;
    simData.fuelPumpState[L]->set(0);
  }

  // Pump State Logic for Right Wing
  // TODO: unclear why a timer is used here
  const double elapsedRight = time - pumpStateRightTimeStamp;
  if (pumpStateRight == 0 && (elapsedRight >= 1.0)) {
    if (fuelRightPre - rightQuantity > 0 && rightQuantity == 0) {
      pumpStateRightTimeStamp = time;
      simData.fuelPumpState[R]->set(1);
    } else if (fuelRightPre == 0 && rightQuantity - fuelRightPre > 0) {
      pumpStateRightTimeStamp = time;
      simData.fuelPumpState[R]->set(2);
    } else {
      simData.fuelPumpState[R]->set(0);
    }
  } else if (pumpStateRight == 1 && elapsedRight >= 2.1) {
    pumpStateRightTimeStamp = time;
    simData.fuelPumpState[R]->set(0);
  } else if (pumpStateRight == 2 && elapsedRight >= 2.7) {
    pumpStateRightTimeStamp = time;
    simData.fuelPumpState[R]->set(0);
  }

  // Checking for in-game UI Fuel tampering
  const bool   isReadyVar          = msfsHandlerPtr->getAircraftIsReadyVar();
  const double refuelRate          = simData.refuelRate->get();
  const bool   refuelStartedByUser = simData.refuelStartedByUser->getAsBool();
  // The MCDU sends a batch every 150 ms. Measuring that batch over one FADEC frame
  // can reject legitimate Fast transfers, especially when wings and centre fill together.
  // The stop switch and the last batch of six MSFS writes can arrive on
  // adjacent frames. Read back through one MCDU interval before resuming
  // transfer and burn. Do not write old tank quantities over a late batch.
  const bool parked = msfsHandlerPtr->getSimOnGround() && engine1State == OFF && engine2State == OFF;
  if (!parked) refuelHandoverSeconds = 0.;
  else if (refuelStartedByUser) refuelHandoverSeconds = REFUEL_INTERVAL_SECONDS;
  const bool servicing = refuelStartedByUser || refuelHandoverSeconds > 0.;
  if (!refuelStartedByUser) refuelHandoverSeconds = std::max(0., refuelHandoverSeconds - deltaTimeSeconds);
  const double sampleTime = parked && servicing ? std::max(deltaTimeSeconds, REFUEL_INTERVAL_SECONDS) : deltaTimeSeconds;
  const double deltaFuelRate = (std::abs)(fuelTotalActual - fuelTotalPre) / (weightLbsPerGallon * sampleTime);
  if (isReadyVar && deltaFuelRate > FUEL_RATE_THRESHOLD && !(refuelStartedByUser && refuelRate >= 2)) {
    uiFuelTamper = true;
  }

  const FLOAT64 aircraftDevelopmentStateVar = msfsHandlerPtr->getAircraftDevelopmentStateVar();

  simData.trimFwdFlow->set(0);
  simData.trL->set(0);
  simData.trR->set(0);
  simData.trCL->set(0);
  simData.trCR->set(0);
  simData.trMode->set(0);
  simData.trPump->set(0);
  simData.trFault->set(0);
  const auto& v = simData.simVarsDataPtr->data();
  const double kg = 1.0 / Fadec::KGS_TO_LBS;
  const bool simulate = isReadyVar && !uiFuelTamper && weightLbsPerGallon > 0 &&
                        deltaTimeSeconds > 0 && msfsHandlerPtr->getPauseState() == 0;
  // Keep the refuel command separate from its actuator readback. A
  // blocked service must never write through a closed inlet.
  const TrimControl::Valves valves{
      static_cast<unsigned>(simData.refuelShut->getAsInt64()),
      static_cast<unsigned>(simData.refuelOpen->getAsInt64()),
      simData.trimIsoShut->getAsBool(), simData.trimIsoOpen->getAsBool()};
  const unsigned request = refuelStartedByUser && refuelRate < 2
      ? static_cast<unsigned>(simData.refuelCommand->getAsInt64()) & 63u : 0u;
  const bool isolated = simData.trIsol->getAsBool();
  const unsigned allowed = isolated ? request & ~TrimControl::Valves::trimBit : request;
  const unsigned position = valves.position(allowed);
  simData.refuelPosition->set(position);
  bool isoCommand = false;
  bool inletCommand = (allowed & TrimControl::Valves::trimBit) != 0;

  WingControl::Inputs inputs{};
  inputs.refuelling = servicing;
  inputs.dt = simulate ? deltaTimeSeconds : 0.;
  inputs.kgPerGal = weightLbsPerGallon * kg;
  inputs.center = (servicing ? centerQuantity : fuelCenterPre) * kg;
  inputs.ctrManual = simData.ctrManual->getAsBool();
  inputs.outerManual = simData.trOuter->getAsBool();
  inputs.autoFailed = simData.autoFailed->getAsBool();
  inputs.trimPipeOpen = simData.pipeOpen->getAsBool();
  inputs.cold = simData.trLowTemp->getAsBool();
  // The native bus can stay alive at a cold gate. Use 235VU's actual AC distribution.
  const bool wingAC = simData.trimAC->getAsBool() || simData.wingAC2->getAsBool();
  // DSC-28-10-50. Transfer the emergency feed if L2 fails or is deselected.
  const bool emergencyFeed = !wingAC && simData.emergencyFuelSupply->getAsBool();
  const int emergencyPump = inner.emergencySource(emergencyFeed, v.mainSelected[2] > 0.,
      simData.pumpFailed[2]->getAsBool(), simData.wingControl.state[0].delay[1] >= 1.);
  simData.emergencyPump->set(emergencyFeed && v.mainSelected[emergencyPump] > 0. &&
      !simData.pumpFailed[emergencyPump]->getAsBool() ? emergencyPump - 1 : 0);
  auto motor = [&](int n, double active) {
    return WingControl::Pump{(wingAC || (n == emergencyPump && emergencyFeed)) && active > 0., simData.pumpFailed[n]->getAsBool(), v.pumpPressure[n]};
  };
  for (int i = 0; i < 2; ++i) {
    auto& w = inputs.wing[i];
    w.inner = (i == 0 ? fuelLeftPre : fuelRightPre) * kg;
    w.outer = (i == 0 ? fuelAuxLeftPre : fuelAuxRightPre) * kg;
    if (servicing) {
      w.inner = (i == 0 ? leftQuantity : rightQuantity) * kg;
      w.outer = (i == 0 ? leftAuxQuantity : rightAuxQuantity) * kg;
    }
    auto& pool = inner.side[i];
    pool.sync(w.inner, simData.splitShut[i]->getAsBool());
    w.frontDry = pool.mains(w.inner) <= 1e-6;
    w.aftDry = pool.backup(w.inner) <= 1e-6;
    simData.frontKg[i]->set(pool.front(w.inner));
    simData.aftKg[i]->set(pool.aft);
    simData.engineDraw[i]->set(0.);
    if (servicing) inner.blocked[i] = false;
    w.selected[0] = v.mainSelected[i] > 0.;
    w.selected[1] = v.mainSelected[i+2] > 0.;
    w.main[0] = motor(i, v.fuelPump1[i]);
    w.main[1] = motor(i+2, v.fuelPump2[i]);
    w.standby = motor(i+4, v.standbyActive[i]);
    w.ctr = motor(i+6, v.ctrActive[i]);
    w.ctr.pressureFailure = (simData.ctrPressureLoss->getAsInt64() & (1 << i)) != 0;
    w.ctrSelected = v.xfrValveCenterOpen[i] > 0.;
    w.standbyOff = simData.standbyOff[i]->getAsBool();
    w.inletShut = simData.inletShut[i]->getAsBool();
    w.inletOpen = simData.inletOpen[i]->getAsBool();
    w.outerShut = simData.outerShut[i]->getAsBool();
    w.outerInletOpen = simData.outerOpen[i]->getAsBool();
    w.dry = simData.drySensor[i]->getAsBool();
  }
  if (!wingAC) {
    // Neither normal bus available. Keep the mechanical selections for repowering.
    for (auto& side : inputs.wing) {
      side.ctrSelected = false;
      side.standbyOff = true;
      side.selected[0] = false;
      side.selected[1] = side.selected[1] && emergencyFeed && (&side == &inputs.wing[emergencyPump-2]);
    }
  }
  const auto wing = simData.wingControl.step(inputs);
  auto indicate = [&](int n, WingControl::Status pump) {
    simData.pumpSymbol[n]->set(pump.symbol);
    simData.pumpFault[n]->set(pump.fault);
    if (n >= 4) simData.pumpRun[n-4]->set(wingAC && pump.run && !simData.pumpFailed[n]->getAsBool());
  };
  for (int i = 0; i < 2; ++i) {
    const auto& d = wing.side[i];
    indicate(i, d.main[0]);
    indicate(i+2, d.main[1]);
    indicate(i+4, d.standby);
    indicate(i+6, d.ctr);
    simData.innerLow[i]->set(d.low);
    simData.innerValve[i]->set(d.inlet);
    simData.outerValve[i]->set(d.outerValve);
    simData.outerGPS[i]->set(simulate ? (d.gravity-d.toOuter)/(inputs.kgPerGal * inputs.dt) : 0.);
  }
  simData.ctrDelivery->set((wing.side[0].ctrPressure ? 1 : 0) | (wing.side[1].ctrPressure ? 2 : 0));
  simData.centerFault->set(wing.ctrFault);
  simData.outerFault->set(wing.outerFault);
  simData.outerDone->set(wing.transferred);

  const bool ground = msfsHandlerPtr->getSimOnGround();
  const bool apuCommand = !simData.apuFire->getAsBool() &&
      ((simData.apuMaster->getAsBool() && simData.apuEcb->get() > 0.) || apuNpercent > 7.);
  simData.apuLp->set(apuCommand);
  auto apuFeed = [&](double transfer, double trim, double collector) {
    const auto feed = inner.apuFeed(inputs.dt, ground, apuCommand, v.pressureAltitude, transfer,
        servicing && (position & allowed & TrimControl::Valves::trimBit), trim,
        inner.side[L].mains(collector), isolated, simData.apuFwdFailed->getAsBool(),
        simData.apuAftFailed->getAsBool(), v.apuValvePosition >= .99);
    simData.apuForward->set(feed.source == InnerFuel::Collector);
    simData.apuIsol->set(feed.source == InnerFuel::Collector);
    simData.apuAft->set(feed.aft() && feed.running);
    simData.apuTrim->set(feed.source == InnerFuel::Trim && feed.available);
    simData.apuPipe->set(feed.source == InnerFuel::Pipe && feed.available);
    simData.apuSupply->set(!apuCommand ? 0 : feed.available ? static_cast<int>(feed.source) : -1);
    return feed;
  };

  if (uiFuelTamper && aircraftDevelopmentStateVar == 0) {
    simData.fuelLeftPre->set(fuelLeftPre);          // in Pounds
    simData.fuelRightPre->set(fuelRightPre);        // in Pounds
    simData.fuelAuxLeftPre->set(fuelAuxLeftPre);    // in Pounds
    simData.fuelAuxRightPre->set(fuelAuxRightPre);  // in Pounds
    simData.fuelCenterPre->set(fuelCenterPre);      // in Pounds
    simData.fuelTrimPre->set(fuelTrimPre);      // in Pounds

    simData.fuelFeedTankDataPtr->data().fuelLeftMain  = (fuelLeftPre / weightLbsPerGallon);
    simData.fuelFeedTankDataPtr->data().fuelRightMain = (fuelRightPre / weightLbsPerGallon);
    simData.fuelFeedTankDataPtr->writeDataToSim();

    simData.fuelCandAuxDataPtr->data().fuelCenter   = (fuelCenterPre / weightLbsPerGallon);
    simData.fuelCandAuxDataPtr->data().fuelTrim   = (fuelTrimPre / weightLbsPerGallon);
    simData.fuelCandAuxDataPtr->data().fuelLeftAux  = (fuelAuxLeftPre / weightLbsPerGallon);
    simData.fuelCandAuxDataPtr->data().fuelRightAux = (fuelAuxRightPre / weightLbsPerGallon);
    simData.fuelCandAuxDataPtr->writeDataToSim();

  }
  // Detects refueling from the EFB
  else if (!uiFuelTamper && servicing) {
    // The refuel controller owns quantities until handover. Never write a second tank set.
    if (simulate) apuFeed(0., trimQuantity * kg, leftQuantity * kg);
    simData.fuelLeftPre->set(leftQuantity);          // in Pounds
    simData.fuelRightPre->set(rightQuantity);        // in Pounds
    simData.fuelAuxLeftPre->set(leftAuxQuantity);    // in Pounds
    simData.fuelAuxRightPre->set(rightAuxQuantity);  // in Pounds
    simData.fuelCenterPre->set(centerQuantity);      // in Pounds
    simData.fuelTrimPre->set(trimQuantity);      // in Pounds
  } else {
    if (uiFuelTamper == 1) {
      fuelLeftPre     = leftQuantity;      // Pounds
      fuelRightPre    = rightQuantity;     // Pounds
      fuelAuxLeftPre  = leftAuxQuantity;   // Pounds
      fuelAuxRightPre = rightAuxQuantity;  // Pounds
      fuelCenterPre   = centerQuantity;    // Pounds
      fuelTrimPre   = trimQuantity;    // Pounds
    }
    //-----------------------------------------------------------
    // Integrate engine demand independently from the quantity in its own wing.
    const double hours = simulate && aircraftDevelopmentStateVar != 2 ? deltaTimeHours : 0.;
    const double demand[] = {std::max(0., (engine1FF + engine1PreFF) * hours * .5),
                             std::max(0., (engine2FF + engine2PreFF) * hours * .5)};
    const double initial[] = {std::max(0., fuelLeftPre * kg), std::max(0., fuelRightPre * kg)};
    InnerFuel::Supply supply[2]{};
    for (int i=0; i<2; ++i) {
      inner.side[i].sync(initial[i], simData.splitShut[i]->getAsBool());
      supply[i] = {wing.side[i].mainCount, wing.side[i].standbyFeed};
    }
    auto burn = inner.burn(initial, demand, supply, xFeedValve >= .99);
    for (int i=0; i<2; ++i) {
      simData.engineDraw[i]->set(initial[i] - burn.remaining[i]);
      simData.engineFuelUsed[i]->set(simData.engineFuelUsed[i]->get() + burn.used[i]);
    }
    double fuelLeft = burn.remaining[L] / kg;
    double fuelRight = burn.remaining[R] / kg;
    const auto& left = wing.side[L];
    const auto& right = wing.side[R];
    for (int i=0; i<2; ++i) {
      const auto& d=wing.side[i];
      inner.side[i].receive(d.fromCenter - d.toOuter + d.gravity);
    }
    const double xfrCenterToLeft = (left.fromCenter - left.toOuter) / kg;
    const double xfrCenterToRight = (right.fromCenter - right.toOuter) / kg;
    fuelLeft += xfrCenterToLeft + left.gravity / kg;
    fuelRight += xfrCenterToRight + right.gravity / kg;
    fuelCenterPre = std::max(0., fuelCenterPre - wing.used() / kg);
    fuelAuxLeftPre = std::max(0., fuelAuxLeftPre + (left.toOuter - left.gravity) / kg);
    fuelAuxRightPre = std::max(0., fuelAuxRightPre + (right.toOuter - right.gravity) / kg);

    // Setting new pre-cycle conditions
    simData.enginePreFF[L]->set(engine1FF);
    simData.enginePreFF[R]->set(engine2FF);

    // Apply each transfer only once, then settle the separate APU demand.
    if (simulate) {
      const double gps = 1.0 / (weightLbsPerGallon * deltaTimeSeconds);
      simData.trCL->set(std::max(0.,xfrCenterToLeft * gps));
      simData.trCR->set(std::max(0.,xfrCenterToRight * gps));
      const bool ac = simData.trimAC->getAsBool();
      auto flow = simData.trimControl.step({
          deltaTimeSeconds, v.pressureAltitude, v.cgPercent, v.grossPounds * kg, simData.trPitch->get(),
          simData.trMinutes->get(), weightLbsPerGallon * kg, fuelCenterPre * kg,
          fuelLeft * kg, fuelRight * kg, fuelTrimPre * kg, !!msfsHandlerPtr->getSimOnGround(),
          simData.trClean->getAsBool(), simData.trimManualFwd->getAsBool(), simData.trIsol->getAsBool(),
          ac, simData.trEmergency->getAsBool(), simData.trFailed->getAsBool(),
          inputs.ctrManual || inputs.outerManual || wing.used() > 0.,
          left.feed, right.feed,
          left.ctrPressure || right.ctrPressure,
          false, simData.trDegraded->getAsBool() || !simData.trZfw->getAsBool(), valves, v.speedbrake > .1});
      simData.trExcess->set(flow.excess);
      simData.trLimit->set(flow.limit);
      simData.trCaution->set(flow.caution);
      isoCommand = flow.isoCommand;
      inletCommand |= flow.inletCommand;
      simData.trTarget->set(flow.target);
      simData.trMode->set(flow.mode);
      simData.trPump->set(flow.pump);
      simData.trFault->set(flow.fault || simData.trLowTemp->getAsBool());
      auto settle = [&](int i, double& transfer, double& pounds) {
        double mass = pounds * kg;
        if (transfer < 0.) {
          transfer = -inner.side[i].draw(mass, -transfer, supply[i].mains, supply[i].standby);
        } else {
          mass += transfer;
          inner.side[i].receive(transfer);
        }
        pounds = mass / kg;
      };
      settle(L,flow.left,fuelLeft);
      settle(R,flow.right,fuelRight);
      double remainingTrim = std::max(0.,fuelTrimPre * kg - flow.moved());
      double collector = fuelLeft * kg;
      const auto feed = apuFeed(flow.moved(), remainingTrim, collector);
      // Line 18 is the native metering point. If the trim source is the only one wet,
      // MSFS cannot meter its flow through the left tank. Use the configured APU rate.
      const double gph = v.apuFuelConsumption > 0. ? v.apuFuelConsumption :
          (apuNpercent >= 95. && feed.aft() ? 55. : 0.);
      const double apuBurn = inner.apuDraw(feed, gph * inputs.kgPerGal * hours,
                                          -flow.moved(), remainingTrim, collector);
      fuelLeft = collector / kg;
      simData.apuUsed->set(inner.apuUsedKg);
      // Persist engine burn even when every transfer valve is closed and the APU is off.
      simData.fuelLeftPre->set(fuelLeft);
      simData.fuelRightPre->set(fuelRight);
      if (flow.moved()!=0 || wing.moved() || apuBurn>0.) {
        const double center = fuelCenterPre + flow.center / kg;
        const double trim = remainingTrim / kg;
        simData.fuelAuxLeftPre->set(fuelAuxLeftPre);
        simData.fuelAuxRightPre->set(fuelAuxRightPre);
        simData.fuelCenterPre->set(center);
        simData.fuelTrimPre->set(trim);
        auto& tanks = simData.fuelCandAuxDataPtr->data();
        tanks.fuelCenter = center / weightLbsPerGallon;
        tanks.fuelTrim = trim / weightLbsPerGallon;
        tanks.fuelLeftAux = fuelAuxLeftPre / weightLbsPerGallon;
        tanks.fuelRightAux = fuelAuxRightPre / weightLbsPerGallon;
        simData.fuelCandAuxDataPtr->writeDataToSim();
        simData.trimFwdFlow->set(flow.center / kg * gps);
        simData.trL->set(flow.left / kg * gps);
        simData.trR->set(flow.right / kg * gps);
      }
    }
    simData.fuelFeedTankDataPtr->data().fuelLeftMain  = (fuelLeft / weightLbsPerGallon);
    simData.fuelFeedTankDataPtr->data().fuelRightMain = (fuelRight / weightLbsPerGallon);
    simData.fuelFeedTankDataPtr->writeDataToSim();
  }

  //--------------------------------------------
  simData.trimIsoCmd->set(isoCommand);
  simData.trimInletCmd->set(inletCommand);
  simData.trimIsoPosition->set(valves.isolation(isoCommand));
  simData.trimInletPosition->set((valves.position(inletCommand ? TrimControl::Valves::trimBit : 0u)
                                  & TrimControl::Valves::trimBit) != 0);

  // Will save the current fuel quantities at a certain interval
  // if the simulation is ready
  // and the aircraft is on the ground and the engines are off/shutting down

  if (msfsHandlerPtr->getAircraftIsReadyVar() && msfsHandlerPtr->getSimOnGround() &&
      (msfsHandlerPtr->getSimulationTime() - lastFuelSaveTime) > FUEL_SAVE_INTERVAL &&
      (engine1State == OFF || engine1State == SHUTTING || engine2State == OFF || engine2State == SHUTTING)) {
    fuelConfiguration.setFuelLeft(simData.fuelLeftPre->get() / weightLbsPerGallon);
    fuelConfiguration.setFuelRight(simData.fuelRightPre->get() / weightLbsPerGallon);
    fuelConfiguration.setFuelCenter(simData.fuelCenterPre->get() / weightLbsPerGallon);
    fuelConfiguration.setFuelTrim(simData.fuelTrimPre->get() / weightLbsPerGallon);
    fuelConfiguration.setFuelLeftAux(simData.fuelAuxLeftPre->get() / weightLbsPerGallon);
    fuelConfiguration.setFuelRightAux(simData.fuelAuxRightPre->get() / weightLbsPerGallon);

    fuelConfiguration.saveConfigurationToIni();
    lastFuelSaveTime = msfsHandlerPtr->getSimulationTime();
  }

#ifdef PROFILING
  profilerUpdateFuel.stop();
  if (msfsHandlerPtr->getTickCounter() % 100 == 0) {
    profilerUpdateFuel.print();
  }
#endif
}

void EngineControl_A339X::updateThrustLimits(double                  simulationTime,
                                             double                  pressureAltitude,
                                             double                  ambientTemperature,
                                             double                  ambientPressure,
                                             double                  mach,
                                             [[maybe_unused]] double simN1highest,
                                             int                     packs,
                                             int                     nai,
                                             int                     wai) {
#ifdef PROFILING
  profilerUpdateThrustLimits.start();
#endif

  const double flexTemp        = simData.airlinerToFlexTemp->get();
  const double pressAltitude   = simData.simVarsDataPtr->data().pressureAltitude;
  const double thrustLimitType = simData.thrustLimitType->get();

  if (!isTransitionActive && thrustLimitType != 3 /* FLEX */) {
    latchedFlexTemperature = flexTemp;
  }

  double to      = 0;
  double ga      = 0;
  double toga    = 0;
  double clb     = 0;
  double mct     = 0;
  double flex_to = 0;
  double flex_ga = 0;
  double flex    = 0;

  // Write all N1 Limits
  to = ThrustLimits_A339X::limitN1(0, (std::min)(16600.0, pressAltitude), ambientTemperature, ambientPressure, 0, packs, nai, wai);
  ga = ThrustLimits_A339X::limitN1(1, (std::min)(16600.0, pressAltitude), ambientTemperature, ambientPressure, 0, packs, nai, wai);
  if (latchedFlexTemperature > 0) {
    flex_to = ThrustLimits_A339X::limitN1(0, (std::min)(16600.0, pressAltitude), ambientTemperature, ambientPressure,
                                          latchedFlexTemperature, packs, nai, wai);
    flex_ga = ThrustLimits_A339X::limitN1(1, (std::min)(16600.0, pressAltitude), ambientTemperature, ambientPressure,
                                          latchedFlexTemperature, packs, nai, wai);
  }
  clb = ThrustLimits_A339X::limitN1(2, pressAltitude, ambientTemperature, ambientPressure, 0, packs, nai, wai);
  mct = ThrustLimits_A339X::limitN1(3, pressAltitude, ambientTemperature, ambientPressure, 0, packs, nai, wai);

  // transition between TO and GA limit -----------------------------------------------------------------------------
  double machFactorLow = (std::max)(0.0, (std::min)(1.0, (mach - 0.04) / 0.04));
  toga                 = to + (ga - to) * machFactorLow;
  flex                 = flex_to + (flex_ga - flex_to) * machFactorLow;

  // adaption of CLB due to FLX limit if necessary ------------------------------------------------------------------
  if (prevThrustLimitType != 3 && thrustLimitType == 3) {
    wasFlexActive = true;
  } else if (thrustLimitType == 4) {
    wasFlexActive = false;
  }

  if (wasFlexActive && !isTransitionActive && thrustLimitType == 1) {
    isTransitionActive  = true;
    transitionStartTime = simulationTime;
    transitionFactor    = 0.2;
    // transitionFactor = (clb - flex) / transitionTime;
  } else if (!wasFlexActive) {
    isTransitionActive  = false;
    transitionStartTime = 0;
    transitionFactor    = 0;
  }

  double deltaThrust = 0;
  if (isTransitionActive) {
    double timeDifference = (std::max)(0.0, (simulationTime - transitionStartTime) - TRANSITION_WAIT_TIME);
    if (timeDifference > 0 && clb > flex) {
      deltaThrust = (std::min)(clb - flex, timeDifference * transitionFactor);
    }
    if (flex + deltaThrust >= clb) {
      wasFlexActive      = false;
      isTransitionActive = false;
    }
  }

  if (wasFlexActive) {
    clb = (std::min)(clb, flex) + deltaThrust;
  }

  prevThrustLimitType = thrustLimitType;

  // thrust transitions for MCT and TOGA ----------------------------------------------------------------------------

  // get factors
  const double machFactor         = (std::max)(0.0, (std::min)(1.0, ((mach - 0.37) / 0.05)));
  const double altitudeFactorLow  = (std::max)(0.0, (std::min)(1.0, ((pressureAltitude - 16600) / 500)));
  const double altitudeFactorHigh = (std::max)(0.0, (std::min)(1.0, ((pressureAltitude - 25000) / 500)));

  // adapt thrust limits
  if (pressureAltitude >= 25000) {
    mct  = (std::max)(clb, mct + (clb - mct) * altitudeFactorHigh);
    toga = mct;
  } else {
    if (mct > toga) {
      mct  = toga + (mct - toga) * (std::min)(1.0, altitudeFactorLow + machFactor);
      toga = mct;
    } else {
      toga = toga + (mct - toga) * (std::min)(1.0, altitudeFactorLow + machFactor);
    }
  }

  // write limits ---------------------------------------------------------------------------------------------------
  simData.thrustLimitIdle->set(simData.engineIdleN1->get());
  simData.thrustLimitToga->set(toga);
  simData.thrustLimitFlex->set(flex);
  simData.thrustLimitClimb->set(clb);
  simData.thrustLimitMct->set(mct);

#ifdef PROFILING
  profilerUpdateThrustLimits.stop();
  if (msfsHandlerPtr->getTickCounter() % 100 == 0) {
    profilerUpdateThrustLimits.print();
  }
#endif
}

/*
 * Previous code - call to it was already commented out and this function was not in use.
 * Keeping it to make completing/fixing it easier.
 * It is not migrated to the cpp framework yet.
 *
 * /// <summary>
/// FBW Oil Qty, Pressure and Temperature (in Quarts, PSI and degree Celsius)
/// Updates Oil with realistic values visualized in the SD
/// </summary>
void updateOil(int engine, double imbalance, double thrust, double simN3, double deltaN2, double deltaTime, double ambientTemp) {
  double steadyTemperature;
  double thermalEnergy;
  double oilTemperaturePre;
  double oilQtyActual;
  double oilTotalActual;
  double oilQtyObjective;
  double oilBurn;
  double oilIdleRandom;
  double oilPressure;

//--------------------------------------------
// Engine Reading
//--------------------------------------------
if (engine == 1) {
steadyTemperature = simVars->getEngine1EGT();
thermalEnergy = thermalEnergy1;
oilTemperaturePre = oilTemperatureLeftPre;
oilQtyActual = simVars->getEngine1Oil();
oilTotalActual = simVars->getEngine1OilTotal();
} else {
steadyTemperature = simVars->getEngine2EGT();
thermalEnergy = thermalEnergy2;
oilTemperaturePre = oilTemperatureRightPre;
oilQtyActual = simVars->getEngine2Oil();
oilTotalActual = simVars->getEngine2OilTotal();
}

//--------------------------------------------
// Oil Temperature
//--------------------------------------------
if (simOnGround == 1 && engineState == 0 && ambientTemp > oilTemperaturePre - 10) {
oilTemperature = ambientTemp;
} else {
if (steadyTemperature > oilTemperatureMax) {
  steadyTemperature = oilTemperatureMax;
}
thermalEnergy = (0.995 * thermalEnergy) + (deltaN2 / deltaTime);
oilTemperature = poly->oilTemperature(thermalEnergy, oilTemperaturePre, steadyTemperature, deltaTime);
}

//--------------------------------------------
// Oil Quantity
//--------------------------------------------
// Calculating Oil Qty as a function of thrust
oilQtyObjective = oilTotalActual * (1 - poly->oilGulpPct(thrust));
oilQtyActual = oilQtyActual - (oilTemperature - oilTemperaturePre);

// Oil burnt taken into account for tank and total oil
oilBurn = (0.00011111 * deltaTime);
oilQtyActual = oilQtyActual - oilBurn;
oilTotalActual = oilTotalActual - oilBurn;

//--------------------------------------------
// Oil Pressure
//--------------------------------------------
// Engine imbalance
engineImbalanced = imbalanceExtractor(imbalance, 1);
paramImbalance = imbalanceExtractor(imbalance, 6) / 10;
oilIdleRandom = imbalanceExtractor(imbalance, 7) - 6;

// Checking engine imbalance
if (engineImbalanced != engine) {
paramImbalance = 0;
}

oilPressure = poly->oilPressure(simN3) - paramImbalance + oilIdleRandom;

//--------------------------------------------
// Engine Writing
//--------------------------------------------
if (engine == 1) {
thermalEnergy1 = thermalEnergy;
oilTemperatureLeftPre = oilTemperature;
simVars->setEngine1Oil(oilQtyActual);
simVars->setEngine1OilTotal(oilTotalActual);
SimConnect_SetDataOnSimObject(hSimConnect, DataTypesID::OilTempLeft, SIMCONNECT_OBJECT_ID_USER, 0, 0, sizeof(double),
                              &oilTemperature);
SimConnect_SetDataOnSimObject(hSimConnect, DataTypesID::OilPsiLeft, SIMCONNECT_OBJECT_ID_USER, 0, 0, sizeof(double), &oilPressure);
} else {
thermalEnergy2 = thermalEnergy;
oilTemperatureRightPre = oilTemperature;
simVars->setEngine2Oil(oilQtyActual);
simVars->setEngine2OilTotal(oilTotalActual);
SimConnect_SetDataOnSimObject(hSimConnect, DataTypesID::OilTempRight, SIMCONNECT_OBJECT_ID_USER, 0, 0, sizeof(double),
                              &oilTemperature);
SimConnect_SetDataOnSimObject(hSimConnect, DataTypesID::OilPsiRight, SIMCONNECT_OBJECT_ID_USER, 0, 0, sizeof(double), &oilPressure);
}
}

 */
