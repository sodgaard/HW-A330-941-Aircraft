// A330-941 221VU, CEB DSC-34-10-10-20. Each unit shares one selector
// and supply, but IR and ADR isolation and fault reporting are independent.
use super::*;
use super::InertialReferenceMode as Mode;
use crate::shared::{ElectricalBusType::*, ElectricalBuses, PotentialOrigin};

pub(super) struct Channel {
    power_id: VariableIdentifier,
    ir_id: VariableIdentifier,
    adr_id: VariableIdentifier,
    heading_id: VariableIdentifier,
    pub heading: Option<Angle>,
    pub powered: bool,
    pub battery: bool,
    pub lost_nav: bool,
    pub ir_failure: u8, // 1 = complete loss, 2 = ATT recovery available
    pub adr_failure: bool,
    pub test: bool,
    was_nav: bool,
    backup_time: Duration,
    phase: Duration,
}

impl Channel {
    pub fn new(ctx: &mut InitContext, number: usize) -> Self {
        let mut id = |suffix: &str| ctx.get_identifier(format!("A339_ADIRS_{}_{}", number, suffix));
        Self {
            power_id: id("POWERED"),
            ir_id: id("IR_FAILURE"),
            adr_id: id("ADR_FAILURE"),
            heading_id: id("SET_HDG"),
            heading: None,
            powered: true,
            battery: false,
            lost_nav: false,
            ir_failure: 0,
            adr_failure: false,
            test: false,
            was_nav: false,
            backup_time: Duration::ZERO,
            phase: Duration::ZERO,
        }
    }

    pub fn read(&mut self, reader: &mut SimulatorReader) {
        let failure: f64 = reader.read(&self.ir_id);
        self.ir_failure = failure as u8;
        self.adr_failure = reader.read(&self.adr_id);
        let input: f64 = reader.read(&self.heading_id);
        self.heading = None;
        if (1.0..=360.0).contains(&input) {
            self.heading = Some(Angle::new::<degree>(input));
        }
    }

    pub fn write(&self, writer: &mut SimulatorWriter) {
        writer.write(&self.power_id, self.powered);
        writer.write(&self.heading_id, 0.0_f64);
    }

    pub fn ir_fault(&self, mode: Mode) -> bool {
        self.ir_failure == 1 || (self.ir_failure == 2 && mode == Mode::Navigation)
    }

    pub fn light(&self) -> bool {
        self.ir_failure != 2 || self.phase.as_millis() % 1000 < 500
    }
}

impl AirDataInertialReferenceSystemOverheadPanel {
    // Functional supply model. AC routing and the five-minute IR2 backup
    // are assumptions pending an effectivity-matched wiring diagram.
    pub fn supply(&mut self, context: &UpdateContext, buses: &impl ElectricalBuses) {
        let essential = buses.is_powered(AlternatingCurrentEssential)
            && !buses.potential_of(AlternatingCurrentEssential).is_single(PotentialOrigin::StaticInverter);
        let backup = buses.any_is_powered(&[DirectCurrentBattery, DirectCurrentEssential]);
        let feeds = [essential || buses.is_powered(AlternatingCurrent(1)),
            buses.is_powered(AlternatingCurrent(2)), essential || buses.is_powered(AlternatingCurrent(1))];
        for (i, ch) in self.channels.iter_mut().enumerate() {
            let mode = self.mode_selectors[i].mode();
            if feeds[i] || mode == Mode::Off {
                ch.backup_time = Duration::ZERO;
            } else {
                ch.backup_time += context.delta();
            }
            ch.battery = !feeds[i] && backup && (i != 1 || ch.backup_time < Duration::from_secs(300));
            ch.powered = feeds[i] || ch.battery;
            ch.phase += context.delta();
            let nav = ch.powered && mode == Mode::Navigation;
            // Do not mistake a hot spawn for a selector transition.
            ch.lost_nav = context.is_in_flight() && (ch.lost_nav || (ch.was_nav && !nav));
            ch.was_nav = nav;
            if mode != Mode::Attitude || !ch.powered || !self.ir[i].is_on() {
                ch.heading = None;

            }
        }
        self.ground = context.is_on_ground();
    }

    pub(super) fn ir_mode(&self, n: usize) -> Mode {
        let ch = &self.channels[n - 1];
        let mode = self.mode_of(n);
        if !self.ir[n - 1].is_on() || ch.ir_fault(mode) || (ch.lost_nav && mode == Mode::Navigation) {
            Mode::Off
        } else {
            mode
        }
    }
}
