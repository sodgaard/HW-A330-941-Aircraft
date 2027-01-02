# A339X systems overhaul

**Work in progress · 2 January 2027** · [Systems 142](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/c9be1ba6da2b6896c37149e41ee3d59670e6e8b8) · [Systems 141 ground test](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/1faf4c6d718187cadc1756f453394a323f604c5e) · [Systems 139C](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/89a3b6a466d3ecd50a68408d4a7f155f2bd1c3cd) · [Systems 135](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/1815121e18b154b3f61dff618f152ac5ac0a5d2a) · [Systems 134](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/8189e1f663dacbadbe56d2ecf98879d1b369a16b) · [Systems 133](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/cebb967f456c11c1accfe35c150cf44c16faaf24) · [Systems 132](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/256f5b0dabb0fed2351a27358e7f9880f48dcd24) · [Systems 131](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/a61bbf7bcdaf423b7702e287316dd510440e770b) · [Systems 130](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/435d72696d0b74806fbdd0cd115d8d1489869d88) · [Systems 129](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/dab9590e63582128073a9d68f2871138237dfe9f) · [Systems 128C](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/0d6ccf4be21d3955e97b2b8253728d238d4a94d7) · [Systems 126P](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/10a7187a1bf32613bb629ec90641ac1c30fcbf1a) · [Earlier Systems 126 source](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/ae22c1b75def24b073cd3520ee258726b6805f3d) · [Systems 123 source](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/26a1317849dfaf3a91b1c1bf8e1ebd7c5b95739f) · [Systems 122 source](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/9edf8ef746b88022a5ada4acb442590574003515) · [Systems 121 source](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/d33e2c62c56c29c5079980f4e0c09346451293d9) · [Systems 120 source](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/3dee26bc7aaddda82b235cb9dff82c1e18579390) · [Systems 119 source](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/e0f5c387950a6cf8dbb24f95b368299ac70b1c51) · [Systems 118 tested source](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/3a8225a1547e3f7b7a0d0ce49350e7abccef3f72) · [Systems 117 model](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/dd871131be4e2ed908afe5d58febe5dfe8fa0fd8) · [Systems 116 tested source](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/a3d5e1a35edc062068f065d1ed1bd5fd2990e49e)

**[Executive overview](EXECUTIVE-OVERVIEW.md)** · [Control review by position](OVERHEAD-CONTROLS.md)

[Systems 143](#systems-143-continuous-flight) · [Systems 142](#systems-142-ground-start-fuel-used) · [Systems 141](#systems-141-ground-checks) · [Systems 139C](#systems-139c-powered-start-and-ground-services) · [Systems 135](#systems-135-fuel-completion) · [Systems 134](#systems-134-ground-fuel-service) · [Systems 133](#systems-133-fuel-cutoff) · [Systems 132](#systems-132-startup-and-cockpit-controls) · [Systems 131](#systems-131-trim-heating-and-ext-b) · [Systems 130](#systems-130-external-power-and-trim-air) · [Systems 129](#systems-129-apu-rundown-and-hot-air) · [Systems 128](#systems-128-power-transfer-and-shutdown) · [Systems 127 ground checks](#systems-127-ground-regression) · [Systems 123B–126](#systems-123b-through-126-normal-operations) · [Systems 123 ECAM page control](#systems-123-ecam-page-control) · [Systems 122 ice protection and cabin signs](#systems-122-ice-protection-and-cabin-signs) · [Systems 121 cabin signs](#systems-121-cabin-signs) · [Systems 120 cockpit inputs](#systems-120-cockpit-inputs) · [Systems 119 integration](#systems-119-integration) · [Systems 118 crew heaters](#systems-118-crew-heaters) · [Systems 116 slat retraction](#systems-116-slat-retraction) · [Systems 115 flight checks](#systems-115-flight-checks) · [Systems 114 load relief](#systems-114-load-relief) · [Systems 113 high lift](#systems-113-high-lift) · [Systems 112 flight checks](#systems-112-flight-checks) · [Systems 111 wing checks](#systems-111-exterior-spoilers) · [Systems 110 checks](#systems-110-normal-controls) · [Systems 109 evidence](#systems-109-spoiler-comparison) · [Normal operations plan](#normal-operations-plan) · [ATA systems register](#ata-systems-register) · [Systems 106 pack controls](#systems-106-pack-controls) · [Systems 104 flight and ground checks](#systems-104-msfs-checks) · [Normal controls](#systems-103-and-104-normal-controls) · [Systems 102 emergency power and brakes](#systems-102-emergency-power-and-brakes) · [Systems 101 fuel supply](#systems-101-fuel-supply) · [MSFS evidence](#simulator-evidence)

## Overhead panel register

| Column | Positions | A339 | Mixed | A32X | Replace | Void | Shared |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Left · L01–L20](#left-column) | 20 | 15 | 0 | 0 | 0 | 1 | 4 |
| [Centre · C01–C13](#centre-column) | 13 | 12 | 0 | 0 | 0 | 0 | 1 |
| [Right · R01–R19](#right-column) | 19 | 13 | 0 | 0 | 0 | 1 | 5 |
| **All positions** | 52 | 40 | 0 | 0 | 0 | 2 | 10 |

**Aft equipment** · [281VU and PSCU](#door-monitoring-and-aft-panels) · 11 of 47 reset switches affect the simulated systems. All 52 survey positions have a layout assignment. The count includes a passive twin-fitting plate at R16.

**Centre column** · All twelve distinct centre positions have revised layouts, including [C05 CAB PRESS](#c05-flight-schedule-and-cabin-protection), [C06 AIR](#c06-air-and-ecam-bleed), [255VU and 265VU](#centre-overhead-and-startup) and [C13 maintenance and reading lights](#c13-maintenance-and-reading-lights). C11 shares the C12 pedestal lamp assembly. The aft access cover is provisional. The [261VU and 262VU reset banks](#reset-banks-and-centre-markings) occupy L14 and R13. Four former gaps now share those assemblies. [Progress by system](#progress) · [Simulator evidence](#simulator-evidence)

<p align="center"><a href="Overhead.jpg?v=dd871131"><img src="Overhead.jpg?v=dd871131" width="370" alt="Headwind A330-941 overhead mockup with WIP above TURB DAMP and PRIM 3"></a></p>

[Open full resolution](Overhead.jpg?v=dd871131) · [R05 comparison](#systems-107-overhead-alignment)

**Systems 117** · Yellow **WIP** marks L09 TURB DAMP and R06 PRIM 3. Both controls have a response and a known implementation gap. The static labels leave controls, animations and system logic unchanged. Geometry and daylight render checked offline. In daylight at EDDF D1, the WIP labels above TURB DAMP and PRIM 3 were readable and left both controls clear. See the [review of every surveyed position](OVERHEAD-CONTROLS.md) for additional candidates and the distinction from INOP.

**Corner markings** · Shared positions use one mark on the physical assembly. The small blue numbers use the 235VU material. The existing fire and cabin labels remain in their original ink. A VU number identifies a physical assembly, which can span several survey rows. The [A330 component location index](https://www.scribd.com/document/836411570/A330-Panels-Racks) lists 211VU and 212VU for the side panels, 215VU for lights, APU and signs, 221VU for ADIRS, 225VU for AIR, 235VU for ELEC and 245VU for HYD and FUEL. The inherited faces and survey boundaries do not map one-to-one to that index. L, C and R numbers are project references pending confirmation of the aircraft fit. They do not designate Airbus parts or mark a conversion as complete.

**No A32X stickers remain.** The render shows 0 markers on the left, 0 in the centre and 0 on the right. These counts refer only to A32X. [R11](#data-loading-selector) has a working selector. [The left stack](#left-overhead-and-inner-tank-split) now includes inner tank split controls at L08, flight controls at L09 and the ELT at L12. [The passenger systems panel](#passenger-systems-and-audio) occupies R09 and ACP 3 moved to R08. [RMP 3](#overhead-radio-management) is at R07. The [aft panel update](#door-monitoring-and-aft-panels) assigns all seven remaining positions. Yellow **INOP** labels identify the passive right plate and the 36 reset switches with no connected system. The blank inserts have no labels. The first field after each ID is the original survey name. [L10 ADIRS](#l10-adirs) retains the photographed 1–3–2 order. [GPWS, emergency electrical and evacuation](#gpws-emergency-electrical-and-evacuation) replace the inherited L05–L07 faces. [Ventilation, cargo conditioning and smoke protection](#right-overhead-and-cargo-protection) replace the former R03, R05 and R04 layouts. The right service fittings are provisional.

The 52 survey IDs stay with the original Headwind positions, even when equipment moves. **A339** counts revised faces. **A32X** counts inherited ones. **Mixed** denotes a partial conversion. **Replace** assigns an inherited gap to specific missing or relocated equipment. **Void** is an intentional blank in the reference fit. **Shared** means incorporated into an adjacent assembly. L15–16 belong to L14, L19–20 to L17, C11 to C12, R12 and R14 to R13, and R17–19 to R16. A layout count says nothing about systems completion or test coverage.

**All 15 former structural entries have a disposition.** [Equipment assignments](#former-structural-positions) distinguish L14, C13, R10 and R13 from the remaining side replacements. Count L04 and R10 as two positions in one recorder system.

## ATA systems register

[Overhead positions](#overhead-panel-register) · [Systems 106 pack controls](#systems-106-pack-controls) · [Systems 104 flight and ground checks](#systems-104-msfs-checks) · [Normal controls](#systems-103-and-104-normal-controls) · [Systems 102 bench checks](#systems-102-emergency-power-and-brakes) · [Systems 101 bench checks](#systems-101-fuel-supply) · [Detailed progress](#progress)

**Systems 117 overhead layout · MSFS evidence through Systems 143** · All 52 overhead locations are assigned. The 19 ATA groups below track behaviour and evidence separately. Several still depend on inherited logic. No group has a complete set of normal, failure and recovery tests.

- **Verified in earlier MSFS builds** · Pressure scheduling across a flight, bleed and electrical transitions, ground hydraulics, refuelling, split tanks, crossfeed, low-inner go-around and the climb and descent trim cycle. See the individual entries for limits and revisions.
- **Normal controls first** · Check the physical input, resulting system response and display separately. Direct cockpit input remains open where only SimConnect commands were exercised. [Systems 103 and 104](#systems-103-and-104-normal-controls) cover C09 electric pump guards and C06 pack flow, including INIT A and E/WD.
- **Later checks** · Emergency supply, abnormal combinations, fault injection, recovery and the reset banks remain in scope for a later pass.

[ATA chapter numbers](https://ataebiz.org/standards/) identify aircraft systems. Each row tracks a chapter or related chapters, with 70–80 combined for the power plant. One overhead panel can affect several chapters. The figures below describe the evidence available for selected functions, not a percentage of the real aircraft reproduced.

| Evidence or development stage | Rows | ATA chapters |
| --- | ---: | --- |
| Selected functions exercised in flight | 9 | 21, 24, 27, 28, 31, 32, 36, 49, 70–80 |
| Mainly ground checks | 7 | 23, 29, 30, 33, 34, 35, 52 |
| Major gaps in system behaviour | 2 | 26, 45 |
| Inherited guidance and thrust control | 1 | 22 |

### Normal operations plan

**Test priorities** · [Systems 128](#systems-128-power-transfer-and-shutdown) confirmed AC continuity through flight and shutdown sequencing after landing. [Systems 129](#systems-129-apu-rundown-and-hot-air) Cold and Dark waited for zero APU speed on both stops. A restart 5.8 seconds after the first preset finished succeeded, and the continuous CYYT circuit passed all 16 checks without an APU fault or COND HOT AIR FAULT. [Systems 110](#systems-110-normal-controls) follows up the [109 comparison](#systems-109-spoiler-comparison). See [exterior travel and roll](#systems-111-exterior-spoilers). The six hydraulic channels still share controller logic in pairs. Validate the remaining manual controls before the gate-to-gate run.

| Order | Work and ownership | What remains | Evidence required to close |
| --- | --- | --- | --- |
| 1 | Parked controls · 21, 22, 28, 29, 31, 32, 36 | Verify physical switch and guard operation and planned weight markers after the [109 checks](#systems-109-parked-checks). | Capture direct clicks, pump pressure and accumulator charge. On WHEEL compare an empty accumulator, blue supply and retained charge. Compare current and planned flyPad markers with their labelled scale. With both engines supplying air, compare AUTO at 0, 150 and 300 passengers and after CLR. Check LO, HI, single pack, APU priority and E/WD against valve feedback and flow. |
| 2 | Power and start · 24, 49, 70–80 | [Systems 128](#systems-128-power-transfer-and-shutdown) covered battery, APU and engine power in one circuit. [Systems 129](#systems-129-apu-rundown-and-hot-air) confirmed restart after rundown. [Systems 130](#systems-130-external-power-and-trim-air) EXT A and B each carried both buses alone. Split external supply and the transfers to and from the APU passed at D1. EXT B availability was simulated. [Systems 131](#systems-131-trim-heating-and-ext-b) With A unavailable, Power Up selected B and transferred to the APU without a recorded interruption. Verify the physical controls. Check the inherited engine speed signal against start indications. | From cold and dark use the batteries, each GPU, APU and engine generators. Verify AC/DC buses, ties, start valves, bleed, ignition, generator pickup and source memos. Return to gate power and shut down. Log any unintended loss of powered equipment. |
| 3 | Taxi and landing gear · 29, 32 | Prove hydraulic demand while moving. Check steering and braking in motion after the [gear timing retest](#systems-112-flight-checks). | At recorded weight and speed check pushback steering disconnect, tiller and pedal response, normal and parking brakes and autobrake. Compare speed, pressure, gear doors and locks with HYD and WHEEL during a gear cycle and rollout. |
| 4 | Flight control interfaces · 27 | Verify the relocated switches, F/CTL, slat and flap indications, warnings and ground spoiler indications. [Systems 116 slat retraction](#systems-116-slat-retraction) | Compare input, actual travel and displayed state. Separate any changes to flight dynamics before submission, including command routing, spoiler aggregation, roll and high-lift outputs. Coordinate flight laws, actuator authority, damping and exterior geometry separately. AP+AT finetuning owns guidance and thrust tuning. |
| 5 | Turnaround · 21, 28, 52 | Repeat paired loader operations with GSX after the [individual uplock checks](#systems-110-normal-controls). Check the six-tank and payload logic through a second service cycle. | Compare doors and ventilation, flyPad and GSX uplifts, PAX, fuel, gross weight and CG with aircraft data and ECAM. Reconcile uplift, engine and APU use, transfers and remaining fuel. Track any unavailable door feedback explicitly. |
| 6 | Remaining routine controls · 23, 26, 30, 31, 33, 34, 35 | Check VHF, ACP, calls and audio, normal fire tests, anti-ice, wipers, lighting, signs, ADIRS, crew oxygen test and recorder. Identify missing controls on the chosen aircraft fit, including reciprocal SEL and applicable radio modes. | Test both crew stations where fitted. Check actual audio, heat, lighting or system state and the relevant indication. Verify day and night, page selection, automatic priority and recall. Record HF, AM and CPDLC LOAD separately if applicable. |
| 7 | Integrated flight and turnaround · all normal interfaces | Run a representative gate-to-gate flight and a sector long enough to exercise fuel and temperature schedules, then repeat the next departure setup. | Retain a trace from preparation through shutdown. Check pressurisation, pack flow, cabin and cargo temperatures, bleed, fuel transfer, trim, weight, ECAM and absence of spurious cautions at each phase change. Recheck every correction on the same revision. |

**How to close an item** · Record the build, initial conditions, FCOM reference where available, cockpit input, actual system response, crew indication and result. A simulated command can prove downstream behaviour while mouse operation remains open. Track each discrepancy as a code change, calibration question or unverified test. The [ATA evidence table](#ata-evidence-and-interfaces) retains earlier passes.

**Separate work** · Systems covers the MCDU passenger handoff and observes shared flight data. AP+AT finetuning owns guidance and thrust tuning. The airport is a test location shared by multiple projects. Passenger flow calibration, thermal response, CG targets and specific electrical feeds still need reference data. Failure injection, emergency configurations, alternate laws, abnormal starts, discharge, recovery and ATA 45 reset expansion follow the normal pass.

### What still needs code?

The 52-position survey covers hardware layout. The table below separates simulator evidence from implementation gaps. A test covers only the named function and build. A dash means no specific missing feature is identified here. It does not certify the whole chapter. The [detailed register](#ata-evidence-and-interfaces) lists controls, indications and test references.

| ATA | Working and tested in MSFS | Implemented, awaiting verification | Missing or still inherited | Deferred |
| --- | --- | --- | --- | --- |
| 21 Air conditioning | Cabin pressure through landing, pack flow on APU and engine bleed, INIT A, cargo controls, crew heaters · [D1](#systems-127-ground-regression) Cooling and pack recovery checked at idle. [Systems 128](#systems-128-power-transfer-and-shutdown) Both packs recovered flow, but both trim air valves indicated closed and the E/WD reported COND HOT AIR FAULT. [Systems 129](#systems-129-apu-rundown-and-hot-air) Each valve closed and reopened independently on the ground. Both stayed open in all 3,107 airborne samples without a HOT AIR caution. [Systems 130](#systems-130-external-power-and-trim-air) Single-feed heating and all four HOT AIR valve combinations checked on COND. [Systems 131](#systems-131-trim-heating-and-ext-b) Both supplies passed opposing temperature demands separately. Both cabin zones reached 30°C on APU bleed. | Direct heater switches, knobs and high altitude behaviour. | Estimated heater bus assignments, low-flow split and zone mixing | Abnormal combinations |
| 22 Auto flight | Baseline guidance in flight and [loaded CLR and INIT A passenger handoff](#systems-113-high-lift) to ATA 21 | Check a subsequent flight plan | AP+AT finetuning handles guidance and thrust separately | Failure cases |
| 23 Communications | VHF 3 tuning, reciprocal SEL, DATA selection and selected calls · [D1](#systems-127-ground-regression) Calls audible. | Mouse and headset operation. Verify active audio through ACP 3 transfer. | HF, AM and CPDLC LOAD | Failure routing |
| 24 Electrical | Ground source transfers and battery operation · [D1](#systems-127-ground-regression) Standby loads checked. [Systems 128](#systems-128-power-transfer-and-shutdown) Both AC buses stayed powered through flight and the return to Pushback. All three batteries switched off in Cold and Dark. [Systems 129](#systems-129-apu-rundown-and-hot-air) repeated both checks after landing. [Systems 130](#systems-130-external-power-and-trim-air) EXT A and B each carried both buses alone. Split external supply and the transfers to and from the APU passed at D1. EXT B availability was simulated. [Systems 131](#systems-131-trim-heating-and-ext-b) With A unavailable, Power Up selected B and transferred to the APU without a recorded interruption. | Updated load routing and source memos. Verify centre motors and direct GPU interaction. | — | RAT-only supply and recovery |
| 26 Fire protection | Lamp and test controls, selected cargo alerts · [D1](#systems-127-ground-regression) Battery and AC warning behaviour checked. | Test timing and installation fit. Verify the local lamp. | Detector coverage and discharge sequence incomplete | Fault combinations |
| 27 Flight controls | Ground switches, manual spoilers parked, clean and in CONF 2, 3 and [FULL](#systems-112-flight-checks), [six high-lift settings](#systems-113-high-lift), [CONF 1* relief](#systems-114-load-relief), [relief, warning and slat lock tests](#systems-115-flight-checks), [warning through retraction](#systems-116-slat-retraction) | Ground deployment and direct inputs after relocation | PRIM 3 proxy, paired control logic, one shared mesh for spoilers 2–6 per wing and flap-dependent calibration | Reconfiguration after faults |
| 28 Fuel | Refuelling, transfers, crossfeed, go-around and trim cycle · [D1](#systems-127-ground-regression) Standby motor loads checked. [Systems 134](#systems-134-ground-fuel-service) Five manual services and one GSX fill passed at EDDF. [Systems 135](#systems-135-fuel-completion) verified the completion display. | Planned weight markers and full-route monitoring. Check centre motors, interrupted service and CG calibration. | — | Emergency supply |
| 29 Hydraulics | Three electric pumps and blue accumulator charging · [D1](#systems-127-ground-regression) Three circuits at 3,000 psi at idle. | Guarded mouse presses, consumer response in motion. | — | Multiple losses and recovery |
| 30 Ice and rain | Wipers, repellent metering, four wing valves, two inlet circuits and heat loads | Check actual icing, cold water lines and direct WING operation. | Shared ice sample and estimated thermal parameters | Bus isolation |
| 31 Indications | FUEL, WHEEL, [VFE warning](#systems-116-slat-retraction), recorder timing and [ECAM logic](#systems-123-ecam-page-control) · [D1](#systems-127-ground-regression) Powered pages seen. | Verify page changes and lamps | Single-display mode and some warning actions | Concurrent faults |
| 32 Brakes and gear | Blue parking pressure, accumulator retention and [gear handle timing](#systems-112-flight-checks) · [D1](#systems-127-ground-regression) WHEEL checked with parking brake applied. | Steering, braking in motion and stopping distance. Verify release and temperature ranking in motion. | Parts of gear operation remain inherited | Loss of pressure and alternate extension |
| 33 Lighting | Daylight, night and dimming | Check direct selector operation and cabin lamps. | — | Alternate supplies |
| 34 Navigation | Ground ADIRS alignment and heading entry | Airborne source switching | — | Multiple sensor losses |
| 35 Oxygen | Crew pressure, passenger release and indications | Crew demand behaviour | — | Additional regulator faults |
| 36 Pneumatics | Crossbleed, pack supply and duct decay · [D1](#systems-127-ground-regression) Single-pack response and wing priority checked on the ground. | Sustained engine bleed in flight. | Leak inputs represent a confirmed warning without detector loops | Failure combinations |
| 45 Maintenance | Data selector and selected reset pairs | Selector installation and supply | 36 reset switches INOP. Data transfer outside current scope | Reset bank expansion |
| 49 APU | Starting, cooldown, shutdown and fuel source changes · [D1](#systems-127-ground-regression) APU restored power. [Systems 128](#systems-128-power-transfer-and-shutdown) APU power confirmed before ENG 2 shutdown without external power. [Systems 129](#systems-129-apu-rundown-and-hot-air) Both stops reached zero before preset completion. The next start reached AVAIL and powered both AC buses. [Systems 130](#systems-130-external-power-and-trim-air) APU takeover and return to EXT A/B tested. [Systems 131](#systems-131-trim-heating-and-ext-b) With A unavailable, Power Up selected B and transferred to the APU without a recorded interruption. | Aircraft-specific supply paths. | — | Forward pump loss |
| 52 Doors | Independent doors, flyPad uplocks and paired loader | Airborne inhibits and GSX | Shared native front and aft exterior animation | Further controller faults |
| 70–80 Engines | Ground starts, selected start interruptions and airborne relights | Wider windmill envelope | Inherited core-speed mapping | Additional abnormal starts |

**Calibration and reference data** · Passenger-to-flow scheduling, the trim CG target, thermal response and several electrical feeds use provisional values. They work in the model. Their exact agreement with a specific A330-941 installation needs better reference data.

### ATA evidence and interfaces


Each row separates the cockpit interface from the simulated behaviour and its indications. The last two columns describe the scope of recorded MSFS checks. **Open** means this branch has no documented check for that item. **Inherited** identifies a retained baseline function. A ground check or a single flight case covers only the named behaviour. Bench tests are recorded separately.

| ATA and scope | Cockpit controls | Underlying system | ECAM and warnings | Normal operation in MSFS | Failure and recovery in MSFS |
| --- | --- | --- | --- | --- | --- |
| 21 Air conditioning and pressure | C05, C06, R03, R05 | Dual CPCs, two outflow valves, packs, INIT A passenger input, cabin and cargo ventilation, optional side heaters | PRESS, COND, PACK FLOW LO/HI and door interlock | [Flight schedule](#c05-flight-schedule-and-cabin-protection) and [C06 selector response](#systems-104-msfs-checks). [INIT A and AUTO demand](#systems-109-parked-checks) checked on engine bleed, including [CLR under load](#systems-113-high-lift) · [D1](#systems-127-ground-regression) Cooling and pack recovery checked at idle. [Systems 128](#systems-128-power-transfer-and-shutdown) Both packs recovered flow, but both trim air valves indicated closed and the E/WD reported COND HOT AIR FAULT. [Systems 129](#systems-129-apu-rundown-and-hot-air) Each valve closed and reopened independently on the ground. Both stayed open in all 3,107 airborne samples without a HOT AIR caution. [Systems 130](#systems-130-external-power-and-trim-air) Single-feed heating and all four HOT AIR valve combinations checked on COND. [Systems 131](#systems-131-trim-heating-and-ext-b) Both supplies passed opposing temperature demands separately. Both cabin zones reached 30°C on APU bleed. | [Crew heater checks](#systems-118-crew-heaters). Ground isolation and door interlock checked. Check settling, overshoot and operation at altitude on engine bleed. |
| 22 Auto flight | FCU and MCDU including INIT A 4L | Baseline guidance and thrust control. Active plan supplies passenger entry to ATA 21 | Baseline FMA and alerts | [Live INIT A entry](#systems-109-parked-checks) and [startup alert check](#systems-112-flight-checks) | Loaded startup checked. CLR below 300 with a load open |
| 23 Communications | L02, R07–R09, ACP and RMP 3 | VHF tuning, reciprocal SEL, CIDS and selected call routing | COM alerts and panel indications | [SEL and request clearing retested](#systems-110-normal-controls) · [D1](#systems-127-ground-regression) Calls audible. | CIDS inputs checked. Audio and HF open. Verify active audio through ACP 3 transfer. |
| 24 Electrical | C07, L06, 261VU and 262VU | Three batteries, two external sources, ties, emergency generation, fuel and recovery loads | ELEC AC/DC, EMER GEN and EXT PWR memos | Ground source transfers on earlier builds. [Two external inputs checked offline](#systems-119-integration) · [D1](#systems-127-ground-regression) Standby loads checked. [Systems 128](#systems-128-power-transfer-and-shutdown) Both AC buses stayed powered through flight and the return to Pushback. All three batteries switched off in Cold and Dark. [Systems 129](#systems-129-apu-rundown-and-hot-air) repeated both checks after landing. [Systems 130](#systems-130-external-power-and-trim-air) EXT A and B each carried both buses alone. Split external supply and the transfers to and from the APU passed at D1. EXT B availability was simulated. [Systems 131](#systems-131-trim-heating-and-ext-b) With A unavailable, Power Up selected B and transferred to the APU without a recorded interruption. | Ground recovery previously checked. Source memos and RAT-only operation open. Verify centre motors and direct GPU interaction. |
| 26 Fire protection | C10 and R04 | Engine, APU and cargo protection partly connected | Fire tests and cargo indications | Ground lamp and test controls · [D1](#systems-127-ground-regression) Battery and AC warning behaviour checked. | Detector and discharge coverage incomplete. Verify the local lamp. |
| 27 Flight controls | L09 and R06 | Three PRIM and two SEC interfaces. Six spoiler actuators per wing, paired controller logic, load relief and slat lock | F/CTL reads six panel states per wing. [E/WD and VFE changes](#systems-114-load-relief) | [Systems 116 slat retraction](#systems-116-slat-retraction) · [Systems 115 flight checks](#systems-115-flight-checks), [High lift](#systems-113-high-lift), [FULL retest](#systems-112-flight-checks), [wing retest](#systems-111-exterior-spoilers), [110](#systems-110-normal-controls), [109](#systems-109-spoiler-comparison) and [ground timing](#flight-control-panels) before relocation | Computer isolation on ground. In-flight laws open |
| 28 Fuel | C08, L08 and flyPad | Six tanks, split sections, transfers, servicing, emergency pumps, APU sources and CG monitoring | FUEL, pump faults, transfer, low level, APU valve, GW and aft CG warning | [Ground servicing](#c08-ground-refuelling) and [low-inner go-around and FL270 cycle](#systems-100-fuel-integration) · [D1](#systems-127-ground-regression) Standby motor loads checked. [Systems 134](#systems-134-ground-fuel-service) Five manual services and one GSX fill passed at EDDF. [Systems 135](#systems-135-fuel-completion) verified the completion display. | [Pressure and valves](#c08-pressure-and-valve-feedback), crossfeed both ways, main pump faults and standby recovery. [Systems 104 normal supply and flyPad checks](#systems-104-msfs-checks). Emergency supply, nominal CG curve and chart retest open. Check centre motors, interrupted service and CG calibration. |
| 29 Hydraulics | C09 | Four engine pumps, three electric pumps, green RAT, green steering, blue alternate and parking brakes | HYD and WHEEL | [Three pumps and blue recharge](#systems-104-msfs-checks). [Guard logic](#systems-106-pack-controls) checked offline · [D1](#systems-127-ground-regression) Three circuits at 3,000 psi at idle. | Engine and pump loss checked. Consumer isolation and in-flight validation open. |
| 30 Ice and rain | C04, L01 and R01 | Wipers, repellent, wing and engine air, probe, window and water heating | BLEED arrows, E/WD inlet and wing memos, ice detection | [Systems 122](#systems-122-ice-protection-and-cabin-signs). MSFS confirmed four wing valves, both inlets and automatic heating at liftoff. | Check actual icing, cold water lines and direct WING operation. |
| 31 Indicating and recording | SD keys, L04 and R10 | Phase, APU and engine selection, ALL, STS, CLR, RCL, CVR and DFDR | Synoptics, lamps and NORMAL | [VFE](#systems-116-slat-retraction), recorder windows, [FUEL and WHEEL](#systems-104-msfs-checks), [ECAM bench checks](#systems-123-ecam-page-control) · [D1](#systems-127-ground-regression) Powered pages seen. | Systems 123 dark on 08ace12f. Check lamps and timing on 126P. |
| 32 Landing gear and brakes | Pedals, tiller, parking brake, antiskid and autobrake | Green normal, blue alternate and parking, accumulator and two BSCU power inputs. Gear partly inherited | [WHEEL and blue accumulator warning](#systems-102-emergency-power-and-brakes) | [Lever and leg retest](#systems-112-flight-checks), [gear cycle](#systems-111-exterior-spoilers) and [WHEEL checks](#systems-109-parked-checks) · [D1](#systems-127-ground-regression) WHEEL checked with parking brake applied. | Pedal braking, stopping distance, accumulator endurance and alternate gear extension open. Verify release and temperature ranking in motion. |
| 33 Lighting | C01, C03 and C13 | Exterior, integral and reading lights | Local indications and signs | [NAV & LOGO](#systems-120-cockpit-inputs) and [C03 signs](#systems-122-ice-protection-and-cabin-signs). C03 AUTO followed gear and high-lift feedback in flight. Both belt transitions chimed on the ground. | Check direct selector operation and cabin lamps. |
| 34 Navigation | L05 and L10 | ADIRS, ATT entry and GPWS inputs | NAV alerts and terrain standby | Alignment and ground display checks | Ground isolation checked. Airborne switching open |
| 35 Oxygen | L03 and 285VU | Crew lines, passenger release and reset | DOOR/OXY and E/WD | Ground pressure and release tests | Regulator and pressure faults tested. Demand open |
| 36 Pneumatics | C06 | Bleed selection, crossbleed and pack interfaces | BLEED | [Crossbleed and pack response](#systems-104-msfs-checks) plus flight use · [D1](#systems-127-ground-regression) Single-pack response and wing priority checked on the ground. | Isolation tested. Decay and long-flight behaviour open. |
| 45 Maintenance | C13, R11, 261VU and 262VU | Local data selection and 11 of 47 reset interfaces | Individual computer feedback | Ground selection checks | Selected paired resets checked. 36 switches INOP |
| 49 APU | C02, C07 and C10 | Battery, controller, flap, start thresholds, cooldown and forward/aft fuel selection | APU and FUEL | Ground start, bleed and shutdown plus flight supply changes · [D1](#systems-127-ground-regression) APU restored power. [Systems 128](#systems-128-power-transfer-and-shutdown) APU power confirmed before ENG 2 shutdown without external power. [Systems 129](#systems-129-apu-rundown-and-hot-air) Both stops reached zero before preset completion. The next start reached AVAIL and powered both AC buses. [Systems 130](#systems-130-external-power-and-trim-air) APU takeover and return to EXT A/B tested. [Systems 131](#systems-131-trim-heating-and-ext-b) With A unavailable, Power Up selected B and transferred to the APU without a recorded interruption. | Electrical isolation exercised. [Fuel changeover checked](#systems-104-msfs-checks). Forward pump failure and exact wiring open. |
| 52 Doors | L11, L17 and L18 | PSCU, individual flyPad requests, two hydraulic door locks and manual bulk status | DOOR/OXY and E/WD | [Separate and paired requests](#systems-109-parked-checks) and [uplock feedback](#systems-110-normal-controls) | [Systems 143](#systems-143-continuous-flight) Six individual exits cycled. Forward-left and aft-right visually checked. Override, cancellation, paired faults and reset checked. Airborne inhibits open |
| 70–80 Power plant | R02 and pedestal | Starter air, ignition, fuel path and relight | ENG, AVAIL and start alerts | Ground engine starts | Selected failed starts and [airborne relights](#r02-manual-start-and-relight). Windmill schedule open |

## Overhead positions by column

### Left column

| ID | Section | Layout | Systems | MSFS evidence and next check |
| --- | --- | --- | --- | --- |
| L01 | Captain wiper · 211VU | A339 | Metered rain and independent wiper | Both sides tested with engine inhibition. Verify DC isolation and visible effects. |
| L02 | Calls · 211VU | A339 | Cabin stations, ALL, guarded EMER, MECH horn, external lamp, ATT and MECH indications, ACP reset and sound requests. CIDS 1 and 2 now participate in cabin call routing. ALL requests both sound paths. EMER uses separate ON and CALL signals. | Seven stations, ALL, MECH, emergency calls and responses tested. Verify physical clicks. [Systems 127](#systems-127-ground-regression) FWD, AFT and ALL audible. Check individual speakers, direct presses and lamp placement. |
| L03 | Oxygen · 211VU | A339 | Dual crew circuits, passenger mask release, generator timer and reset, DOOR/OXY and EWD memo. | Isolation, pressure boundaries, regulator faults, manual and automatic release and both memo colours tested. Verify direct mask demand and feeds. [Systems 139C](#systems-139c-powered-start-and-ground-services) Automatic DOOR/OXY matched both crew pressures at 1,700 psi. |
| L04 | Recorder · 211VU | A339 | Shared row with L03. GND CTL, automatic CVR and DFDR run windows and fault alerts. TEST and ERASE moved to R10. | Power-up, manual, standby, engine, shutdown and airborne states tested. Confirm bus assignments. |
| L05 | GPWS | A339 | TERR, SYS, G/S and FLAP MODE. MCDU landing configuration replaces LDG FLAP 3. | TERR STBY, both ND inputs, SYS caution and FLP memo tested at D1. Verify airborne alerts and actual ND terrain rendering. |
| L06 | Emergency electrical | A339 | Green hydraulic generator drive, TEST, MAN ON, 2XE, LAND RECOVERY, shed feeds and [BSCU channel 1](#systems-102-emergency-power-and-brakes). | TEST at 115 V, ESS TR and recovery checked at D1. Verify RAT-only and engine-driven operation in flight. |
| L07 | Evacuation | A339 | Cockpit and cabin authority, flashing EVAC, cabin tone demand and cockpit horn. | CAPT, cabin authority, horn timing and reset checked at D1. Check physical clicks, sound and cabin equipment. |
| L08 | Flight controls left · now INR TK SPLIT | A339 | Two guarded selectors with valve travel and ON and SHUT indications. SHUT isolates the modeled aft fuel for the standby pump. | [Ground test](#left-overhead-and-inner-tank-split). [Systems 100](#systems-100-fuel-integration) adds section masses and pump routing. Calibrate section geometry and supplies. |
| L09 | Forward spare left · now FLT CTL | A339 | **WIP on TURB DAMP.** Enable signal and memo only. Physical damping is outside Systems. Moved TURB DAMP, PRIM 1, SEC 1 and guards here from L08. | Previous ground checks were at L08. [Spoiler evidence](#systems-109-spoiler-comparison) and [controller retest](#systems-110-normal-controls). [Exterior retest](#systems-111-exterior-spoilers) and [FULL](#systems-112-flight-checks). [High-lift angles checked](#systems-113-high-lift). [Load relief and slat lock](#systems-114-load-relief). [Warning and lock checks](#systems-115-flight-checks) and [slat retraction](#systems-116-slat-retraction). Recheck physical overhead operation. [WIP label visible in daylight](#systems-118-crew-heaters). |
| L10 | ADIRS · 221VU | A339 | Three selectors, separate IR and ADR isolation, backup indication, ATT heading and NAV cautions. | [EDDF checks](#l10-adirs). Verify airborne switching, exact supply routing and external warning audio. |
| L11 | PA and door video · CKPT DOOR BK UP | A339 | Optional backup selector, guarded CTL and CDSS power. The pedestal selects camera views on the SD. | [Test record](#door-video-and-audio-control). Verify operator option, switch hitboxes and supply. Camera scenes are simulated. |
| L12 | Upper filler left · now ELT | A339 | The single guarded ELT selector and ON TEST lamp moved here from L18. | [Ground check](#left-overhead-and-inner-tank-split). Verify final dimensions, guard fit and test timing. |
| L13 | Aft spare left | Void | Two blanking plates between ELT and the left reset panel in the TAP fit. | Keep blank. The plate seam is a cosmetic detail. |
| L14 | Left twin fittings · 261VU | A339 | Left reset bank. CPC 1, CIDS 1, AEVC and SDF 1 affect pressure, calls, extraction and smoke detection. PSCU 1 feeds door monitoring. | See [tests and limitations](#reset-banks-and-centre-markings). Confirm remaining assignments and computer interfaces. |
| L15 | Captain reading light · 261VU | Shared | Lamp and rheostat moved to 252VU. | Space reused for the left bank at L14. |
| L16 | Aft spare above reading light · 261VU | Shared | Upper part of the left bank. | Count once under L14. |
| L17 | Cockpit door communications · CKPT DOOR CONT | A339 | Three latch and two pressure indications moved farther aft. The existing pedestal FAULT remains separate from 281VU. | [Prior checks](#door-status-and-emergency-locator). Verify exact operator fit and backup options. |
| L18 | Emergency locator · 281VU DOOR SW OVRD | A339 | Guarded ARM and OVRD for one failed proximity switch. Door status feeds DOOR/OXY, ground pack and outflow control, and takeoff configuration. ELT is at L12. [Cargo door feedback](#systems-108-radios-and-cargo) and [independent uplocks](#systems-110-normal-controls). | [Systems 98–99 checks](#door-monitoring-and-aft-panels). [Systems 143](#systems-143-continuous-flight) Six individual door cycles checked. Verify override wiring and effectivity. |
| L19 | Rear spare left · shared with L17 | Shared | The normal cockpit door controller occupies this part of the rear plate. | Confirm upper boundary on a full Cebu photograph. |
| L20 | Rear closure left · rear perimeter | Shared | Edge of the L17 installation. | No independent equipment. |

### Centre column

| ID | Section | Layout | Systems | MSFS evidence and next check |
| --- | --- | --- | --- | --- |
| C01 | Exterior lights · 215VU | A339 | Single LAND, separate RWY TURN OFF and upstream three-position NAV & LOGO | [Systems 120](#systems-120-cockpit-inputs). All three native selections and the indexed circuits responded. Corrected lever travel checked in MSFS. Systems 123 verified OFF and both NAV groups plus LOGO on the ground through native events. Recheck mouse direction, exterior appearance and the airborne logo interlock. [Systems 132](#systems-132-startup-and-cockpit-controls) Registered OFF/1/2 inputs and ground lamp groups passed. Mouse direction remains open. |
| C02 | APU · 215VU | A339 | Fuel-ready START and rundown interlocks, dedicated battery, control and flap feeds plus [forward and aft fuel supply](#systems-101-fuel-supply) | Start thresholds, run-on, bleed cooldown and normal taxi preset exercised. [APU source transitions](#systems-104-msfs-checks) tested. Verify exact wiring. [Systems 127](#systems-127-ground-regression) recorded a 63.4 s gap. [Systems 128](#systems-128-power-transfer-and-shutdown) APU power confirmed before ENG 2 shutdown without external power. [Systems 129](#systems-129-apu-rundown-and-hot-air) Both stops reached zero before preset completion. The next start reached AVAIL and powered both AC buses. [Systems 130](#systems-130-external-power-and-trim-air) APU takeover and return to EXT A/B tested. [Systems 131](#systems-131-trim-heating-and-ext-b) With A unavailable, Power Up selected B and transferred to the APU without a recorded interruption. [Systems 132](#systems-132-startup-and-cockpit-controls) APU takeover and complete rundown passed with EXT B alone available. [Systems 135](#systems-135-fuel-completion) observed a Fast Powered start before fuel supply. [Systems 139C](#systems-139c-powered-start-and-ground-services) Fast and normal Powered passed. |
| C03 | Interior lights and signs · 215VU | A339 | Dome, integral lighting and AUTO signs using gear and high-lift feedback | [Systems 122](#systems-122-ice-protection-and-cabin-signs). C03 AUTO followed gear and high-lift feedback in flight. Both belt transitions chimed on the ground. Check direct selector operation and cabin lamps. |
| C04 | Ice protection and probe heat | A339 | Four wing valves, two engine inlets and powered probe and window heat | [Systems 122](#systems-122-ice-protection-and-cabin-signs). MSFS confirmed four wing valves, both inlets and automatic heating at liftoff. Check actual icing, cold water lines and direct WING operation. [Systems 127](#systems-127-ground-regression) Wing selection overrode cooling demand. Check direct switch input. |
| C05 | Cabin pressure | A339 | OVBD extract display, two outflow valves, split control, CPC changeover, flight schedule, three safety valves, negative relief and ECAM CAB PRESS. CPC reset inputs now affect controller availability. | MSFS takeoff, climb, cruise, single-pack response, descent, landing, both 80 s transfers and local pressure check. Native high-altitude and replay coverage. [Extract override](Vent-Press.jpg) verified on the ground. Confirm -941 wiring, external scheduling, relief calibration, takeoff transients and long-haul operation in MSFS |
| C06 | Air conditioning · AIR · 225VU | A339 | Separate HOT AIR supplies, cross valve, cockpit restrictor and individual zone feedback. [Re-centred knobs](#systems-107-overhead-alignment), independent CAPT and F/O outlet heating with thermostat, AC demand and pack interlock. BMC isolation, pack control, two HOT AIR valves, RAM AIR, BLEED, [PAX NBR and LO/HI memos](#systems-103-and-104-normal-controls). Zone demand now controls the bleed temperature request. | D1 ground checks covered engine starts, source transfer, leaks and lighting at 0/50/100%. The isolated duct decayed to zero on BLEED. Both packs closed during the two preset starts and recovered. [Crossbleed, LO/HI/AUTO and both selectors](#systems-104-msfs-checks) checked. [INIT A and engine bleed checked](#systems-109-parked-checks). [355-seat fallback](#systems-112-flight-checks) checked on load. [CLR restored 240 passengers](#systems-113-high-lift). [Heater evidence](#systems-118-crew-heaters). I set the selectors through SimConnect. An automated click highlighted CAPT in 118. [Systems 120](#systems-120-cockpit-inputs). Independent native inputs and corrected lever travel checked in MSFS. Both runs passed all nine powered combinations. Verify physical mouse input and the provisional supply assignments. [Systems 127](#systems-127-ground-regression) Both temperature targets reduced, cancelled and recovered. Pack 2 rose to 125% with pack 1 off. [Systems 128](#systems-128-power-transfer-and-shutdown) Both packs recovered flow, but both trim air valves indicated closed and the E/WD reported COND HOT AIR FAULT. [Systems 129](#systems-129-apu-rundown-and-hot-air) Each valve closed and reopened independently on the ground. Both stayed open in all 3,107 airborne samples without a HOT AIR caution. [Systems 130](#systems-130-external-power-and-trim-air) Single-feed heating and all four HOT AIR valve combinations checked on COND. [Systems 131](#systems-131-trim-heating-and-ext-b) Both supplies passed opposing temperature demands separately. Both cabin zones reached 30°C on APU bleed. [Systems 132](#systems-132-startup-and-cockpit-controls) Independent heater events and all four single-supply HOT AIR cases passed. Check mouse operation. [Systems 139C](#systems-139c-powered-start-and-ground-services) Checked opposing demands on APU bleed against COND. [Systems 141](#systems-141-ground-checks) AUTO demand verified for four INIT A entries with engine bleed. |
| C07 | Electrical · 235VU | A339 | 235VU, three batteries, EXT A/B with transfer checks, three ties, ELEC AC/DC, source memos and emergency pump loads. Generator demand includes centre and standby motor feedback. | Four matching edge screws and dimming checked in MSFS. Ground transitions tested, including GPU A to APU to engine generators. [Both external contactor inputs checked offline](#systems-119-integration). Check emergency states and service loads, including automatic X FEED and pump 2 replacement. [Systems 127](#systems-127-ground-regression) Standby motor loads responded. [Systems 128](#systems-128-power-transfer-and-shutdown) Both AC buses stayed powered through flight and the return to Pushback. All three batteries switched off in Cold and Dark. [Systems 129](#systems-129-apu-rundown-and-hot-air) repeated both checks after landing. [Systems 130](#systems-130-external-power-and-trim-air) EXT A and B each carried both buses alone. Split external supply and the transfers to and from the APU passed at D1. EXT B availability was simulated. [Systems 131](#systems-131-trim-heating-and-ext-b) With A unavailable, Power Up selected B and transferred to the APU without a recorded interruption. [Systems 132](#systems-132-startup-and-cockpit-controls) EXT B to APU passed with no sampled interruption. Three batteries off at shutdown. [Systems 141](#systems-141-ground-checks) Continuous AC through ground presets until intentional shutdown. |
| C08 | Fuel · 245VU | A339 | Six tanks with live density, CG transfers, standby feed, ECAM FUEL, independent trim valve feedback, refuelling interlocks and centre transfer monitoring. Crossfeed charges the supplying tank and retains each engine’s own consumption. All nine pump IDs supply motor feedback for electrical loads. | [Systems 119](#systems-119-integration). Each standby pump reached 25 psi while changing NAV systems and stopped when both main pumps on that side returned. [Ground refuelling](#c08-ground-refuelling) and [ECAM indications](#ecam-fuel-during-refuelling) checked. [Stop and restart](#interrupted-refuelling-with-centre-pumps-off-and-on) checked with both centre pumps OFF and ON. [Pressure and valve tests](#c08-pressure-and-valve-feedback) documented. [Systems 100 checks](#systems-100-fuel-integration). [APU supply, trim, GW and CG flight](#systems-104-msfs-checks). Check emergency pumps and confirm the nominal CG curve. [Systems 127](#systems-127-ground-regression) Measured both standby load steps. Centre motors and exact supplies remain open. [Systems 132](#systems-132-startup-and-cockpit-controls) Six targets reached. With the APU running I had to stop service manually. [Systems 133](#systems-133-fuel-cutoff) confirmed automatic two-hose Fast cutoff with and without APU load and an APU-off defuel. [Systems 134](#systems-134-ground-fuel-service) Verified single and dual hose timing, aft APU supply at cutoff and one GSX uplift at EDDF. [Systems 135](#systems-135-fuel-completion) verified the flyPad completion indication through delayed GSX disconnect. Check interrupted service and density variation. [Systems 141](#systems-141-ground-checks) APU-on cutoff verified. [Systems 142](#systems-142-ground-start-fuel-used) Both engine counters now include start fuel. [Systems 143](#systems-143-continuous-flight) Automatic aft and final transfer and both starts checked at CYYT. |
| C09 | Hydraulics · 245VU | A339 | Four engine pumps, three electric pumps, green RAT and ECAM HYD. Green supplies steering and normal braking. Blue supplies alternate and parking braking. [Revised guards and three spring-loaded ON buttons](#systems-106-pack-controls). WHEEL uses both brake circuits per side and highlights one hottest wheel. | Ground engine and pump loss checks. [Day and night colours checked](#reset-banks-and-centre-markings). [Blue recharge and WHEEL](#systems-104-msfs-checks) checked. [All three pumps and WHEEL](#systems-109-parked-checks) checked by command. [Door demand and relocking checked](#systems-110-normal-controls). [Blue cover mouse check inconclusive](#systems-112-flight-checks). Verify physical input, steering, pedal braking and airborne logic. [Systems 127](#systems-127-ground-regression) All three circuits reached 3,000 psi. Check WHEEL release indications in motion. [Systems 139C](#systems-139c-powered-start-and-ground-services) All three electric pumps reached 3,000 psi by simulated input. Guard clicks remain open. |
| C10 | Fire protection · 255VU | A339 | Three fire controls, common engine TEST, independent APU TEST and five agent buttons. A battery-only ground APU test drives local lights independently of the ECAM test. | Shared engine and separate APU TEST inputs recorded during startup. Check each guard, fire isolation, squib supplies and agent discharge. [Systems 127](#systems-127-ground-regression) APU TEST warning absent on batteries and present on AC. Verify the local lamp. |
| C11 | Forward spare centre · survey boundary | Shared | Already part of the C12 pedestal lamp assembly, 265VU. | Count once under C12. No separate plate. |
| C12 | Pedestal light and indications · 265VU | A339 | Retained lighting channel, forward lavatory OCCPD input and cabin connectivity inhibit | Injected occupancy and inhibit inputs tested and reset. Verify power feeds, switch operation, cabin input and any operator-specific disconnect delay. |
| C13 | Aft centre cover · 285VU / 252VU | A339 | Ground power for both FADECs, oxygen timer, interphone override, three leak valves, APU fire shutdown reset, fan reset, towing warning and [two dimmers](#systems-107-overhead-alignment). | 27 ground checks repeated at D1. [Forward cargo fan reset](#right-overhead-and-cargo-protection) verified after cooling. Check direct mouse operation, guard clearance, wiring and in-flight inhibits. |

### Right column

| ID | Section | Layout | Systems | MSFS evidence and next check |
| --- | --- | --- | --- | --- |
| R01 | FO wiper · 212VU | A339 | Metered rain and independent wiper | Both sides tested with engine inhibition. Verify DC isolation and visible effects. |
| R02 | Manual engine start · 212VU | A339 | Animated interlocked guards, moving ON legends, starter air, ignition, fuel, wet and dry motoring, retry and relight. | Wet crank, failed manual, locked rotor, hot restart and two quick relights tested. See the [corrective check](#man-start-and-avail). Verify hardware clicks and the EEC envelope. |
| R03 | Ventilation · 212VU | A339 | Cabin fan feedback, extract modes, ditching priority and AVNCS smoke. | [Ground test](#right-overhead-and-cargo-protection). Check physical input and airflow in flight. |
| R04 | Cargo smoke · 212VU | A339 | Detector voting, SDF test, guarded AGENT buttons, two shared bottles and automatic isolation. | [Ground test](#right-overhead-and-cargo-protection). Verify discharge curves, warning sequencing and audio. |
| R05 | Cargo ventilation · 212VU | A339 | FWD and BULK valves, [centred cooling and temperature knobs](#systems-107-overhead-alignment), heat and 285VU fan trips. | [Ground test](#right-overhead-and-cargo-protection). Check flange clearance in MSFS. [Separate cargo inputs](#systems-108-radios-and-cargo). [Independent door cycles](#systems-109-parked-checks) and [aft closure from the flyPad](#systems-110-normal-controls) checked. Check cold conditions, wiring and thermal calibration. |
| R06 | Flight controls right | A339 | PRIM 2, SEC 2 and PRIM 3. **WIP on PRIM 3.** It uses SEC 3 as a proxy. [Six actuator positions per wing](#systems-109-spoiler-comparison). | Power-up, deselection and recovery passed at D1. [Speedbrakes checked in clean flight and CONF 2](#systems-110-normal-controls). [Separate wing animation inputs](#systems-111-exterior-spoilers) and [FULL](#systems-112-flight-checks). [High-lift angles checked](#systems-113-high-lift). [Load relief and slat lock](#systems-114-load-relief). [Warning and lock checks](#systems-115-flight-checks) and [slat retraction](#systems-116-slat-retraction). Outboard aileron and THS takeover remain supervisory only. [WIP label visible in daylight](#systems-118-crew-heaters). |
| R07 | Forward spare right · now RMP 3 | A339 | Overhead VHF tuning, presets, transfer, display power and [reciprocal SEL](#systems-108-radios-and-cargo). Reciprocal VHF tuning indications checked across all 64 mode and power combinations offline. | [Ground test](#overhead-radio-management). [SEL corrected after 109](#systems-110-normal-controls). HF 1, HF 2, AM and LOAD have no implemented action. Confirm equipment fit. Verify power and physical input. [Systems 126](#systems-123b-through-126-normal-operations) Confirm front panel lamp response in the combined build. |
| R08 | Spare below audio · now ACP 3 | A339 | Third audio station moved from R09. Pilot transfer, station calls, PA and COM warnings. Pilot transfer now follows changes at either pilot panel. VOICE filters the selected receiver independently. | [Original audio tests](#door-video-and-audio-control) and [relocation](#passenger-systems-and-audio). HF and SAT selection signals only. Check physical input and headset output. [Systems 127](#systems-127-ground-regression) Observer routing changed and restored. Check receiver audio through transfer. |
| R09 | Audio control · now PAX SYS 272VU | A339 | Passenger systems power, seat and outlet cutoffs, 265VU wireless interlock. | [Ground test](#passenger-systems-and-audio). Verify operator fit, actual feeds and airborne transitions. |
| R10 | Aft spare right · CVR test | A339 | TEST and ERASE with headset and boomset fittings below the right reset bank on the reference aircraft. | Both ECAM faults, CVR test, short and long erase, and airborne inhibit tested. Verify headset audio and direct clicks. |
| R11 | Data loading · 540VU | A339 | DLSU switch, screen, PREV, NEXT, SEL and simulated target selection. Static portable loader socket. | [Test record](#data-loading-selector). Confirm exact fit, list, wiring and ground logic. No data transfer. |
| R12 | FO reading light · 262VU | Shared | Lamp and rheostat moved to 252VU. | Space reused for the right bank at R13. |
| R13 | Spare above reading light · 262VU | A339 | Right reset bank. CPC 2, CIDS 2, VENT lanes 1 and 2 and SDF 2 affect pressure, calls, cargo ventilation and smoke detection. PSCU 2 feeds door monitoring. | See [tests and limitations](#reset-banks-and-centre-markings). Confirm remaining assignments and computer interfaces. |
| R14 | Aft right cover · 262VU | Shared | Upper part of the right bank below R11. | Count once under R13. |
| R15 | Aft right filler · spacer above 540VU | Void | Plain strip between the data loading selector and twin fittings. | Photographed on 3B-NBV. Exact depth is provisional. |
| R16 | APU and FADEC maintenance · twin fittings | A339 | One passive face with two round fittings and an INOP label. APU and FADEC maintenance controls are on 285VU. | [Reference and limitations](#door-monitoring-and-aft-panels). Verify function and position before connecting either fitting. |
| R17 | Hydraulic maintenance · shared with R16 | Shared | Common plate. Hydraulic maintenance moved to 285VU. | No separate switch panel here. |
| R18 | Oxygen and services · shared with R16 | Shared | Common plate. The oxygen timer and service interphone moved to 285VU. | Upper fitting follows the neo illustration. |
| R19 | Headset · shared with R16 | Shared | Rear of the common plate. The headset and boomset sockets are at R10. | Confirm the aft edge and upper fitting. |

## Former structural positions

Historical allocation before 261VU and 262VU. The register above gives the current status.

![Allocation of the 15 former structural positions](Aft78-Allocation.svg)

The survey identified empty space on the inherited model. Panel sizes and boundaries differ on the A330. Each replacement assigns that space to an installation. The original survey coordinates only approximate the Airbus panel boundaries. Shared rows and voids have no separate systems task.

| Decision | Positions | Evidence |
| --- | --- | --- |
| Retain blanking | L13 | The [TAP A330neo photograph](https://www.wp.maufox.net/a330neo/) shows two blank faces directly aft of the ELT. The [neo drawing](https://www.flightvectors.com/resources/A330-NEO-Cockpit-Poster-50.jpg) agrees. This is specific to the illustrated fit. |
| Count with the adjacent assembly | C11, L20 | C11 is occupied by the 265VU installation. The neo drawing shows a continuous rear left boundary, with no second panel behind the rear service plate. |
| Revised CVR face | R10 | The TAP photograph shows CVR ERASE and TEST beside the two jacks under the right reset bank. The [A330 panel training reference](https://www.scribd.com/document/1024584001/Ata00-Ata80-Cockpit-Panel) identifies the test panel with 262VU and the ground control with 211VU. |
| Stack revisions | L09, L12 and R07–R09 revised | The photographed order establishes the flight controls, ADIRS, door backup and ELT on the left and the radio, audio and passenger systems on the right. |
| Revised centre face | C13 | 285VU and 252VU are installed. Rear access details remain provisional. |
| Aft faces assigned | L14–L19 and R13–R19 | The [component index](https://www.scribd.com/document/836411570/A330-Panels-Racks) identifies 261VU and 262VU as reset panels and 285VU as maintenance. The [Cebu FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) lists S33743 and overhead reset functions. Rear equipment placement outside the TAP crop follows the neo drawing provisionally. Fitting identities and exact operator options still need aircraft-specific evidence. |

The two reset arrays are separate from the main circuit-breaker installation in the electronics bay. C13 now carries the supplementary lamps formerly on L15 and R12. [A330 lighting training, ATA 33](https://www.scribd.com/document/675269954/Ata-33-Lights) identifies the paired lights as 252VU and the pedestal lamp as 265VU. The Cebu FCOM modification list includes S19224 for 252VU and 272VU, and S33743 for changes to 265VU and 285VU on the neo. The rear cover, 272VU options and exact data-loader fit still require aircraft-specific photographs.

## Progress

The goal is to replace inherited A320 behaviour with A330-941 systems, panel by panel. Each change should connect the cockpit control to the simulated system and show the result on ECAM. This branch brings the changes together for feedback and testing. Individual changes will be proposed separately.

| Area | Implemented on this branch | Verification still needed |
| --- | --- | --- |
| [Overhead radio management](#overhead-radio-management) | Third station for VHF and a dedicated instrument view. | HF, LOAD, wiring and cross-panel indications. |
| [Passenger systems and audio](#passenger-systems-and-audio) | Single 272VU switch and relocated ACP 3. | Verify slats, roll inhibition and installation options. |
| [Left overhead and inner tank split](#left-overhead-and-inner-tank-split) | Guarded demand and modeled valve feedback. FLT CTL and ELT moved. | Partition now follows SHUT feedback. Confirm tank geometry, wiring and travel time. |
| [Data loading selector](#data-loading-selector) | 540VU menu and local target selection. | Verify aircraft fit and power supply. Actual loading is outside this simulation. |
| [Door monitoring and aft panels](#door-monitoring-and-aft-panels) | 281VU and two PSCU resets. Door states feed DOOR/OXY, the warning display and ground pressure protection. | Check wiring, exact alert inhibits, native cargo separation and operator fit. |
| [Door status and emergency locator](#door-status-and-emergency-locator) | L17 and L12 (originally L18), individual fault indications, pedestal FAULT and simulated ELT. | Hardware timing and aircraft effectivity. |
| [Door video and audio](#door-video-and-audio-control) | L11 and R08 (originally R09), lower ECAM video selection, ACP3 transfer and COM alerts. | Real camera imagery, headset separation, sound and operator-specific wiring. |
| [ADIRS](#l10-adirs) | 221VU, fast realignment, IR and ADR isolation, ON BAT, NAV alerts and IRS MONITOR heading input. | In-flight validation and effectivity-specific electrical diagrams. |
| [L05–L07](#gpws-emergency-electrical-and-evacuation) | GPWS inputs, emergency generation, landing recovery, evacuation and Korry lighting. | Check the complete airborne sequence and cabin audio. |
| Forward overhead and electrical | Rescaled panels, 235VU controls, electrical circuits and ECAM pages. [Draft #164](https://github.com/headwindsim/aircraft/pull/164) covers the first step. | Check remaining power transitions and ground service loads. |
| APU and overhead controls | Separate APU controller and inlet actuator supplies, transfer and cooldown timing, wipers, rain repellent, lighting and probe/window heat logic. | Exercise abnormal power states and cockpit interactions in flight. |
| [R03, R05 and R04](#right-overhead-and-cargo-protection) | Avionics extraction, cabin fans, cargo conditioning, detection and extinguishing. CAB PRESS, COND and E/WD indications. | Verify aircraft-specific wiring, thermal performance, smoke test timing and direct cockpit interaction. |
| [Side reset banks](#reset-banks-and-centre-markings) | 261VU and 262VU with 47 selectable switches. Two CPCs, two CIDS channels, AEVC, two VENT lanes, two SDF and two PSCU inputs are connected. | Validate the operator layout and connect and test the other 36 computer interfaces. |
| [C13 maintenance and reading lights](#c13-maintenance-and-reading-lights) | 285VU controls and 252VU lighting with independent dimmers. | Check auxiliary power feeds and reset operation in flight. |
| [Calls, oxygen and recorders](#calls-oxygen-and-recorders) | 211VU, right CVR panel, DOOR/OXY and recorder faults. | Confirm aircraft-specific wiring, mask demand and cabin audio. |
| [R02 manual start and relight](#r02-manual-start-and-relight) | Starter air, two igniters per engine, downstream fuel control, start fault messages, ENG and AVAIL indications. [Earlier work on ignition and panel numbers](#engine-start-ignition-and-panel-references). | See the latest R02 checks above the original trace. The full automatic windmill schedule remains unverified. |
| [Centre overhead and startup](#centre-overhead-and-startup) | 255VU engine and APU fire controls, 265VU cabin controls and [normal taxi preset from cold and dark](Taxi-Profile.svg) tested with GPU A. | Confirm aft equipment, wireless timing, fire protection failure cases and alternate power starts. |
| C05 pressure and C06 air | Two outflow valves, pack flow, automatic and manual bleed controls, ECAM PRESS and BLEED. | Validate high-altitude and long-flight behaviour in MSFS, decay timing and circuit assignments. |
| C08 fuel | Six tanks, automatic and manual transfers, standby feed, [emergency and APU supply, CG and ECAM](#systems-101-fuel-supply). | See [Systems 100](#systems-100-fuel-integration) for two flight profiles and ground fault checks. [FlyPad and FUEL checked in 104](#systems-104-msfs-checks). Recheck the new chart, full FMS route and emergency power. [Systems 133](#systems-133-fuel-cutoff) confirmed automatic two-hose Fast cutoff with and without APU load and an APU-off defuel. [Systems 134](#systems-134-ground-fuel-service) Verified single and dual hose timing, aft APU supply at cutoff and one GSX uplift at EDDF. [Systems 135](#systems-135-fuel-completion) verified the flyPad completion indication through delayed GSX disconnect. Check interrupted service and density variation. |
| C09 hydraulics | Four engine pumps, three electric pumps, green RAT supply, HYD and [braking and steering](#systems-102-emergency-power-and-brakes). | Check guards and direct mouse operation, then test failures and recovery. |
| Ground refuelling | Adapted earlier GSX work related to [#162](https://github.com/headwindsim/aircraft/pull/162) with six-tank pressure refuelling, selectable flow and a volume-scaled flyPad diagram with a single tail trim tank. | Reconcile GSX service with #162. Check the trim schedule and the assumed single-hose rate against aircraft data. |

### Systems 143 continuous flight

I tested [the unchanged Systems 142 aircraft](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/c9be1ba6da2b6896c37149e41ee3d59670e6e8b8) in MSFS 2024 at CYYT runway 10 with normal preset timing and 1× simulation. I repeated cold setup after an exterior camera change ended the preliminary recording. One continuous trace then covered all 19 phases through the second setup and both engine restarts. The longest sample gap was 0.36 s.

| Check | Observation |
| --- | --- |
| Doors | Six individual closed/open/closed cycles agreed with the stable door bits. I saw the forward-left boarding door and aft-right service door open and close from outside. Both cycled again during turnaround. |
| Flight | 55 min 23 s airborne, including 425 s of continuous clean level flight on engine bleed at FL270. Gear down and FULL at touchdown. Both AC buses stayed supplied until commanded shutdown. |
| Automatic trim transfer | Aft transfer began at 25,502 ft and final forward transfer at 24,500 ft on descent. Trim fuel moved from about 494 to 1,345 to 150 US gal. Flow and tank changes agreed in both directions. Native CG moved from 28.32% to 34.03% to 26.18% MAC. |
| Fuel accounting | Between the first and last airborne samples above 100 ft AGL, the counters recorded 4,950.27 kg and the six-tank difference was 0.062 kg greater. From completion of the first taxi preset to electrical shutdown, the peak discrepancy was 0.264 kg and the end discrepancy was under 0.002 kg. |
| Turnaround | APU takeover, both engines stopped, cold shutdown, full alignment and both engines restarted. The counters held 2,603.13 and 2,610.26 kg through shutdown. Each reset once at its own start and counted fuel before Running. Both generators returned to 115 V. |

This runway exercise covered low-speed movement and a stationary turnaround. Stand taxi, commercial servicing, destination-time transfer and a full FMS route remain separate checks. At 3,000 ft after descent the generic MSFS pressure differential read −1.23 psi while both CPC words feeding ECAM indicated +1.35 psi. Both controllers returned to zero on the ground. I have not established the cause or verified the rendered PRESS page. I will repeat the affected checks after model integration.

### Systems 142 ground start fuel used

I changed [the FADEC fuel-used counter](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/c9be1ba6da2b6896c37149e41ee3d59670e6e8b8) to reset once when each engine enters a ground start. Repeated resets during start had erased fuel already counted. Fuel flow, tank debits and APU consumption are unchanged. I used the Fuel Used Indication section of Cebu Pacific FCOM DSC-70-90-40.

I compared the recorded 139E run with Systems 142 at Frankfurt D1 in MSFS 2024 at 1× with Fast loading off. Both used the same 32,383 kg request, zero passengers and completed refuelling before engine start. The table covers the sample before Ready for Taxi through preset completion.

| Measurement in kg | 139E | 142 |
|---|---:|---:|
| Fuel onboard at start | 32,379.250 | 32,371.445 |
| Tank loss | 40.004 | 39.751 |
| Engine 1 + engine 2 + APU counters | 30.571 | 39.761 |
| Absolute discrepancy at completion | 9.433 | 0.009 |
| Peak absolute discrepancy | 9.446 | 0.050 |

In 142 the counters accumulated 4.524 and 4.733 kg before the engines reached Running. Both generators reached 115 V. Over the next 30 seconds the absolute end discrepancy was 0.002 kg. The earlier 141 summary used a different time window. This comparison checks accounting within each run. A continuous flight and turnaround remain open.

### Systems 141 ground checks

I tested [139E](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/1faf4c6d718187cadc1756f453394a323f604c5e) on main 261230-2213 (ac675cc0) plus #156 at Frankfurt D1 in MSFS 2024 at 1× with Fast loading off. Ready for Pushback, Ready for Taxi and Cold and Dark completed. AC stayed available from initial connection until deliberate shutdown.

The flyPad now distinguishes both mid doors. I cycled the four passenger doors available there and both cargo doors. The two additional exterior points still need direct tests. I adapted the visual spoiler mapping and checked the angles offline. In-flight appearance remains open.

With both packs in AUTO on engine bleed, INIT A entries of 0, 150, 240 and 300 passengers produced 80%, 90%, 96% and 100% demand. Clearing the entry restored 80% with the empty manifest.

Automatic refuelling stopped near 32,383 kg with the APU running. Across engine start, total fuel fell by 32.991 kg while consumption counters recorded 23.554 kg. The six tanks agreed with the total within 0.007 kg. I will compare the start counters with the control. The continuous flight and turnaround remain pending.

### Systems 139C Powered start and ground services

I tested [139C](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/89a3b6a466d3ecd50a68408d4a7f155f2bd1c3cd) at EDDF D1 in MSFS 2024 at 1×. The preset now checks that fuel has reached the APU before requesting START. The earlier Fast Powered stall did not recur. Both flyPad Powered runs completed without intervention. Fast took 20.2 seconds and normal loading took 83.9 seconds. Both recorded a single START after fuel became available. AC remained available from external power connection through APU takeover.

The flyPad Services changes restore controls after movement, use the mid-right door for catering and prevent stale callbacks after leaving the page. I checked cancellation and return logic with simulated feedback. In MSFS the two right-side controls operated separate doors despite both reading “Door Fwd”. Catering followed the mid-right door and the controls recovered on return. Both cargo doors opened and relocked together. The duplicate label, vehicle arrival and movement checks remain open. Each HOT AIR supply ran alone for ten minutes with opposing temperature demands and no fault. Temperatures were still changing at the end.

I also checked all three electric hydraulic pumps by simulator input. Each reached 3,000 psi. Direct mouse operation of the guard and ECAM controls remains open. These parked checks do not qualify the continuous flight.

### Systems 135 fuel completion

I tested [Systems 135](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/1815121e18b154b3f61dff618f152ac5ac0a5d2a) in MSFS 2024 at Frankfurt D1 at 1×. The flyPad remembers a completed service after the valves close, even as the APU burns fuel. A normal completion lasts about 30 seconds. When the same active GSX service stays connected longer, the indication stays until disconnect. This affects the display only.

- I cancelled an uplift at 12,154 kg, resumed to 23,450 kg and verified that reopening Fuel retained Completed until expiry.
- With the APU running, GSX delivery stopped at 34,616 kg. The flyPad showed Completed and zero minutes after the usual timeout. The hose stayed connected another 63.3 seconds from cutoff. Across 651 samples the valves stayed closed. Fuel fell 2.935 kg, consistent with the 2.936 kg integrated APU flow.
- A manual top-up worked after disconnect. Editing the target cleared the indication. Defuelling then stopped at 27,916 kg.
- The Fast Powered preset stalled at APU START before the fuel path was available. I cancelled the preset and started the APU separately. A corrected start sequence still needs a live check. Interrupted GSX service, repeated truck requests and in-flight transfers remain open.

### Systems 134 ground fuel service

**Systems 134 test baseline** — [Systems 134](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/8189e1f663dacbadbe56d2ecf98879d1b369a16b) uses [main 261230-1756 (b376081c)](https://github.com/headwindsim/aircraft/commit/b376081caadd747538576a6c171d4017ee03336f), which includes [#171](https://github.com/headwindsim/aircraft/pull/171), plus [#156](https://github.com/headwindsim/aircraft/pull/156) and FlyByWire 85fe7495.

I extended the left tank cutoff check to the initial ground supply through the pipe with the aft APU pump running. The check still requires a final write to the same target and a measured draw. It excludes trim feed. A timed GSX delivery stops on loss of the hose connection or sync. The flyPad preserves the previous targets on invalid input and accepts an explicit zero.

The six-tank weight and balance calculation now uses the simulator's kilograms per US gallon. It keeps the last valid density through missing samples and uses the prior constant until the first valid reading. Tank capacities, moment arms and the estimated loading curve are unchanged.

The build passed 27 Rust and 90 Vitest tests. Offline checks covered 110,250 allocations at three densities, 120 uplifts, 120 returns, 72 mixed and interrupted service cases, and 24 SimBrief unit conversions. With a simulated 55 US gal/h draw and 150 ms updates, the previous controller repeated the final write 198–199 times in 30 seconds. All 12 new cases stopped in 0.30–0.45 seconds without repeats. These write counts come from the test harness.

I tested at EDDF D1 in MSFS 2024 1.9.37.0 at 1× with the parking brake set, engines off, normal aircraft preset timing and a live APU. The flyPad Fast and Real settings below refer to fuel service.

| Test | Target | Time to automatic stop |
| --- | ---: | ---: |
| Fast, one hose, aft pump supplying the APU through the pipe at cutoff | 14,516 kg | 51.58 s |
| Real, one hose, uplift / return | 17,866 / 14,516 kg | 119.59 / 119.17 s |
| Real, two hoses, uplift / return | 17,866 / 14,516 kg | 59.84 / 59.85 s |
| GSX, Fast, two hoses selected on the flyPad | 35,733 kg | 75.77 s |

The five manual services ended within 0.02 kg of the selected quantities. The measured two-to-one hose rate ratios were 1.998 for uplift and 2.004 for return, calculated from tank changes with APU draw accounted for. GSX connected the hose and the aircraft began service 0.56 s later. It stopped at 35,732.986 kg with 590.87 kg in the trim tank. The hose disconnected 7.22 s later. All six runs kept the refuel valves closed over the following 30 s as the APU consumed approximately 1.39 kg. GSX reported service completed and returned to available.

After the GSX run, ECAM FUEL showed 35,720 kg on board and 590 kg in the trim tank. The status strip showed 162,700 kg and 27.4% MAC. The separate diagram GW and CG fields stayed dashed without valid MCDU zero-fuel data. Across six stops, settled median differences between the model and an independent tank calculation stayed below 0.004 kg for fuel mass and 0.003 percentage points for CG. Native MSFS gross weight was about 1.18 kg higher and native CG about 0.025 percentage points lower than the independent calculation.

**Still open** — The flyPad can show “Ready to Start” again after cutoff as the APU draws fuel. The ground runs used one live density. Other densities, interrupted delivery and malformed inputs have offline coverage only. The single-hose rate and trim loading schedule need aircraft data. I still need to reconcile native CG, check integration with the separate fuel and GSX proposals, and repeat the continuous flight on the candidate.

### Systems 133 fuel cutoff

**Systems 133 test baseline** — [Systems 133](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/cebb967f456c11c1accfe35c150cf44c16faaf24) uses [main 261230-1756 (b376081c)](https://github.com/headwindsim/aircraft/commit/b376081caadd747538576a6c171d4017ee03336f), which includes [#171](https://github.com/headwindsim/aircraft/pull/171), plus [#156](https://github.com/headwindsim/aircraft/pull/156) and FlyByWire 85fe7495. This control has the same source tree as the Systems 132 control.

In Systems 132 at Frankfurt D1, the flyPad kept the service active for 96.84 seconds after reaching 35,733 kg. The APU was drawing about 55 US gal/h. At that rate the APU uses 0.0023 US gal between 150 ms updates, more than the controller's 0.001 US gal tolerance. The tank readings showed repeated increases.

I changed the check immediately after the final left main tank write. With the same target, forward APU supply and measured flow, it accepts a shortfall up to one update of consumption plus rounding, capped at 0.01 US gal. The other five tanks, excess fuel, valve feedback and safety interlocks keep their existing checks. This is a simulator timing correction. It does not change APU consumption or refuelling rates.

The build passed, along with 74 instrument tests and 24 Rust tests. In a simulated 150 ms loop at 55 US gal/h, the old controller repeated the left tank write 667 times in 100.05 s. The revised controller stopped at the next update with no repeat. I also ran 120 fill and 120 defuel cases with simulated tank and valve readbacks.

At EDDF D1 in MSFS 2024 1.9.37.0, I used the flyPad at 1× with Fast two-hose fuel service, engines stopped and parking brake set. Aircraft preset Fast loading was off. The external-power fill from 9,999 kg stopped at 35,733 kg after 91.94 s. Defuelling to 10,050 kg stopped after 91.68 s. With the APU running at 55 US gal/h, the fill from 10,048 kg to 35,733 kg stopped after 91.61 s. The first inactive samples were 0.21 s and 0.08 s after the respective fills first came within 0.01 US gal on all six tanks. Both valve command and position cleared. Over the next 30 s, total fuel stayed level with the APU off and fell 1.39 kg with it on, with no reopening or left tank gain after either fill.

The APU was on forward supply at cutoff. The live recording measures tank and valve changes, not individual writes or hose flow. An early cutoff during aft supply, single-hose service, Real speed and GSX still need live checks.

### Systems 132 startup and cockpit controls

**30 December 2026 · Frankfurt D1** · [Systems 132](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/256f5b0dabb0fed2351a27358e7f9880f48dcd24)

**Systems 132 test baseline** — [Systems 132](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/256f5b0dabb0fed2351a27358e7f9880f48dcd24) uses [main 261230-1229 (f4bfb85b)](https://github.com/headwindsim/aircraft/commit/f4bfb85b27bb8cbdc6f46857634c9bc326dfaf50) and FlyByWire 85fe7495, with only [#156](https://github.com/headwindsim/aircraft/pull/156) and [#171](https://github.com/headwindsim/aircraft/pull/171) as startup fixes before the Systems changes. Earlier results apply to the versions tested.

I resolved three conflicts against the evaluation control. I used the upstream NAV & LOGO event mapping and retained both crew heater bindings. I combined the #156 battery checks with the A330's APU battery, two external sources, generator contactor checks and shutdown sequence. Two upstream indentation changes overlapped the flyPad fuel calculation. I kept the six-tank allocation including trim. The ACARS fix from #171 is unchanged.

The build passed 24 Rust and 64 Vitest tests. I checked 110,250 fuel allocations at three densities, the electrical source and transfer combinations and the packaged hosts against the control. After #171 merged, main 261230-1756 (b376081c) with #156 alone produced the same control tree. The MSFS run used the original pinned build throughout.

I tested in MSFS 2024 1.9.37.0 at 1× with Fast loading off. I requested Powered and Cold & Dark through the preset interface via SimConnect. I selected Ready for Pushback on the flyPad after power-up and normal alignment. This was a parked test.

- With only EXT B available, the preset picked up both AC buses and DC ESS, then transferred to the APU generator and opened the B contactor. ECAM ELEC AC showed the APU supplying both sides. All 3,256 samples over 909 seconds showed power through to Cold & Dark selection. The largest sample gap was 0.53 s. The APU ran down to zero, its intake closed and all three batteries switched off.
- Registered cockpit input events selected NAV 1 (lights 1–3), NAV 2 (4–6) and OFF (none). LOGO followed both nonzero selections on the ground. Each C06 heater independently drew 0/100/200 W at OFF/LO/HI while the other stayed off.
- Either HOT AIR supply supported opposite cockpit and cabin demands in both directions. The cross valve opened. All four cases maintained the requested heating and cooling directions over the final ten seconds. Both off removed trim and bypass flow. I checked ECAM COND and saw no HOT AIR fault.
- **Open fuel finding.** Using two hoses and Fast refuelling, the flyPad showed 35,733 kg with 14,641 kg in each inner, 2,930 kg in each outer, 591 kg in trim and zero in the centre. ECAM FUEL showed 35,740 kg FOB and 590 kg in trim. For 96.8 s all six readings were within 0.003 US gal per tank of their targets, but refuelling remained active until I pressed Stop. The APU was running. The left inner tank repeatedly exceeded the controller's 0.001 US gal stop tolerance. The controller is unchanged from Systems 131.

Next I will compare automatic cutoff with the APU on and off and check the tolerance against simulator readback timing. Physical mouse operation of NAV & LOGO and both heater selectors remains unverified. This run did not cover GSX refuelling or flight.

### Systems 131 trim heating and EXT B

**30 December 2026 · MSFS 2024 1.9.37.0 · Frankfurt D1** · [Systems 131](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/a61bbf7bcdaf423b7702e287316dd510440e770b) on main 261229-1646 (00c4cfc6) / FlyByWire 161f0823.

The Cebu Pacific A330 FCOM (DSC-21-10-30, pp. 3–4/6) describes how both packs serve the lowest demand and trim air warms individual zones. In Systems 130 the forward and aft outlets each received 2.2 times the cockpit's cold flow, with roughly equal trim flow at full valve travel. All three could fall short of the measured zone temperature.

Systems 131 sizes the effective pneumatic volume of each trim path in proportion to its mixer flow. Valve travel, source pressure, duct demand and feedback still determine delivered heat. The volumes are simulator calibration values. The FCOM does not give dimensions for these valves. The cabin still uses two aggregate zones.

**ECAM COND** — Each supply opened the cross valve when operating alone. The table shows median duct temperatures over the last ten seconds of each selection, in °C. These are supply temperatures, distinct from the cockpit and cabin sensor readings.

| HOT AIR | Cockpit / cabin selected | Cockpit duct | Forward duct | Aft duct |
| --- | --- | ---: | ---: | ---: |
| 1 only | 30 / 18 | 33.1 | 12.1 | 12.1 |
| 1 only | 18 / 30 | 13.1 | 39.4 | 39.2 |
| 2 only | 18 / 30 | 14.0 | 38.1 | 37.9 |
| 2 only | 30 / 18 | 39.3 | 9.0 | 9.0 |

Each hot duct was warmer than the measured zone and each cold duct was cooler throughout its final ten seconds. With the cabin selection held at 30°C through the change from HOT AIR 1 to 2, the forward and aft zones rose from about 21°C to 30°C. Closing both supplies stopped all trim and restrictor flow. The three ducts then matched mixer temperature. No COND HOT AIR FAULT was recorded.

**EXT B only** — With both engines, batteries and APU off, I made only EXT B available through SimConnect. Power Up selected B without intervention. ELEC AC showed B feeding both sides at 115 V and 400 Hz. AC 1, AC 2 and DC ESS were powered in all 290 samples from pickup through preset completion, with at most 0.304 s between samples. The APU contactor closed and the B contactor opened. A remained unavailable.

**Limits** — The engine-off test used APU bleed at 15°C ambient. The internal duct demand reached 50°C with both cabin trim valves fully open. With one supply, the cabin ducts stayed below that demand at full valve travel. The cabin still reached the selected temperature during the sustained heating check. This test did not cover the full stabilisation period in DSC-21-10-30 p. 4/6, long-term overshoot, engine bleed at altitude, direct mouse operation or ground-service cart handling.

### Systems 130 external power and trim air

**30 December 2026 · MSFS 2024 1.9.37.0 · Frankfurt D1** · [Systems 130](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/435d72696d0b74806fbdd0cd115d8d1489869d88) · Headwind 00c4cfc6 · FlyByWire 161f0823

In MSFS at Frankfurt D1, both AC buses and DC ESS stayed powered across the external power and APU transfers. Either HOT AIR supply heated the cockpit and both cabin ducts. Opposite temperature extremes exposed a limit in the available heating.

**Electrical logic** — Power Up checks the EXT A contactor when deciding whether it needs B. Ready for Pushback checks for a generator supply path to both buses before releasing external power, then checks the external contactors and AC 1, AC 2 and DC ESS. The test records the electrical model's own contactors and ties.

**Air conditioning** — Separate bleed supplies now feed the two manifolds. When only one hot-air valve opens, the cross valve lets it supply both manifolds unless inhibited. The cockpit receives regulated air from manifold 2 and restricted air from manifold 1. The three-zone model groups forward and aft cabin demand on manifolds 1 and 2 respectively. The simulated restrictor contribution is pressure-dependent and capped at 1% of conditioned cockpit flow. That cap and the zone grouping are modelling choices pending calibration.

**Reference** — Cebu Pacific A330 FCOM, DSC-24-20 pp. 5–6/24, DSC-21-10-20 p. 5/6 and DSC-21-10-50 pp. 14–15/18.

**EDDF D1, parked, engines off** — I ran Power Up, Ready for Pushback and Cold and Dark at normal speed. MSFS supplied EXT A availability. I set the second availability input for EXT B and restored it after shutdown. The test used guarded simulator inputs for the presets, switches and selectors. I inspected the rendered ELEC AC and COND pages. This did not test a second ground vehicle or mouse operation.

| Electrical change | What I observed |
| --- | --- |
| Power Up | EXT A supplied both buses. When the APU generator came online, ELEC AC showed the APU on AC 1 and A on AC 2. Selecting B left its contactor open. |
| Ready for Pushback | With the APU already online the preset deselected B, then A. The APU took both buses. Both external sources remained available. |
| Back to external power | B waited while the APU carried both buses. A picked up AC 2. After APU generator release, ELEC AC showed B on AC 1 and A on AC 2, each at 115 V and 400 Hz. Either unit alone supplied both buses through the tie. |
| Continuity and shutdown | AC 1, AC 2 and DC ESS stayed powered for 2,215 consecutive samples over 618.01 s. The largest sample interval was 0.509 s. Shorter interruptions cannot be excluded. Cold and Dark opened both external contactors and finished with all three batteries off and APU speed zero. |

**Trim heat on APU bleed** — The two valves opened after the pack-start delay. With either supply selected alone, COND showed that valve and the cross valve open, the deselected valve closed in amber and both manifold lines green. With both supplies selected the cross valve closed. With both off the manifold lines turned amber and all three trim flows and the restricted flow fell to zero. Neither a HOT AIR caution nor a valve fault flag appeared.

Temperatures below are medians over the last five seconds of each selection, in °C. These are transient simulator readings. The other selector was centred for each warm demand.

| Supply | Demand | Mixer | Cockpit duct | FWD duct | AFT duct |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 alone | Cabin warm | 20.61 | 21.77 | 24.55 | 24.55 |
| 2 alone | Cabin warm | 21.74 | 22.22 | 25.34 | 25.34 |
| 2 alone | Cockpit warm | 27.45 | 33.36 | 30.48 | 30.48 |
| 1 alone | Cockpit warm | 29.30 | 36.22 | 32.54 | 32.55 |
| Neither | Cockpit warm | 30.37 | 30.37 | 30.37 | 30.37 |

**Remaining limit** — With supply 1 alone and the cockpit fully cold, both cabin trim valves reached 100% but their ducts only reached about 16.6 °C against 12.0 °C mixed air and a cabin near 21 °C. At the opposite extremes the cockpit duct was 22.3 °C with the cockpit near 24 °C. Verify the available flow, pressure and pack demand before tuning. This run establishes routing and heating response. It does not establish steady-state performance, flight behaviour or a calibrated restrictor.

### Systems 129 APU rundown and hot air

**30 December 2026 · MSFS 2024 1.9.37.0 · CYYT runway 10** · [Systems 129](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/dab9590e63582128073a9d68f2871138237dfe9f) · Headwind 00c4cfc6 · FlyByWire 161f0823

Cold and Dark waited for zero APU speed on both stops. A restart 5.8 seconds after the first preset finished succeeded, and the continuous CYYT circuit passed all 16 checks without an APU fault or COND HOT AIR FAULT.

**APU** — In 128C, Cold and Dark finished with the rotor still at 34.9% on one stop. A new preset could ask for a start while the turbine was still coasting. Cold and Dark now waits for measured N to reach zero. This is a preset safeguard. It adds no fixed delay or restriction to the cockpit switches. The controller checks fuel pressure during start, operation and powered cooldown. Once the turbine enters rundown, loss of fuel pressure after cutoff no longer creates a new low-pressure fault.

**HOT AIR** — In 128C the cockpit duct briefly read 190.6 °C after AC power disappeared. Both hot-air feeds were closed. The protection logic now requires a powered controller and delivered pack air to initiate a new overheat trip. A loss of supply cannot clear an existing trip. Each controller now compares its valve with the command sent to that valve. The COND label follows the pack flow-control valve. The symbol follows hot-air valve feedback and changes colour with selection, supply, fault or disagreement.

**Reference** — Cebu Pacific A330 FCOM, DSC-49-20 p. 2/6 and DSC-21-10-50 pp. 9/18 and 14/18. The simulation retains the 15-second transfer period and additional 85-second cooling period when applicable. The existing duct trip at 88 °C and recovery below 70 °C with the associated switch OFF remain in place. The timing allowances for valve travel come from the inherited simulator controller.

| MSFS check | Observed result |
| --- | --- |
| First shutdown | Both AC buses lost power as intended 15.02 s after MASTER OFF. Rotor speed reached zero another 49.00 s later. Cold and Dark finished 0.54 s after zero. |
| Earliest restart tested | Ready for Pushback began 5.82 s after Cold and Dark finished. AVAIL was first sampled at 95.57% N. The generator supplied 115 V and both buses came online. |
| Independent ground selections | HOT AIR 1 closed in 3.05 s and HOT AIR 2 in 2.78 s. Each remained closed for more than 38 s while the opposite valve stayed open. Both recovered on reselection. |
| Continuous circuit | Battery power, APU, both engine starts, short taxi, takeoff, climb to about 3,000 ft, level flight, descent, approach, touchdown, taxi in and shutdown passed in order. Both packs delivered air throughout 866 s airborne. No loss of either AC bus was sampled between initial power and commanded shutdown. |
| After landing | With no external power, the APU generator contactor closed 0.83 s before the second engine was switched off. Both buses stayed powered. The second shutdown took 15.04 s to AC loss and another 49.11 s to zero N. All three batteries stayed off through the final 60 s check. |

The trace contains 8,666 samples. No APU fault or E/WD 216329001 appeared. The highest sampled duct temperature was 34.4 °C. These were guarded SimConnect preset and switch commands. The runway circuit ran at 1× outside the parked alignment wait, with no repositioning. It did not cover a full gate-to-gate route or mouse interaction.

**Offline checks** — 2,048 preset combinations, 20 Rust tests and 64 Vitest cases passed. The packaged COND and warning logic each passed 64 combinations. The offline checks included the spurious unpowered temperature sample. No failure was injected in MSFS.

**At Systems 129** — The rendered COND page and external handover were still to be checked. See [Systems 130](#systems-130-external-power-and-trim-air). The inherited three-zone mixer still uses a shared downstream path. Separate valve feedback alone cannot establish that either feed heats each zone correctly.

### Systems 128 power transfer and shutdown

**30 December 2026 · MSFS 2024 1.9.37.0 · CYYT runway 10** · [Systems 128C](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/0d6ccf4be21d3955e97b2b8253728d238d4a94d7) · Headwind 00c4cfc6 · FlyByWire 161f0823

Both AC buses stayed powered during the return to Ready for Pushback without external power. Cold and Dark switched off all three batteries unaided. The continuous CYYT circuit passed all 16 phase checks. The follow-up in [Systems 129](#systems-129-apu-rundown-and-hot-air) covers the restart risk.

The return to Ready for Pushback used to stop both engines before the APU could supply the aircraft. With an engine generator connected, the preset now starts the APU and waits for AVAIL, more than 110 V, APU GEN selected and BUS TIE in AUTO. After engine 1 shuts down, it checks the APU contactor and both AC buses before removing the remaining engine supply. A cold start skips that transfer when neither engine generator is connected.

Cold and Dark now confirms APU BLEED and MASTER are off, waits for both AC buses to switch off and verifies APU BAT, BAT 2 and BAT 1 in order. Each switch command is repeated only if the corresponding readback still shows ON or AUTO. These changes are confined to the preset XML.

**How the fix was verified** · SimConnect requested the standard presets with expedited mode off. The aircraft used the compiled Systems 128 modules. Only the preset XML changed between runs. I did not test flyPad touch input or transfers with external power connected.

**[128B circuit](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/12eabe8769ea0c348d83bdd953f0a3245512dd51)** · The first transfer without a GPU kept both AC buses powered in 1,150 of 1,150 samples. The first Cold and Dark run switched off all three batteries. From cold, I restarted both engines and flew a 3,000 ft right circuit at CYYT. AC power was present in all 5,648 samples over 29 minutes of simulator time from APU connection until the command for Cold and Dark. On the second transfer the APU contactor closed as GEN 1 disconnected. The second master went off 1.12 s later. Neither transfer reproduced the 63.4 s gap at EDDF. Sampling cannot rule out a transient between readings.

**Assisted shutdown in 128B** · On the return from that flight, Cold and Dark reached the AC-off check at 85.2% with the APU master still on. I repeated APU master OFF once. Both AC buses switched off 15 s later and all three batteries left AUTO without further input. This prompted the APU readback changes in 128C.

**Generator selection** · The first 128 run stalled because the preset read an unpopulated local variable. In 128B and 128C it reads the simulator’s APU GENERATOR SWITCH, the same input used by the electrical model.

**128C restart timing** · On the first run, both AC buses stayed powered through the engine shutdown. All three batteries switched off without intervention. I requested Ready for Pushback about 35 seconds after Cold and Dark finished. The APU fault flag was set and the restart stalled. I ended that flight without cycling a switch or clearing a fault.

On a fresh run I recorded raw APU speed. The flag appeared during rundown at 92.8%, before the first battery went off. The preset finished at 34.9%. The intake flap closed 28.1 seconds later. Speed reached zero and the flag cleared on its own 44.8 seconds after preset completion. I waited for full stop before requesting power. The APU then started normally. This points to a timing risk if another preset is requested immediately. See [Systems 129](#systems-129-apu-rundown-and-hot-air) for the rundown correction and retest.

**128C continuous test** · Starting cold on runway 10, I used Ready for Pushback and Taxi, flew a 3,000 ft right circuit and used Ready for Pushback and Cold and Dark after landing. All 16 phases were recorded in sequence without a reload, position change by the test harness or freeze. Both taxi segments were short rolls on the runway. I used 2× for part of the parked ADIRS alignment and 1× for taxi and all 867 seconds airborne.

| Check | MSFS result |
| --- | --- |
| Power from APU connection to final Cold and Dark command | Both AC buses powered in 5,524 of 5,524 samples across 1,733.6 seconds of simulator time. Longest sample interval 1.09 seconds. |
| Engine to APU transfer | No loss in 1,076 samples before the circuit or 326 after landing. After landing the APU contactor closed 0.81 seconds before engine master 2 went off. |
| Final Cold and Dark | APU master went off without help. AC dropped 15.1 seconds later. APU BAT, BAT 2 and BAT 1 left AUTO in order. All three stayed off throughout the following minute. |
| Remaining APU check | The preset ended at 19.8% APU speed. Zero speed followed 40.65 seconds later. Test an automatic wait for zero speed before reporting completion. |
| Separate ATA 21 finding | In all 3,114 airborne samples both packs supplied air, both trim air valves indicated closed and the E/WD reported COND HOT AIR FAULT. The cause remains open. |

**Offline checks** · 2,048 input combinations for the transfer conditions, battery readback and retries, 14 Rust checks and 64 Vitest cases passed. The packaged XML was checked against the tested revision.

### Systems 127 ground regression

**30 December 2026 · MSFS 2024 1.9.37.0 · EDDF D1** · [Tested Systems 126P aircraft](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/10a7187a1bf32613bb629ec90641ac1c30fcbf1a) · Headwind 00c4cfc6 · FlyByWire 161f0823

The flyPad woke from cold and the main displays worked at EDDF D1. Both engines started and took over the AC buses without a recorded interruption. On the return to Ready for Pushback without ground power, both AC buses went offline for 63.4 s. Cold and Dark then left BAT 1 in AUTO. See the [Systems 128 retest](#systems-128-power-transfer-and-shutdown).

I recorded 5,072 ready-state samples with a maximum gap of 0.59 s. I kept the parking brake set, used the flyPad for the GPU changes and used SimConnect for the test selections and normal-speed preset requests. The aircraft stayed at the stand. This run covers normal operation only.

| Check | What I observed | Remaining check |
| --- | --- | --- |
| Cold start and ECAM | Touch woke the flyPad before battery selection. FWC reached phase 1. I saw WHEEL, DOOR/OXY, FUEL and BLEED. Ready for Pushback completed after alignment with batteries and external A selected beforehand. | Automated EL/AC and EL/DC clicks did not latch. Check the physical keypad, lamps and recall. The earlier dark displays on 08ace12f remain a separate result. |
| Electrical and fuel | With the APU running, I selected GPU A, both GPUs, B alone and neither. Both buses stayed powered. Holding the main pump configuration fixed, standby 8 off/on changed APU load by −0.81/+0.85 percentage points and 9 by −0.82/+0.88. | Check B acting alone without the APU. The centre tank was dry. Motors 1 and 4, supply assignments and assumed 8 A loads still need verification. |
| APU TEST and calls | The E/WD test warning was absent on battery power and present with AC. FWD, AFT and ALL produced three audible two-tone calls. ALL requested both channels. ACP 3 transfer changed the observer signal and restored it on return to normal. | Check local red lamp coverage, separate speakers and active receiver audio during transfer. |
| Ready for Taxi | Both packs closed during engine start. The generators reached 115 V in turn. Both packs reopened. Green, blue and yellow reached 3,000 psi. WHEEL showed no release bars with the parking brake set. | Exercise release bars, brake heating, steering and touchdown in motion. |
| Engine bleed | LO and HI commanded 80% and 120%. With pack 1 off, pack 2 requested 125%. Restoring pack 1 returned both to 80%. Sustained cooling changed both targets from 200 to 150 °C after 20.2 s. Wing anti-ice immediately restored 200 °C. Both returned to 150 °C about 20 s after deselection. | Confirm sustained regulation in flight. These are command targets. The 20 s delay is a model setting. |
| Taxi to Pushback | Both main AC buses dropped at simulator time 1313.21 s. The APU master came on at 1324.22 s. Both buses recovered at 1376.59 s. The DC battery bus stayed powered. | The taxi shutdown procedure stops both engines before the next power-up procedure requests the APU. Establish replacement power before removing the last generator, then repeat with and without a GPU. |
| Cold and Dark | The preset ended at 1429.97 s. At 1485.69 s the APU was stopped, BAT 2 and APU BAT were off, BAT 1 was still in AUTO and the DC battery bus was live. | Verify maintained battery selections before reporting completion. The test guard prevented a second request. No repeat result is claimed. |

### Systems 123B through 126 normal operations

[Aircraft ae22c1b7](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/ae22c1b75def24b073cd3520ee258726b6805f3d) · [FS2024 main 08ace12f](https://github.com/headwindsim/aircraft/commit/08ace12fae056957d31fe79610705227586b8cbf) · [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022)

| Area | Changed | Verification and limitations |
| --- | --- | --- |
| 123B · ATA 29/32 | WHEEL reads normal and alternate pressure per side for brake release and compares temperatures before rounding. | Three offline brake tests. One pressure per circuit and side, modelled 50 psi threshold, lowest wheel number in a tie. Steering and brake dynamics unchanged. DSC-32-30-20 p.6. |
| 124 · ATA 24/28 | Centre and standby pumps contribute to electrical load when MSFS reports a running motor on a powered bus. | Nine distinct motor inputs. The four added 8 A loads and respective on-side AC feeds are estimates pending wiring data. |
| 124 · ATA 26 | The APU ground test on batteries alone requests local lights without the ECAM test warning. | 128 input combinations and both cargo smoke test windows checked offline. One red lens cannot reproduce partial lighting. DSC-26-20-20 p.5. |
| 125 · ATA 23 | Separate steady and flashing indications, both ALL chimes, ACP3 transfer and per-panel VOICE selection. | Checked eight cabin destinations and 64 VHF combinations offline. Headset separation, physical audio and HF remain open. DSC-23-10-20 p.3, DSC-23-10-50 pp.3–6 and DSC-23-20-20 pp.2–3. |
| 126 · ATA 21/36 | Unmet zone cooling demand requests a 150 °C bleed target. Wing anti-ice takes priority and restores 200 °C. | The 1 °C error bands and 20 s confirmation are model parameters. No change to engine idle, AP or autothrust. DSC-21-10-30 p.2 and DSC-36-10-20 p.8. |

The previous Systems 126 comparison passed the build, 14 Rust checks, 64 Vitest cases and offline package checks on 08ace12f. The 124 and 125 changes are included. [Systems 127](#systems-127-ground-regression) covers ground operation on the pinned afternoon version.

### Systems 123 ECAM page control

[Aircraft source 26a13178](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/26a1317849dfaf3a91b1c1bf8e1ebd7c5b95739f) incorporates FS2024 main [08ace12f](https://github.com/headwindsim/aircraft/commit/08ace12fae056957d31fe79610705227586b8cbf). Systems 122 retains the earlier main for its separate comparison.

| Normal operation | Expected behaviour with both displays available |
| --- | --- |
| Taxi | In phase 2, either sidestick beyond 3° or the rudder pedals beyond 22° call F/CTL for 20 seconds. Movement restarts the timer. |
| APU and engine start | APU MASTER calls APU until ten consecutive seconds above 95% or MASTER OFF. Either start sequence or CRANK calls ENG. |
| ALL | Holding the button advances through 13 system pages at three-second intervals. Release retains the last page. |
| STS and RCL | Empty STS returns after three seconds. CLR closes STS. Empty RCL shows NORMAL on the E/WD for three seconds. Holding RCL beyond three seconds overrides flight phase inhibition until the phase changes. |

I used the [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-31-20 p. 3 and DSC-31-30 pp. 1–2. I checked the display callbacks with both pilots’ inputs, both rudder directions and all 13 lamp requests. The isolated build passed 10 Rust tests and 61 Vitest cases. I checked the packaged XML against 18 key animations and 16 lamp meshes, and verified the host differences against clean main and the matching published package.

**Integration** — I kept the upstream C01 NAV & LOGO event and animation direction while preserving separate C06 heater bindings. On 30 December I tested 26a13178 with a temporary parked input harness at CYYT runway 10 in MSFS 2024 1.9.37.0. Two cycles of native NAV & LOGO inputs produced OFF, SYS 2 (lights 4–6) and SYS 1 (lights 1–3). LOGO followed either system on the ground. Direct mouse movement and airborne interlocks remain open.

**ECAM test blocked.** With both engines running and the parking brake set, the captain’s PFD and ND, FCU, clock and both ECAM displays stayed dark. The MCDUs and standby instrument were lit. AC 1/2 and DC 1/2 were powered, PFD and ND brightness read 85%, and the FWC phase and initialization flag stayed at zero. I requested all 13 page keys. The selected page stayed at −1. The input harness acknowledged the requests but that does not prove the instrument received them. The 2,971 ready samples cover about 331 s. The cause remains open. Repeat page and lamp checks, ALL, STS, CLR and RCL after startup recovers. Single-display transfer and abnormal procedures remain separate.

### Systems 122 ice protection and cabin signs

[Aircraft source 9edf8ef7](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/9edf8ef746b88022a5ada4acb442590574003515) on FS2024 main [00c4cfc6](https://github.com/headwindsim/aircraft/commit/00c4cfc603a43faeab21e17d770320600075f19a). The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) distinguishes the A330neo engine memos from the older fit. I used the RP-C3900/01/02 effectivity in DSC-30-30-20, pp. 2–3.

| Normal operation | Implementation | Reference |
| --- | --- | --- |
| WING | Each wing has two pneumatic branches. A ground selection runs the valves for 30 seconds. The blue selection and green memo can remain on after airflow stops. | DSC-30-20-20, pp. 1–2 |
| BLEED | Each open valve gets its own arrow. A closed valve has none. High or low pressure, opening with the switch off or remaining open beyond 35 seconds on the ground turns the arrow amber. The side label reflects disagreement or an amber arrow. | DSC-36-20, p. 10 |
| ENG 1 and ENG 2 | Each inlet has its own shutoff and regulating valve upstream of the aircraft bleed shutoff. The E/WD distinguishes selected with flow in green from selected without delivery in amber. | DSC-30-30 |
| Probes and windows | Three probe and two window channels draw power. The ground setting reduces pitot and windshield heat and leaves TAT heat off. | DSC-30-40 and -50 |
| Water and detection | Separate forward and aft line heaters cycle automatically. Two powered detector channels share one simulator ice sample. Detection advises the crew. Each inlet and WING has its own 130-second clear timer. | DSC-30-55, -70, -20 and -30 |

**MSFS 2024 1.9.37.0 · CYYT runway 10 to 3,000 ft · 30 December**
I exercised simulated control inputs and checked the displays and 5,657 samples with both engines running. There was a brief flight hold after takeoff. The longest sample interval was 0.42 s.

| Test | Result |
|---|---|
| Wing air on the ground | All four valves opened. At 30 s all four closed with the button still selected. The green BLEED arrows disappeared. |
| Wing air in flight | All four valves stayed open during the 147.34 s selection. Two green arrows per side appeared on BLEED. In clear air ICE NOT DET appeared after 130.14 s. Both memos cleared on deselection. |
| Engine inlets | The left inlet held 15.33 psi median with ENG 1 BLEED off on the ground. In flight ENG 2 alone gave 15.71 psi on the right and zero on the left. Selecting both gave about 15.7 psi each with separate memos. |
| Heat | At liftoff pitot and windscreen heat changed from low to high and TAT heating came on. Simulated windscreen demand changed from 850 to 1,500 W per side. |

The mouse highlighted WING but did not change its state. I used SimConnect for switch inputs. Actual icing, water line heater demand in cold conditions and a brief WING fault indication during initial pressurisation need follow-up.

**MSFS cabin signs** — I heard a chime for both seat belt switch transitions. Both AUTO signs remained on with gear up and high lift extended. They cleared when clean, returned on slats alone and cleared again on retraction. I saw SEAT BELTS and NO PORTABLE DEVICES on the E/WD. After 0.6 s settling there were no persistent sign discrepancies. The cabin lamps and direct mouse interaction remain open.

**Offline checks** — The isolated build passed 10 Rust tests, 53 Vitest cases and the package checks against clean main and the corresponding published files. I also checked 4,096 BLEED display combinations and replayed the final C03 XML against 10,505 gear-up samples from Systems 115 and 116. The replay matched the high-lift computers throughout. See [the original cabin sign correction](#systems-121-cabin-signs).

**Limits** — The engine HP chamber stands in for the Trent third-stage tap. The heater loads, electrical feeds, water-zone thermal response, ice thresholds and regulator settings are simulation estimates. MSFS supplies a shared ice signal. The change leaves flight dynamics and thrust tuning alone. This update records offline results only.

### Systems 121 cabin signs

**Verified in Systems 122 via control inputs and telemetry.** With both C03 selectors in AUTO, the signs should stay on after gear retraction while the flaps or slats are out. They should go out once the aircraft is clean. See the [Cebu Pacific FCOM, DSC-33-40-10, pages 1–2](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022). The installed cabin configuration determines the wording and chime.

I removed the separate nose-gear calculation in the MCDU. The NO SMOKING or NO PORTABLE DEVICES memo, the takeoff signs check and the existing chime trigger now use the overhead sign state. I also corrected both AUTO selectors to use the same retraction tolerances as the simulated slat and flap computers. A small positive position reading can persist after full retraction. This change only reads feedback and leaves the flight controls unchanged.

| Earlier MSFS recording replayed with AUTO selected | Gear up | Slats only | Clean with residual slat reading | Disagreements with either computer |
| --- | ---: | ---: | ---: | ---: |
| Systems 115 | 6,940 | 1,754 | 786 | 0 |
| Systems 116 | 3,565 | 1,231 | 1,077 | 0 |

The [first build](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/f91d52e3e1f836d9a8eb6f7912b104c92a2eec1a) on FS2024 main `00c4cfc6` passed six Rust tests, 49 Vitest tests and package checks. I tested the [final XML correction](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/d33e2c62c56c29c5079980f4e0c09346451293d9) separately against both recorded actual-position words and 4,608 switch and position combinations, including both memo options. The table counts samples from earlier flights. It does not show a live test of the revised aircraft.

**Planned at Systems 121** — See [Systems 122](#systems-122-ice-protection-and-cabin-signs) for the follow-up. Check ON, AUTO and OFF independently, then retract the gear with slats extended, clean up, and extend slats again before lowering the gear. Compare the overhead, cabin lamps, takeoff signs line, ECAM memos and audible transitions.

## Simulator evidence

### Systems 120 cockpit inputs

I built [Systems 120](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/53e6799b42752d93fceb065df15854f147fda8e6) on FS2024 [main 00c4cfc6](https://github.com/headwindsim/aircraft/commit/00c4cfc603a43faeab21e17d770320600075f19a). CAPT and F/O have separate three-position cockpit inputs. NAV & LOGO retains the upstream input. I kept the shared switch geometry and the separate standby pump circuits.

Six Rust checks and 49 Vitest tests passed. I compared the clean build with the published package and verified the temporary 860-file installation. The local test copy had an additional input recorder and event driver. It called the cockpit events and read back the controls without writing the three selector variables directly. The driver is excluded from the branch.

**First run at EDDF D1** · MSFS 2024 1.9.37.0, parking brake set, engines stopped. I stopped preset 3 at 96% with the APU, bleed and packs available. Preset completion was outside this check.

| Input on 53e6799b | Observed result |
| --- | --- |
| Native switch events | 71 event samples passed, including named selections, increments, decrements and both end stops. Each input readback matched the corresponding selector. |
| C06 heat | Both selectors at HI with the AC buses dead gave 0 W. With both packs supplying air, all nine combinations gave the modelled 0, 100 or 200 W independently. At 8 g/s per side the outlet rise was 0, 12.5 or 25 °C. These are simulation values. |
| NAV & LOGO | Eight selections gave the expected six indexed NAV lamp states and both logo circuits. SYS 1 selected lamps 1–3 and SYS 2 selected 4–6. Both systems supplied the logo circuits on the ground. |
| Pump isolation | With crossfeed open I selected the primary pumps off on one side at a time. Each standby pump held about 25 psi during a NAV change. Both sides recovered and crossfeed closed. |
| Lever orientation | Higher selections moved the three levers down the plate. The cockpit events and electrical results were correct despite the incorrect animation. |

**Corrected lever travel** · The follow-up [3dee26bc](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/3dee26bc7aaddda82b235cb9dff82c1e18579390) reverses the animation on the three switch instances only. I re-indexed the temporary installation with those XML changes, verified the installed definitions against the commit and restarted MSFS at D1. The compiled hosts and WASM remained those of 53e6799b. I confirmed the levers now travel from OFF through LO to HI for heat, and from OFF through 1 to 2 for NAV. The three settings on each control matched all nine initial input readbacks.

**Second run at EDDF D1** · All 78 event samples passed on the corrected installation. The powered repeat covered the nine heater combinations, the three NAV positions, both logo circuits and each standby pump during NAV switching. I confirmed pressure recovery and crossfeed closure.

**Still open** · Automated clicks and drags did not change the recorded selectors. The F/O wheel attempt changed camera zoom. Check physical mouse operation in the cockpit, including drag and wheel direction. Exterior effects and the airborne logo interlock require separate observation.

### Systems 119 integration

I merged FS2024 [main ca293e4f](https://github.com/headwindsim/aircraft/commit/ca293e4f864eefb5ae61982a7e233e0891dee678) into [Systems e0f5c387](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/e0f5c387950a6cf8dbb24f95b368299ac70b1c51). The cockpit model is unchanged. The merge retains the new NAV & LOGO input events and both C06 switches. NAV lights 5 and 6 use circuits 98 and 99 because circuits 94 and 95 already supply the standby pumps. The electrical warning now recognises either external power contactor.

I tested the aircraft in MSFS 2024 1.9.37.0 at EDDF D1 with both engines stopped. I stopped the startup preset at 96% after APU bleed and both packs were available. These checks cover the parked aircraft. They do not establish that the preset finishes by itself.

| Check | Result |
| --- | --- |
| NAV & LOGO | I commanded OFF → 1 → 2 → 1 → OFF → 2 → OFF → 1 through SimConnect. OFF extinguished both groups. Positions 1 and 2 powered lights 1–3 and 4–6 respectively. Both logo circuits were on in either selected position. Neither standby pump started. |
| Standby fuel pumps | With crossfeed open I switched off the two main pumps on one side at a time. Only that side’s standby pump started. Left pressure held at 25 psi as NAV changed from 1 to 2. Right pressure held at 25 psi as NAV changed from 2 to 1. FUEL showed two amber horizontal right main symbols and a green vertical right standby symbol during right-side demand. I restored all four mains, verified both standby motors stopped and closed crossfeed. |
| Optional C06 heaters | Both at HI drew zero without power. I commanded all nine OFF, LO and HI pairs through SimConnect. At 8 g/s per side, each heater independently delivered 0, 100 or 200 W, raising its outlet by 0, 12.5 or 25 °C. Both levers visibly moved between OFF and HI. |
| Direct cockpit operation | Automated pointer input highlighted CAPT, F/O and NAV & LOGO but did not change their selections. Wheel input changed camera zoom. Check all three with a physical mouse before signing off the interaction. Exterior appearance and the airborne logo interlock remain open. |

Upstream advanced to [00c4cfc6](https://github.com/headwindsim/aircraft/commit/00c4cfc603a43faeab21e17d770320600075f19a) during the run. Its CDN version check merged cleanly in a separate local candidate. The MSFS results above apply to the ca293e4f integration only.

The clean build and matching Headwind Development download used production React. SystemsHost and ExtrasHost matched after accounting for local credentials. The separate Systems build was compared with this control. Six Rust tests and 49 Vitest checks passed. Outside the 14 reviewed modules the remaining differences were compiler renaming. I verified the installed package against the Systems build.

I compared the emergency electrical logic against main offline. Six of 256 combinations changed, all with external B alone, no other generating source and at least one main AC bus powered. Both main buses unpowered still gives the same result as main. An aircraft check on B alone remains open.

### Systems 118 crew heaters

**MSFS 2024 · EDDF D1** · [Aircraft 3a8225a1](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/3a8225a1547e3f7b7a0d0ce49350e7abccef3f72) on [FS2024 main a6b0f87d](https://github.com/headwindsim/aircraft/commit/a6b0f87de3fd2835a021d8ba927458eb960c2736). [Test readings](Systems118-heaters.csv). Selectors in the CSV use 0 for OFF, 1 for LO and 2 for HI. Power is the modelled demand in watts.

**Aircraft fit** · The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), GEN p. 8/54, entries 00016988 and 00016989, lists this option as absent. Headwind has both switches on 225VU. I kept this optional fit, using [A330neo SCG 21.22.105 pp. 66–67](https://www.scribd.com/document/865379988/L-G-S-Neo) and [FCOM DSC-21-10-30-00018249](https://www.scribd.com/document/801254052/2024-02-21-FCOM-A330-FULL) for aircraft with individual heaters.

**Response** · Each outlet has its own 115 V AC load. At 8 g/s, LO adds up to 12.5°C at 100 W and HI adds up to 25°C at 200 W. The operating thermostat reduces average power near 50°C. Both packs off or loss of conditioned airflow inhibits heat. The cockpit thermal model receives the combined energy downstream of duct sensing. The common temperature selector, COND duct readings and window anti-ice commands remain separate.

**Native comparison** · I ran the same cabin model twice with 60 seconds to stabilise and 30 seconds at the selected setting. The cockpit reached 23.69°C with both selectors OFF and 24.83°C at HI. At HI both outlets reached 39.63°C with 7.77 g/s and 200 W per side. The forward cabin differed by less than 0.01°C. This comparison checks the simulator model, with no claim of matching a measured aircraft heating rate.

**MSFS checks** · All nine CAPT and F/O combinations passed on APU bleed with both engines off. At 8 g/s per side, LO added 12.5°C and HI added 25°C. Either pack supplied both outlets. Closing both cut heater demand to zero and restoring both returned each to 200 W. With only pack 2 open, each heater reduced to 192.37 W at the 50°C limit. With both AC buses off and no conditioned airflow, HI drew 0 W. That cold check did not isolate the AC feeds individually. The 17 readings include a cockpit temperature selector change and return to normal. The window heat commands stayed off. The mixed-air rise is measured at the model inlet to the cockpit zone. Cockpit_C tracks the slower zone temperature. This test covers air heating only, with no visible condensation effect. I set the selectors through SimConnect. An automated click highlighted the CAPT switch without moving it. Direct mouse operation on both sides still needs checking.

**Overhead labels** · In daylight at EDDF D1, the WIP labels above TURB DAMP and PRIM 3 were readable and left both controls clear. Both remain WIP. PRIM 3 still uses SEC 3 and TURB DAMP provides an enable signal and memo only.

**Limits** · AC 1 for CAPT and AC 2 for F/O are provisional pending wiring data. Low-flow distribution and thermostat duty are estimates. Offline tests cover separate electrical feeds, all switch combinations, flow loss and thermostat limiting. The 90°C backup cutout belongs to a later failure pass. [ATA 21-22 training](https://www.scribd.com/document/374096199/A330-21-L3) describes assistance with side-window demisting. This model has no visual interior condensation layer.

### Systems 116 slat retraction

**MSFS 2024 1.9.37.0** · [Systems 116 source](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/a3d5e1a35edc062068f065d1ed1bd5fd2990e49e) includes [Headwind main a6b0f87d](https://github.com/headwindsim/aircraft/commit/a6b0f87de3fd2835a021d8ba927458eb960c2736).

**Why the two speeds differ** · The [Cebu Pacific A330 FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-27-30-10 pp. 3/6 and 5/6 and DSC-27-30-20 p. 5/6, was the reference recorded for lock and display checks in Systems 115. [Airbus Safety First 20](https://safetyfirst.airbus.com/app/themes/mh_newsdesk/pdf/safety_first_20.pdf#page=14) explains how the A330 uses lever position for the PFD limit and surface position for the overspeed warning during retraction. See also [Control Your Speed, fig. 6](https://safetyfirst.airbus.com/app/themes/mh_newsdesk/pdf/safety_first_special_edition_-_control_your_speed.pdf#page=45). I used this family guidance because I could not verify a separate Cebu A330-941 A LOCK exception. With the lever at 0, the model can show 330 kt at low altitude while the slats still have a 240 kt limit. The PFD indication does not remove that limit.

**Correction** · The SFCC held CONF 1 during both locks but reported clean on release about 13 seconds before its actual position word confirmed retraction. The FWC now retains the 240 kt slat limit until that indication, including normal travel to clean. It uses unrounded ADR 1 speed and triggers at 244 kt. This change covers retraction to clean only. It leaves the FAC limit, flight laws, AP and autothrust tuning unchanged.

**Replay** · I replayed 838 samples from both lock tests in Systems 115. The two SFCC position words agreed on the retracted indication. At the recorded speeds the old and new results agreed. Substituting 243.99, 244 and 247 kt yielded 376 missed warnings in the old logic and none in 2,514 comparisons after the change. These were synthetic inputs.

**Flight test** · I departed CYYT runway 10 and climbed to 3,000 ft. I used 2× for part of stationary alignment and 1× for all moving tests. I briefly held position near 500 ft AGL for the climb handover. AP1 and autothrust then flew the level segment. At 3,006 ft I held position and attitude and varied simulator velocity to exercise the warning logic. Neither the SFCC inputs from the surfaces nor ECAM messages were forced.

| Check | MSFS result |
| --- | --- |
| Merged AP OFF logic | No false warning during three ground self-test pulses. The AP1 disconnect through the FCU after levelling produced AUTO FLT AP OFF. |
| [CONF 1*](Systems116-OneStar.jpg) | Lever 2 at 201.43 kt gave 20° slats, 8° flaps and VMAX 205. F RELIEF cleared at a sampled 193.46 kt, with flaps returning to 14°. At held speed the warning stayed clear near 208 kt, showed [VFE 205 near 211 kt](Systems116-VFE205.jpg) and cleared on deceleration. |
| [Speed lock](Systems116-SpeedLock.jpg) | At 146 kt with lever 0 both slats stayed at 16° and the flaps retracted. Both SFCCs reported speed lock and both FACs sent VMAX 330. Lock remained at 152 kt and released on the sweep to 159 kt. |
| High-angle lock | Both SFCCs reported alpha lock independently of speed lock near 161 kt and 10° angle of attack. The slats stayed at 16° through the 8.6° hold. Both FACs sent VMAX 330. |
| [After unlock](Systems116-VFE240.jpg) | With lever 0 and the lock released, I accelerated through 244 kt while the slats were moving. OVER SPEED and VFE 240 appeared. Both SFCCs reported retracted after 13.18 s. The message cleared one sample later [with speed still near 247 kt](Systems116-Retracted.jpg). |

![Simulated CAS, FAC limits, slat travel and overspeed message after alpha lock release](Systems116-Trace.png)

**Scope** · The rapid velocity sweep is a systems test. It does not measure aircraft performance, exact warning onset or aural timing. A.FLOOR during the high-angle test and the earlier AP OFF indication are visible in the captures. Further work includes checking the intermediate flap retraction configurations and obtaining operator-specific confirmation of the PFD rule. The package passed 49 automated JS/TS tests, three Rust tests and comparisons against clean and published main. The merged AP OFF call uses the one-argument pulse API.

### Systems 115 flight checks

**MSFS 2024 1.9.37.0 · 30 December 2026** · I flew [6090dbcf](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/6090dbcf1c564099492ac80ea320b9a2e78c5316) from CYYT runway 10 to 3,000 ft. I used the [Cebu Pacific A330 FCOM, 16 June 2022](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-27-30-10 pp. 3/6 and 5/6 and DSC-27-30-20 p. 5/6, as the reference for load relief, lock and indications. I used 2× for part of parked alignment and 1× for all moving tests. A brief position hold at 500 ft AGL allowed the climb handover.

**Free flight** · With AP1 and autothrust engaged, I selected each lever position above its relief threshold, then slowed down without moving the lever. Both wings settled within 0.15° of the listed angles. Both slat/flap control computers agreed. Speeds are samples from ADR 1. Selection speeds are test points, not measured activation thresholds.

| Lever | Selected at | Slats | Flaps under relief → restored | Last relieved → first restored command | FAC VMAX during relief |
| --- | ---: | ---: | ---: | ---: | ---: |
| [2](Systems115-OneStar.jpg) | 201.29 kt | 20° | 8° → 14° | 193.62 → 193.46 kt | 205 kt |
| 3 | 188.61 kt | 23° | 14° → 22° | 183.50 → 183.46 kt | 186 kt |
| [FULL](Systems115-FullRelief.jpg) | 182.60 kt | 23° | 22° → 32° | 177.51 → 177.44 kt | 180 kt |

**Warning** · In CONF 1* the earlier false VFE 196 warning did not recur in 423 samples above 201 kt. With aircraft position and attitude held, I changed the simulator velocity components while leaving the aircraft computers running. The E/WD stayed clear at a steady 208 kt and showed [OVER SPEED with VFE 205](Systems115-VFE205.jpg) twice near 211 kt. The message cleared on both decelerations. This brackets the implemented 209 kt threshold. It does not measure its exact onset. The chart also shows relief with each lever held still.

![Controlled MSFS speed, angle of attack and left-wing travel with SFCC relief, lock and E/WD overspeed intervals](Systems115-Trace.png)

**Slat retraction lock** · In each held test I selected 0 from 1. Both slats stayed near 16° with flaps retracted, then returned to 0° after release.

- [Low speed](Systems115-SpeedLock.jpg) engaged alone at 145.87 kt and 5.46°. It remained active at 152 kt and released between 153.00 and 155.21 kt.
- [High angle of attack](Systems115-AlphaLock.jpg) engaged alone at 161.32 kt and 10.11°. It remained active at 8.65° and cleared by 6.03° with speed above 154 kt. The exact 8.2° release boundary remains an offline check.

**Limits of the evidence** · The captures confirm green A LOCK and F RELIEF, with no measurement of pulse timing. During held setup the rig stopped once for angle tolerance and once before slat extension had settled. AP disconnected after the low-speed check. Speed drifted above the CONF 1 limit between attempts and the separate VFE 240 warning appeared. I restored the held speed before repeating the high-angle selection. A.FLOOR and AP OFF are visible in that capture. These velocity inputs test systems logic only. They are unsuitable for assessing flight dynamics or AP performance. Review the clean 330 kt FAC VMAX seen with slats locked against aircraft documentation.

**Main integration after the flight** · [73ec2791](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/73ec2791b97e4bb41fc1bfa0902a8bf299a0114a) integrates Headwind main [a6b0f87d](https://github.com/headwindsim/aircraft/commit/a6b0f87de3fd2835a021d8ba927458eb960c2736). I kept the FMGC ground self-test filter and passed the resulting engagement state to the new one-argument pulse API. The actual merged input block and FlyByWire 45c3e16e pulse class passed all 512 combinations of successive ground or flight inputs, including repeat samples. The test used simulated FMGC inputs. The merged aircraft still needs a package build, startup and in-flight disconnect checks, plus a warning regression flight. No changes to AP or autothrust tuning.

### Systems 114 load relief

Aircraft [5a8bb386](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/5a8bb386d83b6847256ec2dfc03b572b42964bf8). Cebu Pacific A330 FCOM, 16 June 2022, DSC-27-30-10 pp. 3 and 5/6 and DSC-27-30-20 p. 5/6.

**Flap load relief** · With the lever in 2, 3 or FULL, reaching VFE + 2.5 kt commands one flap stage less. The slat and lever targets stay fixed. Below VFE − 2.5 kt the selected flap target returns. The implementation uses the higher valid airspeed input. That choice and the internal status bit used for the E/WD are modelling assumptions.

| Lever | VFE (kt) | Relief at (kt) | Restore below (kt) | Slats | Flaps normal → relieved |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2 | 196 | 198.5 | 193.5 | 20° | 14° → 8° |
| 3 | 186 | 188.5 | 183.5 | 23° | 22° → 14° |
| FULL | 180 | 182.5 | 177.5 | 23° | 32° → 22° |

**Slat retraction lock** · On a 1 to 0 selection in flight, airspeed below 148 kt or angle of attack above 8.5° inhibits retraction. Release requires both airspeed above 154 kt and angle of attack below 8.2°. The E/WD uses A LOCK and F RELIEF in place of S and F respectively.

**Offline checks** · All 50 slat and flap computer tests passed with the A330 DC supplies connected in the test fixture. Both channels retained the lever and slat targets in all three relief cases. The tests cover the activation and release boundaries, and a fresh selection after slat lock release. The fixture update changes test code only.

**MSFS 2024 1.9.37.0** · CYYT runway 10 to 3,000 ft on 5a8bb386. With the parking brake set, most of alignment ran at 2×. All moving checks were at 1×. The two startup lamp signals appeared without an AP OFF warning. Both packs settled at 96% with 240 occupants and no entry. The gear indication crossed halfway 0.28 s after the command. The rig paused motion at roughly 500 ft AGL for the climb handover. The following readings are from unpaused flight.

| Stage | Lever | Slats / flaps, both wings | Both FACs VMAX / VFE NEXT |
| --- | ---: | --- | --- |
| Slowing in CONF 1 | 1 | 16° / 0° | 240 / 205 kt |
| [Relief selected at 201.09 kt](Systems114-Relief.jpg) | 2 | 20° / 8° | 205 / 186 kt |
| [Relief cleared at 193.39 kt](Systems114-Restored.jpg) | 2 | 20° / 14° | 196 / 186 kt |

Both SFCCs agreed. Each angle above is rounded to the nearest degree after settling, with less than 0.15° error. The sampled transitions bracket the release threshold. The lever stayed at 2. The earlier 196 kt VFE NEXT in CONF 1 is resolved.

**Warning correction after flight** · During CONF 1* the warning computer intermittently displayed the 196 kt overspeed message even though both FACs showed 205 kt. The old comparison used rounded airspeed and the unrelieved limit. [6090dbcf](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/6090dbcf1c564099492ac80ea320b9a2e78c5316) uses the SFCC relief state, compares unrounded airspeed against VFE + 4 kt and adds the 205 kt warning line. A replay using recorded IAS and SFCC state produced no false overspeed warnings across 416 lever-2 samples. The flight log contained 19 affected samples. All 36 offline speed boundary and message checks passed. This replay used IAS as a proxy for the warning computer's ADR input.

**Open** · Rebuild and fly the warning correction. Check relief at 3 and FULL, plus A LOCK and pulsing annunciations in MSFS. Reconcile the AP OFF pulse interface with main a6b0f87d and retest. Direct overhead click checks, ground spoilers and the exterior panel animation question remain open.

### Systems 113 high lift

Aircraft [9b326e9a](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/9b326e9a65378fbce14480da90f8aa1a314847e9) · MSFS 2024 1.9.37.0 · CYYT runway 10 and level flight at 3,000 ft. The hydraulic model now uses A330-941 slat and flap angles, with the same slat target in CONF 3 and FULL. The E/WD target follows that change. No AP or autothrust tuning.

**Passenger input** · Both packs were in AUTO with both engines running. With 240 occupied seats and no PAX NBR entry the command was 96%. Entering 150 on INIT A at 4L reduced both commands to 90%. CLR at 4L blanked the field and restored 240 and 96%. Both measured flows settled within 0.1 percentage point at all three steps. This verifies the SimBridge MCDU input and loaded fallback. The interpolation remains provisional.

**Automatic retraction** · At 200.08 kt the lever was at 1 and MSFS indicated 1+F. By 200.21 kt the flaps were retracting and at 201.64 kt the native configuration changed to 1. At clean selection (213.10 kt) slats were still at 16° and flaps at 0.01°. See Cebu Pacific FCOM, 16 June 2022, DSC-27-30-10 p. 3/6 and DSC-27-30-20 pp. 1–2/6 for RP-C3900/1/2 and MSN 1967–1970.

**Settled angles** · Hydraulic output and MSFS readings on both wings were within 0.15° of all six reference pairs. Values below are medians of selected steady samples, in degrees. 1+F was sampled on the runway. The other configurations were checked airborne.

| Configuration | FCOM slat / flap | MSFS slat / flap | Hydraulic slat / flap |
| --- | ---: | ---: | ---: |
| Clean | 0 / 0 | 0 / 0 | 0.01 / 0 |
| 1 | 16 / 0 | 16 / 0.01 | 15.99 / 0 |
| 1+F | 16 / 8 | 16 / 7.99 | 15.99 / 7.98 |
| [2](Systems113-Conf2.jpg) | 20 / 14 | 20 / 13.99 | 19.99 / 13.97 |
| [3](Systems113-Conf3.jpg) | 23 / 22 | 23 / 21.98 | 22.99 / 21.96 |
| FULL | 23 / 32 | 23 / 32 | 22.99 / 31.98 |

**Regression checks** · In FULL, [F/CTL](Systems113-Full-Flaps.jpg) showed six raised indications per side with the speedbrake lever at maximum. Settled travel was approximately 10.4° / 12.5° at half lever and 16.7° / 20° at maximum for spoiler 1 / spoilers 2–6. The reduced schedule is provisional. The inherited hydraulic model had five positions per wing. The Systems branch tracks six. Exterior screenshots alone cannot establish the panel count or independent animation. See DSC-27-10-20 p. 8/14. Gear handle feedback crossed halfway at 0.29 s. A startup lamp pulse produced no AP OFF warning.

**Open** · CONF 1 still showed 196 kt for VFE NEXT. Check load relief, the 205 kt threshold and slat retraction lock. Physical switch tests remain open. Before integration, reconcile the AP OFF pulse interface with upstream `a6b0f87d` and repeat the warning checks.

### Systems 112 flight checks

Aircraft [f3879776](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/f38797765d9415e8f1d15e983cdaf9efb8b07e77) · MSFS 2024 1.9.37.0 · CYYT runway 10 · isolated Systems 112. Compare [Systems 111](#systems-111-exterior-spoilers).

**Runway start** · The two FMGC lamp outputs pulsed together about 25 seconds after aircraft readiness, with neither computer reporting healthy. The warning computer now checks each computer’s health on the ground before treating its lamp as an engagement. No AP OFF message or master warning appeared during this pulse or its release. Airborne disconnect detection and AP+AT tuning are unchanged.

**Pack flow** · The saved flight had 355 occupied seats across ten passenger stations. Without an active PAX NBR entry the packs used 355 and both settled at 100% in AUTO. This checks loaded startup. Repeating CLR with a load below the 300-passenger cap remains useful. PACK FLOW and X BLEED highlighted under simulated mouse input but stayed in AUTO. The blue pump cover stayed closed. Physical operation is still open.

**Auto retraction** · At 200.07 kt the lever was still at 1 and native configuration was 1+F. Flap travel began by 200.16 kt. MSFS switched to CONF 1 at 201.63 kt. Flaps reached zero before the clean selection at 207.52 kt. See Cebu Pacific DSC-27-30-10 p. 3/6 and DSC-27-30-20 pp. 1–2, effectivity RP-C3900/1/2 and MSN 1967–1970.

**Gear** · After takeoff and again during a DOWN and UP cycle at 194 kt, the MSFS handle changed in the same recorded sample as the cockpit lever crossed halfway. Times from command were 0.29, 0.13 and 0.28 s. Doors closed at 15.28, 17.43 and 15.10 s respectively. Leg feedback differed from hydraulic travel by at most 0.42 percentage points. [WHEEL with gear down](Systems112-GearDown.jpg).

**Speedbrakes with FULL flaps** · AP1 and autothrust engaged at 3,000 ft, 172–173 kt. Half handle gave 10.4° on panel 1 and 12.5° on 2–6. Full handle gave 16.7° and 20.0°, with 38.9% native input and no disagreement. [F/CTL](Systems112-Full-Flaps.jpg) displayed six extended positions on each wing. [Wing view](Systems112-Full-Wing.jpg) shows the two animated groups. The exact reduced ratio remains provisional.

**High lift** · The MSFS configuration index tracked the lever sequence correctly. Actual slat/flap travel in degrees settled at 15.34/8 for 1+F, 15.34/0 for 1, 18.75/12 for 2, 18.75/16 for 3 and 23/32 for FULL. [Cebu Pacific DSC-27-30-20 p. 1/6](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022#:~:text=DSC-27-30-20-00000498.0004001) gives 16/8, 16/0, 20/14, 23/22 and 23/32. Correct the intermediate travel and check the E/WD targets, load relief and VFE NEXT separately.

### Systems 111 exterior spoilers

Aircraft [9e8c511e](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/9e8c511e9d0160d2f8a36d5cdc64b3eb70a889b6) · MSFS 2024 1.9.37.0 · CYYT runway 10 · isolated Systems 111.

The previous exterior clip drove **both** outboard banks from one side. Each wing now animates panel 1 from its own actuator and the outboard surface from the mean of actuators 2–6. The build scales the existing 35° animation tracks to the controller’s 50° range on LOD 0 and 1. All 808 rotation samples passed the export check. The underlying model still has two moving sections per wing. Six actuator readings do not imply six separate exterior meshes.

At rest with the handle retracted, full sidestick moved spoilers 2–6 to 35° on the commanded side alone. Panel 1 stayed down on both wings. The native symmetric spoiler input stayed at zero.

**Manual speedbrakes** · Each wing was photographed parked, clean at 235 kt and in CONF 2 at 194 kt, at zero, armed, quarter, half, three-quarter and full lever. All 36 captures matched the recorded camera, configuration and handle. The lever moves continuously. Numbers below are rounded actuator angles for panel 1 and panels 2–6. See Cebu Pacific DSC-27-10-20 p. 8/14, speed brake control, ident 00000234.0005001. The FCOM calls for reduced travel in CONF 2, 3 and FULL. The exact two-thirds ratio in this build remains provisional.

| Configuration | Half lever | Full lever |
| --- | ---: | ---: |
| [Stationary](Systems111-Other-Ground-Full.jpg) and [clean at 3,000 ft](Systems111-Other-Air-Full.jpg) | 15.6° / 18.8° | 25° / 30° |
| [CONF 2](Systems111-Other-Conf2-Full.jpg) and [CONF 3 at 181 kt](Systems111-Fctl-Conf3-Held.jpg) | 10.4° / 12.5° | 16.7° / 20° |
| FULL flaps at 173 kt | No symmetric response | No symmetric response, SPD BRK DISAGREE |

**Open at this revision** · FULL exposed a separate inhibition from actual flap travel. Earlier controller tests supplied the configuration word alone. The repeat with actual flap position reproduced the inhibition on all three controllers with AP on and off. Also, the ground FMGC lamp sequence produced a latched AP OFF warning before any crew engagement. Verify both fixes on a subsequent build.

**Landing gear** · [WHEEL during normal extension](Systems111-Extending.jpg) showed all three units in transit. Following UP after takeoff, then DOWN and UP at 194 kt, doors closed after 14.7, 16.8 and 14.5 seconds respectively. All native leg positions stayed within 0.6 percentage points of hydraulic feedback. The cockpit lever completed travel in under 0.6 s. MSFS handle indication changed after 11.6, 3.5 and 11.5 s because it followed leg travel. Correct the handle feedback separately and repeat. No touchdown, stopping distance or automatic ground deployment result here.

### Systems 110 normal controls

**Aircraft ef785349 · MSFS 2024 1.9.37.0**. The ground-spoiler logic now uses the two main-gear compression inputs, separately from nose gear. A provisional two-second filter prevents an initially parked aircraft being treated as a landing. The inherited half-lever cap with the autopilot engaged has been removed. AP and autothrust tuning are separate.

Compiled controller checks covered both touchdown orders, immediate and delayed wheel spin, reverse selected early or late, one-leg partial deployment, retraction, the 72 kt boundary, five flap settings, roll and speedbrake combinations. The 2/3 reduction in CONF 2, 3 and FULL is provisional. The model still groups exterior panels. MSFS approach and rejected takeoff checks remain open.

The RMP 3 XML now places the explanatory comment outside the calculator expression. The test parser keeps comments so that any future interruption of the expression is detected. The hydraulic door controllers supply separate forward and aft uplock signals to the flyPad.

At Frankfurt D1, selecting VHF 1 on [RMP 3](Systems110-Radio.jpg) lit SEL on the left and overhead units. VHF 2 moved the indication to the right and overhead units. VHF 3 cleared all three. Each request cleared. The test used simulator commands. Direct 3D button input still needs checking.

Both hydraulic doors reached uplock independently. Selecting the [open aft door](Systems110-Uplock.jpg) on the flyPad changed its indication to [UNLOCKED](Systems110-Closing.jpg) during travel. The forward door stayed locked. The aft lock engaged after about 17 seconds and cleared the inhibit. Heating in cold air and an actual GSX service cycle remain open.

**Speedbrake lever at CYYT** · In MSFS with the aircraft parked and again near 3,000 ft, 235 kt, clean, AP1 engaged, the right channel feedback was as follows. Angles are actuator readbacks converted to degrees. The native input is the common simulator axis. It does not measure a hinge in the exterior model.

| Lever | Parked 1 / 2–6 | Flying 1 / 2–6 | Native parked / flying |
| --- | ---: | ---: | ---: |
| Retracted or armed | 0 / 0° | 0 / 0° | 0 / 0% |
| ¼ | 7.6 / 9.1° | 7.6 / 9.1° | 17.8 / 17.7% |
| ½ | 15.6 / 18.8° | 15.6 / 18.8° | 36.5 / 36.5% |
| ¾ | 20.3 / 24.4° | 20.4 / 24.4° | 47.4 / 47.4% |
| FULL | [25 / 30°](Systems110-Ground-Full.jpg) | [25 / 30°](Systems110-Air-Full.jpg) | 58.3 / 58.4% |

In 109 the last two clean-flight rows were identical to the half-lever row. In 110 the controller now follows the handle throughout the range. The right exterior outboard section still appeared almost flush in the photographs. Inspection of the mesh shows one inboard section and one shared outboard section per wing. Both outboard sections share a left animation. Correct the animation and compare again.

At 192–195 kt with the flap lever at 2 the four extension samples gave 5.1/6.1°, 10.4/12.5°, 13.5/16.2° and [16.7/20.0°](Systems110-Conf2-Full.jpg). The final native input was 38.9%. This checks the programmed reduction. Cebu Pacific DSC-27-10-20, pp. 7–9/14, specifies reduced travel without giving this exact calibration. The aircraft was held briefly after takeoff for setup. Samples were taken in moving flight. An initial AUTO FLT AP OFF indication with the AP already off cleared at engagement and remains under review.

### Systems 109 spoiler comparison

**Aircraft 99317803** · The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022#:~:text=The%20speedbrakes%20are%20spoilers%201%20to%206) illustrates the six panels in DSC-27-10-10, Control Surfaces, illustration 00000156.0004001. DSC-27-10-20 pages 8–9/14 distinguish lever demand, roll priority on panels 2–6 and automatic ground extension. Selecting FULL at rest does not demonstrate the automatic touchdown function.

The earlier F/CTL display repeated the fifth indication. Each wing now has six distinct hydraulic states. The sixth feedback read is within bounds. The two wing averages feed the existing symmetric speedbrake and differential roll paths. The original LOD00 model groups the outboard geometry. A separate indication for each panel does not guarantee independent movement in the exterior view. The control computer allocation, hydraulic routing and lift and drag calibration need further comparison. AP+AT finetuning stays separate.

| Offline controller outputs, zero roll | 0 | ¼ | ½ | ¾ | FULL |
| --- | ---: | ---: | ---: | ---: | ---: |
| Clean, panel 1 | 0° | 7.62° | 15.62° | 20.31° | 25° |
| Clean, panels 2–6 | 0° | 9.15° | 18.75° | 24.38° | 30° |
| CONF 2, panel 1 | 0° | 5.08° | 10.42° | 13.54° | 16.67° |
| CONF 2, panels 2–6 | 0° | 6.10° | 12.50° | 16.25° | 20° |

A native controller fixture exercised all five detents of the flap lever, three controller pairs, extension and retraction, with roll orders of 0° and ±15°. The manual specifies the clean maxima and a reduction in CONF 2, 3 and FULL. The two-thirds factor in these three configurations is an estimate. Intermediate lever points sample the inherited demand curve.

**MSFS 2024 1.9.37.0 · Systems 109 · CYYT runway 10.** Both engines running, three hydraulic circuits near 3,000 psi, flaps up. These are manual speedbrake commands. Automatic lift dumping on landing is a separate function. In flight AP1 and autothrust held approximately 235 kt and 3,000 ft for the extended settings.

| Lever | Parked 1 / 2–6 | Clean flight 1 / 2–6 | Native input parked / flying |
| --- | ---: | ---: | ---: |
| Retracted or armed | 0° / 0° | 0° / 0° | 0 / 0% |
| ¼ | 7.6° / 9.1° | 7.6° / 9.1° | 17.8 / 17.8% |
| ½ | 15.6° / 18.8° | 15.6° / 18.8° | 36.5 / 36.5% |
| ¾ | 20.3° / 24.4° | 15.6° / 18.8° | 47.4 / 36.5% |
| FULL | 25° / 30° | 15.6° / 18.8° | 58.3 / 36.5% |

The six symbols per side changed from bars to triangles. The full-lever plateau above half was reproduced offline by changing just the AP-engaged input in the spoiler computer. The FCOM gives reduced travel for CONF 2, 3 and FULL. The inherited AP cap needs a separate correction and live check. AP disconnected after retraction during deceleration before CONF 2. No CONF 2 result is claimed.

[Parked FULL](Systems109-Ground.jpg) · [Airborne FULL](Systems109-Air.jpg) · [Flight controls](Systems109-Fctl.jpg)

### Systems 108 radios and cargo

**Aircraft 64d91831 and 1dcd2ca3** · Reciprocal VHF SEL logic is included. Live testing found that the lights stayed off. The flyPad has individual forward, aft and bulk cargo requests. The two powered doors report lock and position to DOOR/OXY and the ventilation controller. Bulk operation is simulated manually. The native loader command still operates forward and aft together. The native exterior animation remains shared.

The isolated Systems build passed 41 unit tests. Compiled checks covered 25 door and ventilation cases, 27 MCDU and active-plan cases, four sets of 256 WHEEL cases and the flyPad weight scale. The radio logic was also exercised offline across 1,536 combinations.

### Systems 109 parked checks

**EDDF D1 · MSFS 2024 1.9.37.0 · 99317803**. The aircraft stayed parked with the brake set. The test used the remote MCDU through SimBridge, flyPad controls and guarded simulator commands. Automated mouse inputs did not establish direct operation of the overhead guards or rotary switches.

| Check | Result and remaining work |
| --- | --- |
| [BLEED](Systems109-Bleed.jpg) | With 150 on INIT A, APU bleed commanded 125%. Both packs closed during start. When both engine bleeds supplied the packs, AUTO commanded 90% at 150, 100% at 300 and the 999 input boundary, and 80% at explicit zero. CLR blanked the field and restored the empty cabin count. Check CLR with passengers aboard. The AUTO curve is provisional. |
| Selector and supply priority | HI and LO commanded 120% and 80%. With LO selected and pack 1 switched off, pack 2 commanded 125%. |
| [WHEEL before](Systems109-Empty.jpg) and [after charging](Systems109-Charged.jpg) | The three pumps each reached 3,000 psi. Empty, the accumulator did not produce ACCU ONLY. After blue pressure decayed, the accumulator retained 3,000 psi, the two brakes held 2,103 psi and ACCU ONLY appeared. |
| [flyPad](Systems109-Payload.jpg) and [FUEL](Systems109-Fuel.jpg) | The scale showed even 20 t divisions. ZFW 127.0 t and 26.2% agreed with the MCDU. After INIT B, the FUEL page and lower strip agreed at 136,900 kg and 25.3% CG. Verify the planned marker with a different load. |
| [Cargo](Systems109-Door.jpg) | The flyPad opened the forward door independently. Individual commands gave masks 256, 512 and 1024. The paired loader gave 768, leaving bulk closed. Inhibition cleared after relocking. The flyPad reported OPEN during travel. Retest the uplocks, GSX service itself and heating in colder air. |
| [Radio](Systems109-Radio.jpg) | RMP 3 selected VHF 1, 2 and 3. All three SEL outputs stayed dark and the final button request persisted. The offline test missed this discrepancy. |

### Systems 107 overhead alignment

[Model 1f953519](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/1f95351965e71ed17c9d819a0a4217c8c0bbf52e) centres the three R05 cargo knobs and four C06 AIR knobs on their rotation axes. The earlier placement used the grip outline, leaving the R05 pivots approximately 0.8–1.1 mm off centre in the front view. The cargo knobs now follow the slope of the right panel. Their animation tracks are separate from the centre knobs.

| R05 before | R05 with covered shaft openings |
| --- | --- |
| ![Earlier cargo panel](R05-Before.png) | ![Centred cargo selectors](R05-After.png) |

**Model checks** · Each circular R05 opening is 8 mm across, a modelling assumption. The flange covers it and the scale sits outside. The reading light dimmers also have smaller concealed backing discs. All seven AIR and cargo knobs cleared the face in the keyframe checks. The circularity survey covered full rims and their backing layers across the three columns. It excluded rectangular apertures, keyways and the outer texture boundaries of 12 lighting surfaces. The 116 existing edge seats fitted semicircles within 0.01 mm in the local planes. These checks cover model geometry only. Simulator appearance and interaction still need verification.

### Systems 106 pack controls

[Aircraft 349a5f23](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/349a5f23882b96c1508f24e007a3993e5c1dc519) includes both Systems 105 display corrections. The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) describes the crew controls in DSC-21-10-30, DSC-21-10-50, DSC-22_20-50-10-28 and DSC-29-20.

| Input | Expected response and model assumptions |
| --- | --- |
| C09 green, blue and yellow ON | First click on a closed cover or through its opening lifts the cover. A separate press sends a momentary request. The controller owns the run latch and lamp. The modeled full travel and 250 ms pulse are implementation choices. |
| INIT A 4L | Enter 0–999. An empty scratchpad recalls an existing number. Only the active plan supplies the controller. CLR uses the loaded passenger count in this model. An explicit zero remains valid. Editing this field does not board or remove anyone. |
| C06 on two engine bleeds | LO commands 80% and HI 120%. AUTO uses the entered count. The provisional schedule increases from 80% at zero passengers to 100% at 300 and remains there above 300. The FCOM does not give the exact curve. |
| One pack or APU bleed | Normal demand rises to 125% regardless of selector. Valve feedback accounts for a single open pack even with both selected. Temperature and bleed protection can reduce demand. BLEED indicates measured flow, which can differ from demand. |

**Offline checks** · 32 INIT A, active plan and memo cases, all three cover and spring return paths, both three-position selectors and three focused Rust tests. The full-cabin case produced 204 forward and 232 aft without overflowing a signed byte.

**Build** · The isolated 349a5f23 package passed 38 project tests, generated host checks against published and clean main, and 256 WHEEL display cases. Live checks are scheduled with the updated model.

### Systems 104 MSFS checks

[Aircraft 10b3e0bc](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/10b3e0bc648764f3160ecd6cc792b7996088d3f6) · MSFS 2024 1.9.37.0 · Normal operation only. The flight and gate runs used the same isolated aircraft. Failures, emergency switching and resets are deferred.

**APU and trim supply** · The aircraft started upright on CYYT runway 10 with both engines running. The APU initially used the trim pipe. The forward pump took over with the isolation valve open 119.9 simulated seconds after MASTER ON. With 32,902 kg displayed, the two inner tanks differed by 57.44 kg before rounding. APU demand of 51.39 kg, the engine burn difference and the initial imbalance account for it. Automatic aft transfer began at 25,502 ft pressure altitude, and the APU returned to pipe feed. The flight ran at 1× through source changes and 2× for part of alignment and climb.

![APU source and trim tank trace](Systems104-Flight.svg)

**Displays** · The flyPad showed 35,641 kg on the runway including 1,501 kg in the trim tank. The current payload read 199,550 kg and 27.24% MAC a little later. Without a validated ZFW and ZFWCG, the ground FUEL page showed dashes and the strip showed 199,500 kg and 27.2%. In flight both ECAM readouts showed 196,500 kg and 27.6%, with two downward green arrows and 1,610 kg in the trim tank. The flyPad also showed the rising trim quantity.

**Descent and APU shutdown** · The flight reached 27,007 ft. Forward transfer began at 24,501 ft on descent with 2,042 kg in the trim tank. The APU switched to trim tank supply. ECAM showed upward arrows, 196,300 kg and 28.5% MAC. Net trim rates averaged 179.7 kg/min aft and 183.6 kg/min forward. The recording ended at 21,282 ft with 1,746 kg remaining in the trim tank. It covers the reversal, not a complete emptying or landing. Fuel flow stopped 15.0 simulated seconds after MASTER OFF. One sample showed an indeterminate source as the valve moved at cutoff, followed by trim selection during spool-down with zero flow. Check this transient again.

**Fuel and balance** · Across 8,056 samples all six flyPad tank inputs agreed with the simulation. The final tank debit differed from engine and APU consumption by 0.0023 kg, with a peak residual of 0.241 kg. The flyPad weight was 1.72–2.85 kg lower than the native value and its CG was 0.020–0.037 percentage points higher. Recomputing CG changes from the initial balance and tank moments gave a maximum difference of 0.0059 percentage points. These are internal consistency checks. The exact A330-941 target curve and emergency supply remain open.

**EDDF D1** · Both engines were stopped, the parking brake was set and the preset completed ADIRS alignment. SimConnect commanded the panel inputs. Automated mouse clicks did not operate the green guard or the MCDU keys. The remote MCDU stayed blank after a late connection. Direct operation, INIT A PAX NBR entry and clearing, and ground FUEL with validated INIT B weight remain open.

| Normal command | Observed in MSFS 104 |
| --- | --- |
| C09 yellow, then green, then blue electric pumps, one at a time | Each circuit reached 3,000 psi. Yellow and green left the accumulator at the 14.7 psi baseline. Blue charged it to 3,000 psi and provided 2,101 psi at each parking brake. WHEEL displayed ALTN BRK under blue pressure. After shutdown it showed ACCU ONLY and brake pressure held during the observation. |
| C06 LO, HI and AUTO on APU bleed | E/WD data contained the corresponding LO and HI memos, which cleared in AUTO. Demand stayed at 125% with both packs supplied. [Engine bleed retest](#systems-109-parked-checks). |
| Crossbleed SHUT, OPEN and AUTO | BLEED showed 34 psi left and 0 right with SHUT. The right valve closed and flow went to zero. OPEN restored both packs. AUTO held the valve open with APU bleed and both flows returned to approximately 125%. |
| Cockpit and cabin temperature selectors | Both responded. With cockpit selection fixed, cabin cold closed both cabin trim valves after about 55 seconds. COND showed 17°C against 16.6°C in the ducts. Cabin warm reopened both valves to about 85% within nine seconds while cockpit trim stayed closed. Check longer-term regulation. |

**Systems 105 WHEEL correction** · [Source 02a1ca77](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/02a1ca77469852496f3acd76976e970c6ce4b7b4) stops WHEEL from treating the 14.7 psi empty-circuit reading as available accumulator pressure. The display now uses the model’s 1,000 psi gas precharge as a provisional boundary. The separate low-pressure caution is unchanged. The revised condition passed 1,024 offline display cases and a replay of the 6,340-sample gate recording. Repeat the empty, charged and isolated checks in MSFS.

**Systems 105 chart correction** · [Source a2b4b697](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/a2b4b697ecfde5f419ed32af0adf4f3a079e0106) aligns the A339 flyPad weight labels with the grid. The old 22% spacing disagreed with the 12.5% interval used to plot weights and cut off the lower labels. The change leaves the mass, CG and plotted points unchanged. Eight label positions, eight legacy offsets and six plotted masses checked offline. Verify the corrected chart in the next simulator build.

### Systems 103 and 104 normal controls

The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) distinguishes the pilot selection from the controller demand and the resulting airflow. The simulator tests below use the same distinction.

| Control | Implementation | Evidence and limits |
| --- | --- | --- |
| [C09 electric pump ON](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/6ab06ad13a0033cfe5aea635c029aa376007fc1f) | DSC-29-20. Each cover has its own animation and interlock. Opening it does not operate the pump. The spring-loaded ON press returns independently of cursor movement. The hydraulic controller retains the operating command and drives the lamp. | All three XML paths exercised offline with closed and open covers, repeated presses and release. A 250 ms pulse and the cover travel are modeling choices. |
| [C06 pack flow](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/10b3e0bc648764f3160ecd6cc792b7996088d3f6) | DSC-22_20-50-10-28 and DSC-21-10-30. INIT A line 4L accepts PAX NBR from 0 to 999. Only the active plan supplies the pack controller. CLR falls back to loaded headcount. Neither operation alters passenger mass, CG or cabin heat load. | DSC-21-10-50. LO and HI select 80% and 120%. Single pack or APU bleed normally commands 125%. Green E/WD memos follow LO or HI selection. AUTO clears them. BLEED shows measured flow. The precise passenger-to-flow curve and the fallback are provisional. |

**Offline checks** · 30 input, active plan and memo cases. Both builds include the earlier fuel and brake changes. The WHEEL checks exercise display logic separately from the simulator. The template inventory found references for 32 animated overhead knob meshes and 25 switch meshes. These are model nodes. A binding alone does not establish correct mouse interaction.

**Build checks** · See the [subsequent results](#systems-104-msfs-checks). Each of the two builds passed 38 project tests. The final package also passed the 256 WHEEL display cases. Both generated hosts matched the clean and published controls after the reviewed changes.

### Systems 102 emergency power and brakes

[Aircraft ec6b1b49](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/ec6b1b49573feedd800342004f339ff82a4c9bf2) includes Systems 101. Reference sections in the [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) include DSC-24-20, DSC-32-20 and DSC-32-30.

| Change | Implemented | To verify |
| --- | --- | --- |
| Electrical | BSCU channel 1 uses the DC shed landing recovery bus. Captain windshield heating follows the emergency recovery and shed supplies. The EMER GEN memo follows generator output. EXT PWR considers both connectors and turns amber with both engines running. | Compare emergency generator TEST, LAND RECOVERY and RAT-only operation. Channel 2 uses DC 2 provisionally. Confirm the actual wiring, landing light and other shed loads. |
| Hydraulics and brakes | Green supplies steering and normal brakes. Blue supplies alternate and parking brakes. Actuator return volumes follow those circuits. Loss of both BSCU feeds or both hydraulic sources removes antiskid. | [Blue recharge confirmed separately from yellow](#systems-104-msfs-checks). Check pedals, decay, repeated stops and steering authority. Accumulator capacity and the pressure thresholds still need calibration. |
| WHEEL and warnings | Left wheel sensors map to 1, 2, 5, 6 and right to 3, 4, 7, 8. WHEEL uses channel, pressure and switch inputs. The brake accumulator warning follows blue pressure. | [Alternate and accumulator-only checked](#systems-104-msfs-checks). Retest the empty indication and normal braking. Check temperatures and warning timing in motion. |

**Offline evidence** · Both aircraft builds passed 38 project tests each. Generated SystemsHost and ExtrasHost matched the published and clean controls after accounting for reviewed changes. The compiled WHEEL display passed 256 synthetic combinations of two BSCU feeds, green and blue pressure, accumulator pressure, antiskid selection, ground state and one engine input. This exercises the display functions only. It does not measure braking performance or prove simulator bus routing.

### Systems 101 fuel supply

[Aircraft 41981206](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/41981206b6eb92045a8b9b41854120f6895d0204) · [Cebu Pacific FCOM, effective 16 June 2022](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022). Simulator development only.

- **Emergency supply** · DSC-28-10-50. Independent electrical loads for the two No. 2 pumps. The emergency contactor and pump selection route the load. The RAT speed cutout applies below 260 kt. LAND RECOVERY also sheds pump supply.
- **APU** · DSC-28-10-100, DSC-28-20 and DSC-49-20. The source controller distinguishes left collector, trim pipe and trim tank. The selected supply goes to the APU controller. Valve 8 is commanded at master selection. The FUEL page compares the command, position and delivery. Aft transfer already debits the source, so only the unconsumed fuel enters the trim tank.
- **CG and GW** · DSC-28-10-90 and DSC-22_40-50. Aft monitoring uses the flight envelope in the flyPad WV900 configuration above 20,000 ft, clean with speedbrakes retracted. FUEL EXCESS AFT CG requests a red warning and the FUEL page. The FUEL page follows the status strip’s whole-unit rounding then truncation to hundreds.
- **Bench checks** · 38 project tests, 14 simulated electrical and alert transitions, two 100,000-case balance sweeps, 147,456 trim capacity and inhibition cases and an envelope check at every whole kilogram from 127 to 251 t. An independent moment calculation using the six tank positions, the initial aircraft CG and the model’s 23.19 ft chord predicted the earlier 100C flight to within 0.007 percentage points over 6,603 samples.

**At the end of Systems 101** · Check forward and aft APU feed, isolation and failure fallback, gross weight and CG on flyPad and ECAM, trim transfers with APU demand, emergency crossfeed, L2 to R2 replacement, landing recovery and RAT-only shedding. The flight plots below are for Systems 100.

**Calibration limits.** The model uses simulator CG as a proxy for the independent FE estimate. The nominal FCMC target still uses an [older A330 training reference](https://cockpitseeker.com/wp-content/uploads/goodies/ac/A330/330FCOM1.pdf#page=523), bounded at the onset of the modeled aft caution. The exact -941 target chart on DSC-28-10-90 p. 2 remains unverified. The six tanks have no separate pipe volume. For pipe draw without incoming transfer the left collector backs the line. The native APU line is metered where possible with a configured-rate fallback for the aft feed. Ground servicing retains control of tank quantities. Pump rates, physical split geometry and emergency electrical loads remain approximations.

### Systems 100 fuel integration

[Aircraft a50b55d2](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/a50b55d2be262dd24111a5488b6c6aa02a16e174) · [Controller tests](https://github.com/sodgaard/HW-A330-941-Aircraft/blob/a50b55d2be262dd24111a5488b6c6aa02a16e174/hdw-a339x/tests/InnerFuelTests.cpp)

The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) is the baseline for the centre-equipped aircraft. DSC-28-10-20 and -50 describe the collector cell, two main pumps, standby and crossfeed. DSC-28-10-90, -100 and DSC-28-20 guide the trim transfers, APU sources and indications.

Previously each engine required fuel in its **own** inner tank before its consumption was calculated, even with crossfeed open. The new calculation first determines demand, then charges the supplying section. The two engine totals still belong to their respective engines. The original CYYT engine loss was observed on the separate 41eace79-based approach experiment. Its cause cannot be attributed to this branch.

The simulator retains six native quantities. Each wing tracks a forward section and an aft section when the physical split feedback reaches SHUT. The collector gets priority up to approximately 1,000 kg. Equal division of the excess, relative pump flows and aft receipt of transfers are provisional. Native suction is retained at the collector. No additional CG moment is calculated within a wing. The APU uses the trim tank for an available forward delivery or above FL255 in flight with fuel available. The pipe has no independent stored volume. Its ground draw is approximated at the collector. The trim CG target remains an approximation pending a readable neo calibration chart.

**Bench verification.** The regression suite checks both crossfeed directions with an empty local tank, isolated and joined sections, standby and emergency replacement, APU sources and a synthetic 1,500 s low-inner run with go-around demand. It passed 100,000 section and 100,000 wing mass cases and 147,456 trim capacity and inhibition cases. The build passed 38 application tests. To reproduce the new C++ cases, compile `hdw-a339x/tests/InnerFuelTests.cpp` as C++17 with `hdw-a339x/src/wasm/fadec_a339x/src/Fadec` on the include path.

**MSFS 2024 1.9.37.0 · CYYT runway 10 · [a50b55d2](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/a50b55d2be262dd24111a5488b6c6aa02a16e174)**

The low-inner start used 2.3% in each inner, full outers and empty centre and trim. Automatic outer transfer was already part of C08. In the 7,164 samples below, the engines remained lit from the stationary checks through takeoff, climb to 3,000 ft, descent, a gear-down straight-ahead go-around near 2,000 ft and level flight at 4,000 ft. Part of the last segment ran at 2×. This tests the starting distribution and go-around demand without matching the earlier ILS trajectory or reload history.

![Outer and inner tank masses in the CYYT low fuel run](Systems100-Fuel.svg)

| Sample | Left inner kg | Right inner kg | Left outer kg | Right outer kg | Total kg |
| --- | ---: | ---: | ---: | ---: | ---: |
| First recorded running state | 787 | 787 | 2,914 | 2,914 | 7,402 |
| Go-around | 1,294 | 1,224 | 2,084 | 2,083 | 6,685 |
| At the earlier experiment’s approximate starvation FOB | 1,382 | 1,311 | 1,575 | 1,575 | 5,843 |
| End | 1,434 | 1,361 | 1,404 | 1,404 | 5,603 |

- Over 1,219.9 simulated seconds the six-tank mass loss and change in the two engine totals differed by 0.024 kg at the end and less than 0.12 kg at any sample. The native tank quantities and flyPad inputs agreed. ECAM FOB differed by at most 0.084 kg before display rounding. On the SD the six displayed values summed to 6,440 kg at the 4,000 ft check. A separate flyPad screen comparison is still needed.
- With crossfeed open, switching either wing's two main pumps and standby off moved the full draw to the opposite wing. Shutting both split valves separated main draw from incoming outer transfer. Each forced outer valve failure stopped only its own transfer. Both recovered on clearing the faults.
- The observed moving takeoff peak was 282 kg/min combined and go-around peak 272. Each open outer valve delivered 75 kg/min. This is a provisional constant flow. DSC-28-10-70 describes gravity transfer and the 3,500–4,000 kg control band. The unusually low initial quantities also met the low-level and outer-transfer alert conditions despite continuing flow.
- A single injected main pump failure exposed a second LO symbol. The controller requested standby but the native switch stayed off. A direct diagnostic command produced 25 psi. The original SD also left low inner quantities green.

**MSFS ground retest · [73636047](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/73636047e6b683143bb244bc563d27270ed6c1ea)**

Moving emergency crossfeed to its own XML update restored standby control. With crossfeed closed, injecting left main 1 and then right main 1 separately started the respective native standby motor at 25 psi. After recovery the motor stopped, the pressure fell to zero and the standby symbol returned to a green horizontal bar. ECAM showed a single LO on the failed right main, a green running standby, both low inner quantities in amber at 850 kg each, the two outers in green at 2,840 kg each and total FOB 7,380 kg.

A subsequent high-fuel saved-flight reload produced an inverted aircraft. The inverted run was discarded. After correcting the stationary test pose and checking the runway view, a separate 60.6 s diagnostic recorded 26.42 kg of engine consumption without a corresponding tank debit. This exposed a regression in the new accounting when all transfers and the APU were inactive. The high-fuel flight was deferred until the correction below.

**Engine-only correction · [23996a88](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/23996a88f6a760612aefb416e9b1d1c9bcfbb87f)**

Both inner masses now carry forward on every simulated engine cycle, independently of inter-tank and APU flow.

The first 100C load also inverted. In the B and C saved flights both degree symbols in the coordinates had been corrupted by text conversion. After restoring the original bytes, a fresh menu load placed the aircraft upright on runway 10 before and after Ready. This test used the clean load. The earlier recovered session with an LGCIU fault is excluded.

During the first 418.5 simulated seconds on the brakes the six tanks lost 182.41 kg and the two engines recorded 182.41 kg used, with all transfers inactive. The peak combined moving takeoff flow was 282.76 kg/min. This was a selected-mode test without a programmed route or entered ZFW. It included a brief position and attitude hold above 500 ft AGL, then AP1 and autothrust, with 2× during part of alignment and the climb.

The aircraft climbed at 269 kt in OP CLB to FL270. A separate trace of the valve commands and feedback captured the aft transfer starting between 25,494 and 25,501 ft pressure altitude. With the centre empty, both inners supplied the trim tank equally. Its mass rose from 1,501 to 2,133 kg and CG moved from 27.41 to 28.73% MAC. The SD showed two downward green arrows, an open trim path and 1,580 kg in the trim tank during filling.

On descent between 24,501 and 24,497 ft, the inlet closed and the isolation valve opened. Both green arrows reversed and both inner quantities increased. The display showed 2,100 kg in trim and 32,500 kg FOB. By 23,060 ft, 132 kg had returned forward and CG was 28.46% MAC. All 1,673 valve samples agreed with the two commands. The measured transfer rate was about 3.04 kg/s in either direction.

![Altitude, trim tank mass and CG through FL270 and the start of descent](Systems100-Trim.svg)

Across 6,603 samples including the final test hold, both engines continued running. The six tanks lost 3,171.78 kg over 1,463.7 simulated seconds. The discrepancy against the change in fuel used peaked at 0.365 kg and ended below 0.003 kg. ECAM FOB agreed within 0.144 kg before rounding. FUEL showed 196,600 kg GW when the footer showed 196,500 kg in one climb sample. Check rounding and update timing. Both showed 196,400 kg during the descent check.

**At the end of Systems 100.** Verify emergency power and APU source changes in MSFS, flyPad screen values, controller behaviour with valid FMS destination and ZFW, full forward transfer and landing. The tablet remained dark under automated input. The flight demonstrates transfer direction and altitude switching. It does not calibrate the neo target curve, pump rates, section geometry or gravity flow.

### Door monitoring and aft panels

**Systems 98** · [Aircraft a2c24825](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/a2c2482597a7f77c319777544e8b676ff79ea1a1) · [Overhead](Overhead.jpg?v=1f953519)

The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) lists DOOR SW OVRD as fitted in GEN-IFIT 00016973. DSC-52-10-80 and DSC-52-20 describe door monitoring, the two indications and the pressure interlock. DSC-52-30-20 covers the separate cockpit door controller. DSC-24-10-20-40 locates the actual circuit breakers in the electronics bay.

The [Air Mauritius A330-941 lamp test](https://www.wp.maufox.net/mk-a330neo/) places 281VU directly aft of 261VU and shows a spacer and one round fitting above 540VU. The [neo drawing](https://www.flightvectors.com/resources/A330-NEO-Cockpit-Poster-50.jpg) supports the relocated controller and second fitting. Neither identifies the purpose of both fittings on Cebu aircraft. The twin plate remains passive.

- One simulated failed proximity input can be overridden. An actual opening takes precedence. [AAR MEL 52-71](https://pdfcoffee.com/a330-mel-rev18tr120nov2019pdf-pdf-free.html) informs the 30-second door cycle, cancellation on reopening and end-of-flight reset. The simulator uses door travel as a proxy for inspection and shutdown after landing for the end of flight.
- The [A330/A340 ATA 52 training reference](https://www.scribd.com/document/1101171078/A330-340-52-L3-E) informs the redundant PSCU channels, one-second paired reset and approximately 60-second restart. Invalid data uses amber crosses, white labels and XX slide indications. A failed proximity switch gives an unlocked indication. The channel feeds use DC 1 and DC ESS pending wiring data.
- Eleven door positions share four native cabin inputs and one common cargo animation, with individual simulated inputs for unrepresented openings and failures. The pressure interlock acts only on the ground with an engine running. Native opening signals independently block both packs. An airborne fault cannot command this ground interlock. Exact flight-phase inhibits, pressure-controller priorities, separate cargo animations and standby supply modelling remain open.

Tested in MSFS 2024 1.9.37.0 at EDDF D1. The ground test used SimConnect for switch and fault inputs and the native simulator exit command for 2L. Automated pointer input did not actuate the pushbutton, so physical mouse operation is still open. All 35 tests in the five selected build suites passed.

| Check | Observation |
| --- | --- |
| [Reset panels by day](MSFS98-Aft.jpg) and [night](MSFS98-Night.jpg) | The two banks retain 11 connected inputs. Yellow INOP caps identify 36 dummies. A separate INOP label marks the twin fittings. The independent cockpit-door MID lamp responded during the PSCU restart. |
| [ARM](MSFS98-Arm.jpg) and [OVRD](MSFS98-Override.jpg) | Covered input was rejected. With one failed 2L input the first uncovered press gave white ARM. A premature repeat did nothing. After the native door opened fully and closed, the next press gave blue OVRD and cleared the unsafe indication. Reopening cancelled it. Two faults prevented arming. |
| [Open door](MSFS98-Cabin.jpg), [invalid cargo data](MSFS98-Invalid.jpg) and [both channels resetting](MSFS98-Reset.jpg) | Opening 2L produced a filled amber rectangle. Invalid forward cargo data produced one amber cross with a white label. Each single reset preserved data via the other channel. A paired reset gave 11 crosses and eight XX slide indications. Valid data returned 59.0 simulator seconds after release. |
| [Engines running](MSFS98-Alert.jpg) and [fault cleared](MSFS98-Restored.jpg) | With both engines at 20.3% N1, 2L called DOOR/OXY automatically. Both pack valves closed, flow fell to zero and the outflow valves stayed fully open. The uncovered button could not arm the override. Removing the fault reopened the packs and returned the display to WHEEL. The unrelated takeoff-speed reminder was present before and after the test. |

In both ground runs the initial power preset was stopped at 96% with the APU running before injecting faults. The subsequent taxi preset completed. This ground check did not establish in-flight behaviour.

**Systems 99** · [Aircraft 65d93829](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/65d93829f7ddd95543071719058694958a7c9653)

An additional Systems 98 test with a 2L and a forward cargo fault produced the same PACKS + CAB PR NOT AVAIL message twice. The warning computer now combines that line after processing cleared and recalled messages, retaining both individual door titles.

In MSFS 2024 1.9.37.0 at EDDF D1, [the corrected ECAM](MSFS99-Pair.jpg) showed both titles and one shared line at idle. All eight states passed, including leaving the cabin or cargo fault as the sole fault, clearing both and repeating the pair. Both pack valves stayed closed for either fault and reopened after the last cleared. No duplicate appeared in the 204 samples with both inputs active. The first run had 75 duplicate samples. All 38 tests in the five selected build suites passed. Physical CLR and recall inputs still need a cockpit check.


### Overhead radio management

The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-23-10-20 and DSC-34-10-30-30, distinguishes radio control from navigation backup. RMP 3 uses the active frequency of the selected simulator radio. It maintains its own VHF 1 and 2 presets and uses native standby on COM 3. NAV is inactive by design. The VHF model uses the 8.33 kHz channel sequence. The Overhead Radios camera follows the existing instrument views. The VHF 3 swap uses the simulator’s [COM3_RADIO_SWAP event](https://docs.flightsimulator.com/html/Programming_Tools/Event_IDs/Aircraft_Radio_Navigation_Events.htm).

Offline execution of the XML covered all 160 channel positions in each direction on all three radios, MHz limits, six transfers, power gates and 2,604 digit checks, the lamp test and both DATA transfers.

MSFS 2024 1.9.37.0 at EDDF D1. Both tests used the verified Systems 91 package (827be86c), changing only the cockpit files, camera and the two package indexes. On [7b7f1564](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/7b7f156407ebf6d3eab375cea30477a6a80c4078), VHF 1 and 2 presets operated independently of the pedestal and the overhead tuned VHF 3 with both pedestal switches off. COM 3 reported zero for DATA, leaving a blank active window. The first camera was too wide.

[db05c979](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/db05c979c5aad776207c4dd9671ff652e54e1d8f) adds the DATA indication, a tighter view, a lamp test and clearance between the power switch and ADF.

The follow-up run recorded 2,087 samples. The tests used controlled simulator inputs at the gate.

- [Unpowered](Rmp97-Cold.jpg) and switched-off windows stayed blank. The [lamp test](Rmp97-Lamps.jpg) lit all digit segments and the three VHF indicators.
- [VHF 1](Rmp97-Frequency.jpg) selected 121.955 standby while the pedestal retained 121.950. [VHF 2](Rmp97-Vhf2.jpg) selected 125.850 while the pedestal retained 124.850. Neither active frequency changed.
- With both pedestal RMPs switched off, the overhead tuned from [DATA and 124.850 standby](Rmp97-Data.jpg) to 124.855 standby, then swapped to [124.855 active and DATA standby](Rmp97-Voice.jpg). Both pedestal VHF 3 standby values followed each transfer.
- The [VHF3 VOICE memo](Rmp97-Memo.jpg) was present for 260 of 261 voice samples and [cleared on return to DATA](Rmp97-Cleared.jpg). It was absent for all 720 powered VHF 3 DATA samples. The three radio switches, simulator frequencies and pedestal presets matched their initial values before shutdown.
- Two automated clicks highlighted VHF 2 but did not change selection. The simulator input selected it correctly. Verify with a physical mouse.

DC 2 is provisional. The model does not yet implement HF, AM, CPDLC LOAD, 25 kHz preference, inter-panel failure routing or the reciprocal SEL lights on the pedestal. The test did not verify physical knob operation, microphone or headset sound.

### Passenger systems and audio

The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-25-20-10, DSC-25-20-20 and DSC-25-20-50, supports a single PAX SYS control and separate wireless inhibition. This model uses the single-switch fit. The TAP photograph establishes the panel order, but its extra communication switches are operator options. ACP 3 and its 29 control groups moved 96 mm forward.

The XML logic passed 40,960 offline combinations of supply, switch, cabin cutoff, slats, ground state and flight phase. AC 2, the DC 2 lamp feed, excess cabin altitude as a backup decompression input and the selected slat option are provisional. Seat power, entertainment, outlets and connectivity are simulation outputs only. The cabin control and rapid decompression inputs are local test signals. No new ECAM caution was assumed.

MSFS 2024 1.9.37.0, EDDF D1. The [4ccd0540](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/4ccd0540e8b4cfc11ba7f2b0a58eb8667a631d81) cockpit files ran on Systems 91 (827be86c). Controlled simulator inputs and 2,519 samples confirmed the following.

- [PAX SYS normal](Pax95-Pax.jpg) with AC 2 available enabled the modeled services. [OFF](Pax95-Off.jpg) removed them. The 265VU wireless cutoff left seat power, outlets and entertainment available.
- Cabin cutoff and simulated decompression each disabled seat and outlet power. Entertainment and wireless stayed available. Seat and outlet power recovered on reset.
- With CAPT ON 3 and VHF 3 selected, the native captain transmitter index was 2 and COM 3 reception showed 65% volume.
- The PAX SYS label and border followed [100%](Pax95-Bright.jpg), [37%](Pax95-Dim.jpg) and [zero](Pax95-Dark.jpg) backlight. Both [split valves indicated SHUT](Pax95-Valves.jpg) and reopened before the [guard and lamp check](Pax95-Guards.jpg).

Physical mouse actions, headset output, actual cabin equipment and in-flight transitions remain unverified.

### Left overhead and inner tank split

The [TAP A330neo cockpit photograph](https://www.wp.maufox.net/a330neo/) places the split controls between EVAC and FLT CTL. The ELT is just aft of the door backup panel. The existing switch, guard and lamp were moved together. The former ELT location has a temporary cover. Its equipment fit needs a better aft reference.

The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-28-10 and DSC-28-20 page 6, distinguishes the amber ON command from blue SHUT feedback. In the model each valve travels independently, can stick in transit and holds its position without electrical power. The assigned DC 1 and DC 2 feeds and two-second stroke are provisional.

**Fuel flow remains common within each inner tank.** A real closed split valve separates the forward and aft sections, with aft fuel available through the standby pump. The present controls simulate valve position and indications only. The six-tank mass balance and engine feed are unchanged.

MSFS 2024 1.9.37.0, EDDF D1, [037aa0aa](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/037aa0aaf2e61758d61e2f242ee29e64870749be) cockpit model and XML on the verified Systems 91 package. The [ELT lamp](Left94-LocatorAft.jpg) operated without aircraft power. Closed guards rejected selection. Neither valve travelled without power. With [the left valve blocked](Left94-Jam.jpg) only the right reached SHUT, after 1.97 s. The left took 1.97 s after release. Both reopened on command. [Lamp test](Left94-Lamps.jpg) also illuminated PRIM 1 and SEC 1. The left bezel crowded the edge screw. Both switches and guards moved 13 mm inboard for the [clearance retest](Pax95-Valves.jpg).

### Data loading selector

The [Cebu Pacific A330 FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), GEN-IFIT and DSC-45-30 pages 2–3, identifies the 540VU DLSU for RP-C3900, RP-C3901, RP-C3902 and MSN 1967–1970. Its ON/OFF switch, display, PDL socket and PREV, NEXT and SEL keys differ from the earlier selector. The [neo drawing](https://www.flightvectors.com/resources/A330-NEO-Cockpit-Poster-50.jpg) informs the approximate location above the reset bank. Panel dimensions and socket placement are provisional.

The simulated display scrolls through twelve example targets. The list comes from the earlier fleet description on page 1. The neo entry does not confirm that list or ordering. SEL selects or deselects the displayed target. Scrolling leaves the current selection intact. DC 2, the ground gate, wraparound, SEL indication and clearing the target at power loss are modelling assumptions. The socket is visual only. There are no software uploads, database changes, file operations or added ECAM messages.

**MSFS 2024 1.9.37.0 · Frankfurt D1 · [61d58c95](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/61d58c95c136e28b046082f30580040e611d842c)**

This test used the model, binary and cockpit XML from the linked revision on the verified Systems 91 package, with the two package inventories regenerated. The cabin systems and avionics hosts were unchanged.

- The screen stayed dark without DC 2. A key request made while unpowered was discarded. Power-up displayed [FMGEC](Dls93-First.jpg). PREV wrapped to [EEC with SEL](Dls93-Selected.jpg). NEXT wrapped back and scrolling to [SATCOM](Dls93-Browse.jpg) left EEC selected.
- Selecting SATCOM replaced EEC. Pressing SEL again cleared the target. OFF reset the cursor and selection. Turning down [integrated lighting](Dls93-Night.jpg) left the [powered display readable](Dls93-Unlit.jpg).
- The [pedestal FAULT legend](Dls93-Upright.jpg) now fits in the original viewing angle. R15 and R16 received the same stroke and clearance changes as the other four aft IDs. All six remained visible in four fixed-camera frames. Motion and other viewing angles need further checks.

The switch and key tests used simulator variables at the input to the cockpit XML. Two automated mouse clicks on NEXT did not change the cursor. Manual mouse operation, airborne inhibition, and a live bus interruption with an active target remain unverified.

### Door status and emergency locator

The [Cebu Pacific A330 FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) identifies five door status lights in DSC-52-30-20 and a three-position ELT switch in DSC-23-40-30. L17 is the normal door controller indication panel. Each latch or pressure-sensor fault lights the affected position and the pedestal FAULT legend. A controller failure alone does not falsely identify a particular latch. The DC ESS supply, panel dimensions and exact operator fit remain provisional. No physical lock, decompression or access procedure is simulated by these fault lamps.

The ELT, first tested at L18 and now at L12, has a guarded ON selection, ARMED and momentary TEST/RESET. The simulated beacon has a separate battery state, a latched impact input and a shared ON TEST lamp. No emergency signal leaves the simulator. The one-second self-test is a visual approximation. The [simulator crash flag](https://docs.flightsimulator.com/msfs2024/flighting/programming-apis/simvars/miscellaneous-variables/) and a local simulation input stand in for the impact sensor. Neither is calibrated to an aircraft impact threshold. No new ECAM alert was inferred from these local indications.

**MSFS 2024 1.9.37.0 · EDDF D1 · [827be86c](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/827be86c39caf5ea9453925326ae67e83aaf7888)**

All 13 ground checks passed with controlled simulator inputs. The [middle latch](Door91-Latch.jpg) and [two pressure sensors](Door91-Sensors.jpg) lit the corresponding lamps. A normal controller failure produced the common fault with no spurious channel lights. Selecting backup isolated the fault. The normal controller recovered after clearing it. The [ELT](Door91-ELT.jpg) worked with aircraft power off, held its simulated impact state until reset and stopped indicating when its own battery was unavailable. [Night view](Door91-Night.jpg). Physical mouse operation and actual crash detection remain untested.

The E/WD now displays an underlined amber COM heading. With steady simulator time, [VHF3](Door91-VHF3.jpg) triggered at 30.09 seconds and [HF1](Door91-HF1.jpg) at 60.04 seconds. Both cautions cleared on release.

**Cockpit lettering · [b6fc66e1](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/b6fc66e1e22b26dceabf41a66bfacb90135c8573)**

L19, L20, R17 and R18 have wider strokes and more clearance from the panel face. L13, R15, R16 and R19 retain their original geometry for comparison. The pedestal FAULT legend has been rotated 180°.

The model-only retest used the two updated cockpit assets and their layout inventory on the verified Systems 91 package. The other 851 files matched byte for byte. All four revised IDs remained visible in four [aft camera](Type92-Aft.jpg) samples at the same zoom. R15 and R16 still varied. The amber [pedestal FAULT](Type92-Upright.jpg) was upright and [cleared](Type92-Cleared.jpg) after the injected fault was removed. The switch obscured the last letter from this angle. Check spacing and stability again with the next panel. Four stills cannot establish flicker-free motion.

### Door video and audio control

The [Cebu Pacific A330 FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) covers the three audio stations, switching and push-to-talk in DSC-23-10-40/50, passenger address in DSC-23-20-40 and door surveillance in DSC-52-30-30. [TAP MSN 1819](https://www.wp.maufox.net/wp-content/uploads/2018/07/IMG_4460-16a.jpg) provided the layout. The [neo configuration guide](https://www.scribd.com/document/865379988/L-G-S-Neo) identifies backup locking equipment as an option. Its presence on Cebu aircraft is unconfirmed.

L11 replaces the old PA annunciator with the backup selector, guarded CTL and the separate video supply pushbutton. The existing pedestal selector requests the lower ECAM video view. CAM SEL alternates between camera 1 and the split 2/3 view. The camera images are labelled schematic simulation views. They do not show live occupants. Manual and automatic ECAM page calls take priority. The simulated transition lasts 0.8 s, pending timing data.

ACP 3, first tested at R09 and now at R08, has nine selectable transmission channels, momentary PA, sixteen reception and volume controls, VOICE and RESET. CAPT ON 3 or F/O ON 3 assigns the overhead station to the selected pilot and removes observer access. The simulator shares radio audio between crew positions. HF, SATCOM, cabin audio, the call buzzer and mic activity are model signals. No real microphone or external voice service is connected. The [LNI A330 FCOM](https://www.scribd.com/document/689363674/Abnormal-and-Emergency-Procedures-a330-lni) supplies the 30 s VHF and 60 s HF thresholds for the COM EMITTING cautions listed in Cebu PRO-ABN-COM I. Verify effectivity, flight phase inhibition and electrical feeds before treating these as final.

MSFS 2024 1.9.37.0, EDDF D1, [5e1cbedb](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/5e1cbedb1fd7c4f9d4c9f5a3e47683e0144b3792). From cold and dark, power restored ACP3 and video. Guarded simulator inputs exercised the backup selector, a controller failure, [camera 1](Comm90-Camera1.jpg), [split view](Comm90-Split.jpg), [dual camera failure](Comm90-Unavailable.jpg), supply loss and [manual ECAM priority](Comm90-Page.jpg). A repeated entry request after 9.33 s retained the split view and one after 33.98 s recalled camera 1. Injected advisory and display failures interrupted video.

COM3 reported 65% volume. Both pilot transfers and restoration, PA, interphone, [call lights](Comm90-Calls.jpg), reset, [lamp test](Comm90-LampTest.jpg), dimming and an ACP3 fault were exercised. HF1 triggered at 60.21 s. VHF3 first triggered at 28.97 s during a day-to-night change and at 30.06 s in a steady repeat. Both cleared on release. The first run exposed a missing COM heading and white warning text. The [next test](#door-status-and-emergency-locator) confirmed the corrected format. Recheck timer sensitivity to simulator time changes, physical switch operation and airborne behaviour.

### L10 ADIRS

[Aircraft f52fce8b](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/f52fce8ba1aa3b580e38242be9005d773de1c438) · MSFS 2024, EDDF D1.

The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) covers alignment in DSC-22_20-20-40 and the controls and indications in DSC-34-10-10-20. The [TAP A330-941 photograph](https://www.wp.maufox.net/wp-content/uploads/2018/07/IMG_4460-16a.jpg) shows IR and ADR 1–3–2, the central ON BAT annunciator and the 221VU marking. The model retains these positions.

The simulator models normal AC supply and DC backup. Bus assignments and the five-minute limit on unit 2 are provisional pending aircraft-specific wiring data. The ground warning drives a signal only. There is no new external horn audio or service-bay light mesh. Airborne NAV lockout, emergency supply duration, physical switch hitboxes and multi-failure procedure priorities need separate checks.

At EDDF D1 only IR1 was selected during a 53 s battery check. The [ON BAT annunciator](Adirs88-Backup.jpg) and ground warning cleared with all selectors OFF. Selecting NAV 1, 2 and 3 sequentially on external power gave a 6.5 s combined lamp check with no ground warning. The [ECAM countdown](Adirs88-Align.jpg) continued on APU power. Both AIR DATA on CAPT 3 and ATT HDG on F/O 3 produced [ADIRS SWTG](Adirs88-Switching.jpg), which cleared in NORM. The [IRS MONITOR](Adirs88-Monitor.jpg) showed all three units aligning. [Normal night lighting](Adirs88-Rims.jpg) and [ANN TEST](Adirs88-LampTest.jpg) distinguish the six outlines from the independent legends.

In MSFS 2024 at normal speed the three IRs aligned in about 467 s each. The countdown stepped from 8 to 1 minute and cleared when [navigation became available](Adirs88-Aligned.jpg). A 2.1 s OFF–NAV cycle produced a [fast realignment](Adirs88-Fast.jpg) in 30.01 s with zero ON BAT samples. GPWS FAULT appeared for about 20 s during the cycle as air data went invalid and reinitialised. Its real-world inhibition timing remains unverified.

| Ground test | Observed result |
| --- | --- |
| [IR2 loss](Adirs88-Ir2.jpg) | The first officer lost the map while ADR2 continued to supply altitude. [F/O on 3](Adirs88-Transfer.jpg) restored the map with the IR2 caution still present. |
| [ADR1 and ADR3 loss with IR2 failed](Adirs88-Dual.jpg) | One combined ADR caution appeared alongside the IR2 caution. IR1 and IR3 position stayed valid. [Three FAULT lights](Adirs88-Failures.jpg) changed to [three OFF legends](Adirs88-Isolated.jpg) on isolation. [All six OFF](Adirs88-Off.jpg) suppressed air and inertial data. |
| Recoverable IR3 failure | The IR3 fault lamp flashed. [ATT alignment](Adirs88-AttAlign.jpg) took about 28 s. Heading was unavailable until a 124° entry through the live SimBridge MCDU. The IR3 heading word became valid at 124° while position remained unavailable. |

The initial IRS MONITOR prompt overlapped its action label. The [display-only correction](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/357964d934ba68a1a49eeef6d63b35301d165f29) separates heading readback from the key label.

The Frankfurt D1 retest on [357964d9](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/357964d934ba68a1a49eeef6d63b35301d165f29) started cold and dark. With IR3 in ATT the [empty heading field](Adirs89-Prompt.jpg) stayed clear of HDG SET. Entering 270 via the live SimBridge MCDU at 3R produced [270° on the cockpit display](Adirs89-Heading.jpg). IR3 reported 270.0° with valid attitude and invalid position. All three retest checks passed. The full 17-check run was on f52fce8b.

### GPWS, emergency electrical and evacuation

**Systems 87** · [Aircraft 40511dd1](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/40511dd14c12648bd6ea46c5869c6fe2a9103099) · [Overhead](Overhead.jpg?v=1f953519)

[Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) sections DSC-34-20-40-40, DSC-24-10-30-30, DSC-24-20 and DSC-23-40-10 provide the behaviour. The [TAP MSN 1819 photograph](https://www.wp.maufox.net/wp-content/uploads/2018/07/IMG_4460-16a.jpg) provides the panel layout. The [A330 AFM EMER-24](https://portail-navigabilite.online/espace_inspecteurs/uploads/afm__a330__revision_date_10-may-2022.pdf#page=219) supports modelling the remaining emergency pump as L PUMP 2. Aircraft-specific wiring still needs confirmation.

- **L05** passes the MCDU landing selection to the existing SFCC and GPWS logic. FLAP MODE has a separate manual inhibit. SYS OFF triggers NAV GPWS FAULT. TERR OFF retains the phase colours. TERR STBY uses alignment as a provisional input-validity check. The inherited EGPWS sets both fault outputs during self-check and also includes a ground mode 5 fault in SYS. The inherited predictive terrain engine, its fault coverage and the isolated ILS 1 failure case remain incomplete.
- **L06** uses green pressure and governor feedback. TEST requires retracted slats. A good generator opens 3XC1/2 before feeding AC ESS and the ESS TR through 2XE. MAN ON has no RAT release command. RAT-only drive sheds the ESS SHED buses and trips on slat extension. The recovery buses supply LGCIU 1 and separate SFCC 1 channels. Emergency pump shedding is modelled in wing feed logic. ADR 3 shedding is a signal only. AP 1, brake channel 1, windshield and landing light consumers still need end-to-end integration.
- **L07** separates cabin and cockpit authority. A cabin request in CAPT gives a three-second cockpit horn. CAPT & PURS permits cabin activation. HORN OFF only silences the cockpit horn. There is no added ECAM evacuation memo. Cabin command, reset, alert, flashing lamp and tone demand are interfaces. A physical attendant panel and passenger cabin sound remain open.
- **Lighting** covers 109 square stations after removing the old LDG FLAP 3 button. There are 72 added surrounds outside the new rows, nine on these rows and 28 retained. They follow integrated lighting separately from button status. Closed guards obscure parts of some outlines.

**Offline** · 520 Rust generator command cases, 1,180 host checks and 796 flight-control regression checks passed. The drive cases exercise the controller separately from pressure, shaft speed and network feedback.

**MSFS 2024 1.9.37.0 · Frankfurt D1** · Parked, engines off, guarded SimConnect inputs. [Systems 86](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/2b228b1dfdf58ad275e5a9a428ea5af7ccce46c1) recorded 4,023 samples and passed 24 telemetry checks. This run exposed two visual discrepancies. The lever pointed at the opposite authority and the LND RCVRY label crossed the supply line.

- [TERR STBY](Left86-Standby.jpg) cleared on alignment. Both ND terrain selections were accepted after alignment and cleared when inhibited. SYS OFF produced [NAV GPWS FAULT](Left86-Caution.jpg). Restoring SYS while FLAP MODE remained off revealed [GPWS FLP OFF](Left86-Flap.jpg). The native GPWS and terrain faults appeared briefly during initial power-up. Confirm the applicable startup inhibition.
- MAN ON left the RAT stowed on the ground. TEST without green pressure produced no voltage. With the green electric pump running, [EMER GEN supplied 115 V at 400 Hz](Left86-Generator.jpg) and [fed the ESS TR](Left86-EssTr.jpg). No sample showed simultaneous normal and emergency ESS feeds. With recovery deselected both recovery buses lost supply and LGCIU 1 reported a fault. LAND RECOVERY restored the buses and cleared that indication. Releasing TEST restored normal supply.
- In CAPT, the simulated cabin request produced 3.04 seconds of cockpit horn demand with no cabin alert. CAPT & PURS allowed a sustained alert. HORN OFF left the cabin tone and flashing outputs active until reset. Cockpit COMMAND started and stopped the alert without the cockpit horn.
- [Zero](Left86-Dark.jpg), [37%](Left86-Mid.jpg) and [100%](Left86-Bright.jpg) integrated lighting left the active legends independent of the surrounds. [Annunciator test](Left86-Lamps.jpg) lit the new lamps. The 109-position count is from geometry. The forward overhead view does not show the entire aft section.

![Emergency power and evacuation telemetry](Left86-Timing.svg)

**Systems 87 retest** · All 13 checks passed at D1. The lever now points down for [CAPT](Left87-Captain.jpg) and up for [CAPT & PURS](Left87-Purs.jpg). The guard partly obscures EVAC from this angle. The [green recovery label](Left87-Recovery.jpg) is now clear of the active supply line. Both recovery buses returned, the LGCIU 1 indication cleared and the generator remained at 115 V and 400 Hz. [Final night view at 37%](Left87-Night.jpg) with the tests released. Mouse operation, sound playback, predictive terrain and the airborne emergency sequence remain unverified.

### Flight control panels

**Systems 85** · [Aircraft 32f414cd](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/32f414cddb4fe2878b94fcad310d24dab11afafe) · [Overhead](Overhead.jpg?v=1f953519)

The [TAP A330neo overhead](https://www.wp.maufox.net/wp-content/uploads/2018/07/IMG_4460-16a.jpg) establishes the switch order. The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) describes the crew controls and indications in DSC-27-20-30, computer assignments in DSC-27-10-20 and turbulence damping in DSC-27-20-10-60. Five guarded computer switches and one unguarded TURB DAMP control replace the inherited two ELAC, three SEC and two FAC switches.

**Ground checks** · MSFS 2024 1.9.37.0, EDDF D1, engines off, parking brake set, 1×. Preset 3 supplied power, then was cancelled during alignment with APU bleed on. All 55 SimConnect checks passed. [Cold-start trace](Fctl85-Timing.svg) from each supply to available measured 8.16 and 8.15 s for PRIM 1 and 2, 30.01 s for PRIM 3 and 30.15 and 30.01 s for SEC 1 and 2. Both SEC lamps flashed at the end. [PRIM test lamps](Fctl85-Power.jpg) and [daylight OFF legends](Fctl85-Off.jpg) were checked with guards closed. [Both SECs off at night](Fctl85-Night.jpg) shows 37% integral lighting. SimConnect drove the guards and switch inputs. Physical mouse operation remains open.

[Normal F/CTL](Fctl85-Normal.jpg) showed all five available. With [PRIM 1 and 2 off](Fctl85-Transfer.jpg), both boxes changed to amber. The preferred elevator source switched to SEC 1 and stabiliser to PRIM 3. With [all three off](Fctl85-Memo.jpg) the preferred electric stabiliser source cleared. This view also shows the green TURB DAMP OFF memo. With the computers restored, an [injected damping failure](Fctl85-Fault.jpg) produced an amber caution, master caution and automatic F/CTL page. The fault cleared on the ground. All five computers recovered after their individual cycles.

**Known discrepancies** · With both first primaries off the existing aileron feedback showed XX despite SEC availability. With [both SECs off](Fctl85-Secondary.jpg) the display marked spoilers 3–6 unavailable on both wings. DSC-27-10-20 assigns roll spoilers 3 and 6 to SECs and 2, 4 and 5 to PRIMs. Verify surface routing and feedback independently of the five computer boxes. Check the viewing angle for the PRIM 3 FAULT legend. See the [subsequent Korry outline work](#gpws-emergency-electrical-and-evacuation).

**Scope** · PRIM 1 and 2 operate the existing ELAC inputs. SEC 1 and 2 retain their channels. PRIM 3 uses the third spoiler computer as a temporary interface. Both FACs remain in service. The system reads computer validity, FCDC faults and the current DC ESS and DC 2 supplies. The F/CTL page reports each computer. The E/WD shows caution titles and the green TURB DAMP OFF memo. Lamp timing and feed assignments are provisional. The model calculates the preferred elevator, stabiliser and outer aileron sources separately. Those outputs do not change the inherited actuator routing or flight laws. Computer assignment across all six spoilers, jack-level reconfiguration, independent third primary, alert procedures and exact electrical feeds still need work.

**Offline checks** · 796 assertions and 30 native feedback replays cover the 32 switch combinations, individual feedback failures, fault annunciation, power-up lamps, the 200 kt threshold and a damping fault held until landing. Turbulence damping eligibility uses the normal-law or autopilot condition, airborne state and a VLS–VMAX speed envelope approximation. The model has no calibrated Nz/Ny structural response or additional elevator and yaw commands. No airborne behaviour was verified in this ground test.

### Right overhead and cargo protection

**Systems 82 and 83** · [Aircraft 6cc767c0](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/6cc767c014e93e1487953bdb815eeae1f50331ae) · [Visual corrections be4acabe](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/be4acabecc8123c47e7ac250ce1049be93ff3f86) · [Overhead render](https://github.com/sodgaard/HW-A330-941-Aircraft/blob/0dfb314a085987401fb4f69467c9f46cd5c721a0/hdw-a339x/docs/Overhead.jpg?v=1f953519)

The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) covers the ventilation and cargo installations in DSC-21-10, 21-30 and 21-40 and smoke protection in DSC-26-30 and 26-50. The forward cooling and heating option follows RP-C3900–3902 and MSN 1967–1970. The [TAP A330neo photograph](https://www.wp.maufox.net/wp-content/uploads/2018/07/IMG_4460-16a.jpg) supplies the layout reference. The R numbers identify survey positions within the right assembly.

| Area | Model and indication |
| --- | --- |
| **R03** | EXTRACT switches between automatic and override operation. CAB PRESS shows extract position and low flow. COND uses both existing cabin fan channels. AVNCS smoke has its own warning. |
| **R05** | FWD has pack 2 cooling and trim heat. BULK uses a fan heater. COND shows both cargo temperatures, ducts, heat and cold valve position alongside the three existing cabin zones. Ditching closes both forward valves and the bulk outlet per the detailed DSC-21-40-20 description. |
| **R04** | Paired detector inputs vote independently of TEST. AFT and BULK share a warning and extinguishing route. Smoke isolates the affected ventilation path. The guarded buttons route both bottles. Discharge does not clear a smoke input. |
| Related panels | 285VU resets cooled fans. The two side reset banks inhibit the extraction computer, cargo ventilation lanes and smoke detection functions. Nine of 47 switches affected systems at that stage. Systems 98 adds both PSCU resets. |

**Offline** · 162 controller assertions and 129 cabin regression checks passed. An additional matrix on be4acabe covered all 544 detector and failure bit combinations across four locations, plus 128 squib, low-pressure and bus-cycle cases. The timer checks covered 60 seconds for the first bottle and 260 minutes for the second using simulated time, with both routing choices.

**MSFS 2024 1.9.37.0 · Frankfurt D1 · 1×** · The ground test used SimConnect to operate the panel input variables and inject faults. Both engines stayed off. Starting cold and dark, the aircraft transferred from external power to APU power and bleed. All 46 recorded state comparisons on 6cc767c0 passed. The visual review identified two separate defects, addressed in be4acabe.

| Test on 6cc767c0 | Observed in the simulator |
| --- | --- |
| [R03 low flow and override](Vent-Press.jpg) | The overboard valve was fully open in AUTO. Override moved it to the modelled 50% position and cleared the EXTRACT fault. VENT remained amber. Ditching shut the valve. Pulling AEVC invalidated position feedback. Both FAN labels appeared in amber with CAB FANS off. |
| R05 isolation | Forward and bulk isolation worked separately. A jammed forward outlet remained open with the inlet shut and triggered a disagreement. Ditching left only the bulk inlet open. A cooled fan remained tripped until the 285VU reset. One VENT lane sustained both fans. Losing both stopped them. |
| R05 cooling and heat | NORM and MAX reached the modelled 50% and 100%. With pack 2 off the valve closed and turned amber. Simulated open doors inhibited heat. An 89 °C sensor input tripped the bulk heater immediately and turned the duct value amber after five seconds. With HOT AIR off the latch held at 70 °C and reset at 69 °C. |
| [R04 detection and ECAM](Vent-Warnings.jpg) | A short press produced no test. A sustained TEST produced two 25 s forward warnings 30 s apart, both bottle lights, fan shutdown and no discharge. E/WD showed forward, aft/bulk and avionics warnings. COND appeared automatically. Separate detector inputs exercised single and paired votes, failed partners, AFT, BULK, delayed avionics detection and loss of one and both SDF channels. |
| [R04 forward discharge](Vent-Night.jpg) | A closed guard blocked discharge. Opening the guard and pressing FWD routed both bottles forward. AFT could not redirect them. BTL 1 appeared after about a minute. Bottle 2 began metering. Smoke persisted until the input was cleared. The night check used 37% integral lighting. |

[Selected MSFS traces](Vent82-Trace.svg) · The original captures show the solid guards and crowded duct values.

**Systems 83 retest · be4acabe** · All 15 follow-up comparisons passed at the same stand. The new guard openings leave SMOKE and SQUIB visible with the guards closed in [daylight](Vent83-Test.jpg) and [at night](Vent83-Night.jpg). Duct temperatures clear the outlines on [COND](Vent83-Cond.jpg), including [both fans off, pack 2 off and bulk overheating](Vent83-Hot.jpg). [Bulk smoke](Vent83-Aft.jpg) stopped the aft fan while forward ventilation continued. Both bottles stayed on the aft route despite a subsequent forward command. BTL 1 appeared 60.16 s after routing with no time-of-day change. Bottle 2 began metering. Neither test ran for 260 min in MSFS.

Direct mouse operation, audio, airborne behaviour and aircraft-specific electrical feeds still need verification.

**Scope** · The electrical feeds for auxiliary loads, travel times, thermal response, crossfeed logic and detector test timing are provisional. The model uses one native cargo door signal plus independent failure inputs, a simplified pack mixing model and a fixed partial opening in override. Smoke and equipment faults are injected through simulator variables. The model does not simulate extinguishant chemistry, a cargo fire spreading or actual smoke transport. ECAM warning titles and page requests are implemented. The full action checklists and aircraft-specific inhibits remain open.

### Reset banks and centre markings

**Systems 80 functional tests** · [Aircraft e433eb9b](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/e433eb9b48b9b4d127a0989a9e2fdb8e88b78851) · **Systems 81 lighting retest** · [Aircraft 25244f58](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/25244f58a0d94b7d7ce778eb8d0261ef51970207) · [Overhead render](Overhead.jpg?v=1f953519)

The two side panels have 47 independent pull/push switches and 13 blank inserts. **Four reset inputs affected systems in Systems 80.** AEVC, two VENT lanes and two SDF inputs brought the count to nine. The [two PSCU inputs](#door-monitoring-and-aft-panels) bring it to eleven. Each CPC input makes one automatic pressure channel unavailable while held. The other can take over. Resetting both leaves the manual path independent. The two CIDS inputs affect the simulated cabin call directors. The MECH horn stays independent. The other 36 switches store their individual position and carry INOP labels on their caps. No simulated breaker or electrical bus is opened. Channel inhibition approximates reset behaviour. Computer reboot timing, internal state reinitialisation and the complete CIDS network remain open.

[Airbus figure 3](https://safetyfirst.airbus.com/system-reset-use-with-caution/) provides a generic A330 layout. The [Cebu FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) supports separate FMGEC, FLAPS, SLATS and SDF reset inputs. The [TAP A330neo photo](https://www.wp.maufox.net/wp-content/uploads/2018/07/IMG_4460-16a.jpg) shows EIVMU 2 on the right, and the [neo poster](https://www.flightvectors.com/resources/A330-NEO-Cockpit-Poster-50.jpg) locates the loader above 262VU. Exact rows, spare positions, optional avionics and the rear fittings remain provisional for Cebu.

The HYD group outlines and arrows now clear the fire panel. FUEL has green feed and transfer arrows. These are fixed legends on the integrated lighting circuit, independent of pump and valve indications. The ELEC and AIR markings retain their existing colours. Metal detail placement was corrected on the lighting, headset and aft assemblies.

**MSFS 2024 at Frankfurt D1** · After the APU reached AVAIL, the power-up preset was stopped during the ADIRS alignment wait. SimConnect drove the switch inputs on the parked aircraft. The automated CPC 1 click did not change its state. Physical mouse operation and the full pull travel still require verification.

![Controller handovers and recovery at EDDF D1](Reset80-Trace.svg)

| Input | Observation |
| --- | --- |
| CPC 1, then CPC 2 individually | [SYS 2](Reset-Cpc2.jpg) took over from SYS 1. Returning CPC 1 did not force a change back. Holding CPC 2 then transferred control to SYS 1. |
| Both CPCs out | [CAB PRESS](Reset-Dual.jpg) showed amber SYS 1. MODE SEL fault asserted and both discrete words were invalid. The gauges stayed green. Check the source and validity of those values against the aircraft fit. Returning CPC 2 cleared the fault. |
| CIDS 1 and CIDS 2 individually | The FWD call survived handover in both directions. |
| Both CIDS directors out | The existing call cleared and an AFT request was blocked. The independent MECH lamp still latched. Returning CIDS 1 allowed a new AFT call. No audio claim. |

[Reset banks by day](Reset-BanksDay.jpg) · [Reset banks at night](Reset-BanksNight.jpg)

**Lighting** · Systems 80 showed the correct daylight colours, but [all four HYD groups became green](Reset-Mid.jpg) under integral lighting. Systems 81 changes only the cockpit geometry buffer and its bounds. It selects blue and yellow light samples separately and raises the pump labels clear of the guard hinges.

In the Systems 81 retest at Frankfurt D1, the [daylight view](Lighting-Day.jpg) showed green, blue, yellow and green from left to right. At night on external power A, the [0% setting](Lighting-Dark.jpg) extinguished the markings while switch indications stayed lit. The colours remained distinct at [37%](Lighting-Mid.jpg) and [100%](Lighting-Bright.jpg). Blue looks closer to cyan at full brightness. FUEL, ELEC and AIR kept their green lines and amber lettering. The ENG labels still sit close to the guard hinges. This run checked appearance only.

**Offline checks** · 63 native pressurisation tests, 129 cabin checks and 31 integration tests passed on Systems 80. The package checks cover 47 animation bindings, 14 A32X markers, independent texture coordinates for the revised HYD colours on Systems 81, and host comparisons against clean and published 41eace79.

### C13 maintenance and reading lights

[Aircraft 632072a2](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/632072a2df611b7bb7365d5390941a446a431072) · [Systems 78 overhead render](https://github.com/sodgaard/HW-A330-941-Aircraft/blob/4a9b483b0ed2c4940f97a9f76211b14a0d2fc75e/hdw-a339x/docs/Overhead.jpg?v=1f953519)

**Configuration** · The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) defines the operating logic. The [neo drawing](https://www.flightvectors.com/resources/A330-NEO-Cockpit-Poster-50.jpg) sets the equipment order. A [removed A330 285VU](https://www.aviation-gadgets.com/photo/airbus-a330-multi-functional-control-panel-285vu/) helps identify the controls. That example includes options. Cebu GEN-IFIT lists cockpit refuelling as absent, so the REFUEL position stays blank and the existing flyPad and GSX workflow is unchanged. The model omits the extra CMC 1 switch absent from the neo drawing. The dimensions are estimates within the existing 620 mm mockup.

| Reference | Behaviour modelled |
| --- | --- |
| DSC-70-90-30, RP-C3900/3901/3902 | A separate 30-minute ground supply for each FADEC, with ON after two seconds. Fire selection, alternator supply, airborne state and supply loss interrupt it. Automatic power is separate. |
| DSC-29-10-30 and DSC-29-20 | Green, blue and yellow valve lamps follow the controller commands after flight and speed inhibits. Cargo door operation can isolate yellow independently. There is no independent valve-position sensor. |
| DSC-35-30-20 and DSC-23 | TMR RESET acts on the existing oxygen system. The service interphone uses gear compression or manual override. Jack connection is a simulated signal. |
| DSC-26-20-20 | Ground fire trips the APU shutdown latch. A ground test held longer than three seconds models a possible trip. A reset during a test or fire signal is ignored. A new press after clearance resets only that interlock. |
| DSC-21-40-30 and DSC-32-20-20 | Forward and aft fan thermal trips latch independently. Reset cannot restart a hot fan. The nosewheel towing warning latches above 93° on the ground. |
| DSC-33 and ATA 33 | Two supplementary reading lights have separate dimmers, lenses and beam origins. The side-console map lights keep their own controls. |

**Offline verification** · The 1.57 mm switch travel, six guard paths and ten moving light legends were checked against the model. Timer tests covered both 1,800-second windows, staggered selection, interruptions and reselection. The APU interlock tests covered fire and test inhibition and a reset held through signal clearance.

**MSFS 2024 · Frankfurt D1** · Systems 78 on [632072a2](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/632072a2df611b7bb7365d5390941a446a431072) recorded all 27 planned conditions in 3,909 samples. The test started cold and dark with both engines stopped and used SimConnect for switch inputs and fault simulation. It did not validate mouse hitboxes or audio.

| Test | Ground observations |
| --- | --- |
| FADEC ground power | The ON legends first appeared in telemetry 2.11 and 2.27 seconds after selection. The first selections lasted 234 and 262 seconds. After automatic supply expired, we observed engine 2 alone powered, then engine 1 alone, then neither. The full 30-minute expiry was tested offline only. |
| Hydraulic leak measurement | The three controller outputs closed in sequence and returned to AUTO. The three white OFF indications matched the commands. |
| Interphone and oxygen | The simulated jack connected on compressed gear. The override indication responded. TMR RESET cleared the timer indication and left deployment active until simulated servicing. |
| Ventilation and towing | Each overheat stopped only the affected fan. Reset while hot failed as expected. Cooling alone did not restart a tripped fan. Towing at 93° stayed clear, 94° latched the warning and returning to zero did not clear it. Acknowledgement cleared the warning. |
| APU shutdown and reset | External power carried the buses during the injected ground fire. A 1.3-second test left the APU running. The fire stopped it. Reset was inhibited during the fire and during a test. A fresh reset allowed a restart to 100%. A longer test tripped the latch after about three seconds. |
| Reading lights | Night checks covered left only, right only and a 28% / 74% split. Integrated lighting was set to 100%, 37% and off independently. |

[FADEC and APU flight trace](Aft78-Flight.svg)

**Material correction and retest** · Systems 79 on [85658588](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/856585883eb898487689e683339ab38349b125eb) removes a stray texture reference from the towing guard. The guard now appears red in daylight. FAULT is visible with the guard closed. Raising it partly obscures the upper legend from the standard upper-overhead camera. An automated click did not move the guard. SimConnect operated the guard and reset. Check the physical mouse target and the viewing angle in the pilot seats.

[Daylight](C13-Day.jpg) · [Latched towing warning](C13-Towing.jpg) · [Raised guards and active controls](C13-Open.jpg)

The second run recorded all 27 conditions again in 3,490 samples, including both reset inhibits. FADEC 1 and 2 first reported ON at 2.13 and 2.01 seconds. The night check confirmed the guard colour correction and independent dimming. Thin guard bars cross some lettering during lamp test. No beam intensity measurements were taken.

[Left lamp, full backlighting](C13-Left.jpg) · [Right lamp, 37% backlighting](C13-Right.jpg) · [Both lamps and annunciator test](C13-LampTest.jpg)

**Limits** · The DC ESS FADEC feed, existing alternator threshold and automatic power timing remain assumptions. The 103PP lighting feed is represented by DC 1. Fan demand, thermal failures, towing overtravel beyond the normal steering range and interphone connections have simulator inputs. Detailed ventilation airflow, voice audio, the physical nose-gear warning lamp and the optional rear equipment fit remain open.


### Calls, oxygen and recorders

[Aircraft 6a46addf](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/6a46addf06e6b0d0dec2c4ad99daba444cf30f24) · [Overhead render](Overhead.jpg?v=1f953519)

The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) provides the operating logic. DSC-23-10-40, DSC-23-20-20/30 and DSC-31-60 cover the call and recorder functions. DSC-35-20 and DSC-35-30 distinguish the two crew oxygen systems fitted on RP-C3900/3901/3902 from the passenger generators. DSC-70-80 and DSC-70-90 cover engine starting.

**MSFS 2024 1.9.37.0** · [Recorded timeline](Left76-Flight.svg) · [DOOR/OXY](Cabin-Regulators.jpg) · [Recorder faults](Cabin-Recorders.jpg) · [Manual release](Cabin-Manual.jpg) · [Automatic release](Cabin-Automatic.jpg)

The D1 run began cold and dark at Frankfurt. The pushback preset powered the aircraft and was cancelled after the APU transfer, before engine start. The log contains 7,858 samples at 1×. Test inputs, equipment failures and simulated maintenance actions used SimConnect. Both airborne cases held position, attitude and altitude. Airspeed varied and was reset between checks.

| Test on 6a46addf | Observation |
| --- | --- |
| Calls | All seven destinations and ALL produced their routing and chime requests. MECH issued the horn command while pressed and left the external lamp latched. Incoming cabin and ground inputs, both ACP resets, outbound priority, incoming priority and handset reset were exercised. Sound quality and physical clicks remain open. |
| Crew oxygen | CREW SUPPLY OFF isolated both feeds. Tested 799/800, 500/499 and 199/200 psi pairs. The pressure advisory appeared below 500. DOOR/OXY showed 199 in amber and the single right regulator fault. At 45/47 psi it showed REGUL 1+2 LO PR. Check pulse cadence and the 800 psi brackets visually. |
| Passenger oxygen | Manual release gave white SYS ON and amber OXY PAX ON. The mask pull started a 900 s countdown. An injected stuck timer raised the fault about 30 s after release. Reset cleared the indication but did not restow the masks. Ground servicing rearmed the system. |
| Cabin altitude | At 18,500 ft both outflow valves were opened manually to about 56% and the packs switched off. The last sample with masks stowed read 13,998 ft cabin altitude. The next read 14,015 ft with release and a green OXY PAX ON memo alongside the excess cabin altitude warning. |
| Recorders | AC power started both recorders about two seconds before GND CTL. The initial timer lasted 300.05 s. Manual ground control sustained operation. Deselecting it after expiry produced standby. Engine combustion restored operation and last-engine shutdown restarted the five-minute timer. Both ran in flight. |
| Test and erase | A failed CVR test and a DFDR failure generated separate EWD messages. Both cleared after recovery. A 1.3 s erase request failed to complete. A 2.55 s hold on the ground with parking brake set completed. Airborne erase was inhibited. |

### MAN START and AVAIL

With the ENG 1 starter active in CRANK, the HP valve opened and the estimated fuel flow reached 492 kg/h at 22.7% N2. Neither igniter was commanded and no combustion occurred. A separate manual start with both ignition channels unavailable raised NO LIGHT UP and remained on attempt one until shutdown. ENG 2 rotor lock inhibited retry. The ENG 1 hot restart withheld fuel and ignition at 250.34°C and selected B with fuel at 249.53°C. In NORM, ENG 1 relit at 8,500 ft and ENG 2 at 18,500 ft. Both used dual ignition without opening the starter valve.

Two discrepancies remained on 6a46addf. The [pressed switches](Cabin-GuardDepth.jpg) disappeared behind the panel, and the [airborne capture](Cabin-Automatic.jpg) shows both AVAIL indications beyond one minute. [Aircraft 84553da8](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/84553da8f445f29f19d4ea61bbb43c8efd170f96) reduces switch travel from 3.92 to 1.57 mm and times each AVAIL command in the FADEC. The lens surfaces now remain at least 1.13 mm proud of the panel. Only the two pressed animation endpoints changed in the model.

**Corrective run on 84553da8** · MSFS 2024 1.9.37.0, EDDF D1 at 1×. Both [blue ON legends](Cabin-GuardFixed.jpg) remained visible at full travel. ENG 1 first showed its starter valve closed and both igniters off at 50.07% N2. [AVAIL timing](Left77-Avail.svg) gave last active samples of 9.86 s for the manual ground start and 9.88 s for the automatic start. The two quick relights at held altitudes of 8,500 and 18,500 ft each produced 60 pulses. The last active samples were 59.46 and 59.54 s respectively, with no later pulses. The EWD showed [ENG 2 during its pulse](Cabin-AvailPulse.jpg) and [both indications cleared](Cabin-AvailClear.jpg). SimConnect operated the controls. The automated pointer highlighted the guard without opening it, so physical mouse operation still needs checking. The two held points do not validate the full relight envelope.

**Simulation limits** · DC ESS and AC 1 are provisional supply assignments. Crew bottle initialization, pressure regulation and consumption rates are engineering estimates. The passenger oxygen generator models a representative mask pull. Cabin stations, maintenance, mask demand, handset response and headset connection use simulator inputs. The PA output is a request signal. No spoken announcement or animated masks are included. The two sockets are visual fittings. CVR controls simulate recorder states only. They never capture microphone audio or erase files.


### R02 manual start and relight

[Latest MAN START and AVAIL checks](#man-start-and-avail). The results below document the earlier builds.

[Aircraft d47dba0c](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/d47dba0c81b12d4ee27b7d441b84f56606c8c87c) · [Overhead](Overhead.jpg?v=1f953519)

The two guarded switches on the right overhead use the [TAP A330neo flight deck](https://www.wp.maufox.net/wp-content/uploads/2018/07/IMG_4460-16a.jpg) as a visual reference. R02 is the survey identifier on the shared 212VU face. The dimensions are a photo-based approximation.

The [Cebu Pacific FCOM, effective 16 June 2022](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) distinguishes the RP-C3900, RP-C3901 and RP-C3902 configuration from older engine variants. This simulator implementation follows DSC-70-80-20, DSC-70-80-30, DSC-70-90-20 and DSC-70-90-40.

| Case | Model behaviour |
| --- | --- |
| Dry crank | The selected starter can motor with MASTER off. An established crank continues through NORM until MAN START is released. |
| Manual | Each side has independent starter air. MASTER commands dual ignition and HP fuel. Ground cutout occurs at 50% indicated N2. Monitoring is passive. |
| Automatic | Successive ground sequences alternate A and B per engine. Residual EGT above 250°C requires cooling before ignition and fuel. An eligible failure triggers a ground abort, ventilation and one dual-igniter retry. No automatic abort above the 50% cutoff or in flight. |
| Exclusions | Rotor lock, start valve failed open, invalid EGT and either HP valve failure inhibit the retry. Failure inputs exercise supervision. The physical rotor and component damage models remain simplified. |
| Airborne | Both igniters operate on a commanded relight. Manual starter assist cuts out at 30% N2. A quick MASTER cycle with residual rotation can request relight regardless of selector position. |
| Indications | The ENG page reads the starter inlet pressure and valve state. Low pressure is amber below 15 psi with the valve open above 10% N2. The EWD reports the engine and start fault. AVAIL is timed for 10 seconds on the ground and pulses for one minute after a relight in flight. |

**MSFS 2024 results**

[First test, 5dff9f87](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/5dff9f87f65d4d538af73d2e02b5c601682c5cc4) · [Signal traces](R02-Start.svg) · [Overhead](R02-Overhead.jpg?v=1f953519) · [Manual no light-up](R02-Manual.jpg) · [Retry on ENG 2](R02-Retry.jpg) · [Rotor lock and AVAIL](R02-Locked.jpg) · [ENG 1 manual](R02-Dual.jpg) · [ENG 2 airborne](R02-Air.jpg)

MSFS 2024 1.9.37.0, EDDF D1 at 1×. The Ready for Pushback preset provided power, bleed and pumps from cold and dark. It was cancelled during alignment before any engine start. The test drove the cockpit input variables and MASTER and selector events through SimConnect. Failure inputs were cleared before the airborne checks. The recorded values are sampled, with a maximum interval of 0.43 s.

| Test | Observed |
| --- | --- |
| ENG 1 dry crank | Starter air remained available through NORM. No fuel or combustion. MAN START off closed the valve. |
| ENG 1, both ignition channels unavailable | Both igniters commanded. No combustion. Master caution and ENG 1 START FAULT with NO LIGHT UP. Manual supervision left the first attempt active until MASTER off. |
| ENG 2, igniter A unavailable | A alone at 20.2% N2, no light-up, automatic abort, then 15.2 s of ventilation. Both igniters commanded on attempt two, combustion confirmed and idle reached. |
| ENG 1 locked rotor | ROTOR LOCKED, with no second attempt before the crew reset. |
| ENG 1 manual start | Both ignition commands and HP fuel on MASTER. First sample with the start valve and both igniters off was 50.1% N2. Engine continued to idle. |
| ENG 2 successive automatic start | Residual EGT near 390°C. The last unfuelled sample was 250.05°C. The next sample showed B only, fuel and combustion. The exact threshold crossing was between samples. |
| ENG 2 assisted manual relight | At 8,500 ft and about 196 kt indicated, both ignition channels commanded. Combustion returned, the valve shut at 30.2% N2 and ignition ended at 50.1%. The engine reached idle. |

**Quick relight discrepancy.** After cycling MASTER 1 in NORM the first build commanded both igniters and opened the feed but MSFS did not light the turbine. Explicit IGN/START restored combustion. A separate diagnostic pulse on the affected turbine confirmed which native command was missing. Switching between native and indicated rotor speed also produced a 7.85-point N2 drop when ventilation began.

**Corrective run** · [Aircraft d47dba0c](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/d47dba0c81b12d4ee27b7d441b84f56606c8c87c) · [Signal traces](R02-Retest.svg) · [R02 switch on](R02-Guard.jpg) · [ENG 2 manual](R02-Manual2.jpg) · [ENG 1 assisted](R02-Air1.jpg) · [Quick relight](R02-Relight.jpg)

The FADEC now requests native ignition on the affected turbine for a quick relight and releases the override when combustion and LP valve opening are confirmed. It also maintains continuity of indicated N2 during starter transitions. This second run used 3,470 samples at 1× and no diagnostic ignition pulse from the test helper.

| Test | Result on d47dba0c |
| --- | --- |
| ENG 2 dry crank and manual ground start | The starter continued through NORM, then closed on MAN START off. The subsequent manual start reached idle. Starter and ignition cutoff sampled at 50.1% N2. |
| ENG 1, igniter A unavailable | No light-up, automatic abort, 15.0 s of ventilation, both igniters and a successful second attempt. The sample-to-sample N2 change at ventilation entry was 0.73 points. |
| Quick relight, one engine at a time | At 8,500 ft the input was a MASTER cycle from NORM, with the other engine running. Each side recovered combustion with both ignition commands and the starter valve closed. The native ignition switch for that engine temporarily read IGN, then returned to NORM. Both engines reached idle and there was no start fault. |
| ENG 1 assisted manual relight | At about 211 kt indicated, combustion resumed before the starter closed at 30.1% N2. Both igniters cut out at 50.1%. Both engines returned to idle. |

On d47dba0c the manual start lamp lit in the overhead view, although the ON legend was difficult to distinguish. Hardware click operation, continuous pulse timing of AVAIL and unrelated warnings during the held reposition remain unverified. The first run's disabled-igniter manual failure, locked rotor and hot successive start were subsequently repeated on 6a46addf.

The airborne tests used a controlled reposition, with position, altitude and attitude held and airspeed reset between cases. Airspeed varied during the trials. These results cover specific simulator conditions. They do not establish the relight envelope or handling in free flight. Automated pointer input highlighted the guard without proving physical mouse operation.

**Limits of the model**

The FCOM describes behaviour without providing the complete electronic engine controller schedules. The simulation uses 15 seconds of unsuccessful light-off monitoring, a 25-second acceleration monitor, 15 seconds of pressurised ventilation, a 900°C hot-start threshold and a two-second valve disagreement filter. These are development assumptions. Automatic windmilling and quick relight currently use a 30% residual N2 proxy for the unavailable flight envelope. The shutdown and light-off curves remain approximate.

The two added MSFS fuel valves sit downstream of the original engine valves. The simulation distinguishes HP command, native fuel-path position and combustion. When the selected igniters are disabled, the native path is isolated to prevent MSFS from lighting the engine independently. This does not model fuel accumulation in the combustor. Manual wet cranking and the full physical failure envelope remain open.

### Engine start ignition and panel references

[Aircraft ca1988a9](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/ca1988a938340ef5936b9a3dd7ae5f650b7d9a8c) · [Timing comparison](Ignition.svg) · [ECAM ENG 1](Ignition-1.jpg) · [ECAM ENG 2](Ignition-2.jpg) · [Forward overhead](Numbers-Forward.jpg) · [Aft overhead](Numbers-Aft.jpg)

**Why the indications disagreed.** At c7e07d20, fuel flow came from the FADEC start curve. Separately, MCDU code inherited from the A320 only enabled the igniter flags above 25% and below 55% model N2. The ENG page used simulator RPM while the EWD used model N2. The previous timing difference was between computed signals. It could not establish physical fuel admission before a spark.

**Change.** The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-70-80-30, 00020625.0007001, lists ground ignition within 20–25% N2 before HP fuel admission. DSC-70-80-20, 00020605.0008001, specifies a single alternating igniter for successive normal automatic ground starts. The model uses the lower edge of the range for a normal ground start with starter pressure. One FADEC instance per engine now commands the igniters and gates computed start flow. It requires a prior ignition command before admitting scheduled fuel and ends ground start ignition at starter closure or exit from the starting state. The ENG page reads the same model N2 as the EWD. The MCDU retains power logic.

**Frankfurt D1 in MSFS 2024.** A single normal preset request through SimConnect from cold and dark with GPU A available completed in 635.62 s at 1×. Both starter valves opened sequentially. There were no sampled losses of AC 1, AC 2 or DC ESS after power-up. Timing below is relative to each starter opening. A positive lead means ignition was commanded before the first positive fuel flow.

| Engine | Previous lead | First IGN A at model N2 | HP command | First flow | Revised lead |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | -2.53 s | 9.86 s at 20.01% | 16.20 s | 16.20 s | +6.34 s |
| 2 | -2.66 s | 9.85 s at 20.05% | 16.23 s | 16.23 s | +6.38 s |

The HP command is internal to the fuel model. Neither independent valve travel nor spark timing was measured. The longest sample interval was 0.28 s. Offline checks included an RPM jump across the threshold, lost air before ignition, an abort, alternation and dual channel requests. Repeat starts, manual operation, in-flight relight, retry after a failed light-off and failure modes still need simulator coverage.

The installed model retains all 21 yellow markers. Both overhead camera views were checked in daylight. Check the lettering at other viewing distances and confirm remaining VU assignments against the operator configuration.

### Centre overhead and startup

[Aircraft c7e07d20](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/c7e07d202ada0bd1ef337832b3bba9c1bf258d04) · [Full overhead render](Overhead.jpg?v=1f953519)

**255VU**. The [TAP A330neo photograph](https://www.wp.maufox.net/wp-content/uploads/2018/07/IMG_4460-16a.jpg) shows three aligned fire controls, a single engine TEST below the APU section, a separate APU TEST on its left and the APU agent on its right. The revised panel retains the existing isolation and agent logic. The common test commands both engine warning circuits together. The separate APU test still operates its own circuit.

**265VU**. The original C11 and C12 boundaries cross the same installation on this model. The pedestal floodlight retains its dimmer. The portable equipment switch provides a cabin connectivity inhibit with provisional commercial power logic in the simulator. OCCPD accepts a forward lavatory occupancy input per the [A330 training FCOM, 1.33.40](https://cockpitseeker.com/wp-content/uploads/goodies/ac/A330/330FCOM1.pdf#page=760). No simulated passenger generates that input yet.

**Aft centre**. The [Cebu FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) lists modification S33743 for 265VU and 285VU. DSC-25-20-50-20 covers connectivity, DSC-26-20-20 the fire controls and DSC-33-10 the central lighting. DSC-24-10-20-40 locates the breakers in the electronic equipment bay. A monitoring unit supplies ECAM. The [neo illustration](https://www.flightvectors.com/resources/A330-NEO-Cockpit-Poster-50.jpg) shows maintenance controls and reading lamps in the aft centre. Exact installation details still need confirmation. The former C13 gap now contains [285VU and 252VU](#c13-maintenance-and-reading-lights).

**Ready for Taxi**. The preset used in the C05 flights stalled at the AC power check, 15 of 78 steps. The revised preset checks all three battery selections, uses available ground power or starts the APU, and waits for both AC buses and DC ESS. It checks starter valve closure and engine running feedback before advancing. Both engine generator contactors must close before APU bleed and master are switched off.

The [Cebu Pacific A330 FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-24-20 and DSC-70-80-30, was used for battery control, automatic start logic and the return to NORM. The -941 applicability block includes RP-C3900–3902 and MSN 1967–1970. Engine 1 first follows [Airbus A330 conversion training](https://www.scribd.com/document/682894624/A330-Tutorials-MAY-2022). The accessible Cebu systems chapters do not establish the airline’s complete normal procedure.

**First MSFS test · [53abe1c9](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/53abe1c94cc16d2f8469e355fda404ace4c31459)**. The simulator started cold and dark with GPU A available and B unavailable. One SimConnect request selected the normal flyPad preset at 1×. There were no manual power, bleed, engine or alignment inputs. The aircraft had all three battery selections in AUTO after 4.31 s. GPU A powered both AC buses and DC ESS after 5.30 s. The APU generator contactor closed at 90.55 s and GPU A disconnected at 92.61 s. The two starter valves opened sequentially. The selector returned to NORM at 612.46 s and ECAM showed WHEEL. Both generator contactors closed before APU bleed and master went off. The trace showed no sampled loss of AC 1, AC 2 or DC ESS after initial energisation.

That run stalled at the flap check because my change had omitted three after-start actions. [aaa2d667](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/aaa2d667980483ac3d494eeb8bb45f73e5d3d194) restored spoiler arming, rudder trim reset and flap selection. The regression check now requires all three in sequence. The first run verified power and engine start only.

**Original discrepancy, addressed in [ca1988a9](#engine-start-ignition-and-panel-references)**. DSC-70-80-30, second step 00020625.0007001, puts ground ignition at 20–25% N2, followed by HP fuel valve opening. The installed MCDU code derives the igniter indication from a separate 25–55% N2 window. On engines 1 and 2, the first nonzero computed fuel flows appeared at 23.64% and 23.57% model N2. Igniter A first indicated at 25.13% and 25.07%, **2.64 s later on each engine**. ECAM ENG also reads simulator RPM separately. The signals do not establish physical spark timing or HP valve position. Aborted starts and automatic retries remain untested.

**Offline checks**. The build passed all 25 regression tests and both compiled PRESS and BLEED checks. The model check matched all 21 markers and verified the new pushbutton animation. The two hosts matched the expected electrical and refuelling changes against clean main and the published package.

**MSFS 2024 retest · c7e07d20**

One normal Ready for Taxi request through SimConnect completed the 84-step preset in **636.77 seconds** at 1× from cold and dark at Frankfurt D1. GPU A alone was available. No power, alignment, bleed, engine or flap intervention was needed. The flight had no takeoff speeds entered. This check covers the preset through completion at the stand. All four GPU availability combinations were checked offline. The other three combinations still need simulator runs.

[Startup timeline](Taxi-Profile.svg) · [Engine 1](Startup-ENG1.jpg) · [Engine 2](Startup-ENG2.jpg) · [After start](Startup-After.jpg) · [265VU normal](Startup-265VU.jpg) · [265VU with injected inputs](Startup-265VU-Inputs.jpg)

| Elapsed from request | Recorded feedback |
| ---: | --- |
| 2.25 s | BAT 1, BAT 2 and APU BAT selected AUTO |
| 4.26 s | GPU A connected with AC 1, AC 2 and DC ESS powered |
| 88.67 s | APU generator supplying the buses after GPU release |
| 482.69 s | All three inertial references aligned |
| 489.42 s | Engine 1 starter valve open |
| 551.96 s | Engine 2 starter valve open after the first closed |
| 603.88 s | Both engine generator contactors closed |
| 612.8 s | Engine mode returned to NORM |
| 617.87 s | APU master off after the bleed valve closed |
| 636.77 s | Preset cleared with spoilers armed, rudder trim centred and 1+F feedback on both wings |
| 657.96 s | Both pack flows above 35% again |
| 681.51 s | APU speed below 0.1% |

The monitor recorded 15,404 samples through the post-start checks. The longest interval was 0.233 s. No sample showed a loss of AC 1, AC 2 or DC ESS after power-up, an APU master fault or an engine bleed fault. Both packs closed for each start. The starter valves never overlapped.

The separate APU TEST began at 23.07 s. Both engine TEST inputs were active together from 37.22 to 39.15 s. Neither monitored engine AGENT 1 discharge command activated. After startup, injecting the lavatory occupancy and wireless OFF inputs lit OCCPD and OFF. The simulated connectivity signal went low. Resetting the inputs extinguished both legends and restored connectivity. Physical switch use, cabin integration, isolation and actual discharge paths remain unverified.

ENG 1 showed computed fuel flow at 23.64% N2 and the first igniter flag at 25.06% N2, 2.53 s later. ENG 2 showed computed fuel flow at 23.56% N2 and the first igniter flag at 25.07% N2, 2.66 s later. This baseline is retained for comparison with the revised FADEC.

### C05 flight schedule and cabin protection

[Aircraft f123d324](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/f123d324815ed5b8b8e19d952edcdbbb6f572157) uses the [Cebu Pacific FCOM, DSC-21-20](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) as the reference for the following checks.

| Phase | Reference behaviour |
| --- | --- |
| Takeoff | Command −328 ft/min until the cabin is 0.1 psi above ambient |
| Climb | Limit cabin climb to 1,000 ft/min. Use FL410 if the planned cruise level is unavailable |
| Cruise | Hold top-of-climb cabin altitude, normally limited to 7,460 ft above 2.5 h and 8,000 ft for shorter flights. Observe the high-elevation exceptions |
| Descent | Limit descent to 750 ft/min and approach field pressure plus 0.1 psi |
| Landing | Release remaining overpressure at +500 ft/min. Command full opening and change controllers at 80 s |

**Native verification** · 64 of 64 air-conditioning tests passed. The wider pressure suite now powers and visits both pack sensors, uses the revised C06 exhaust and resolves feedback at 40 ms or faster. The door temperature test allows 40 minutes to cool the larger cabin. The pack-loss test requires an initially open valve to close fully. Its previous threshold required more travel than the 4.19% available. The takeoff check measures the command and initial response at four seconds and the filtered indication at eight seconds.

Five tests cover local static pressure with all ADRs invalid, controller power transfer, a jammed safety valve with negative relief, schedule limits and a continuous 24,000 ft pressure profile. The three safety valves now have separate travel and jam inputs. An additional relief valve assists at negative differential pressure. The backup pressure calculation uses local static pressure when air data is missing. The normal CPC output retains its invalid-data status.

**Model limits** · The climb curve, automatic gains, valve areas, relief timing and the negative valve cracking pressure are approximations. The [A330 training electrical supply table, page 152](https://cockpitseeker.com/wp-content/uploads/goodies/ac/A330/330FCOM1.pdf#page=152) supports DC ESS for CPC 1, DC 2 for CPC 2 and DC BAT for manual control. The table predates the -941 and does not establish individual circuit breakers or wiring. The residual pressure unit retains the previous pressure threshold and delay, and uses engine N1 and three valid airspeeds as proxies. The internal schedule uses the cruise altitude and estimated time remaining for the long-flight limit. Full external FMGES scheduling remains open.

**First MSFS flight and replay** · [9acc0276](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/9acc0276d77053ac2730657c85a3de03e322efc9) ran from Frankfurt D1 with both engines, automatic pressurisation and LDG ELEV set to 350 ft. The taxi preset needed APU assistance and a reset of ENG 2 BLEED. With the ADRs off and both valves open, the settled ground differential improved from −0.22 to +0.006 psi. At 18,000 ft indicated, cabin altitude stayed within 2,745–2,748 ft. With pack 2 off for 25 s, the aft outflow valve closed and the forward valve opened to about 9%. The active controller changed 79.94 s after touchdown.

The [first flight trace](C05-First.svg) exposed three false entries into ABORT after small altitude corrections around 3,000 ft. Returning to the departure field masked the error in the pressure reading. A native replay of 6,452 recorded samples reproduced all three entries on 9acc0276 and none on 52d4d001. The new schedule disarms takeoff abort once established in cruise or 8,000 ft above departure. A climb from descent requires more than 100 ft of altitude gain. These transition thresholds are simulator tuning. Separate tests check an early return, a higher destination and a go-around.

**High-altitude checks on 52d4d001** · The native test harness climbed at 1,800 ft/min from sea level, then held altitude for three minutes. Each run used a fixed time-to-destination input. These exercise the pressure model independently of the flight simulator and FMS.

| Aircraft | Time input | Cabin limit | Settled cabin | Peak ΔP |
| --- | ---: | ---: | ---: | ---: |
| FL390 | 200 min | 7,460 ft | 7,336 ft | 8.348 psi |
| FL410 | 180 min | 7,460 ft | 7,412 ft | 8.586 psi |
| FL415 | 180 min | 7,460 ft | 7,412 ft | 8.650 psi |
| FL410 | 90 min | 8,000 ft | 7,913 ft | 8.375 psi |
| FL415 | 90 min | 8,000 ft | 7,949 ft | 8.424 psi |

Peak cabin climb across these runs was 545 ft/min. The maximum measured differential stayed below 8.70 psi, so these runs do not prove operation of the limiter.

**MSFS 2024 1.9.37.0 on [52d4d001](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/52d4d001ee08da202a93931239cf6f69cb3e0ce6)** · Frankfurt D1, both engines, automatic pressurisation, LDG ELEV 350 ft. The cold taxi preset stopped at 19% until external power and APU start were requested. The second flight needed no bleed reset.

[![Second flight showing altitude, rates, differential and valve travel](C05-Profile.svg)](C05-Profile.svg)

| Phase | Recorded result |
| --- | --- |
| [Takeoff](C05-Roll.jpg) | −328 ft/min commanded, −324 measured. The 19.4 s roll reached 0.078 psi before liftoff. ECAM showed 0.1 psi |
| [Climb](C05-Climb.jpg) | Peak +513 ft/min. Cabin reached 2,747 ft |
| [18,000 ft indicated](C05-Cruise.jpg) | Cabin 2,745–2,748 ft. The controller’s 0.075 psi reporting increments and display rounding yielded 5.9 psi for a raw 5.96 psi |
| [Pack 2 off for 24 s](C05-Single.jpg) | AFT closed, FWD reached 8.95%, pack 1 flow reached 124%. Both valves returned to 6.13% after reselection |
| [Descent](C05-Descent.jpg) and [level-off](C05-Approach.jpg) | Peak −286 ft/min, no false abort during altitude corrections. The controller stayed in descent through [short final](C05-Short.jpg) |
| [Landing and transfer](C05-Transfer.jpg) | 0.146 psi at touchdown with 1013 hPa set. +500 ft/min commanded, +484 measured peak. Both valves reached 100% in 22.9 s. SYS 1 transferred to SYS 2 after 80.09 s. The remaining 0.027 psi with both packs flowing displayed as 0.0 psi |

These were assisted SimConnect flight tests. The aircraft flew the roll, climb, descent and touchdown. The test briefly held position near 450 ft AGL for autopilot engagement, used 2× speed for part of the climb and descent and repositioned horizontally onto a 12 NM final with lateral corrections. The controller used the simulated ambient pressure throughout. No cabin pressure, mode or valve position was injected.

**Local pressure cross-check** · A further [SYS 2 approach](C05-QNH.jpg) on the same aircraft used 1010.81 hPa against simulator QNH 1010.84. Raw touchdown differential fell from 0.146 to 0.116 psi. The FCOM target refers to landing-field pressure. For each run, subtracting ISA pressure at 350 ft using the selected barometric reference from the measured cabin pressure gives +0.102 and +0.104 psi respectively. These are estimates based on sampled pressure and selected reference. Aircraft differential is measured relative to local ambient pressure at the aircraft. Both valves reached full travel after 16.1 s on the local pressure run. [SYS 2 transferred to SYS 1](C05-Reverse.jpg) after 79.85 s. Sampling was approximately every 0.2 s.

On the repeated takeoff the rate briefly reached −369 ft/min before settling near −320 against the −328 command. A separate [7,000 ft level-off](C05-LocalCruise.jpg) exposed a mode issue. The cabin held 1,008 ft but the controller remained in climb when small static pressure changes repeatedly reset the level-flight timer. The aircraft climbed again to about 9,800 ft before descending to Frankfurt.

**Low-level cruise correction on [f123d324](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/f123d324815ed5b8b8e19d952edcdbbb6f572157)** · After initial capture near zero vertical speed, the controller accepts brief pressure variations while the altitude stays within 20 ft of the captured level and the filtered rate stays below 800 ft/min. This preserves the 30 s level check. A replay of 5,213 samples from the local QNH flight missed the 7,000 ft cruise on 52d4d001 and detected it on f123d324. The original 6,452-sample approach replay also passed on f123d324.

**MSFS confirmation on f123d324** · [Full profile](C05-Low.svg) · [Takeoff](C05-Limit.jpg) · [Cruise](C05-LowCruise.jpg) · [Final](C05-Final.jpg) · [After landing](C05-LowTransfer.jpg)

With both packs operating and local QNH selected, the test included an extended simulator-only brake hold to observe the pressure limit. Prepressurisation lasted 29.8 s. The command began at −328 ft/min, the cabin reached −325 ft/min and the raw differential peaked at 0.09999 psi. The controller reduced the rate as pressure reached the target.

This test ran at normal simulator speed with the same position holds and approach assistance. It captured cruise at 7,000 ft, with the cabin at 996 ft and 2.86 psi. It entered descent directly, levelled at 3,000 ft with the cabin near 453 ft and resumed descent without entering ABORT. Measured peak climb and descent rates were +415 and −207 ft/min. Raw touchdown differential was 0.116 psi, approximately +0.104 psi relative to the selected field pressure. At the selected 350 ft landing elevation, field pressure plus 0.1 psi corresponds to about 160 ft of cabin altitude. The 162 ft sample at touchdown displays as 150 ft on ECAM. The release command was +500 ft/min and the measured peak was +479 ft/min. Both outflow valves reached 100% in 16.4 s. SYS 1 transferred to SYS 2 at 80.05 s.

**Open items** · See the [subsequent startup test](#centre-overhead-and-startup) for the original 19% power stall. Confirm the takeoff transient, the real -941 actuator and relief calibration and the electrical feeds. External FMGES scheduling and long-haul operation in MSFS remain unverified.

### C05 cabin pressure and C06 isolation

[Panel geometry](C05-Panel.png) · [Aircraft c153db01](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/c153db01b389f4572903553d43b79786178b9023)

The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-21-20, describes the controls, automatic schedules and CAB PRESS indications. [A330neo MSN 1819](https://www.wp.maufox.net/a330neo/) provides the layout reference. The panel retains the project's 620 mm overhead envelope and square 16.31 by 16.33 mm pushbutton faces. A guarded selector chooses AFT, BOTH or FWD. In MAN the spring-loaded UP/DN switch moves only the selected valves. The unselected valve stays on its automatic motor. Closing the guard restores BOTH.

Two actuators now feed an equal-area cabin flow model. The pressure controllers exchange duty on failure, on return to AUTO after at least three seconds in MAN, or 80 seconds after landing. Automatic control closes the aft valve with one pack operating above 4 psi differential, closes the valves at 15,000 ft cabin altitude, assists RAM AIR below 1 psi and limits excessive differential pressure. DITCHING closes automatic outflow valves and inhibits RAM AIR and packs. CAB PRESS shows individual valve positions, manual selection, landing elevation and controller status. It also indicates pressure, vertical speed, altitude, safety relief and the two packs.

The earlier C06 result of about 6 psi came from air remaining in the manifold after the flow control valve closed. The new simulation vents the isolated duct towards ambient pressure. It considers the local regulating valve, APU, ground air and an open path from the opposite side. ECAM continues to read the outlet sensor.

**MSFS 2024 1.9.37.0 at Frankfurt D1** · On [85d9a6b7](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/85d9a6b745305c7bfeebe2c6153d8ec7fc8945a7) both engines were off. With APU bleed on, closing the crossbleed produced the following samples, timed from the selector change. The right flow valve had closed by 6.2 seconds. [ECAM BLEED](C05-Isolated.jpg) then showed 34 psi on the left and amber 0 on the right. Reconnecting restored both packs.

| Elapsed | Left outlet | Right outlet | Right pack flow |
| ---: | ---: | ---: | ---: |
| Before | 33.25 psi | 31.87 psi | 124.79% |
| 3.0 s | 34.26 psi | 21.24 psi | 101.37% |
| 6.2 s | 34.38 psi | 4.05 psi | 4.77% |
| 9.5 s | 34.38 psi | 1.05 psi | 0.01% |
| 18.1 s | 34.39 psi | 0.05 psi | 0% |
| 33.3 s | 34.39 psi | 0.01 psi | 0% |
| Reconnected | 33.26 psi | 31.89 psi | 124.53% |

[Daylight](C05-Day.jpg) and [night](C05-Night.jpg) checks used external power. At 100% integrated lighting the labels were amber. There is a bright reflection on the ditching guard. A 1.96 s MAN selection left SYS 2 active. A longer selection followed by AUTO transferred control to SYS 1. The landing elevation display showed −2,000 and 14,000 ft at the selected limits.

| Ground check | FWD open | AFT open |
| --- | ---: | ---: |
| Manual FWD, DN for 6.9 s | 87.43% | 100% |
| Manual AFT, DN for 7.0 s | 100% | 87.37% |
| DITCHING with manual AFT | 0% | 87.37% |
| BOTH manual, UP with DITCHING | 8.85% | 96.22% |
| AUTO with DITCHING | 0% | 0% |
| FWD jammed open, AUTO with DITCHING | 100% | 0% |
| Jam cleared, DITCHING released | 100% | 100% |
| RAM AIR, automatic, low differential | 50.73% | 50.73% |

SimConnect controlled cockpit inputs on the parked aircraft. These tests do not establish physical mouse operation. The first run exposed a spurious controller change at startup and a missing delta glyph. The subsequent revision requires airborne evidence to arm the landing timer and draws the delta explicitly above the pressure dial.

**Cold-start retest on c153db01** · In the same Frankfurt D1 scenario, [CAB PRESS in AUTO](C05-Auto.jpg) showed a readable ΔP symbol and separated numbers. SYS 1 remained active across parked readings 94.57 seconds apart. With the [forward valve jammed](C05-Jam.jpg) and DITCHING selected, FWD showed amber at 100% and AFT closed. Both reopened after recovery. [Manual FWD](C05-Fwd.jpg) moved to 87.55% while AFT stayed at 100% and LDG ELEV showed 14,000 ft. [Manual BOTH](C05-Both.jpg) hid landing elevation. Returning to AUTO after 48.95 seconds in MAN selected SYS 2 and reopened both valves fully.

With both valves open, cabin ΔP telemetry read −0.22 psi with ADIRS off and +0.01 psi once air data became available. Check the fallback pressure reference separately from the isolated bleed duct.

**Offline tests** · All 25 build tests and the compiled PRESS and BLEED checks passed. Both new C05 controller tests passed. The wider native run passed 46 of 54 cases. The same eight cases failed on the preceding C06 baseline, covering decompression, takeoff rate and differential, cruise transition and stability, descent, open-door temperature and pack loss. A separate diagnostic run powered the pack sensors, revised the test exhaust and reduced the time step to 40 ms. It passed 51 of 54. Takeoff cabin rate, open-door temperature and the valve response to pack loss still failed. These diagnostic changes are outside the aircraft commit. Investigate these cases before relying on airborne behaviour.

**Limits on c153db01** · See the [subsequent C05 milestone](#c05-flight-schedule-and-cabin-protection) for updated status. The isolated duct decay rate is an estimate. The two outflow valves share the previous total effective area and DC supply assumptions. Three safety valves use a common effective opening. The negative relief valve has no separate model. The residual cabin pressure controller uses indicated speed and engine speed proxies, with the inherited pressure threshold and delay. The full long-haul climb and cruise schedule, independent valve wiring, cargo and avionics ventilation, and backup sensor resolution still need work. Ground tests cannot validate flight behaviour or landing timing. The 80-second changeover, split-valve logic, high-altitude and differential-pressure cases have offline coverage.

### C06 AIR and ECAM BLEED

[Panel geometry](C06-AIR.png) · [Aircraft c153db01](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/c153db01b389f4572903553d43b79786178b9023)

The layout follows the [A330neo photo reference](https://www.wp.maufox.net/a330neo/). The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-21-10 and DSC-36, provides the -941 reference for control logic and indication colours. The eight pushbutton faces measure 16.31 by 16.33 mm in the model. The project still assumes a 620 mm overhead width. PACK FLOW uses LO, AUTO and HI. Both cockpit and cabin temperature selectors control the inherited three-zone model. The two heater switches have position feedback only.

The pack controllers move the pneumatic flow valves and measure mass flow. They include ground start inhibition, door and fire interlocks, bleed temperature reduction and the 125% APU or single-pack demand. Each HOT AIR control commands its own pressure regulating valve. RAM AIR has flap travel, ditching inhibition and a differential pressure gate for mixer flow and automatic outflow assistance. BLEED uses precooler outlet pressure and separate valve position and disagreement signals.

**First MSFS run** · [6c2f9399](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/6c2f9399bc21d55a65a24416cac5ec8dc44553fc) at Frankfurt D1. With APU bleed on, both pack flow valves opened and the crossbleed opened in AUTO. HOT AIR 1 and 2 independently closed their respective valves. A simulated APU leak closed the APU valve and automatic crossbleed. Both engines started, the packs closed for starting and the source transferred from APU to engines. With X BLEED selected OPEN and a simulated right wing leak, the right bleed valve closed, the fault latched, the crossbleed stayed open and both pack demands fell from 120% to 80%. RAM AIR moved from open to closed with DITCHING and reopened on release.

The first run also exposed hidden button caps, missing HOT AIR 2 initialization and approximately 80% delivered flow against a 125% APU demand. The next revision limits visible cap travel to the available recess, initializes HOT AIR 2 alongside HOT AIR 1 in six flight presets, adds green backlighting control and increases pack discharge capacity.

**MSFS 2024 1.9.37.0 retest** · Aircraft [64221f00](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/64221f00831cd4672bbeaabd98a4e0d35c28abcf) at Frankfurt D1. All eight [button faces](C06-Overhead.jpg?v=1f953519) were visible under power. Both HOT AIR selectors initialized ON in the updated D1 flight. At [APU supply with crossbleed AUTO](C06-APU.jpg), the pack flow gauges rose past HI and the outlet pressures indicated 33 and 32 psi. [Manual isolation](C06-Isolated.jpg) closed the right pack valve, displayed amber. Each pack also closed separately on its own pushbutton.

| Ground configuration | Left flow | Right flow | Left outlet | Right outlet |
| --- | ---: | ---: | ---: | ---: |
| APU, AUTO | 124.96% | 124.99% | 33.26 psi | 31.89 psi |
| APU, X BLEED closed | 125.05% | 0.01% | 34.39 psi | 6.19 psi |
| Two engines at idle, AUTO at this load | 79.98% | 79.87% | 35.10 psi | 35.10 psi |
| Two engines at idle, HI | 118.71% | 119.36% | 30.52 psi | 30.28 psi |
| Two engines at idle, LO | 80.32% | 80.35% | 34.71 psi | 34.69 psi |
| Left wing leak, HI selected | 0% | 80.11% | 6.11 psi | 34.79 psi |

These are measured samples after changing configuration. They describe this simulation only. This earlier build retained about 6 psi after the flow stopped. The [C05 retest](#c05-cabin-pressure-and-c06-isolation) records the correction. Precooler losses and decay timing still need calibration. The modeled 42/45 psi regulator targets are upstream of these displayed outlet measurements.

[Engine start](C06-Start.jpg) closed both packs with the crossbleed open. On transfer to [both engines](C06-Engines.jpg), the left core passed 50% between 474.65 and 475.18 s. Left pack feedback changed from closed at 534.61 s to open at 535.17 s, consistent with the one-minute ground delay. A confirmed APU leak closed the APU valve and AUTO crossbleed. With both engines on, a left wing leak lit [ENG 1 BLEED FAULT](C06-Fault.jpg) and closed the left HP, regulating and pack valves. The right pack continued operating.

The ground tests used guarded simulator events and switch inputs. They do not establish all mouse hitboxes or in-flight behavior.

**Lighting retest** · [8545b523](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/8545b523e801f6d04871ea9e193511cc8fad35eb) changes only the cockpit model. The AIR diagram was dark at night on the previous build. It now samples the same illuminated texture as 235VU. With both AC buses powered, the green schematic and amber legends were visible at [100%](C06-Night.jpg), dimmer at [50%](C06-Half.jpg) and unlit at [zero](C06-Off.jpg). The electrical annunciators stayed on. [Daylight](C06-Day.jpg) shows the final panel with integrated lighting off. This run checked appearance only.

**Limits** · The passenger schedule, temperature derating slope, compressor temperatures, temperature valve position and ram capture area are estimates. Trim air still shares the inherited mixer. At this stage there was one outflow valve. C05 now uses two. One anti-ice feedback channel remains per wing. Core speed uses the simulator N2 mapping. Confirmed leak inputs do not model detection loops. Further work includes flight testing, complete fault annunciation, dual-channel failure testing, zone and heater modelling.

### Overhead lighting checks

The overhead now has rounded cutouts around 114 full edge seats and two partial seats at a joint. The ten former 235VU face screws are gone. Four edge fasteners use the same geometry, material and texture coordinates as their centre-column neighbours. [Compare the adjacent panels](Overhead-235VU.png). The cutouts follow the screw heads on the 620 mm model. Their dimensions are estimates pending a measured A330-941 panel. That earlier revision retained 25 non-emissive A32X markers, 823 animations and the existing lighting controls.

**MSFS 2024 · Frankfurt D1 · external power A · engines stopped**

In MSFS 2024 1.9.37.0 on [7a24d14a](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/7a24d14aa5ed0dd187e264fe2aa6d69f6dbd1748), the four replacements matched the adjacent hardware in daylight. At full brightness the lettering was amber, with no visible glow along the new recesses. The four screw centres measured 7–9 on the same 0–255 scale as the lettering below. The mouse wheel zoomed the view and did not change the setting. Direct mouse adjustment still needs verification.

[Daylight](Overhead-Day-0.jpg) · [Upper overhead](Overhead-UpperDay.jpg) · [Night 0%](Overhead-Night-0.jpg) · [Night 50%](Overhead-Night-50.jpg) · [Night 100%](Overhead-Night-100.jpg)

The previous build [ed39d7dd](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/ed39d7ddf92bb86464807e35c0f0ccbed19332da) confirmed the marker positions after moving the GPWS sticker off the recorder panel. The new five-point sweep on 7a24d14a used SimConnect to set the overhead integral light potentiometer (86). FCU and MIP were held at zero.

| Night setting | 0% | 25% | 50% | 75% | 100% |
| --- | ---: | ---: | ---: | ---: | ---: |
| ELEC lettering | 30 | 104 | 132 | 151 | 162 |
| HYD lettering | 29 | 98 | 126 | 146 | 156 |
| FUEL lettering | 29 | 100 | 127 | 143 | 156 |
| Green bus line | 26 | 163 | 188 | 201 | 208 |
| Temperature scale | 26 | 113 | 143 | 162 | 176 |

Values are the 99th percentile of screenshot luma in fixed areas on a 0–255 scale. They show a consistent response under these conditions. Camera exposure affects the result. ELEC had the same amber appearance as the neighbouring legends. The battery voltages and live annunciators stayed visible at minimum, while the yellow stickers remained dark at night. Bright reflections on the wiper knobs and EVAC guard, and partial overlap at PACK 1, need a separate review.

### C08 ground refuelling

At [df4b9c71](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/df4b9c713040aa73dfddbe9215cf331570085314) in MSFS 2024 at Frankfurt D1, flyPad Fast with two hoses took 245.85 seconds of active transfer from 9,999 to 79,282 kg. Stopping held 14,225 kg for 15 seconds. After restart all six quantities settled within 0.001 US gal of their targets.

At [8fc81916](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/8fc81916d6c76686d8c2e4a2c3ed61e9a22a4ae1), GSX started the transfer 0.59 seconds after hose connection. GSX subsequently reported no fuel change and disconnected at 44,265 kg. The aircraft continued to 79,282 kg. That run failed the disconnect check.

[22403ca0](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/22403ca0046686dd244be7b3055ba546082a7d0d) closes the fill valves on timed GSX hose loss and keeps all six targets for reconnection. The flyPad shows trim content and capacity at the tail. It derives the selected mass from target gallons and current units. The centre tank is narrower and longer, with a matching volume scale across the wings and tail. The compiled diagram passed 404 polygon area checks.

On a fresh MSFS 2024 load at Frankfurt D1, GSX connected and started the same two-hose Fast transfer automatically. All six valves opened. Trim closed first, then the outers, centre and finally both inners. The aircraft reached 79,282 kg in 246.01 seconds with a maximum individual tank error of 0.000395 US gal. The hose disconnected 6.68 seconds after flow stopped. GSX issued the service invoice, reported completion and returned to idle. The earlier abort did not recur. Forced disconnect and restart were tested offline in Real and Fast.

With GSX sync off, a one-hose flyPad top-up at Real took 118.97 seconds from 79,282 to 82,632 kg. Only centre and trim opened. Both wings held steady.

![C08 flyPad fuel diagram at 79,282 kg](C08-Fuel.svg)

*Diagram generated from the flyPad drawing and calculated targets. The cockpit layout surrounds this graphic with live readouts.*

The model uses a selected load above 23,900 kg for trim filling, following the [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-28-10-110. Intermediate trim interpolation, the initial 3,000 kg per inner tank and the one-hose flow estimate still need confirmation. GSX supplies connection state. Hose count is selected on the flyPad. The schematic uses a constant area per US gallon for both capacity and fuel on board. At the test density, each inner holds 33,719 kg, the centre 33,366 kg, each outer 2,930 kg and trim 5,002 kg.

### ECAM FUEL during refuelling

The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC‑28‑10‑110 and DSC‑28‑20 pp. 13–21, describes a combined trim isolation and inlet symbol. A green line along the pipe indicates an open path. The green cross-line means both valves are closed. Transfer triangles indicate movement between tanks. A ground uplift alone should leave them blank. Individual refuel selectors belong to the ground panel.

At [82be6772](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/82be67728c1662b04e874deb664b64a8d5b67ddd), the trim symbol also reads the ground inlet. Standby and centre pumps in normal idle show a green cross-line. Replaying the previous two uplifts through both compiled displays reduced false closed trim indications from 144 of 144 sampled inlet-open frames to zero.

In MSFS 2024 at Frankfurt D1, both engines stopped on external power, we used Fast with two hoses, interrupted flow and restarted at the same target. These are steady readings in kg from the cockpit screens.

| Stage | Screen | L outer | L inner | Centre | R inner | R outer | Trim | Total |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Initial | flyPad | 0 | 4,999 | 0 | 4,999 | 0 | 0 | 9,999 |
| Initial | ECAM | 0 | 5,000 | 0 | 5,000 | 0 | 0 | 10,000 |
| Stopped | flyPad | 2,031 | 7,030 | 2,031 | 7,030 | 2,031 | 2,031 | 22,184 |
| Stopped | ECAM | 2,030 | 7,030 | 2,030 | 7,030 | 2,030 | 2,030 | 22,180 |
| Complete | flyPad | 2,930 | 32,200 | 6,257 | 32,200 | 2,930 | 2,765 | 79,282 |
| Complete | ECAM | 2,930 | 32,200 | 6,260 | 32,200 | 2,930 | 2,770 | 79,280 |

The flyPad uses 1 kg, ECAM tanks 10 kg and ECAM total 20 kg in this build. Each display rounds the total separately. The trim symbol opened during filling and closed at the stop. After restart the trim inlet shut first, followed by both outers, the centre and finally both inners. No intertank transfer arrows appeared. In a separate replay of 22,133 MSFS samples through the compiled FUEL page, all six quantities and FOB matched the rounding rules. All 3,588 trim-open samples indicated open.

**Observed on 82be6772** — With centre pumps selected off, the manual stop triggered FUEL CTR TK XFR FAULT. The caution persisted and REFUEL IN PROCESS did not return on restart. The fuel quantity signal briefly rose by 48 kg at the stop and returned to the previous reading within 33 ms. Independent valve feedback and failure cases remain unverified.

### Interrupted refuelling with centre pumps OFF and ON

[3e0aa07e](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/3e0aa07e65ea8429cdef1a63cf3943be7bf8c5ae) separates pump selection, low pressure and transfer demand. The [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022) describes these separately in DSC-28-10-70 and DSC-28-20 pp. 2–9 and 21. We treat an intentional OFF selection alone as insufficient evidence of failed delivery. Low inner level with fuel in the centre, control failure, a blocked inlet and failed commanded delivery retain separate checks. The memo is limited to flight phases 1 and 10. Simulated panel and service state stand in for the actual panel switch positions.

The simulator hands the tanks back to the transfer controller after one 150 ms refuelling update so a late batch can settle. This timing and the use of flyPad stop as the panel OFF command are implementation choices. The controller stops delivery if required power or ground conditions are lost. The preselection survives the stop.

**MSFS 2024 · Frankfurt D1** — Both runs started at 9,999 kg on external power with engines stopped. We used flyPad Fast with two hoses, stopped while all six inlets were open, then restarted without changing the 79,282 kg target. The following readings are from the last recorded frame before each restart and the settled load. Quantities in kg are rounded individually.

| Centre pumps | Point | Left outer | Left inner | Centre | Right inner | Right outer | Trim | Total |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| OFF | After 15.0 s stopped | 1,693 | 6,693 | 1,693 | 6,693 | 1,693 | 1,693 | 20,159 |
| ON | After 52.6 s stopped | 1,325 | 6,586 | 800 | 6,586 | 1,325 | 1,325 | 17,948 |
| Both runs | Complete | 2,930 | 32,200 | 6,257 | 32,200 | 2,930 | 2,765 | 79,282 |

- **OFF** — All six refuel inlet signals closed within 0.18 s. No tank quantity changed during the stop.
- **ON** — The signals closed within 0.12 s. Both centre pumps ran. ECAM showed green arrows to the inner tanks. The centre lost 524.35 kg and each inner gained 262.18 kg. Total variation was below 0.002 kg. The simulated 5 kg/s per side is a model setting.
- **Restart** — The ON transfer arrows cleared. In both runs the memo returned within 0.09 s and all six refuel inlets reopened within 0.17 s. Neither the prior 47.7 kg stop transient nor the transfer caution recurred. ECAM displayed 79,280 kg at completion.

Controller tests cover single-pump operation, power loss, blocked transfer and pressure failures. At this revision, independent valve feedback, injected failures in MSFS and a fresh GSX disconnect test were still open. Five individual samples after pump startup showed zero pressure on one or both lines. Each recovered the next frame with both motors still running and no fault. The cause remains open.

### C08 pressure and valve feedback

[93e3d4bc](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/93e3d4bc5206b5d2221c9deafa22b6432f0ebdfb) uses separate trim inlet and isolation commands and positions. The FUEL symbol reads both positions, including when there is no flow. A failed open path shows amber in line. A blocked request with both valves closed shows an amber cross-line. Ground filling and aft transfer use the inlet. Forward transfer requires the isolation valve. See the [Cebu Pacific FCOM](https://www.scribd.com/document/631072327/A330-Flight-Crew-Operating-Manual-Effective-16-Jun-2022), DSC-28-10-90 and DSC-28-20 pp. 9 and 18–19.

During timed service the controller checks all six simulated valve positions before writing fuel. A mismatch holds the batch and stops the service after five seconds. Instant loading bypasses this gate. A centre pump with established pressure can bridge one missing sample of up to 75 ms while commanded, powered and running. A second low sample ends delivery. A stopped motor or an explicit pressure failure interrupts delivery immediately. Both timing limits are simulator choices.

Replaying 18,079 frames from the previous MSFS run covered all five single-frame pressure dips without a delivery cutout. The simulator still supplies the raw pressure samples. The native tests also covered sustained loss, conflicting valve states, both trim directions and 100,000 mass balances. The compiled ECAM component passed all 16 combinations of commands and positions. All 25 refuel and GSX tests passed.

**MSFS 2024 · Frankfurt D1 · external power, engines stopped** — In the parked transfer test, two healthy pumps supplied a simulated 5 kg/s to each wing. With the left pressure failed, both wings received 2.5 kg/s. With both pressures failed, delivery stopped. The FUEL page showed two amber LO legends. Stopping the left motor instead produced an amber horizontal line and the right pump supplied both wings. Blocking only the left transfer inlet stopped that side and raised the centre transfer caution. No isolated raw pressure dip recurred during this short live transfer test. The regression evidence for those dips comes from replay.

With no flow, the trim inlet and isolation valve could each fail open independently. The uncommanded inlet showed amber vertical. A forward request with isolation stuck shut showed amber horizontal and triggered the trim fault. Clearing the fault restored forward transfer to the centre tank and cleared the warning.

**GSX interruption · Fast · two hoses selected on flyPad** — GSX connected at 9,999 kg. During active filling we forced the trim inlet shut. All six valves were commanded open and five reported open. Fuel stopped at 13,163.52 kg. The controller disarmed and closed the remaining inlets 4.92 s after the mismatch. GSX disconnected 42.32 s after the mismatch and treated the partial delivery as a completed service. The aircraft held all six quantities and targets unchanged for 348.75 s from the mismatch until the next start.

After fault clearance and a second GSX request, filling restarted automatically 0.59 s after reconnection. The trim inlet closed first, followed by both outers and then the centre. GSX then reported no fuel change and disconnected during active delivery, even though its own log showed an increase from 46,780 to 47,333 kg in two seconds. One further 51.32 kg change appeared one frame after hose loss. Both inner valves closed 0.18 s after hose loss. Fuel held at 47,385.05 kg for 288.97 s with no further change to any tank. GSX recorded zero uplift for that service.

A third request restarted automatically 0.55 s after connection. Only the two inner inlets reopened. The aircraft reached 79,282.003 kg with a maximum individual tank error of 0.0004 US gal. Neither interruption triggered a centre transfer fault. All six targets survived both stops.

**Open checks** — Investigate why GSX sometimes aborts after about 122 s and reconcile its service accounting with aircraft quantities. Trace the last batch across the hose transition. Valve positions are simulated actuator states with independent failure inputs. The source of the earlier raw pressure dips and real actuator transit times remain unconfirmed.

### Hydraulic checks

At [249c70a7](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/249c70a7), three MSFS 2024 ground captures at Frankfurt covered engine operation, cargo hydraulics and overhead indications. The controls were driven through SimConnect. The final cockpit check showed all seven OFF legends together. Those results precede the latest refuelling integration.

### First electrical milestone

These offline renders show the initial overhead change from [#164](https://github.com/headwindsim/aircraft/pull/164). See the [register](#overhead-panel-register) for later changes.

| Original | Rescaled overhead |
| --- | --- |
| ![Original overhead](https://raw.githubusercontent.com/sodgaard/HW-A330-941-Aircraft/6a8bd844638770b35f8db731d35bb27284acb44e/Main-Cockpit.png) | ![Rescaled overhead](https://raw.githubusercontent.com/sodgaard/HW-A330-941-Aircraft/6a8bd844638770b35f8db731d35bb27284acb44e/Active235VU-Cockpit.png) |

## How to help

If you are working on an overlapping panel or system, please share the scope so we can coordinate. For test reports, include the commit, simulator version, starting state, steps, expected behaviour and observed result.
