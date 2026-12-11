# Snow Outlook for Android

A small Android app with two parts:

- **The app:** opens the Snow Outlook website full-screen in Chrome (a Trusted Web Activity), so it's the same app you already use.
- **Eight widgets to try** (in the phone's widget picker under Snow Outlook): Next 24 h, Tonight and tomorrow, 7-day strip, My spots, Best direction to ride, Snow on the ground, Next snow, Winter alert. They share one set of spots (home first, up to six), picked the first time a widget is added. Change them later by long-pressing the app icon and choosing **Widget spots**.
- One refresh feeds every widget: the forecast about every 30 minutes, NOAA snow on the ground and the best direction about every 3 hours. Same sources as the website: Open-Meteo (ECMWF first), NOAA's National Snow Analysis and NWS alerts. Tapping any widget opens the app.

## Build

Needs the Android SDK (platform 35) and Java 17 or newer.

```
cd android
./gradlew assembleDebug
```

The APK lands in `app/build/outputs/apk/debug/app-debug.apk`. Copy it to the phone and open it to install (Android asks to allow installs from that app once).

## Release build for Google Play

The app targets Android 16 (API 36), which Google Play requires of new apps from August 31, 2026.

The upload key is **never** in this repository. Keep `snow-outlook-upload.jks` and a `keystore.properties` file next to it somewhere private:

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

Upload key SHA-256 fingerprint (made Dec 11, 2026):
`B5:78:4F:52:00:B3:52:2D:9C:D9:0A:0F:8A:7E:44:0F:5F:70:3F:81:3E:69:E1:6C:EF:60:0A:CF:45:A3:26:A4`

## Pictures of the widgets

`./gradlew :widgets:recordPaparazziDebug` draws every widget at home-screen size in light and dark mode, with sample numbers, into `widgets/src/test/snapshots/images/`. `LIVE_CHECK=1 ./gradlew :widgets:testDebugUnitTest --tests '*LiveCheck*' -i` runs the widget data code against the real services.

## Full-screen without the address bar

Chrome hides its address bar only when the website vouches for the app. That means a file at `https://dbpeterson320.github.io/.well-known/assetlinks.json` with the app's signing fingerprints. Because Snow Outlook lives at `/snow-outlook/`, the file lives in the separate `dbpeterson320.github.io` repository, which must be public for GitHub Pages to serve it. It lists the upload key's fingerprint (above) and needs one more: Google's app signing key, from Play Console → Snow Outlook → Test and release → App integrity → App signing, once the first build is uploaded. Until both are there, the app works but shows a thin address bar at the top.

## Not done

- Not on the Play Store yet: Play Console account, closed test with 12 testers for 14 days, then production.
- Not yet tried on a real phone at Android 16 target (the widget spots screen now keeps clear of the status bar; check it).
