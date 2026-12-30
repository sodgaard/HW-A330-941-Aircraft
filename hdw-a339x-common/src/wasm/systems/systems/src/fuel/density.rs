// SPDX-License-Identifier: GPL-3.0

/// Kilograms per US gallon. Use the existing fallback until the simulator
/// supplies a valid density, then retain it through missing samples.
#[derive(Debug)]
pub(super) struct FuelDensity(f64);

impl FuelDensity {
    pub(super) fn new(fallback: f64) -> Self {
        Self(fallback)
    }

    pub(super) fn read_mass(&mut self, gallons: f64, sample: f64) -> Option<f64> {
        if !gallons.is_finite() || gallons < 0. {
            return None;
        }
        let density = if sample.is_finite() && sample > 0. {
            sample
        } else {
            self.0
        };
        let kg = gallons * density;
        if !kg.is_finite() {
            return None;
        }
        self.0 = density;
        Some(kg)
    }

    pub(super) fn gallons(&self, kg: f64) -> f64 {
        kg / self.0
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn retains_density_across_missing_samples() {
        let mut d = FuelDensity::new(3.039075693483925);
        assert_eq!(d.read_mass(1., 0.), Some(3.039075693483925));
        assert_eq!(d.read_mass(100., 2.91), Some(291.));
        for sample in [-1., 0., f64::NAN, f64::INFINITY] {
            assert_eq!(d.read_mass(100., sample), Some(291.));
        }
        assert_eq!(d.read_mass(100., 3.21), Some(321.));
        assert_eq!(d.gallons(321.), 100.);
    }

    #[test]
    fn rejects_invalid_samples_without_poisoning_next_read() {
        let mut d = FuelDensity::new(3.);
        for gallons in [-1., f64::NAN, f64::INFINITY, f64::MAX] {
            assert_eq!(d.read_mass(gallons, 3.2), None);
        }
        assert_eq!(d.read_mass(1., 0.), Some(3.));
        assert_eq!(d.read_mass(0., 3.2), Some(0.));
        assert_eq!(d.gallons(0.), 0.);
    }

    #[test]
    fn six_tank_volume_is_independent_of_density() {
        for sample in [2.91, 3.039076, 3.21] {
            let mut d = FuelDensity::new(3.);
            let mut total = 0.;
            let mut volume = 0.;
            for gallons in [10979., 11095., 964., 11095., 964., 1646.] {
                let kg = d.read_mass(gallons, sample).unwrap();
                total += kg;
                volume += d.gallons(kg);
            }
            assert!((total - 36743. * sample).abs() < 1e-8);
            assert!((volume - 36743.).abs() < 1e-8);
        }
    }
}
