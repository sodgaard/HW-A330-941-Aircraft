//! Optional A330-800/900 side-window air outlet heaters, SCG 21.22.105 pp. 66–67.
//! CEB GEN 8/54 lists this option as absent. Headwind has the individual switch fit.
//! These are neither the pedal warmers nor anti-ice window heating.

// SCG p. 66 normal limit. The separate 90 C overheat cutout is a failure case.
const MAX_OUTLET_C: f64 = 50.;
const NORMAL_SIDE_KG_S: f64 = 0.008;

#[derive(Default, Debug)]
struct Outlet {
    watts: f64,
    temperature_c: f64,
    limited: bool,
}

impl Outlet {
    fn new(selector: f64, ac: bool, inlet_c: f64, flow_kg_s: f64) -> Self {
        let requested = if selector == 2. {
            200.
        } else if selector == 1. {
            100.
        } else {
            0.
        };
        let mut result = Self {
            temperature_c: inlet_c,
            ..Self::default()
        };
        if !ac || requested == 0. || !inlet_c.is_finite() || !flow_kg_s.is_finite() || flow_kg_s <= 0. {
            return result;
        }

        // Effective outlet capacity from SCG: 100 W / 12.5 K at 8 g/s.
        // Model thermostat duty as an average load. A heater cannot cool hot inlet air.
        let capacity_w_k = 8. * (flow_kg_s / NORMAL_SIDE_KG_S);
        let headroom_w = (MAX_OUTLET_C - inlet_c).max(0.) * capacity_w_k;
        result.limited = headroom_w < requested;
        result.watts = headroom_w.min(requested);
        result.temperature_c += result.watts / capacity_w_k;
        result
    }
}

fn supplied_flow(pack_open: [bool; 2], pack_kg_s: [f64; 2], cockpit_share: f64) -> f64 {
    // Either pack feeds both branches. A pressure transient with both valves
    // closed, ram air or recirculation alone must not enable the heaters.
    let mut kg_s = 0.;
    for i in 0..2 {
        if pack_open[i] && pack_kg_s[i].is_finite() {
            kg_s += pack_kg_s[i].max(0.);
        }
    }
    // Estimate the branch flow from the existing cockpit fraction at low flow.
    if kg_s < 0.01 {
        0.
    } else {
        (kg_s * cockpit_share * 0.5).min(NORMAL_SIDE_KG_S)
    }
}

fn mixed_rise_c(outlets: &[Outlet; 2], cockpit_kg_s: f64) -> f64 {
    // Only the two local branches are heated. Return their combined enthalpy
    // to the cockpit zone. CabinAirSimulation uses 1.005 kJ/(kg K).
    if cockpit_kg_s > 0. {
        (outlets[0].watts + outlets[1].watts) / (1005. * cockpit_kg_s)
    } else {
        0.
    }
}

use systems::{
    shared::{ConsumePower, ElectricalBusType, ElectricalBuses, PackFlowValveState},
    simulation::{
        InitContext, Read, SimulationElement, SimulatorReader, SimulatorWriter, UpdateContext,
        VariableIdentifier, Write,
    },
};
use uom::si::{f64::Power, mass_rate::kilogram_per_second, power::watt};

pub(super) struct CrewHeaters {
    selectors: [VariableIdentifier; 2],
    outputs: [[VariableIdentifier; 4]; 2],
    inlet_id: VariableIdentifier,
    flow_id: VariableIdentifier,
    rise_id: VariableIdentifier,
    selected: [f64; 2],
    powered: [bool; 2],
    outlets: [Outlet; 2],
    flow: f64,
    inlet_c: f64,
    pub(super) rise_c: f64,
}

impl CrewHeaters {
    // 115 VAC per SCG. Bus split is provisional pending aircraft wiring data.
    const BUSES: [ElectricalBusType; 2] = [
        ElectricalBusType::AlternatingCurrent(1),
        ElectricalBusType::AlternatingCurrent(2),
    ];

    pub(super) fn new(ctx: &mut InitContext) -> Self {
        let sides = ["CAPT", "FO"];
        Self {
            selectors: sides.map(|side| ctx.get_identifier(format!("COND_HEATER_{}", side))),
            outputs: sides.map(|side| {
                ["POWERED", "WATTS", "OUTLET_C", "LIMITED"]
                    .map(|suffix| ctx.get_identifier(format!("COND_HEATER_{}_{}", side, suffix)))
            }),
            inlet_id: ctx.get_identifier("COND_HEATER_INLET_C".to_owned()),
            flow_id: ctx.get_identifier("COND_HEATER_SIDE_G_S".to_owned()),
            rise_id: ctx.get_identifier("COND_HEATER_MIX_RISE_C".to_owned()),
            selected: [0.; 2],
            powered: [false; 2],
            outlets: Default::default(),
            flow: 0.,
            inlet_c: 0.,
            rise_c: 0.,
        }
    }

    pub(super) fn update(
        &mut self,
        pneumatic: &impl PackFlowValveState,
        inlet_c: f64,
        cockpit_share: f64,
        cockpit_kg_s: f64,
    ) {
        self.flow = supplied_flow(
            [1, 2].map(|id| pneumatic.pack_flow_valve_is_open(id)),
            [1, 2].map(|id| {
                pneumatic
                    .pack_flow_valve_air_flow(id)
                    .get::<kilogram_per_second>()
            }),
            cockpit_share,
        )
        .min(cockpit_kg_s.max(0.) * 0.5);
        self.inlet_c = inlet_c;
        self.outlets =
            [0, 1].map(|i| Outlet::new(self.selected[i], self.powered[i], self.inlet_c, self.flow));
        self.rise_c = mixed_rise_c(&self.outlets, cockpit_kg_s);
    }
}

impl SimulationElement for CrewHeaters {
    fn read(&mut self, reader: &mut SimulatorReader) {
        for i in 0..2 {
            self.selected[i] = reader.read(&self.selectors[i]);
        }
    }

    fn receive_power(&mut self, buses: &impl ElectricalBuses) {
        self.powered = Self::BUSES.map(|bus| buses.is_powered(bus));
    }

    fn consume_power<T: ConsumePower>(&mut self, _: &UpdateContext, consumption: &mut T) {
        for i in 0..2 {
            if self.outlets[i].watts > 0. {
                consumption
                    .consume_from_bus(Self::BUSES[i], Power::new::<watt>(self.outlets[i].watts));
            }
        }
    }

    fn write(&self, writer: &mut SimulatorWriter) {
        writer.write(&self.inlet_id, self.inlet_c);
        writer.write(&self.flow_id, self.flow * 1000.);
        writer.write(&self.rise_id, self.rise_c);
        for i in 0..2 {
            let ids = &self.outputs[i];
            writer.write(&ids[0], self.powered[i]);
            writer.write(&ids[1], self.outlets[i].watts);
            writer.write(&ids[2], self.outlets[i].temperature_c);
            writer.write(&ids[3], self.outlets[i].limited);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn individual_switches_and_electrical_feeds() {
        for a in 0..3 {
            for b in 0..3 {
                for powered in [[true, true], [true, false], [false, true], [false, false]] {
                    let settings = [a as f64, b as f64];
                    let pair = [0, 1].map(|i| Outlet::new(settings[i], powered[i], 20., 0.008));
                    for i in 0..2 {
                        let step = if powered[i] { settings[i] } else { 0. };
                        assert_eq!(pair[i].watts, 100. * step);
                        assert_eq!(pair[i].temperature_c, 20. + 12.5 * step);
                    }
                    let mixed_w = mixed_rise_c(&pair, 0.032) * 0.032 * 1005.;
                    assert!((mixed_w - pair[0].watts - pair[1].watts).abs() < 1e-8);
                }
            }
        }
    }

    #[test]
    fn either_pack_suffices_both_closed_inhibit() {
        for open in [[false, true], [true, false], [true, true]] {
            assert_eq!(supplied_flow(open, [1., 1.], 0.016), 0.008);
        }
        assert_eq!(supplied_flow([false, false], [1., 1.], 0.016), 0.);
        assert_eq!(supplied_flow([true, false], [0., 1.], 0.016), 0.);
        assert_eq!(supplied_flow([true, true], [0.25, 0.25], 0.016), 0.004);
        assert_eq!(Outlet::new(2., true, 21., 0.).watts, 0.);
        for bad in [-1., 0.5, 3., f64::NAN] {
            assert_eq!(Outlet::new(bad, true, 21., 0.008).watts, 0.);
        }
    }

    #[test]
    fn thermostat_limits_power_and_never_cools() {
        let normal = Outlet::new(2., true, 25., 0.008);
        assert_eq!(normal.watts, 200.);
        assert_eq!(normal.temperature_c, 50.);
        assert!(!normal.limited);
        let warm = Outlet::new(2., true, 40., 0.008);
        assert!(warm.limited);
        assert_eq!(warm.watts, 80.);
        assert_eq!(warm.temperature_c, 50.);
        let hot = Outlet::new(1., true, 55., 0.008);
        assert_eq!(hot.watts, 0.);
        assert_eq!(hot.temperature_c, 55.);
        let low_flow = Outlet::new(2., true, 20., 0.001);
        assert_eq!(low_flow.watts, 30.);
        assert_eq!(low_flow.temperature_c, 50.);
        assert_eq!(mixed_rise_c(&[warm, hot], 0.), 0.);
    }
}
