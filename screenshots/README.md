# A339X flyPad takeoff screenshots

[PR #159](https://github.com/headwindsim/aircraft/pull/159) · [Comparison data and workbook](../README.md)

These are 1430 × 1000 Chrome captures of the packaged A339X flyPad with simulated inputs. The Takeoff page calculates the results shown.

The [calculator tests](../README.md) cover the Airbus dry runway reference, comparisons with updated SimBrief calculations and MCDU speed checks. The simulated aircraft’s takeoff performance is being assessed separately.

## Copenhagen 22R · Dry · 245 t · FLEX

At 30 °C, the calculator selects FLEX 37 °C and gives 155/163/168 kt. The estimated stopping margin is 103 ft.

![Copenhagen 22R · Dry · 245 t · FLEX](ekch-flex.png)

## Copenhagen 22R · Same inputs with TOGA

Forcing TOGA changes the speeds to 151/155/161 kt and increases the estimated stopping margin to 1,485 ft.

![Copenhagen 22R · Same inputs with TOGA](ekch-toga.png)

## Copenhagen 22R · Wet · 240 t · Intersection departure

A 2,238 ft offset leaves 9,478 ft available. The orange marker shows the start and the red marker shows the estimated stop. The EFB gives 139/153/160 kt with 129 ft remaining. SimBrief rejects this weight at the same available distances.

![Copenhagen 22R · Wet · 240 t · Intersection departure](ekch-wet.png)

## Copenhagen 04R · Metric inputs · 233 t · CONF 1+F

With 3,170 m available, QNH 1000 hPa and 12 °C, the calculator returns FLEX 38 °C and 148/160/163 kt.

![Copenhagen 04R · Metric inputs · 233 t · CONF 1+F](ekch-metric.png)

## Denver 16R · Hot and high · 230 t

At 5,434 ft and 30 °C, all three runway distances are entered as 16,000 ft. Switching to metres displays 4,877 m. Switching back restores 16,000 ft without changing the underlying distances. With Improved Climb enabled, the EFB returns 149/149/157 kt.

![Denver 16R with explicit TORA, TODA and ASDA of 16000 ft](kden-hot.png)

![The same Denver inputs after switching the distance unit to metres, showing 4877 m](kden-metres.png)

## Copenhagen 22R · Outside chart coverage · 251 t

The calculator warns that the weight exceeds the chart range for these conditions and leaves the speeds blank.

![Copenhagen 22R · Outside chart coverage · 251 t](ekch-limit.png)

## Before the change · Clean main at 41eace79

Performance opens on Top of Descent. The A339X has no Takeoff tab on this revision.

![Before the change · Clean main at 41eace79](main.png)
