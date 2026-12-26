// A330-941 hydraulic system monitoring unit. DSC-29-10-20 and DSC-29-20.
// Source order: G1, G2, B1, Y2, electric G/B/Y. No hydraulic crossfeed.
use super::*;

// Cargo isolation must act on this consumer even if the priority valve is open.
pub(super) struct FlapSupply(pub(super) Pressure);

impl SectionPressure for FlapSupply {
    fn pressure(&self) -> Pressure { self.0 }
    fn pressure_downstream_leak_valve(&self) -> Pressure { self.0 }
    fn pressure_downstream_priority_valve(&self) -> Pressure { self.0 }
    fn is_pressure_switch_pressurised(&self) -> bool { self.0.get::<psi>() > 1750. }
}

pub(super) struct Source {
    off_id: VariableIdentifier,
    press_id: VariableIdentifier,
    fail_id: VariableIdentifier,
    command_id: VariableIdentifier,
    powered_id: VariableIdentifier,
    fault_id: VariableIdentifier,
    run_id: VariableIdentifier,
    off: bool,
    pressed: bool,
    previous_press: bool,
    manual: bool,
    failed: bool,
    powered: bool,
    commanded: bool,
    running: bool,
    fault: bool,
    low_time: f64,
}

impl Source {
    fn new(context: &mut InitContext, name: &str) -> Self {
        let mut id = |suffix: &str| context.get_identifier(format!("A339_HYD_{}_{}", name, suffix));
        Self {
            off_id: id("OFF"),
            press_id: id("PRESS"),
            fail_id: id("FAIL"),
            command_id: id("CMD"),
            powered_id: id("POWERED"),
            fault_id: id("FAULT"),
            run_id: id("RUN"),
            off: false,
            pressed: false,
            previous_press: false,
            manual: false,
            failed: false,
            powered: false,
            commanded: false,
            running: false,
            fault: false,
            low_time: 0.,
        }
    }

    fn set_demand(&mut self, automatic: bool, overheat: bool) {
        if self.off || !self.powered || overheat {
            self.manual = false;
        } else if self.pressed && !self.previous_press {
            self.manual = true;
        }
        self.previous_press = self.pressed;
        self.commanded = !self.off && (automatic || self.manual);
        self.running = self.commanded && self.powered && !overheat;
    }

    fn monitor(&mut self, dt: f64, circuit: &HydraulicCircuit, index: usize, inhibit: bool,
               standby_blue: bool, hot: bool) {
        let tank = circuit.reservoir();
        let low = !circuit.pump_section_switch_pressurised(index);
        // Allow a motor to spin up before annunciating a sustained pressure loss.
        self.low_time = if self.commanded && low && !inhibit { self.low_time + dt } else { 0. };
        self.fault = hot || tank.is_overheating() || (!self.off && (!standby_blue || self.running)
            && (tank.is_low_level() || tank.is_low_air_pressure() || self.low_time >= 3.));
    }
}

impl PumpController for Source {
    fn should_pressurise(&self) -> bool {
        self.running && !self.failed
    }
}

#[derive(Default)]
struct Automatic {
    gear_request: bool,
    gear_seconds: f64,
    yellow: bool,
    green_low_seconds: Option<f64>,
    isolate: bool,
    lubricate: bool,
    deploy: bool,
}

impl Automatic {
    fn step(&mut self, dt: f64, flying: bool, fast: bool, running: [bool; 2], up: bool,
            flaps: bool, low: [bool; 3]) {
        let single = running[0] != running[1];
        let both_stopped = !running[0] && !running[1];
        let gear = flying && fast && single && up;
        if gear && !self.gear_request {
            self.gear_seconds = 25.;
        } else {
            self.gear_seconds = (self.gear_seconds - dt).max(0.);
        }
        if !flying || !single {
            self.gear_seconds = 0.;
        }
        self.gear_request = gear;
        self.yellow = !both_stopped && (self.yellow || (flying && fast && !running[1] && flaps));

        if !flying && !low[0] {
            self.green_low_seconds = None;
        } else if low[0] || self.green_low_seconds.is_some() {
            self.green_low_seconds = Some(self.green_low_seconds.unwrap_or(0.) + dt);
        }
        let combined = low[1] || low[2];
        self.lubricate = self.green_low_seconds.unwrap_or(0.) >= 150. && !combined;
        self.isolate = self.green_low_seconds.is_some() && !self.lubricate;
        self.deploy = flying && (both_stopped || (low[0] && combined));
    }
}

pub(super) struct Hsmu {
    pub(super) pumps: [Source; 7],
    automatic: Automatic,
    flap_id: VariableIdentifier,
    prim_ids: [VariableIdentifier; 2],
    flaps: bool,
    prim_lost: bool,
    pub(super) cargo: bool,
    cargo_id: VariableIdentifier,
}

impl Hsmu {
    pub(super) fn new(context: &mut InitContext) -> Self {
        Self {
            pumps: ["G1", "G2", "B1", "Y2", "G", "B", "Y"].map(|name| Source::new(context, name)),
            automatic: Automatic::default(),
            flap_id: context.get_identifier("FLAPS_HANDLE_INDEX".to_owned()),
            // Headwind's legacy flight controls have no A330 PRIM bus yet.
            prim_ids: [1, 3].map(|n| context.get_identifier(format!("A339_PRIM_{}_FAULT", n))),
            flaps: false,
            prim_lost: false,
            cargo: false,
            cargo_id: context.get_identifier("A339_HYD_CARGO".to_owned()),
        }
    }

    pub(super) fn deploy(&self) -> bool { self.automatic.deploy }
    pub(super) fn isolate(&self) -> bool { self.automatic.isolate }

    pub(super) fn update(&mut self, context: &UpdateContext, running: [bool; 2], up: bool,
        fire: [bool; 2], cargo: bool, circuits: [&HydraulicCircuit; 3], motors: [&ElectricPump; 3]) {
        let dt = context.delta().as_secs_f64();
        let flying = context.is_in_flight();
        let fast = context.indicated_airspeed() > Velocity::new::<knot>(100.);
        self.cargo = !flying && cargo;
        self.automatic.step(dt, flying, fast, running, up, self.flaps,
            circuits.map(|c| c.reservoir().is_low_level()));

        for (i, (system, section, engine)) in [(0, 0, 0), (0, 1, 1), (1, 0, 0), (2, 0, 1)].into_iter().enumerate() {
            let p = &mut self.pumps[i];
            p.commanded = !p.off && !fire[engine] && !(system == 0 && self.automatic.lubricate);
            p.running = p.commanded && !(system == 0 && self.automatic.isolate);
            p.monitor(dt, circuits[system], section, !flying && !running[engine], false, false);
        }
        let hot = motors.map(|motor| motor.is_overheating());
        self.pumps[4].set_demand(self.automatic.gear_seconds > 0., hot[0]);
        self.pumps[5].set_demand(flying && !running[0] && self.prim_lost, hot[1]);
        let priority = self.automatic.gear_seconds > 0. && self.pumps[4].running;
        self.pumps[6].set_demand(self.cargo || (self.automatic.yellow && !priority), hot[2]);
        for i in 0..3 {
            self.pumps[i + 4].monitor(dt, circuits[i], [2, 1, 1][i], false, i == 1, hot[i]);
        }
    }
}

impl SimulationElement for Hsmu {
    fn read(&mut self, reader: &mut SimulatorReader) {
        let handle: f64 = reader.read(&self.flap_id);
        self.flaps = handle > 0.;
        self.prim_lost = self.prim_ids.iter().any(|id| reader.read(id));
        for p in &mut self.pumps {
            p.off = reader.read(&p.off_id);
            p.pressed = reader.read(&p.press_id);
            p.failed = reader.read(&p.fail_id);
        }
    }

    fn receive_power(&mut self, buses: &impl ElectricalBuses) {
        for p in &mut self.pumps[..4] { p.powered = true; }
        self.pumps[4].powered = buses.is_powered(A320Hydraulic::GREEN_ELEC_PUMP_SUPPLY_POWER_BUS);
        self.pumps[5].powered = buses.is_powered(A320Hydraulic::BLUE_ELEC_PUMP_SUPPLY_POWER_BUS);
        self.pumps[6].powered = buses.is_powered(A320Hydraulic::YELLOW_ELEC_PUMP_SUPPLY_POWER_BUS);
    }

    fn write(&self, writer: &mut SimulatorWriter) {
        writer.write(&self.cargo_id, self.cargo);
        for p in &self.pumps {
            writer.write(&p.command_id, p.commanded);
            writer.write(&p.powered_id, p.powered);
            writer.write(&p.fault_id, p.fault);
            writer.write(&p.run_id, p.running);
        }
    }
}
