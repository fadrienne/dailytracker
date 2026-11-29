# Tidepool

A daily tracker for the projects and activities you work on at your computer. Black ink on white, drawn in the style of a line illustration.

- **Today:** every project has its own timer. Start and stop it as you move between things (starting one pauses the others). When you are done with a block, press Lodge time to save it to today's log, with an optional note on what it was for. You can also add time you already spent by hand, and plan the day with a short list.
- **Week:** the end of week review. Hours per day, time per project against an optional weekly goal, the activities you spent most time on, every lodged entry day by day (click one to fix it), and Copy summary for pasting into an email or timesheet.
- **Projects:** each project gets a picture and a chart pattern, so charts stay readable with only black and white.

Timers keep their time if you close the app, and a running one keeps running. Lodged time counts toward the day you lodge it. Time that crosses midnight is split into one entry per day. A timer under 15 seconds cannot be lodged.

## Try it in a browser
Open `Tidepool.html` (one file, works offline). Data is saved in that browser only. After editing the source, run `npm run bundle` to rebuild it.

## Use it on a tablet or phone (GitHub Pages)
The repo root is a web app that can be hosted as is. In the repo go to Settings, Pages, set Source to "Deploy from a branch", pick `main` and `/ (root)`, and save. After a minute it is live at `https://<your-username>.github.io/dailytracker/`. Open that address in Chrome or Samsung Internet, then use the menu and choose "Add to Home screen" (or "Install app"). It then opens like an app and works offline. Data is stored on that device only, so use Export backup now and then. When you change the code, bump `VERSION` in `sw.js` so installed copies update.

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
