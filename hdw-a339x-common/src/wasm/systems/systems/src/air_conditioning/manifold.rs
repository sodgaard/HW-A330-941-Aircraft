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

#[cfg(test)]
mod tests {
    use super::*;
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
