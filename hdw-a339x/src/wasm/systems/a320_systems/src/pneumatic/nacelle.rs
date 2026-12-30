// SPDX-License-Identifier: GPL-3.0
// DSC-30-30-10/20, Trent 7000 effectivity. Each inlet draws from its own
// compressor upstream of the aircraft bleed valves. The available HP chamber
// approximates the stage 3 tap. Volumes, flow and valve travel need calibration.
use super::*;
use crate::ice_logic::CowlRegulator;
use uom::si::mass_rate::kilogram_per_second;

struct Position(f64);

impl ControllerSignal<PressureRegulatingValveSignal> for Position {
    fn signal(&self) -> Option<PressureRegulatingValveSignal> {
        Some(PressureRegulatingValveSignal::new(Ratio::new::<ratio>(
            self.0,
        )))
    }
}

pub(super) struct Nacelle {
    select_id: VariableIdentifier,
    output: [VariableIdentifier; 7],
    selected: bool,
    powered: bool,
    feed: ElectricalBusType,
    regulator: CowlRegulator,
    shutoff: DefaultValve,
    regulating: DefaultValve,
    intermediate: PneumaticPipe,
    inlet: PneumaticPipe,
    exhaust: PneumaticExhaust,
    supply_psi: f64,
    outlet_psi: f64,
}

impl Nacelle {
    pub fn new(ctx: &mut InitContext, n: usize, feed: ElectricalBusType) -> Self {
        let duct = |volume| {
            PneumaticPipe::new(
                Volume::new::<cubic_meter>(volume),
                Pressure::new::<psi>(14.7),
                ThermodynamicTemperature::new::<degree_celsius>(15.),
            )
        };
        Self {
            select_id: ctx.get_identifier(format!("BUTTON_OVHD_ANTI_ICE_ENG_{n}_POSITION")),
            output: [
                "PRSOV_OPEN",
                "PRV_PCT",
                "SUPPLY_PSI",
                "OUTLET_PSI",
                "FLOW_KG_S",
                "OPERATIONAL",
                "INLET_C",
            ]
            .map(|field| ctx.get_identifier(format!("A339_NAI_{n}_{field}"))),
            selected: false,
            powered: false,
            feed,
            regulator: CowlRegulator::default(),
            shutoff: DefaultValve::new_closed(),
            regulating: DefaultValve::new_closed(),
            intermediate: duct(0.1),
            inlet: duct(0.3),
            exhaust: PneumaticExhaust::new(1.0, 1.0, Pressure::new::<psi>(0.)),
            supply_psi: 0.,
            outlet_psi: 0.,
        }
    }

    pub fn update(&mut self, ctx: &UpdateContext, hp: &mut impl PneumaticContainer) {
        let ambient = ctx.ambient_pressure();
        self.supply_psi = (hp.pressure() - ambient).get::<psi>().max(0.);
        self.regulator.update(
            self.selected,
            self.powered,
            self.supply_psi,
            self.outlet_psi,
            ctx.delta_as_secs_f64(),
        );
        self.shutoff
            .update_open_amount(&Position(self.regulator.shutoff));
        self.regulating
            .update_open_amount(&Position(self.regulator.regulating));
        self.exhaust.update_move_fluid(ctx, &mut self.inlet);
        // No return path to the HP compressor or to the other engine.
        if hp.pressure() > self.intermediate.pressure() {
            self.shutoff
                .update_move_fluid(ctx, hp, &mut self.intermediate);
        }
        if self.intermediate.pressure() > self.inlet.pressure() {
            self.regulating
                .update_move_fluid(ctx, &mut self.intermediate, &mut self.inlet);
        }
        self.outlet_psi = (self.inlet.pressure() - ambient).get::<psi>().max(0.);
    }
}

impl SimulationElement for Nacelle {
    fn read(&mut self, reader: &mut SimulatorReader) {
        self.selected = reader.read(&self.select_id);
    }

    fn receive_power(&mut self, buses: &impl ElectricalBuses) {
        // Provisional control feed shared with the engine's bleed control.
        self.powered = buses.is_powered(self.feed);
    }

    fn write(&self, writer: &mut SimulatorWriter) {
        let flow = self.exhaust.fluid_flow().get::<kilogram_per_second>();
        writer.write(&self.output[0], self.shutoff.is_open());
        writer.write(&self.output[1], self.regulator.regulating * 100.);
        writer.write(&self.output[2], self.supply_psi);
        writer.write(&self.output[3], self.outlet_psi);
        writer.write(&self.output[4], flow);
        writer.write(
            &self.output[5],
            self.regulator
                .delivering(self.supply_psi, self.outlet_psi, flow),
        );
        writer.write(
            &self.output[6],
            self.inlet.temperature().get::<degree_celsius>(),
        );
    }
}
