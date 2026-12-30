# A330-941 overhead control review

**Systems 134 test baseline** — [Systems 134](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/8189e1f663dacbadbe56d2ecf98879d1b369a16b) uses [main 261230-1756 (b376081c)](https://github.com/headwindsim/aircraft/commit/b376081caadd747538576a6c171d4017ee03336f), which includes [#171](https://github.com/headwindsim/aircraft/pull/171), plus [#156](https://github.com/headwindsim/aircraft/pull/156) and FlyByWire 85fe7495.

**Systems 134 · 31 December 2026** · [Executive overview](EXECUTIVE-OVERVIEW.md) · [Overhead register and MSFS evidence](SYSTEMS-PROGRESS.md#overhead-panel-register) · [Full overhead](Overhead.jpg?v=dd871131)

The review covers all 52 original positions. I compared the cockpit model, XML bindings, system code and the available MSFS records. It groups controls by their effect. A single position can contain working controls, partial functions and passive fittings. I have kept these distinctions at control level.

## What the yellow labels mean

| Mark on the model | Meaning | Where it appears |
| --- | --- | --- |
| WIP | A working input or indication has a known substitute or missing system effect. | L09 TURB DAMP and R06 PRIM 3 |
| INOP | No connected system action for that control, or an explicitly passive assembly. | 36 of 47 reset switches across L14 and R13, plus the passive plate at R16 |
| No label | Check the register for the evidence. A pending test, provisional calibration, optional feature or intentional blank alone does not justify a sticker. | All other locations |

**Review only** below identifies additional candidates. The current model adds just the two flight-control labels. The next review covers the R07 radio keys. Before adding more labels, distinguish an absent function on the chosen aircraft fit from a function missing in the simulator.

## Left column

| Position | Control or equipment | Finding and disposition |
| --- | --- | --- |
| L01 | Captain wiper and rain repellent | Keep clear. Independent wipe and metered spray are modelled. A visible change in rain behaviour remains unverified. |
| L02 | Cabin stations, ALL, EMER and MECH | Keep clear. Call routing and horn/sound events exist. Check direct clicks. [Systems 127](SYSTEMS-PROGRESS.md#systems-127-ground-regression) FWD, AFT and ALL audible. Check individual speakers, direct presses and lamp placement. |
| L03 | Crew supply and passenger masks | Keep clear. Pressure, release and memo logic exist. Mask-door indication is a lamp. Check mask demand. |
| L04 | Recorder GND CTL | Keep clear. Run windows operate. TEST and ERASE are at R10. |
| L05 | GPWS TERR, SYS, G/S and FLAP MODE | Review only for TERR. Inhibition works. The predictive terrain implementation is incomplete. Check the aircraft fit and ND interface separately. |
| L06 | Emergency generator, MAN ON and LAND RECOVERY | Keep the current markings. Source logic exists. Abnormal load coverage belongs to the later emergency review. |
| L07 | EVAC command, horn and authority | Keep clear. Cockpit horn and command logic exist. Check cabin sound separately. |
| L08 | Left and right inner tank split | Keep clear. Valve travel and isolation affect feed. Check physical guards. |
| L09 | TURB DAMP, PRIM 1 and SEC 1 | **WIP on TURB DAMP.** Availability, enable logic and the memo work. No damping force is applied. PRIM 1 uses ELAC 1 and SEC 1 retains its input. Review inherited authority together with R06. |
| L10 | IR selectors, IR and ADR pushbuttons | Keep clear. Alignment and source selection work. External ground-warning presentation is incomplete. Check airborne switching. |
| L11 | Door backup, lock selector and video | Review only for video. Camera selection and ECAM priority work with simulated views. |
| L12 | ELT and test/reset | Keep clear. Local test, latch and indications work. External transmission is intentionally excluded. |
| L13 | Blanking plates | Intentional blank. |
| L14 | 261VU | Retain individual INOP markings. CPC 1, CIDS 1, AEVC, SDF 1 and PSCU 1 have effects. |
| L15 | Former captain reading light | Incorporated into L14. Reading controls are at 252VU. |
| L16 | Upper bank area | Incorporated into L14. |
| L17 | Cockpit door controller | Keep clear. Latch and pressure indications respond. These lamps require no pushbutton label. |
| L18 | 281VU door switch override | Keep clear. Guarded override logic feeds door monitoring and interlocks. |
| L19 | Rear plate | Incorporated into L17. |
| L20 | Rear perimeter | Incorporated into L17. |

## Centre column

| Position | Control or equipment | Finding and disposition |
| --- | --- | --- |
| C01 | Exterior lights | Keep clear. Single LAND and separate RWY TURN OFF retained. [Systems 120](SYSTEMS-PROGRESS.md#systems-120-cockpit-inputs). All three native selections and the indexed circuits responded. Corrected lever travel checked in MSFS. Systems 123 verified OFF and both NAV groups plus LOGO on the ground through native events. Recheck mouse direction, exterior appearance and the airborne logo interlock. [Systems 132](SYSTEMS-PROGRESS.md#systems-132-startup-and-cockpit-controls) Registered OFF/1/2 inputs and ground lamp groups passed. Mouse direction remains open. |
| C02 | APU MASTER and START | Keep clear. Battery, intake flap, fuel and start/stop sequencing are connected. [Systems 127](SYSTEMS-PROGRESS.md#systems-127-ground-regression) recorded a 63.4 s gap. [Systems 128](SYSTEMS-PROGRESS.md#systems-128-power-transfer-and-shutdown) APU power confirmed before ENG 2 shutdown without external power. [Systems 129](SYSTEMS-PROGRESS.md#systems-129-apu-rundown-and-hot-air) Both stops reached zero before preset completion. The next start reached AVAIL and powered both AC buses. [Systems 130](SYSTEMS-PROGRESS.md#systems-130-external-power-and-trim-air) APU takeover and return to EXT A/B tested. [Systems 131](SYSTEMS-PROGRESS.md#systems-131-trim-heating-and-ext-b) With A unavailable, Power Up selected B and transferred to the APU without a recorded interruption. [Systems 132](SYSTEMS-PROGRESS.md#systems-132-startup-and-cockpit-controls) APU takeover and complete rundown passed with EXT B alone available. |
| C03 | Lighting, dimmers, lamp test and signs | Keep clear. [Systems 122](SYSTEMS-PROGRESS.md#systems-122-ice-protection-and-cabin-signs). C03 AUTO followed gear and high-lift feedback in flight. Both belt transitions chimed on the ground. Check direct selector operation and cabin lamps. |
| C04 | Wing and engine anti-ice, probe/window heat | Keep clear. [Systems 122](SYSTEMS-PROGRESS.md#systems-122-ice-protection-and-cabin-signs). MSFS confirmed four wing valves, both inlets and automatic heating at liftoff. Check actual icing, cold water lines and direct WING operation. [Systems 127](SYSTEMS-PROGRESS.md#systems-127-ground-regression) Wing selection overrode cooling demand. Check direct switch input. |
| C05 | Cabin pressurisation, manual controls, landing elevation and ditching | Keep clear. Controller and valve behaviour are implemented. Verify direct operation across modes. |
| C06 | AIR, packs, hot air, temperature, bleed, crossbleed and heaters | Independent [CAPT and F/O outlet heaters](SYSTEMS-PROGRESS.md#systems-118-crew-heaters) now draw power and add heat with pack flow. The bus assignment is provisional. All nine settings passed via SimConnect. [Systems 120](SYSTEMS-PROGRESS.md#systems-120-cockpit-inputs). Independent native inputs and corrected lever travel checked in MSFS. Both runs passed all nine powered combinations. Verify physical mouse input and the provisional supply assignments. [Systems 127](SYSTEMS-PROGRESS.md#systems-127-ground-regression) Both temperature targets reduced, cancelled and recovered. Pack 2 rose to 125% with pack 1 off. [Systems 128](SYSTEMS-PROGRESS.md#systems-128-power-transfer-and-shutdown) Both packs recovered flow, but both trim air valves indicated closed and the E/WD reported COND HOT AIR FAULT. [Systems 129](SYSTEMS-PROGRESS.md#systems-129-apu-rundown-and-hot-air) Each valve closed and reopened independently on the ground. Both stayed open in all 3,107 airborne samples without a HOT AIR caution. [Systems 130](SYSTEMS-PROGRESS.md#systems-130-external-power-and-trim-air) Single-feed heating and all four HOT AIR valve combinations checked on COND. [Systems 131](SYSTEMS-PROGRESS.md#systems-131-trim-heating-and-ext-b) Both supplies passed opposing temperature demands separately. Both cabin zones reached 30°C on APU bleed. [Systems 132](SYSTEMS-PROGRESS.md#systems-132-startup-and-cockpit-controls) Independent heater events and all four single-supply HOT AIR cases passed. Check mouse operation. |
| C07 | 235VU electrical | Keep clear. Sources, batteries and ties affect the buses. [Systems 119](SYSTEMS-PROGRESS.md#systems-119-integration) recognises both external contactors. Repeat source transfers with the current loads. [Systems 127](SYSTEMS-PROGRESS.md#systems-127-ground-regression) Standby motor loads responded. [Systems 128](SYSTEMS-PROGRESS.md#systems-128-power-transfer-and-shutdown) Both AC buses stayed powered through flight and the return to Pushback. All three batteries switched off in Cold and Dark. [Systems 130](SYSTEMS-PROGRESS.md#systems-130-external-power-and-trim-air) EXT A and B each carried both buses alone. Split external supply and the transfers to and from the APU passed at D1. EXT B availability was simulated. [Systems 131](SYSTEMS-PROGRESS.md#systems-131-trim-heating-and-ext-b) With A unavailable, Power Up selected B and transferred to the APU without a recorded interruption. [Systems 132](SYSTEMS-PROGRESS.md#systems-132-startup-and-cockpit-controls) EXT B to APU passed with no sampled interruption. Three batteries off at shutdown. |
| C08 | 245VU fuel | Keep clear. Pump, crossfeed, mode and transfer controls affect the six-tank model. [Systems 119](SYSTEMS-PROGRESS.md#systems-119-integration). Each standby pump reached 25 psi while changing NAV systems and stopped when both main pumps on that side returned. Confirm CG calibration separately. [Systems 127](SYSTEMS-PROGRESS.md#systems-127-ground-regression) Measured both standby load steps. Centre motors and exact supplies remain open. [Systems 132](SYSTEMS-PROGRESS.md#systems-132-startup-and-cockpit-controls) Six targets reached. With the APU running I had to stop service manually. [Systems 133](SYSTEMS-PROGRESS.md#systems-133-fuel-cutoff) confirmed automatic two-hose Fast cutoff with and without APU load and an APU-off defuel. [Systems 134](SYSTEMS-PROGRESS.md#systems-134-ground-fuel-service) Verified single and dual hose timing, aft APU supply at cutoff and one GSX uplift at EDDF. Check completion indication, interrupted GSX service, density variation and CG in flight. |
| C09 | Hydraulic pumps and RAT | Keep clear. Pressure and accumulator responses were demonstrated. Verify guarded mouse inputs. [Systems 127](SYSTEMS-PROGRESS.md#systems-127-ground-regression) All three circuits reached 3,000 psi. Check WHEEL release indications in motion. |
| C10 | Engine and APU fire controls | Keep current markings. Normal tests have indications. Detector and discharge completion belongs to the later failure pass. [Systems 127](SYSTEMS-PROGRESS.md#systems-127-ground-regression) APU TEST warning absent on batteries and present on AC. Verify the local lamp. |
| C11 | Pedestal lamp area | Incorporated into C12. |
| C12 | Pedestal lighting, lavatory indicator and portable equipment | Keep clear. Occupancy is an indication. The wireless inhibit feeds passenger logic. Actual cabin equipment is outside this simulation. |
| C13 | Maintenance controls and reading lights | Keep clear. Ground power, timer, service interphone, valves, resets, towing warning and dimmers have simulated paths. Confirm direct interaction. |

## Right column

| Position | Control or equipment | Finding and disposition |
| --- | --- | --- |
| R01 | F/O wiper and rain repellent | Same disposition as L01. |
| R02 | Manual engine starts | Keep clear. Starter air, ignition and fuel logic are connected. Verify physical guard and button operation. |
| R03 | Extraction, fans and avionics smoke | Keep clear. Extraction and fan feedback exist. AVNCS smoke is an indication. |
| R04 | Cargo smoke test, agents and bottle indications | Keep clear. Test and cargo logic exist. DISCH is an indication. Failure and discharge calibration are separate. |
| R05 | Cargo isolation, cooling, hot air and temperature | Keep clear. Inputs and interlocks are connected. Check thermal response in cold conditions. |
| R06 | PRIM 2, SEC 2 and PRIM 3 | **WIP on PRIM 3.** It operates the inherited SEC 3 channel. Preferred authority does not switch the physical actuator routing. PRIM 2 uses ELAC 2 and SEC 2 retains its input. |
| R07 | RMP 3 | **Review only for HF 1, HF 2, AM and LOAD.** No tuning or loading action is implemented for these keys. Confirm applicability before individual INOP labels. VHF, DATA and transfer work. Standby navigation is inactive by design on RMP 3. [Systems 126](SYSTEMS-PROGRESS.md#systems-123b-through-126-normal-operations) Confirm front panel lamp response in the combined build. |
| R08 | ACP 3 | Review only for HF and SAT audio. Selection and routing signals exist. End-to-end voice is incomplete. VHF uses the simulator audio mix. [Systems 127](SYSTEMS-PROGRESS.md#systems-127-ground-regression) Observer routing changed and restored. Check receiver audio through transfer. |
| R09 | Passenger systems | Keep clear. Power and interlock states exist. Seat equipment and entertainment are model outputs. |
| R10 | CVR test, erase and headset fittings | Keep clear. The control and test tone paths exist. Sockets are visual fittings. No microphone recording is intended. |
| R11 | 540VU data loader | Review only for the loader. Power, browsing and target selection work. The socket is static and no data transfer occurs. |
| R12 | Former F/O reading light | Incorporated into R13. Reading controls are at 252VU. |
| R13 | 262VU | Retain individual INOP markings. CPC 2, CIDS 2, VENT lanes 1 and 2, SDF 2 and PSCU 2 have effects. |
| R14 | Upper bank area | Incorporated into R13. |
| R15 | Spacer | Intentional blank. |
| R16 | Twin fittings | Retain the single plate-level INOP label. The plate is passive. |
| R17 | Common plate | Incorporated into R16. Hydraulic maintenance moved to 285VU. |
| R18 | Common plate | Incorporated into R16. Oxygen timer and service interphone moved to 285VU. |
| R19 | Common plate | Incorporated into R16. Headset fittings are at R10. |

## Verification boundary

The review used the [Systems 117 model](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/dd871131be4e2ed908afe5d58febe5dfe8fa0fd8) and the existing [MSFS test history](SYSTEMS-PROGRESS.md#simulator-evidence). A geometry scan also checked candidate control and lamp nodes against the XML. Templated IDs and annunciators were assessed separately. A literal name match is insufficient to establish functionality. No new simulator flight or exhaustive mouse test was performed for this review.

The two labels use the existing non-emissive ochre and dark materials. The original model buffers, control nodes and animations were checked against Systems 116. The daylight render passed the clearance check. In daylight at EDDF D1, the WIP labels above TURB DAMP and PRIM 3 were readable and left both controls clear.
