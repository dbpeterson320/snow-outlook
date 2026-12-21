# Snow Outlook for Android

A small Android app with two parts:

- **The app:** opens the Snow Outlook website full-screen in Chrome (a Trusted Web Activity), so it's the same app you already use.
- **Eight widgets to try** (in the phone's widget picker under Snow Outlook): Next 24 h, Tonight and tomorrow, 7-day strip, My spots, Best direction to ride, Snow on the ground, Next snow, Winter alert. They share one set of spots (home first, up to six), picked the first time a widget is added. Change them later by long-pressing the app icon and choosing **Widget spots**.
- One refresh feeds every widget: the forecast about every 30 minutes, NOAA snow on the ground and the best direction about every 3 hours. Same sources and the same snow numbers as the website: the National Weather Service forecast where it has one, then the average of 4 models from Open-Meteo; NOAA's National Snow Analysis; NWS alerts. `SameForecastTest` checks the widgets' 3-day total against the website's (run `node tools/checks/same-forecast.mjs` first if you change the check's data). Tapping any widget opens the app.

## Build

Needs the Android SDK (platform 35) and Java 17 or newer.

```
cd android
./gradlew assembleDebug
```

The APK lands in `app/build/outputs/apk/debug/app-debug.apk`. Copy it to the phone and open it to install (Android asks to allow installs from that app once).

## Release build for Google Play

The app targets Android 16 (API 36), which Google Play requires of new apps from August 31, 2026.

The upload key is **never** in this repository. Derek's call (Dec 12, 2026): keep `snow-outlook-upload.jks` and its `keystore.properties` as private files in his Google Drive folder **"Snow Outlook - Google Play"**, and copy them to the build machine only while building. `keystore.properties` looks like this:

```
storeFile=/full/path/to/snow-outlook-upload.jks
storePassword=...
keyAlias=upload
keyPassword=...
```

Then:

```
cd android
SNOW_OUTLOOK_KEYSTORE_PROPERTIES=/full/path/to/keystore.properties ./gradlew bundleRelease
```

The file to upload to Play Console is `app/build/outputs/bundle/release/app-release.aab`. Raise `versionCode` in `app/build.gradle.kts` for every upload, and keep `versionName` matching the newest version in `CHANGELOG.md`.

Losing the upload key isn't fatal with Play App Signing (Google holds the real signing key, and Play Console can reset an upload key), but it takes a request to Google and a few days.

The current upload key was made Dec 12, 2026 and saved straight away in the Drive folder above: `snow-outlook-upload.jks` and `keystore.properties` (password inside). The Drive copy was downloaded again and checked: same file, opens with that password. In `keystore.properties`, change `storeFile` to wherever you copy the `.jks` before building.

Upload key SHA-256 fingerprint (Dec 12, 2026):
`11:58:97:A0:26:54:80:8B:4B:EF:21:38:E5:06:7F:BC:F4:62:28:B8:99:87:64:11:BC:AD:09:C8:69:9A:F3:FD`

The first upload key (Dec 11, fingerprint starting `B5:78:4F`) was lost before anything was uploaded to Play, so nothing depends on it. `snow-outlook-2.2.0.aab` in the Drive folder is signed with that lost key: **don't upload it.** Upload `snow-outlook-2.2.1.aab`.

## App icon

`app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml` is an adaptive icon: the dusk band color behind `ic_launcher_foreground.png` (the snow stake from `icons/icon-512.png`, placed the way Chrome places a maskable icon). Phones cut it to their own icon shape without clipping the stake. `../store/checks/launcher-icon-before-after.png` shows it in round, squircle and rounded shapes.

## Pictures of the widgets

`./gradlew :widgets:recordPaparazziDebug` draws every widget at home-screen size in light and dark mode, with sample numbers, into `widgets/src/test/snapshots/images/`. `LIVE_CHECK=1 ./gradlew :widgets:testDebugUnitTest --tests '*LiveCheck*' -i` runs the widget data code against the real services.

## Full-screen without the address bar

Chrome hides its address bar only when the website vouches for the app. That means a file at `https://dbpeterson320.github.io/.well-known/assetlinks.json` with the app's signing fingerprints. Because Snow Outlook lives at `/snow-outlook/`, the file lives in the separate `dbpeterson320.github.io` repository, which must be public for GitHub Pages to serve it. It lists the upload key's fingerprint (above) and needs one more: Google's app signing key, from Play Console → Snow Outlook → Test and release → App integrity → App signing, once the first build is uploaded. Until both are there, the app works but shows a thin address bar at the top.

## Not done

- Not on the Play Store yet: Play Console account, closed test with 12 testers for 14 days, then production.
- Not yet tried on a real phone at Android 16 target (the widget spots screen now keeps clear of the status bar; check it).
- The adaptive icon builds (Dec 12, debug and release) but hasn't been seen on a phone yet. Install `snow-outlook-2.2.1.apk` from the Drive folder and look at the home-screen icon before the first Play upload.
