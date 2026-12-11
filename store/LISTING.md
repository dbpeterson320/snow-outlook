# Google Play listing: Snow Outlook

Everything to paste into Play Console. Check each answer against the app before you submit.

## App details

- **App name** (30 characters max): Snow Outlook
- **Package name** (permanent): `io.github.dbpeterson320.snowoutlook`
- **Category:** Weather
- **Contact email:** your own (Play shows it publicly). Not filled in here.
- **Privacy policy URL:** https://dbpeterson320.github.io/snow-outlook/privacy.html
- **Price:** Free, no ads, no in-app purchases. Keep it that way while it uses Open-Meteo's free, non-commercial API.

## Short description (80 characters max)

Snow totals for the next 24 hours, 3 days and 7 days where you ride and ski.

## Full description

Snow Outlook shows how much snow is coming to the places you ride and ski, without the clutter.

• Next 24 hours, 3 days and 7 days at a glance, on a snow stake that fills in day by day
• A 10-day list, with the week's snowiest day marked in orange, and an hour-by-hour strip for the next two days
• Forecasts lead with the ECMWF model, the European model many riders trust, and check it against three other models (GFS, Canadian and ICON) so you can see how much they agree: high, medium or low confidence
• Snow on the ground from NOAA's National Snow Analysis (lower 48 states)
• Best direction to ride: checks towns around your home spot and tells you which way has the most snow on the ground plus recent and coming snow
• Your spots side by side, most snow first
• Active National Weather Service alerts (US)
• Home-screen widgets: next 24 hours, tonight and tomorrow, a 7-day strip, your spots, best direction, snow on the ground, next snow and winter alerts
• Works without signal, showing the last forecast it loaded

No account, no ads, no tracking. The app never asks for your location: it only knows the places you add.

Weather data by Open-Meteo.com (CC BY 4.0), NOAA and the US National Weather Service.

## Graphics (in this folder)

- **App icon 512×512:** `../icons/icon-512.png`
- **Feature graphic 1024×500:** `feature-graphic-1024x500.png`
- **Phone screenshots 1080×1920:** `phone-1-outlook.png`, `phone-2-ten-days.png`, `phone-3-your-spots.png` (real forecasts from Dec 11, 2026, light mode). A widget screenshot can be added once the widgets are on a real phone.

## Content rating questionnaire

Category: "All other app types" (a utility). Answer **No** to violence, sexual content, profanity, drugs, gambling, user-generated content, user interaction or chat, and location sharing with other users. Expect an "Everyone" rating.

## Target audience

13 and over is simplest. The app collects nothing from anyone, but picking under-13 age groups pulls in the Families policy requirements.

## Data safety form (draft: confirm in Play Console)

The app has no accounts, analytics, ads or crash reporting. What leaves the phone is the latitude and longitude of places the user saves, and town names typed into search, sent to Open-Meteo, NOAA and the National Weather Service to fetch forecasts.

- **Does your app collect or share any of the required user data types?** Yes, conservatively: **Location → Approximate location**. The saved places can be near where someone lives.
  - Collected: yes. Shared: **no** (sent to services that provide the forecast at the user's request, which Google doesn't count as sharing).
  - Processed ephemerally: yes (the app keeps nothing on a server; it has no server).
  - Required or optional: required for the app to work (no forecast without a place).
  - Purpose: **App functionality**.
- **Is all of the user data collected by your app encrypted in transit?** Yes (every request is HTTPS).
- **Do you provide a way for users to request that their data is deleted?** The data never reaches a server the app controls. Removing a spot, or uninstalling, deletes it from the phone. Answer according to Play's wording at the time.

Re-read `../privacy.html` against the code before submitting, and update both if anything changes.

## Before production

New personal developer accounts need a **closed test with at least 12 testers opted in for 14 days in a row** before applying for production. Plan about three weeks from the first upload.
