#pragma once
#include <algorithm>

// A330-941 centre-tank fit, DSC-28-10 and DSC-28-20. Inputs in kg, seconds.
// Native lines supply the engines. One mass balance owns all inter-tank movement.
struct WingControl {
  enum Symbol { Off, Idle, Running, LowPressure, Abnormal };
  struct Pump {
    bool active{}, failed{};
    double psi{};
    bool pressureFailure{};
    bool good() const { return active && !failed && !pressureFailure && psi > 0.1; }
  };
  struct Side {
    double inner{}, outer{};
    bool selected[2]{}, standbyOff{}, ctrSelected{};
    Pump main[2]{}, standby{}, ctr{};
    bool frontDry{}, aftDry{};
    bool inletShut{}, inletOpen{}, outerShut{}, outerInletOpen{}, dry{};
  };
  struct Inputs {
    double dt{}, kgPerGal{}, center{};
    bool ctrManual{}, outerManual{}, autoFailed{}, trimPipeOpen{}, cold{};
    Side wing[2]{};
    bool refuelling{};
  };
  struct Status {
    Symbol symbol{};
    bool fault{}, run{};
  };
  struct Delivery {
    Status main[2]{}, standby{}, ctr{};
    bool inlet{}, outerValve{}, low{}, feed{}, ctrPressure{};
    int mainCount{};
    bool standbyFeed{};
    double fromCenter{}, toOuter{}, gravity{};
  };
  struct Result {
    Delivery side[2]{};
    bool ctrFault{}, outerFault{}, transferred{};
    double used() const { return side[0].fromCenter + side[1].fromCenter; }
    bool moved() const { return used() > 0 || side[0].gravity > 0 || side[1].gravity > 0; }
  };
  struct Memory {
    bool filling{}, draining{}, established{};
    // MSFS can report a single zero sample on a live outlet. Bridge only
    // one short sample after confirmed delivery, never a stop or failure.
    bool pressure(const Pump& pump, bool commanded, double dt) {
      const bool valid = commanded && pump.active && !pump.failed && !pump.pressureFailure;
      const bool confirmed = valid && pump.good();
      const bool hold = valid && established && dt > 0 && dt <= .075;
      established = confirmed;
      return confirmed || hold;
    }
    double empty{}, low{}, delay[4]{};
  } state[2]{};
  bool outerStarted{};
  // Provisional flow limits and low-level sensor approximation, not calibrated pump curves.
  static constexpr double electric = 5., gravity = 1.25, lowLevel = 1640.;
  static Status status(double& delay, double dt, bool selected, bool demand, bool good, bool warn = false) {
    const bool run = selected && demand;
    delay = run && !good ? delay + dt : 0.;
    const bool low = delay >= 1.; // allow native motor and feedback to settle
    return { !selected ? Off : low ? LowPressure : warn ? Abnormal : run ? Running : Idle,
             selected && (low || warn), run };
  }

  Result step(const Inputs& in) {
    Result out{};
    const double full = 11095. * in.kgPerGal;
    const bool high = in.wing[0].inner > 17000 && in.wing[1].inner > 17000;
    const bool inletFailed = in.wing[0].inletOpen || in.wing[1].inletOpen ||
                             in.wing[0].outerInletOpen || in.wing[1].outerInletOpen;
    const bool centerAutoLost = in.autoFailed && !in.ctrManual;
    const bool warn = in.trimPipeOpen || (high && (centerAutoLost || inletFailed));
    const bool outerFuel = in.wing[0].outer > 0 || in.wing[1].outer > 0;
    out.outerFault = in.cold;
    double supply = 0., requested = 0.;
    bool pressureLost = true, need = false, pumpCommanded = false;
    for (int i = 0; i < 2; ++i) {
      auto& m = state[i];
      auto& d = out.side[i];
      const auto& w = in.wing[i];
      m.low = w.inner < lowLevel || w.dry ? m.low + in.dt : 0.;
      d.low = m.low >= 60.;
      bool standbyDemand = false;
      for (int j = 0; j < 2; ++j) {
        const bool ok = w.main[j].good() && w.inner > 0 && !w.frontDry;
        d.main[j] = status(m.delay[j], in.dt, w.selected[j], true, ok);
        if (w.selected[j] && ok) ++d.mainCount;
        standbyDemand |= !w.selected[j] || d.main[j].fault;
      }
      const bool backup = w.standby.good() && w.inner > 0 && !w.aftDry;
      d.standby = status(m.delay[2], in.dt, !w.standbyOff, standbyDemand, backup);
      d.standbyFeed = d.standby.run && backup;
      d.feed = d.mainCount > 0 || d.standbyFeed;
      const bool pressure = m.pressure(w.ctr, w.ctrSelected && in.center > 0, in.dt);
      d.ctrPressure = pressure;
      d.ctr = status(m.delay[3], in.dt, w.ctrSelected, in.ctrManual || in.center > 0, pressure, warn);
      // A stopped motor and a running motor with low pressure have different indications.
      if (d.ctr.symbol == LowPressure && (!w.ctr.active || w.ctr.failed)) d.ctr.symbol = Off;
      // DSC-28-20: keep monitoring the selected pumps and actual low levels.
      // During service the refuel controller owns the inlets and all six quantities.
      out.ctrFault |= in.center > 0 && (d.low || centerAutoLost);
      out.outerFault |= outerFuel && d.low;
      if (in.refuelling) {
        m.filling = m.draining = false;
        m.empty = 0.;
        outerStarted = false;
        continue;
      }
      pumpCommanded |= d.ctr.run;
      if (d.ctr.run && pressure) supply += electric * in.dt;
      if (d.ctr.run && m.delay[3] < 1.) pressureLost = false;

      if (in.center <= 0 || w.inner >= full) m.filling = false;
      else if (w.inner <= full - 2000.) m.filling = true;
      const bool want = in.ctrManual || in.outerManual || m.filling;
      d.inlet = w.inletOpen || (!w.inletShut && (in.ctrManual || in.outerManual || (m.filling && !centerAutoLost)));
      need |= want && w.inner < full;
      out.ctrFault |= in.center > 0 && want && !d.inlet;
      // Shared manifold. Manual OUTR with CTR pumps left on exposes outer inlets too.
      const bool exposed = in.outerManual || w.outerInletOpen;
      const double room = exposed ? std::max(0., 964. * in.kgPerGal - w.outer) : 0.;
      d.toOuter = std::min(room, electric * in.dt * .5);
      d.fromCenter = d.toOuter + (d.inlet ? std::min(std::max(0., full - w.inner), electric * in.dt - d.toOuter) : 0.);
      requested += d.fromCenter;

      m.empty = w.outer <= 0 ? m.empty + in.dt : 0.;
      if (w.inner >= 4000 || m.empty >= 300) m.draining = false;
      else if (w.inner <= 3500 && w.outer > 0) m.draining = true;
      d.outerValve = (in.outerManual || m.draining) && !w.outerShut;
      out.outerFault |= w.outer > 0 && (m.draining || in.outerManual) && !d.outerValve;
    }
    // Intentional OFF alone is not a failed transfer. Keep the independent
    // low-level, automatic control and blocked-inlet checks above.
    out.ctrFault |= in.center > 0 && need && pumpCommanded && pressureLost && !in.outerManual;
    const double share = requested > 0 ? std::min(1., std::min(in.center, supply) / requested) : 0.;
    for (int i = 0; i < 2; ++i) {
      auto& d = out.side[i];
      const auto& w = in.wing[i];
      d.fromCenter *= share;
      d.toOuter *= share;
      const double headroom = (in.outerManual ? full : 4000.) - w.inner - (d.fromCenter - d.toOuter);
      if (d.outerValve && d.toOuter == 0 && headroom > 0) {
        d.gravity = std::min({w.outer, gravity * in.dt, headroom});
        if (d.gravity > 0) outerStarted = true;
      }
    }
    out.transferred = outerStarted && !outerFuel;
    return out;
  }
};
