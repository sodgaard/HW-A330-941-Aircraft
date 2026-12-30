// SPDX-License-Identifier: GPL-3.0
#pragma once
#include <algorithm>
#include <cmath>

// CEB DSC-28-10-90, centre-equipped aircraft. Quantities in kg, CG in % MAC.
// Pump rates and the target curve are provisional (A330 training curve, not a neo calibration).
struct TrimControl {
  // Ground refuel branch order matches the MCDU controller. The trim
  // inlet (bit 5) also admits aft transfer. Forward delivery uses a
  // separate isolation valve. Shut takes priority for conflicting failures.
  struct Valves {
    unsigned shut{}, open{};
    bool isoShut{}, isoOpen{};
    static constexpr unsigned trimBit = 32;
    unsigned position(unsigned request) const { return (request | open) & ~shut & 63u; }
    bool isolation(bool request) const { return (request || isoOpen) && !isoShut; }
  };
  struct Inputs {
    double dt, altitude, cg, weight, pitch, minutes, kgPerGal;
    double center, left, right, trim;
    bool ground, clean, manual, isolated, ac, emergency, pumpFailed;
    bool inhibitAft, leftFeed, rightFeed, centerFeed, excessAft, degraded;
    Valves valves{};
    bool speedbrakesOut{};
  };
  struct Output {
    double center=0, left=0, right=0, target=0, limit=0;
    bool caution=false, excess=false;
    bool pump=false, fault=false, inletCommand=false, isoCommand=false;
    int mode=0; // 1 aft, 2 CG, 3 low inner, 4 final, 5 emergency, 6 manual
    double moved() const { return center + left + right; } // positive forward
  };
  bool cruise=false, finalTransfer=false, aft=false, aftDone=false, correcting=false;
  bool lowL=false, lowR=false, highL=false, highR=false, gravityBlocked=false;
  bool pumpArmed=false, staged=false;
  int heavy=0;
  double pitchSeconds=0;

  // Same airborne envelope as the flyPad (airframe.json5, WV900). This is
  // a LIMIT, not the FCMC target. Native CG is a proxy for independent FE CG.
  static double aftLimit(double kg) {
    return 42. - 2.4 * std::clamp((kg-173000.)/60000., 0., 1.)
               - 5.6 * std::clamp((kg-233000.)/18000., 0., 1.);
  }
  static double target(double kg, bool caution, bool excess, bool degraded) {
    // Older training curve, bounded by the onset of the FE caution for heavy weights.
    // Replace these two nominal anchors when the neo chart is available.
    const double nominal = 39. - std::clamp((kg-168000.)/62000., 0., 1.) * 2.1;
    return std::min(nominal, aftLimit(kg)-1.) - (excess ? 3. : caution ? 1.5 : 0.)
           - (degraded ? 1.5 : 0.);
  }

  Output step(const Inputs& a) {
    Output out;
    if (a.ground) *this=TrimControl{};
    if (!(a.dt>0 && a.kgPerGal>0 && a.weight>0 && std::isfinite(a.weight) && std::isfinite(a.cg))) return out;
    const bool monitor = !a.ground && a.clean && !a.speedbrakesOut && a.altitude > 20000.;
    out.limit = aftLimit(a.weight);
    out.excess = a.excessAft || (monitor && a.cg > out.limit);
    out.caution = monitor && a.cg > out.limit - 1.;
    out.target = target(a.weight, out.caution, out.excess, a.degraded);
    out.fault = out.excess;
    const bool clean=!a.ground && a.clean;
    const bool failed=a.pumpFailed || !a.ac || (!a.ground && a.emergency);
    if (clean && a.trim>0) pumpArmed=true;
    if (a.trim<=0 || a.isolated) pumpArmed=false;
    out.pump=(pumpArmed || a.manual) && !failed && !a.isolated && a.trim>0;
    if (!failed) { gravityBlocked=false; pitchSeconds=0; }
    else if (gravityBlocked ? a.pitch<3.4 : a.pitch>3.4) {
      pitchSeconds+=a.dt;
      if (pitchSeconds>60) { gravityBlocked=!gravityBlocked; pitchSeconds=0; }
    } else pitchSeconds=0;
    if (!a.ground) {
      if (a.altitude>25500) cruise=true;
      if ((cruise && a.altitude<24500) || (a.minutes>0 && a.minutes<(failed?75.:35.))) {
        if (!finalTransfer) staged=a.center>0 && a.cg<32;
        finalTransfer=true;
      }
    }
    const double balance=a.left-a.right;
    const double innerMax=11095*a.kgPerGal;
    highL=a.left>=innerMax-0.01 || (highL && a.left>innerMax-2000);
    highR=a.right>=innerMax-0.01 || (highR && a.right>innerMax-2000);
    lowL=a.left<=4000 || (lowL && a.left<5000);
    lowR=a.right<=4000 || (lowR && a.right<5000);
    const bool reg=cruise && !finalTransfer && clean && a.ac;
    correcting=reg && (a.cg>=out.target || (correcting && a.cg>out.target-0.5));
    const bool low=clean && (lowL || lowR);
    const bool emergency=!a.ground && a.emergency;
    const bool finalFwd=clean && finalTransfer;
    const double trimMax=1646*a.kgPerGal;
    const bool centerSource=a.center>0.01;
    const bool canAft=reg && !emergency && !a.manual && !a.isolated && !a.inhibitAft &&
        !low && !correcting && a.trim<trimMax-0.01 && std::min(a.left,a.right)>6250 &&
        a.cg<out.target-0.5 && (centerSource?a.centerFeed:(a.leftFeed || a.rightFeed));
    if(!canAft) { aft=false; heavy=0; }
    else if (a.altitude > 25500. && (!aftDone || (a.cg<out.target-2 && a.trim<3000))) aft=true;
    const double stepKg=a.kgPerGal*std::min(a.dt,1.0);
    if (aft) {
      out.inletCommand=true;
      out.mode=1;
      if (!(a.valves.position(Valves::trimBit) & Valves::trimBit) || a.valves.isolation(false)) return out;
      double qty=std::min(stepKg,trimMax-a.trim);
      if (centerSource) out.center=-std::min(qty,a.center);
      else {
        if (std::abs(balance)>500) heavy=balance>0?1:-1;
        if (heavy*balance<=0) heavy=0;
        const bool l=a.leftFeed && heavy>=0, r=a.rightFeed && heavy<=0;
        if(l) out.left=-std::min(qty/(r?2:1),a.left-6250);
        if(r) out.right=-std::min(qty/(l?2:1),a.right-6250);
      }
      if (out.moved()<0) aftDone=true;
      return out;
    }
    if (emergency) out.mode=5;
    else if (a.manual) out.mode=6;
    else if (low) out.mode=3;
    else if (finalFwd) out.mode=4;
    else if (correcting) out.mode=2;
    if (!out.mode || a.trim<=0 || (!a.ground && !clean)) return out;
    double available=a.trim;
    if (out.mode==4 && staged && centerSource) {
      if (a.center>17000 || a.trim<=2400) return out;
      available-=2400;
    }
    out.isoCommand=!a.isolated;
    if (a.isolated || !a.valves.isolation(out.isoCommand) || (failed && (gravityBlocked || a.ground)) || (!out.pump && !failed)) {
      out.fault=true;
      return out;
    }
    const double qty=std::min(available,stepKg*(failed?0.35:1.));
    if (!emergency && (a.manual || (centerSource && !low))) {
      // Do not discard fuel when the simulator reaches capacity.
      out.center=std::min(qty,std::max(0.,10979*a.kgPerGal-a.center));
    } else {
      const bool l=!highL && balance<500, r=!highR && balance> -500;
      if (l) out.left=std::min(qty/(r?2:1),std::max(0.,innerMax-a.left));
      if (r) out.right=std::min(qty/(l?2:1),std::max(0.,innerMax-a.right));
    }
    out.fault=out.fault || (out.moved()==0 && (a.manual || correcting || low));
    return out;
  }
};
