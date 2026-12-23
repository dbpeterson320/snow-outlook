# Changelog

Every change to Snow Outlook is listed here, newest first. Version numbers follow [Semantic Versioning](https://semver.org/): the first number goes up for a big redesign, the middle number for a new feature, the last number for a fix. The version shown at the bottom of the app matches the newest entry below.

## Unreleased

Nothing yet.

## [2.7.1] - 2026-12-23

### Fixed
- **Storm ride tracker:** once the storm is underway, if one of the forecast services didn't answer, the page stayed on "Checking the forecast" and wrongly said no town gets enough snow. Now it says it can't total the snow right now and to try again in a few minutes.

## [2.7.0] - 2026-12-21

### Added
- **Storm ride tracker,** a page you can text to friends for the Dec 23-24 storm: https://dbpeterson320.github.io/snow-outlook/storm/. Pick a day and it shows the closest towns within about 2 hours of Glencoe with enough new snow for ditch riding, on a list and a map.
- It uses the same snow recipe as the rest of the app (National Weather Service first, then the average of 4 weather models) and shows how the other forecasts compare. It also shows wind, cold, measured snow, weather alerts and what the forecasters are saying, and checks again every 15 minutes while it's open.
- "Text this plan" sends a link that opens on the same day and town.
- Trail systems to watch, with their last known status, and the ditch riding rules.

## [2.6.0] - 2026-12-21

### Added
- **On ground, measured:** snow on the ground as people actually measured it. This is the middle of the latest reports from CoCoRaHS volunteers and co-op weather observers within about 15 miles (30 if no one closer reported), with the day it was measured.

### Fixed
- NOAA's snow-on-the-ground estimate comes in whole centimeters, so the app showed false precision: 3 cm became "1.2 in" at Glencoe when the observer there measured 1.0. It's now rounded to the nearest half inch and labeled "NOAA est.". It can also lag a day behind fresh snow up north, which is another reason to show what was measured.

## [2.5.1] - 2026-12-21

### Fixed
- **Best direction to ride uses the same snow forecast as the rest of the app:** the National Weather Service where it has numbers, then the average of 4 weather models. Before, it used one model on its own. On Dec 21 it said 2.8 in for Glencoe's next 3 days while Your spots said 5.5 in. Now both say 5.5 in.
- **"Next 3 d" in Best direction to ride and "3 days" in Your spots cover the same hours:** the 72 hours from now, the same as "Next 3 days" up top. A line under each table says when that ends, for example "through Thu 8 AM". "Last 3 d" is the 72 hours before now.
- **The home-screen widgets use the same snow forecast too,** weather service included, so they show the same numbers as the app. This needs the next Android app update.
- The line under the big number says where the weather service forecast ends ("National Weather Service through Wed midnight, then the average of 4 weather models") instead of "Next 3 days (through Wed)", which read like a different 3-day window.

## [2.5.0] - 2026-12-14

### Added
- **My location** at the start of your spots. Tap it and the forecast is for where your phone is now. The phone asks once whether to allow it. The position is rounded to about 2 km, labeled with the nearest town ("Near Glencoe, Minnesota"), and never tracked in the background. When My location is showing, the app checks the position again when you open it, but only if location is already allowed.
- If location isn't allowed, a short note says how to allow it, or to add a spot by name.

### Changed
- Privacy policy and store listing say when and how location is used.

## [2.4.0] - 2026-12-12

### Changed
- The next 48 hours now comes first, above the 10-day list.
- Each day in the next 48 hours shows its snow total next to its name, for example "Sun 1.3 in", so you don't have to add up the hours.

## [2.3.1] - 2026-12-12

### Fixed
- The line saying where snow amounts come from now says which days: for example "Next 3 days (through Tue): National Weather Service. After that: the average of 4 weather models." It no longer says only "National Weather Service" when the 7-day total also uses the models.
- The confidence line says it's the weather models on their own, for the next 3 days, and that the amounts above use the National Weather Service for those days, so the two no longer read like they disagree.

## [2.3.0] - 2026-12-12

### Changed
- In the US, snow amounts now come from the National Weather Service forecast for as far ahead as it goes, usually the next few days. Its forecasters adjust for things like warm ground, so the numbers line up with local forecasts and other weather apps instead of running high.
- After that, and outside the US, snow amounts are the average of the four weather models rather than the European model alone, so they jump around much less each time you open the app.
- The 10-day list adds up its days from the same hourly snow as the totals up top, so the two agree.
- The day notes say "Flurries", "Light snow", "Snow" or "Heavy snow" to match the amount shown, so a small amount no longer says "Heavy snow".
- The line under the forecast says where the snow amounts come from.

### Added
- Weather alerts show what they actually say, with a "Read the full statement" link, instead of only who issued them.
- When the 7-day total moves a lot since you last looked, a line says what it was before, like "The 7-day total is down from 1.4 in at 10:31 AM."

## [2.2.1] - 2026-12-12

### Fixed
- The Android app's icon now fills the round, squircle or rounded-square shape your phone uses, the same way the installed web app's icon does, instead of sitting small on a white circle.
- The privacy policy now matches what the app does: your saved list stays on your phone but each place's position goes out to fetch its forecast, town searches on the widget spots screen go to Open-Meteo, GitHub serves the app, and Android's own Google backup may include the widgets' spot list.

## [2.2.0] - 2026-12-11

### Added
- An Android app for Google Play: Snow Outlook full-screen, plus eight home-screen widgets (next 24 hours, tonight and tomorrow, a 7-day strip, your spots, best direction, snow on the ground, next snow and winter alerts).
- Screenshots in the app details your phone and app stores read when you install Snow Outlook.
- The privacy policy now covers the Android app and its home-screen widgets.

## [2.1.0] - 2026-12-11

### Added
- The week's snowiest day in the 10-day list now says "Snowiest day this week" in orange at the start of its note line, so the orange bar explains itself.
- A version number, a link to this changelog and a link to the privacy policy at the bottom of the app.
- A privacy policy page (`privacy.html`), needed for an app store listing.
- App details the stores read from the web app manifest: an app id, language and categories.

### Changed
- Small orange text uses a slightly darker orange in light mode so it is easier to read.

## [2.0.1] - 2026-12-11

### Fixed
- If the forecast service has a brief hiccup, the app quietly tries once more before showing an error.
- Model ranges round the same way everywhere, so a range never reads like "1.9–2 in".

## [2.0.0] - 2026-12-10

### Added
- Forecasts lead with the ECMWF model (the European model Windy shows first), with GFS, Canadian GEM and DWD ICON checked alongside it to show how much they agree: high, medium or low confidence.
- Snow on the ground from NOAA's National Snow Analysis (lower 48).
- Best direction to ride: nearby towns within 25, 50 or 75 miles, ranked by snow on the ground plus recent and coming snow.

## [1.0.0] - 2026-12-10

### Added
- First release: a free snow forecast for saved spots, from Open-Meteo.
- 24-hour, 3-day and 7-day snow totals side by side, a 10-day outlook and hour-by-hour snow and temperature for the next 48 hours.
- Wind chill, gusts and active National Weather Service alerts (US).
- Installs to a phone's home screen and reopens without signal, showing the last forecast it loaded.

[2.7.1]: https://github.com/dbpeterson320/snow-outlook/pull/15
[2.7.0]: https://github.com/dbpeterson320/snow-outlook/pull/14
[2.6.0]: https://github.com/dbpeterson320/snow-outlook/pull/12
[2.5.1]: https://github.com/dbpeterson320/snow-outlook/pull/13
[2.3.1]: https://github.com/dbpeterson320/snow-outlook/pull/6
[2.3.0]: https://github.com/dbpeterson320/snow-outlook/pull/5
[2.2.1]: https://github.com/dbpeterson320/snow-outlook/pull/4
[2.2.0]: https://github.com/dbpeterson320/snow-outlook/pull/3
[2.1.0]: https://github.com/dbpeterson320/snow-outlook/pull/2
[2.0.1]: https://github.com/dbpeterson320/snow-outlook/commit/a36ebcc
[2.0.0]: https://github.com/dbpeterson320/snow-outlook/commit/03b2577
[1.0.0]: https://github.com/dbpeterson320/snow-outlook/commit/eee73a8
