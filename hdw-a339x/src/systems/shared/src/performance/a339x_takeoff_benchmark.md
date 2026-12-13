# A330-941 EFB takeoff benchmark

The takeoff page uses measured SimBrief Headwind A339X cases from EKCH 22R and KDEN 16R. This is a simulator development benchmark. Captures used runway lengths with equal TORA, TODA and ASDA, engine anti-ice off, straight lineup and Improved Climb enabled. The flyPad interface supplies one runway distance and no runway identifier, so cases are matched against the scenario inputs available to the calculator. Select forward CG. The captures do not establish a trim setting, obstacle clearance, or CG sensitivity.

The calculator returns speeds, FLEX or TOGA, maximum weight and the available observed stopping-distance result for matched cases. It does not extrapolate or use the legacy speed and runway tables as a fallback. Inputs outside the measured cases return the flyPad Invalid Data message. A matched weight rejection returns the observed runway weight limit without takeoff speeds. Optimum cases use the measured flap selection.

The case references identify the source capture by time on 2026-12-13. The existing landing calculator remains in use.
