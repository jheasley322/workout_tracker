# Silverback

**Open the app: https://jheasley322.github.io/workout_tracker/**

A dark, phone-first workout tracker with a trainer buddy that levels up. It works offline, with no account, server or database.

## What it does

- **Routines:** Day A, Day B and Day C come loaded. Exercises, sets, reps and weights can all be edited.
- **Lifting:** shows last time's weight next to each set, runs a rest timer and celebrates when the weight goes up.
- **Cardio:** time, distance, calories, resistance and incline, with a live timer. Longer sessions earn more XP per minute.
- **Progress:** daily summary, body weight, charts, goals, streaks and badges.
- **Past days:** missed workouts and cardio can be added later.
- **Buddy:** six characters, and a shop full of gear bought with XP.

## Put it on an iPhone

1. Open the link above in Safari.
2. Tap Share, then **Add to Home Screen**.
3. Open it from the Home Screen **before logging anything**. Safari can keep its data separate from the Home Screen app.

To get an update, close the app fully and reopen it, twice if it still looks the same.

## Back up the workouts

Workouts are saved on the phone first. Connect a backup so they survive a lost phone or a browser reset:

1. Create a **private** GitHub repo for the data.
2. Create a fine-grained GitHub access token for that repo only, with **Contents: Read and write**.
3. In the app's Settings, enter the repo as `owner/repo-name`, paste the token as the access key, and tap **Connect**.

The cloud icon turns green when the backup is working. To restore on a new phone, connect the same repo again. Settings can also save a copy to a file, restore one, and import a Hevy CSV export.

**Never commit workout data or access keys to this repo. It is public.**

## For developers

Plain HTML, CSS and JavaScript, with no build step. GitHub Pages publishes the `main` branch.

| File | What it does |
|---|---|
| `js/app.js` | Screens and actions |
| `js/store.js` | Saves to the phone and syncs the backup |
| `js/calc.js` | Works out stats, XP, streaks and badges from history |
| `js/data.js` | Exercises, starter routines, badges and the gear shop |
| `js/buddy.js` | Draws the buddy and fits its gear |
| `js/charts.js` | Charts |
| `js/hevy.js` | Hevy import |
| `sw.js` | Makes the app work offline |

- Run it: `python3 -m http.server`, then open `http://localhost:8000`
- Test it: `npm test`
- **Releasing a change:** bump `CACHE` in `sw.js`, or phones keep the old version.
