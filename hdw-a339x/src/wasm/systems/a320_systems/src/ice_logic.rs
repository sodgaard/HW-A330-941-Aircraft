// SPDX-License-Identifier: GPL-3.0
// Normal operating logic. Valve travel, line temperatures, pressure thresholds
// and wattages are simulation calibration, not published Airbus limits.
use std::time::Duration;

#[derive(Default)]
pub(crate) struct WingTest(Duration);
impl WingTest {
    const LIMIT: Duration = Duration::from_secs(30);

    pub fn update(&mut self, selected: bool, powered: bool, ground: bool, dt: Duration) -> bool {
        if !selected || !powered || !ground {
            self.0 = Duration::ZERO;
        } else {
            self.0 = (self.0 + dt).min(Self::LIMIT);
        }
        selected && powered && self.0 < Self::LIMIT
    }

    pub fn elapsed(&self) -> Duration {
        self.0
    }
}

#[derive(Default)]
pub(crate) struct CowlRegulator {
    pub shutoff: f64,
    pub regulating: f64,
}

impl CowlRegulator {
    pub fn update(
        &mut self,
        selected: bool,
        powered: bool,
        supply_psi: f64,
        outlet_psi: f64,
        dt: f64,
    ) {
        // DSC-30-30-10 (Trent 7000). Electrical loss leaves both valves
        // commanded open. Valve travel alone never establishes hot airflow.
        let enabled = selected || !powered;
        let isolation = if enabled { 1. } else { 0. };
        let regulating = if !powered {
            1.
        } else if enabled {
            // Feed forward HP supply and trim using downstream pressure.
            (15. / supply_psi.max(1.) + (15. - outlet_psi) * 0.035).clamp(0.01, 1.)
        } else {
            0.
        };
        let step = (dt / 0.6).clamp(0., 1.);
        self.shutoff += (isolation - self.shutoff).clamp(-step, step);
        self.regulating += (regulating - self.regulating).clamp(-step, step);
    }

    pub fn delivering(&self, supply_psi: f64, outlet_psi: f64, flow: f64) -> bool {
        self.shutoff > 0. && self.regulating > 0. && supply_psi > 1. && outlet_psi > 1. && flow > 0.
    }
}

#[derive(Default)]
pub(crate) struct LineHeater {
    pub temperature: Option<f64>,
    pub heating: bool,
}

impl LineHeater {
    pub fn update(&mut self, ambient: f64, powered: bool, dt: f64) {
        // DSC-30-55. Independent warm/cold thresholds for each zone.
        let t = self.temperature.get_or_insert(ambient);
        self.heating = powered && if self.heating { *t < 10. } else { *t < 5. };
        let target = ambient + if self.heating { 65. } else { 0. };
        *t += (target - *t) * (1. - (-dt / 180.).exp());
    }
}

#[derive(Default, Debug)]
pub(crate) struct HeatLoads {
    pub pitot: u8,
    pub windshield: u8,
    pub tat: bool,
    pub probe_w: f64,
    pub window_w: f64,
}

impl HeatLoads {
    pub fn new(ground: bool, probe: bool, window: bool, standby: bool) -> Self {
        let level = if ground { 1 } else { 2 };
        let tat = probe && !ground && !standby;
        let pitot = if probe { level } else { 0 };
        let windshield = if window { level } else { 0 };
        // One side-window setting. Static and AOA are independent of pitot level.
        let window_w = if window {
            200. + 650. * f64::from(windshield)
        } else {
            0.
        };
        let probe_w = if probe {
            110. * f64::from(pitot) + 100. + if tat { 60. } else { 0. }
        } else {
            0.
        };
        Self {
            pitot,
            windshield,
            tat,
            probe_w,
            window_w,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn test_rearms_and_transitions_to_flight() {
        let mut relay = WingTest::default();
        for _ in 0..2 {
            assert!(relay.update(true, true, true, Duration::from_millis(29999)));
            assert!(!relay.update(true, true, true, Duration::from_millis(1)));
            assert!(!relay.update(true, true, true, Duration::from_secs(5)));
            assert_eq!(relay.elapsed(), Duration::from_secs(30));
            assert!(!relay.update(false, true, true, Duration::ZERO));
        }
        assert!(relay.update(true, true, false, Duration::from_secs(90)));
        assert_eq!(relay.elapsed(), Duration::ZERO);
        assert!(relay.update(true, true, true, Duration::from_secs(5)));
        assert!(!relay.update(true, false, false, Duration::ZERO));
    }
    #[test]
    fn engine_air_requires_its_own_supply() {
        let mut a = CowlRegulator::default();
        a.update(true, true, 0., 0., 1.);
        assert!(!a.delivering(0., 0., 0.));
        a.update(true, true, 60., 15., 1.);
        assert!(a.delivering(60., 15., 0.01));
        assert_eq!(a.regulating, 0.25);
        a.update(false, true, 60., 15., 1.);
        assert!(!a.delivering(60., 15., 0.01));
        a.update(false, false, 0., 0., 1.);
        assert_eq!((a.shutoff, a.regulating), (1., 1.));
        assert!(!a.delivering(0., 0., 0.));
    }
    #[test]
    fn independent_heater_levels() {
        for p in [false, true] {
            for w in [false, true] {
                for g in [false, true] {
                    let h = HeatLoads::new(g, p, w, false);
                    assert_eq!(
                        h.pitot,
                        if p {
                            if g {
                                1
                            } else {
                                2
                            }
                        } else {
                            0
                        }
                    );
                    assert_eq!(
                        h.windshield,
                        if w {
                            if g {
                                1
                            } else {
                                2
                            }
                        } else {
                            0
                        }
                    );
                    assert_eq!(h.tat, p && !g);
                    assert_eq!(h.probe_w > 0., p);
                    assert_eq!(h.window_w > 0., w);
                }
            }
        }
        assert!(!HeatLoads::new(false, true, false, true).tat);
    }
    #[test]
    fn water_heater_hysteresis() {
        let mut fwd = LineHeater::default();
        let mut aft = LineHeater::default();
        fwd.update(-15., true, 0.);
        aft.update(-15., false, 0.);
        assert!(fwd.heating && !aft.heating);
        fwd.temperature = Some(8.);
        fwd.update(5., true, 0.);
        assert!(fwd.heating);
        fwd.temperature = Some(11.);
        fwd.update(5., true, 0.);
        assert!(!fwd.heating);
        fwd.temperature = Some(8.);
        fwd.update(5., true, 0.);
        assert!(!fwd.heating);
    }
}
