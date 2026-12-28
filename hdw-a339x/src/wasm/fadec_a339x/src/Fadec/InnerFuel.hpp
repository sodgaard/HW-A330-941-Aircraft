// SPDX-License-Identifier: GPL-3.0
#pragma once
#include <algorithm>
#include <cmath>

// CEB DSC-28-10-20, -50 and -100. Native tank quantities stay authoritative.
// Track only the inaccessible portion, in kg. Opening the valve joins both pools.
struct InnerFuel {
  struct Side {
    double aft{};
    bool isolated{};
    void sync(double total, bool shut) {
      // Provisional equal sharing above the collector reserve until a tank chart is available.
      if (!shut || !isolated) aft = std::max(0., total - 1000.) * .5;
      isolated = shut;
      aft = std::clamp(aft, 0., std::max(0., total));
    }
    double front(double total) const { return std::max(0., total - aft); }
    double mains(double total) const { return isolated ? front(total) : total; }
    double backup(double total) const { return isolated ? aft : total; }

    // While split, credit incoming transfers to the aft section (provisional plumbing).
    void receive(double amount) { if (isolated) aft += amount; }
    double draw(double& total, double requested, int mainCount, bool standby) {
      const double need = std::clamp(requested, 0., std::max(0.,total));
      double used = need;
      if (isolated) {
        // Equal delivery per running pump is a proxy for the pressure balance.
        const double share = standby ? need / (1 + mainCount) : 0.;
        const double fwd = mainCount ? std::min(front(total), need - std::min(aft,share)) : 0.;
        const double rear = standby ? std::min(aft, need - fwd) : 0.;
        aft -= rear;
        used = fwd + rear;
      }
      total = std::max(0., total - used);
      return used;
    }
  } side[2]{};
  struct Supply {
    int mains{};
    bool standby{};
    bool pressurized() const { return mains > 0 || standby; }
  };
  struct Burn {
    double used[2]{};
    double remaining[2]{};
  };
  bool replaceL2{};
  int emergencySource(bool emergency, bool selected, bool failed, bool pressureLost) {
    if (!emergency) replaceL2 = false;
    else if (!selected || failed || pressureLost) replaceL2 = true;
    return replaceL2 ? 3 : 2;
  }
  bool blocked[2]{};
  double apuGroundSeconds{}, apuUsedKg{};
  // DSC-28-10-100. Pipe is an accounting path, not an extra infinite tank.
  enum Source { Off=0, Collector=1, Pipe=2, Trim=3 };
  struct ApuFeed {
    Source source{};
    bool running{}, available{};
    bool aft() const { return source == Pipe || source == Trim; }
  };
  ApuFeed apuFeed(double dt, bool ground, bool command, double altitude, double transfer,
                  bool trimRefuel, double trim, double collector, bool isolated,
                  bool fwdFailed, bool aftFailed, bool lpOpen) {
    apuGroundSeconds = ground && command ? apuGroundSeconds + std::max(0.,dt) : 0.;
    if (!command) return {};
    const bool pipe = trimRefuel || transfer < 0.;
    const bool tank = !isolated && trim > 0. && (transfer > 0. || (!ground && altitude > 25500.));
    const Source source = pipe ? Pipe : tank ? Trim :
        (ground && apuGroundSeconds < 120.) || fwdFailed ? Pipe : Collector;
    const bool running = source == Collector || !aftFailed;
    const bool wet = source == Trim || transfer < 0. || collector > 0. || trimRefuel;
    return {source, running, running && wet && lpOpen};
  }
  // An aft transfer already debited its source. Divert only the arriving amount,
  // then draw any balance from the collector. No borrowing from an isolated aft pool.
  double apuDraw(ApuFeed feed, double request, double incoming, double& trim, double& collector) {
    if (!feed.available || request <= 0.) return 0.;
    const double limit = feed.source == Trim ? trim :
        feed.source == Pipe ? std::min(trim, std::max(0.,incoming)) : 0.;
    const double rear = std::min(request, limit);
    trim -= rear;
    const double used = rear + (feed.source == Trim ? 0. : side[0].draw(collector, request-rear, 1, false));
    apuUsedKg += used;
    return used;
  }
  // Fuel used stays with the consuming engine even when the source changes.
  Burn burn(const double total[2], const double demand[2], const Supply supply[2], bool cross) {
    Burn out{{}, {total[0], total[1]}};
    for (int i=0; i<2; ++i) {
      const int other=1-i;
      const bool remote = cross && supply[other].pressurized();
      const bool firstRemote = remote && !supply[i].pressurized();
      // Retain native suction feed from the collector when no pump delivers.
      auto take = [&](int source, double request) {
        const auto& s=supply[source];
        return side[source].draw(out.remaining[source], request,
            s.pressurized() ? s.mains : 1, s.standby);
      };
      const int first = firstRemote ? other : i;
      out.used[i] = take(first,demand[i]);
      if (remote && !firstRemote && out.used[i]<demand[i])
        out.used[i] += take(other,demand[i]-out.used[i]);
    }
    for (int i=0; i<2; ++i) {
      const auto dry = [&](int j) {
        return side[j].mains(out.remaining[j]) <= 1e-6 &&
            !(supply[j].standby && side[j].backup(out.remaining[j]) > 1e-6);
      };
      // Only gate virtual starvation. Native MSFS owns empty physical tanks.
      blocked[i] = side[i].isolated && dry(i) &&
          !(cross && supply[1-i].pressurized() && !dry(1-i));
    }
    return out;
  }
};
