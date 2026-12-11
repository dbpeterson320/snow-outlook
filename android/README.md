# Snow Outlook for Android

A small Android app with two parts:

- **The app:** opens the Snow Outlook website full-screen in Chrome (a Trusted Web Activity), so it's the same app you already use.
- **The widget:** shows snow in the next 24 hours and next 3 days at one spot, using the same ECMWF-first forecast as the website. It refreshes about every 30 minutes, and tapping it opens the app. When you add it, it asks which town to show. Add it more than once for more spots.

## Build

Needs the Android SDK (platform 35) and Java 17 or newer.

```
cd android
./gradlew assembleDebug
```

The APK lands in `app/build/outputs/apk/debug/app-debug.apk`. Copy it to the phone and open it to install (Android asks to allow installs from that app once).

## Full-screen without the address bar

Chrome hides its address bar only when the website vouches for the app. That means a file at `https://dbpeterson320.github.io/.well-known/assetlinks.json` with the app's signing fingerprint. Because Snow Outlook lives at `/snow-outlook/`, the file has to go in a separate `dbpeterson320.github.io` repository. Until then, the app works but shows a thin address bar at the top.

## Not done

- Not on the Play Store. Installing the APK yourself is fine for personal use.
- The debug build is signed with a throwaway debug key. Before sharing it or publishing it, make a real signing key and keep it out of git.
