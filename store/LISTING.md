# Google Play listing: Snow Outlook

Everything to paste into Play Console, checked against the code on Dec 12, 2026. Play Console moves things around now and then, so if a question reads differently from what's below, go by what the app actually does (the "What the app sends" box) and update this file.

> **What the app sends, in one place.** No accounts, ads, analytics or crash reporting, and no GPS. The saved list of spots stays on the phone. To get forecasts, the app sends each spot's latitude and longitude to Open-Meteo, NOAA's snow analysis and the National Weather Service. When you search for a town (in the app or on the widget spots screen), the words you type go to Open-Meteo's place search. Every request is HTTPS. There's no server of our own, so nothing is stored by the developer. GitHub (which serves the app) and Google Fonts see the phone's IP address, like any website.

## Before the first upload

The Dec 11 upload key is lost (it never left that cloud session), so **don't upload `snow-outlook-2.2.0.aab` from Drive**. Make a new upload key, keep it and its `keystore.properties` in Derek's Drive folder "Snow Outlook - Google Play", and build 2.2.1 (versionCode 4) from this branch. That build also has the new adaptive app icon. Steps are in `../android/README.md`.

## Main store listing

- **App name** (30 characters max): Snow Outlook
- **Short description** (80 characters max, this one is 76):

  Snow totals for the next 24 hours, 3 days and 7 days where you ride and ski.

- **Full description** (4,000 characters max, this one is about 1,230):

```
Snow Outlook shows how much snow is coming to the places you ride and ski, without the clutter.

• Next 24 hours, 3 days and 7 days at a glance, on a snow stake that fills in day by day
• A 10-day list with the week's snowiest day marked in orange, plus an hour-by-hour strip for the next two days
• In the US, snow amounts follow the National Weather Service forecast, then the average of four weather models (ECMWF, GFS, Canadian and ICON), the same numbers everywhere in the app and on the widgets, with how much the models agree: high, medium or low confidence
• Snow on the ground from NOAA's National Snow Analysis (lower 48 states)
• Best direction to ride: checks towns around your home spot and tells you which way has the most snow on the ground plus recent and coming snow
• Your spots side by side, most snow first
• Active National Weather Service alerts (US)
• Eight home-screen widgets: next 24 hours, tonight and tomorrow, a 7-day strip, your spots, best direction, snow on the ground, next snow and winter alerts
• Works without signal, showing the last forecast it loaded

No account, no ads, no tracking. Your location is used only if you tap My location, rounded to about 2 km, and never in the background.

Weather data by Open-Meteo.com (CC BY 4.0), NOAA and the US National Weather Service.
```

## Store settings

- **App or game:** App
- **Category:** Weather
- **Tags:** pick up to five that Play offers for weather apps (for example, weather forecast and outdoor sports, if they're on the list).
- **Email address** (required, shown publicly on the listing): Derek's choice. A separate address just for the app keeps his personal one off the store page.
- **Website** (optional): https://dbpeterson320.github.io/snow-outlook/
- **Phone** (optional): leave blank.
- **Price:** Free. No ads, no in-app purchases. Keep it that way while the app uses Open-Meteo's free, non-commercial API.

## Graphics (in this folder)

| Play asks for | File | Checked |
|---|---|---|
| App icon, 512×512, 32-bit PNG with alpha, under 1 MB | `play-icon-512.png` | 512×512 RGBA, 5 KB. Same art as `../icons/icon-512.png`; full square, Play rounds the corners itself. |
| Feature graphic, 1024×500, JPEG or 24-bit PNG, no alpha | `feature-graphic-1024x500.png` | 1024×500 RGB |
| 2 to 8 phone screenshots, 9:16, JPEG or 24-bit PNG | `phone-1-outlook.png`, `phone-2-ten-days.png`, `phone-3-your-spots.png` | 1080×1920 RGB, light mode. Made Dec 11, 2026 from live forecasts by the session that built 2.2.0 (its notes say so; the forecast services are blocked in later cloud sessions, so they couldn't be redone). |

Play shows apps in its promoted spots only with **at least four** 1080 px screenshots. A fourth one, the widgets on a real home screen, would do it once the Play build is on Derek's phone. Optional.

`checks/launcher-icon-before-after.png` is only for review (how the new Android icon looks), not for upload.

## App content (Policy → App content)

- **Privacy policy:** https://dbpeterson320.github.io/snow-outlook/privacy.html (updated Dec 12, 2026 to match the code, see the 2.2.1 changelog).
- **Ads:** No, the app doesn't contain ads.
- **App access:** All functionality is available without special access (no sign-in).
- **Advertising ID:** No, the app doesn't use it. When building, check that the merged manifest has no `com.google.android.gms.permission.AD_ID` permission (nothing in the code adds it).
- **Government app:** No. **Financial features:** none. **Health:** none. **News app:** No.

### Content rating questionnaire

- **Category:** the general "all other app types" choice (a utility). If a reference or educational category is offered, that's also fair, and the answers are the same.
- Answer **No** to everything: violence, fear, sexual content, profanity or crude humor, drugs, alcohol or tobacco, gambling or simulated gambling, users interacting or chatting, user-made content, sharing a user's location with other users, buying digital goods, and unrestricted internet access. (The footer's source links open those websites in the browser; the app isn't a web browser.)
- Expect **Everyone** (ESRB), PEGI 3 or the equivalent.

### Target audience and content

- **Age groups:** 13–15, 16–17 and 18 and over. Leave the under-13 groups unticked: picking them brings in the Families policy, and the app isn't made for young kids.
- **Could it appeal to children?** No: no cartoon characters or kid-style art.

## Data safety form

Google counts sending data off the phone as "collected", even to someone else's service. It counts "shared" only when it goes to a third party for their own use, and not when a user's own action sends it somewhere to get them what they asked for. So, carefully:

**Data collection and security**
- Does your app collect or share any of the required user data types? **Yes**
- Is all of the user data collected by your app encrypted in transit? **Yes** (every request is HTTPS; checked in the code)
- Account creation: **My app does not allow users to create an account**
- Do you provide a way for users to request that their data is deleted? **No.** The developer keeps nothing to delete; the services that answer the requests run under their own policies; and users delete their spots on the phone themselves (remove a spot, or uninstall). Saying yes would promise a deletion process that doesn't exist. Note that Play will show this answer on the listing.

**Data types: tick only these two**

| Data type | Collected | Shared | Processed ephemerally | Required or optional | Purpose |
|---|---|---|---|---|---|
| Location → **Approximate location** | Yes | No | Yes | Optional | App functionality |
| App activity → **In-app search history** | Yes | No | Yes | Required | App functionality |

- **Why approximate, not precise:** the coordinates sent are either a town the user picked from search, or, only if they tap **My location** (2.5.0), the phone's position rounded to 0.02° (about 2.2 km by 1.6 km here, over 3 km²). Google calls a location narrower than 3 km² "precise", so both stay approximate. If a reviewer pushes back, switching to precise costs nothing.
- **Optional, not required (2.5.0):** location from the phone is used only when the user taps My location; the app works fully without it. Search still needs at least one place, which is why search history stays required.
- **Why search history:** the town names typed into search leave the phone (to Open-Meteo's place search). It's a conservative tick; many weather apps skip it, but leaving it out would be the riskier mistake.
- **Required:** the app can't show a forecast without at least one place, and search is the only way to add one.
- **Everything else: No.** No name, email, contacts, photos, files, messages, calendar, health, money, device IDs, crash logs or diagnostics. The app reads the phone's location only when the user taps My location, never in the background, and has no analytics or crash-reporting library.
- **Web content:** the app's screens are its own website running in Chrome. Google says data collected by web content you control counts, which is why the two rows above cover the website too.

**Security practices:** independent security review: No. Families policy commitment: not applicable (no under-13 audience).

## Closed test (required before production)

- New personal developer accounts (made after Nov 13, 2023) need a **closed test with at least 12 testers opted in for 14 days in a row** before they can apply for production. Someone who opts out and back in starts their 14 days over.
- Easiest setup: make a Google Group for testers (or paste their Gmail addresses), add it to the closed test, and send them the opt-in link. Each tester taps the link, joins, then installs Snow Outlook from Play on an Android phone.
- Keep notes of what testers say. The production application asks how the test went, what feedback came in and what changed.
- **Release notes for the first test build** (500 characters max):

  ```
  First test version of Snow Outlook: snow totals for your spots, the 10-day list, snow on the ground, best direction to ride and eight home-screen widgets. Tell Derek anything that looks off or doesn't work.
  ```

- Plan about three weeks from the first upload to a public listing: the 14 days, then up to about a week for Google to review the production application.

## Sources (checked Dec 12, 2026)

- Graphic assets: https://support.google.com/googleplay/android-developer/answer/9866151
- Data safety definitions: https://support.google.com/googleplay/android-developer/answer/10787469
- Target audience: https://support.google.com/googleplay/android-developer/answer/9867159
- Testing requirement: https://support.google.com/googleplay/android-developer/answer/14151465
