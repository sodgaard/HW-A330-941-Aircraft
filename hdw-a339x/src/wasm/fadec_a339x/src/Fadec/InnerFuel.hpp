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
  bool useTrim(double dt, bool ground, bool apu, double altitude, bool forward, double trim) {
    apuGroundSeconds = ground && apu ? apuGroundSeconds + dt : 0.;
    return apu && trim > 0. && (forward || (!ground && altitude > 25500.));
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
