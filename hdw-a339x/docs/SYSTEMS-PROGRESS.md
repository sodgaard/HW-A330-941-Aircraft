# A339X systems overhaul

**Work in progress · 26 December 2026** · [Latest documented aircraft revision](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/df4b9c713040aa73dfddbe9215cf331570085314)

The goal is to replace inherited A320 behaviour with A330-941 systems, panel by panel. Each change should connect the cockpit control to the simulated system and show the result on ECAM. This branch brings the changes together for feedback and testing. Individual changes will be proposed separately.

## Progress

| Area | Implemented on this branch | Verification still needed |
| --- | --- | --- |
| Forward overhead and electrical | Rescaled panels, 235VU controls, electrical circuits and ECAM pages. [Draft #164](https://github.com/headwindsim/aircraft/pull/164) covers the first step. | Check remaining power transitions and ground service loads. |
| APU and overhead controls | Separate APU controller and inlet actuator supplies, transfer and cooldown timing, wipers, rain repellent, lighting and probe/window heat logic. | Exercise abnormal power states and cockpit interactions in flight. |
| C08 fuel | Six tanks including trim, automatic and manual transfers, standby feed and ECAM indications. | Reconcile fuel mass, balance and indications through a full flight. |
| C09 hydraulics | Four engine-driven pumps, three electric pumps, green RAT supply and ECAM HYD indications. | Check guards and direct mouse operation, then test failures and recovery. |
| Ground refuelling | Integrated the GSX work from [#162](https://github.com/headwindsim/aircraft/pull/162) with six-tank pressure refuelling and flyPad flow selection. | Verify end-to-end refuelling, interruption and final quantities across GSX, flyPad and ECAM. |

## Simulator evidence

At [249c70a7](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/249c70a7), three MSFS 2024 ground captures at Frankfurt covered engine operation, cargo hydraulics and overhead indications. The controls were driven through SimConnect. The final cockpit check showed all seven OFF legends together. Those results precede the latest refuelling integration.

### First electrical milestone

These offline renders show the initial overhead change from [#164](https://github.com/headwindsim/aircraft/pull/164). Later panel work is listed above.

| Original | Rescaled overhead |
| --- | --- |
| ![Original overhead](https://raw.githubusercontent.com/sodgaard/HW-A330-941-Aircraft/6a8bd844638770b35f8db731d35bb27284acb44e/Main-Cockpit.png) | ![Rescaled overhead](https://raw.githubusercontent.com/sodgaard/HW-A330-941-Aircraft/6a8bd844638770b35f8db731d35bb27284acb44e/Active235VU-Cockpit.png) |

## How to help

If you are working on an overlapping panel or system, please share the scope so we can coordinate. For test reports, include the commit, simulator version, starting state, steps, expected behaviour and observed result.

