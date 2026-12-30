// SPDX-License-Identifier: GPL-3.0
// CEB DSC-21-10-20 p.5. Indices 0 and 1 designate HOT AIR 1 and 2.
pub(super) fn routes(open: [bool; 2], cross_inhibited: bool) -> [Option<usize>; 2] {
    [0, 1].map(|i| {
        if open[i] {
            Some(i)
        } else if open[1 - i] && !cross_inhibited {
            Some(1 - i)
        } else {
            None
        }
    })
}

// The FCOM specifies the cockpit restrictor but gives no orifice area.
// Approximate a fixed restriction with a pressure-dependent contribution,
// capped at 1% of conditioned cockpit flow pending measured data.
pub(super) fn restricted_fraction(upstream_psi: f64, downstream_psi: f64) -> f64 {
    let dp = upstream_psi - downstream_psi;
    if dp.is_finite() && dp > 0. {
        0.01 * (dp / 5.).sqrt().min(1.)
    } else {
        0.
    }
}

// Same split as the mixer. The single outlet used to blend each duct
// consumes the mixed air directly and does not drive another trim path.
pub(super) fn share(zones: usize, zone: usize) -> f64 {
    let cockpit = 1. / (zones as f64 * 1.8);
    if zone == 0 {
        cockpit
    } else {
        (1. - cockpit) / (zones - 1) as f64
    }
}

// DSC-21-10-30: the packs serve the coldest demand. Give each warmer
// zone comparable trim authority per kg/s of mixed air. In this model
// the exhaust empties a fraction of the valve pipe each tick. Size its
// effective volume, never multiply delivered mass or impose a temperature.
// The A339X constructor supplies the cockpit reference volume.
pub(super) fn capacity_factor(zones: usize, zone: usize) -> f64 {
    if zones == 3 {
        share(zones, zone) / share(zones, 0)
    } else {
        1.
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn symmetric_cabin_capacity_per_unit_of_cold_flow() {
        let total: f64 = (0..3).map(|i| share(3, i)).sum();
        assert!((total - 1.).abs() < 1e-10);
        let reference = capacity_factor(3, 0) / share(3, 0);
        for i in [1, 2] {
            assert!((capacity_factor(3, i) - 2.2).abs() < 1e-10);
            assert!((capacity_factor(3, i) / share(3, i) - reference).abs() < 1e-10);
        }
        assert_eq!(capacity_factor(1, 0), 1.);
    }

    #[test]
    fn normal_and_no_air() {
        for inhibit in [false, true] {
            assert_eq!(routes([true, true], inhibit), [Some(0), Some(1)]);
            assert_eq!(routes([false, false], inhibit), [None, None]);
        }
    }

    #[test]
    fn cross_supply_follows_either_valve() {
        for side in [0, 1] {
            let open = [side == 0, side == 1];
            assert_eq!(routes(open, false), [Some(side); 2]);
            assert_eq!(routes(open, true)[side], Some(side));
            assert_eq!(routes(open, true)[1 - side], None);
        }
    }

    #[test]
    fn restricted_no_backfeed() {
        for supply in [f64::NAN, 9., 14.7] {
            assert_eq!(restricted_fraction(supply, 14.7), 0.);
        }
        let low = restricted_fraction(16., 14.7);
        assert!(low > 0. && low < restricted_fraction(18., 14.7));
        assert_eq!(restricted_fraction(50., 14.7), 0.01);
    }
}
