# Tidepool

A daily tracker for the projects and activities you work on at your computer. Black ink on white, drawn in the style of a line illustration.

- **Today:** start a timer against a project, or add time you already spent. Plan the day with a short list (done items fill in a heart).
- **Week:** hours per day as stacked bars, time per project against an optional weekly goal, and the activities you spent most time on.
- **Projects:** each project gets a picture and a chart pattern, so charts stay readable with only black and white.

A running timer survives closing the app. Time that crosses midnight is split into one entry per day. Timers under 15 seconds are discarded.

## Try it in a browser
Open `Tidepool.html` (one file, works offline). Data is saved in that browser only. After editing the source, run `npm run bundle` to rebuild it.

## Run as a desktop app
```
cd daily-tracker
npm install
npm start
```
Data is saved to `tidepool.json` (with a `.bak` copy) in the app data folder:
macOS `~/Library/Application Support/Tidepool`, Windows `%APPDATA%\Tidepool`, Linux `~/.config/Tidepool`.

## Build an installer
```
npm run dist
```
Output goes to `dist/` (a `.dmg`, `.exe` installer or `.AppImage` for the system you build on). Add `build/icon.png` (512 x 512) first if you want your own app icon.

## Backups
Projects tab, Your data: export or import a JSON file.

## Tests
`npm test` covers the date, midnight split, totals and streak logic.

Fonts: Patrick Hand and Nunito, both SIL Open Font License (licences in `fonts/`).
