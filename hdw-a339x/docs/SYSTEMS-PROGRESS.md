# A339X systems overhaul

**Work in progress · 26 December 2026** · [Latest documented aircraft revision](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/22403ca0046686dd244be7b3055ba546082a7d0d)

The goal is to replace inherited A320 behaviour with A330-941 systems, panel by panel. Each change should connect the cockpit control to the simulated system and show the result on ECAM. This branch brings the changes together for feedback and testing. Individual changes will be proposed separately.

[Overhead panel register](#overhead-panel-register) · [Simulator evidence](#simulator-evidence)

## Progress

| Area | Implemented on this branch | Verification still needed |
| --- | --- | --- |
| Forward overhead and electrical | Rescaled panels, 235VU controls, electrical circuits and ECAM pages. [Draft #164](https://github.com/headwindsim/aircraft/pull/164) covers the first step. | Check remaining power transitions and ground service loads. |
| APU and overhead controls | Separate APU controller and inlet actuator supplies, transfer and cooldown timing, wipers, rain repellent, lighting and probe/window heat logic. | Exercise abnormal power states and cockpit interactions in flight. |
| C08 fuel | Six tanks including trim, automatic and manual transfers, standby feed and ECAM indications. | Reconcile fuel mass, balance and indications through a full flight. |
| C09 hydraulics | Four engine-driven pumps, three electric pumps, green RAT supply and ECAM HYD indications. | Check guards and direct mouse operation, then test failures and recovery. |
| Ground refuelling | Integrated the GSX work from [#162](https://github.com/headwindsim/aircraft/pull/162) with six-tank pressure refuelling, selectable flow and a volume-scaled flyPad diagram with a single tail trim tank. | Cross-check ECAM throughout a full cycle and validate the intermediate trim targets against aircraft data. |

## Simulator evidence

### C08 ground refuelling

At [df4b9c71](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/df4b9c713040aa73dfddbe9215cf331570085314) in MSFS 2024 at Frankfurt D1, flyPad Fast with two hoses took 245.85 seconds of active transfer from 9,999 to 79,282 kg. Stopping held 14,225 kg for 15 seconds. After restart all six quantities settled within 0.001 US gal of their targets.

At [8fc81916](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/8fc81916d6c76686d8c2e4a2c3ed61e9a22a4ae1), GSX started the transfer 0.59 seconds after hose connection. GSX subsequently reported no fuel change and disconnected at 44,265 kg. The aircraft continued to 79,282 kg. That run failed the disconnect check.

[22403ca0](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/22403ca0046686dd244be7b3055ba546082a7d0d) closes the fill valves on timed GSX hose loss and keeps all six targets for reconnection. The flyPad shows trim content and capacity at the tail. It derives the selected mass from target gallons and current units. The centre tank is narrower and longer, with a matching volume scale across the wings and tail. The compiled diagram passed 404 polygon area checks.

On a fresh MSFS 2024 load at Frankfurt D1, GSX connected and started the same two-hose Fast transfer automatically. All six valves opened. Trim closed first, then the outers, centre and finally both inners. The aircraft reached 79,282 kg in 246.01 seconds with a maximum individual tank error of 0.000395 US gal. The hose disconnected 6.68 seconds after flow stopped. GSX issued the service invoice, reported completion and returned to idle. The earlier abort did not recur. Forced disconnect and restart were tested offline in Real and Fast.

With GSX sync off, a one-hose flyPad top-up at Real took 118.97 seconds from 79,282 to 82,632 kg. Only centre and trim opened. Both wings held steady.

![C08 flyPad fuel diagram at 79,282 kg](C08-Fuel.svg)

*Diagram generated from the flyPad drawing and calculated targets. The cockpit layout surrounds this graphic with live readouts.*

The model uses a selected load above 23,900 kg for trim filling, following the [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-28-10-110. Intermediate trim interpolation, the initial 3,000 kg per inner tank and the one-hose flow estimate still need confirmation. GSX supplies connection state. Hose count is selected on the flyPad. The schematic uses a constant area per US gallon for both capacity and fuel on board. At the test density, each inner holds 33,719 kg, the centre 33,366 kg, each outer 2,930 kg and trim 5,002 kg.

### Hydraulic checks

At [249c70a7](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/249c70a7), three MSFS 2024 ground captures at Frankfurt covered engine operation, cargo hydraulics and overhead indications. The controls were driven through SimConnect. The final cockpit check showed all seven OFF legends together. Those results precede the latest refuelling integration.

### First electrical milestone

These offline renders show the initial overhead change from [#164](https://github.com/headwindsim/aircraft/pull/164). See the [register](#overhead-panel-register) for later changes.

| Original | Rescaled overhead |
| --- | --- |
| ![Original overhead](https://raw.githubusercontent.com/sodgaard/HW-A330-941-Aircraft/6a8bd844638770b35f8db731d35bb27284acb44e/Main-Cockpit.png) | ![Rescaled overhead](https://raw.githubusercontent.com/sodgaard/HW-A330-941-Aircraft/6a8bd844638770b35f8db731d35bb27284acb44e/Active235VU-Cockpit.png) |

## Overhead panel register

Updated with each Systems milestone. These 52 IDs follow the project survey from the windshield towards the rear. They include blanking plates and fittings. Airbus VU numbers are shown where identified. The ID stays with the surveyed position as its equipment changes.

**A339** means the face has been adapted for the A330-941. **Mixed** means the controls have been revised on an inherited plate. **A32X** means the inherited layout remains, including where systems work has started. **Structure** covers fittings and blanking under review. The common rescale and lettering work apply across the overhead. Test results are limited to the cases listed.

| Column | Positions | A339 | Mixed | A32X | Structure |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Left · L01–L20](#left-column) | 20 | 1 | 1 | 11 | 7 |
| [Centre · C01–C13](#centre-column) | 13 | 7 | 0 | 4 | 2 |
| [Right · R01–R19](#right-column) | 19 | 1 | 1 | 11 | 6 |
| **All positions** | 52 | 9 | 2 | 26 | 15 |

### Left column

| ID | Section | Layout | Systems | MSFS evidence and next check |
| --- | --- | --- | --- | --- |
| L01 | Captain wiper · 211VU | A339 | Metered rain and independent wiper | Both sides tested with engine inhibition. Verify DC isolation and visible effects. |
| L02 | Calls | Mixed | Cabin destinations, MECH, ALL and EMER | Routing exercised. Cabin response, sound and mouse actions remain open. |
| L03 | Oxygen | A32X | Inherited | Check passenger mask deployment, crew supply and shared recorder plate. |
| L04 | Recorder | A32X | A339 recorder logic | Five-minute window and GND CTL tested. Check engine, flight and bus transitions. |
| L05 | GPWS | A32X | Inherited | Reconcile GPWS control count and TERR function. |
| L06 | Emergency electrical | A32X | Inherited | Check LAND RECOVERY and emergency generation independently of C07. |
| L07 | Evacuation | A32X | Inputs traced | Check cabin authority, timing and horn cancellation. |
| L08 | Flight controls left | A32X | Inherited | Map TURB DAMP, PRIM 1 and SEC 1. |
| L09 | Forward spare left | Structure | — | Check space for inner tank split and ADIRS. |
| L10 | ADIRS | A32X | Inherited | Check all IR selectors and ADR and IR pushbuttons. |
| L11 | PA and door video | A32X | Inherited | Locate PA, door backup and video controls. |
| L12 | Upper filler left | Structure | — | Check the door backup boundary. |
| L13 | Aft spare left | Structure | — | Check ELT and reset bank locations. |
| L14 | Left twin fittings | Structure | — | Identify both fittings. |
| L15 | Captain reading light | A32X | Inherited | Check lamp aim, location and dimming. |
| L16 | Aft spare above reading light | Structure | — | Confirm aft blanking. |
| L17 | Cockpit door communications | A32X | Inherited | Check door communications against backup and video controls. |
| L18 | Emergency locator | A32X | Inherited | Verify ELT guard, ON and TEST. |
| L19 | Rear spare left | Structure | — | Check reset bank coverage. |
| L20 | Rear closure left | Structure | — | Confirm rear seam and perimeter. |

### Centre column

| ID | Section | Layout | Systems | MSFS evidence and next check |
| --- | --- | --- | --- | --- |
| C01 | Exterior lights | A339 | Single LAND and separate RWY TURN OFF | Independent switching tested. Check alternate NAV lamp feeds and exterior effects. |
| C02 | APU | A339 | Dedicated battery, control and flap feeds | Start thresholds, run-on and bleed cooldown exercised. Verify exact wiring. |
| C03 | Interior lights and signs | A339 | Dome, integral lighting and signs | Dimming and emergency outputs checked. Verify FO control, mouse operation and cabin lamps. |
| C04 | Ice protection and probe heat | A339 | Ice protection and probe/window heat | Ground tests covered wing, ENG 2 and heat. Check ENG 1, airborne mode and feeds. |
| C05 | Cabin pressure | A32X | Inherited | Review outflow selector, manual rate, mode, elevation and ditching. |
| C06 | Air conditioning | A32X | APU bleed exercised | Review zones, foot heaters, both hot-air paths and crossbleed. |
| C07 | Electrical · 235VU | A339 | 235VU, three batteries, EXT A/B, three ties and ELEC AC/DC | Ground transitions tested. Check emergency states and service loads. |
| C08 | Fuel | A339 | Six tanks, CG transfers, standby feed, ECAM FUEL and ground refuelling | Ground and held-flight checks. See [refuelling evidence](#c08-ground-refuelling). Validate CG schedule and emergency supply. |
| C09 | Hydraulics | A339 | Four engine pumps, three electric pumps, green RAT and ECAM HYD | Ground engine and pump loss checks. Verify guards, airborne logic and calibration. |
| C10 | Fire protection | A32X | Inherited | Check engine and APU guards, test buttons and agent discharge. |
| C11 | Forward spare centre | Structure | — | Check the centre light and indicator boundary. |
| C12 | Pedestal light and indications | A32X | Inherited | Identify lamp and cabin equipment indications. |
| C13 | Aft centre cover | Structure | — | Verify maintenance plate boundaries. |

### Right column

| ID | Section | Layout | Systems | MSFS evidence and next check |
| --- | --- | --- | --- | --- |
| R01 | FO wiper · 212VU | A339 | Metered rain and independent wiper | Both sides tested with engine inhibition. Verify DC isolation and visible effects. |
| R02 | Manual engine start | Mixed | Guarded starter requests and cutoff | ENG 2 motoring and cutoff checked. Verify ENG 1, wet cranking, ignition and feeds. |
| R03 | Ventilation | A32X | Inputs traced | Check both cabin fans, power, extraction and failure feedback. |
| R04 | Cargo smoke | A32X | Inherited | Verify forward and aft agent controls and indications. |
| R05 | Cargo ventilation | A32X | Inherited | Check cooling, bulk heat, isolation valves and hot air. |
| R06 | Flight controls right | A32X | Inherited | Map PRIM 2, SEC 2 and PRIM 3. |
| R07 | Forward spare right | Structure | — | Check overhead radio management panel clearance. |
| R08 | Spare below audio | Structure | — | Check boundary with the audio panel. |
| R09 | Audio control | A32X | Inherited | Verify third audio control panel and radio integration. |
| R10 | Aft spare right | Structure | — | Confirm passenger systems and SATCOM equipment fit. |
| R11 | Data loading | A32X | Inherited | Identify installed data loading equipment and inactive functions. |
| R12 | FO reading light | A32X | Inherited | Check lamp aim, location and dimming. |
| R13 | Spare above reading light | Structure | — | Check right reset bank clearance. |
| R14 | Aft right cover | Structure | — | Confirm aft layout and fasteners. |
| R15 | Aft right filler | Structure | — | Confirm filler depth. |
| R16 | APU and FADEC maintenance | A32X | Inherited | Check extinguishing test and reset separately from C02. |
| R17 | Hydraulic maintenance | A32X | Inherited | Review maintenance controls independently of C09. |
| R18 | Oxygen and services | A32X | Inherited | Verify service interphone and oxygen servicing. |
| R19 | Headset | A32X | Inherited | Check headset jacks and CVR controls. |

## How to help

If you are working on an overlapping panel or system, please share the scope so we can coordinate. For test reports, include the commit, simulator version, starting state, steps, expected behaviour and observed result.
