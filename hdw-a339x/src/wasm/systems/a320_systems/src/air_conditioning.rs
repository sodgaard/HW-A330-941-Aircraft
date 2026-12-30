use systems::{
    accept_iterable,
    air_conditioning::{
        acs_controller::{AcscId, AirConditioningSystemController, Pack},
        cabin_air::CabinAirSimulation,
        cabin_pressure_controller::{CabinPressureController, CpcId, OutflowValveController},
        pressure_valve::{OutflowValve, PressureValve, PressureValveSignal, SafetyValve},
        AdirsToAirCondInterface, Air, AirConditioningOverheadShared, AirConditioningPack, CabinFan,
        Channel, DuctTemperature, MixerUnit, OutflowValveSignal, OutletAir, OverheadFlowSelector,
        PackFlowControllers, PressurizationConstants, PressurizationOverheadShared, TrimAirSystem,
        VcmShared, ZoneType,
    },
    overhead::{
        AutoManFaultPushButton, NormalOnPushButton, OnOffFaultPushButton, OnOffPushButton,
        SpringLoadedSwitch, ValueKnob,
    },
    payload::NumberOfPassengers,
    pneumatic::{PneumaticContainer, PneumaticValveSignal},
    shared::{
        arinc429::{Arinc429Word, SignStatus},
        random_number,
        update_iterator::MaxStepLoop,
        AverageExt, CabinAltitude, CabinSimulation, ControllerSignal, ElectricalBusType,
        EngineCorrectedN1, EngineFirePushButtons, EngineStartState, LgciuWeightOnWheels,
        PackFlowValveState, PneumaticBleed,
    },
    simulation::{
        InitContext, Read, SimulationElement, SimulationElementVisitor, SimulatorReader,
        SimulatorWriter, UpdateContext, VariableIdentifier, Write,
    },
};

use std::time::Duration;
use uom::si::{
    f64::*,
    length::foot,
    pressure::{hectopascal, psi},
    ratio::percent,
    thermodynamic_temperature::degree_celsius,
    velocity::{foot_per_minute, knot},
    volume::cubic_meter,
    volume_rate::liter_per_second,
};

mod hot_air;
mod crew_heater;
use crew_heater::CrewHeaters;

use crate::{c06, payload::A320Pax};
use systems::pneumatic::EngineState;

pub(super) struct A320AirConditioning {
    a320_cabin: A320Cabin,
    a320_air_conditioning_system: A320AirConditioningSystem,
    a320_pressurization_system: A320PressurizationSystem,

    pressurization_updater: MaxStepLoop,
}

impl A320AirConditioning {
    const PRESSURIZATION_SIM_MAX_TIME_STEP: Duration = Duration::from_millis(50);

    pub(super) fn bleed_cooling_requested(&self) -> bool {
        self.a320_air_conditioning_system.bleed_cooling
    }

    pub fn new(context: &mut InitContext) -> Self {
        let cabin_zones: [ZoneType; 3] =
            [ZoneType::Cockpit, ZoneType::Cabin(1), ZoneType::Cabin(2)];

        Self {
            a320_cabin: A320Cabin::new(context),
            a320_air_conditioning_system: A320AirConditioningSystem::new(context, &cabin_zones),
            a320_pressurization_system: A320PressurizationSystem::new(context),

            pressurization_updater: MaxStepLoop::new(Self::PRESSURIZATION_SIM_MAX_TIME_STEP),
        }
    }

    pub fn update(
        &mut self,
        context: &UpdateContext,
        adirs: &impl AdirsToAirCondInterface,
        engines: [&impl EngineCorrectedN1; 2],
        engine_fire_push_buttons: &impl EngineFirePushButtons,
        number_of_passengers: &impl NumberOfPassengers,
        pneumatic: &(impl EngineStartState + PackFlowValveState + PneumaticBleed),
        lgciu: [&impl LgciuWeightOnWheels; 2],
    ) {
        self.pressurization_updater.update(context);

        self.a320_cabin
            .update_number_of_passengers(number_of_passengers);
        self.a320_air_conditioning_system.passengers = self.a320_cabin.number_of_passengers[1..]
            .iter()
            .map(|n| *n as usize)
            .sum();
        self.a320_air_conditioning_system.door_open =
            self.a320_cabin.fwd_door_is_open || self.a320_cabin.rear_door_is_open;
        self.a320_air_conditioning_system.update(
            context,
            adirs,
            &self.a320_cabin,
            engines,
            engine_fire_push_buttons,
            pneumatic,
            &self.a320_pressurization_system,
            self.a320_pressurization_system.pressurization_overhead(),
            lgciu,
        );

        self.a320_pressurization_system.ram_assist = self.a320_air_conditioning_system.ram.assist;
        self.a320_pressurization_system.door_lockout = self.a320_air_conditioning_system.door_lockout;
        // This is here due to the ADIRS updating at a different rate than the pressurization system
        self.update_pressurization_ambient_conditions(context, adirs);

        for cur_time_step in self.pressurization_updater {
            self.a320_cabin.update(
                &context.with_delta(cur_time_step),
                &self.a320_air_conditioning_system,
                lgciu,
                number_of_passengers,
                &self.a320_pressurization_system,
            );

            self.a320_pressurization_system.update(
                &context.with_delta(cur_time_step),
                adirs,
                engines,
                lgciu,
                &self.a320_cabin,
                pneumatic.pack_flow_valve_is_open(1) != pneumatic.pack_flow_valve_is_open(2),
            );
        }
    }

    pub fn mix_packs_air_update(&mut self, pack_container: &mut [impl PneumaticContainer; 2]) {
        self.a320_air_conditioning_system
            .mix_packs_air_update(pack_container);
    }

    fn update_pressurization_ambient_conditions(
        &mut self,
        context: &UpdateContext,
        adirs: &impl AdirsToAirCondInterface,
    ) {
        self.a320_pressurization_system
            .update_ambient_conditions(context, adirs);
    }
}

impl PackFlowControllers for A320AirConditioning {
    type PackFlowControllerSignal =
        <A320AirConditioningSystem as PackFlowControllers>::PackFlowControllerSignal;

    fn pack_flow_controller(&self, pack_id: usize) -> &Self::PackFlowControllerSignal {
        self.a320_air_conditioning_system
            .pack_flow_controller(pack_id)
    }
}

impl SimulationElement for A320AirConditioning {
    fn accept<T: SimulationElementVisitor>(&mut self, visitor: &mut T) {
        self.a320_cabin.accept(visitor);
        self.a320_air_conditioning_system.accept(visitor);
        self.a320_pressurization_system.accept(visitor);

        visitor.visit(self);
    }
}

struct A320Cabin {
    fwd_door_id: VariableIdentifier,
    rear_door_id: VariableIdentifier,

    fwd_door_is_open: bool,
    rear_door_is_open: bool,
    number_of_passengers: [u8; 3],
    cabin_air_simulation: CabinAirSimulation<A320PressurizationConstants, 3>,
}

impl A320Cabin {
    const FWD_DOOR: &'static str = "INTERACTIVE POINT OPEN:0";
    const REAR_DOOR: &'static str = "INTERACTIVE POINT OPEN:2";

    fn new(context: &mut InitContext) -> Self {
        Self {
            fwd_door_id: context.get_identifier(Self::FWD_DOOR.to_owned()),
            rear_door_id: context.get_identifier(Self::REAR_DOOR.to_owned()),

            fwd_door_is_open: false,
            rear_door_is_open: false,
            number_of_passengers: [2, 0, 0],
            cabin_air_simulation: CabinAirSimulation::new(
                context,
                &[ZoneType::Cockpit, ZoneType::Cabin(1), ZoneType::Cabin(2)],
            ),
        }
    }

    fn update(
        &mut self,
        context: &UpdateContext,
        air_conditioning_system: &(impl OutletAir + DuctTemperature + VcmShared),
        lgciu: [&impl LgciuWeightOnWheels; 2],
        number_of_passengers: &impl NumberOfPassengers,
        pressurization: &A320PressurizationSystem,
    ) {
        let lgciu_gears_compressed = lgciu
            .iter()
            .all(|&a| a.left_and_right_gear_compressed(true));
        let number_of_open_doors = self.fwd_door_is_open as u8 + self.rear_door_is_open as u8;

        self.update_number_of_passengers(number_of_passengers);

        self.cabin_air_simulation.update(
            context,
            air_conditioning_system,
            (pressurization.outflow_valve_open_amount(0)
                + pressurization.outflow_valve_open_amount(1))
                / 2.,
            pressurization.safety_valve_open_amount(),
            lgciu_gears_compressed,
            self.number_of_passengers,
            number_of_open_doors,
        );
    }

    fn update_number_of_passengers(&mut self, number_of_passengers: &impl NumberOfPassengers) {
        use A320Pax::*;
        // Stations report signed bytes. Widen each reading before adding a full cabin.
        let zone = |stations: [A320Pax; 5]| {
            stations
                .into_iter()
                .map(|id| number_of_passengers.number_of_passengers(id.into()).max(0) as u16)
                .sum::<u16>()
                .min(u8::MAX as u16) as u8
        };
        self.number_of_passengers[1] = zone([A, B, C, D, E]);
        self.number_of_passengers[2] = zone([F, G, H, I, J]);
    }
}

impl CabinSimulation for A320Cabin {
    fn cabin_temperature(&self) -> Vec<ThermodynamicTemperature> {
        self.cabin_air_simulation.cabin_temperature()
    }

    fn exterior_pressure(&self) -> Pressure {
        self.cabin_air_simulation.exterior_pressure()
    }

    fn cabin_pressure(&self) -> Pressure {
        self.cabin_air_simulation.cabin_pressure()
    }
}

impl SimulationElement for A320Cabin {
    fn read(&mut self, reader: &mut SimulatorReader) {
        let rear_door_read: Ratio = reader.read(&self.rear_door_id);
        self.rear_door_is_open = rear_door_read > Ratio::default();
        let fwd_door_read: Ratio = reader.read(&self.fwd_door_id);
        self.fwd_door_is_open = fwd_door_read > Ratio::default();
    }

    fn accept<T: SimulationElementVisitor>(&mut self, visitor: &mut T) {
        self.cabin_air_simulation.accept(visitor);

        visitor.visit(self);
    }
}

pub struct A320AirConditioningSystem {
    fcv: [c06::Pack; 2],
    crew_heaters: CrewHeaters,
    passengers: usize,
    door_open: bool,
    ram: c06::RamAir,
    other_door_open: bool,
    bleed_cooling: bool,
    pack_pax_id: VariableIdentifier,
    effective_pax_id: VariableIdentifier,
    pack_pax_valid_id: VariableIdentifier,
    pack_pax: Option<usize>,
    door_inhibit_id: VariableIdentifier,
    door_inhibit: bool,
    door_lockout_id: VariableIdentifier,
    door_lockout: bool,
    doors: [VariableIdentifier; 3],
    mixer_temp_id: VariableIdentifier,
    cross_inhibit_id: VariableIdentifier,
    trim_flow_id: [VariableIdentifier; 3],
    trim_source_id: [VariableIdentifier; 3],
    zone_flow_id: [VariableIdentifier; 3],
    demand_id: [VariableIdentifier; 3],
    regulated_id: [VariableIdentifier; 2],
    restrictor_id: VariableIdentifier,
    trim_monitor: [hot_air::ValveMonitor; 2],
    trim_command: [VariableIdentifier; 2],
    trim_feedback: [VariableIdentifier; 2],
    acs_interface: [AirConditioningSystemInterfaceUnit; 2],
    acsc: [AirConditioningSystemController<3, 2>; 2],
    cabin_fans: [CabinFan; 2],
    mixer_unit: MixerUnit<3>,
    // Temporary structure until packs are simulated
    packs: [AirConditioningPack; 2],
    trim_air_system: TrimAirSystem<3, 2>,

    air_conditioning_overhead: A320AirConditioningSystemOverhead<3>,
}

impl A320AirConditioningSystem {
    const CAB_FAN_DESIGN_FLOW_RATE_L_S: f64 = 325.; // litres/sec

    pub(crate) fn new(context: &mut InitContext, cabin_zones: &[ZoneType; 3]) -> Self {
        Self {
            fcv: [1, 2].map(|i| c06::Pack::new(context, i)),
            crew_heaters: CrewHeaters::new(context),
            passengers: 0,
            door_open: false,
            ram: c06::RamAir::new(context),
            other_door_open: false,
            bleed_cooling: false,
            pack_pax_id: context.get_identifier("A339_PACK_PAX_NBR".to_owned()),
            effective_pax_id: context.get_identifier("A339_PACK_PAX_EFFECTIVE".to_owned()),
            pack_pax_valid_id: context.get_identifier("A339_PACK_PAX_VALID".to_owned()),
            pack_pax: None,
            door_inhibit_id: context.get_identifier("A339_DOOR_PRESS_INHIBIT".to_owned()),
            door_inhibit: false,
            door_lockout_id: context.get_identifier("A339_DOOR_GROUND_LOCKOUT".to_owned()),
            door_lockout: false,
            doors: [1, 3, 4]
                .map(|n| context.get_identifier(format!("INTERACTIVE POINT OPEN:{}", n))),
            mixer_temp_id: context.get_identifier("COND_MIXER_TEMP_C".to_owned()),
            cross_inhibit_id: context.get_identifier("A339_HOT_X_JAM".to_owned()),
            trim_source_id: ["CKPT", "FWD", "AFT"]
                .map(|name| context.get_identifier(format!("COND_{}_TRIM_SOURCE_C", name))),
            zone_flow_id: ["CKPT", "FWD", "AFT"]
                .map(|name| context.get_identifier(format!("COND_{}_MIX_FLOW_KG_S", name))),
            demand_id: ["CKPT", "FWD", "AFT"]
                .map(|name| context.get_identifier(format!("COND_{}_DUCT_DEMAND_C", name))),
            regulated_id: [1, 2]
                .map(|id| context.get_identifier(format!("COND_HOT_{}_PRESSURE_PSI", id))),
            trim_flow_id: ["CKPT", "FWD", "AFT"]
                .map(|name| context.get_identifier(format!("COND_{}_TRIM_FLOW_KG_S", name))),
            restrictor_id: context.get_identifier("COND_CKPT_RESTRICTOR_KG_S".to_owned()),
            trim_monitor: [hot_air::ValveMonitor::default(); 2],
            trim_command: [1, 2]
                .map(|n| context.get_identifier(format!("COND_HOT_AIR_{}_COMMAND", n))),
            trim_feedback: [1, 2]
                .map(|n| context.get_identifier(format!("COND_HOT_AIR_{}_OPEN", n))),
            acs_interface: [
                AirConditioningSystemInterfaceUnit::new(
                    context,
                    AcscId::Acsc1(Channel::ChannelOne),
                    cabin_zones,
                ),
                AirConditioningSystemInterfaceUnit::new(
                    context,
                    AcscId::Acsc2(Channel::ChannelOne),
                    cabin_zones,
                ),
            ],
            acsc: [
                AirConditioningSystemController::new(
                    context,
                    AcscId::Acsc1(Channel::ChannelOne),
                    cabin_zones,
                    [
                        [
                            ElectricalBusType::AlternatingCurrent(1), // 103XP
                            ElectricalBusType::DirectCurrent(1),      // 101PP
                        ],
                        [
                            ElectricalBusType::AlternatingCurrent(2),  // 202XP
                            ElectricalBusType::DirectCurrentEssential, // 4PP
                        ],
                    ],
                ),
                AirConditioningSystemController::new(
                    context,
                    AcscId::Acsc2(Channel::ChannelOne),
                    cabin_zones,
                    [
                        [
                            ElectricalBusType::AlternatingCurrent(1), // 101XP
                            ElectricalBusType::DirectCurrent(1),      // 103PP
                        ],
                        [
                            ElectricalBusType::AlternatingCurrent(2), // 204XP
                            ElectricalBusType::DirectCurrent(2),      // 206PP
                        ],
                    ],
                ),
            ],
            cabin_fans: [
                CabinFan::new(
                    1,
                    VolumeRate::new::<liter_per_second>(Self::CAB_FAN_DESIGN_FLOW_RATE_L_S),
                    ElectricalBusType::AlternatingCurrent(1),
                ),
                CabinFan::new(
                    2,
                    VolumeRate::new::<liter_per_second>(Self::CAB_FAN_DESIGN_FLOW_RATE_L_S),
                    ElectricalBusType::AlternatingCurrent(2),
                ),
            ],
            mixer_unit: MixerUnit::new(cabin_zones),
            packs: [
                AirConditioningPack::new(context, Pack(1)),
                AirConditioningPack::new(context, Pack(2)),
            ],
            trim_air_system: TrimAirSystem::new(
                context,
                cabin_zones,
                &[1, 2],
                Volume::new::<cubic_meter>(4.),
                // Simulator calibration, not hardware geometry. The inherited
                // 0.03 m³ path saturated below cabin temperature at full
                // opposing demands. Use a larger cockpit reference for the
                // A339X and scale each other branch with its cold airflow.
                Volume::new::<cubic_meter>(0.15),
            ),

            air_conditioning_overhead: A320AirConditioningSystemOverhead::new(context, cabin_zones),
        }
    }

    pub(crate) fn update(
        &mut self,
        context: &UpdateContext,
        adirs: &impl AdirsToAirCondInterface,
        cabin_simulation: &impl CabinSimulation,
        engines: [&impl EngineCorrectedN1; 2],
        engine_fire_push_buttons: &impl EngineFirePushButtons,
        pneumatic: &(impl EngineStartState + PackFlowValveState + PneumaticBleed),
        pressurization: &impl CabinAltitude,
        pressurization_overhead: &A320PressurizationOverheadPanel,
        lgciu: [&impl LgciuWeightOnWheels; 2],
    ) {
        self.update_acsc(
            context,
            adirs,
            cabin_simulation,
            engines,
            engine_fire_push_buttons,
            pneumatic,
            pressurization,
            pressurization_overhead,
            lgciu,
        );

        let ditch = pressurization_overhead.ditching_is_on();
        // CEB DSC-52-10-80. Keep the native openings as independent vetoes.
        // An airborne sensor failure must not depressurise the cabin.
        self.door_lockout = context.is_on_ground()
            && (self.door_open || self.other_door_open || self.door_inhibit)
            && (1..=2).any(|n| pneumatic.engine_state(n) == EngineState::On);
        let enabled = [0, 1].map(|i| {
            self.air_conditioning_overhead.pack_pbs[i].is_on()
                && !self.door_lockout
                && !ditch
                && !engine_fire_push_buttons.is_released(i + 1)
        });
        let powered = [0, 1].map(|i| !self.acsc[i].both_channels_failure());
        let outlet = [0, 1].map(|i| {
            self.packs[i]
                .outlet_air()
                .temperature()
                .get::<degree_celsius>()
        });
        // Same nominal mass flow as the inherited cabin model.
        let normal = 0.5675 + 0.00001828 * pressurization.altitude().get::<foot>().max(0.);
        c06::Pack::update_pair(
            &mut self.fcv,
            context,
            pneumatic,
            self.air_conditioning_overhead.flow_selector,
            // DSC-21-10-30. Do not change cabin heat load or aircraft mass.
            self.pack_pax.unwrap_or(self.passengers),
            normal,
            enabled,
            powered,
            outlet,
        );
        self.ram.update(
            context,
            ditch,
            cabin_simulation.cabin_pressure() - context.ambient_pressure(),
        );
        self.update_fans(cabin_simulation);

        self.update_packs(context);

        self.update_mixer_unit();

        let supplied = [0, 1].map(|i| powered[i] && pneumatic.pack_flow_valve_is_open(i + 1));
        self.update_trim_air_system(context, powered, supplied, cabin_simulation.cabin_pressure());
        let duct_supply = supplied.iter().any(|&open| open);

        self.air_conditioning_overhead
            .set_pack_pushbutton_fault(self.pack_fault_determination());
        // The side-window outlets are downstream of duct sensing and trim protection.
        let ducts = self.trim_air_system.duct_temperature();
        // DSC-21-10-30 p.2. A warm zone alone is insufficient if the duct
        // is already delivering the requested air. Use actual flow and feedback.
        let measured = cabin_simulation.cabin_temperature();
        let demands = [self.acsc[0].duct_demand_temperature(), self.acsc[1].duct_demand_temperature()];
        self.bleed_cooling = !ditch
            && !self.door_lockout
            && (1..=2).any(|n| pneumatic.pack_flow_valve_is_open(n))
            && (0..3_usize).any(|zone| {
                let controller = zone.min(1);
                powered[controller] && c06::unmet_cooling(
                    measured[zone].get::<degree_celsius>(),
                    self.air_conditioning_overhead.selected_cabin_temperature(zone).get::<degree_celsius>(),
                    ducts[zone].get::<degree_celsius>(),
                    demands[controller][zone].get::<degree_celsius>(),
                )
            });
        let cockpit = A320PressurizationConstants::COCKPIT_VOLUME_CUBIC_METER;
        let share =
            cockpit / (cockpit + 2. * A320PressurizationConstants::CABIN_ZONE_VOLUME_CUBIC_METER);
        let pack_flow = self.acsc[0].individual_pack_flow() + self.acsc[1].individual_pack_flow();
        let supplied = pack_flow + self.ram.intake.flow_rate();
        self.crew_heaters.update(
            pneumatic,
            ducts[0].get::<degree_celsius>(),
            share,
            supplied.get::<uom::si::mass_rate::kilogram_per_second>() * share,
        );
        for i in 0..2 {
            let t = if i == 0 {
                ducts[0].get::<degree_celsius>()
            } else {
                ducts[1]
                    .get::<degree_celsius>()
                    .max(ducts[2].get::<degree_celsius>())
            };
            let pb = &mut self.air_conditioning_overhead.hot_air_pb[i];
            self.fcv[i].trim_trip = hot_air::overheat(
                self.fcv[i].trim_trip,
                pb.is_on(),
                powered[i],
                duct_supply && pack_flow.get::<uom::si::mass_rate::kilogram_per_second>() > 0.,
                t,
            );
            pb.set_fault(self.fcv[i].trim_trip);
        }
        self.update_acsc_interface();
    }

    fn update_acsc(
        &mut self,
        context: &UpdateContext,
        adirs: &impl AdirsToAirCondInterface,
        cabin_simulation: &impl CabinSimulation,
        engines: [&impl EngineCorrectedN1; 2],
        engine_fire_push_buttons: &impl EngineFirePushButtons,
        pneumatic: &(impl EngineStartState + PackFlowValveState + PneumaticBleed),
        pressurization: &impl CabinAltitude,
        pressurization_overhead: &A320PressurizationOverheadPanel,
        lgciu: [&impl LgciuWeightOnWheels; 2],
    ) {
        for acsc in self.acsc.iter_mut() {
            acsc.update(
                context,
                adirs,
                &self.air_conditioning_overhead,
                cabin_simulation,
                engines,
                engine_fire_push_buttons,
                pneumatic,
                pressurization,
                pressurization_overhead,
                lgciu,
                &self.trim_air_system,
            );
        }
    }

    fn update_fans(&mut self, cabin_simulation: &impl CabinSimulation) {
        for fan in self.cabin_fans.iter_mut() {
            fan.update(cabin_simulation, &self.acsc[1].cabin_fans_controller())
        }
    }

    fn update_packs(&mut self, context: &UpdateContext) {
        let pack_flow: [MassRate; 2] = [
            self.acsc[0].individual_pack_flow(),
            self.acsc[1].individual_pack_flow(),
        ];

        let duct_demand_temperature = vec![
            self.acsc[0].duct_demand_temperature()[0],
            self.acsc[1].duct_demand_temperature()[1],
            self.acsc[1].duct_demand_temperature()[2],
        ];

        [0, 1].iter().for_each(|&id| {
            self.packs[id].update(
                context,
                pack_flow[id],
                &duct_demand_temperature,
                self.acsc[id].both_channels_failure(),
            )
        });
    }

    fn update_mixer_unit(&mut self) {
        let mut mixer_intakes: Vec<&dyn OutletAir> = vec![&self.packs[0], &self.packs[1]];
        for fan in self.cabin_fans.iter() {
            mixer_intakes.push(fan)
        }
        if self.ram.assist {
            mixer_intakes.push(&self.ram.intake);
        }
        self.mixer_unit.update(mixer_intakes);
    }

    fn update_trim_air_system(
        &mut self,
        context: &UpdateContext,
        powered: [bool; 2],
        supplied: [bool; 2],
        cabin_pressure: Pressure,
    ) {
        let controllers = [0, 1].map(|i| {
            let mut controller = self.acsc[i].trim_air_pressure_regulating_valve_controller();
            if !supplied[i] || !self.air_conditioning_overhead.hot_air_pb[i].is_on()
                || self.fcv[i].trim_trip
            {
                controller.update(false);
            }
            controller
        });
        let commands = controllers.each_ref().map(|controller| {
            controller.signal().is_some_and(|s| s.target_open_amount().get::<percent>() > 0.)
        });
        self.trim_air_system.update(
            context,
            &self.mixer_unit,
            controllers,
            cabin_pressure,
            [
                self.acsc[0].duct_demand_temperature()[0],
                self.acsc[1].duct_demand_temperature()[1],
                self.acsc[1].duct_demand_temperature()[2],
            ],
        );
        // The common ACSC monitors valve 1 against a shared request. Compare
        // each physical valve with the command it actually received instead.
        for (i, monitor) in self.trim_monitor.iter_mut().enumerate() {
            monitor.update(
                context.delta(),
                powered[i],
                commands[i],
                self.trim_air_system.trim_air_pressure_regulating_valve_is_open(i + 1),
            );
        }
    }

    fn update_acsc_interface(&mut self) {
        for (index, interface) in self.acs_interface.iter_mut().enumerate() {
            interface.update(
                index,
                self.air_conditioning_overhead.hot_air_pb[index].is_on(),
                self.trim_monitor[index].disagrees || self.fcv[index].trim_trip,
                &self.acsc[index],
                &self.cabin_fans,
                &self.trim_air_system,
            )
        }
    }

    pub fn pack_fault_determination(&self) -> [bool; 2] {
        [self.fcv[0].fault, self.fcv[1].fault]
    }

    pub fn mix_packs_air_update(&mut self, pack_container: &mut [impl PneumaticContainer; 2]) {
        self.trim_air_system.mix_packs_air_update(pack_container);
    }
}

impl PackFlowControllers for A320AirConditioningSystem {
    type PackFlowControllerSignal = c06::Pack;

    fn pack_flow_controller(&self, pack_id: usize) -> &Self::PackFlowControllerSignal {
        // // Pack ID 1 or 2
        &self.fcv[pack_id - 1]
    }
}

impl DuctTemperature for A320AirConditioningSystem {
    fn duct_temperature(&self) -> Vec<ThermodynamicTemperature> {
        // The cabin energy balance receives only the mass-weighted cockpit rise.
        // Leave the common setpoint, other zones and upstream duct indications alone.
        let mut zones = self.trim_air_system.duct_temperature();
        if self.crew_heaters.rise_c > 0. {
            zones[0] = ThermodynamicTemperature::new::<degree_celsius>(
                zones[0].get::<degree_celsius>() + self.crew_heaters.rise_c,
            );
        }
        zones
    }
}

impl OutletAir for A320AirConditioningSystem {
    fn outlet_air(&self) -> Air {
        let mut outlet_air = Air::new();
        outlet_air.set_flow_rate(
            self.acsc[0].individual_pack_flow()
                + self.acsc[1].individual_pack_flow()
                + self.ram.intake.flow_rate(),
        );
        outlet_air.set_pressure(self.trim_air_system.trim_air_outlet_pressure());
        outlet_air.set_temperature(self.trim_air_system.duct_temperature().iter().average());

        outlet_air
        // TODO: This should use self.trim_air_system.outlet_air()
    }
}

// This is not used in the A320
impl VcmShared for A320AirConditioningSystem {}

impl SimulationElement for A320AirConditioningSystem {
    fn read(&mut self, reader: &mut SimulatorReader) {
        let pax: f64 = reader.read(&self.pack_pax_id);
        let valid: bool = reader.read(&self.pack_pax_valid_id);
        self.pack_pax = (valid && (0.0..=999.0).contains(&pax) && pax.fract() == 0.)
            .then_some(pax as usize);
        self.trim_air_system.set_cross_inhibited(reader.read(&self.cross_inhibit_id));
        self.door_inhibit = reader.read(&self.door_inhibit_id);
        self.other_door_open = self.doors.iter().any(|id| {
            let value: f64 = reader.read(id);
            value > 0.
        });
    }
    fn write(&self, writer: &mut SimulatorWriter) {
        use uom::si::mass_rate::kilogram_per_second;
        writer.write(&self.mixer_temp_id, self.mixer_unit.outlet_air().temperature().get::<degree_celsius>());
        for (id, variable) in self.trim_flow_id.iter().enumerate() {
            let trim = self.trim_air_system.trim_air_system_valve_outlet_air(id);
            let fresh = self.mixer_unit.zone_flow(id);
            let demand = self.acsc[id.min(1)].duct_demand_temperature()[id];
            writer.write(variable, trim.flow_rate().get::<kilogram_per_second>());
            writer.write(&self.trim_source_id[id], trim.temperature().get::<degree_celsius>());
            writer.write(&self.zone_flow_id[id], fresh.get::<kilogram_per_second>());
            writer.write(&self.demand_id[id], demand.get::<degree_celsius>());
        }
        for (id, variable) in self.regulated_id.iter().enumerate() {
            let pressure = self.trim_air_system.regulated_pressure(id);
            writer.write(variable, pressure.get::<uom::si::pressure::psi>());
        }
        writer.write(
            &self.restrictor_id,
            self.trim_air_system.cockpit_restrictor_flow().get::<kilogram_per_second>(),
        );
        writer.write(&self.door_lockout_id, self.door_lockout);
        writer.write(&self.effective_pax_id, self.pack_pax.unwrap_or(self.passengers) as f64);
        for i in 0..2 {
            writer.write(&self.trim_command[i], self.trim_monitor[i].command);
            writer.write(
                &self.trim_feedback[i],
                self.trim_air_system
                    .trim_air_pressure_regulating_valve_is_open(i + 1),
            );
        }
    }
    fn accept<V: SimulationElementVisitor>(&mut self, visitor: &mut V) {
        accept_iterable!(self.fcv, visitor);
        self.crew_heaters.accept(visitor);
        self.ram.accept(visitor);
        accept_iterable!(self.acs_interface, visitor);
        accept_iterable!(self.acsc, visitor);
        self.trim_air_system.accept(visitor);
        accept_iterable!(self.cabin_fans, visitor);
        accept_iterable!(self.packs, visitor);

        self.air_conditioning_overhead.accept(visitor);

        visitor.visit(self);
    }
}

struct AirConditioningSystemInterfaceUnit {
    discrete_word_1_id: VariableIdentifier,
    discrete_word_2_id: VariableIdentifier,

    cabin_zones: [ZoneType; 3],
    discrete_word_1: Arinc429Word<u32>,
    discrete_word_2: Arinc429Word<u32>,
}

impl AirConditioningSystemInterfaceUnit {
    fn new(context: &mut InitContext, acsc_id: AcscId, cabin_zones: &[ZoneType; 3]) -> Self {
        Self {
            discrete_word_1_id: context
                .get_identifier(format!("COND_ACSC_{}_DISCRETE_WORD_1", acsc_id)),
            discrete_word_2_id: context
                .get_identifier(format!("COND_ACSC_{}_DISCRETE_WORD_2", acsc_id)),

            cabin_zones: *cabin_zones,
            discrete_word_1: Arinc429Word::new(0, SignStatus::NoComputedData),
            discrete_word_2: Arinc429Word::new(0, SignStatus::NoComputedData),
        }
    }

    fn update(
        &mut self,
        index: usize,
        selected: bool,
        hot_air_fault: bool,
        acsc: &AirConditioningSystemController<3, 2>,
        cabin_fans: &[CabinFan; 2],
        trim_air_system: &TrimAirSystem<3, 2>,
    ) {
        let duct_overheat = self.cabin_zones.map(|zone| acsc.duct_overheat(zone.id()));
        let trim_air_valve_fault = self
            .cabin_zones
            .map(|zone| trim_air_system.trim_air_valve_has_fault(zone.id()));

        if acsc.both_channels_failure() {
            self.discrete_word_1 = Arinc429Word::new(0, SignStatus::FailureWarning);
            self.discrete_word_2 = Arinc429Word::new(0, SignStatus::FailureWarning);
        } else {
            self.discrete_word_1 = Arinc429Word::new(0, SignStatus::NormalOperation);
            self.discrete_word_2 = Arinc429Word::new(0, SignStatus::NormalOperation);

            self.discrete_word_1.set_bit(11, duct_overheat[0]);
            self.discrete_word_1.set_bit(12, duct_overheat[1]);
            self.discrete_word_1.set_bit(13, duct_overheat[2]);
            self.discrete_word_1
                .set_bit(18, trim_air_system.trim_air_high_pressure());
            self.discrete_word_1.set_bit(19, acsc.active_channel_1());
            self.discrete_word_1
                .set_bit(20, !trim_air_system.trim_air_pressure_regulating_valve_is_open(index + 1));
            self.discrete_word_1.set_bit(21, acsc.channel_1_inop());
            self.discrete_word_1.set_bit(22, acsc.channel_2_inop());
            self.discrete_word_1
                .set_bit(23, selected);
            self.discrete_word_1.set_bit(24, acsc.galley_fan_fault());
            self.discrete_word_1.set_bit(25, cabin_fans[0].has_fault());
            self.discrete_word_1.set_bit(26, cabin_fans[1].has_fault());
            self.discrete_word_1
                .set_bit(27, hot_air_fault);
            self.discrete_word_1.set_bit(
                28,
                trim_air_valve_fault.iter().any(|&t| t) || trim_air_system.trim_air_high_pressure(),
            );
            self.discrete_word_1.set_bit(29, true); // Permanently true

            self.discrete_word_2.set_bit(18, trim_air_valve_fault[0]);
            self.discrete_word_2.set_bit(19, trim_air_valve_fault[1]);
            self.discrete_word_2.set_bit(20, trim_air_valve_fault[2]);
            // 23 - Both packs off
            // 24 - One pack operation
        }
    }
}

impl SimulationElement for AirConditioningSystemInterfaceUnit {
    fn write(&self, writer: &mut SimulatorWriter) {
        writer.write(&self.discrete_word_1_id, self.discrete_word_1);
        writer.write(&self.discrete_word_2_id, self.discrete_word_2);
    }
}

pub(crate) struct A320AirConditioningSystemOverhead<const ZONES: usize> {
    flow_selector_id: VariableIdentifier,

    pack_pbs: [OnOffFaultPushButton; 2],
    hot_air_pb: [OnOffFaultPushButton; 2],
    cabin_fans_pb: OnOffPushButton,
    temperature_selectors: Vec<ValueKnob>,
    flow_selector: OverheadFlowSelector,
}

impl<const ZONES: usize> A320AirConditioningSystemOverhead<ZONES> {
    pub fn new(context: &mut InitContext, cabin_zone_ids: &[ZoneType; ZONES]) -> Self {
        let mut overhead = Self {
            flow_selector_id: context
                .get_identifier("KNOB_OVHD_AIRCOND_PACKFLOW_Position".to_owned()),

            pack_pbs: [
                OnOffFaultPushButton::new_on(context, "COND_PACK_1"),
                OnOffFaultPushButton::new_on(context, "COND_PACK_2"),
            ],
            hot_air_pb: ["COND_HOT_AIR", "COND_HOT_AIR_2"]
                .map(|id| OnOffFaultPushButton::new_on(context, id)),
            cabin_fans_pb: OnOffPushButton::new_on(context, "VENT_CAB_FANS"),
            temperature_selectors: Vec::new(),
            flow_selector: OverheadFlowSelector::Norm,
        };
        for id in cabin_zone_ids {
            let knob_id = format!("COND_{}_SELECTOR", id);
            overhead
                .temperature_selectors
                .push(ValueKnob::new_with_value(context, &knob_id, 150.));
        }
        overhead
    }

    fn set_pack_pushbutton_fault(&mut self, pb_has_fault: [bool; 2]) {
        self.pack_pbs
            .iter_mut()
            .enumerate()
            .for_each(|(index, pushbutton)| pushbutton.set_fault(pb_has_fault[index]));
    }
}

impl<const ZONES: usize> AirConditioningOverheadShared
    for A320AirConditioningSystemOverhead<ZONES>
{
    fn selected_cabin_temperature(&self, zone_id: usize) -> ThermodynamicTemperature {
        let knob = &self.temperature_selectors[zone_id.min(1)];
        // Map from knob range 0-300 to 18-30 degrees C
        ThermodynamicTemperature::new::<degree_celsius>(knob.value() * 0.04 + 18.)
    }

    fn pack_pushbuttons_state(&self) -> Vec<bool> {
        self.pack_pbs.iter().map(|pack| pack.is_on()).collect()
    }

    fn hot_air_pushbutton_is_on(&self, _hot_air_id: usize) -> bool {
        self.hot_air_pb.iter().any(|pb| pb.is_on())
    }

    fn cabin_fans_is_on(&self) -> bool {
        self.cabin_fans_pb.is_on()
    }

    fn flow_selector_position(&self) -> OverheadFlowSelector {
        self.flow_selector
    }
}

impl<const ZONES: usize> SimulationElement for A320AirConditioningSystemOverhead<ZONES> {
    fn read(&mut self, reader: &mut SimulatorReader) {
        let selector_position: f64 = reader.read(&self.flow_selector_id);
        // Preserve the last detent while the simulator reports an intermediate position.
        self.flow_selector = match selector_position {
            0. => OverheadFlowSelector::Lo,
            1. => OverheadFlowSelector::Norm,
            2. => OverheadFlowSelector::Hi,
            _ => self.flow_selector,
        };
    }

    fn accept<T: SimulationElementVisitor>(&mut self, visitor: &mut T) {
        accept_iterable!(self.temperature_selectors, visitor);
        accept_iterable!(self.pack_pbs, visitor);
        accept_iterable!(self.hot_air_pb, visitor);
        self.cabin_fans_pb.accept(visitor);

        visitor.visit(self);
    }
}

// A330-941, CEB DSC-21-20. The common CPC has A320 timers.
// Keep the two CPC schedules and pressure sensors, but arbitrate the
// motors and controller transfer at aircraft level.
#[derive(Default)]
struct Transfer {
    manual: f64,
    airborne: bool,
    landed: Option<f64>,
}

impl Transfer {
    fn tick(&mut self, dt: f64, ground: bool, manual: bool) -> bool {
        let mut transfer = !manual && self.manual >= 3. - 1e-8;
        self.manual = if manual { self.manual + dt } else { 0. };
        if !ground {
            self.airborne = true;
            self.landed = None;
        } else if self.airborne {
            self.airborne = false;
            self.landed = Some(0.);
        }
        if let Some(t) = self.landed.as_mut() {
            *t += dt;
            if *t >= 80. - 1e-8 {
                self.landed = None;
                transfer = true;
            }
        }
        transfer
    }
}

#[derive(Clone, Copy, PartialEq, Debug)]
enum Drive {
    Manual,
    Hold,
    Open,
    Close,
    Ram,
    Regulate,
}

#[derive(Default)]
struct Conditions {
    selector: usize, // 0 BOTH (cold default), 1 FWD, 2 AFT
    manual: bool,
    dual_failure: bool,
    ditch: bool,
    ram: bool,
    single_pack: bool,
    delta: f64,
    altitude: f64,
}

impl Conditions {
    fn manual_motor(&self, index: usize) -> bool {
        self.manual && (self.selector == 0 || self.selector == index + 1)
    }

    fn drive(&self, index: usize) -> Drive {
        if self.manual_motor(index) {
            Drive::Manual
        } else if self.dual_failure {
            Drive::Hold
        } else if self.ditch || self.altitude >= 15000. {
            Drive::Close
        } else if self.single_pack && index == 1 && self.delta > 4. {
            Drive::Close
        } else if self.delta > 8.70 {
            Drive::Open
        } else if self.ram && self.delta < 1. {
            Drive::Ram
        } else {
            Drive::Regulate
        }
    }
}

#[cfg(test)]
mod c05_tests {
    use super::*;
    #[test]
    fn manual_transfer_and_landing_timing() {
        let mut clock = Transfer::default();
        assert!(!clock.tick(100., true, false));
        clock.tick(2.99, true, true);
        assert!(!clock.tick(0.01, true, false));
        clock.tick(3., true, true);
        assert!(clock.tick(0.01, true, false));
        assert!(!clock.tick(0.01, false, false));
        assert!(!clock.tick(79.99, true, false));
        assert!(clock.tick(0.01, true, false));
        assert!(!clock.tick(90., true, false));
    }
    #[test]
    fn manual_priority_and_automatic_limits() {
        let mut c = Conditions {
            manual: true,
            selector: 1,
            ditch: true,
            ..Default::default()
        };
        assert_eq!([0, 1].map(|i| c.drive(i)), [Drive::Manual, Drive::Close]);
        c.selector = 2;
        assert_eq!([0, 1].map(|i| c.drive(i)), [Drive::Close, Drive::Manual]);
        c.selector = 0;
        assert_eq!([0, 1].map(|i| c.drive(i)), [Drive::Manual; 2]);
        c.manual = false;
        c.ditch = false;
        c.single_pack = true;
        c.delta = 4.;
        assert_eq!(c.drive(1), Drive::Regulate);
        c.delta = 4.01;
        assert_eq!([0, 1].map(|i| c.drive(i)), [Drive::Regulate, Drive::Close]);
        c.delta = 8.71;
        assert_eq!(c.drive(0), Drive::Open);
        c.delta = 0.99;
        c.ram = true;
        assert_eq!(c.drive(1), Drive::Ram);
        c.delta = 1.;
        assert_eq!(c.drive(0), Drive::Regulate);
        c.altitude = 15000.;
        assert_eq!(c.drive(0), Drive::Close);
        c.dual_failure = true;
        assert_eq!(c.drive(0), Drive::Hold);
    }
}

struct Override(bool);
impl ControllerSignal<OutflowValveSignal> for Override {
    fn signal(&self) -> Option<OutflowValveSignal> {
        Some(if self.0 {
            OutflowValveSignal::new_open()
        } else {
            OutflowValveSignal::new_closed()
        })
    }
}

struct Relief(f64);
impl ControllerSignal<PressureValveSignal> for Relief {
    fn signal(&self) -> Option<PressureValveSignal> {
        let travel = Duration::from_secs(1);
        Some(
            if self.0 >= A320PressurizationConstants::MAX_SAFETY_DELTA_P
                || self.0 <= A320PressurizationConstants::MIN_SAFETY_DELTA_P
            {
                PressureValveSignal::Open(Ratio::new::<percent>(100.), travel)
            } else {
                PressureValveSignal::Close(Ratio::default(), travel)
            },
        )
    }
}

// Continue calculating the automatic channel in split control. Use the
// manual partition only for full manual pressure (both valves).
struct Automatic<'a>(&'a A320PressurizationOverheadPanel);
impl PressurizationOverheadShared for Automatic<'_> {
    fn is_in_man_mode(&self) -> bool {
        self.0.is_in_man_mode() && self.0.selector == 0
    }
    fn ditching_is_on(&self) -> bool {
        self.0.ditching_is_on()
    }
    fn ldg_elev_is_auto(&self) -> bool {
        self.0.ldg_elev_is_auto()
    }
    fn ldg_elev_knob_value(&self) -> f64 {
        self.0.ldg_elev_knob_value()
    }
}

// A330-941 DSC-21-20. Keep the CPCs' ARINC words, QNH selection and
// independent faults. Command the actuators with the widebody schedule.
#[derive(Clone, Copy, Default, PartialEq, Debug)]
enum Phase {
    #[default]
    Ground,
    Takeoff,
    Climb,
    Cruise,
    Descent,
    Abort,
    Landing,
}

#[derive(Default)]
struct Schedule {
    phase: Phase,
    departure: f64,
    elapsed: f64,
    level: f64,
    initial_climb: bool,
    low_point: f64,
    level_alt: f64,
    ceiling: f64,
    planned: f64,
    minutes: f64,
    cruise_ft: f64,
    previous_alt: Option<f64>,
    field_offset: f64,
    air_vs: f64,
    previous_cabin: Option<(f64, f64)>,
    target: f64,
    long: bool,
}

impl Schedule {
    fn sample(&mut self, dt: f64, exterior: Pressure) {
        let alt = 145366.45 * (1. - (exterior.get::<hectopascal>() / 1013.25).powf(0.190284));
        if let Some(last) = self.previous_alt.replace(alt) {
            if dt > 0. {
                // ADR samples may span several simulation frames. Filter the
                // altitude difference before limiting the resulting climb demand.
                let rate = (alt - last).clamp(-120., 120.) * 60. / dt;
                self.air_vs += (rate - self.air_vs) * dt / (2. + dt);
            }
        }
    }

    fn set_target(
        &mut self,
        dt: f64,
        ground: bool,
        takeoff: bool,
        landed: bool,
        cabin: f64,
        dp: f64,
        landing: f64,
    ) {
        let altitude = self.previous_alt.unwrap_or_default();
        if ground {
            self.phase = if takeoff {
                Phase::Takeoff
            } else if landed {
                Phase::Landing
            } else {
                Phase::Ground
            };
            self.departure = altitude;
            self.elapsed = 0.;
            self.initial_climb = true;
            self.low_point = altitude;
            self.level = 0.;
            self.long = self.minutes > 150.;
            self.air_vs = 0.;
        } else {
            self.elapsed += dt;
            self.long |= self.elapsed + self.minutes.max(0.) * 60. > 9000.;
            if matches!(self.phase, Phase::Ground | Phase::Takeoff | Phase::Landing) {
                self.phase = Phase::Climb;
            }
            self.planned = if (1000.0..=41500.).contains(&self.cruise_ft) {
                self.cruise_ft
            } else {
                41000.
            };
            // Once established in cruise or above the departure band, a
            // level-off on approach cannot be an aborted takeoff. Ignore
            // small height corrections, but allow a sustained go-around.
            self.initial_climb &= altitude < self.departure + 8000.;
            if matches!(self.phase, Phase::Descent | Phase::Abort) {
                self.low_point = self.low_point.min(altitude);
            } else {
                self.low_point = altitude;
            }
            // Short static pressure changes at constant indicated altitude
            // can exceed 100 ft/min. Confirm level flight by height stability
            // after capture, so those spikes cannot keep rearming takeoff abort.
            if self.level == 0. && self.phase != Phase::Cruise {
                self.level_alt = altitude;
            }
            let holding = self.phase != Phase::Cruise
                && self.level > 0.
                && (altitude - self.level_alt).abs() <= 20.
                && self.air_vs.abs() < 800.;
            if self.air_vs.abs() < 100. || holding {
                self.level += dt;
                if self.level >= 30. && self.phase != Phase::Cruise {
                    self.level_alt = altitude;
                    self.phase = Phase::Cruise;
                    self.initial_climb = false;
                }
            } else {
                self.level = 0.;
                // Require a real change of altitude before leaving level flight.
                let leave_level = self.phase != Phase::Cruise
                    || (altitude - self.level_alt).abs() > 40.
                    || self.air_vs.abs() > 800.;
                if leave_level && self.air_vs < -200. {
                    self.phase = if self.phase == Phase::Climb && self.initial_climb
                        || self.phase == Phase::Abort
                    {
                        Phase::Abort
                    } else {
                        Phase::Descent
                    };
                } else if leave_level
                    && self.air_vs > 200.
                    && (!matches!(self.phase, Phase::Descent | Phase::Abort)
                        || altitude - self.low_point > 100.)
                {
                    self.phase = Phase::Climb;
                }
            }
        }

        self.ceiling = if self.long
            && self.departure <= 8000.
            && (self.phase != Phase::Cruise || landing <= cabin)
        {
            7460.
        } else {
            8000.
        };
        // Convert field pressure +0.1 psi to altitude rather than subtracting
        // a fixed number of feet. The conversion depends on field elevation.
        let field_target = |field: f64| {
            let ratio = (1. - field / 145366.45).powf(5.2559) + 0.1 / 14.69595;
            145366.45 * (1. - ratio.powf(0.190284))
        };
        self.target = match self.phase {
            Phase::Ground => 0.,
            Phase::Takeoff => ((dp - 0.1) * 85000.).clamp(-328., 328.),
            Phase::Climb => {
                // Approximate the internal climb curve. Scale its integral
                // to the selected cruise ceiling for high planned flight levels.
                let curve = |h: f64| 0.09 * h + 0.000002625 * h * h;
                let scale = ((self.ceiling - field_target(self.departure))
                    / (curve(self.planned) - curve(self.departure)).max(1.))
                .clamp(0., 1.);
                let rate = self.air_vs * (0.09 + 0.00000525 * altitude) * scale;
                rate.min((self.ceiling - cabin) * 3.).clamp(-500., 1000.)
            }
            Phase::Cruise => ((self.ceiling - cabin) * 3.).clamp(-500., 0.),
            Phase::Descent if self.air_vs >= -100. => 0.,
            Phase::Abort | Phase::Descent => {
                let field = if self.phase == Phase::Abort {
                    self.departure
                } else {
                    landing
                };
                let remaining =
                    (altitude + self.field_offset - field).max(0.) / (-self.air_vs).max(100.);
                let rate = (field_target(field) - cabin) / remaining.max(0.12);
                if self.phase == Phase::Abort {
                    rate.clamp(-500., 0.)
                } else {
                    rate.clamp(-750., 500.)
                }
            }
            Phase::Landing => (dp * 85000.).clamp(0., 500.),
        };
    }

    fn feedback(&mut self, cabin: f64, reference: f64, dt: f64) -> f64 {
        match self.previous_cabin.replace((cabin, reference)) {
            Some((h, r)) if r == reference && dt > 0. => {
                ((cabin - h) * 60. / dt).clamp(-6400., 6400.)
            }
            _ => 0.,
        }
    }
}

// Use local static pressure for the mechanical backup channel only when
// all ADRs are invalid. CPC data validity is still determined by the real
// words in update(), so ECAM does not show a fabricated valid ADR.
struct StaticBackup(Pressure);
impl AdirsToAirCondInterface for StaticBackup {
    fn ground_speed(&self, _: usize) -> Arinc429Word<Velocity> {
        Arinc429Word::new(Velocity::default(), SignStatus::NoComputedData)
    }
    fn true_airspeed(&self, n: usize) -> Arinc429Word<Velocity> {
        self.ground_speed(n)
    }
    fn baro_correction(&self, _: usize) -> Arinc429Word<Pressure> {
        Arinc429Word::new(Pressure::default(), SignStatus::NoComputedData)
    }
    fn ambient_static_pressure(&self, _: usize) -> Arinc429Word<Pressure> {
        Arinc429Word::new(self.0, SignStatus::NormalOperation)
    }
}

struct A320PressurizationSystem {
    schedule: Schedule,
    pressure_vars: [VariableIdentifier; 5],
    feeds: [bool; 2],
    reset_ids: [VariableIdentifier; 2],
    reset_held: [bool; 2],
    ram_assist: bool,
    door_lockout: bool,
    is_excessive_residual_pressure_id: VariableIdentifier,

    cpc: [CabinPressureController<A320PressurizationConstants>; 2],
    cpc_interface: [PressurizationSystemInterfaceUnit; 2],
    is_excessive_residual_pressure: bool,
    outflow_valve: [OutflowValve; 2],
    transfer: Transfer,
    rate_control: OutflowValveController,
    positions: [VariableIdentifier; 2],
    manual: [VariableIdentifier; 2],
    active_id: VariableIdentifier,
    rpcu: [bool; 2],
    rpcu_id: [VariableIdentifier; 2],
    jam: [bool; 2],
    jam_id: [VariableIdentifier; 2],
    safety_valve: [SafetyValve; 3],
    negative: PressureValve,
    relief_jam: [bool; 4],
    relief_jam_id: [VariableIdentifier; 4],
    relief_position: [VariableIdentifier; 4],
    safety_report: VariableIdentifier,

    residual_pressure_controller: [ResidualPressureController; 2],
    active_system: usize,

    pressurization_overhead: A320PressurizationOverheadPanel,
}

impl A320PressurizationSystem {
    pub fn new(context: &mut InitContext) -> Self {
        let random = random_number();
        let active = 2 - (random % 2);

        Self {
            schedule: Schedule::default(),
            feeds: [false; 2],
            reset_ids: [1, 2].map(|i| context.get_identifier(format!("A339_RESET_CPC_{}", i))),
            reset_held: [false; 2],
            pressure_vars: [
                "AIRLINER_CRUISE_ALTITUDE",
                "A339_DEST_MIN",
                "PRESS_PHASE",
                "PRESS_TARGET_VS",
                "PRESS_CEILING",
            ]
            .map(|v| context.get_identifier(v.to_owned())),
            ram_assist: false,
            door_lockout: false,
            is_excessive_residual_pressure_id: context
                .get_identifier("PRESS_EXCESS_RESIDUAL_PR".to_owned()),

            cpc: [
                CabinPressureController::new(context, CpcId::Cpc1),
                CabinPressureController::new(context, CpcId::Cpc2),
            ],
            cpc_interface: [
                PressurizationSystemInterfaceUnit::new(context, 1),
                PressurizationSystemInterfaceUnit::new(context, 2),
            ],
            is_excessive_residual_pressure: false,
            // Each automatic channel uses its own DC feed. Bus assignments remain provisional pending the -941 WDM.
            transfer: Transfer::default(),
            rate_control: OutflowValveController::new(0.0001, 6.5),
            active_id: context.get_identifier("PRESS_ACTIVE_SYSTEM".to_owned()),
            positions: ["FWD", "AFT"]
                .map(|v| context.get_identifier(format!("PRESS_{}_POSITION", v))),
            manual: ["FWD", "AFT"].map(|v| context.get_identifier(format!("PRESS_{}_MANUAL", v))),
            rpcu: [false; 2],
            rpcu_id: ["FWD", "AFT"].map(|v| context.get_identifier(format!("PRESS_{}_RPCU", v))),
            jam: [false; 2],
            jam_id: ["FWD", "AFT"].map(|v| context.get_identifier(format!("PRESS_{}_JAM", v))),
            outflow_valve: [0, 1].map(|_| {
                OutflowValve::new(
                    vec![
                        ElectricalBusType::DirectCurrentEssential,
                        ElectricalBusType::DirectCurrent(2),
                    ],
                    vec![ElectricalBusType::DirectCurrentBattery],
                )
            }),
            safety_valve: std::array::from_fn(|_| SafetyValve::new()),
            negative: PressureValve::new_closed(),
            relief_jam: [false; 4],
            relief_jam_id: ["SAFETY_1", "SAFETY_2", "SAFETY_3", "NEGATIVE_RELIEF"]
                .map(|v| context.get_identifier(format!("PRESS_{}_JAM", v))),
            relief_position: ["SAFETY_1", "SAFETY_2", "SAFETY_3", "NEGATIVE_RELIEF"]
                .map(|v| context.get_identifier(format!("PRESS_{}_POSITION", v))),
            safety_report: context.get_identifier("PRESS_SAFETY_VALVE_OPEN_PERCENTAGE".to_owned()),

            residual_pressure_controller: [0, 1].map(|_| ResidualPressureController::new()),
            active_system: active as usize,

            pressurization_overhead: A320PressurizationOverheadPanel::new(context),
        }
    }

    pub fn update(
        &mut self,
        context: &UpdateContext,
        adirs: &impl AdirsToAirCondInterface,
        engines: [&impl EngineCorrectedN1; 2],
        lgciu: [&impl LgciuWeightOnWheels; 2],
        cabin_simulation: &impl CabinSimulation,
        single_pack: bool,
    ) {
        let lgciu_gears_compressed = lgciu
            .iter()
            .all(|&a| a.left_and_right_gear_compressed(true));

        let overhead = &self.pressurization_overhead;
        let manual = overhead.is_in_man_mode();
        // Before LGCIU power-up neither gear computer reports compression.
        // This is not a flight. Require independent airborne evidence before
        // arming the 80 s post-landing schedule.
        let ground = lgciu_gears_compressed
            || context.is_on_ground()
            || (!self.transfer.airborne
                && context.indicated_airspeed() < Velocity::new::<knot>(100.));
        let transfer = self
            .transfer
            .tick(context.delta_as_secs_f64(), ground, manual);
        // 261VU / 262VU inhibit the selected computer's software, independently
        // of bus power. Keep the pressure plant and manual motors running.
        let available = [0, 1].map(|i| self.feeds[i] && !self.reset_held[i]);
        let other = 3 - self.active_system;
        if (transfer
            || self.cpc[self.active_system - 1].has_fault()
            || !available[self.active_system - 1])
            && available[other - 1]
            && !self.cpc[other - 1].has_fault()
        {
            self.active_system = other;
        }
        let auto = Automatic(overhead);
        for (id, controller) in self.cpc.iter_mut().enumerate() {
            controller.update(
                context,
                adirs,
                engines,
                lgciu_gears_compressed,
                &auto,
                cabin_simulation,
                self.outflow_valve.iter().collect(),
                &self.safety_valve[0],
                self.active_system - 1 == id && available[id],
            );
        }

        let active = &self.cpc[self.active_system - 1];
        let delta = cabin_simulation.cabin_pressure() - context.ambient_pressure();
        let cond = Conditions {
            selector: overhead.selector,
            manual,
            dual_failure: self
                .cpc
                .iter()
                .enumerate()
                .all(|(i, c)| c.has_fault() || !available[i]),
            ditch: overhead.ditching_is_on(),
            ram: self.ram_assist,
            single_pack,
            delta: delta.get::<psi>(),
            altitude: active.cabin_altitude().get::<foot>(),
        };
        let takeoff = engines
            .iter()
            .all(|e| e.corrected_n1() > Ratio::new::<percent>(70.));
        let dt = context.delta_as_secs_f64();
        // The schedule samples pressure altitude. Approach heights use
        // the same local datum as the CPC and the LDG ELEV selection.
        self.schedule.field_offset = 145366.45
            * (1. - (1013.25 / active.reference_pressure().get::<hectopascal>()).powf(0.190284));
        self.schedule.set_target(
            dt,
            ground,
            takeoff,
            self.transfer.landed.is_some(),
            cond.altitude,
            cond.delta,
            active.landing_elevation().get::<foot>(),
        );
        let vs = self.schedule.feedback(
            cond.altitude,
            active.reference_pressure().get::<hectopascal>(),
            dt,
        );
        // The large cabin responds slowly near ambient pressure. Increase
        // integral gain there and return to normal authority in cruise.
        let gain = (0.25 / cond.delta.abs().max(0.025)).clamp(1., 8.);
        self.rate_control.update(
            context,
            Velocity::new::<foot_per_minute>(gain * vs),
            Velocity::new::<foot_per_minute>(gain * self.schedule.target),
            &auto,
            true,
            self.schedule.phase == Phase::Ground,
        );
        for (i, valve) in self.outflow_valve.iter_mut().enumerate() {
            let rpcu = &mut self.residual_pressure_controller[i];
            rpcu.update(
                context,
                engines,
                valve.open_amount(),
                cond.manual_motor(i) || cond.dual_failure,
                ground,
                delta,
                (1..=3).all(|n| {
                    adirs
                        .true_airspeed(n)
                        .normal_value()
                        .is_some_and(|v| v.get::<knot>() < 100.)
                }),
            );
            self.rpcu[i] = rpcu.signal().is_some();
            if self.jam[i] {
                continue;
            }
            if self.rpcu[i] {
                valve.update(context, rpcu, true);
                continue;
            }
            // Once the post-landing timer expires the GND command has
            // priority over the airborne cabin-altitude protection.
            let drive = if (self.door_lockout || (self.schedule.phase == Phase::Ground && !cond.ram))
                && !cond.ditch
                && !cond.dual_failure
                && !cond.manual_motor(i)
            {
                Drive::Open
            } else {
                cond.drive(i)
            };
            match drive {
                Drive::Hold => (),
                Drive::Manual => valve.update(context, overhead, true),
                Drive::Open => valve.update(context, &Override(true), false),
                Drive::Close => valve.update(context, &Override(false), false),
                Drive::Ram => {
                    let target = c06::HalfOpen(valve.open_amount().get::<percent>());
                    valve.update(context, &target, false);
                }
                Drive::Regulate => valve.update(context, &self.rate_control, false),
            }
        }

        for (i, valve) in self.safety_valve.iter_mut().enumerate() {
            if !self.relief_jam[i] {
                valve.update(context, &Relief(cond.delta));
            }
        }
        // The FCOM gives the negative differential protection threshold
        // but no separate cracking pressure for the assisting relief.
        if !self.relief_jam[3] {
            self.negative.update(context, &Relief(cond.delta.min(0.)));
        }

        for (i, (cpc, cpc_i)) in self
            .cpc
            .iter()
            .zip(self.cpc_interface.iter_mut())
            .enumerate()
        {
            cpc_i.update(cpc, available[i]);
        }

        self.pressurization_overhead.set_mode_sel_fault(
            cond.dual_failure && !self.pressurization_overhead.is_in_man_mode(),
        );

        self.is_excessive_residual_pressure =
            self.is_excessive_residual_pressure(context, cabin_simulation);
    }

    fn update_ambient_conditions(
        &mut self,
        context: &UpdateContext,
        adirs: &impl AdirsToAirCondInterface,
    ) {
        let adr = (1..=3).find_map(|n| adirs.ambient_static_pressure(n).normal_value());
        let pressure = adr.unwrap_or_else(|| context.ambient_pressure());
        self.schedule.sample(context.delta_as_secs_f64(), pressure);
        for c in &mut self.cpc {
            if adr.is_some() {
                c.update_ambient_conditions(context, adirs);
            } else {
                c.update_ambient_conditions(context, &StaticBackup(pressure));
            }
        }
    }

    fn is_excessive_residual_pressure(
        &self,
        context: &UpdateContext,
        cabin_simulation: &impl CabinSimulation,
    ) -> bool {
        // This signal comes from a dedicated pressure switch and is transmitted directly to the FWC
        (cabin_simulation.cabin_pressure() - context.ambient_pressure())
            > Pressure::new::<psi>(A320PressurizationConstants::EXCESSIVE_RESIDUAL_PRESSURE_WARNING)
    }

    fn outflow_valve_open_amount(&self, ofv_id: usize) -> Ratio {
        self.outflow_valve[ofv_id].open_amount()
    }

    fn safety_valve_open_amount(&self) -> Ratio {
        // Split the effective safety area equally. The separate negative
        // relief adds the area of one valve (engineering estimate).
        (self
            .safety_valve
            .iter()
            .map(|v| v.open_amount())
            .sum::<Ratio>()
            + self.negative.open_amount())
            / 3.
    }

    fn pressurization_overhead(&self) -> &A320PressurizationOverheadPanel {
        &self.pressurization_overhead
    }
}

impl CabinAltitude for A320PressurizationSystem {
    fn altitude(&self) -> Length {
        self.cpc[self.active_system - 1].cabin_altitude()
    }
}

impl SimulationElement for A320PressurizationSystem {
    fn receive_power(&mut self, buses: &impl systems::shared::ElectricalBuses) {
        self.feeds = [
            ElectricalBusType::DirectCurrentEssential,
            ElectricalBusType::DirectCurrent(2),
        ]
        .map(|bus| buses.is_powered(bus));
    }
    fn read(&mut self, reader: &mut SimulatorReader) {
        for (i, id) in self.relief_jam_id.iter().enumerate() {
            self.relief_jam[i] = reader.read(id);
        }
        self.schedule.cruise_ft = reader.read(&self.pressure_vars[0]);
        self.schedule.minutes = reader.read(&self.pressure_vars[1]);
        for i in 0..2 {
            self.jam[i] = reader.read(&self.jam_id[i]);
            self.reset_held[i] = reader.read(&self.reset_ids[i]);
        }
    }

    fn write(&self, writer: &mut SimulatorWriter) {
        let mut most_open = Ratio::default();
        for (i, v) in self.safety_valve.iter().enumerate() {
            writer.write(&self.relief_position[i], v.open_amount().get::<percent>());
            if v.open_amount() > most_open {
                most_open = v.open_amount();
            }
        }
        writer.write(
            &self.relief_position[3],
            self.negative.open_amount().get::<percent>(),
        );
        writer.write(&self.safety_report, most_open);
        writer.write(&self.active_id, self.active_system as f64);
        writer.write(&self.pressure_vars[2], self.schedule.phase as u8 as f64);
        writer.write(&self.pressure_vars[3], self.schedule.target);
        writer.write(&self.pressure_vars[4], self.schedule.ceiling);
        for i in 0..2 {
            let oh = &self.pressurization_overhead;
            writer.write(
                &self.positions[i],
                self.outflow_valve_open_amount(i).get::<percent>(),
            );
            writer.write(
                &self.manual[i],
                oh.is_in_man_mode() && (oh.selector == 0 || oh.selector == i + 1),
            );
            writer.write(&self.rpcu_id[i], self.rpcu[i]);
        }
        writer.write(
            &self.is_excessive_residual_pressure_id,
            self.is_excessive_residual_pressure,
        );
    }

    fn accept<T: SimulationElementVisitor>(&mut self, visitor: &mut T) {
        accept_iterable!(self.cpc, visitor);
        accept_iterable!(self.cpc_interface, visitor);
        accept_iterable!(self.outflow_valve, visitor);
        self.pressurization_overhead.accept(visitor);
        accept_iterable!(self.safety_valve, visitor);

        visitor.visit(self);
    }
}

struct PressurizationSystemInterfaceUnit {
    discrete_word_id: VariableIdentifier,

    discrete_word: Arinc429Word<u32>,
}

impl PressurizationSystemInterfaceUnit {
    fn new(context: &mut InitContext, cpc_id: u8) -> Self {
        Self {
            discrete_word_id: context.get_identifier(format!("PRESS_CPC_{}_DISCRETE_WORD", cpc_id)),

            discrete_word: Arinc429Word::new(0, SignStatus::NoComputedData),
        }
    }

    fn update(
        &mut self,
        cpc: &CabinPressureController<A320PressurizationConstants>,
        powered: bool,
    ) {
        if !powered || cpc.has_fault() {
            self.discrete_word = Arinc429Word::new(0, SignStatus::FailureWarning);
        } else {
            self.discrete_word = Arinc429Word::new(0, SignStatus::NormalOperation);

            self.discrete_word.set_bit(11, cpc.is_active());
            self.discrete_word.set_bit(12, cpc.has_fault());
            self.discrete_word.set_bit(14, cpc.is_excessive_alt());
            self.discrete_word.set_bit(15, cpc.is_low_diff_pressure());
            self.discrete_word
                .set_bit(17, !cpc.landing_elevation_is_auto());
        }
    }
}

impl SimulationElement for PressurizationSystemInterfaceUnit {
    fn write(&self, writer: &mut SimulatorWriter) {
        writer.write(&self.discrete_word_id, self.discrete_word);
    }
}

struct A320PressurizationConstants;

impl PressurizationConstants for A320PressurizationConstants {
    // Volume data from A330 AIRCRAFT CHARACTERISTICS - AIRPORT AND MAINTENANCE PLANNING
    const CABIN_ZONE_VOLUME_CUBIC_METER: f64 = 372.; // m3
    const COCKPIT_VOLUME_CUBIC_METER: f64 = 12.; // m3
    const FWD_CARGO_ZONE_VOLUME_CUBIC_METER: f64 = 0.; // m3 Not used in A320
    const BULK_CARGO_ZONE_VOLUME_CUBIC_METER: f64 = 0.; // m3 Not used in A320
    const PRESSURIZED_FUSELAGE_VOLUME_CUBIC_METER: f64 = 1056.; // m3
    const CABIN_LEAKAGE_AREA: f64 = 0.0003; // m2
    const OUTFLOW_VALVE_SIZE: f64 = 0.05; // m2
    const SAFETY_VALVE_SIZE: f64 = 0.02; // m2
    const DOOR_OPENING_AREA: f64 = 1.5; // m2
    const HULL_BREACH_AREA: f64 = 0.02; // m2

    const MAX_CLIMB_RATE: f64 = 1000.; // fpm
    const MAX_CLIMB_RATE_IN_DESCENT: f64 = 500.; // fpm
    const MAX_DESCENT_RATE: f64 = -750.; // fpm
    const MAX_ABORT_DESCENT_RATE: f64 = -500.; //fpm
    const MAX_TAKEOFF_DELTA_P: f64 = 0.1; // PSI
    const MAX_CLIMB_DELTA_P: f64 = 8.70; // PSI
    const MAX_CLIMB_CABIN_ALTITUDE: f64 = 8000.; // feet
    const MAX_SAFETY_DELTA_P: f64 = 8.85; // PSI
    const MIN_SAFETY_DELTA_P: f64 = -0.73; // PSI
    const TAKEOFF_RATE: f64 = -328.;
    const DEPRESS_RATE: f64 = 500.;
    const EXCESSIVE_ALT_WARNING: f64 = 9550.; // feet
    const EXCESSIVE_RESIDUAL_PRESSURE_WARNING: f64 = 0.036; // PSI
    const LOW_DIFFERENTIAL_PRESSURE_WARNING: f64 = 1.45; // PSI
}

pub struct A320PressurizationOverheadPanel {
    selector: usize,
    selector_id: VariableIdentifier,
    mode_sel: AutoManFaultPushButton,
    man_vs_ctl_switch: SpringLoadedSwitch,
    ldg_elev_knob: ValueKnob,
    ditching: NormalOnPushButton,
}

impl A320PressurizationOverheadPanel {
    pub fn new(context: &mut InitContext) -> Self {
        Self {
            selector: 0,
            selector_id: context.get_identifier("OVHD_PRESS_VALVE_SEL".to_owned()),
            mode_sel: AutoManFaultPushButton::new_auto(context, "PRESS_MODE_SEL"),
            man_vs_ctl_switch: SpringLoadedSwitch::new(context, "PRESS_MAN_VS_CTL"),
            ldg_elev_knob: ValueKnob::new_with_value(context, "PRESS_LDG_ELEV", -4000.),
            ditching: NormalOnPushButton::new_normal(context, "PRESS_DITCHING"),
        }
    }

    fn man_vs_switch_position(&self) -> usize {
        self.man_vs_ctl_switch.position()
    }

    fn set_mode_sel_fault(&mut self, cpc_dual_failure: bool) {
        self.mode_sel.set_fault(cpc_dual_failure);
    }
}

impl SimulationElement for A320PressurizationOverheadPanel {
    fn read(&mut self, reader: &mut SimulatorReader) {
        let position: f64 = reader.read(&self.selector_id);
        self.selector = match position as usize {
            1 => 1,
            2 => 2,
            _ => 0,
        };
    }

    fn accept<T: SimulationElementVisitor>(&mut self, visitor: &mut T) {
        self.mode_sel.accept(visitor);
        self.man_vs_ctl_switch.accept(visitor);
        self.ldg_elev_knob.accept(visitor);
        self.ditching.accept(visitor);

        visitor.visit(self);
    }
}

impl ControllerSignal<OutflowValveSignal> for A320PressurizationOverheadPanel {
    fn signal(&self) -> Option<OutflowValveSignal> {
        if !self.is_in_man_mode() {
            None
        } else {
            match self.man_vs_switch_position() {
                0 => Some(OutflowValveSignal::new_open()),
                1 => None,
                2 => Some(OutflowValveSignal::new_closed()),
                _ => panic!("Could not convert manual vertical speed switch position '{}' to pressure valve signal.", self.man_vs_switch_position()),
            }
        }
    }
}

impl PressurizationOverheadShared for A320PressurizationOverheadPanel {
    fn is_in_man_mode(&self) -> bool {
        !self.mode_sel.is_auto()
    }

    fn ditching_is_on(&self) -> bool {
        self.ditching.is_on()
    }

    fn ldg_elev_is_auto(&self) -> bool {
        let margin = 100.;
        self.ldg_elev_knob.value() < -(2000. + margin)
    }

    fn ldg_elev_knob_value(&self) -> f64 {
        self.ldg_elev_knob.value().clamp(-2000., 14000.)
    }
}

struct ResidualPressureController {
    timer: Duration,
}

impl ResidualPressureController {
    fn new() -> Self {
        Self {
            timer: Duration::from_secs(0),
        }
    }

    fn update(
        &mut self,
        context: &UpdateContext,
        engines: [&impl EngineCorrectedN1; 2],
        outflow_valve_open_amount: Ratio,
        is_in_man_mode: bool,
        lgciu_gears_compressed: bool,
        cabin_delta_p: Pressure,
        all_adirs_slow: bool,
    ) {
        self.timer = if outflow_valve_open_amount < Ratio::new::<percent>(100.)
            && is_in_man_mode
            && lgciu_gears_compressed
            && (!(engines
                .iter()
                .any(|&x| x.corrected_n1() > Ratio::new::<percent>(15.)))
                || all_adirs_slow)
            && (cabin_delta_p > Pressure::new::<hectopascal>(2.5)
                || self.timer != Duration::from_secs(0))
        {
            self.timer + context.delta()
        } else {
            Duration::from_secs(0)
        }
    }
}

impl ControllerSignal<OutflowValveSignal> for ResidualPressureController {
    fn signal(&self) -> Option<OutflowValveSignal> {
        if self.timer > Duration::from_secs(55) {
            Some(OutflowValveSignal::new_open())
        } else {
            None
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use ntest::assert_about_eq;
    use systems::{
        electrical::{test::TestElectricitySource, ElectricalBus, Electricity},
        pneumatic::{
            valve::{DefaultValve, PneumaticExhaust},
            ControllablePneumaticValve, EngineModeSelector, EngineState, PneumaticPipe, Precooler,
            PressureTransducer,
        },
        shared::{
            arinc429::{Arinc429Word, SignStatus},
            InternationalStandardAtmosphere, PneumaticValve, PotentialOrigin,
        },
        simulation::{
            test::{ReadByName, SimulationTestBed, TestBed, WriteByName},
            Aircraft, Read, SimulationElement, SimulationElementVisitor, SimulatorReader,
            UpdateContext,
        },
    };
    use uom::si::{
        length::{foot, meter},
        mass_rate::kilogram_per_second,
        pressure::{hectopascal, psi},
        thermodynamic_temperature::degree_celsius,
        velocity::{foot_per_minute, meter_per_second},
        volume::cubic_meter,
    };

    struct TestAdirs {
        static_valid: bool,
        ground_speed: Velocity,
        true_airspeed: Velocity,
        baro_correction: Pressure,
        baro_correction_ssm: SignStatus,
        ambient_pressure: Pressure,
    }
    impl TestAdirs {
        fn new() -> Self {
            Self {
                static_valid: true,
                ground_speed: Velocity::default(),
                true_airspeed: Velocity::default(),
                baro_correction: Pressure::new::<hectopascal>(1013.25),
                baro_correction_ssm: SignStatus::NormalOperation,
                ambient_pressure: Pressure::new::<hectopascal>(1013.25),
            }
        }
        fn set_true_airspeed(&mut self, airspeed: Velocity) {
            self.true_airspeed = airspeed;
        }
        fn set_baro_correction(&mut self, altimeter_setting: Pressure) {
            self.baro_correction = altimeter_setting;
        }
        fn set_baro_correction_fault(&mut self, fault: bool) {
            self.baro_correction_ssm = if fault {
                SignStatus::FailureWarning
            } else {
                SignStatus::NormalOperation
            }
        }
        fn set_ambient_pressure(&mut self, pressure: Pressure) {
            self.ambient_pressure = pressure;
        }
    }
    impl AdirsToAirCondInterface for TestAdirs {
        fn ground_speed(&self, _adiru_number: usize) -> Arinc429Word<Velocity> {
            Arinc429Word::new(self.ground_speed, SignStatus::NormalOperation)
        }
        fn true_airspeed(&self, _adiru_number: usize) -> Arinc429Word<Velocity> {
            Arinc429Word::new(self.true_airspeed, SignStatus::NormalOperation)
        }
        fn baro_correction(&self, _adiru_number: usize) -> Arinc429Word<Pressure> {
            Arinc429Word::new(self.baro_correction, self.baro_correction_ssm)
        }
        fn ambient_static_pressure(&self, _adiru_number: usize) -> Arinc429Word<Pressure> {
            Arinc429Word::new(
                self.ambient_pressure,
                if self.static_valid {
                    SignStatus::NormalOperation
                } else {
                    SignStatus::NoComputedData
                },
            )
        }
    }

    struct TestEngine {
        corrected_n1: Ratio,
    }
    impl TestEngine {
        fn new(engine_corrected_n1: Ratio) -> Self {
            Self {
                corrected_n1: engine_corrected_n1,
            }
        }
        fn set_engine_n1(&mut self, n: Ratio) {
            self.corrected_n1 = n;
        }
    }
    impl EngineCorrectedN1 for TestEngine {
        fn corrected_n1(&self) -> Ratio {
            self.corrected_n1
        }
    }

    struct TestEngineFirePushButtons {
        is_released: [bool; 2],
    }
    impl TestEngineFirePushButtons {
        fn new() -> Self {
            Self {
                is_released: [false; 2],
            }
        }
    }
    impl EngineFirePushButtons for TestEngineFirePushButtons {
        fn is_released(&self, engine_number: usize) -> bool {
            self.is_released[engine_number - 1]
        }
    }

    struct TestFadec {
        engine_1_state_id: VariableIdentifier,
        engine_2_state_id: VariableIdentifier,

        engine_1_state: EngineState,
        engine_2_state: EngineState,

        engine_mode_selector_id: VariableIdentifier,
        engine_mode_selector_position: EngineModeSelector,
    }
    impl TestFadec {
        fn new(context: &mut InitContext) -> Self {
            Self {
                engine_1_state_id: context.get_identifier("ENGINE_STATE:1".to_owned()),
                engine_2_state_id: context.get_identifier("ENGINE_STATE:2".to_owned()),
                engine_1_state: EngineState::Off,
                engine_2_state: EngineState::Off,
                engine_mode_selector_id: context
                    .get_identifier("TURB ENG IGNITION SWITCH EX1:1".to_owned()),
                engine_mode_selector_position: EngineModeSelector::Norm,
            }
        }

        fn engine_state(&self, number: usize) -> EngineState {
            match number {
                1 => self.engine_1_state,
                2 => self.engine_2_state,
                _ => panic!("Invalid engine number"),
            }
        }

        fn engine_mode_selector(&self) -> EngineModeSelector {
            self.engine_mode_selector_position
        }
    }
    impl SimulationElement for TestFadec {
        fn read(&mut self, reader: &mut SimulatorReader) {
            self.engine_1_state = reader.read(&self.engine_1_state_id);
            self.engine_2_state = reader.read(&self.engine_2_state_id);
            self.engine_mode_selector_position = reader.read(&self.engine_mode_selector_id);
        }
    }

    struct TestPayload;
    impl NumberOfPassengers for TestPayload {
        fn number_of_passengers(&self, _ps: usize) -> i8 {
            0
        }
    }

    struct TestPneumatic {
        apu_bleed_air_valve: DefaultValve,
        engine_bleed: [TestEngineBleed; 2],
        cross_bleed_valve: DefaultValve,
        fadec: TestFadec,
        pub packs: [TestPneumaticPackComplex; 2],
    }

    impl TestPneumatic {
        fn new(context: &mut InitContext) -> Self {
            Self {
                apu_bleed_air_valve: DefaultValve::new_closed(),
                engine_bleed: [TestEngineBleed::new(), TestEngineBleed::new()],
                cross_bleed_valve: DefaultValve::new_closed(),
                fadec: TestFadec::new(context),
                packs: [
                    TestPneumaticPackComplex::new(1),
                    TestPneumaticPackComplex::new(2),
                ],
            }
        }

        fn update(
            &mut self,
            context: &UpdateContext,
            pack_flow_valve_signals: &impl PackFlowControllers,
            engine_bleed: [&impl EngineCorrectedN1; 2],
        ) {
            self.engine_bleed
                .iter_mut()
                .for_each(|b| b.update(context, engine_bleed));
            self.packs
                .iter_mut()
                .zip(self.engine_bleed.iter_mut())
                .for_each(|(pack, engine_bleed)| {
                    pack.update(context, engine_bleed, pack_flow_valve_signals)
                });
        }
    }

    impl PneumaticBleed for TestPneumatic {
        fn apu_bleed_is_on(&self) -> bool {
            self.apu_bleed_air_valve.is_open()
        }
        fn engine_crossbleed_is_on(&self) -> bool {
            self.cross_bleed_valve.is_open()
        }
    }
    impl EngineStartState for TestPneumatic {
        fn engine_state(&self, engine_number: usize) -> EngineState {
            self.fadec.engine_state(engine_number)
        }
        fn engine_mode_selector(&self) -> EngineModeSelector {
            self.fadec.engine_mode_selector()
        }
    }
    impl PackFlowValveState for TestPneumatic {
        fn pack_flow_valve_is_open(&self, pack_id: usize) -> bool {
            self.packs[pack_id - 1].pfv_open_amount() > Ratio::default()
        }
        fn pack_flow_valve_air_flow(&self, pack_id: usize) -> MassRate {
            self.packs[pack_id - 1].pack_flow_valve_air_flow()
        }
        fn pack_flow_valve_inlet_pressure(&self, pack_id: usize) -> Option<Pressure> {
            self.packs[pack_id - 1].pack_flow_valve_inlet_pressure()
        }
    }
    impl SimulationElement for TestPneumatic {
        fn accept<V: SimulationElementVisitor>(&mut self, visitor: &mut V) {
            self.fadec.accept(visitor);
            for pack in &mut self.packs {
                pack.accept(visitor);
            }

            visitor.visit(self);
        }
    }

    struct TestEngineBleed {
        precooler: Precooler,
        precooler_outlet_pipe: PneumaticPipe,
    }
    impl TestEngineBleed {
        fn new() -> Self {
            Self {
                precooler: Precooler::new(180. * 2.),
                precooler_outlet_pipe: PneumaticPipe::new(
                    Volume::new::<cubic_meter>(5.),
                    Pressure::new::<psi>(14.7),
                    ThermodynamicTemperature::new::<degree_celsius>(15.),
                ),
            }
        }

        fn update(&mut self, context: &UpdateContext, engine_bleed: [&impl EngineCorrectedN1; 2]) {
            let mut precooler_inlet_pipe = if engine_bleed
                .iter()
                .any(|e| e.corrected_n1() > Ratio::new::<percent>(10.))
            {
                PneumaticPipe::new(
                    Volume::new::<cubic_meter>(8.),
                    Pressure::new::<psi>(44.),
                    ThermodynamicTemperature::new::<degree_celsius>(144.),
                )
            } else {
                PneumaticPipe::new(
                    Volume::new::<cubic_meter>(8.),
                    Pressure::new::<psi>(14.7),
                    ThermodynamicTemperature::new::<degree_celsius>(15.),
                )
            };
            let mut precooler_supply_pipe = if engine_bleed
                .iter()
                .any(|e| e.corrected_n1() > Ratio::new::<percent>(10.))
            {
                PneumaticPipe::new(
                    Volume::new::<cubic_meter>(16.),
                    Pressure::new::<psi>(14.7),
                    ThermodynamicTemperature::new::<degree_celsius>(131.),
                )
            } else {
                PneumaticPipe::new(
                    Volume::new::<cubic_meter>(16.),
                    Pressure::new::<psi>(14.7),
                    ThermodynamicTemperature::new::<degree_celsius>(15.),
                )
            };
            self.precooler.update(
                context,
                &mut precooler_inlet_pipe,
                &mut precooler_supply_pipe,
                &mut self.precooler_outlet_pipe,
            );
        }
    }
    impl PneumaticContainer for TestEngineBleed {
        fn pressure(&self) -> Pressure {
            self.precooler_outlet_pipe.pressure()
        }

        fn volume(&self) -> Volume {
            self.precooler_outlet_pipe.volume()
        }

        fn temperature(&self) -> ThermodynamicTemperature {
            self.precooler_outlet_pipe.temperature()
        }

        fn mass(&self) -> Mass {
            self.precooler_outlet_pipe.mass()
        }

        fn change_fluid_amount(
            &mut self,
            fluid_amount: Mass,
            fluid_temperature: ThermodynamicTemperature,
            fluid_pressure: Pressure,
        ) {
            self.precooler_outlet_pipe.change_fluid_amount(
                fluid_amount,
                fluid_temperature,
                fluid_pressure,
            )
        }

        fn update_temperature(&mut self, temperature: TemperatureInterval) {
            self.precooler_outlet_pipe.update_temperature(temperature);
        }
    }

    struct TestPneumaticPackComplex {
        engine_number: usize,
        pack_container: PneumaticPipe,
        exhaust: PneumaticExhaust,
        pack_flow_valve: DefaultValve,
        pack_inlet_pressure_sensor: PressureTransducer,
    }
    impl TestPneumaticPackComplex {
        fn new(engine_number: usize) -> Self {
            Self {
                engine_number,
                pack_container: PneumaticPipe::new(
                    Volume::new::<cubic_meter>(2.),
                    Pressure::new::<psi>(14.7),
                    ThermodynamicTemperature::new::<degree_celsius>(15.),
                ),
                exhaust: PneumaticExhaust::new(1.05, 1.05, Pressure::new::<psi>(0.)),
                pack_flow_valve: DefaultValve::new_closed(),
                pack_inlet_pressure_sensor: PressureTransducer::new(
                    ElectricalBusType::DirectCurrentEssentialShed,
                ),
            }
        }
        fn update(
            &mut self,
            context: &UpdateContext,
            from: &mut impl PneumaticContainer,
            pack_flow_valve_signals: &impl PackFlowControllers,
        ) {
            self.pack_flow_valve.update_open_amount(
                pack_flow_valve_signals.pack_flow_controller(self.engine_number),
            );
            self.pack_inlet_pressure_sensor.update(context, from);
            self.pack_flow_valve
                .update_move_fluid(context, from, &mut self.pack_container);
            self.exhaust
                .update_move_fluid(context, &mut self.pack_container);
        }
        fn pfv_open_amount(&self) -> Ratio {
            self.pack_flow_valve.open_amount()
        }
        fn pack_flow_valve_air_flow(&self) -> MassRate {
            self.pack_flow_valve.fluid_flow()
        }
        fn pack_flow_valve_inlet_pressure(&self) -> Option<Pressure> {
            self.pack_inlet_pressure_sensor.signal()
        }
    }
    impl PneumaticContainer for TestPneumaticPackComplex {
        fn pressure(&self) -> Pressure {
            self.pack_container.pressure()
        }

        fn volume(&self) -> Volume {
            self.pack_container.volume()
        }

        fn temperature(&self) -> ThermodynamicTemperature {
            self.pack_container.temperature()
        }

        fn mass(&self) -> Mass {
            self.pack_container.mass()
        }

        fn change_fluid_amount(
            &mut self,
            fluid_amount: Mass,
            fluid_temperature: ThermodynamicTemperature,
            fluid_pressure: Pressure,
        ) {
            self.pack_container
                .change_fluid_amount(fluid_amount, fluid_temperature, fluid_pressure)
        }

        fn update_temperature(&mut self, temperature: TemperatureInterval) {
            self.pack_container.update_temperature(temperature);
        }
    }
    impl SimulationElement for TestPneumaticPackComplex {
        fn accept<V: SimulationElementVisitor>(&mut self, visitor: &mut V) {
            self.pack_inlet_pressure_sensor.accept(visitor);

            visitor.visit(self);
        }
    }

    struct TestLgciu {
        compressed: bool,
    }
    impl TestLgciu {
        fn new(compressed: bool) -> Self {
            Self { compressed }
        }

        fn set_on_ground(&mut self, on_ground: bool) {
            self.compressed = on_ground;
        }
    }
    impl LgciuWeightOnWheels for TestLgciu {
        fn left_and_right_gear_compressed(&self, _treat_ext_pwr_as_ground: bool) -> bool {
            self.compressed
        }
        fn right_gear_compressed(&self, _treat_ext_pwr_as_ground: bool) -> bool {
            true
        }
        fn right_gear_extended(&self, _treat_ext_pwr_as_ground: bool) -> bool {
            false
        }
        fn left_gear_compressed(&self, _treat_ext_pwr_as_ground: bool) -> bool {
            true
        }
        fn left_gear_extended(&self, _treat_ext_pwr_as_ground: bool) -> bool {
            false
        }
        fn left_and_right_gear_extended(&self, _treat_ext_pwr_as_ground: bool) -> bool {
            false
        }
        fn nose_gear_compressed(&self, _treat_ext_pwr_as_ground: bool) -> bool {
            true
        }
        fn nose_gear_extended(&self, _treat_ext_pwr_as_ground: bool) -> bool {
            false
        }
    }

    struct TestAircraft {
        a320_cabin_air: A320AirConditioning,
        adirs: TestAdirs,
        engine_1: TestEngine,
        engine_2: TestEngine,
        engine_fire_push_buttons: TestEngineFirePushButtons,
        payload: TestPayload,
        pneumatic: TestPneumatic,
        lgciu1: TestLgciu,
        lgciu2: TestLgciu,
        powered_dc_source_1: TestElectricitySource,
        powered_ac_source_1: TestElectricitySource,
        powered_dc_source_2: TestElectricitySource,
        powered_ac_source_2: TestElectricitySource,
        dc_1_bus: ElectricalBus,
        ac_1_bus: ElectricalBus,
        dc_2_bus: ElectricalBus,
        ac_2_bus: ElectricalBus,
        dc_ess_bus: ElectricalBus,
        dc_ess_shed_bus: ElectricalBus,
        dc_bat_bus: ElectricalBus,
    }

    impl TestAircraft {
        // Atmospheric constants
        const R: f64 = 287.058; // Specific gas constant for air - m2/s2/K
        const G: f64 = 9.80665; // Gravity - m/s2
        const T_0: f64 = 288.2; // ISA standard temperature - K
        const P_0: f64 = 1013.25; // ISA standard pressure at sea level - hPa
        const L: f64 = -0.00651; // Adiabatic lapse rate - K/m

        fn new(context: &mut InitContext) -> Self {
            let mut test_aircraft = Self {
                a320_cabin_air: A320AirConditioning::new(context),
                adirs: TestAdirs::new(),
                engine_1: TestEngine::new(Ratio::default()),
                engine_2: TestEngine::new(Ratio::default()),
                engine_fire_push_buttons: TestEngineFirePushButtons::new(),
                payload: TestPayload {},
                pneumatic: TestPneumatic::new(context),
                lgciu1: TestLgciu::new(false),
                lgciu2: TestLgciu::new(false),
                powered_dc_source_1: TestElectricitySource::powered(
                    context,
                    PotentialOrigin::Battery(1),
                ),
                powered_ac_source_1: TestElectricitySource::powered(
                    context,
                    PotentialOrigin::EngineGenerator(1),
                ),
                powered_dc_source_2: TestElectricitySource::powered(
                    context,
                    PotentialOrigin::Battery(2),
                ),
                powered_ac_source_2: TestElectricitySource::powered(
                    context,
                    PotentialOrigin::EngineGenerator(2),
                ),
                dc_1_bus: ElectricalBus::new(context, ElectricalBusType::DirectCurrent(1)),
                ac_1_bus: ElectricalBus::new(context, ElectricalBusType::AlternatingCurrent(1)),
                dc_2_bus: ElectricalBus::new(context, ElectricalBusType::DirectCurrent(2)),
                ac_2_bus: ElectricalBus::new(context, ElectricalBusType::AlternatingCurrent(2)),
                dc_ess_shed_bus: ElectricalBus::new(
                    context,
                    ElectricalBusType::DirectCurrentEssentialShed,
                ),
                dc_ess_bus: ElectricalBus::new(context, ElectricalBusType::DirectCurrentEssential),
                dc_bat_bus: ElectricalBus::new(context, ElectricalBusType::DirectCurrentBattery),
            };
            test_aircraft
                .a320_cabin_air
                .a320_pressurization_system
                .active_system = 1;
            test_aircraft
        }

        fn set_on_ground(&mut self, on_ground: bool) {
            self.lgciu1.set_on_ground(on_ground);
            self.lgciu2.set_on_ground(on_ground);
        }

        fn set_engine_n1(&mut self, n: Ratio) {
            self.engine_1.set_engine_n1(n);
            self.engine_2.set_engine_n1(n);
        }

        fn run_with_vertical_speed_of(&mut self, delta: Duration, vertical_speed: Velocity) {
            let distance: Length = Length::new::<meter>(
                vertical_speed.get::<meter_per_second>() * delta.as_secs_f64(),
            );
            self.set_pressure_based_on_vs(distance);
        }

        fn set_pressure_based_on_vs(&mut self, alt_diff: Length) {
            // We find the atmospheric pressure that would give us the desired v/s
            let init_pressure_ratio: f64 =
                self.adirs.ambient_pressure.get::<hectopascal>() / Self::P_0;

            let init_altitude: Length = Length::new::<meter>(
                ((Self::T_0 / init_pressure_ratio.powf((Self::L * Self::R) / Self::G)) - Self::T_0)
                    / Self::L,
            );
            let final_altitude: Length = init_altitude + alt_diff;
            let final_pressure_ratio: f64 = (1.
                / (final_altitude.get::<meter>() * Self::L / Self::T_0 + 1.))
                .powf(Self::G / (Self::L * Self::R));
            let final_pressure: Pressure =
                Pressure::new::<hectopascal>(final_pressure_ratio * Self::P_0);

            self.adirs.set_ambient_pressure(final_pressure);
        }
    }
    impl Aircraft for TestAircraft {
        fn update_before_power_distribution(
            &mut self,
            _context: &UpdateContext,
            electricity: &mut Electricity,
        ) {
            electricity.supplied_by(&self.powered_dc_source_1);
            electricity.supplied_by(&self.powered_ac_source_1);
            electricity.supplied_by(&self.powered_dc_source_2);
            electricity.supplied_by(&self.powered_ac_source_2);
            electricity.flow(&self.powered_dc_source_1, &self.dc_1_bus);
            electricity.flow(&self.powered_ac_source_1, &self.ac_1_bus);
            electricity.flow(&self.powered_dc_source_2, &self.dc_2_bus);
            electricity.flow(&self.powered_ac_source_2, &self.ac_2_bus);
            electricity.flow(&self.powered_dc_source_1, &self.dc_ess_bus);
            electricity.flow(&self.powered_dc_source_1, &self.dc_ess_shed_bus);
            electricity.flow(&self.powered_dc_source_1, &self.dc_bat_bus);
        }
        fn update_after_power_distribution(&mut self, context: &UpdateContext) {
            self.pneumatic.update(
                context,
                &self.a320_cabin_air,
                [&self.engine_1, &self.engine_2],
            );
            self.a320_cabin_air.update(
                context,
                &self.adirs,
                [&self.engine_1, &self.engine_2],
                &self.engine_fire_push_buttons,
                &self.payload,
                &self.pneumatic,
                [&self.lgciu1, &self.lgciu2],
            );
        }
    }
    impl SimulationElement for TestAircraft {
        fn accept<V: SimulationElementVisitor>(&mut self, visitor: &mut V) {
            self.a320_cabin_air.accept(visitor);
            self.pneumatic.accept(visitor);

            visitor.visit(self);
        }
    }

    struct CabinAirTestBed {
        test_bed: SimulationTestBed<TestAircraft>,
        stored_pressure: Option<Pressure>,
        stored_ofv_open_amount: Option<Ratio>,
        stored_vertical_speed: Option<Velocity>,
        vertical_speed: Velocity,
    }
    impl CabinAirTestBed {
        fn new() -> Self {
            let mut test_bed = CabinAirTestBed {
                test_bed: SimulationTestBed::new(TestAircraft::new),
                stored_pressure: None,
                stored_ofv_open_amount: None,
                stored_vertical_speed: None,
                vertical_speed: Velocity::default(),
            };
            test_bed.set_pressure_altitude(Length::default());
            test_bed.indicated_airspeed(Velocity::new::<knot>(250.));
            test_bed.set_ambient_temperature(ThermodynamicTemperature::new::<degree_celsius>(24.));
            test_bed.command_measured_temperature(
                [ThermodynamicTemperature::new::<degree_celsius>(24.); 2],
            );
            test_bed.command_pack_flow_selector_position(1);
            test_bed.command_engine_n1(Ratio::new::<percent>(30.));

            test_bed
        }

        fn on_ground(mut self) -> Self {
            self.set_ambient_pressure(Pressure::new::<hectopascal>(1013.25));
            self.indicated_airspeed(Velocity::default());
            self.set_pressure_altitude(Length::default());
            self.set_vertical_speed(Velocity::default());
            self.command_on_ground(true);
            self.command_sea_level_pressure(Pressure::new::<hectopascal>(1013.25));
            self.command_destination_qnh(Pressure::new::<hectopascal>(1013.25));
            self.run_with_vertical_speed(Duration::from_secs(1));
            self
        }

        fn and(self) -> Self {
            self
        }

        fn then(self) -> Self {
            self
        }

        fn run_and(mut self) -> Self {
            self.run_with_vertical_speed(Duration::from_secs(1));
            self
        }

        fn run_with_delta_of(mut self, delta: Duration) -> Self {
            self.run_with_vertical_speed(delta);
            self
        }

        fn and_run(mut self) -> Self {
            self.run_with_vertical_speed(Duration::from_secs(1));
            self
        }

        fn with(self) -> Self {
            self
        }

        fn iterate(mut self, iterations: usize) -> Self {
            for _ in 0..iterations {
                self.run_with_vertical_speed(Duration::from_secs(1));
            }
            self
        }

        fn iterate_with_delta(mut self, iterations: usize, delta: Duration) -> Self {
            for _ in 0..iterations {
                self.run_with_vertical_speed(delta);
            }
            self
        }

        fn run_with_vertical_speed(&mut self, delta: Duration) {
            let vertical_speed = self.vertical_speed;
            // Exercise the pneumatic feedback at a representative frame rate.
            let mut remaining = delta;
            while !remaining.is_zero() {
                let step = remaining.min(Duration::from_millis(40));
                self.command(|a| a.run_with_vertical_speed_of(step, vertical_speed));
                self.run_with_delta(step);
                remaining -= step;
            }
        }

        fn memorize_cabin_pressure(mut self) -> Self {
            self.stored_pressure = Some(self.cabin_pressure());
            self
        }

        fn memorize_outflow_valve_open_amount(mut self) -> Self {
            self.stored_ofv_open_amount = Some(self.outflow_valve_open_amount());
            self
        }

        fn memorize_vertical_speed(mut self) -> Self {
            self.stored_vertical_speed = Some(self.cabin_vs());
            self
        }

        fn initial_pressure(&self) -> Pressure {
            self.stored_pressure.unwrap()
        }

        fn command_ambient_pressure(&mut self, pressure: Pressure) {
            self.set_ambient_pressure(pressure);
            self.command(|a| a.adirs.set_ambient_pressure(pressure));
        }

        fn ambient_pressure_of(mut self, pressure: Pressure) -> Self {
            self.command_ambient_pressure(pressure);
            self
        }

        fn ambient_temperature_of(mut self, temperature: ThermodynamicTemperature) -> Self {
            self.set_ambient_temperature(temperature);
            self
        }

        fn indicated_airspeed(&mut self, velocity: Velocity) {
            self.set_indicated_airspeed(velocity);
            self.command(|a| a.adirs.set_true_airspeed(velocity));
        }

        fn indicated_airspeed_of(mut self, velocity: Velocity) -> Self {
            self.set_indicated_airspeed(velocity);
            self.command(|a| a.adirs.set_true_airspeed(velocity));
            self
        }

        fn vertical_speed_of(mut self, velocity: Velocity) -> Self {
            self.set_vertical_speed(velocity);
            self
        }

        fn set_on_ground(mut self) -> Self {
            self.command_on_ground(true);
            self
        }

        fn set_takeoff_power(mut self) -> Self {
            self.command_engine_n1(Ratio::new::<percent>(95.));
            self
        }

        fn cab_fans_pb_on(mut self, value: bool) -> Self {
            self.write_by_name("OVHD_VENT_CAB_FANS_PB_IS_ON", value);
            self
        }

        fn set_vertical_speed(&mut self, vertical_speed: Velocity) {
            self.vertical_speed = vertical_speed;
        }

        fn command_measured_temperature(&mut self, temp_array: [ThermodynamicTemperature; 2]) {
            for (temp, id) in temp_array.iter().zip(["CKPT", "FWD"].iter()) {
                let zone_measured_temp_id = format!("COND_{}_TEMP", &id);
                self.write_by_name(&zone_measured_temp_id, temp.get::<degree_celsius>());
            }
        }

        fn command_pack_flow_selector_position(&mut self, value: u8) {
            self.write_by_name("KNOB_OVHD_AIRCOND_PACKFLOW_Position", value);
        }

        fn command_sea_level_pressure(&mut self, value: Pressure) {
            self.write_by_name("SEA LEVEL PRESSURE", value.get::<hectopascal>());
        }

        fn command_destination_qnh(&mut self, value: Pressure) {
            self.write_by_name("DESTINATION_QNH", value.get::<hectopascal>());
        }

        fn command_ditching_pb_on(mut self) -> Self {
            self.write_by_name("OVHD_PRESS_DITCHING_PB_IS_ON", true);
            self
        }

        fn command_mode_sel_pb_auto(mut self) -> Self {
            self.write_by_name("OVHD_PRESS_MODE_SEL_PB_IS_AUTO", true);
            self
        }

        fn command_mode_sel_pb_man(mut self) -> Self {
            self.write_by_name("OVHD_PRESS_MODE_SEL_PB_IS_AUTO", false);
            self
        }

        fn command_ldg_elev_knob_value(mut self, value: f64) -> Self {
            self.write_by_name("OVHD_PRESS_LDG_ELEV_KNOB", value);
            self
        }

        fn command_packs_on_off(mut self, on_off: bool) -> Self {
            self.write_by_name("OVHD_COND_PACK_1_PB_IS_ON", on_off);
            self.write_by_name("OVHD_COND_PACK_2_PB_IS_ON", on_off);
            self
        }

        fn command_man_vs_switch_position(mut self, position: usize) -> Self {
            if position == 0 {
                self.write_by_name("OVHD_PRESS_MAN_VS_CTL_SWITCH", 0);
            } else if position == 2 {
                self.write_by_name("OVHD_PRESS_MAN_VS_CTL_SWITCH", 2);
            } else {
                self.write_by_name("OVHD_PRESS_MAN_VS_CTL_SWITCH", 1);
            }
            self
        }

        fn command_open_door(mut self) -> Self {
            self.write_by_name("INTERACTIVE POINT OPEN:0", Ratio::new::<percent>(100.));
            self
        }

        fn command_altimeter_setting(mut self, altimeter: Pressure) -> Self {
            self.command(|a| a.adirs.set_baro_correction(altimeter));
            self
        }

        fn command_altimeter_setting_fault(mut self, fault: bool) -> Self {
            self.command(|a| a.adirs.set_baro_correction_fault(fault));
            self
        }

        fn command_on_ground(&mut self, on_ground: bool) {
            self.command(|a| a.set_on_ground(on_ground));
        }

        fn command_engine_n1(&mut self, n1: Ratio) {
            self.command(|a| a.set_engine_n1(n1));
        }

        fn command_aircraft_climb(mut self, init_altitude: Length, final_altitude: Length) -> Self {
            const KPA_FT: f64 = 0.0205; //KPa/ft ASL
            const PRESSURE_CONSTANT: f64 = 911.47;

            self.command_on_ground(false);
            self.set_vertical_speed(Velocity::new::<foot_per_minute>(1000.));
            self.indicated_airspeed(Velocity::new::<knot>(150.));
            self.command_ambient_pressure(InternationalStandardAtmosphere::pressure_at_altitude(
                init_altitude,
            ));

            for i in ((init_altitude.get::<foot>() / 1000.) as u32)
                ..((final_altitude.get::<foot>() / 1000.) as u32)
            {
                self.command_ambient_pressure(Pressure::new::<hectopascal>(
                    PRESSURE_CONSTANT - (((i * 1000) as f64) * (KPA_FT)),
                ));
                self = self.iterate(45)
            }
            self.command_ambient_pressure(InternationalStandardAtmosphere::pressure_at_altitude(
                final_altitude,
            ));
            self.set_vertical_speed(Velocity::default());
            self.set_pressure_altitude(final_altitude);
            self.run_with_vertical_speed(Duration::from_secs(1));
            self
        }

        fn initial_outflow_valve_open_amount(&self) -> Ratio {
            self.stored_ofv_open_amount.unwrap()
        }

        fn initial_cabin_vs(&self) -> Velocity {
            self.stored_vertical_speed.unwrap()
        }

        fn cabin_altitude(&self) -> Length {
            self.query(|a| a.a320_cabin_air.a320_pressurization_system.cpc[0].cabin_altitude())
        }

        fn cabin_pressure(&self) -> Pressure {
            self.query(|a| {
                a.a320_cabin_air
                    .a320_cabin
                    .cabin_air_simulation
                    .cabin_pressure()
            })
        }

        fn cabin_temperature(&self) -> ThermodynamicTemperature {
            self.query(|a| {
                a.a320_cabin_air
                    .a320_cabin
                    .cabin_air_simulation
                    .cabin_temperature()[1]
            })
        }

        fn cabin_vs(&self) -> Velocity {
            self.query(|a| {
                a.a320_cabin_air.a320_pressurization_system.cpc[0].cabin_vertical_speed()
            })
        }

        fn cabin_delta_p(&self) -> Pressure {
            self.query(|a| a.a320_cabin_air.a320_pressurization_system.cpc[0].cabin_delta_p())
        }

        fn active_system(&self) -> usize {
            self.query(|a| a.a320_cabin_air.a320_pressurization_system.active_system)
        }

        fn outflow_valve_open_amount(&self) -> Ratio {
            self.query(|a| {
                a.a320_cabin_air.a320_pressurization_system.outflow_valve[0].open_amount()
            })
        }

        fn safety_valve_open_amount(&self) -> Ratio {
            self.query(|a| {
                a.a320_cabin_air
                    .a320_pressurization_system
                    .safety_valve_open_amount()
            })
        }

        fn landing_elevation(&self) -> Length {
            self.query(|a| a.a320_cabin_air.a320_pressurization_system.cpc[0].landing_elevation())
        }

        fn is_mode_sel_pb_auto(&mut self) -> bool {
            self.read_by_name("OVHD_PRESS_MODE_SEL_PB_IS_AUTO")
        }

        fn cabin_air_in(&self) -> MassRate {
            self.query(|a| {
                a.a320_cabin_air
                    .a320_air_conditioning_system
                    .outlet_air()
                    .flow_rate()
            })
        }

        fn reference_pressure(&self) -> Pressure {
            self.query(|a| a.a320_cabin_air.a320_pressurization_system.cpc[0].reference_pressure())
        }
    }
    impl TestBed for CabinAirTestBed {
        type Aircraft = TestAircraft;

        fn test_bed(&self) -> &SimulationTestBed<TestAircraft> {
            &self.test_bed
        }

        fn test_bed_mut(&mut self) -> &mut SimulationTestBed<TestAircraft> {
            &mut self.test_bed
        }
    }

    fn test_bed() -> CabinAirTestBed {
        CabinAirTestBed::new()
    }

    fn test_bed_in_cruise() -> CabinAirTestBed {
        let mut test_bed =
            test_bed().command_aircraft_climb(Length::default(), Length::new::<foot>(20000.));
        test_bed.set_pressure_altitude(Length::new::<foot>(20000.));
        test_bed.command_ambient_pressure(Pressure::new::<hectopascal>(472.));
        test_bed.set_vertical_speed(Velocity::new::<foot_per_minute>(90.));
        test_bed = test_bed.iterate(55);
        test_bed
    }

    fn test_bed_in_descent() -> CabinAirTestBed {
        test_bed_in_cruise()
            .vertical_speed_of(Velocity::new::<foot_per_minute>(-260.))
            .iterate(40)
    }

    mod a320_pressurization_tests {
        use super::*;
        use systems::failures::FailureType;

        #[test]
        fn conversion_from_pressure_to_altitude_works() {
            let test_bed = test_bed()
                .on_ground()
                .run_and()
                .command_packs_on_off(false)
                .ambient_pressure_of(InternationalStandardAtmosphere::pressure_at_altitude(
                    Length::new::<foot>(10000.),
                ))
                .iterate(100);

            assert!(
                (test_bed.cabin_altitude() - Length::new::<foot>(10000.)).abs()
                    < Length::new::<foot>(20.)
            );
        }

        #[test]
        fn pressure_initialization_works() {
            let test_bed = test_bed()
                .ambient_pressure_of(InternationalStandardAtmosphere::pressure_at_altitude(
                    Length::new::<foot>(39000.),
                ))
                .ambient_temperature_of(ThermodynamicTemperature::new::<degree_celsius>(-50.))
                .iterate(2);

            assert!(
                (test_bed.cabin_altitude() - Length::new::<foot>(7800.)).abs()
                    < Length::new::<foot>(50.)
            );
            assert!(
                (test_bed.cabin_pressure()
                    - InternationalStandardAtmosphere::pressure_at_altitude(Length::new::<foot>(
                        7800.
                    )))
                .get::<hectopascal>()
                .abs()
                    < 20.
            );
        }

        #[test]
        fn positive_cabin_vs_reduces_cabin_pressure() {
            let test_bed = test_bed()
                .run_and()
                .memorize_cabin_pressure()
                .then()
                .command_aircraft_climb(Length::new::<foot>(0.), Length::new::<foot>(10000.));

            assert!(test_bed.initial_pressure() > test_bed.cabin_pressure());
        }

        #[test]
        fn eighty_seconds_after_landing_cpc_switches() {
            let mut test_bed = test_bed_in_descent()
                .indicated_airspeed_of(Velocity::new::<knot>(99.))
                .then()
                .set_on_ground()
                .iterate(79);

            assert_eq!(test_bed.active_system(), 1);

            test_bed = test_bed.iterate(2);

            assert_eq!(test_bed.active_system(), 2);

            test_bed = test_bed.iterate(10);

            assert_eq!(test_bed.active_system(), 2);
        }

        #[test]
        fn eighty_seconds_after_landing_outflow_valve_opens() {
            let mut test_bed = test_bed_in_descent()
                .indicated_airspeed_of(Velocity::new::<knot>(99.))
                .then()
                .set_on_ground()
                .iterate(79);

            assert!(test_bed.outflow_valve_open_amount() < Ratio::new::<percent>(99.));

            test_bed = test_bed.iterate(5);

            assert!(test_bed.outflow_valve_open_amount() > Ratio::new::<percent>(99.));

            test_bed = test_bed.iterate(11);

            assert!(test_bed.outflow_valve_open_amount() > Ratio::new::<percent>(99.));
        }

        #[test]
        fn going_to_ground_and_ground_again_resets_valve_opening() {
            let mut test_bed = test_bed_in_descent()
                .indicated_airspeed_of(Velocity::new::<knot>(99.))
                .then()
                .set_on_ground()
                .iterate(79);

            assert!(test_bed.outflow_valve_open_amount() < Ratio::new::<percent>(99.));

            test_bed = test_bed.iterate(5);

            assert!(test_bed.outflow_valve_open_amount() > Ratio::new::<percent>(99.));

            test_bed.command_on_ground(false);
            test_bed = test_bed
                .indicated_airspeed_of(Velocity::new::<knot>(101.))
                .iterate(5);

            assert!(test_bed.outflow_valve_open_amount() < Ratio::new::<percent>(99.));

            test_bed = test_bed
                .indicated_airspeed_of(Velocity::new::<knot>(99.))
                .then()
                .set_on_ground()
                .iterate(79);

            assert!(test_bed.outflow_valve_open_amount() < Ratio::new::<percent>(99.));

            test_bed = test_bed.iterate(61);

            assert!(test_bed.outflow_valve_open_amount() > Ratio::new::<percent>(99.));
        }

        #[test]
        fn outflow_valve_closes_when_ditching_pb_is_on() {
            let mut test_bed = test_bed().iterate(50);

            assert!(test_bed.outflow_valve_open_amount() > Ratio::new::<percent>(1.));

            test_bed = test_bed.command_ditching_pb_on().iterate(10);

            assert!(test_bed.outflow_valve_open_amount() < Ratio::new::<percent>(1.));
        }

        #[test]
        fn eighty_seconds_after_landing_outflow_valve_doesnt_open_if_ditching_pb_is_on() {
            let mut test_bed = test_bed_in_descent()
                .indicated_airspeed_of(Velocity::new::<knot>(99.))
                .then()
                .set_on_ground()
                .iterate(79);

            assert!(test_bed.outflow_valve_open_amount() < Ratio::new::<percent>(99.));

            test_bed = test_bed.command_ditching_pb_on().iterate(5);

            assert!(test_bed.outflow_valve_open_amount() <= Ratio::new::<percent>(99.));
            assert!(test_bed.outflow_valve_open_amount() < Ratio::new::<percent>(1.));
        }

        #[test]
        fn eighty_seconds_after_landing_outflow_valve_doesnt_open_if_mode_sel_man() {
            let test_bed = test_bed_in_descent()
                .memorize_outflow_valve_open_amount()
                .command_mode_sel_pb_man()
                .indicated_airspeed_of(Velocity::new::<knot>(69.))
                .then()
                .set_on_ground()
                .iterate(55);

            assert_eq!(
                test_bed.outflow_valve_open_amount(),
                test_bed.initial_outflow_valve_open_amount()
            );
        }

        #[test]
        fn rpcu_opens_ofv_if_mode_sel_man() {
            let test_bed = test_bed_in_descent()
                .command_mode_sel_pb_man()
                .indicated_airspeed_of(Velocity::new::<knot>(69.))
                .then()
                .set_on_ground()
                .iterate(200);

            assert_eq!(
                test_bed.outflow_valve_open_amount(),
                Ratio::new::<percent>(100.)
            );
        }

        #[test]
        fn cpc_man_mode_starts_in_auto() {
            let mut test_bed = test_bed();
            assert!(test_bed.is_mode_sel_pb_auto());
        }

        #[test]
        fn cpc_switches_if_man_mode_is_engaged_for_at_least_3_seconds() {
            let mut test_bed = test_bed();

            assert_eq!(test_bed.active_system(), 1);

            test_bed = test_bed
                .command_mode_sel_pb_man()
                .run_and()
                .run_with_delta_of(Duration::from_secs_f64(3.))
                .command_mode_sel_pb_auto()
                .iterate(2);
            assert_eq!(test_bed.active_system(), 2);
        }

        #[test]
        fn cpc_does_not_switch_if_man_mode_is_engaged_for_less_than_3_seconds() {
            let mut test_bed = test_bed();

            assert_eq!(test_bed.active_system(), 1);

            test_bed = test_bed
                .command_mode_sel_pb_man()
                .run_and()
                .run_with_delta_of(Duration::from_secs_f64(1.9))
                .command_mode_sel_pb_auto()
                .iterate(2);

            assert_eq!(test_bed.active_system(), 1);
        }

        #[test]
        fn cpc_switching_timer_resets() {
            let mut test_bed = test_bed();

            assert_eq!(test_bed.active_system(), 1);

            test_bed = test_bed
                .command_mode_sel_pb_man()
                .run_and()
                .run_with_delta_of(Duration::from_secs_f64(1.9))
                .command_mode_sel_pb_auto()
                .iterate(2);
            assert_eq!(test_bed.active_system(), 1);

            test_bed = test_bed
                .command_mode_sel_pb_man()
                .run_and()
                .run_with_delta_of(Duration::from_secs_f64(1.9))
                .command_mode_sel_pb_auto()
                .iterate(2);
            assert_eq!(test_bed.active_system(), 1);
        }

        #[test]
        fn cpc_targets_manual_landing_elev_if_knob_not_in_initial_position() {
            let mut test_bed = test_bed();

            assert_eq!(test_bed.landing_elevation(), Length::default());

            test_bed = test_bed.command_ldg_elev_knob_value(1000.).and_run();

            assert_eq!(test_bed.landing_elevation(), Length::new::<foot>(1000.));
        }

        #[test]
        fn cpc_targets_auto_landing_elev_if_knob_returns_to_initial_position() {
            let mut test_bed = test_bed();

            assert_eq!(test_bed.landing_elevation(), Length::default());

            test_bed = test_bed.command_ldg_elev_knob_value(1000.).and_run();

            assert_eq!(test_bed.landing_elevation(), Length::new::<foot>(1000.));

            test_bed = test_bed.command_ldg_elev_knob_value(-4000.).and_run();

            assert_eq!(test_bed.landing_elevation(), Length::default());
        }

        #[test]
        fn aircraft_vs_starts_at_0() {
            let test_bed = test_bed().set_on_ground().iterate(300);

            assert!((test_bed.cabin_vs()).abs() < Velocity::new::<foot_per_minute>(1.));
        }

        #[test]
        fn outflow_valve_stays_open_on_ground() {
            let mut test_bed = test_bed().set_on_ground().iterate(10);

            assert_eq!(
                test_bed.outflow_valve_open_amount(),
                Ratio::new::<percent>(100.)
            );

            test_bed = test_bed.iterate(10);

            assert_eq!(
                test_bed.outflow_valve_open_amount(),
                Ratio::new::<percent>(100.)
            );
        }

        #[test]
        fn backup_pressure_tracks_local_static_with_all_adrs_invalid() {
            let mut b = test_bed().on_ground().command_packs_on_off(false);
            b.command_ambient_pressure(Pressure::new::<hectopascal>(946.));
            b.command(|a| a.adirs.static_valid = false);
            let b = b.iterate(60);
            assert!(b.cabin_delta_p().get::<psi>().abs() < 0.02);
        }

        #[test]
        fn reset_switches_transfer_without_reselecting_on_release() {
            let mut b = test_bed().on_ground().iterate(5);
            let first = b.active_system();
            let second = 3 - first;
            let key = |n: usize| format!("A339_RESET_CPC_{}", n);
            b.write_by_name(&key(first), true);
            let mut b = b.iterate(2);
            assert_eq!(b.active_system(), second);
            b.write_by_name(&key(first), false);
            let mut b = b.iterate(2);
            assert_eq!(b.active_system(), second);
            b.write_by_name(&key(second), true);
            let b = b.iterate(2);
            assert_eq!(b.active_system(), first);
        }

        #[test]
        fn loss_of_one_auto_supply_selects_the_other_controller() {
            let mut b = test_bed().on_ground().iterate(5);
            let original = b.active_system();
            b.command(|a| {
                if original == 1 {
                    a.powered_dc_source_1.unpower();
                } else {
                    a.powered_dc_source_2.unpower();
                }
            });
            let b = b.iterate(2);
            assert_eq!(b.active_system(), 3 - original);
        }

        #[test]
        fn jammed_safety_does_not_inhibit_other_valves_or_negative_relief() {
            let mut b = test_bed()
                .command_mode_sel_pb_man()
                .and_run()
                .command_man_vs_switch_position(2)
                .command_packs_on_off(false)
                .iterate(100);
            b.write_by_name("PRESS_SAFETY_1_JAM", true);
            let b = b
                .ambient_pressure_of(
                    Pressure::new::<hectopascal>(1013.25) + Pressure::new::<psi>(2.),
                )
                .iterate(1);
            b.query(|a| {
                let s = &a.a320_cabin_air.a320_pressurization_system;
                assert_eq!(s.safety_valve[0].open_amount(), Ratio::default());
                assert!(s.safety_valve[1..]
                    .iter()
                    .all(|v| v.open_amount() > Ratio::default()));
                assert!(s.negative.open_amount() > Ratio::default());
            });
        }

        #[test]
        fn climb_limits_and_descent_target() {
            let mut s = Schedule {
                minutes: 165.,
                cruise_ft: 35000.,
                previous_alt: Some(0.),
                ..Default::default()
            };
            s.set_target(1., true, true, false, 0., 0., 0.);
            assert_eq!(s.target, -328.);
            s.air_vs = 6000.;
            s.previous_alt = Some(30000.);
            s.set_target(1., false, false, false, 5500., 6., 9000.);
            assert_eq!(s.target, 1000.);
            assert_eq!(s.ceiling, 7460.);
            s.air_vs = 0.;
            s.set_target(32., false, false, false, 7460., 7., 0.);
            assert_eq!(s.phase, Phase::Cruise);
            assert_eq!(s.target, 0.);
            s.set_target(1., false, false, false, 7460., 7., 8100.);
            assert_eq!(s.ceiling, 8000.);
            s.air_vs = -5000.;
            s.set_target(1., false, false, false, 7460., 7., 0.);
            assert_eq!(s.target, -750.);
            s.set_target(1., true, false, true, 0., 0.1, 0.);
            assert_eq!(s.target, 500.);
        }

        #[test]
        fn arrival_corrections_do_not_rearm_takeoff_abort() {
            let mut s = Schedule::default();
            let step = |s: &mut Schedule, h: f64, vs: f64, sec: f64| {
                s.previous_alt = Some(h);
                s.air_vs = vs;
                s.set_target(sec, false, false, false, 1250., 0.6, 2000.);
            };
            s.previous_alt = Some(350.);
            s.set_target(1., true, true, false, 350., 0., 2000.);
            step(&mut s, 18000., 1800., 600.);
            step(&mut s, 18000., 0., 32.);
            step(&mut s, 2950., -1800., 500.);
            for _ in 0..3 {
                step(&mut s, 2965., 350., 4.);
                assert_eq!(s.phase, Phase::Descent);
                assert_eq!(s.target, 0.);
                step(&mut s, 2950., -350., 4.);
                assert_eq!(s.phase, Phase::Descent);
                // Destination is higher than the cabin and the departure.
                assert!(s.target > 0.);
            }
            step(&mut s, 2950., 0., 32.);
            step(&mut s, 2965., 350., 4.);
            assert_eq!(s.phase, Phase::Cruise);
            step(&mut s, 2840., -600., 12.);
            assert_eq!(s.phase, Phase::Descent);
            step(&mut s, 3050., 1500., 10.);
            assert_eq!(s.phase, Phase::Climb);
            step(&mut s, 2920., -1000., 8.);
            assert_eq!(s.phase, Phase::Descent);
        }

        #[test]
        fn early_return_targets_departure_pressure() {
            let mut s = Schedule {
                previous_alt: Some(350.),
                ..Default::default()
            };
            s.set_target(1., true, true, false, 350., 0., 2000.);
            s.previous_alt = Some(1600.);
            s.air_vs = 1200.;
            s.set_target(60., false, false, false, 500., 0.3, 2000.);
            s.previous_alt = Some(1400.);
            s.air_vs = -600.;
            s.set_target(20., false, false, false, 500., 0.3, 2000.);
            assert_eq!(s.phase, Phase::Abort);
            assert!(s.target < 0.);
        }

        #[test]
        fn low_cruise_tolerates_static_pressure_variation() {
            let mut s = Schedule {
                previous_alt: Some(350.),
                ..Default::default()
            };
            s.set_target(1., true, true, false, 350., 0., 350.);
            s.air_vs = 2200.;
            s.previous_alt = Some(7000.);
            s.set_target(180., false, false, false, 1000., 2.85, 350.);
            for i in 0..40 {
                let sign = if i % 2 == 0 { 1. } else { -1. };
                s.air_vs = if i % 5 == 0 { 0. } else { sign * 160. };
                s.previous_alt = Some(7000. + sign * 6.);
                s.set_target(1., false, false, false, 1000., 2.85, 350.);
            }
            assert_eq!(s.phase, Phase::Cruise);
            s.previous_alt = Some(6930.);
            s.air_vs = -600.;
            s.set_target(7., false, false, false, 1000., 2.85, 350.);
            assert_eq!(s.phase, Phase::Descent);
            assert!(s.target < 0.);
        }

        #[test]
        fn continuous_pressure_profile() {
            let mut b = test_bed()
                .on_ground()
                .iterate(30)
                .set_takeoff_power()
                .iterate(32);
            assert!((b.cabin_delta_p().get::<psi>() - 0.1).abs() < 0.01);
            b.command_on_ground(false);
            b.indicated_airspeed(Velocity::new::<knot>(230.));
            for (seconds, rate) in [(720, 2000.), (100, 0.), (960, -1500.)] {
                for j in 0..seconds {
                    let altitude = if rate > 0. {
                        (j + 1) as f64 * rate / 60.
                    } else {
                        24000. + (j + 1) as f64 * rate / 60.
                    };
                    for tick in 0..25 {
                        let ft = altitude - rate * (24 - tick) as f64 / 1500.;
                        b.command_ambient_pressure(
                            InternationalStandardAtmosphere::pressure_at_altitude(Length::new::<
                                foot,
                            >(
                                ft
                            )),
                        );
                        b.run_with_vertical_speed(Duration::from_millis(40));
                    }
                    let alt = b.cabin_altitude().get::<foot>();
                    assert!(
                        (-300.0..=8000.).contains(&alt),
                        "cabin altitude {alt} at {altitude}"
                    );
                    assert!(b.cabin_delta_p().get::<psi>() < 8.70);
                    let vs = b.cabin_vs().get::<foot_per_minute>();
                    if j > 30 {
                        assert!(
                            (-750.0..=1000.).contains(&vs),
                            "cabin rate {vs} at {altitude}"
                        );
                    }
                    if j == seconds - 1 {
                        if rate > 0. {
                            assert!((2000.0..=5000.).contains(&alt));
                        } else if rate == 0. {
                            assert!(vs.abs() < 10.);
                        } else {
                            assert!((b.cabin_delta_p().get::<psi>() - 0.1).abs() < 0.04);
                        }
                    }
                }
            }
            b.command_engine_n1(Ratio::new::<percent>(30.));
            b.indicated_airspeed(Velocity::new::<knot>(80.));
            let id = b.active_system();
            b = b.set_on_ground().iterate(79);
            assert_eq!(b.active_system(), id);
            b = b.iterate(7);
            assert_ne!(b.active_system(), id);
            assert_eq!(b.outflow_valve_open_amount(), Ratio::new::<percent>(100.));
        }
        #[test]
        fn cabin_vs_changes_to_takeoff() {
            let test_bed = test_bed()
                .set_on_ground()
                .iterate(50)
                .set_takeoff_power()
                .iterate_with_delta(400, Duration::from_millis(10));
            // Check the commanded rate immediately and allow the 4 s
            // actuator and filtered indication to settle before comparing V/S.
            assert_eq!(
                test_bed.query(|a| a.a320_cabin_air.a320_pressurization_system.schedule.target),
                -328.
            );
            assert!(test_bed.cabin_vs().get::<foot_per_minute>() < -250.);
            let test_bed = test_bed.iterate_with_delta(400, Duration::from_millis(10));

            assert!(
                (test_bed.cabin_vs() - Velocity::new::<foot_per_minute>(-328.)).abs()
                    < Velocity::new::<foot_per_minute>(20.)
            );
        }

        #[test]
        fn cabin_delta_p_does_not_exceed_0_1_during_takeoff() {
            let test_bed = test_bed()
                .on_ground()
                .iterate(20)
                .set_takeoff_power()
                .iterate_with_delta(300, Duration::from_millis(100));

            assert!(
                (test_bed.cabin_delta_p() - Pressure::new::<psi>(0.1)).abs()
                    < Pressure::new::<psi>(0.01)
            );
            assert!(test_bed.cabin_vs() < Velocity::new::<foot_per_minute>(10.));
        }

        #[test]
        fn cabin_vs_changes_to_climb() {
            let test_bed = test_bed()
                .iterate(10)
                .vertical_speed_of(Velocity::new::<foot_per_minute>(1000.))
                .ambient_pressure_of(Pressure::new::<hectopascal>(900.))
                .iterate_with_delta(200, Duration::from_millis(100));

            assert!(test_bed.cabin_vs() > Velocity::default());
        }

        #[test]
        fn cabin_vs_increases_with_altitude() {
            let test_bed = test_bed()
                .iterate(10)
                .with()
                .vertical_speed_of(Velocity::new::<foot_per_minute>(1000.))
                .then()
                .command_aircraft_climb(Length::new::<foot>(0.), Length::new::<foot>(10000.))
                .and()
                .iterate(10)
                .memorize_vertical_speed()
                .then()
                .command_aircraft_climb(Length::new::<foot>(10000.), Length::new::<foot>(30000.))
                .and()
                .iterate(10);

            assert!(test_bed.cabin_vs() > test_bed.initial_cabin_vs());
        }

        #[test]
        fn cabin_vs_changes_to_cruise() {
            let test_bed = test_bed_in_cruise().iterate_with_delta(200, Duration::from_millis(100));
            assert!(test_bed.cabin_vs().abs() < Velocity::new::<foot_per_minute>(10.));
        }

        #[test]
        fn cabin_vs_maintains_stability_in_cruise() {
            let mut test_bed = test_bed_in_cruise().iterate(400);

            assert!(test_bed.cabin_vs().abs() < Velocity::new::<foot_per_minute>(1.));

            test_bed = test_bed.iterate(200);

            assert!(test_bed.cabin_vs().abs() < Velocity::new::<foot_per_minute>(1.));

            test_bed = test_bed.iterate(3000);

            assert!(test_bed.cabin_vs().abs() < Velocity::new::<foot_per_minute>(1.));

            test_bed = test_bed.iterate(10000);

            assert!(test_bed.cabin_vs().abs() < Velocity::new::<foot_per_minute>(1.));
        }

        #[test]
        fn cabin_vs_changes_to_descent() {
            let test_bed = test_bed_in_cruise()
                .vertical_speed_of(Velocity::new::<foot_per_minute>(-260.))
                .iterate(45);

            assert!(test_bed.cabin_vs() > Velocity::new::<foot_per_minute>(-750.));
            assert!(test_bed.cabin_vs() < Velocity::new::<foot_per_minute>(0.));
        }

        #[test]
        fn cabin_vs_changes_to_ground() {
            let test_bed = test_bed_in_descent()
                .indicated_airspeed_of(Velocity::new::<knot>(99.))
                .then()
                .set_on_ground()
                .iterate(20);

            assert!(
                (test_bed.cabin_vs() - Velocity::new::<foot_per_minute>(500.)).abs()
                    < Velocity::new::<foot_per_minute>(10.)
            );
        }

        #[test]
        fn cabin_delta_p_does_not_exceed_8_70_psi_in_climb() {
            let test_bed = test_bed()
                .and_run()
                .with()
                .vertical_speed_of(Velocity::new::<foot_per_minute>(1000.))
                .iterate(5)
                .then()
                .command_aircraft_climb(Length::new::<foot>(1000.), Length::new::<foot>(39000.))
                .with()
                .vertical_speed_of(Velocity::default())
                .iterate(10);

            assert!(test_bed.cabin_delta_p() < Pressure::new::<psi>(8.70));
        }

        #[test]
        fn outflow_valve_closes_to_compensate_packs_off() {
            let test_bed = test_bed_in_cruise()
                .iterate(200)
                .memorize_outflow_valve_open_amount()
                .then()
                .command_packs_on_off(false)
                .iterate(100);

            assert!(test_bed.initial_outflow_valve_open_amount() > Ratio::default());
            assert_eq!(test_bed.outflow_valve_open_amount(), Ratio::default());
        }

        #[test]
        fn outflow_valve_does_not_move_when_man_mode_engaged() {
            let test_bed = test_bed()
                .iterate(10)
                .command_mode_sel_pb_man()
                .and_run()
                .memorize_outflow_valve_open_amount()
                .then()
                .command_aircraft_climb(Length::new::<foot>(7000.), Length::new::<foot>(14000.))
                .iterate(10);

            assert!(
                (test_bed.outflow_valve_open_amount()
                    - test_bed.initial_outflow_valve_open_amount())
                .abs()
                    < Ratio::new::<percent>(1.)
            );
        }

        #[test]
        fn outflow_valve_responds_to_man_inputs_when_in_man_mode() {
            let test_bed = test_bed_in_cruise()
                .command_mode_sel_pb_man()
                .and_run()
                .memorize_outflow_valve_open_amount()
                .command_man_vs_switch_position(0)
                .iterate(10);

            assert!(
                test_bed.outflow_valve_open_amount() > test_bed.initial_outflow_valve_open_amount()
            );
        }

        #[test]
        fn outflow_valve_position_affects_cabin_vs_when_in_man_mode() {
            let test_bed = test_bed()
                .with()
                .ambient_pressure_of(Pressure::new::<hectopascal>(600.))
                .iterate(10)
                .command_mode_sel_pb_man()
                .and_run()
                .memorize_vertical_speed()
                .then()
                .command_man_vs_switch_position(0)
                .iterate(10);

            assert!(test_bed.cabin_vs() > test_bed.initial_cabin_vs());
        }

        #[test]
        fn pressure_builds_up_when_ofv_closed_and_packs_on() {
            let test_bed = test_bed()
                .iterate(10)
                .memorize_cabin_pressure()
                .command_mode_sel_pb_man()
                .command_man_vs_switch_position(2)
                .iterate(100)
                .command_packs_on_off(true)
                .iterate(10);

            assert!(test_bed.cabin_pressure() > test_bed.initial_pressure());
        }

        #[test]
        fn pressure_decreases_when_ofv_closed_and_packs_off() {
            let test_bed = test_bed()
                .with()
                .ambient_pressure_of(InternationalStandardAtmosphere::pressure_at_altitude(
                    Length::new::<foot>(20000.),
                ))
                .iterate(40)
                .then()
                .command_ditching_pb_on()
                .command_packs_on_off(false)
                .iterate(50)
                .memorize_cabin_pressure()
                .iterate(50);

            assert!(test_bed.cabin_pressure() < test_bed.initial_pressure());
        }

        #[test]
        fn pressure_is_constant_when_ofv_closed_and_packs_off_with_no_delta_p() {
            let test_bed = test_bed()
                .with()
                .iterate(40)
                .ambient_pressure_of(test_bed().cabin_pressure())
                .command_ditching_pb_on()
                .command_packs_on_off(false)
                .iterate(40)
                .memorize_cabin_pressure()
                .iterate(100);

            assert!(
                (test_bed.cabin_pressure() - test_bed.initial_pressure())
                    < Pressure::new::<psi>(0.1)
            );
        }

        #[test]
        fn pressure_never_goes_below_ambient_when_ofv_opens() {
            let test_bed = test_bed()
                .with()
                .vertical_speed_of(Velocity::new::<foot_per_minute>(1000.))
                .command_aircraft_climb(Length::new::<foot>(0.), Length::new::<foot>(20000.))
                .then()
                .vertical_speed_of(Velocity::default())
                .iterate(10)
                .command_mode_sel_pb_man()
                .command_packs_on_off(false)
                .and_run()
                .command_man_vs_switch_position(0)
                .iterate(500);

            assert!(
                (test_bed.cabin_pressure() - Pressure::new::<hectopascal>(465.63)).abs()
                    < Pressure::new::<hectopascal>(10.)
            );
        }

        #[test]
        fn safety_valve_stays_closed_when_delta_p_is_below_positive_limit() {
            let test_bed = test_bed()
                .ambient_pressure_of(
                    InternationalStandardAtmosphere::pressure_at_altitude(Length::default())
                        - Pressure::new::<psi>(8.6),
                )
                .and_run();

            assert_eq!(test_bed.safety_valve_open_amount(), Ratio::default());
        }

        #[test]
        fn safety_valve_stays_closed_when_delta_p_is_above_negative_limit() {
            let test_bed = test_bed()
                .ambient_pressure_of(
                    InternationalStandardAtmosphere::pressure_at_altitude(Length::default())
                        + Pressure::new::<psi>(0.70),
                )
                .and_run();

            assert_eq!(test_bed.safety_valve_open_amount(), Ratio::default());
        }

        #[test]
        fn safety_valve_opens_when_delta_p_above_8_85_psi() {
            let test_bed = test_bed()
                .command_mode_sel_pb_man()
                .and_run()
                .command_man_vs_switch_position(2)
                .command_packs_on_off(false)
                .iterate(100)
                .ambient_pressure_of(
                    InternationalStandardAtmosphere::pressure_at_altitude(Length::default())
                        - Pressure::new::<psi>(10.),
                )
                .iterate(2);

            assert!(test_bed.safety_valve_open_amount() > Ratio::default());
        }

        #[test]
        fn safety_valve_opens_when_delta_p_below_minus_0_73_psi() {
            let test_bed = test_bed()
                .command_mode_sel_pb_man()
                .and_run()
                .command_man_vs_switch_position(2)
                .command_packs_on_off(false)
                .iterate(100)
                .ambient_pressure_of(
                    InternationalStandardAtmosphere::pressure_at_altitude(Length::default())
                        + Pressure::new::<psi>(2.),
                )
                .iterate(2);

            assert!(test_bed.safety_valve_open_amount() > Ratio::default());
        }

        #[test]
        fn safety_valve_closes_when_condition_is_not_met() {
            let mut test_bed = test_bed()
                .command_mode_sel_pb_man()
                .and_run()
                .command_man_vs_switch_position(2)
                .command_packs_on_off(false)
                .iterate(100)
                .ambient_pressure_of(
                    InternationalStandardAtmosphere::pressure_at_altitude(Length::default())
                        + Pressure::new::<psi>(2.),
                )
                .iterate(2);

            assert!(test_bed.safety_valve_open_amount() > Ratio::default());

            test_bed = test_bed
                .ambient_pressure_of(InternationalStandardAtmosphere::pressure_at_altitude(
                    Length::default(),
                ))
                .iterate(20);

            assert_eq!(test_bed.safety_valve_open_amount(), Ratio::default());
        }

        #[test]
        fn opening_doors_affects_cabin_pressure() {
            let test_bed = test_bed_in_cruise()
                .command_aircraft_climb(Length::new::<foot>(0.), Length::new::<foot>(10000.))
                .and()
                .iterate(50)
                .memorize_cabin_pressure()
                .command_open_door()
                .iterate(100);

            assert!(test_bed.cabin_pressure() < test_bed.initial_pressure());
            assert_about_eq!(
                test_bed.cabin_pressure().get::<psi>(),
                InternationalStandardAtmosphere::pressure_at_altitude(Length::new::<foot>(10000.))
                    .get::<psi>(),
                1.
            );
        }

        #[test]
        fn opening_doors_affects_cabin_temperature() {
            let mut test_bed = test_bed()
                .on_ground()
                .with()
                .command_packs_on_off(false)
                .ambient_temperature_of(ThermodynamicTemperature::new::<degree_celsius>(24.))
                .iterate(10)
                .then()
                .ambient_temperature_of(ThermodynamicTemperature::new::<degree_celsius>(0.))
                .command_open_door()
                // The larger cabin cools more slowly than the A320 test volume.
                .iterate(2400);

            assert_about_eq!(
                test_bed.cabin_temperature().get::<degree_celsius>(),
                test_bed.ambient_temperature().get::<degree_celsius>(),
                1.
            );
        }

        #[test]
        fn when_on_ground_pressure_diff_is_less_than_excessive() {
            let test_bed = test_bed()
                .on_ground()
                .command_packs_on_off(true)
                .iterate(100);

            assert!(
                test_bed.cabin_delta_p()
                    < Pressure::new::<psi>(
                        A320PressurizationConstants::EXCESSIVE_RESIDUAL_PRESSURE_WARNING
                    )
            );
        }

        #[test]
        fn outflow_valve_does_not_move_when_failure_active() {
            let mut test_bed = test_bed().iterate(10);

            test_bed.fail(FailureType::OutflowValveFault);

            test_bed = test_bed
                .memorize_outflow_valve_open_amount()
                .then()
                .command_aircraft_climb(Length::new::<foot>(7000.), Length::new::<foot>(14000.))
                .iterate(10);

            assert!(
                (test_bed.outflow_valve_open_amount()
                    - test_bed.initial_outflow_valve_open_amount())
                .abs()
                    < Ratio::new::<percent>(1.)
            );
        }

        #[test]
        fn safety_valve_opens_when_failure_active() {
            let mut test_bed = test_bed().iterate(10);

            assert_eq!(test_bed.safety_valve_open_amount(), Ratio::default());

            test_bed.fail(FailureType::SafetyValveFault);

            test_bed = test_bed.iterate(10);

            assert!(test_bed.safety_valve_open_amount() > Ratio::default());
        }

        #[test]
        fn cabin_decompresses_when_failure() {
            let mut test_bed = test_bed_in_cruise().iterate(10);

            assert!(test_bed.cabin_vs().abs() < Velocity::new::<foot_per_minute>(10.));

            test_bed.fail(FailureType::RapidDecompression);

            test_bed = test_bed.iterate(10);

            assert!(test_bed.cabin_vs().abs() > Velocity::new::<foot_per_minute>(100.));
        }

        mod cabin_pressure_controller_tests {
            use super::*;

            #[test]
            fn altitude_calculation_uses_local_altimeter() {
                let mut test_bed = test_bed()
                    .on_ground()
                    .run_and()
                    .command_packs_on_off(false)
                    .ambient_pressure_of(Pressure::new::<hectopascal>(1020.))
                    .iterate(100);

                assert!(
                    (test_bed.cabin_altitude() - Length::default()).abs()
                        > Length::new::<foot>(20.)
                );

                test_bed = test_bed
                    .command_altimeter_setting(Pressure::new::<hectopascal>(1020.))
                    .iterate(100);
                assert!(
                    (test_bed.cabin_altitude() - Length::default()).abs()
                        < Length::new::<foot>(20.)
                );
            }

            #[test]
            fn altitude_calculation_uses_standard_if_no_altimeter_data() {
                let mut test_bed = test_bed()
                    .on_ground()
                    .run_and()
                    .command_packs_on_off(false)
                    .ambient_pressure_of(Pressure::new::<hectopascal>(1020.))
                    .iterate(100);

                let initial_altitude = test_bed.cabin_altitude();

                assert!(
                    (test_bed.cabin_altitude() - Length::default()).abs()
                        > Length::new::<foot>(20.)
                );

                test_bed = test_bed
                    .command_altimeter_setting(Pressure::new::<hectopascal>(1020.))
                    .command_altimeter_setting_fault(true)
                    .iterate(100);
                assert!(
                    (test_bed.cabin_altitude() - Length::default()).abs()
                        > Length::new::<foot>(20.)
                );
                assert_about_eq!(
                    test_bed.cabin_altitude().get::<foot>(),
                    initial_altitude.get::<foot>(),
                    20.
                );
            }

            #[test]
            fn altitude_calculation_uses_standard_if_man_mode_is_on() {
                let mut test_bed = test_bed()
                    .on_ground()
                    .run_and()
                    .command_packs_on_off(false)
                    .ambient_pressure_of(Pressure::new::<hectopascal>(1020.))
                    .iterate(100);

                let initial_altitude = test_bed.cabin_altitude();

                assert!(
                    (test_bed.cabin_altitude() - Length::default()).abs()
                        > Length::new::<foot>(20.)
                );

                test_bed = test_bed
                    .command_altimeter_setting(Pressure::new::<hectopascal>(1020.))
                    .command_mode_sel_pb_man()
                    .iterate(100);
                assert!(
                    (test_bed.cabin_altitude() - Length::default()).abs()
                        > Length::new::<foot>(20.)
                );
                assert_about_eq!(
                    test_bed.cabin_altitude().get::<foot>(),
                    initial_altitude.get::<foot>(),
                    20.
                );
            }

            #[test]
            fn altitude_calculation_uses_local_altimeter_when_not_at_sea_level() {
                let mut test_bed = test_bed()
                    .on_ground()
                    .run_and()
                    .command_packs_on_off(false)
                    .ambient_pressure_of(
                        InternationalStandardAtmosphere::pressure_at_altitude(Length::new::<foot>(
                            10000.,
                        )) + Pressure::new::<hectopascal>(6.8),
                    ) // To simulate 1023 hpa in the altimeter
                    .iterate(100);

                assert!(
                    (test_bed.cabin_altitude() - Length::new::<foot>(10000.)).abs()
                        > Length::new::<foot>(20.)
                );
                assert_about_eq!(
                    test_bed.reference_pressure().get::<hectopascal>(),
                    1013.,
                    1.,
                );

                test_bed = test_bed
                    .command_altimeter_setting(Pressure::new::<hectopascal>(1023.))
                    .iterate(100);

                assert_about_eq!(test_bed.cabin_altitude().get::<foot>(), 10000., 20.,);
                assert_about_eq!(
                    test_bed.reference_pressure().get::<hectopascal>(),
                    1023.,
                    1.,
                );
            }

            #[test]
            fn altitude_calculation_uses_local_altimeter_during_climb() {
                let mut test_bed = test_bed()
                    .on_ground()
                    .run_and()
                    .command_packs_on_off(false)
                    .ambient_pressure_of(
                        InternationalStandardAtmosphere::pressure_at_altitude(Length::new::<foot>(
                            10000.,
                        )) + Pressure::new::<hectopascal>(6.8),
                    ) // To simulate 1023 hpa in the altimeter
                    .command_altimeter_setting(Pressure::new::<hectopascal>(1023.))
                    .iterate(100);

                assert_about_eq!(test_bed.cabin_altitude().get::<foot>(), 10000., 20.,);
                assert_about_eq!(
                    test_bed.reference_pressure().get::<hectopascal>(),
                    1023.,
                    1.,
                );

                test_bed = test_bed
                    .command_aircraft_climb(
                        Length::new::<foot>(10000.),
                        Length::new::<foot>(14000.),
                    )
                    .ambient_pressure_of(
                        InternationalStandardAtmosphere::pressure_at_altitude(Length::new::<foot>(
                            14000.,
                        )) + Pressure::new::<hectopascal>(5.8),
                    ) // To simulate 1023 hpa in the altimeter
                    .iterate(100);

                assert_about_eq!(
                    test_bed.reference_pressure().get::<hectopascal>(),
                    1023.,
                    1.,
                );
            }

            #[test]
            fn altitude_calculation_uses_isa_altimeter_when_over_5000_ft_from_airport() {
                let mut test_bed = test_bed()
                    .on_ground()
                    .run_and()
                    .command_packs_on_off(false)
                    .ambient_pressure_of(
                        InternationalStandardAtmosphere::pressure_at_altitude(Length::new::<foot>(
                            10000.,
                        )) + Pressure::new::<hectopascal>(6.8),
                    ) // To simulate 1023 hpa in the altimeter
                    .command_altimeter_setting(Pressure::new::<hectopascal>(1023.))
                    .iterate(100);

                assert_about_eq!(test_bed.cabin_altitude().get::<foot>(), 10000., 20.,);
                assert_about_eq!(
                    test_bed.reference_pressure().get::<hectopascal>(),
                    1023.,
                    1.,
                );

                test_bed = test_bed
                    .command_aircraft_climb(
                        Length::new::<foot>(10000.),
                        Length::new::<foot>(16000.),
                    )
                    .ambient_pressure_of(
                        InternationalStandardAtmosphere::pressure_at_altitude(Length::new::<foot>(
                            16000.,
                        )) + Pressure::new::<hectopascal>(5.4),
                    ) // To simulate 1023 hpa in the altimeter
                    .iterate(100);

                assert_about_eq!(
                    test_bed.reference_pressure().get::<hectopascal>(),
                    1013.,
                    1.,
                );
            }
        }
    }

    #[test]
    fn packs_off_and_cab_fans_off_results_in_no_air_in() {
        let test_bed = test_bed()
            .set_on_ground()
            .command_packs_on_off(false)
            .cab_fans_pb_on(false)
            .iterate(40)
            .set_takeoff_power()
            .iterate_with_delta(200, Duration::from_millis(100));

        assert!(test_bed.cabin_air_in().abs() < MassRate::new::<kilogram_per_second>(0.1));
    }

    #[test]
    fn vertical_speed_output_doesnt_go_above_limits() {
        let test_bed = test_bed_in_cruise()
            .iterate_with_delta(200, Duration::from_millis(100))
            .command_mode_sel_pb_man()
            .command_man_vs_switch_position(0)
            .iterate(20);

        assert_eq!(test_bed.cabin_vs(), Velocity::new::<foot_per_minute>(6400.));
    }
}
