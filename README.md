# Silverback

A phone-first workout tracker with a trainer buddy that levels up. Plain HTML, CSS and JavaScript: no build step and no server.

- `js/store.js` saves to the phone, then backs up to `data.json` in a **separate private** GitHub repo
- `js/calc.js` derives all stats, XP, streaks and badges from workout history
- `js/data.js` holds exercises, badges and the gear shop
- `js/app.js`, `js/buddy.js`, `js/charts.js` draw the screens
- `js/hevy.js` imports a Hevy CSV export

Run locally: `python3 -m http.server`, then open `http://localhost:8000`. Test: `npm test`.

**When releasing a change, bump `CACHE` in `sw.js`**, or phones keep the old version.

Never commit workout data or access keys to this repo.
