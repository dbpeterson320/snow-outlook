# Snow Outlook

A small web app that shows snowfall forecasts for the places you ride and ski. Add it to your phone's home screen and it opens like an app.

- 24-hour, 3-day and 7-day snow totals for each saved spot, side by side
- 10-day outlook and hour-by-hour snow and temperature for the next 48 hours
- Wind chill, gusts and active National Weather Service alerts (US)
- Reopens without signal, showing the last forecast it loaded

There is no build step, no account and no API key. Everything is in `index.html`, with `sw.js` for offline use and `manifest.webmanifest` plus `icons/` for the home screen.

## Data

Forecasts are computer-model output from [Open-Meteo](https://open-meteo.com/) (weather data by Open-Meteo.com, CC BY 4.0). Open-Meteo's free API is for non-commercial use. Alerts come from the US [National Weather Service](https://www.weather.gov/).

Saved spots stay in the browser on the device. The only thing sent anywhere is each spot's latitude and longitude, which go to the two services above to fetch its forecast.
