// SPDX-License-Identifier: GPL-3.0
// CEB DSC-30-40/50/55. Bus assignments and loads are provisional.
// Only aggregate pitot and windshield switches are available to the simulator.
use crate::ice_logic::{HeatLoads, LineHeater};
use systems::{
    shared::{ConsumePower, ElectricalBusType, ElectricalBuses},
    simulation::{
        InitContext, Read, SimulationElement, SimulatorReader, SimulatorWriter, UpdateContext,
        VariableIdentifier, Write,
    },
};
use uom::si::{f64::Power, power::watt, thermodynamic_temperature::degree_celsius};

const FEED: [ElectricalBusType; 3] = [
    ElectricalBusType::AlternatingCurrent(1),
    ElectricalBusType::AlternatingCurrent(2),
    ElectricalBusType::AlternatingCurrentEssential,
];
const RECOVERY: ElectricalBusType = ElectricalBusType::AlternatingCurrentNamed("AC_LAND_RECOVERY");

pub(super) struct IceHeat {
    demand_id: VariableIdentifier,
    recovery_id: VariableIdentifier,
    probe_ids: [[VariableIdentifier; 5]; 3],
    window_ids: [[VariableIdentifier; 4]; 2],
    water_ids: [[VariableIdentifier; 3]; 2],
    pitot_id: VariableIdentifier,
    tat_id: VariableIdentifier,
    demand: bool,
    recovery: bool,
    powered: [bool; 3],
    loads: [HeatLoads; 3],
    water: [LineHeater; 2],
}

impl IceHeat {
    pub fn new(ctx: &mut InitContext) -> Self {
        Self {
            demand_id: ctx.get_identifier("A339_HEAT_DEMAND".to_owned()),
            recovery_id: ctx.get_identifier("ELEC_CONTACTOR_2XE_IS_CLOSED".to_owned()),
            probe_ids: ["CAPT", "FO", "STBY"].map(|name| {
                ["PHC", "PITOT_MODE", "STATIC_HEAT", "AOA_HEAT", "PROBE_W"]
                    .map(|field| ctx.get_identifier(format!("A339_{field}_{name}")))
            }),
            window_ids: ["CAPT", "FO"].map(|name| {
                ["WHC", "WINDSHIELD_MODE", "SIDE_WINDOW_HEAT", "WINDOW_W"]
                    .map(|field| ctx.get_identifier(format!("A339_{field}_{name}")))
            }),
            water_ids: ["FWD", "AFT"].map(|zone| {
                ["HEATING", "LINE_C", "WATTS"]
                    .map(|field| ctx.get_identifier(format!("A339_WIPCU_{zone}_{field}")))
            }),
            pitot_id: ctx.get_identifier("A339_PITOT_MODE".to_owned()),
            tat_id: ctx.get_identifier("A339_TAT_HEAT".to_owned()),
            demand: false,
            recovery: false,
            powered: [false; 3],
            loads: Default::default(),
            water: Default::default(),
        }
    }

    pub fn update(&mut self, ctx: &UpdateContext) {
        let ground = ctx.is_on_ground();
        for (i, load) in self.loads.iter_mut().enumerate() {
            let probe = self.demand && self.powered[i];
            let window = i < 2 && (probe || (i == 0 && self.demand && self.recovery));
            *load = HeatLoads::new(ground, probe, window, i == 2);
        }
        // Each section lumps its exposed water/waste lines, service connections
        // and drain mast. The thermostat is independent of PROBE/WINDOW HEAT.
        for (i, zone) in self.water.iter_mut().enumerate() {
            zone.update(
                ctx.ambient_temperature().get::<degree_celsius>(),
                self.powered[i],
                ctx.delta_as_secs_f64(),
            );
        }
    }
}

impl SimulationElement for IceHeat {
    fn read(&mut self, reader: &mut SimulatorReader) {
        self.demand = reader.read(&self.demand_id);
        self.recovery = reader.read(&self.recovery_id);
    }

    fn receive_power(&mut self, buses: &impl ElectricalBuses) {
        self.powered = FEED.map(|bus| buses.is_powered(bus));
        self.recovery &= buses.is_powered(RECOVERY)
            && buses.is_powered(ElectricalBusType::AlternatingCurrentEssentialShed);
    }

    fn consume_power<T: ConsumePower>(&mut self, _: &UpdateContext, usage: &mut T) {
        for (i, load) in self.loads.iter().enumerate() {
            if load.probe_w > 0. {
                usage.consume_from_bus(FEED[i], Power::new::<watt>(load.probe_w));
            }
            if load.window_w > 0. {
                let feed = if self.powered[i] { FEED[i] } else { RECOVERY };
                usage.consume_from_bus(feed, Power::new::<watt>(load.window_w));
            }
        }
        for (i, zone) in self.water.iter().enumerate() {
            if zone.heating {
                usage.consume_from_bus(FEED[i], Power::new::<watt>(300.));
            }
        }
    }

    fn write(&self, writer: &mut SimulatorWriter) {
        let mut mode = 0;
        for (i, load) in self.loads.iter().enumerate() {
            let ids = &self.probe_ids[i];
            let enabled = load.pitot != 0;
            writer.write(&ids[0], enabled);
            writer.write(&ids[1], f64::from(load.pitot));
            writer.write(&ids[2], enabled);
            writer.write(&ids[3], enabled);
            writer.write(&ids[4], load.probe_w);
            mode = mode.max(load.pitot);
            if i < 2 {
                let ids = &self.window_ids[i];
                writer.write(&ids[0], load.windshield != 0);
                writer.write(&ids[1], f64::from(load.windshield));
                writer.write(&ids[2], load.windshield != 0);
                writer.write(&ids[3], load.window_w);
            }
        }
        writer.write(&self.pitot_id, f64::from(mode));
        writer.write(&self.tat_id, self.loads.iter().any(|load| load.tat));
        for (ids, zone) in self.water_ids.iter().zip(&self.water) {
            writer.write(&ids[0], zone.heating);
            writer.write(&ids[1], zone.temperature.unwrap_or_default());
            writer.write(&ids[2], if zone.heating { 300. } else { 0. });
        }
    }
}
