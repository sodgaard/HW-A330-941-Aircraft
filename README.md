# A339X takeoff performance review

[Download the Excel curves](A339X-takeoff-curves.xlsx), [view the flyPad screenshots](screenshots/README.md) or [inspect the code](https://github.com/sodgaard/HW-A330-941-Aircraft/commit/c10e60ce52d8d31fc577b73d8a374b07ecff67e2). These estimates are for Headwind flight simulation only.

The calculator has been extensively tested. Airbus A330-900 planning charts provide the dry runway reference. We also reviewed real-world departure footage and compared 39 cases with SimBrief’s updated A330-941 calculations. Additional real-world examples would help refine the estimates. How closely the Headwind aircraft reproduces the calculated performance in MSFS is being assessed separately.

## Reading the curves

On **EFB curves**, enter airport elevation in feet and QNH in hPa. QNH is the altimeter setting in the airport weather report. Lower pressure makes an airport behave like a higher one. The workbook shows the calculated pressure altitude alongside the nearest 500 ft sample. Choose Standard or Warm for standard temperature or 15 °C above standard. The two charts use the 13 heaviest paired dry and wet results at 5 t spacing for that profile. They cover pressure altitudes from 0 to 8,000 ft. The sample data were generated from the calculator, with fixed conditions described on **EFB samples**.

![Model speeds and stopping distances](speeds-and-stopping.png)

**Runway curves** compares the EFB dry field lengths with the points used for calibration. Each line ends at the published curve boundary. The figures come from the Airbus A330 December 2025 airport planning manual, [ISA, p. 287](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2025-12/AC_A330_20251201.pdf#page=287) and [ISA +15 °C, p. 298](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2025-12/AC_A330_20251201.pdf#page=298). Their agreement checks the implementation. Other estimates such as flap-specific speeds, FLEX and stopping distance require separate evidence.

![Dry runway model and Airbus reference points](runway-curves.png)

## Comparison cases

Match [case inputs](cases.csv) to [results](results.csv) by ID. The 39 cases deliberately include boundary conditions. The column prefix `sb` refers to SimBrief Dispatch, Headwind A339X profile, AIRAC 2612, sampled 23 December 2026. See the [SimBrief developer's explanation](https://forum.navigraph.com/t/what-is-the-source-of-simbrief-s-a339-takeoff-performance-data/25193/7) of the approximation. The LFPO examples use assumed conditions and TOGA. No measured aircraft V-speeds are inferred from the video.

- Weight is in kg, speed in knots, length and elevation in feet, temperature in °C and slope in percent. Pressure below 500 represents inHg and otherwise hPa. Negative headwind is tailwind. Flap 0 requests optimum and 1 represents 1+F. Anti-ice was off and the lineup offset was zero.
- Results show 26 paired successes, four paired rejections, five SimBrief-only successes and four EFB-only successes. Deltas are EFB minus SimBrief. Across paired successes the mean absolute V1, VR and V2 differences were 2.42, 3.50 and 1.46 kt. On the nine paired FLEX cases the mean absolute difference was 1 °C.
- All 30 returned EFB speed sets passed the feature MCDU checks at matched takeoff weight and flap. Main flagged 17. The source checks exercised the entry handlers, speed ordering and minimum speed logic using simulated flight plan and barometric data. They do not establish live cockpit behavior.
- For wet EKCH 22R shortened to 9,478 ft, the model accepts 240 t with packs off and 129 ft of stopping margin. SimBrief rejects this weight. The 1 kg sweep through 238–245 t found no gap in Auto selection. At KDEN, cases 37 and 38 show where the modeled climb and field limits still disagree with SimBrief.
- Cases beyond the chart end return no speeds. The trial margins on other rejected cases are diagnostics. Model weight limits are preliminary bounds before final distance checks.

## Reproduction

Run `pnpm exec vitest run hdw-a339x/src/systems/shared/src/performance/a339x_takeoff_model.test.ts` in the prepared Headwind environment after copying the A339X sources. The five tests cover runway limits, automatic packs, improved climb, V2 and chart coverage.

Local checks compared the feature and clean main at `41eace79` with the published A339X Development hosts. Both matched after normalizing local credentials. The model reproduced the 183 reference points and passed a 9,216-case scenario sweep. The compiled calculator matched the source on all 39 comparisons. In the packaged flyPad, switching the Denver runway distances from feet to metres and back preserved the stored values and the calculated speeds.
