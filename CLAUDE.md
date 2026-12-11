# Snow Outlook: notes for Claude

Derek's free snow forecast web app, installed on his Android phone from GitHub Pages (https://dbpeterson320.github.io/snow-outlook/). He likes it clean and simple: don't add clutter.

## Every change is a release

1. Add an entry to `CHANGELOG.md` in plain words (what a rider would notice, not code details). Use Added / Changed / Fixed / Removed.
2. Bump the version: the last number for a fix, the middle number for a new feature, the first for a redesign. The version appears in two places that must match: the newest `CHANGELOG.md` heading and the `.ver` line in the `index.html` footer.
3. Bump `CACHE` in `sw.js` (`snow-outlook-vN`) so phones pick up the new files.
4. Work on a branch, open a pull request, and merge only after Derek says yes. Once merged, tag the merge commit `vX.Y.Z` and push the tag.

## Before calling a change done

- Render it in Playwright at phone size in light and dark mode, with the forecast request mocked (the shell can't reach Open-Meteo), and look at the screenshot.
- Say plainly what was and wasn't checked.

## App store

Publishing to Google Play is planned. See the snow-outlook task in Derek's `claude-code-todo` repository for the steps.
