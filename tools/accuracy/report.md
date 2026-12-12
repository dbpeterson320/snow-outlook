# Snow Outlook accuracy check

Generated 2026-12-12 by `tools/accuracy/backtest.mjs`. Seasons: 2025-11-01 to 2026-03-31, 2026-11-01 to 2026-12-10.

## The bar for the app stores (proposed Dec 12, 2026)

For 1 day ahead, at Glencoe, Brainerd and Duluth, the snow Snow Outlook shows should:

1. catch at least 75% of days that measure 1 inch or more,
2. be a false alarm on no more than 30% of the days it says 1 inch or more,
3. add up to between 80% and 125% of the snow measured over the season, and
4. do at least as well as ECMWF, the model Windy shows first.

What this can't test yet: the National Weather Service forecast, which the app uses for the next few days in the US. Its past point forecasts aren't in these archives, so it has to be recorded day by day from now on and scored the same way.

Each row compares what a source forecast for a station day (7 AM to 7 AM) 1 or 3 days ahead with the median of the place's best-reporting snowfall stations.

- **Caught**: of the days that measured 1 inch or more, the share the forecast had at 0.5 inch or more. Higher is better.
- **False alarms**: of the days the forecast said 1 inch or more, the share that measured under half an inch. Lower is better.
- **Typical miss**: average error in inches on days where either side had at least a tenth of an inch. Lower is better.
- **Total vs measured**: all forecast snow divided by all measured snow. 100% is right on; over 100% runs high.

## Glencoe, 1 day ahead

7 days with 1 inch or more measured, 185 days compared.

| Source | Caught | False alarms | Typical miss | Total vs measured |
|---|---|---|---|---|
| ECMWF (what Windy shows first) | no archived forecasts yet | | | |
| GFS (US) | 71% | 14% | 1.11 in | 46% |
| Canadian GEM | 71% | 13% | 0.72 in | 79% |
| German ICON | 71% | 25% | 0.90 in | 62% |
| Average of 4 models (Snow Outlook after the NWS days) | no archived forecasts yet | | | |
| Average of GFS, GEM and ICON | 71% | 0% | 0.78 in | 62% |

## Glencoe, 3 days ahead

7 days with 1 inch or more measured, 185 days compared.

| Source | Caught | False alarms | Typical miss | Total vs measured |
|---|---|---|---|---|
| ECMWF (what Windy shows first) | no archived forecasts yet | | | |
| GFS (US) | 43% | 20% | 1.04 in | 40% |
| Canadian GEM | 43% | 43% | 0.85 in | 85% |
| German ICON | 57% | 14% | 0.90 in | 54% |
| Average of 4 models (Snow Outlook after the NWS days) | no archived forecasts yet | | | |
| Average of GFS, GEM and ICON | 57% | 14% | 0.83 in | 59% |

## Brainerd, 1 day ahead

9 days with 1 inch or more measured, 184 days compared.

| Source | Caught | False alarms | Typical miss | Total vs measured |
|---|---|---|---|---|
| ECMWF (what Windy shows first) | no archived forecasts yet | | | |
| GFS (US) | 67% | 20% | 0.63 in | 65% |
| Canadian GEM | 89% | 14% | 0.53 in | 83% |
| German ICON | 67% | 20% | 0.56 in | 67% |
| Average of 4 models (Snow Outlook after the NWS days) | no archived forecasts yet | | | |
| Average of GFS, GEM and ICON | 78% | 20% | 0.51 in | 72% |

## Brainerd, 3 days ahead

9 days with 1 inch or more measured, 184 days compared.

| Source | Caught | False alarms | Typical miss | Total vs measured |
|---|---|---|---|---|
| ECMWF (what Windy shows first) | no archived forecasts yet | | | |
| GFS (US) | 33% | 0% | 0.72 in | 63% |
| Canadian GEM | 67% | 50% | 0.84 in | 79% |
| German ICON | 56% | 33% | 0.72 in | 77% |
| Average of 4 models (Snow Outlook after the NWS days) | no archived forecasts yet | | | |
| Average of GFS, GEM and ICON | 67% | 29% | 0.69 in | 73% |

## Duluth, 1 day ahead

18 days with 1 inch or more measured, 183 days compared.

| Source | Caught | False alarms | Typical miss | Total vs measured |
|---|---|---|---|---|
| ECMWF (what Windy shows first) | no archived forecasts yet | | | |
| GFS (US) | 44% | 25% | 1.04 in | 50% |
| Canadian GEM | 50% | 30% | 1.05 in | 63% |
| German ICON | 44% | 40% | 1.00 in | 53% |
| Average of 4 models (Snow Outlook after the NWS days) | no archived forecasts yet | | | |
| Average of GFS, GEM and ICON | 44% | 36% | 0.98 in | 55% |

## Duluth, 3 days ahead

18 days with 1 inch or more measured, 183 days compared.

| Source | Caught | False alarms | Typical miss | Total vs measured |
|---|---|---|---|---|
| ECMWF (what Windy shows first) | no archived forecasts yet | | | |
| GFS (US) | 33% | 33% | 0.90 in | 45% |
| Canadian GEM | 39% | 50% | 1.00 in | 53% |
| German ICON | 39% | 40% | 0.97 in | 62% |
| Average of 4 models (Snow Outlook after the NWS days) | no archived forecasts yet | | | |
| Average of GFS, GEM and ICON | 33% | 33% | 0.92 in | 53% |

## Stations used

- Glencoe: SILVER LAKE 1.7 N, MN US (US1MNMC0007, 173 reports); BROWNTON WWTP, MN US (USC00211065, 163 reports); GLENCOE 0.3 WSW, MN US (US1MNMC0005, 159 reports)
- Brainerd: BRAINERD, MN US (USC00210939, 184 reports); BRAINERD 8.3 ESE, MN US (US1MNCW0097, 170 reports); CROSBY 1.1 SW, MN US (US1MNCW0044, 167 reports)
- Duluth: DULUTH INTERNATIONAL AIRPORT, MN US (USW00014913, 183 reports); DULUTH NWS, MN US (USC00212250, 182 reports); SUPERIOR, WI US (USC00478349, 181 reports)
