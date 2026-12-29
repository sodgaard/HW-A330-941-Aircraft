use std::error::Error;

use msfs::sim_connect;
use msfs::{sim_connect::SimConnect, sim_connect::SIMCONNECT_OBJECT_ID_USER};

use systems_wasm::aspects::{
    EventToVariableMapping, MsfsAspectBuilder, ObjectWrite, VariablesToObject,
};
use systems_wasm::{set_data_on_sim_object, Variable};

pub(super) fn gear(builder: &mut MsfsAspectBuilder) -> Result<(), Box<dyn Error>> {
    // Read gear demand from all sim sim events and mask them
    builder.event_to_variable(
        "GEAR_SET",
        EventToVariableMapping::EventDataRaw,
        Variable::named("GEAR_LEVER_POSITION_REQUEST"),
        |options| options.mask(),
    )?;

    builder.event_to_variable(
        "GEAR_TOGGLE",
        EventToVariableMapping::CurrentValueToValue(
            |current_value| {
                if current_value > 0.5 {
                    0.
                } else {
                    1.
                }
            },
        ),
        Variable::named("GEAR_LEVER_POSITION_REQUEST"),
        |options| options.mask(),
    )?;

    builder.event_to_variable(
        "GEAR_UP",
        EventToVariableMapping::Value(0.),
        Variable::named("GEAR_LEVER_POSITION_REQUEST"),
        |options| options.mask(),
    )?;

    builder.event_to_variable(
        "GEAR_DOWN",
        EventToVariableMapping::Value(1.),
        Variable::named("GEAR_LEVER_POSITION_REQUEST"),
        |options| options.mask(),
    )?;

    // GEAR POSITION FEEDBACK TO SIM
    builder.variables_to_object(Box::new(GearPosition {
        nose_position: 1.,
        left_position: 1.,
        right_position: 1.,
        gear_handle_position: 1.,
    }));

    Ok(())
}

#[sim_connect::data_definition]
struct GearPosition {
    #[name = "GEAR CENTER POSITION"]
    #[unit = "Percent over 100"]
    nose_position: f64,

    #[name = "GEAR LEFT POSITION"]
    #[unit = "Percent over 100"]
    left_position: f64,

    #[name = "GEAR RIGHT POSITION"]
    #[unit = "Percent over 100"]
    right_position: f64,

    #[name = "GEAR HANDLE POSITION"]
    #[unit = "Percent over 100"]
    gear_handle_position: f64,
}

impl VariablesToObject for GearPosition {
    fn variables(&self) -> Vec<Variable> {
        vec![
            Variable::named("GEAR_CENTER_POSITION"),
            Variable::named("GEAR_LEFT_POSITION"),
            Variable::named("GEAR_RIGHT_POSITION"),
            Variable::named("GEAR_HANDLE_POSITION"),
        ]
    }

    fn write(&mut self, values: Vec<f64>) -> ObjectWrite {
        // Hydraulic leg positions are percentages. The lever is a ratio after
        // mechanical baulk, independent of which doors or legs are moving.
        self.nose_position = values[0] / 100.;
        self.left_position = values[1] / 100.;
        self.right_position = values[2] / 100.;
        self.gear_handle_position = if values[3] >= 0.5 { 1. } else { 0. };

        ObjectWrite::default()
    }

    set_data_on_sim_object!();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lever_indication_is_independent_of_leg_travel() {
        let mut gear = GearPosition {
            nose_position: 0.,
            left_position: 0.,
            right_position: 0.,
            gear_handle_position: 0.,
        };
        assert_eq!(gear.variables().len(), 4);
        for (lever, expected) in [(0., 0.), (0.49, 0.), (0.5, 1.), (0.95, 1.), (1., 1.)] {
            for legs in [[0., 0., 0.], [1., 5., 10.], [72., 23., 98.], [100., 100., 100.]] {
                let _ = gear.write(vec![legs[0], legs[1], legs[2], lever]);
                assert_eq!(gear.gear_handle_position, expected);
                assert_eq!(gear.nose_position, legs[0] / 100.);
                assert_eq!(gear.left_position, legs[1] / 100.);
                assert_eq!(gear.right_position, legs[2] / 100.);
            }
        }
    }
}
