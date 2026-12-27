// SPDX-License-Identifier: GPL-3.0
#pragma once

// A330-941, DSC-70-80-20 and -30. One instance per engine.
// This models the start command, not feedback from an independent HP valve.
class StartIgnition_A339X {
  bool nextB = false;
  bool active = false;
  bool dual = false;
  bool fuel = false;

 public:
  bool igniterA() const { return active && (dual || !nextB); }
  bool igniterB() const { return active && (dual || nextB); }
  bool hpFuel() const { return fuel; }

  void endStart(bool running) {
    if (active && !dual) nextB = !nextB;
    active = false;
    dual = false;
    fuel = running;
  }

  void update(bool ground, bool manual, bool ignitionSelected, bool lpOpen, bool starterOpen,
              bool pressurized, double n2, double scheduledFlow) {
    if (!lpOpen || (!ignitionSelected && !fuel)) {
      endStart(false);
      return;
    }
    // A ground start requires starter air before light-off. Closing the
    // starter after light-off ends ignition without interrupting fuel.
    if (ground && (!starterOpen || (!pressurized && !fuel))) {
      endStart(fuel);
      return;
    }
    if (!active && !fuel && (!ground || manual || n2 >= 20.0)) {
      active = true;
      dual = manual || !ground;
      return;  // Require a previous ignition command even on a large time step.
    }
    if (active && scheduledFlow > 0) fuel = true;
  }
};
