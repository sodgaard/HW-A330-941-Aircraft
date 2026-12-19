# A330-941 EFB takeoff benchmark

The takeoff page uses measured SimBrief Headwind A339X cases from EKCH 22R and KDEN 16R. This is a simulator development benchmark. Captures used runway lengths with equal TORA, TODA and ASDA, engine anti-ice off, straight lineup and Improved Climb enabled. The flyPad interface supplies one runway distance and no runway identifier, so cases are matched against the scenario inputs available to the calculator. Select forward CG. The captures do not establish a trim setting, obstacle clearance, or CG sensitivity.

SimBrief reported limited data for the A339 and said its takeoff figures are estimates. Use the captures as simulator regression cases and as targets for matching SimBrief in MSFS. Their agreement with the EFB does not establish real-world A330-941 performance. The Airbus Trent 7000 planning curves are an independent reference for the published field-length envelope.

The calculator reproduces exact cases and uses piecewise linear interpolation for measured brackets in weight, QNH or runway length. Only one input varies within a bracket. It does not extrapolate or cross a flap, thrust mode, bleed setting or weight-driven FLEX step. Optimum flap choices remain measured cases. Unsupported or incomplete brackets show Incomplete calculations. A known runway weight limit can still reject a case without providing speeds.

The case references identify the source capture by time on 2026-12-13. The existing landing calculator remains in use.


## Multidimensional formula baseline

The Synology workbooks A320NX Takeoff.xlsx and A339 Takeoff.xlsx contain the same equations and numerical tables on the dry-limit, surface, FLEX and speed calculation sheets. The separate A330-941 Takeoff.xlsx is the matched-run benchmark with an Airbus planning chart. The A339 workbook's Distance model estimates dry-runway liftoff and distance to 50 ft from an entered rotation speed and a simplified Headwind thrust and aerodynamic model. Accelerate-stop and engine-out obstacle clearance need their own calculations.

The existing A330941TakeoffPerformanceCalculator evaluates the source equations with weight, flap, runway length, slope, lineup, wind, pressure altitude, temperature, bleed, surface and CG together. It calculates runway, second-segment climb, brake-energy and VMCG weight limits, searches for FLEX, and calculates and reconciles the speeds. Most of the fit coefficients and table breakpoints still come from the A320-251N implementation. The 251,000 kg structural cap does not change those underlying equations.

Run the direct formula comparison from the repository root:

    node scripts/a339x-audit-takeoff-formulas.cjs

The script reads the TypeScript source and captured cases and writes a JSON report to stdout. It accepts a second checkout root as its optional argument when that checkout has the pinned TypeScript and MSFS SDK dependencies installed. Each case records both results and the individual formula weight limits at OAT.

### Current calibration baseline

| Capture | Scenario | Source formula weight limit | SimBrief weight limit | Source formula status |
| --- | --- | ---: | ---: | --- |
| 114728 | EKCH 22R, 11,716 ft | 88,718 kg | 251,000 kg | TooHeavy |
| 104056 | KDEN 16R, 16,000 ft | 87,308 kg | 251,000 kg | TooHeavy |
| 104041 | KDEN 16R, 11,716 ft | 80,328 kg | 224,290 kg | TooHeavy |

The uncalibrated formula rejects all 57 captures for weight. SimBrief returned speeds in 56. A match on the KDEN short-runway rejection alone hides a 143,962 kg limit error.

Calibrate the A330 weight limits first. Use the Trent 7000 Airbus field-length curves to anchor the dry full-thrust runway equation. Model SimBrief limits at 251,000 kg as capped observations: they cannot identify how far the individual limits lie above the structural cap. Fit the speed and FLEX equations against crossed captures within the same flap, thrust and surface regime. Use independent captures to check the fitted coefficients and transitions. Use declared TORA, TODA and ASDA as separate inputs when calibrating the distance calculations. The current benchmark supplies equal distances, so it cannot identify their separate effects.

Only 10 of the 57 captures report a limit below 251,000 kg. These points constrain the reported maximum weight but do not expose all four internal limiting branches.

### First dry-runway calibration

The diagnostic interpolates A330-900 Trent 7000 planning weight limits along field length, across pressure-altitude curves from 0 to 8,000 ft, and between ISA and ISA +15 °C. Points were sampled from the PDF paths at 5 t increments and field lengths were rounded to 5 m. The two charts have no flap-specific curves and do not resolve separate declared distances. [Airbus ISA chart](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A330_20251201.pdf#page=287) · [Airbus ISA +15 chart](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A330_20251201.pdf#page=298)

The two dry TOGA fit captures were checked against their original screenshots. SimBrief reported Field Length as the limiting factor in both. The local corrections are +3,700 kg for CONF 2 (103145, 9,478 ft) and 0 kg for CONF 1 (115443, 10,038 ft), rounded to 100 kg. These corrections are evaluated at the matched weather, surface, slope and bleed conditions within the observed runway length range for each flap. The 9,478 ft CONF 2 FLEX capture reproduced the same weight limit as the TOGA fit capture. This checks consistency at that condition. Additional uncapped runs at different lengths and weather are needed to measure the corrections away from the fits.

The audit provides a planning estimate in 21 captures and the matched correction in 16. Pairing that corrected runway limit with the existing second-segment, brake-energy and VMCG limits still rejects all 16. The second-segment limit governs all 16. The legacy brake-energy limit is below the entered weight in all 16, and the VMCG limit is below it in 8. The separate diagnostic leaves the existing FLEX and V-speed calculations available for later comparison.

KDEN 16R at 30 °C and 30.02 inHg is about ISA +26 °C. At 11,716 ft and the same pressure altitude, the ISA +15 °C chart gives 228,055 kg as a cooler-condition reference. The 224,290 kg SimBrief limit at the actual temperature appears in both 104351 and 104041. The original screenshots have bleed set to Auto, with the successful 220,000 kg case reporting ON and the rejected 240,000 kg case reporting OFF. Keep those cases out of a fixed-bleed fit. At 16,000 ft, the 240,000 kg capture is structurally capped and reports increased speeds for improved climb. The captures do not identify a numerical second-segment limit.

### Climb and brake-energy calibration evidence

The A330-941 type data gives a sea-level static takeoff rating of 72,834 lbf per Trent 7000-72. Headwind's engine configuration uses that rating. Its A339X FADEC tables schedule thrust with altitude, temperature and bleed. The configured wing geometry and flap drag provide a starting point for the simulator drag model. The static rating alone cannot determine thrust at V2 or the drag from the inoperative engine and rudder. For the simulated second segment, measure stable gear-up, fixed-flap, one-engine-inoperative climb at V2. Compare the climb gradient using horizontal speed through the air and fit the thrust-minus-drag residual across weight, flap, temperature, pressure altitude and packs. The twin-engine gross certification reference is 2.4 percent. [A330 type certificate data](https://www.easa.europa.eu/en/downloads/7518/en#page=90) · [Climb requirement](https://www.law.cornell.edu/cfr/text/14/25.121)

The audit adds the required excess thrust at 2.4 percent, estimated V1 groundspeed, whole-aircraft kinetic energy at V1, and the shortfall of the legacy branches at weights where SimBrief returned speeds. At 240,000 kg the required excess thrust is 56.5 kN. The matched TOGA cases 103130 (EKCH) and 104056 (KDEN) estimate 722 MJ and 903 MJ at V1 respectively. This uses CAS as an approximation for EAS with a density correction and the captured wind component. It does not estimate wheel work or the peak speed during a reject.

Brake capacity needs approved maximum brake-energy or VMBE data for the exact A330-941 weight variant and brake installation. The public brake standards describe the worn-brake energy test and do not supply that capacity. For the simulator, match mass, CG, runway, starting brake temperature and brake mode, and record peak groundspeed, brake pressure or command, spoilers, reverse, stopping distance and wheel temperature. Wheel torque times wheel angular speed integrated through the stop gives wheel work if those measurements are available. With only groundspeed and temperature, the traces constrain the simulator stop and thermal response but do not establish maximum wheel-brake capacity. [Accelerate-stop requirement](https://www.law.cornell.edu/cfr/text/14/25.109) · [Brake energy requirement](https://www.law.cornell.edu/cfr/text/14/25.735)

For the next SimBrief captures, use the same Headwind A339X profile, straight lineup, feet and kilograms, 240,000 kg, dry runway, anti-ice off, and FLEX disabled with TOGA/FLEX selected. At KDEN 16R, hold TORA/TODA/ASDA at 16,000 ft, CONF 2, calm wind and 30.02 inHg. Capture the Improved Climb toggle at 30 and 40 degrees C with bleeds forced on, then repeat the hot Improved Climb run with bleeds forced off. At EKCH 22R, use CONF 1, bleeds forced on, 30 degrees C, 29.92 inHg and Improved Climb disabled. Hold TORA at 11,000 ft and TODA at 11,716 ft. Capture calm and an aligned 10 kt tailwind at ASDA 11,716 ft, then repeat the tailwind with ASDA 11,000 ft. These are custom simulator test distances. Record the displayed limiting factor, maximum weight and temperature, reported bleed, V-speeds, stopping distance, latest reject point and the displayed declared distances. A structural cap is a lower bound. An ASDA-only response constrains the stopping-distance model. A brake-energy coefficient needs a brake-energy-limited target or a measured brake-work trace. [SimBrief declared-distance inputs](https://forum.navigraph.com/t/ofp-lido-layout/21388)

### SimBrief captures 170245–170621

All eight screenshots were checked against the requested test matrix. They used the Headwind A339X/Trent 7000-72 profile, at 240,000 kg, dry, anti-ice off, with FLEX enabled. The KDEN C1–C4 inputs used Auto bleed. C5 used Off. The EKCH B1–B3 inputs all used Auto bleed with Improved Climb enabled.

- KDEN 170311 and 170327 are matched Improved-Climb-disabled runs. SimBrief labeled both Climb Gradient limited and showed maximum weights of 231,459 kg at 30 °C and 204,518 kg at 40 °C. That gives a local SimBrief slope of −2,694.1 kg/°C. Both runs were rejected and displayed bleeds OFF. The displayed value does not establish a fixed-bleed calibration, and SimBrief's generic Climb Gradient label alone does not identify a certified second-segment limit.
- At 40 °C, enabling Improved Climb raised the displayed maximum by 14,900 kg and switched the binding label to Tire Speed (170345). Selecting bleed Off explicitly produced the same 219,418 kg result (170411). These points constrain a tire-speed transition. They do not measure VMCG or brake capacity.
- At EKCH, B1 and B2 used TORA/TODA/ASDA of 11,716 ft. B3 used 11,000 ft for all three and switched from FLEX with bleeds ON to TOGA with bleeds OFF. The B2/B3 pair does not isolate ASDA. Both report Field Length, so this set contains no brake-energy-limited target.

The new rows retain the requested and reported configurations, the separate declared distances and the displayed limiting factor. The audit projects each capture onto the legacy equations and reports both bleed cases for rejected Auto inputs. The local climb line is an audit reference over 30–40 °C. The new rows are not used in the EFB's case lookup because that interface does not distinguish Improved Climb and independent TORA/TODA/ASDA.

### SimBrief follow-up captures 172342–172658

KDEN 172637 matched the earlier Auto-bleed, Improved-Climb-disabled conditions at the held-out 35 °C temperature. SimBrief reported 219,840 kg, Climb Gradient limited. The 30–40 °C line predicted 217,988.5 kg, an underestimate of 1,851.5 kg (0.84 percent of the reported limit). At 210,000 kg, capture 172658 returned 139/139/144 kt and FLEX 37 °C with bleeds ON.

The two additional 35 °C KDEN runs had Improved Climb enabled and used magnetic 352/00, which was also calm. At both weights, the reported limit was 237,872 kg, Field Length limited. Comparing the two 210,000 kg runs, Improved Climb changed V1/VR/V2 from 139/139/144 to 166/169/175 kt, FLEX from 37 to 41 °C, and stop distance from 10,958 to 15,432 ft. Both successful runs reported bleeds ON.

EKCH 172540 used Auto bleed and showed 11,716 ft for TORA, TODA and ASDA. It returned TOGA with bleeds ON. This provides a full-length TOGA comparison for the existing tailwind FLEX capture. The ASDA-only and brake-energy-limited targets remain open.

### SimBrief captures 202357–203923

Fourteen screenshots contain thirteen distinct calculations. The A runs used EKCH 22R and Auto bleed. Wind 055/08 magnetic produced an 8 kt tailwind on 22R. Wind 216/10 magnetic produced a 10 kt headwind. Those components reverse on 04R. Capture 203022 used 10,794 ft and 216/10 magnetic. The planned 04R validation point used 10,400 ft and calm wind. Capture 202751 repeats 202929. The matching 04R validation point is recorded below as run 8.

The 22R weight and temperature corners include a TOGA solution at 240,000 kg and -3 °C and an Auto bleed switch to Off at 240,000 kg and 30 °C. These points check regime changes. At 226,395 kg, -3 °C and 1011 hPa, shortening the coupled distances from 10,794 to 10,000 ft reduced FLEX from 44 to 34 °C with the tailwind and from 47 to 46 °C with the headwind. Both headwind captures reported increased speeds for Improved Climb. Treat this as a coupled wind and length response at the tested configuration.

KDEN B1 and B2 requested Auto bleed. All four B runs used magnetic calm. At 35 °C, the Auto solution with bleeds On and the explicit Off solution report the same speeds and climb-limited maximum weight. Explicit Off reduces the displayed stopping distance by 655 ft. At 40 °C, both requests exceed the 204,518 kg reported climb limit. The rejected Auto result displays Off and supplies no paired forced-On limit.

The SimBrief distance selector in use applies one length adjustment to the declared distances. In C1, TORA, TODA, and ASDA were all 11,000 ft, and Auto selected bleeds Off. The reported factor was Field Length. This case can check the combined runway-length response. Independent distance effects and a brake-energy limit remain open.

The legacy multidimensional formula reports TooHeavy for all thirteen new calculations. SimBrief supplies speeds for eleven of those cases.

### EKCH 04R captures 205351–205754

The eight captures matched the runway, weights, weather and distances in the 04R matrix. FLEX and Improved Climb were disabled throughout, and every capture returned TOGA with Auto selecting bleeds On. SimBrief used 17 ft elevation and -0.04% gradient. The cockpit screenshot showed 15 ft and a displayed 0% slope. Keep these cases in the TOGA diagnostic set.

At 10,794 ft and 8 kt reported headwind, moving from -3 to 30 °C increased stopping distance by 483 ft at 226,395 kg and 317 ft at 240,000 kg. At 226,395 kg and -3 °C, the 10 kt tailwind increased stopping distance by 2,007 ft at both runway lengths. At 10,000 ft, that tailwind case was Field Length limited to 239,616 kg. TORA, TODA, and ASDA changed together.

Run 8 (205754) remains reserved for validating the TOGA formulas with weight, temperature, QNH, length, and wind changed together.

The legacy multidimensional formula reports TooHeavy for all eight 04R cases. SimBrief supplies speeds in every capture.

### EKCH 04R repeats with FLEX and Improved Climb enabled

Runs 1, 4, 6, and 8 match the runway, weights, weather, and distances of TOGA control captures 205351, 205447, 205629, and 205754. TORA Length was selected in the form, and each result shows equal TORA, TODA, and ASDA. Auto selected bleeds On throughout.

| Run | Capture | V1/VR/V2 (kt) | Thrust | Takeoff (ft) | Accelerate-stop (ft) | Stop margin (ft) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 210937 | 149/153/159 | FLEX 47 °C | 10,126 | 9,960 | 834 |
| 4 | 211405 | 149/153/159 | FLEX 47 °C | 10,126 | 9,960 | 834 |
| 6 | 211351 | 149/149/154 | TOGA | 9,380 | 9,396 | 604 |
| 8 | 211328 | 148/154/157 | FLEX 41 °C | 10,314 | 9,881 | 519 |

SimBrief marked the speeds as increased for climb on runs 1 and 4. Run 6 still selected TOGA and matched the control speeds, stopping distance, and 239,616 kg field-length limit. Both versions of run 8 are held out for validation at combined input changes. The repeats switch both options together. Their differences measure the combined effect of those settings.

### Initial EKCH 04R dry CONF 1+F fit

The legacy OAT limits across the 04R captures are 83–89 t for second segment, 85–94 t for runway and 87–89 t for brake energy. The inherited A320 coefficients therefore reject the A339 takeoff weights before any speed or FLEX equation runs.

For EKCH 04R, the EFB uses the dry CONF 1+F fit after the existing benchmark lookup. The widget passes the selected airport and runway to scope the fit. It covers straight lineup with the measured wind, length, OAT, weight, and near-level geometry, with packs on and anti-ice off. The pressure-altitude correction follows the ISA chart near 240 t and is limited to 0–400 ft. The longest runway capture constrains the length correction with a capped limit. Capped observations cannot identify individual climb, brake-energy or VMCG limits. The FLEX policy uses a provisional 30 °C minimum between the observed 19 °C TOGA-only endpoint and the lowest comparable 33 °C FLEX result at EKCH.

Both captures for run 8 were excluded from coefficient estimation. The formula audit compares the calibrated EFB path and the inherited equations separately.

- Run 3 TOGA differs by +1 ft in accelerate-stop distance.
- Run 5 TOGA predicts a weight limit 1,492 kg below SimBrief.
- Runs 6 and 7 predict accelerate-stop distance 71 ft higher than SimBrief, including run 6 with FLEX and Improved Climb allowed.
- Held-out run 8 TOGA predicts +455 ft accelerate-stop and a 1,479 kg lower weight limit.
- Held-out run 8 with FLEX and Improved Climb allowed falls back to TOGA when its FLEX stopping-distance estimate exceeds the available distance. Relative to the SimBrief FLEX result, V1/VR/V2 differ by +1/−2/−1 kt, accelerate-stop by −958 ft, and the weight limit by −1,479 kg.

### EKCH 04R uncapped field-length checks

Runs 9–12 used 226,395 kg, QNH 1011 hPa, dry runway, CONF 1+F, Auto bleed (On), anti-ice Off, FLEX enabled, and Improved Climb enabled. Every result reported Field Length. Each run used equal TORA, TODA, and ASDA.

| Run | Capture | TORA (ft) | Tailwind (kt) | OAT (°C) | SimBrief limit (kg) | EFB limit (kg) | EFB − SimBrief (kg) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 9 | 214342 | 10,150 | 10 | -3 | 242,500 | 241,912 | −588 |
| 10 | 214420 | 10,400 | 10 | -3 | 246,539 | 245,904 | −635 |
| 11 | 214435 | 10,250 | 10 | 12 | 238,632 | 243,575 | +4,943 |
| 12 | 214445 | 10,000 | 5 | 12 | 246,539 | 242,448 | −4,091 |

The two −3 °C cases differ by roughly −600 kg. At 12 °C, the fit overestimates one limit by 4,943 kg and underestimates the other by 4,091 kg. These results rule out a single 1,500 kg correction across the tested conditions. The 12 °C cases combine different distance and wind inputs. The existing fit selected TOGA in runs 10–12, for which SimBrief selected FLEX 34, 32, and 41 °C. Both versions of run 8 remain held out, and these checks were evaluated with the existing coefficients.

### Field-length coefficients and TOGA stopping response

The [Airbus Trent 7000 planning curves](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2025-12/AC_A330_20251201.pdf#page=287) now also return the field length required at a fixed weight. The audit interpolates lengths at the same weight across pressure altitudes and the two published temperatures. At colder conditions the 04R calibration uses the ISA curve and fits the simulator temperature response separately. The published ISA and ISA +15 °C curves cover 0 to 8,000 ft, with weight limits that vary by curve.

The EKCH 04R candidate starts at 2,684.6 chart metres for a 10,000 ft runway, 10 kt tailwind, and −3 °C. With wind and OAT fixed, the three cold field-limited samples give 2.086 chart metres per runway metre. Omitting each cold sample in turn gives maximum absolute error of 518 kg across those three predictions. The two 12 °C samples imply 92.7 chart metres per knot after applying the cold length slope, and the 10 kt tailwind samples imply −14.1 chart metres per °C across −3 to 12 °C. The warm observations determine the two warm coefficients exactly. They lack an independent warm check and do not resolve a wind–temperature interaction. This field-length fit is evaluated in the audit. Out-of-range extrapolation reaches the 251,000 kg cap for both held-out run 8 captures, whose zero wind and 1000 hPa were excluded from fitting. A cap match provides a one-sided check.

At EKCH 22R, in the matched 30 °C and 29.92 inHg setting with packs on and a 1 kt tailwind, the planning-length corrections are +2.6 m for CONF 1 (115443) and +140.7 m for CONF 2 (103145). The matched FLEX repeat for each flap confirms the same reported weight limit. One uncapped point per flap leaves the effect of runway length, wind and temperature on those offsets open. The 251,000 kg check at this temperature and pressure altitude extends beyond the sampled chart overlap.

The 04R TOGA stopping-distance wind correction now uses a fitted ground-speed exponent of 1.94 for the wind component, with the original squared speed term for the reference calculation. The longer-runway pair 205351 and 205651 gives the exponent, and the shorter-runway pair 205559 and 205629 reproduces the stopping-distance response within 1 ft. The initial run 8 TOGA result overestimated accelerate-stop by 426 ft. The FLEX-allowed repeat fell back to TOGA, with stopping distance 987 ft below the SimBrief FLEX result. This comparison checks the simulator stopping-distance equation. It supplies no isolated brake-energy limit.

The initial KDEN climb-gradient diagnostic used the observed Auto-bleed, Improved-Climb-off line. Its 35 °C validation missed by 1,852 kg. Explicit bleed settings, additional flap configurations, engine-out climb traces, and brake-energy or tire-speed limit data are needed for the separate A339X limiting branches.

### EKCH 04R wind and pressure checks

The four cases used 10,250 ft for TORA, TODA, and ASDA, 226,395 kg, dry runway, CONF 1+F, Auto bleed (On), anti-ice Off, and FLEX and Improved Climb enabled. All four results used the unadjusted climb speeds.

| Run | Capture | Tailwind (kt) | OAT (°C) | QNH (hPa) | SimBrief limit (kg) | Pre-calibration EFB − SimBrief (kg) | SimBrief thrust |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A1 | 220051 | 10 | −3 | 1011 | 244,231 | −656 | FLEX 32 °C |
| A2 | 220106 | 5 | −3 | 1011 | 251,000 (structural cap) | −4,642 | FLEX 44 °C |
| A3 | 220119 | 5 | 12 | 1011 | 248,846 | −2,488 | FLEX 44 °C |
| A4 | 220134 | 10 | 12 | 1000 | 237,308 | +4,480 | TOGA |

At 12 °C and 1011 hPa, reducing the tailwind from 10 to 5 kt raised the reported field-length limit by 10,214 kg (214435 to A3). With a 10 kt tailwind, reducing QNH from 1011 to 1000 hPa lowered the field-length limit by 1,324 kg and switched FLEX 32 °C to TOGA (214435 to A4). Before calibration the EFB audit selected TOGA in A1–A3. Both versions of run 8 remain held out.

### KDEN 16R bleed and temperature checks

The four cases used 16,000 ft for TORA, TODA, and ASDA, 200,000 kg, dry runway, calm wind, CONF 2, 30.02 inHg, anti-ice Off, FLEX enabled, and Improved Climb disabled. The bleed selector offers Auto and Off. The successful Auto cases reported On at both temperatures.

| Run | Capture | OAT (°C) | Bleed requested / reported | Climb limit (kg) | Thrust | Accelerate-stop (ft) |
| --- | --- | --- | --- | --- | --- | --- |
| B1 | 220234 | 30 | Auto / On | 231,459 | FLEX 40 °C | 9,858 |
| B2 | 220249 | 40 | Auto / On | 204,518 | TOGA | 9,858 |
| B3 | 220705 | 40 | Off / Off | 204,518 | TOGA | 9,409 |
| B4 | 220525 | 30 | Off / Off | 231,459 | FLEX 41 °C | 9,546 |

Switching bleed Off reduced accelerate-stop distance by 312 ft at 30 °C and by 449 ft at 40 °C. SimBrief reported the same climb-limited weight for On and Off at each temperature. The two temperatures corroborate the existing climb-limit endpoints. The 30 °C distance pair includes a 1 °C FLEX change, while the 40 °C pair stays at TOGA. Before calibration, the inherited formula reported TooHeavy for all four accepted cases. An isolated brake-energy limit requires a capture that identifies brake energy as the limiting factor.

### EFB calibration using the wind, pressure, and bleed checks

EKCH 04R dry CONF 1+F uses the ISA planning curve with effective-length corrections for runway length, wind, pressure altitude and the observed temperature response. The cold tailwind captures set the reference length slope. The measured 5 kt tailwind pair at 12 °C sets a separate length slope, with interpolation between the two wind conditions. The 1011/1000 hPa pair at 12 °C and 10 kt tailwind sets the local pressure response. A2 locates a lower bound at the structural cap. The fit retains the existing takeoff-weight dependence for speeds. FLEX tests progressively lower assumed temperatures if the first estimate exceeds the available distance. FLEX stopping distance uses the measured settings normalized by decision ground speed.

KDEN 16R uses a local dry CONF 2 climb-limit fit after the existing benchmark and interpolation paths. The 30, 35 and 40 °C paired limits anchor the temperature curve. The new 200 t cases and earlier 210 t cases set speeds and accelerate-stop across that weight interval. The fit is scoped to the measured 16,000 ft, 30.02 inHg and near-calm conditions. The source captures used Improved Climb disabled. Both versions of EKCH run 8 (205754 and 211328) remain independent validation cases.

| Remaining difference | Audit result (EFB minus SimBrief) |
| --- | --- |
| EKCH A1 | Weight limit −1 kg |
| EKCH A4 | V1 −1 kt, accelerate-stop −154 ft, weight limit +9 kg |
| EKCH runs 9 and 10 | Weight limits −195 and +253 kg, respectively |
| EKCH run 8 TOGA | Accelerate-stop +426 ft, weight limit −214 kg |
| EKCH run 8 FLEX allowed | FLEX −2 °C, V1/VR/V2 +1/−1/−1 kt, accelerate-stop −467 ft, weight limit −214 kg |

Legacy TOGA cases have up to 1 ft of rounding difference. The KDEN cases B1–B4 match in thrust mode, FLEX, speeds, stopping distance and climb-limited weight.

### KDEN 16R flap, Improved Climb and anti-ice checks

SimBrief entry order for the fixed inputs in K1–K6:

1. Aircraft and variant — A339, Headwind Simulations (MSFS) A339X, F-WTTN
2. Airport and runway — KDEN 16R
3. TORA Length — 16,000 ft, with lengths in feet and weights in kilograms
4. Takeoff weight — 200,000 kg
5. Thrust setting — TOGA/FLEX
6. Bleed — Auto, which reported On in all six runs
7. Wind — True 000/00
8. Pressure — 30.02 inHg
9. Surface — Dry
10. FLEX/assumed temperature — Enabled

| Run | Flap | Anti-ice | OAT (°C) | Improved Climb | Capture | Limiting factor | Limit (kg) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| K1 | 1 | Off | 30 | Disabled | 222844 | Climb gradient | 227,891 |
| K2 | 1 | Off | **40** | Disabled | 222912 | Climb gradient | 203,610 |
| K3 | **3** | Off | 40 | Disabled | 222920 | Climb gradient | 204,448 |
| K4 | 3 | Off | **30** | Disabled | 222930 | Climb gradient | 240,188 |
| K5 | **2** | Off | **40** | **Enabled** | 222937 | Tire speed | 219,418 |
| K6 | 2 | **Engine** | 40 | **Disabled** | 223041 | Climb gradient | 204,189 |

Relative to the matched CONF 2 captures, CONF 1 changed the reported climb limit by −3,568 kg at 30 °C and −908 kg at 40 °C. CONF 3 changed it by +8,729 kg at 30 °C and −70 kg at 40 °C. With CONF 2 and 40 °C fixed, Improved Climb changed the reported limiting factor from climb gradient to tire speed, raised the limit by 14,900 kg and increased each V-speed by 30 kt. The tire-speed result identifies the active constraint in this run. The certified tire installation and speed limit still require aircraft-specific data. Engine anti-ice with Improved Climb disabled reduced the reported weight limit by 329 kg and increased accelerate-stop distance by 44 ft with the same speeds.

### EKCH 04R wet runway checks

SimBrief entry order for the fixed inputs in E1–E2:

1. Aircraft and variant — A339, Headwind Simulations (MSFS) A339X, F-WTTN
2. Airport and runway — EKCH 04R
3. Units — feet and kilograms
4. Takeoff weight — 226,395 kg
5. Flap and thrust — 1 and TOGA/FLEX
6. Bleed — Auto, reported On
7. Anti-ice — Off
8. Wind — Magnetic 216/05
9. Temperature and pressure — 12 °C and 1011 hPa
10. Surface — Wet
11. FLEX/assumed temperature — Enabled
12. Improved Climb — Enabled

| Run | TORA length (ft) | Capture | Matched dry capture | Wet minus dry limit (kg) | Wet minus dry stopping distance (ft) |
| --- | --- | --- | --- | --- | --- |
| E1 | 10,250 | 223129 | 220119 | −121 | +54 |
| E2 | **10,000** | 223141 | 214445 | −1,689 | +251 |

SimBrief's A339 profile offered Dry and Wet. Both wet results were Field Length limited and used equal TORA, TODA and ASDA. Relative to the dry controls, V1 was lower by 9 kt at 10,250 ft and 10 kt at 10,000 ft. This pair constrains the combined effect of length and wetness in the simulator. The required distances, brake-energy limit and surface penalties still need independent evidence. Both variants of EKCH run 8 remain held out.

### Plan for completing the A339X takeoff constants

1. **Identify the supported aircraft.** Record the A330-941 weight variant, Trent 7000 rating, brake and tire fit, and applicable flap and landing-gear modifications. Airbus certified an A330neo enhanced takeoff package with changes to flap positions and gear retraction. Its results require the matching aircraft configuration. [Airbus certification announcement](https://www.aircraft.airbus.com/en/newsroom/web-story/2025-04-easa-certifies-enhanced-take-off-performance-package-for-a330neo)
2. **Fit the dry field-length and speed tables.** Use CONF 1+F, 2 and 3, with light, medium and near-limit weights, short and full runway, and low, middle and high pressure altitude. Sample cold, ISA, ISA +15 °C and hot conditions as the supported envelope permits. Add matched headwind, tailwind, uphill and downhill pairs, then cross wind with temperature and slope with length. The planning curves anchor overall field length versus weight and altitude. Flap-specific distance and speed data need the applicable Airbus AFM performance data or a versioned operator-authorized Flysmart+ reference. [Airbus ISA curve](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2025-12/AC_A330_20251201.pdf#page=287) · [Airbus ISA +15 °C curve](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2025-12/AC_A330_20251201.pdf#page=298)
3. **Identify each limiting branch independently.** Match TOGA/FLEX, Improved Climb, packs and engine/wing anti-ice at low and high altitude. Obtain applicable Trent 7000 takeoff thrust and temperature schedules, one-engine-inoperative climb at V2 by flap and bleed setting, minimum control and unstick speed tables, max tire ground speed for the installed tires, and VMBE or eligible brake energy by brake installation and starting temperature. Seek branch-limited observations on either side of the regime change. A structural cap supplies a bound on the other limits. [Airbus takeoff speed limits](https://safetyfirst.airbus.com/control-your-speed-at-take-off/) · [Airbus brake testing](https://safetyfirst.airbus.com/airbus-brake-testing/)
4. **Fill runway, obstacle and loading corrections.** Use approved dry/wet and contaminant-type/depth data for accelerate-stop, takeoff distance, and runway-specific limits. Vary TORA, TODA, and ASDA independently using approved references, and check a representative obstacle-limited case with an engine-out path. Validate intersection or lineup corrections from aircraft geometry and the applicable approved method. Use forward, mid and aft takeoff CG at two or more weights to obtain speed effects and the weight/CG stabilizer trim schedule. Test Optimum and FLEX/TOGA changes against the corresponding fixed-flap solutions.
5. **Validate outside the fitted points.** Keep captures 205754 and 211328 outside every fit. Reserve additional combinations at a separate runway and near each regime transition. Compare the limiting factor, limiting weight, thrust mode, FLEX, speeds, accelerate-stop, takeoff distance and, where available, obstacle clearance. Record the reference, conditions, and validated range beside each coefficient. Keep SimBrief-derived values tied to simulator behavior and use Airbus or an approved operator reference for aircraft-specific limits.

### Crossed calibration batches and validation plan

Complete a group before moving to the next. Reuse earlier controls where their settings match. A crossed block estimates an interaction by measuring one variable at more than one setting of the other variable. Apply the fit to new combinations only after testing the reserved cases.

1. **Dry runway and mass (A).** Use the earlier 226,395 kg dry runs at 10,000 and 10,250 ft and 1011 hPa as controls. Cross length with mass at 12 °C, and pressure with mass at 10,250 ft. The cold 10,000 ft check pairs with the existing warm run. A1 is structurally capped and supplies a lower bound.

2. **Wet runway and mass (B).** Use A2–A4 as direct dry controls and the earlier wet captures 223129 and 223141 as the lighter wet references. The same cases constrain surface × length, surface × mass and the first surface × pressure check.

3. **Climb and speed (C).** Cross CONF 1 and 3 with 200 and 210 t at 35 °C. Combine with the earlier 200 t cases at 30 and 40 °C in all three flap settings. Add spanning TOGA/FLEX and anti-ice/bleed pairs before broadening the thrust and climb envelope.

4. **Next geometry and limiting regimes.** Repeat a matched dry CONF 2 baseline across low, middle and high pressure altitudes at equivalent ISA deviations. At each usable runway, use intersecting wind/slope pairs and alternate coupled lengths. Put separate TORA/TODA/ASDA, obstacle and brake-energy cases behind reference data that exposes those inputs or limiting branches. Use approved A339X data for the CG/trim and certification limits.

5. **Skew validation (S).** Reserve the three runs below and the original EKCH 04R run 8 TOGA and FLEX captures, 205754 and 211328. Anchor estimators to the calibration rows. Use reserved cases to measure combined-input errors after each formula update.

### A — EKCH 04R dry calibration

1. Aircraft and variant — A339, Headwind Simulations (MSFS) A339X, F-WTTN
2. Airport and runway — EKCH 04R
3. Units — feet and kilograms
4. Flap and thrust — 1 and TOGA/FLEX
5. Bleed — Auto, reported On
6. Anti-ice — Off
7. Wind — magnetic 216/05
8. Surface — Dry
9. FLEX/assumed temperature — Enabled
10. Improved Climb — Enabled

| Run | TORA (ft) | Weight (kg) | OAT (°C) | QNH (hPa) | Capture | Limit (kg) | Thrust | V1/VR/V2 (kt) | Accelerate-stop (ft) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A1 | 10,000 | 226,395 | -3 | 1,011 | 224219 | 251,000 | FLEX 41 °C | 148/150/154 | 9,699 |
| A2 | 10,000 | **238,000** | **12** | 1,011 | 224247 | 246,539 | TOGA | 150/154/158 | 9,443 |
| A3 | **10,250** | 238,000 | 12 | 1,011 | 224305 | 248,846 | FLEX 32 °C | 147/154/158 | 9,717 |
| A4 | 10,250 | 238,000 | 12 | **1,000** | 224320 | 247,510 | TOGA | 149/154/158 | 9,462 |
| A5 | 10,250 | **226,395** | 12 | 1,000 | 224326 | 247,510 | FLEX 42 °C | 148/151/154 | 9,932 |

### B — EKCH 04R wet calibration

1. Aircraft and variant — A339, Headwind Simulations (MSFS) A339X, F-WTTN
2. Airport and runway — EKCH 04R
3. Units — feet and kilograms
4. Flap and thrust — 1 and TOGA/FLEX
5. Bleed — Auto, reported On
6. Anti-ice — Off
7. Wind — magnetic 216/05
8. Surface — Wet
9. FLEX/assumed temperature — Enabled
10. Improved Climb — Enabled

| Run | TORA (ft) | Weight (kg) | OAT (°C) | QNH (hPa) | Capture | Limit (kg) | Thrust | V1/VR/V2 (kt) | Accelerate-stop (ft) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| B1 | 10,000 | 238,000 | 12 | 1,011 | 224335 | 244,850 | TOGA | 142/154/158 | 9,971 |
| B2 | **10,250** | 238,000 | 12 | 1,011 | 224340 | 248,725 | FLEX 31 °C | 140/154/158 | 10,146 |
| B3 | 10,250 | 238,000 | 12 | **1,000** | 224345 | 246,539 | TOGA | 143/154/158 | 10,221 |

### C — KDEN 16R flap and weight calibration

1. Aircraft and variant — A339, Headwind Simulations (MSFS) A339X, F-WTTN
2. Airport and runway — KDEN 16R
3. TORA Length — 16,000 ft, with lengths in feet and weights in kilograms
4. Thrust — TOGA/FLEX
5. Bleed — Auto, reported On
6. Anti-ice — Off
7. Wind — true 000/00
8. Temperature — 35 °C
9. Pressure — 30.02 inHg
10. Surface — Dry
11. FLEX/assumed temperature — Enabled
12. Improved Climb — Disabled

| Run | Weight (kg) | Flap | Capture | Limit (kg) | Thrust | V1/VR/V2 (kt) | Accelerate-stop (ft) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | 200,000 | 1 | 224404 | 217,182 | FLEX 40 °C | 139/139/145 | 11,089 |
| C2 | **210,000** | 1 | 224416 | 217,182 | TOGA | 140/143/149 | 10,798 |
| C3 | 210,000 | **3** | 224423 | 224,209 | FLEX 37 °C | 135/135/139 | 9,283 |
| C4 | **200,000** | 3 | 224429 | 224,209 | FLEX 40 °C | 132/132/136 | 8,780 |

### S — EKCH 04R validation only

1. Aircraft and variant — A339, Headwind Simulations (MSFS) A339X, F-WTTN
2. Airport and runway — EKCH 04R
3. Units — feet and kilograms
4. Flap and thrust — 1 and TOGA/FLEX
5. Bleed — Auto, reported On
6. Anti-ice — Off
7. FLEX/assumed temperature — Enabled
8. Improved Climb — Enabled

| Run | TORA (ft) | Weight (kg) | Mag wind | OAT (°C) | QNH (hPa) | Surface | Capture | Limit (kg) | Thrust | V1/VR/V2 (kt) | Accelerate-stop (ft) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | 10,150 | 231,500 | 216/07 | 5 | 1,005 | Dry | 224437 | 246,539 | FLEX 32 °C | 147/151/156 | 9,851 |
| S2 | **10,125** | **232,000** | **216/06** | **12** | 1,005 | **Wet** | 224442 | 243,752 | FLEX 31 °C | 138/152/156 | 10,083 |

### S — KDEN 16R validation only

1. Aircraft and variant — A339, Headwind Simulations (MSFS) A339X, F-WTTN
2. Airport and runway — KDEN 16R
3. TORA Length — 16,000 ft, with lengths in feet and weights in kilograms
4. Thrust — TOGA/FLEX
5. Bleed — Auto, reported On
6. Anti-ice — Off
7. Wind — true 000/00
8. Pressure — 30.02 inHg
9. Surface — Dry
10. FLEX/assumed temperature — Enabled
11. Improved Climb — Disabled

| Run | Weight (kg) | Flap | OAT (°C) | Capture | Limit (kg) | Thrust | V1/VR/V2 (kt) | Accelerate-stop (ft) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S3 | 205,000 | 3 | 37 | 224447 | 216,561 | FLEX 39 °C | 134/134/138 | 9,090 |

Observed transitions: at 238 t and 1011 hPa, the 250 ft increase made FLEX available on both dry and wet surfaces. At 10,250 ft the 11 hPa pressure drop changed the heavy pair to TOGA, while the lighter dry case still returned FLEX 42 °C. At KDEN the 10 t increase kept both flap-specific climb limits unchanged but moved CONF 1 from FLEX 40 °C to TOGA and CONF 3 from FLEX 40 °C to FLEX 37 °C.

Before the crossed fit, the audit overpredicted A3 FLEX by 2 °C and selected FLEX in A4 where SimBrief selected TOGA. Wet CONF 1+F and KDEN CONF 1 and 3 were outside the calibration. The baseline S1 differences were −2 °C FLEX, −1,259 kg in limit and +285 ft accelerate-stop. S2 and S3 returned incomplete results.

### Crossed fit for EKCH 04R and KDEN 16R

Group A updates dry CONF 1+F at EKCH 04R. A2–A5 constrain pressure sensitivity of the combined field-length limit and the effect of weight, usable runway and pressure on FLEX and stopping distance. Group B and the light wet controls E1 and E2 give wet field-length corrections and separate wet FLEX and TOGA decision-speed and stopping coefficients. The wet fit is local to 12 °C, 10,000–10,250 ft, about 1,000–1,011 hPa and light tailwind. It shares the dry wind response across that narrow interval. It returns speeds from 226,395 to 238,000 kg and can flag takeoff weight above its estimated limit.

Group C and the existing 200 t temperature endpoints give separate climb-weight curves for KDEN 16R CONF 1 and 3 at 30, 35 and 40 °C. With packs on, the speed, FLEX and stopping fits use the 200 t temperature sweep and reach 210 t at 35 °C. They use the existing dry, near-calm 16,000 ft geometry and 30.02 inHg. Source runs used Improved Climb disabled. Both runway fits use equal declared distances as reported by SimBrief.

For the A–C fitting cases, the remaining speed errors are V1 −1 kt for A2 and A4, with accelerate-stop +56 and +14 ft respectively. Wet weight-limit differences are within 1 kg.

The five captures below stayed reserved for validation. Differences are EFB minus SimBrief.

| Holdout | Capture | Thrust difference | V1/VR/V2 (kt) | Accelerate-stop (ft) | Takeoff weight limit (kg) |
| --- | --- | --- | --- | ---: | ---: |
| EKCH 04R run 8 TOGA | 205754 | — | — | +426 | — |
| EKCH 04R run 8 FLEX with Improved Climb | 211328 | FLEX 39 vs 41 °C | +1/−1/−1 | −467 | — |
| S1, EKCH 04R dry | 224437 | FLEX 30 vs 32 °C | +1/0/0 | +154 | −1,145 |
| S2, EKCH 04R wet | 224442 | TOGA vs FLEX 31 °C | +2/−1/0 | −187 | −610 |
| S3, KDEN 16R CONF 3 | 224447 | TOGA vs FLEX 39 °C | — | −35 | +197 |
