//! A330-941 AIR control. CEB DSC-21-10 and DSC-36.
//! Keep FCV commands, settled valve feedback and measured mass flow distinct.
use systems::{
    air_conditioning::{Air, OutflowValveSignal, OverheadFlowSelector, PackFlowValveSignal},
    pneumatic::{EngineModeSelector, EngineState, PneumaticValveSignal},
    shared::{ControllerSignal, EngineStartState, PackFlowValveState, PneumaticBleed},
    simulation::{
        InitContext, Read, SimulationElement, SimulatorReader, SimulatorWriter, UpdateContext,
        VariableIdentifier, Write,
    },
};
use uom::si::{
    f64::*, mass_rate::kilogram_per_second, pressure::psi, ratio::percent,
    thermodynamic_temperature::degree_celsius, velocity::meter_per_second,
};

// DSC-21-10-30 and DSC-36-10-20. The 1 C error bands are simulation
// estimates. The BMC separately confirms sustained demand before regulating.
pub(super) fn unmet_cooling(zone: f64, selected: f64, duct: f64, target: f64) -> bool {
    zone > selected + 1. && target < zone && duct > target + 1.
}

pub(super) fn allow_reduced_bleed(cooling: bool, wing_anti_ice: bool) -> bool {
    cooling && !wing_anti_ice
}

fn hysteresis(active: bool, value: f64, high: f64, low: f64) -> bool {
    value > high || (active && value >= low)
}

// DSC-21-10-30. Include valve feedback when both packs are selected but only one is open.
fn high_flow(apu_supply: bool, this_open: bool, other_allowed: bool, other_open: bool) -> bool {
    apu_supply || !other_allowed || (this_open && !other_open)
}

fn demand(
    selector: OverheadFlowSelector,
    passengers: usize,
    boost: bool,
    failed: bool,
    temperature: f64,
) -> f64 {
    // The FCOM gives the endpoints but not the AUTO schedule or temperature derate slope.
    let requested = match selector {
        OverheadFlowSelector::Lo => 80.,
        OverheadFlowSelector::Hi => 120.,
        _ => 80. + 20. * (passengers as f64 / 300.).min(1.),
    };
    let normal: f64 = if failed {
        80.
    } else if boost {
        125.
    } else {
        requested
    };
    (normal - (temperature - 240.).max(0.) * 2.).max(80.)
}

#[derive(Default)]
struct StartInhibit {
    ignition: bool,
    window: f64,
    delay: f64,
}
impl StartInhibit {
    fn active(&mut self, dt: f64, ground: bool, ignition: bool, starting: bool) -> bool {
        if ground && ignition && !self.ignition {
            self.window = 30.;
        }
        self.ignition = ignition;
        if !ground || !ignition {
            self.window = 0.;
        }
        if !ground {
            self.delay = 0.;
        }
        if starting {
            self.window = 0.;
            if ground {
                self.delay = 60.;
            }
        }
        let inhibit = starting || self.window > 0. || self.delay > 0.;
        self.window = (self.window - dt).max(0.);
        if !starting {
            self.delay = (self.delay - dt).max(0.);
        }
        inhibit
    }
}

pub struct Pack {
    id: usize,
    bleed_id: VariableIdentifier,
    fault_id: VariableIdentifier,
    starter_id: VariableIdentifier,
    n3_id: VariableIdentifier,
    failed: bool,
    crank: bool,
    bleed: f64,
    start: StartInhibit,
    position: f64,
    flow: f64,
    requested: f64,
    compressor: f64,
    tcv: f64,
    comp_hot: bool,
    outlet_hot: bool,
    mismatch: f64,
    pub trim_trip: bool,
    pub fault: bool,
    outputs: [VariableIdentifier; 7],
}
impl Pack {
    pub fn new(ctx: &mut InitContext, id: usize) -> Self {
        Self {
            id,
            bleed_id: ctx.get_identifier(format!(
                "PNEU_ENG_{}_BLEED_TEMPERATURE_SENSOR_TEMPERATURE",
                id
            )),
            fault_id: ctx.get_identifier(format!("OVHD_PNEU_ENG_{}_BLEED_PB_HAS_FAULT", id)),
            starter_id: ctx.get_identifier(format!("PNEU_ENG_{}_STARTER_VALVE_OPEN", id)),
            n3_id: ctx.get_identifier(format!("ENGINE_N2:{}", id)),
            failed: false,
            crank: false,
            bleed: 0.,
            start: StartInhibit::default(),
            position: 0.,
            flow: 0.,
            requested: 0.,
            compressor: 15.,
            tcv: 0.,
            comp_hot: false,
            outlet_hot: false,
            mismatch: 0.,
            trim_trip: false,
            fault: false,
            outputs: [
                "FLOW_PCT",
                "DEMAND_PCT",
                "COMP_C",
                "TCV",
                "COMP_HOT",
                "OUTLET_HOT",
                "START_INHIBIT",
            ]
            .map(|s| ctx.get_identifier(format!("COND_PACK_{}_{}", id, s))),
        }
    }

    pub fn update_pair(
        packs: &mut [Self; 2],
        context: &UpdateContext,
        pneumatic: &(impl EngineStartState + PackFlowValveState + PneumaticBleed),
        selector: OverheadFlowSelector,
        passengers: usize,
        normal_kg_s: f64,
        enabled: [bool; 2],
        powered: [bool; 2],
        outlet: [f64; 2],
    ) {
        let dt = context.delta_as_secs_f64();
        let ground = context.is_on_ground();
        let cross = pneumatic.engine_crossbleed_is_on();
        let failed = packs.iter().any(|p| p.failed);
        let valves = [0, 1].map(|i| pneumatic.pack_flow_valve_is_open(packs[i].id));
        let inhibited = [0, 1].map(|i| {
            let state = pneumatic.engine_state(i + 1);
            let ignition = pneumatic.engine_mode_selector() == EngineModeSelector::Ignition
                && state != EngineState::On;
            let start = packs[i].crank;
            packs[i].start.active(dt, ground, ignition, start)
        });
        let allowed = [0, 1].map(|i| {
            let inlet = pneumatic
                .pack_flow_valve_inlet_pressure(i + 1)
                .map(|p| p.get::<psi>())
                .unwrap_or(0.);
            enabled[i]
                && !inhibited[i]
                && !(cross && inhibited[1 - i])
                && !packs[i].comp_hot
                && inlet >= if packs[i].position > 0. { 6. } else { 8. }
        });
        for i in 0..2 {
            let p = &mut packs[i];
            let open = valves[i];
            let mass = pneumatic
                .pack_flow_valve_air_flow(p.id)
                .get::<kilogram_per_second>()
                .max(0.);
            let actual = 100. * mass / normal_kg_s;
            p.flow += (actual - p.flow) * (dt * 2.).min(1.);
            p.requested = if !powered[i] {
                120.
            } else if !allowed[i] {
                0.
            } else {
                demand(
                    selector,
                    passengers,
                    high_flow(pneumatic.apu_bleed_is_on(), open, allowed[1 - i], valves[1 - i]),
                    failed,
                    p.bleed,
                )
            };
            // Integral feedback drives the actual DefaultValve feeding the pack.
            p.position = if !powered[i] {
                1.
            } else if !allowed[i] {
                0.
            } else {
                (p.position + dt.min(0.1) * 0.1 * (normal_kg_s * p.requested / 100. - mass))
                    .clamp(0.001, 1.)
            };
            // Reduced-order thermal model. No ACM map or TCV calibration is available.
            let oat = context.ambient_temperature().get::<degree_celsius>();
            let inlet = if open && mass > 0.01 {
                p.bleed.max(oat)
            } else {
                oat
            };
            let target = if open && mass > 0.01 {
                oat + 0.72 * (inlet - oat) + 35. * (p.flow / 100.).min(1.25)
            } else {
                oat
            };
            p.compressor += (target - p.compressor) * (dt / 5.).min(1.);
            p.tcv = if open {
                ((outlet[i] + 5.) / (inlet + 5.).max(1.)).clamp(0., 1.)
            } else {
                0.
            };
            p.comp_hot = hysteresis(p.comp_hot, p.compressor, 260., 180.);
            p.outlet_hot = hysteresis(p.outlet_hot, outlet[i], 95., 60.);
            p.mismatch = if powered[i] && open != allowed[i] {
                p.mismatch + dt
            } else {
                0.
            };
            p.fault = p.comp_hot || p.outlet_hot || p.mismatch > if open { 30. } else { 17. };
        }
    }
}
impl ControllerSignal<PackFlowValveSignal> for Pack {
    fn signal(&self) -> Option<PackFlowValveSignal> {
        Some(PackFlowValveSignal::new(Ratio::new::<percent>(
            100. * self.position,
        )))
    }
}
impl SimulationElement for Pack {
    fn read(&mut self, reader: &mut SimulatorReader) {
        self.bleed = reader.read(&self.bleed_id);
        self.failed = reader.read(&self.fault_id);
        let n3: f64 = reader.read(&self.n3_id);
        let starter: bool = reader.read(&self.starter_id);
        self.crank = starter && n3 < 50.; // Headwind maps the core speed to N2.
    }
    fn write(&self, writer: &mut SimulatorWriter) {
        let [flow, request, comp, tcv, comp_hot, outlet_hot, inhibit] = &self.outputs;
        writer.write(flow, self.flow);
        writer.write(request, self.requested);
        writer.write(comp, self.compressor);
        writer.write(tcv, self.tcv);
        writer.write(comp_hot, self.comp_hot);
        writer.write(outlet_hot, self.outlet_hot);
        writer.write(
            inhibit,
            self.start.delay > 0. || self.start.window > 0. || self.crank,
        );
    }
}

pub struct RamAir {
    selector: VariableIdentifier,
    position_id: VariableIdentifier,
    flow_id: VariableIdentifier,
    selected: bool,
    position: f64,
    pub intake: Air,
    pub assist: bool,
}
impl RamAir {
    pub fn new(ctx: &mut InitContext) -> Self {
        Self {
            selector: ctx.get_identifier("AIRCOND_RAMAIR_TOGGLE".to_owned()),
            position_id: ctx.get_identifier("COND_RAM_POSITION".to_owned()),
            flow_id: ctx.get_identifier("COND_RAM_FLOW".to_owned()),
            selected: false,
            position: 0.,
            intake: Air::new(),
            assist: false,
        }
    }
    pub fn update(&mut self, context: &UpdateContext, ditch: bool, differential: Pressure) {
        let open = self.selected && !ditch;
        // Travel time and capture area are estimates.
        let step = context.delta_as_secs_f64() / 2.;
        self.position = (self.position + if open { step } else { -step }).clamp(0., 1.);
        self.assist = open && differential.get::<psi>() < 1.;
        let flow = if self.assist {
            context.true_airspeed().get::<meter_per_second>().max(0.) * 0.008 * self.position
        } else {
            0.
        };
        self.intake
            .set_flow_rate(MassRate::new::<kilogram_per_second>(flow));
        self.intake.set_pressure(context.ambient_pressure());
        self.intake.set_temperature(context.ambient_temperature());
    }
}
impl SimulationElement for RamAir {
    fn read(&mut self, reader: &mut SimulatorReader) {
        self.selected = reader.read(&self.selector);
    }
    fn write(&self, writer: &mut SimulatorWriter) {
        writer.write(&self.position_id, self.position);
        writer.write(
            &self.flow_id,
            self.intake.flow_rate().get::<kilogram_per_second>(),
        );
    }
}

pub struct HalfOpen(pub f64);
impl ControllerSignal<OutflowValveSignal> for HalfOpen {
    fn signal(&self) -> Option<OutflowValveSignal> {
        if self.0 < 49. {
            Some(OutflowValveSignal::new_open())
        } else if self.0 > 51. {
            Some(OutflowValveSignal::new_closed())
        } else {
            None
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn cooling_request_tracks_measured_deficit_and_wing_selection() {
        assert!(!unmet_cooling(24., 24., 21., 17.));
        assert!(!unmet_cooling(29., 24., 17., 17.));
        assert!(!unmet_cooling(29., 24., 31., 29.));
        assert!(unmet_cooling(29., 24., 21., 17.));
        assert!(allow_reduced_bleed(true, false));
        assert!(!allow_reduced_bleed(false, false));
        assert!(!allow_reduced_bleed(false, true));
        assert!(!allow_reduced_bleed(true, true));
    }

    #[test]
    fn single_pack_and_passenger_regulation() {
        use OverheadFlowSelector::{Hi, Lo, Norm};
        assert!(!high_flow(false, false, true, false));
        assert!(!high_flow(false, true, true, true));
        assert!(high_flow(false, true, true, false));
        assert!(high_flow(false, true, false, true));
        assert!(high_flow(true, true, true, true));
        for (pax, auto) in [(0, 80.), (150, 90.), (300, 100.), (999, 100.)] {
            assert_eq!(demand(Norm, pax, false, false, 200.), auto);
            assert_eq!(demand(Lo, pax, false, false, 200.), 80.);
            assert_eq!(demand(Hi, pax, false, false, 200.), 120.);
            for selector in [Lo, Norm, Hi] {
                assert_eq!(demand(selector, pax, true, false, 200.), 125.);
            }
        }
    }

    #[test]
    fn ground_start_sequence() {
        let mut s = StartInhibit::default();
        for _ in 0..30 {
            assert!(s.active(1., true, true, false));
        }
        assert!(!s.active(1., true, true, false));
        assert!(s.active(1., true, true, true));
        for _ in 0..60 {
            assert!(s.active(1., true, false, false));
        }
        assert!(!s.active(1., true, false, false));
        assert!(s.active(1., false, true, true));
        assert!(!s.active(1., false, true, false));
    }
    #[test]
    fn pack_limits_and_temperature_reset() {
        use OverheadFlowSelector::*;
        assert_eq!(demand(Lo, 400, true, false, 200.), 125.);
        assert_eq!(demand(Hi, 400, true, true, 200.), 80.);
        assert_eq!(demand(Hi, 400, false, false, 200.), 120.);
        assert!(demand(Norm, 300, false, false, 200.) > demand(Norm, 60, false, false, 200.));
        assert!(demand(Hi, 400, false, false, 245.) < 120.);
        for (high, low) in [(260., 180.), (95., 60.)] {
            assert!(!hysteresis(false, high, high, low));
            assert!(hysteresis(false, high + 1., high, low));
            assert!(hysteresis(true, low, high, low));
            assert!(!hysteresis(true, low - 1., high, low));
        }
    }
}
