# A330-941 EFB takeoff benchmark

The takeoff page uses measured SimBrief Headwind A339X cases from EKCH 22R and KDEN 16R. This is a simulator development benchmark. Captures used runway lengths with equal TORA, TODA and ASDA, engine anti-ice off, straight lineup and Improved Climb enabled. The flyPad interface supplies one runway distance and no runway identifier, so cases are matched against the scenario inputs available to the calculator. Select forward CG. The captures do not establish a trim setting, obstacle clearance, or CG sensitivity.

The calculator reproduces exact cases and uses piecewise linear interpolation for measured brackets in weight, QNH or runway length. Only one input varies within a bracket. It does not extrapolate or cross a flap, thrust mode, bleed setting or weight-driven FLEX step. Optimum flap choices remain measured cases. Unsupported or incomplete brackets show Incomplete calculations. A known runway weight limit can still reject a case without providing speeds.

The case references identify the source capture by time on 2026-12-13. The existing landing calculator remains in use.
