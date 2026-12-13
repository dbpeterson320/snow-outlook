# Snow Outlook accuracy: testing the research setup

Generated 2026-12-13 00:36 UTC by `tools/accuracy/research.mjs`.

## What this shows (Dec 12, 2026)

**Sample sizes first.** Last winter (Nov 1 to Mar 31) had **34 days with 1 inch or more** across Glencoe (7), Brainerd (9) and Duluth (18). This season (Nov 1 to Dec 11) has had **none** at these three places, so the held-out season can't score snow days yet; its totals swing wildly because so little snow has fallen.

The National Blend and Kuchera ratios aren't tuned at all, so last winter is a fair test for them. Only the "Tuned average" rows were fitted to last winter.

1. **The current app's model part runs low.** The 4-model average at 7:1 came to 51 to 62% of the snow measured at 0 to 1 day, and caught 56 to 59% of 1-inch days (19 to 20 of 34).
2. **Kuchera ratios fix most of that.** The 4-model average with Kuchera came to 95 to 125% of measured and caught 71 to 74% (24 to 25 of 34). The cost is more false alarms: 26% vs 23% one day ahead, and 51% vs 27% five days ahead.
3. **Surface-only Kuchera is a fair stand-in.** On the same-day run, where upper-air temperatures exist, full and surface-only Kuchera scored almost the same (71% caught, 18% false alarms; 95% vs 100% of measured).
4. **The National Blend got the season total right (84 to 108%) but didn't catch more snow days than Kuchera.** One day ahead it caught 59% with 38% false alarms; three days ahead, 68% with 48%. Blend for the first days plus the Kuchera average after did no better than the Kuchera average on its own. In the app the first days in the US come from the NWS anyway.
5. **Tuning which models go in the average didn't help reliably.** It picked a different set at every lead, which is a sign of noise.
6. **Duluth is hard for everything.** No source caught more than half of Duluth's 18 snow days one day ahead, and false alarms ran 42 to 50%. Lake-effect snow is hard for these models.

**Recommendation: don't change the app yet.** The 4-model average with Kuchera ratios is the leading candidate for the days after the NWS forecast ends and for places outside the US. Against the current setup, last winter it was close to the bar (1 day ahead: 74% caught, 26% false alarms, 125% of measured). But 25 vs 20 caught out of 34 isn't a clear win on its own, and it hasn't been checked on a held-out season. Re-run this once this season has about 10 or more 1-inch days (likely by mid-January). That run will also score the NWS forecast and the Blend from the forecast-log branch, recorded since Dec 12.

Note: the forecast log also saves "ncep_nbm_conus_kuchera". The Blend already uses its own snow ratio, so ignore that column. It should be dropped from the logger.

## Details

Fit season (used only to pick the tuned average): 2025-11-01 to 2026-03-31. Check season (held out): 2026-11-01 to 2026-12-11.
Every row pools Glencoe, Brainerd and Duluth. **n** = days that measured 1 inch or more (the sample behind "Caught"); **fc** = days the source said 1 inch or more (the sample behind "False alarms").

Definitions as in report.md: Caught = share of 1-inch days forecast at 0.5 inch or more; False alarms = share of the source's 1-inch days that measured under 0.5 inch; Typical miss = mean error on days either side had 0.1 inch; Total = forecast snow / measured snow.

## Same-day run (0–1 day ahead)

| Source | Season | Caught (n) | False alarms (fc) | Typical miss | Total |
|---|---|---|---|---|---|
| Current app models: 4-model average at 7:1 | last winter | 56% (34) | 18% (22) | 0.85 in | 51% |
|  | this season | – (0) | – (0) | 0.12 in | 41% |
| National Blend of Models | last winter | 62% (34) | 22% (32) | 1.13 in | 105% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |
| 4-model average, surface-only Kuchera | last winter | 71% (34) | 18% (38) | 0.87 in | 100% |
|  | this season | – (0) | – (0) | 0.12 in | 39% |
| 4-model average, full Kuchera | last winter | 71% (34) | 18% (38) | 0.87 in | 95% |
|  | this season | – (0) | – (0) | 0.12 in | 39% |
| ECMWF at 7:1 | last winter | 65% (34) | 14% (21) | 0.76 in | 61% |
|  | this season | – (0) | – (0) | 0.12 in | 70% |
| ECMWF, surface-only Kuchera | last winter | 71% (34) | 25% (52) | 0.87 in | 119% |
|  | this season | – (0) | – (0) | 0.12 in | 53% |
| ECMWF, full Kuchera | last winter | 71% (34) | 24% (50) | 0.83 in | 113% |
|  | this season | – (0) | – (0) | 0.12 in | 53% |
| GFS at 7:1 | last winter | 44% (34) | 11% (18) | 1.02 in | 33% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |
| GFS, surface-only Kuchera | last winter | 53% (34) | 17% (24) | 0.89 in | 59% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |
| GFS, full Kuchera | last winter | 53% (34) | 13% (23) | 0.87 in | 56% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |
| GEM at 7:1 | last winter | 56% (34) | 13% (23) | 0.87 in | 52% |
|  | this season | – (0) | – (0) | 0.12 in | 24% |
| GEM, surface-only Kuchera | last winter | 62% (34) | 20% (41) | 0.98 in | 102% |
|  | this season | – (0) | – (0) | 0.12 in | 30% |
| GEM, full Kuchera | last winter | 62% (34) | 18% (39) | 0.97 in | 97% |
|  | this season | – (0) | – (0) | 0.12 in | 30% |
| ICON at 7:1 | last winter | 65% (34) | 25% (24) | 0.88 in | 60% |
|  | this season | – (0) | – (0) | 0.12 in | 70% |
| ICON, surface-only Kuchera | last winter | 74% (34) | 26% (47) | 1.13 in | 122% |
|  | this season | – (0) | – (0) | 0.12 in | 75% |
| ICON, full Kuchera | last winter | 74% (34) | 24% (46) | 1.09 in | 116% |
|  | this season | – (0) | – (0) | 0.12 in | 75% |
| Tuned average (ECMWF) at 7:1 | last winter | 65% (34) | 14% (21) | 0.76 in | 61% |
|  | this season | – (0) | – (0) | 0.12 in | 70% |
| Tuned average (ECMWF+GFS+ICON), surface-only Kuchera | last winter | 71% (34) | 17% (41) | 0.84 in | 100% |
|  | this season | – (0) | – (0) | 0.12 in | 43% |
| Tuned average (ECMWF+GFS+GEM+ICON), full Kuchera | last winter | 71% (34) | 18% (38) | 0.87 in | 95% |
|  | this season | – (0) | – (0) | 0.12 in | 39% |

## 1 day ahead

| Source | Season | Caught (n) | False alarms (fc) | Typical miss | Total |
|---|---|---|---|---|---|
| Current app models: 4-model average at 7:1 | last winter | 59% (34) | 23% (26) | 0.79 in | 62% |
|  | this season | – (0) | – (0) | 0.13 in | 211% |
| National Blend of Models | last winter | 59% (34) | 38% (37) | 1.09 in | 108% |
|  | this season | – (0) | – (0) | 0.12 in | 133% |
| 4-model average, surface-only Kuchera | last winter | 74% (34) | 26% (46) | 0.96 in | 125% |
|  | this season | – (0) | – (0) | 0.13 in | 210% |
| ECMWF at 7:1 | last winter | 71% (34) | 16% (25) | 0.75 in | 66% |
|  | this season | – (0) | – (0) | 0.12 in | 166% |
| ECMWF, surface-only Kuchera | last winter | 74% (34) | 25% (55) | 0.94 in | 132% |
|  | this season | – (0) | – (0) | 0.12 in | 177% |
| GFS at 7:1 | last winter | 56% (34) | 20% (20) | 0.96 in | 52% |
|  | this season | – (0) | – (0) | 0.27 in | 583% |
| GFS, surface-only Kuchera | last winter | 56% (34) | 47% (47) | 1.14 in | 103% |
|  | this season | – (0) | – (0) | 0.25 in | 538% |
| GEM at 7:1 | last winter | 65% (34) | 20% (25) | 0.84 in | 72% |
|  | this season | – (0) | – (0) | 0.12 in | 71% |
| GEM, surface-only Kuchera | last winter | 74% (34) | 31% (49) | 1.29 in | 146% |
|  | this season | – (0) | – (0) | 0.12 in | 101% |
| ICON at 7:1 | last winter | 56% (34) | 30% (23) | 0.86 in | 59% |
|  | this season | – (0) | – (0) | 0.12 in | 24% |
| ICON, surface-only Kuchera | last winter | 65% (34) | 31% (45) | 1.11 in | 119% |
|  | this season | – (0) | – (0) | 0.12 in | 25% |
| Tuned average (ECMWF) at 7:1 | last winter | 71% (34) | 16% (25) | 0.75 in | 66% |
|  | this season | – (0) | – (0) | 0.12 in | 166% |
| Tuned average (ECMWF+GFS+GEM+ICON), surface-only Kuchera | last winter | 74% (34) | 26% (46) | 0.96 in | 125% |
|  | this season | – (0) | – (0) | 0.13 in | 210% |

## 3 days ahead

| Source | Season | Caught (n) | False alarms (fc) | Typical miss | Total |
|---|---|---|---|---|---|
| Current app models: 4-model average at 7:1 | last winter | 47% (34) | 23% (22) | 0.84 in | 58% |
|  | this season | – (0) | – (0) | 0.12 in | 47% |
| National Blend of Models | last winter | 68% (34) | 48% (40) | 0.78 in | 84% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |
| 4-model average, surface-only Kuchera | last winter | 65% (34) | 45% (47) | 0.87 in | 115% |
|  | this season | – (0) | – (0) | 0.12 in | 55% |
| ECMWF at 7:1 | last winter | 50% (34) | 33% (21) | 0.87 in | 53% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |
| ECMWF, surface-only Kuchera | last winter | 65% (34) | 45% (44) | 0.99 in | 104% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |
| GFS at 7:1 | last winter | 35% (34) | 20% (20) | 0.89 in | 47% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |
| GFS, surface-only Kuchera | last winter | 65% (34) | 46% (37) | 1.00 in | 91% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |
| GEM at 7:1 | last winter | 47% (34) | 48% (23) | 0.92 in | 68% |
|  | this season | – (0) | – (0) | 0.11 in | 165% |
| GEM, surface-only Kuchera | last winter | 62% (34) | 50% (50) | 1.15 in | 145% |
|  | this season | – (0) | – (0) | 0.12 in | 172% |
| ICON at 7:1 | last winter | 47% (34) | 31% (26) | 0.89 in | 63% |
|  | this season | – (0) | – (0) | 0.12 in | 24% |
| ICON, surface-only Kuchera | last winter | 62% (34) | 44% (57) | 1.14 in | 125% |
|  | this season | – (0) | – (0) | 0.12 in | 47% |
| Tuned average (GEM+ICON) at 7:1 | last winter | 50% (34) | 26% (23) | 0.85 in | 66% |
|  | this season | – (0) | – (0) | 0.12 in | 94% |
| Tuned average (ECMWF), surface-only Kuchera | last winter | 65% (34) | 45% (44) | 0.99 in | 104% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |

## 5 days ahead

| Source | Season | Caught (n) | False alarms (fc) | Typical miss | Total |
|---|---|---|---|---|---|
| Current app models: 4-model average at 7:1 | last winter | 32% (34) | 27% (11) | 0.82 in | 45% |
|  | this season | – (0) | – (0) | 0.17 in | 1159% |
| National Blend of Models | last winter | 56% (34) | 49% (35) | 0.75 in | 85% |
|  | this season | – (0) | – (0) | 0.12 in | 1097% |
| 4-model average, surface-only Kuchera | last winter | 50% (34) | 51% (35) | 0.83 in | 92% |
|  | this season | – (0) | – (0) | 0.18 in | 1477% |
| ECMWF at 7:1 | last winter | 38% (34) | 38% (21) | 0.94 in | 53% |
|  | this season | – (0) | – (0) | 0.20 in | 494% |
| ECMWF, surface-only Kuchera | last winter | 47% (34) | 55% (51) | 1.14 in | 110% |
|  | this season | – (0) | – (0) | 0.25 in | 650% |
| GFS at 7:1 | last winter | 15% (34) | 50% (6) | 1.11 in | 17% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |
| GFS, surface-only Kuchera | last winter | 24% (34) | 47% (15) | 1.08 in | 33% |
|  | this season | – (0) | – (0) | 0.12 in | 0% |
| GEM at 7:1 | last winter | 35% (34) | 45% (20) | 0.99 in | 66% |
|  | this season | – (0) | – (0) | 0.18 in | 1197% |
| GEM, surface-only Kuchera | last winter | 59% (34) | 60% (53) | 1.15 in | 138% |
|  | this season | – (0) | – (0) | 0.25 in | 1967% |
| ICON at 7:1 | last winter | 41% (34) | 29% (17) | 1.00 in | 42% |
|  | this season | – (0) | – (0) | 0.43 in | 2945% |
| ICON, surface-only Kuchera | last winter | 47% (34) | 46% (48) | 1.15 in | 91% |
|  | this season | – (0) | 100% (1) | 0.47 in | 3290% |
| Tuned average (GEM) at 7:1 | last winter | 35% (34) | 45% (20) | 0.99 in | 66% |
|  | this season | – (0) | – (0) | 0.18 in | 1197% |
| Tuned average (ECMWF+ICON), surface-only Kuchera | last winter | 50% (34) | 45% (49) | 0.98 in | 100% |
|  | this season | – (0) | – (0) | 0.31 in | 1970% |

## By place, 1 day ahead, both seasons together

| Place | Source | Caught (n) | False alarms (fc) | Total |
|---|---|---|---|---|
| Glencoe | Current app models: 4-model average at 7:1 | 57% (7) | 0% (8) | 66% |
| Glencoe | National Blend of Models | 71% (7) | 25% (12) | 113% |
| Glencoe | 4-model average, surface-only Kuchera | 100% (7) | 7% (15) | 136% |
| Glencoe | ECMWF at 7:1 | 86% (7) | 0% (8) | 77% |
| Brainerd | Current app models: 4-model average at 7:1 | 89% (9) | 17% (6) | 74% |
| Brainerd | National Blend of Models | 78% (9) | 33% (9) | 131% |
| Brainerd | 4-model average, surface-only Kuchera | 100% (9) | 15% (13) | 154% |
| Brainerd | ECMWF at 7:1 | 100% (9) | 0% (8) | 82% |
| Duluth | Current app models: 4-model average at 7:1 | 44% (18) | 42% (12) | 54% |
| Duluth | National Blend of Models | 44% (18) | 50% (16) | 95% |
| Duluth | 4-model average, surface-only Kuchera | 50% (18) | 50% (18) | 105% |
| Duluth | ECMWF at 7:1 | 50% (18) | 44% (9) | 51% |

## Stations

- Glencoe: SILVER LAKE 1.7 N, MN US (US1MNMC0007, 176 reports); BROWNTON WWTP, MN US (USC00211065, 166 reports); GLENCOE 0.3 WSW, MN US (US1MNMC0005, 162 reports)
- Brainerd: BRAINERD, MN US (USC00210939, 188 reports); BRAINERD 8.3 ESE, MN US (US1MNCW0097, 173 reports); CROSBY 1.1 SW, MN US (US1MNCW0044, 170 reports)
- Duluth: DULUTH INTERNATIONAL AIRPORT, MN US (USW00014913, 187 reports); SUPERIOR, WI US (USC00478349, 186 reports); DULUTH NWS, MN US (USC00212250, 186 reports)
