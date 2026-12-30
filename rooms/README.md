# Room scanner

Measures rooms with an Android phone's camera. Open `rooms/` in Chrome, mark each corner, and it gives the wall lengths, doors, windows and ceiling height.

- Needs Chrome on an Android phone that supports Google Play Services for AR. Other phones see a message saying so.
- Scans stay in that browser on that phone. The page makes no network calls and saves no pictures.
- A phone can be off by a couple of inches at each corner, so tape measure before ordering anything.
- Three plain files, no build step, no libraries. `geo.js` is the room geometry, `scan.js` the camera part.
