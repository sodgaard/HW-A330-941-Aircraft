#pragma once
#include <cmath>
#include "FmgcComputer_types.h"

// A339X established glide, SPEED demand correction in N1 percentage points per second.
namespace approach_speed {
// The generated computer supplies its IAS target after source selection,
// Mach conversion, managed constraints and any LAND target hold. Leave
// ambiguous transitions, speed limits and pitch-controlled speed to stock.
inline bool permit(const fmgc_outputs& b) {
  const auto& g=b.ap_fd_logic;
  const auto& v=g.longitudinal_modes;
  const auto phase=b.data.fms_inputs.fms_flight_phase;
  if (phase<fmgc_flight_phase::Climb || phase>fmgc_flight_phase::Approach ||
      g.manual_spd_control_active==g.auto_spd_control_active ||
      v.clb_active || v.des_active || v.op_clb_active || v.op_des_active ||
      v.exp_clb_active || v.exp_des_active || v.pitch_takeoff_active || v.pitch_goaround_active ||
      v.alt_acq_active || v.final_des_active || v.tcas_active || v.flare_active ||
      !b.logic.both_ra_valid || b.logic.one_engine_out) return false;
  const auto& bus=b.data.bus_inputs;
  const auto& a=b.logic.adr_computation_data;
  const auto& i=b.logic.ir_computation_data;
  const auto normal=[](const base_arinc_429& word) {
    return word.SSM==static_cast<uint32_T>(SignStatusMatrix::NormalOperation) && std::isfinite(word.Data);
  };
  if (g.mach_control_active) return false;
  if (g.auto_spd_control_active) {
    const auto managed=b.data.fms_inputs.v_managed_kts;
    if (!(managed>0 && std::isfinite(managed))) return false;
  } else if (!normal(bus.fcu_bus.selected_spd_kts) || bus.fcu_bus.selected_spd_kts.Data!=g.spd_target_kts) {
    return false;
  }
  const auto& vmax=b.logic.chosen_fac_bus.v_max_kn;
  if (!normal(vmax) || !(static_cast<float>(g.spd_target_kts)<vmax.Data && a.airspeed_computed_kn.Data<vmax.Data)) return false;
  if (!v.gs_trk_active || v.gs_capt_active || v.alt_hold_active || v.cruise_active ||
      v.vs_active || v.fpa_active ||
      g.active_longitudinal_law!=vertical_law::GS || phase!=fmgc_flight_phase::Approach) return false;
  return normal(a.airspeed_computed_kn) && normal(a.airspeed_true_kn) && normal(a.mach) &&
      normal(i.pitch_angle_deg) && normal(i.roll_angle_deg) && normal(i.inertial_vertical_speed_ft_s) &&
      normal(i.ground_speed_kn) && normal(b.logic.ra_computation_data.radio_height_ft) &&
      normal(bus.ra_own_bus.radio_height_ft) && normal(bus.ra_opp_bus.radio_height_ft) &&
      bus.ra_own_bus.radio_height_ft.Data>500 && bus.ra_opp_bus.radio_height_ft.Data>500 &&
      normal(b.logic.chosen_fac_bus.v_ls_kn) &&
      normal(bus.fadec_own_bus.selected_n1_actual_percent) && normal(bus.fadec_opp_bus.selected_n1_actual_percent) &&
      normal(bus.fadec_own_bus.selected_tla_deg) && normal(bus.fadec_opp_bus.selected_tla_deg);
}
// Preserve the evaluation force envelope on both sides before taking the mean.
inline double meanThrust(double left, double right) {
  return left>5000 && left<38000 && right>5000 && right<38000 ? .5*(left+right) : 0.;
}
// SimConnect includes separate 1 and 1+F detents. Require the FMS landing
// choice so that passing through 3 on the way to FULL cannot enable the law.
inline int landingConfig(double handle, double gear, double plannedThree) {
  if (!(gear > .99 && gear <= 1.)) return 0;
  if (handle == 4 && plannedThree == 1) return 4;
  if (handle == 5 && plannedThree == 0) return 5;
  return 0;
}
struct Frame {
  double mass, jet, factor, simRate;
  int landingConfig;
  bool bothRunning;
};
struct Inputs {
  bool speed, alt, capture, track;
  double dt, target, vls, v, ra, n1, n2, ground, vz, mach, pitch, bank, demand, tas;
  bool managed, machMode;
};
class Law {
  static double clamp(double x, double lo, double hi) { return x < lo ? lo : (x > hi ? hi : x); }
  static double smooth(double x) { x=clamp(x,0,1); return x*x*(3-2*x); }
  static double force(double n, double mach) {
    // Read-only Mach .1, .2 and .3 columns from the A339X thrust table.
    static constexpr double table[][4] = {
      {0, 0, 0, 0},
      {20, 0.05066, 0.054029, 0.034096},
      {25, 0.091802, 0.094901, 0.040404},
      {30, 0.128642, 0.1333, 0.046748},
      {35, 0.196661, 0.202831, 0.065921},
      {40, 0.25909, 0.284088, 0.089579},
      {45, 0.370036, 0.316707, 0.132419},
      {50, 0.431066, 0.371353, 0.178174},
      {55, 0.493568, 0.429961, 0.229106},
      {60, 0.559955, 0.494629, 0.287477},
      {65, 0.632604, 0.567151, 0.355055},
      {70, 0.713506, 0.648571, 0.432623},
      {75, 0.80388, 0.738756, 0.519514},
      {80, 0.903795, 0.835982, 0.613166},
      {85, 1.011823, 0.936548, 0.708692},
      {90, 1.124695, 1.0344, 0.798466},
      {95, 1.236993, 1.120774, 0.871733},
      {100, 1.340844, 1.183864, 0.914234},
    };
    unsigned int k=1;
    while (k<17 && n>table[k][0]) ++k;
    const auto& l=table[k-1];
    const auto& h=table[k];
    const double r=(n-l[0])/(h[0]-l[0]);
    const unsigned col=mach<.2 ? 1 : 2;
    const double x=l[col]+r*(h[col]-l[col]), y=l[col+1]+r*(h[col+1]-l[col+1]);
    return 72834*(x+(10*mach-col)*(y-x));
  }
  static double lag(double x, double y, double dt, double tau) {
    return x+(1-std::exp(-dt/tau))*(y-x);
  }
  // Estimate equilibrium continuously. Move thrust only for a sustained
  // imbalance or a speed excursion. State is private to the active FMGC.
  struct Balance {
    double v, jet, force, err, a, slope, age, active, same;
    double fast, projected, loss, urgency, weight;
    int direction, moving;
    bool initialized, correcting;
  } q{};
  static double inverse(double f, double scale, double mach, double factor) {
    double lo=18, hi=85;
    for (int i=0;i<20;++i) {
      const double mid=(lo+hi)/2;
      if (scale*force(mid/factor,mach)<f) lo=mid; else hi=mid;
    }
    return (lo+hi)/2;
  }
  double glide(const Inputs& x, const Frame& f, double n, double base) {
    const double e=x.v-x.target, dt=x.dt, u=x.demand;
    if (!(x.track && !x.capture && !x.alt &&
          x.ra<5000 && std::abs(x.bank)<5 && std::abs(x.pitch)<15 &&
          std::abs(x.vz)<1600 && x.ground>95 && x.ground<200 && x.tas>115 && x.tas<190 &&
          x.mach>=.1 && x.mach<.3 && f.factor>.9 && f.factor<1.1 &&
          f.mass>120000 && f.mass<260000 && f.jet>5000 && f.jet<38000 &&
          n>18 && n<85 && u>=18 && u<85)) { q={}; return base; }
    if (!q.initialized) {
      q.v=x.v; q.jet=q.force=f.jet; q.err=e; q.initialized=true;
      return base;
    }
    const double aNow=(x.v-q.v)/dt;
    if (!(std::abs(aNow)<=3)) { q={}; return base; }
    // Per-engine lbf per kt/s of IAS. Observed thrust minus acceleration
    // includes current drag, path and persistent wind effects once, not twice.
    const double k=f.mass/(2*4.448221615)*(1852./3600.)*x.tas/x.v;
    const double scaleNow=f.jet/force(n/f.factor,x.mach);
    q.force=lag(q.force,.5*(q.jet+f.jet)-k*aNow,dt,6);
    q.err=lag(q.err,e,dt,2);
    q.a=lag(q.a,aNow,dt,.6);
    q.slope=lag(q.slope,(f.jet-q.jet)/dt,dt,.7);
    q.fast=lag(q.fast,aNow,dt,.16);
    q.v=x.v; q.jet=f.jet; q.age+=dt;
    // Predict the minimum along the trajectory, including a possible
    // reversal before the horizon. IAS^2 is a local kinetic energy proxy.
    // Use observed acceleration once, adding only change in delivered thrust.
    constexpr double horizon=4.2;
    const double a=q.fast<q.a ? q.fast : q.a;
    const double jerk=clamp(q.slope/k,-.12,.12);
    const double t=jerk>0 ? clamp(-a/jerk,0.,horizon) : horizon;
    q.projected=x.v+clamp(t*(a+.5*t*jerk),-x.v,0.);
    q.loss=clamp((x.v-q.projected)*(x.v+q.projected)/((x.v-x.vls)*(x.v+x.vls)),0.,1.);
    // Gradually restore stock recovery authority as the reserve is spent.
    q.urgency=smooth((q.loss-.4)/.6);
    const double eq=inverse(q.force,scaleNow,x.mach,f.factor);
    const double forecast=x.v+5*clamp(q.a,-.65,.65)+12.5*clamp(q.slope/k,-.12,.12);
    const double targetForce=q.force+k*clamp((x.target-forecast)/6,-.30,.30);
    const double aim=clamp(inverse(targetForce,scaleNow,x.mach,f.factor),eq-4,eq+4);
    // No quiet-speed entry requirement. Blend by elapsed valid track time.
    q.active=clamp(q.age-4,0.,3.);
    const double w=smooth(q.active/3.)*smooth((x.ra-500)/200);
    q.weight=w;
    if (w<=0) return base;
    double change=clamp(aim-u,-5,5);
    double goal=aim;
    if (w>.99999) {
      const double anticipated=q.err+5*(f.jet-q.force)/k;
      const double trim=inverse(q.force+k*clamp(-anticipated/15,-.15,.15),scaleNow,x.mach,f.factor);
      goal=trim+(aim-trim)*smooth((std::abs(e)-.5)/.5);
      if (std::abs(e)>1 || std::abs(q.a)>.24) q.correcting=true;
      if (std::abs(e)<.25 && std::abs(q.a)<.06 && std::abs(u-eq)<.5) q.correcting=false;
    }
    if (w<.99999 || q.correcting) {
      q.moving=q.direction=0; q.same=0;
    } else {
      const double offset=goal-u;
      const int dir=(offset>0)-(offset<0);
      if (std::abs(offset)<.5 || dir!=q.direction) q.same=0;
      q.direction=dir;
      if (std::abs(offset)>=.5) q.same+=dt;
      if (q.moving && (dir!=q.moving || std::abs(offset)<.15)) q.moving=0;
      if (!q.moving && q.same>=.75) q.moving=dir;
      change=q.moving ? clamp(offset,-1.5,1.5) : 0.;
    }
    // Keep an ordinary correction slow even when the previous demand
    // is far from equilibrium. Release the limit progressively for
    // sustained error. A new target updates q.err without delay.
    const double limit=clamp(.05+.16*std::abs(q.err)+.22*std::abs(q.a),.05,5.);
    change=clamp(change,-limit,limit);
    // Do not add a cut below target while losing speed. Likewise do
    // not add power above target while accelerating in normal tracking.
    if (e<0 && q.a<0 && change<0) change=0;
    if (e>0 && q.a>0 && change>0) change=0;
    // The energy guard can only raise the proposed rate. At predicted
    // exhaustion it preserves any larger stock increase and cancels cuts.
    // Blend inside the normal entry and radio-height transitions.
    const double recovery=base>0 ? base : 0.;
    if (change<recovery) change+=q.urgency*(recovery-change);
    return base+w*(change-base);
  }
  double previousTarget{};
  int previousConfig{};
 public:
  double step(const Inputs& x, const Frame& f, double base) {
    if (!(x.speed && !x.machMode && (f.landingConfig == 4 || f.landingConfig == 5) && f.bothRunning && f.simRate==1 &&
          x.dt>0 && x.dt<=.125 && std::isfinite(base) && std::isfinite(x.target) &&
          x.vls>0 && static_cast<float>(x.target)>x.vls && x.v>x.vls && x.ra>500 && std::abs(x.n1-x.n2)<2)) {
      q={}; return base;
    }
    const bool reset=q.initialized && f.landingConfig!=previousConfig;
    previousConfig=f.landingConfig;
    if (reset) { q={}; return base; }
    // A validated source change at the same target changes no dynamics.
    // A moving target must not continually restart the thrust observer.
    if (q.initialized && x.target!=previousTarget) {
      q.err=x.v-x.target;
      q.direction=q.moving=0;
      q.same=0;
      q.correcting=true;
    }
    previousTarget=x.target;
    return glide(x,f,.5*(x.n1+x.n2),base);
  }
};
}  // namespace approach_speed
