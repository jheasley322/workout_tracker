// Pure functions: everything on screen (XP, level, badges, streaks) is derived from history,
// so editing or deleting a workout can never leave the totals out of step.
import { EXERCISES, CARDIO, BADGES, TIER_XP } from './data.js';

export const live = coll => Object.values(coll || {}).filter(r => !r.deleted);
export const num = v => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 ? n : 0; };
const pad = n => String(n).padStart(2, '0');
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const keyDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = keyDate(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const weekKey = t => { const k = typeof t === 'string' ? t : dayKey(t); return addDays(k, -((keyDate(k).getDay() + 6) % 7)); };

const builtIn = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
export const exercise = (state, id) => state.exercises?.[id] || builtIn[id] || { id, name: id, group: 'Other', kind: 'w' };
export const cardioType = id => CARDIO.find(c => c.id === id) || CARDIO[0];

export function setVolume(kind, s) {
  if (kind === 'time' || kind === 'assist') return 0;
  return num(s.w) * num(s.r) * (kind === 'pair' ? 2 : 1);
}
// One comparable number per set, used only to spot a new best. Never shown as a "max lift".
export function setScore(kind, s) {
  const r = num(s.r), w = num(s.w);
  if (!r) return 0;
  if (kind === 'time') return r;
  if (kind === 'bw') return (w + 100) * (1 + r / 30);
  if (kind === 'assist') return Math.max(1, 300 - w) * (1 + r / 30);
  return w * (1 + Math.min(r, 20) / 30);
}
export const workoutMinutes = w => Math.max(0, (w.end - w.start) / 60000);
export const workoutVolume = (state, w) => w.items.reduce((t, it) => t + it.sets.reduce((a, s) => a + setVolume(exercise(state, it.ex).kind, s), 0), 0);

export const xpForLevel = l => 100 * l * (l - 1);
export const levelFor = xp => Math.floor((1 + Math.sqrt(1 + xp / 25)) / 2);
export const targetFor = (state, week) => {
  const list = [...(state.profile.targets || [])].sort((a, b) => a.from < b.from ? -1 : 1);
  return (list.filter(t => t.from <= week).pop() || list[0] || { days: 3 }).days;
};

export function compute(state, now = Date.now()) {
  const workouts = live(state.workouts).sort((a, b) => a.start - b.start);
  const cardio = live(state.cardio).sort((a, b) => a.at - b.at);
  const goals = live(state.goals).map(g => ({ ...g, value: 0, doneAt: null }));
  const purchases = live(state.purchases);
  const t = { workouts: workouts.length, volume: 0, sets: 0, bests: 0, footMi: 0, rowM: 0, rideMi: 0, cardioMin: 0, calories: 0, variety: 0, goalsDone: 0, early: 0, legDays: 0, gear: purchases.length, hybrid: 0, hours: 0, bestStreak: 0 };
  const days = {}, perWorkout = {}, best = {}, tried = new Set(), legs = new Set();
  const day = k => days[k] ||= { key: k, minutes: 0, volume: 0, sets: 0, bests: 0, workouts: 0, cardio: 0, cardioMin: 0, calories: 0, travel: {}, xp: 0 };
  const bump = (g, value, at) => { g.value = Math.max(g.value, value); if (!g.doneAt && g.value >= g.target) g.doneAt = at; };

  const events = [...workouts.map(w => ({ at: w.start, w })), ...cardio.map(c => ({ at: c.at, c }))].sort((a, b) => a.at - b.at);
  for (const { at, w, c } of events) {
    const d = day(dayKey(at));
    if (w) {
      const info = perWorkout[w.id] = { volume: 0, sets: 0, bests: [] };
      for (const it of w.items) {
        const ex = exercise(state, it.ex);
        let top = 0, topSet = null;
        for (const s of it.sets) {
          if (!num(s.r)) continue;
          info.sets++; info.volume += setVolume(ex.kind, s);
          const sc = setScore(ex.kind, s);
          if (sc > top) { top = sc; topSet = s; }
          for (const g of goals) if (g.type === 'lift' && g.ex === it.ex && num(s.r) >= g.reps) bump(g, num(s.w), at);
        }
        if (!top) continue;
        tried.add(it.ex);
        if (ex.group === 'Legs') legs.add(d.key);
        if (best[it.ex] && top > best[it.ex] + 1e-9) {
          const same = info.bests.find(b => b.ex === it.ex);
          if (same) same.set = topSet; else info.bests.push({ ex: it.ex, set: topSet });
        }
        best[it.ex] = Math.max(best[it.ex] || 0, top);
      }
      const mins = workoutMinutes(w);
      d.workouts++; d.minutes += mins; d.volume += info.volume; d.sets += info.sets; d.bests += info.bests.length;
      t.volume += info.volume; t.sets += info.sets; t.bests += info.bests.length; t.hours += mins / 60;
      const h = new Date(w.start).getHours();
      if (h >= 4 && h < 8) t.early++;
      for (const g of goals) if (g.type === 'workouts' && at >= g.createdAt) bump(g, g.value + 1, at);
    } else {
      const type = cardioType(c.type), mins = num(c.min), dist = num(c.dist);
      const inside = c.during && state.workouts[c.during] && !state.workouts[c.during].deleted;
      d.cardio++; d.cardioMin += mins; d.calories += num(c.cal);
      if (!inside) { d.minutes += mins; t.hours += mins / 60; }
      d.travel[type.travel] = (d.travel[type.travel] || 0) + dist;
      t.cardioMin += mins; t.calories += num(c.cal);
      if (type.travel === 'foot') t.footMi += dist;
      if (type.travel === 'row') t.rowM += dist;
      if (type.travel === 'ride') t.rideMi += dist;
      for (const g of goals) {
        if (at < g.createdAt) continue;
        if (g.type === 'distance' && g.travel === type.travel) bump(g, g.value + dist, at);
        if (g.type === 'cardio') bump(g, g.value + mins, at);
      }
    }
  }
  t.variety = tried.size; t.legDays = legs.size;

  // Daily XP is capped, so resting is never "losing" and marathon sessions don't pay.
  let xp = 0;
  const weeks = {};
  for (const d of Object.values(days)) {
    d.xp = [0, 100, 140][Math.min(d.workouts, 2)] + Math.min(d.sets, 30) * 5 + Math.min(d.bests, 5) * 15 + Math.round(Math.min(d.cardioMin, 60) * 2);
    xp += d.xp;
    if (d.workouts && d.cardio) t.hybrid++;
    const wk = weeks[weekKey(d.key)] ||= { days: 0, volume: 0, minutes: 0 };
    if (d.workouts || d.cardio) wk.days++;
    wk.volume += d.volume; wk.minutes += d.minutes;
  }
  const thisWeek = weekKey(now);
  let run = 0, streak = 0;
  const first = Object.keys(weeks).sort()[0];
  for (let k = first; k && k <= thisWeek; k = addDays(k, 7)) {
    const met = (weeks[k]?.days || 0) >= targetFor(state, k);
    if (met) { run++; xp += 150; } else if (k !== thisWeek) run = 0;
    t.bestStreak = Math.max(t.bestStreak, run);
    streak = run;
  }
  const done = goals.filter(g => g.doneAt);
  t.goalsDone = done.length;
  xp += new Set(done.map(g => weekKey(g.doneAt))).size * 100; // one paid goal per week

  const badges = BADGES.map(b => {
    const value = t[b.stat], got = b.tiers.filter(n => value >= n).length;
    for (let i = 0; i < got; i++) xp += TIER_XP[i];
    return { ...b, value, got, next: b.tiers[got] };
  });
  const level = levelFor(xp), spent = purchases.reduce((a, p) => a + p.cost, 0);
  return {
    totals: t, days, weeks, perWorkout, goals, badges, workouts, cardio, xp, level, streak,
    levelXp: xp - xpForLevel(level), levelNeed: xpForLevel(level + 1) - xpForLevel(level),
    wallet: Math.max(0, xp - spent), thisWeek, weekTarget: targetFor(state, thisWeek), weekDays: weeks[thisWeek]?.days || 0,
  };
}

export function lastSets(state, ex, beforeId, before = Infinity) {
  let found = null;
  for (const w of live(state.workouts)) {
    if (w.id === beforeId || w.start >= before || (found && w.start <= found.start)) continue;
    const sets = w.items.filter(i => i.ex === ex).flatMap(i => i.sets);
    if (sets.length) found = { start: w.start, sets };
  }
  return found;
}
