// Adapted from FlyByWire Simulations' A32NX wing anti-ice system.
// SPDX-License-Identifier: GPL-3.0
// CEB DSC-30-20 and DSC-36-20. Each wing has two separate branches.
// Keep the original aggregate duct volume, exhaust coefficient and nominal
// regulator calibration per wing pending A330 component data.
use super::*;
use crate::ice_logic::WingTest;
use systems::pneumatic::WingAntiIcePushButtonMode;
use uom::si::{pressure::bar, temperature_interval};

struct Opening(f64);

impl ControllerSignal<PressureRegulatingValveSignal> for Opening {
    fn signal(&self) -> Option<PressureRegulatingValveSignal> {
        Some(PressureRegulatingValveSignal::new(Ratio::new::<ratio>(
            self.0,
        )))
    }
}

struct Branch {
    valve: DefaultValve,
    regulator: PidController,
    pipe: PneumaticPipe,
    exhaust: PneumaticExhaust,
    pressurized: bool,
    low: bool,
    high: bool,
    open_on_ground: Duration,
    output: [VariableIdentifier; 7],
}

impl Branch {
    fn new(ctx: &mut InitContext, number: usize) -> Self {
        Self {
            valve: DefaultValve::new_closed(),
            regulator: PidController::new(0.05, 0.01, 0., 0., 1., 22.5, 1.),
            pipe: PneumaticPipe::new(
                Volume::new::<cubic_meter>(1.),
                Pressure::new::<psi>(14.7),
                ThermodynamicTemperature::new::<degree_celsius>(15.),
            ),
            exhaust: PneumaticExhaust::new(0.129, 0.129, Pressure::new::<psi>(0.)),
            pressurized: false,
            low: false,
            high: false,
            open_on_ground: Duration::ZERO,
            output: [
                "VALVE_CLOSED",
                "LOW_PRESSURE",
                "HIGH_PRESSURE",
                "CONSUMER_PRESSURE",
                "CONSUMER_TEMPERATURE",
                "GROUND_OPEN_SECONDS",
                "FLOW_KG_S",
            ]
            .map(|field| ctx.get_identifier(format!("PNEU_WING_ANTI_ICE_{number}_{field}"))),
        }
    }

    fn update(
        &mut self,
        ctx: &UpdateContext,
        supply: &mut impl PneumaticContainer,
        command: bool,
        ground: bool,
    ) {
        let ambient = ctx.ambient_pressure();
        self.pressurized = supply.pressure() > ambient + Pressure::new::<psi>(10.);
        self.regulator.change_setpoint(ambient.get::<psi>() + 22.5);
        self.regulator
            .next_control_output(self.pipe.pressure().get::<psi>(), Some(ctx.delta()));
        let target = if self.pressurized && command {
            self.regulator.output().max(0.01)
        } else {
            0.
        };
        self.valve.update_open_amount(&Opening(target));
        self.exhaust.update_move_fluid(ctx, &mut self.pipe);
        let cooling = (ctx.ambient_temperature().get::<degree_celsius>()
            - self.pipe.temperature().get::<degree_celsius>())
            * 0.1
            * ctx.delta_as_secs_f64();
        self.pipe.update_temperature(TemperatureInterval::new::<
            temperature_interval::degree_celsius,
        >(cooling));
        self.valve
            .update_move_fluid_with_transfer_speed(ctx, supply, &mut self.pipe, 1.2);
        let pressure = self.pipe.pressure() - ambient;
        self.low = self.valve.is_open() && pressure <= Pressure::new::<bar>(1.);
        self.high = self.valve.is_open() && pressure >= Pressure::new::<bar>(2.1);
        self.open_on_ground = if ground && self.valve.is_open() {
            self.open_on_ground + ctx.delta()
        } else {
            Duration::ZERO
        };
    }

    fn write(&self, writer: &mut SimulatorWriter) {
        writer.write(&self.output[0], !self.valve.is_open());
        writer.write(&self.output[1], self.low);
        writer.write(&self.output[2], self.high);
        writer.write(&self.output[3], self.pipe.pressure());
        writer.write(&self.output[4], self.pipe.temperature());
        writer.write(&self.output[5], self.open_on_ground.as_secs_f64());
        writer.write(
            &self.output[6],
            self.exhaust
                .fluid_flow()
                .get::<uom::si::mass_rate::kilogram_per_second>(),
        );
    }
}

pub(super) struct WingAntiIceComplex {
    // Preserve legacy channels 1 left and 2 right. Additional channels are 3 left and 4 right.
    branches: [Branch; 4],
    relay: WingTest,
    selected: bool,
    powered: bool,
    command: bool,
    output: [VariableIdentifier; 4],
}

impl WingAntiIceComplex {
    pub fn new(ctx: &mut InitContext) -> Self {
        Self {
            branches: [1, 2, 3, 4].map(|n| Branch::new(ctx, n)),
            relay: WingTest::default(),
            selected: false,
            powered: false,
            command: false,
            output: ["SYSTEM_SELECTED", "SYSTEM_ON", "HAS_FAULT", "GROUND_TIMER"]
                .map(|field| ctx.get_identifier(format!("PNEU_WING_ANTI_ICE_{field}"))),
        }
    }

    pub fn update(
        &mut self,
        ctx: &UpdateContext,
        supplies: &mut [impl PneumaticContainer; 2],
        mode: WingAntiIcePushButtonMode,
        lgciu: [&impl LgciuWeightOnWheels; 2],
    ) {
        self.selected = mode == WingAntiIcePushButtonMode::On;
        let ground = !(lgciu[0].left_gear_extended(false) || lgciu[1].right_gear_extended(false));
        self.command = self
            .relay
            .update(self.selected, self.powered, ground, ctx.delta());
        for (i, branch) in self.branches.iter_mut().enumerate() {
            branch.update(ctx, &mut supplies[i % 2], self.command, ground);
        }
    }
}

impl WingAntiIceSelected for WingAntiIceComplex {
    fn is_wai_selected(&self) -> bool {
        self.selected
    }
}

impl SimulationElement for WingAntiIceComplex {
    fn receive_power(&mut self, buses: &impl ElectricalBuses) {
        self.powered = buses.is_powered(ElectricalBusType::DirectCurrentEssentialShed);
    }

    fn write(&self, writer: &mut SimulatorWriter) {
        let fault = self
            .branches
            .iter()
            .any(|b| b.valve.is_open() != self.command || b.low);
        writer.write(&self.output[0], self.selected);
        writer.write(&self.output[1], self.command);
        writer.write(&self.output[2], fault);
        writer.write(&self.output[3], self.relay.elapsed().as_secs_f64());
        for branch in &self.branches {
            branch.write(writer);
        }
    }
}

#[cfg(test)]
impl WingAntiIceComplex {
    pub fn is_wai_valve_closed(&self, i: usize) -> bool {
        !self.branches[i].valve.is_open() && !self.branches[i + 2].valve.is_open()
    }
    pub fn wai_consumer_pressure(&self, i: usize) -> Pressure {
        self.branches[i].pipe.pressure()
    }
    pub fn wai_timer(&self) -> Duration {
        self.relay.elapsed()
    }
    pub fn wai_consumer_temperature(&self, i: usize) -> ThermodynamicTemperature {
        self.branches[i].pipe.temperature()
    }
    pub fn wai_valve_controller_on(&self, _: usize) -> bool {
        self.command
    }
    pub fn is_precoooler_pressurised(&self, i: usize) -> bool {
        self.branches[i].pressurized && self.branches[i + 2].pressurized
    }
    pub fn wai_mass_flow(&self, i: usize) -> MassRate {
        self.branches[i].exhaust.fluid_flow() + self.branches[i + 2].exhaust.fluid_flow()
    }
}
