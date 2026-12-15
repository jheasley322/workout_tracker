// Reads Hevy's CSV export. Ids come from the workout title and start time, so importing twice is harmless.
import { EXERCISES, slug } from './data.js';

export function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim());
  return rows.filter(r => r.length > 1).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}
const MONTHS = 'janfebmaraprmayjunjulaugsepoctnovdec';
export function parseDate(s) {
  let m = /^(\d{1,2}) (\w{3})\w* (\d{4}),? (\d{1,2}):(\d{2})/.exec(s), d;
  if (m) d = new Date(+m[3], MONTHS.indexOf(m[2].toLowerCase()) / 3, +m[1], +m[4], +m[5]);
  else if ((m = /^(\w{3})\w* (\d{1,2}),? (\d{4}),? (\d{1,2}):(\d{2})\s*([AP]M)?/i.exec(s))) {
    let h = +m[4]; if (m[6]) h = h % 12 + (/p/i.test(m[6]) ? 12 : 0);
    d = new Date(+m[3], MONTHS.indexOf(m[1].toLowerCase()) / 3, +m[2], h, +m[5]);
  } else d = new Date(s.replace(' ', 'T'));
  return d.getTime();
}
const cardioId = name => {
  const n = name.toLowerCase();
  if (/treadmill/.test(n)) return /walk/.test(n) ? 'treadmill-walk' : 'treadmill-run';
  if (/rowing|row erg/.test(n)) return 'row';
  if (/elliptical/.test(n)) return 'elliptical';
  if (/stair/.test(n)) return 'stairs';
  if (/spinning|bike/.test(n)) return 'bike';
  if (/cycling/.test(n)) return 'ride';
  if (/^(walking|hiking)/.test(n)) return 'walk';
  if (/^running/.test(n)) return 'run';
  return null;
};
export function importHevy(text) {
  const rows = parseCSV(text);
  if (!rows.length || !('exercise_title' in rows[0]) || !('start_time' in rows[0])) throw new Error("This doesn't look like a Hevy workout export");
  const byName = Object.fromEntries(EXERCISES.map(e => [e.name.toLowerCase(), e]));
  const out = { workouts: {}, cardio: {}, exercises: {}, routines: {}, skipped: 0 }, seen = {};
  const n = v => parseFloat(v) || 0;
  rows.forEach(r => {
    const start = parseDate(r.start_time), end = parseDate(r.end_time);
    if (!Number.isFinite(start)) { out.skipped++; return; }
    const id = 'h-' + slug(r.title).slice(0, 40) + '-' + slug(r.start_time);
    const lb = r.weight_lbs ? n(r.weight_lbs) : Math.round(n(r.weight_kg) * 2.20462 * 10) / 10;
    const mi = r.distance_miles ? n(r.distance_miles) : n(r.distance_km) * 0.621371;
    const sec = n(r.duration_seconds), type = cardioId(r.exercise_title);
    if (type) {
      const dist = type === 'row' ? Math.round(mi * 1609.34) : type === 'stairs' ? 0 : Math.round(mi * 100) / 100;
      const base = `${id}-c-${slug(r.exercise_title)}`, cid = `${base}-${seen[base] = (seen[base] || 0) + 1}`;
      out.cardio[cid] = { id: cid, type, at: start, min: Math.round(sec / 6) / 10, dist: dist || '', cal: '', during: id };
      return;
    }
    const reps = n(r.reps) || sec;
    if (!reps) { out.skipped++; return; }
    let ex = byName[r.exercise_title.toLowerCase()];
    if (!ex) {
      ex = { id: 'x-' + slug(r.exercise_title), name: r.exercise_title, group: 'Other', kind: !n(r.reps) ? 'time' : /assisted/i.test(r.exercise_title) ? 'assist' : /dumbbell/i.test(r.exercise_title) ? 'pair' : lb ? 'w' : 'bw' };
      out.exercises[ex.id] ||= ex; ex = out.exercises[ex.id];
    }
    const w = out.workouts[id] ||= { id, name: r.title || 'Workout', start, end: Number.isFinite(end) && end > start ? end : start, items: [] };
    let item = w.items[w.items.length - 1];
    if (!item || item.ex !== ex.id) w.items.push(item = { ex: ex.id, sets: [] });
    item.sets.push({ w: lb || '', r: reps });
  });
  // Latest version of each repeated workout title becomes a routine
  const groups = {};
  for (const w of Object.values(out.workouts)) (groups[w.name] ||= []).push(w);
  for (const [name, list] of Object.entries(groups)) {
    const w = list.sort((a, b) => b.start - a.start)[0], id = 'h-r-' + slug(name);
    out.routines[id] = { id, name, at: w.start, items: w.items.map(it => ({ ex: it.ex, sets: it.sets.length, reps: it.sets[0].r, w: it.sets[0].w })) };
  }
  const recent = Object.values(out.routines).sort((a, b) => b.at - a.at).slice(0, 8);
  out.routines = Object.fromEntries(recent.map(({ at, ...r }) => [r.id, r]));
  return out;
}
