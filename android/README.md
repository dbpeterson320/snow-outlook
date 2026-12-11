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

## Pictures of the widgets

`./gradlew :widgets:recordPaparazziDebug` draws every widget at home-screen size in light and dark mode, with sample numbers, into `widgets/src/test/snapshots/images/`. `LIVE_CHECK=1 ./gradlew :widgets:testDebugUnitTest --tests '*LiveCheck*' -i` runs the widget data code against the real services.

## Full-screen without the address bar

Chrome hides its address bar only when the website vouches for the app. That means a file at `https://dbpeterson320.github.io/.well-known/assetlinks.json` with the app's signing fingerprint. Because Snow Outlook lives at `/snow-outlook/`, the file has to go in a separate `dbpeterson320.github.io` repository. Until then, the app works but shows a thin address bar at the top.

## Not done

- Not on the Play Store. Installing the APK yourself is fine for personal use.
- The debug build is signed with a throwaway debug key. Before sharing it or publishing it, make a real signing key and keep it out of git.
