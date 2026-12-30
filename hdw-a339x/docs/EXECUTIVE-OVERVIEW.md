# Headwind A330-941 systems overhaul

**Executive overview · 30 December 2026** · [Issue #165](https://github.com/headwindsim/aircraft/issues/165) · [Control review](OVERHEAD-CONTROLS.md) · [Systems register and MSFS evidence](SYSTEMS-PROGRESS.md)

**[Systems 127 ground checks](SYSTEMS-PROGRESS.md#systems-127-ground-regression)** — The flyPad woke from cold and the main displays worked at EDDF D1. Both engines started and took over the AC buses without a recorded interruption. On the return to Ready for Pushback without ground power, both AC buses went offline for 63.4 s. Cold and Dark then left BAT 1 in AUTO. Both preset issues need correction and a repeat test. The continuous taxi and flight check remains open.

**Current test baseline** — [Systems 126P](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/10a7187a1bf32613bb629ec90641ac1c30fcbf1a) uses [FS2024 main 00c4cfc6](https://github.com/headwindsim/aircraft/commit/00c4cfc603a43faeab21e17d770320600075f19a) from the afternoon of 29 December and FlyByWire 161f0823. It retains the Systems 123 ECAM controls and 123B–126 changes to brakes, electrical loads, communications and bleed regulation. It uses the afternoon NAV & LOGO implementation. The evening 08ace12f merge is retained in history for comparison. Its startup result applies only to that version.

**Decision requested** — I would welcome guidance from Alex, revyen and the other maintainers on the timing and structure of an intermediate PR. The work is ready for a scope review. The [dark cockpit on the evening build](SYSTEMS-PROGRESS.md#systems-123-ecam-page-control) needs separate investigation. I recommend a gate-to-gate regression and a review of changes affecting aircraft handling before submission. The maintainers can then decide whether to take the work together or by system.

I am adapting the inherited FlyByWire A320neo overhead, system logic and crew indications to the Headwind A330-941. The principal reference is the [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), supplemented by A330neo cockpit photographs and video. Equipment fit and calibration vary by aircraft.

## Overhead

<p align="center"><a href="Overhead.jpg?v=dd871131"><img src="Overhead.jpg?v=dd871131" width="370" alt="A330-941 overhead with WIP labels above TURB DAMP on the left and PRIM 3 on the right"></a></p>

| Original survey | A339 layout | Incorporated into adjacent assemblies | Intentional blanks | Total |
| --- | ---: | ---: | ---: | ---: |
| Left | 15 | 4 | 1 | 20 |
| Centre | 12 | 1 | 0 | 13 |
| Right | 13 | 5 | 1 | 19 |
| **Total** | **40** | **10** | **2** | **52** |

All original positions are accounted for. The ten incorporated positions belong to five larger assemblies covering the two reset banks, cockpit door controller, pedestal lamp and aft fittings. L13 and R15 are blank. The model includes revised panel proportions, square Korry faces, shaft openings, controls, markings and dimmable lighting.

**WIP** identifies two partial controls. **INOP** identifies 36 unconnected reset switches and one passive plate. Eleven reset switches have simulated effects. An unmarked control may still need testing. The [52-position review](OVERHEAD-CONTROLS.md) identifies further candidates for investigation.

| Controls under review | Current limitation |
| --- | --- |
| R07 HF 1, HF 2, AM and LOAD | These four keys have no action in the current RMP 3. Confirm aircraft fit before marking them. |
| L05 terrain, L11 video, R08 audio and R11 data loading | Selected controls work, with limits on terrain prediction, camera views, voice channels and data transfer. |

These findings are documented separately from the two new stickers.

## What works in MSFS

| Area | Selected functions demonstrated across development builds |
| --- | --- |
| Electrical, APU and engines | Three batteries, two external sources, bus ties, AC/DC indications, starting and shutdown |
| Fuel and loading | Six tanks, refuelling, crossfeed, automatic transfers, trim cycle, flyPad and ECAM quantities |
| Air and pressurisation | Bleed supply, passenger entry on INIT A, pack demand and cabin pressure through landing, plus optional [CAPT and F/O heaters](SYSTEMS-PROGRESS.md#systems-118-crew-heaters) |
| Hydraulics and landing gear | Three electric pumps, accumulator charging, brake indications and gear timing |
| Flight controls and indications | F/CTL feedback, flap/slat sequence, load relief, slat locking and overspeed warnings |
| Other crew controls | Selected ADIRS, radio, door, call, recorder, oxygen, lighting and wiper functions |

The [19-group ATA register](SYSTEMS-PROGRESS.md#ata-systems-register) distinguishes flight evidence, ground tests and implementation gaps. Systems 116 was flown on the merged FS2024 main baseline [a6b0f87d](https://github.com/headwindsim/aircraft/commit/a6b0f87de3fd2835a021d8ba927458eb960c2736). [Systems 117](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/dd871131be4e2ed908afe5d58febe5dfe8fa0fd8) adds the two labels. In daylight at EDDF D1, the WIP labels above TURB DAMP and PRIM 3 were readable and left both controls clear. [Systems 118](SYSTEMS-PROGRESS.md#systems-118-crew-heaters) adds electrically supplied side-window air heaters. Cebu Pacific lists these as absent. Headwind models the optional fit. The bus assignments remain provisional. All nine selector combinations and the pack interlock passed in MSFS via SimConnect.

[Systems 120](SYSTEMS-PROGRESS.md#systems-120-cockpit-inputs) uses FS2024 [main 00c4cfc6](https://github.com/headwindsim/aircraft/commit/00c4cfc603a43faeab21e17d770320600075f19a). Both C06 heaters have independent cockpit inputs. At Frankfurt, the nine heater combinations, NAV & LOGO circuits and standby pumps passed. I corrected the reversed lever animations and checked their travel in MSFS. Physical mouse operation remains open.

## ATA 27 boundary

Systems covers cockpit inputs, indications, warnings and verification. **PRIM 3** currently uses SEC 3. **TURB DAMP** generates an enable signal and a memo without applying aerodynamic damping. F/CTL reads six spoiler states per wing. The external model moves spoiler 1 separately and groups 2–6 together.

Before submission I will isolate existing changes that influence surface commands, roll, lift or drag. Flight laws, physical actuator allocation, aerodynamic tuning and independent exterior spoiler geometry require separate coordination. AP+AT finetuning owns guidance and thrust tuning.

## Remaining normal operations work

[Systems 123B–126](SYSTEMS-PROGRESS.md#systems-123b-through-126-normal-operations) cover WHEEL, electrical loads, cabin calls, ACP3 and bleed temperature regulation. The previous Systems 126 comparison passed the build, 14 Rust checks, 64 Vitest cases and offline package checks on 08ace12f. The 124 and 125 changes are included. See the [ground results](SYSTEMS-PROGRESS.md#systems-127-ground-regression).

[Systems 123](SYSTEMS-PROGRESS.md#systems-123-ecam-page-control) introduced normal ECAM page control. I first tested it on 08ace12f. The cockpit displays stayed dark with FWC phase 0, blocking ECAM verification. The NAV & LOGO event passed both ground cycles.

[Systems 122](SYSTEMS-PROGRESS.md#systems-122-ice-protection-and-cabin-signs) adds four wing valves, two engine anti-ice circuits, heater loads and ECAM feedback. MSFS confirmed four wing valves, both inlets and automatic heating at liftoff. C03 AUTO followed gear and high-lift feedback in flight. Both belt transitions chimed on the ground. Check actual icing, cold water lines and direct WING operation. Check direct selector operation and cabin lamps.

Before a Systems PR, I also need to reconcile the editable V1 Blender source with the revised overhead and verify a fresh export against the controls, backlighting and Korry lights.

1. Verify direct cockpit inputs and guards, resolve confirmed control gaps and repeat power transfers, starts and shutdown.
2. Check taxi steering, braking, hydraulic demand, gear and ground spoiler indications during rollout.
3. Reconcile GSX and flyPad turnaround quantities, passenger count, weight and CG. Check radio audio, signs, ice protection and routine tests.
4. Fly one candidate revision from cold and dark to shutdown, including sustained cruise and a second departure setup. Check ECAM messages, fuel, pressure and temperature at each transition.

Failures, recovery, emergency combinations and remaining INOP resets follow separately. The [detailed plan](SYSTEMS-PROGRESS.md#normal-operations-plan) lists acceptance checks and outstanding calibration data.
