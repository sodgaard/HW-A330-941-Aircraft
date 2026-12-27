// SPDX-License-Identifier: GPL-3.0
#pragma once

// A330-941, CEB DSC-70-80-20 / -30. One independent sequencer per engine.
// The FCOM describes sequence and inhibitions. Timers, windmill detection
// and trend thresholds below approximate the unavailable EEC schedules.
class StartIgnition_A339X {
 public:
  enum Phase { Idle, Cranking, Starting, Abort, Ventilating, Failed, Running };
  enum Fault { None, NoLight, Hung, Hot, Surge, Locked, SavOpen, InvalidEgt, HpClosed, HpOpen };
  // External component failures, one bit per independent input.
  enum Failure { IgnA = 1, IgnB = 2, Rotor = 4, Valve = 8, Thermocouple = 16,
                 HpShut = 32, HpStuck = 64, Compressor = 128, Overheat = 256, Stalled = 512 };
  struct Input {
    double dt, n2, egt;
    int mode, failures;
    bool ground, manualButton, master, lpOpen, valve, pressure, burning, running;
    bool hpOpen;
  };

  // DSC-70-90-40. Start the indication once per completed start. Use
  // simulation steps so a hidden EWD, pause or screen reload cannot restart it.
  bool availability(Phase previous, double dt, bool ground, bool burning) {
    if (phase != Running || !burning) {
      availElapsed = -1.;
    } else if (previous == Starting) {
      airborneStart = !ground;
      availElapsed = 0.;
    } else if (availElapsed >= 0.) {
      availElapsed += dt;
      if (availElapsed >= (airborneStart ? 60. : 10.)) availElapsed = -1.;
    }
    return availElapsed >= 0. && (!airborneStart || availElapsed - static_cast<int>(availElapsed) < .6);
  }

  // MSFS does not respond to the custom igniter outputs by itself. Request
  // ignition only for this turbine, then release the override on light-off.
  int nativeIgnition(int selector) {
    const bool demand = (quick && ignitionTime <= 15.) || (phase == Running && ignitionA && ignitionB);
    if (nativeRestore >= 0) {
      if (selector != 2) {
        nativeRestore = -1;  // A new pilot selection takes precedence.
      } else if (!demand || !hp) {
        const int restore = nativeRestore;
        nativeRestore = -1;
        return restore;
      }
    } else if (demand && hp && selector != 2) {
      nativeRestore = selector;
      return 2;
    }
    return -1;
  }

  Phase phase = Idle;
  Fault fault = None;
  int attempt = 0;
  bool manual = false;
  bool air = false;
  bool ignitionA = false;
  bool ignitionB = false;
  bool hp = false;
  bool fuelPath = false;

  void update(const Input& in) {
    air = ignitionA = ignitionB = hp = fuelPath = false;
    if (!in.manualButton) cutout = false;
    // DSC-70-80-20, quick relight after inadvertent MASTER cycling.
    // Use residual rotation as a proxy for the windmilling envelope.
    if (!in.master && phase == Running) recentShutdown = true;
    if (in.n2 < 30. || in.manualButton) recentShutdown = false;
    if (in.master && recentShutdown && phase == Idle) {
      quick = true;
      recentShutdown = false;
    }
    if (!in.master) {
      if (phase != Idle && phase != Cranking) cutout = in.manualButton;
      reset();
    } else if (in.running && !quick) {
      reset();
      phase = Running;
      hp = fuelPath = true;
      ignitionA = ignitionB = !in.burning || (in.failures & (Compressor | Stalled));
      cutout = in.manualButton;
      return;
    }
    const bool request = in.manualButton && !cutout;
    if (!in.master || (in.mode == 0 && !quick && phase != Starting)) {
      // CRANK to NORM does not stop established dry cranking on the neo.
      if (request && (in.mode != 1 || cranking)) {
        phase = Cranking;
        cranking = true;
        manual = true;
        air = in.n2 < (in.ground ? 50. : 30.);
        if (!air) cutout = true;
        // Wet crank is for maintenance only. Never command ignition in CRANK.
        // DSC-70-90-20. Keep the HP command separate from actual wet motoring.
        // No maintenance flow in flight, with a seized rotor, or without air.
        hp = in.mode == 0 && in.master && in.ground && air;
        fuelPath = hp && in.valve && in.pressure && in.lpOpen && !(in.failures & (Rotor | HpShut));
      } else {
        cranking = false;
        reset();
      }
      return;
    }
    cranking = false;
    // Closing a maintenance command must not leave the previous HP path latched.
    if (phase == Cranking) reset();
    if (phase == Idle || phase == Running) {
      if (in.mode != 2 && !quick) return;
      manual = request && !quick;
      attempt = 1;
      begin(in);
    }
    elapsed += in.dt;
    if (phase == Failed) return;
    if (phase == Abort) {
      if (elapsed < 1.) return;
      phase = Ventilating;
      elapsed = 0;
    }
    if (phase == Ventilating) {
      air = fault != Locked && fault != HpOpen && fault != SavOpen;
      if (in.valve && in.pressure) purge += in.dt;
      if (!air || elapsed > 60. || purge >= 15.) {
        if (fault >= Locked || attempt == 2 || !air || purge < 15.) {
          phase = Failed;
          air = false;
        } else if (in.egt < 250.) {
          ++attempt;
          fault = None;
          begin(in);
        }
      }
      return;
    }

    if (quick || in.n2 >= (in.ground ? (manual ? 50. : 65.) : 30.)) valveCut = true;
    air = !valveCut;
    if (in.ground && !manual && in.egt < 250.) cooling = false;
    const bool ready = quick || !in.ground || manual ||
                       (!cooling && in.lpOpen && in.valve && in.pressure && in.n2 >= 20.);
    if (!litCommand && ready) {
      litCommand = true;
      dual = quick || manual || !in.ground || attempt > 1;
      selectB = nextB;
      if (!dual) nextB = !nextB;
    }

    if (litCommand) {
      const bool spark = quick || (!ignitionCut && in.n2 < (manual || !in.ground ? 50. : 65.));
      ignitionCut = !spark;
      ignitionA = spark && (dual || !selectB);
      ignitionB = spark && (dual || selectB);
      hp = quick || manual || !in.ground || ignitionTime > 0;
      ignitionTime += in.dt;
      if ((ignitionA && !(in.failures & IgnA)) || (ignitionB && !(in.failures & IgnB))) sparkAvailable = true;
    }
    // MSFS would light fuel automatically even with both igniters inoperative.
    // Isolate the native feed in that case, keeping the EEC command distinct.
    fuelPath = (hp && sparkAvailable && !(in.failures & (HpShut | Rotor | Stalled))) || (in.failures & HpStuck);
    if (hp && in.lpOpen) fuelTime += in.dt;
    if (quick && in.lpOpen && in.burning && ignitionTime > in.dt) quick = false;
    if (in.n2 > progress + 1.) {
      progress = in.n2;
      stalledTime = 0;
    } else if (!cooling) {
      stalledTime += in.dt;
    }
    if (fault != None) return;
    const bool hpMismatch = fuelPath != in.hpOpen;
    mismatch = hpMismatch ? mismatch + in.dt : 0;
    if (in.failures & Rotor) fault = Locked;
    else if (in.failures & Valve) fault = SavOpen;
    else if (in.failures & Thermocouple) fault = InvalidEgt;
    else if ((in.failures & HpStuck) || (mismatch > 2. && in.hpOpen)) fault = HpOpen;
    else if ((hp && (in.failures & HpShut)) || (mismatch > 2. && !in.hpOpen)) fault = HpClosed;
    else if (hp && (in.failures & Compressor)) fault = Surge;
    else if (hp && ((in.failures & Overheat) || in.egt > 900.)) fault = Hot;
    else if (fuelTime > 15. && (!in.burning || !sparkAvailable) && !(in.failures & Stalled)) fault = NoLight;
    else if (stalledTime > 25. || (fuelTime > 20. && (in.failures & Stalled))) fault = Hung;
    // Manual and airborne monitoring are passive. Crossing 50% inhibits
    // automatic abort even if speed falls again during this attempt.
    if (in.n2 >= 50. || !in.ground) protectedStart = false;
    if (fault != None && protectedStart) {
      phase = Abort;
      air = ignitionA = ignitionB = hp = fuelPath = false;
      elapsed = 0;
    }
  }

 private:
  double availElapsed = -1.;
  bool airborneStart = false;
  int nativeRestore = -1;
  bool recentShutdown = false, quick = false;
  bool nextB = false, cutout = false, cranking = false;
  bool ignitionCut = false;
  bool dual = false, selectB = false, litCommand = false, sparkAvailable = false;
  bool cooling = false, valveCut = false, protectedStart = false;
  double mismatch = 0;
  double elapsed = 0, purge = 0, progress = 0, stalledTime = 0, fuelTime = 0, ignitionTime = 0;

  void reset() {
    phase = Idle;
    quick = false;
    attempt = 0;
    fault = None;
    manual = false;
  }

  void begin(const Input& in) {
    phase = Starting;
    mismatch = elapsed = purge = stalledTime = fuelTime = ignitionTime = 0;
    progress = in.n2;
    ignitionCut = valveCut = litCommand = sparkAvailable = false;
    cooling = in.ground && !manual && in.egt > 250.;
    protectedStart = !quick && in.ground && !manual && in.n2 < 50.;
  }
};
