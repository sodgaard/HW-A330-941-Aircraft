// SPDX-License-Identifier: GPL-3.0
// Cebu Pacific A330 FCOM DSC-27-30-10 p. 3/6. FLRS retracts flaps only.
// The control channel retains the selected lever position and its slat target.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum ReliefDetent {
    Two,
    Three,
    Full,
}

impl ReliefDetent {
    fn limit_kt(self) -> f64 {
        match self {
            Self::Two => 196.,
            Self::Three => 186.,
            Self::Full => 180.,
        }
    }

    pub(super) fn relieved_fppu_deg(self) -> f64 {
        match self {
            Self::Two => 120.21, // 8 degrees, CONF 1*
            Self::Three => 145.51, // 14 degrees, CONF 2*
            Self::Full => 168.35, // 22 degrees, CONF 3
        }
    }
}

#[derive(Default)]
pub(super) struct LoadRelief {
    active: Option<ReliefDetent>,
}

impl LoadRelief {
    pub(super) fn active(&self) -> bool {
        self.active.is_some()
    }

    pub(super) fn update(
        &mut self,
        selection: Option<ReliefDetent>,
        cas_kt: Option<f64>,
    ) -> Option<ReliefDetent> {
        self.active = selection.filter(|&detent| {
            let latched = self.active == Some(detent);
            match cas_kt.filter(|v| v.is_finite()) {
                Some(speed) if latched => speed >= detent.limit_kt() - 2.5,
                Some(speed) => speed >= detent.limit_kt() + 2.5,
                None => latched,
            }
        });
        self.active
    }
}

#[cfg(test)]
mod tests {
    use super::{LoadRelief, ReliefDetent::*};

    #[test]
    fn relief_retains_selection_until_release_threshold() {
        for (detent, speed, target) in [
            (Two, 196., 120.21),
            (Three, 186., 145.51),
            (Full, 180., 168.35),
        ] {
            let mut channel = LoadRelief::default();
            let sel = Some(detent);
            for (cas, expected) in [
                (speed, None),
                (speed + 2.49, None),
                (speed + 2.5, sel),
                (speed + 8., sel),
                (speed, sel),
                (speed - 2.5, sel),
                (speed - 2.51, None),
                (speed, None),
            ] {
                let cmd = channel.update(sel, Some(cas));
                assert_eq!(cmd, expected);
                assert_eq!(channel.active(), expected.is_some());
                if let Some(position) = cmd {
                    assert_eq!(position.relieved_fppu_deg(), target);
                }
            }
        }
    }

    #[test]
    fn a_new_selection_does_not_inherit_the_previous_latch() {
        let mut channel = LoadRelief::default();
        assert_eq!(channel.update(Some(Full), Some(186.)), Some(Full));
        assert_eq!(channel.update(Some(Three), Some(186.)), None);
        assert_eq!(channel.update(Some(Three), Some(201.)), Some(Three));
        assert_eq!(channel.update(Some(Two), Some(201.)), Some(Two));
        assert_eq!(channel.update(None, Some(201.)), None);
        assert!(!channel.active());
    }
}
