# Snow Outlook

A small web app that shows snowfall forecasts for the places you ride and ski. Add it to your phone's home screen and it opens like an app.

- 24-hour, 3-day and 7-day snow totals for each saved spot, side by side
- 10-day outlook and hour-by-hour snow and temperature for the next 48 hours
- Wind chill, gusts and active National Weather Service alerts (US)
- In the US, snow amounts come from the National Weather Service forecast, then the average of four models; shows how much the models agree (high, medium or low confidence)
- Snow on the ground from NOAA's National Snow Analysis (lower 48)
- Best direction to ride: nearby towns within 25, 50 or 75 miles, ranked by snow on the ground plus recent and coming snow
- [Storm ride tracker](https://dbpeterson320.github.io/snow-outlook/storm/) for the Dec 23-24, 2026 storm, in `storm/`; trail status is updated by hand in `storm/trails.json`
- Reopens without signal, showing the last forecast it loaded

There is no build step, no account and no API key. Everything is in `index.html`, with `towns/` (US towns of 1,000+ people, one file per state), `sw.js` for offline use and `manifest.webmanifest` plus `icons/` for the home screen.

## Data

Forecasts are computer-model output from [Open-Meteo](https://open-meteo.com/) (weather data by Open-Meteo.com, CC BY 4.0): ECMWF IFS HRES 9 km, GFS, Canadian GEM and DWD ICON, averaged and compared for agreement. In the US, the National Weather Service forecast grid (api.weather.gov `snowfallAmount`) leads for the hours it covers. Snow on the ground comes from NOAA's [National Snow Analysis](https://www.nohrsc.noaa.gov/nsa/) map service. Town names and positions are from [GeoNames](https://www.geonames.org/) (CC BY 4.0), via the `all-the-cities` package. Open-Meteo's free API is for non-commercial use. Alerts come from the US [National Weather Service](https://www.weather.gov/).

Saved spots stay in the browser on the device. The only thing sent anywhere is each spot's latitude and longitude, which go to the services above to fetch its forecast.

## Versions and privacy

What changed in each version is in [CHANGELOG.md](CHANGELOG.md); the app shows its version at the bottom of the page. The privacy policy is [privacy.html](https://dbpeterson320.github.io/snow-outlook/privacy.html).
