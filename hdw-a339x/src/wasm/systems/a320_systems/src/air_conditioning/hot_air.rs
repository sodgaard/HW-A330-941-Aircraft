//! A339 hot-air channels. Monitor each final command, downstream of the shared ACSC.
use std::time::Duration;

// DSC-21-10-50. With no delivered air the mixer can report the temperature
// of a trace of bleed air. A closed supply cannot initiate a new duct trip.
// Loss of flow or power must never clear a trip that already exists.
pub(super) fn overheat(
    previous: bool,
    selected: bool,
    powered: bool,
    supplied: bool,
    celsius: f64,
) -> bool {
    if previous {
        selected || !powered || !celsius.is_finite() || celsius >= 70.
    } else {
        powered && supplied && celsius.is_finite() && celsius >= 88.
    }
}

#[derive(Default, Clone, Copy)]
pub(super) struct ValveMonitor {
    pub(super) command: bool,
    elapsed: Duration,
    pub(super) disagrees: bool,
}

impl ValveMonitor {
    pub(super) fn update(&mut self, dt: Duration, powered: bool, command: bool, open: bool) {
        if !powered {
            *self = Self::default();
            return;
        }
        let mismatch = command != open;
        if command != self.command || mismatch == self.disagrees {
            self.elapsed = Duration::ZERO;
        }
        self.command = command;
        if mismatch != self.disagrees {
            // Retain FBW travel and recovery allowances, timing only consecutive samples.
            let delay = if !mismatch { 1.2 } else if command { 30. } else { 14. };
            self.elapsed += dt;
            if self.elapsed >= Duration::from_secs_f64(delay) {
                self.disagrees = mismatch;
                self.elapsed = Duration::ZERO;
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cold_rundown_has_no_valid_hot_supply() {
        for (powered, supplied) in [(false, false), (false, true), (true, false)] {
            assert!(!overheat(false, true, powered, supplied, 190.643403));
        }
    }

    #[test]
    fn overheat_requires_cooling_and_deselection_to_clear() {
        assert!(!overheat(false, true, true, true, 87.9));
        assert!(overheat(false, true, true, true, 88.));
        assert!(overheat(true, false, false, false, 20.));
        assert!(overheat(true, true, true, false, 20.));
        assert!(overheat(true, false, true, false, 70.));
        assert!(!overheat(true, false, true, false, 69.9));
    }

    #[test]
    fn asymmetric_selection_and_feedback() {
        let mut sides = [ValveMonitor::default(); 2];
        for i in 0..2 {
            sides[i].update(Duration::from_secs(60), true, i == 1, i == 1);
            assert!(!sides[i].disagrees);
        }
        sides[0].update(Duration::from_secs(29), true, true, false);
        assert!(!sides[0].disagrees);
        sides[0].update(Duration::from_secs(1), true, true, false);
        assert!(sides[0].disagrees && !sides[1].disagrees);
        sides[0].update(Duration::from_millis(1199), true, true, true);
        assert!(sides[0].disagrees);
        sides[0].update(Duration::from_millis(1), true, true, true);
        assert!(!sides[0].disagrees);
    }

    #[test]
    fn travel_is_not_cumulative() {
        let mut valve = ValveMonitor::default();
        for _ in 0..5 {
            valve.update(Duration::from_secs(13), true, false, true);
            assert!(!valve.disagrees);
            valve.update(Duration::from_secs(1), true, false, false);
        }
        valve.update(Duration::from_secs(14), true, false, true);
        assert!(valve.disagrees);
        valve.update(Duration::from_secs(1), false, false, true);
        assert!(!valve.disagrees);
    }
}
