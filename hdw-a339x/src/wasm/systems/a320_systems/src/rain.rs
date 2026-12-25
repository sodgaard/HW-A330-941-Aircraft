use std::time::Duration;
use systems::{
    shared::{ElectricalBusType, ElectricalBuses},
    simulation::{
        InitContext, Read, SimulationElement, SimulatorReader, SimulatorWriter, VariableIdentifier,
        Write,
    },
};

pub struct RainRepellent {
    bus: ElectricalBusType,
    button: VariableIdentifier,
    clicks: VariableIdentifier,
    previous_clicks: Option<f64>,
    enabled: VariableIdentifier,
    valve: VariableIdentifier,
    doses: VariableIdentifier,
    treated: VariableIdentifier,
    powered: bool,
    pressed: bool,
    state: Meter,
}

impl RainRepellent {
    pub fn new(context: &mut InitContext, captain: bool) -> Self {
        let (side, button, bus) = if captain {
            ("CAPT", "LEFT", ElectricalBusType::DirectCurrentEssential)
        } else {
            ("FO", "RIGHT", ElectricalBusType::DirectCurrent(2))
        };
        Self {
            bus,
            button: context.get_identifier(format!("RAIN_REPELLENT_{}_ON", button)),
            clicks: context.get_identifier(format!("RAIN_REPELLENT_{}_CLICKS", button)),
            previous_clicks: None,
            enabled: context.get_identifier(format!("RAIN_{}_ENABLED", side)),
            valve: context.get_identifier(format!("RAIN_{}_VALVE", side)),
            doses: context.get_identifier(format!("RAIN_{}_DOSES", side)),
            treated: context.get_identifier(format!("RAIN_{}_TREATED", side)),
            powered: false,
            pressed: false,
            state: Meter::default(),
        }
    }

    pub fn update(&mut self, dt: Duration, permitted: bool) {
        self.state.tick(dt, self.powered && permitted, self.pressed);
    }
}

impl SimulationElement for RainRepellent {
    fn read(&mut self, reader: &mut SimulatorReader) {
        // Retain the existing held input for external controls. A mouse click
        // is a discrete event, even when shorter than a systems tick.
        let count: f64 = reader.read(&self.clicks);
        let clicked = self.previous_clicks.map_or(false, |prev| count > prev);
        self.previous_clicks = Some(count);
        let held: bool = reader.read(&self.button);
        self.pressed = held || clicked;
    }

    fn receive_power(&mut self, buses: &impl ElectricalBuses) {
        self.powered = buses.is_powered(self.bus);
    }

    fn write(&self, writer: &mut SimulatorWriter) {
        writer.write(&self.enabled, self.state.enabled);
        writer.write(&self.valve, self.state.open.is_some());
        writer.write(&self.doses, self.state.doses as f64);
        writer.write(&self.treated, !self.state.coated.is_zero());
    }
}

#[derive(Default)]
struct Meter {
    held: bool,
    enabled: bool,
    open: Option<Duration>,
    spreading: Option<Duration>,
    coated: Duration,
    doses: u32,
}

impl Meter {
    // ATA 30-45 training timing and DSC-30-60 windshield coverage.
    const PULSE: Duration = Duration::from_millis(400);
    const SPREAD: Duration = Duration::from_secs(30);
    // Visual approximation only. The FCOM does not specify a fixed lifetime.
    const EFFECT: Duration = Duration::from_secs(180);

    fn tick(&mut self, dt: Duration, enabled: bool, pressed: bool) {
        self.enabled = enabled;
        self.coated = self.coated.saturating_sub(dt);
        if let Some(age) = &mut self.spreading {
            *age += dt;
            if *age >= Self::SPREAD {
                self.coated = Self::EFFECT.saturating_sub(*age - Self::SPREAD);
                self.spreading = None;
            }
        }
        if !enabled {
            self.open = None;
        } else if let Some(elapsed) = &mut self.open {
            *elapsed += dt;
            if *elapsed >= Self::PULSE {
                self.doses += 1;
                // Repeated shots must not delay an application already spreading.
                self.spreading.get_or_insert(*elapsed);
                self.open = None;
            }
        }
        if enabled && pressed && !self.held && self.open.is_none() {
            self.open = Some(Duration::ZERO);
        }
        self.held = pressed;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn inhibited_press_cannot_fire_on_power_up_or_engine_start() {
        let mut m = Meter::default();
        m.tick(Duration::ZERO, false, true);
        m.tick(Duration::from_secs(1), true, true);
        assert!(m.open.is_none());
        assert_eq!(m.doses, 0);
    }

    #[test]
    fn one_metered_shot_per_press_and_no_coating_after_interruption() {
        let mut m = Meter::default();
        m.tick(Duration::ZERO, true, true);
        m.tick(Duration::from_millis(399), true, false);
        assert!(m.open.is_some());
        m.tick(Duration::from_millis(1), false, false);
        assert!(m.spreading.is_none());
        m.tick(Duration::ZERO, true, true);
        m.tick(Meter::PULSE, true, true);
        assert!(m.open.is_none());
        m.tick(Duration::from_secs(29), true, true);
        assert!(m.coated.is_zero());
        m.tick(Duration::from_millis(600), false, true);
        assert_eq!(m.doses, 1);
        assert_eq!(m.coated, Meter::EFFECT);
        m.tick(Meter::EFFECT, true, false);
        assert!(m.coated.is_zero());
    }
}
