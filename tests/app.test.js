import test from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, String(v)), removeItem: k => void mem.delete(k) };
const { store, blank, merge, normalize, canonical } = await import('../js/store.js');
const { compute, lastSets, dayKey, weekKey, levelFor, xpForLevel } = await import('../js/calc.js');
const { importHevy, parseDate } = await import('../js/hevy.js');
const { SHOP, STARTER_ROUTINES, EXERCISES } = await import('../js/data.js');

// A tiny stand-in for the GitHub endpoints the app uses
const gh = { file: null, sha: 0, puts: 0, private: true, conflictOnce: false, during: null, status: 0 };
globalThis.fetch = async (url, opts = {}) => {
  const r = (status, body) => ({ ok: status < 300, status, json: async () => body, text: async () => body });
  if (gh.status) return r(gh.status, {});
  if (opts.method === 'PUT') {
    const b = JSON.parse(opts.body);
    if (gh.conflictOnce) { gh.conflictOnce = false; return r(409, {}); }
    if (gh.file && b.sha !== String(gh.sha)) return r(409, {});
    gh.file = new TextDecoder().decode(Uint8Array.from(atob(b.content), c => c.charCodeAt(0))); gh.sha++; gh.puts++;
    gh.during?.(); gh.during = null;
    return r(200, {});
  }
  if (url.includes('/contents/')) return gh.file ? r(200, { sha: String(gh.sha) }) : r(404, {});
  if (url.includes('/git/blobs/')) return r(200, gh.file);
  return r(200, { private: gh.private });
};
const wipe = () => { mem.clear(); clearTimeout(store.timer); store.state = blank(); store.active = null; store.sync = { status: 'off', at: 0, error: '', dirty: false }; store.load(); };
const at = (d, h = 17) => new Date(2026, 10, d, h).getTime(); // Nov 2026: the 2nd is a Monday
const wo = (id, start, items, len = 40) => ({ id, name: 'W', start, end: start + len * 6e4, items });
const press = (w, r, n = 3) => ({ ex: 'leg-press-machine', sets: Array.from({ length: n }, () => ({ w, r })) });
const world = (parts = {}) => { const s = blank(); for (const [k, list] of Object.entries(parts)) s[k] = Array.isArray(list) ? Object.fromEntries(list.map(r => [r.id, r])) : list; return s; };

test('a wiped phone gets everything back and never overwrites the backup', async () => {
  wipe(); store.patch('profile', { name: 'Zoë 💪' }); store.put('workouts', wo('a', at(2), [press(90, 12)]));
  await store.connect('me/data', 'key'); assert.equal(store.sync.status, 'ok');
  const saved = canonical(store.state);
  wipe(); assert.equal(Object.keys(store.state.workouts).length, 0);
  await store.connect('https://github.com/me/data', 'key');
  assert.equal(canonical(store.state), saved); assert.equal(canonical(JSON.parse(gh.file)), saved);
});
test('deletes stay deleted after a restore', async () => {
  store.remove('workouts', 'a'); await store.push(); wipe(); await store.connect('me/data', 'key');
  assert.equal(store.state.workouts.a.deleted, true); clearTimeout(store.timer);
});
test('a change made while a backup is uploading is not marked as backed up', async () => {
  gh.during = () => store.put('workouts', wo('late', at(3), [press(95, 12)]));
  store.put('workouts', wo('b', at(2), [press(90, 12)])); await store.push();
  assert.equal(store.sync.dirty, true); await store.push();
  assert.ok(JSON.parse(gh.file).workouts.late); assert.equal(store.sync.dirty, false); clearTimeout(store.timer);
});
test('conflicts retry; damaged, newer or unreachable backups are left alone', async () => {
  gh.conflictOnce = true; store.put('weights', { id: 'x', lb: 120, at: at(2) }); await store.push(); assert.equal(store.sync.status, 'ok');
  const good = gh.file;
  for (const bad of ['{"v":1, oops', '[]', '{"v":2}']) { gh.file = bad; const n = gh.puts; store.put('weights', { id: 'x', lb: 121, at: at(2) }); await store.push(); assert.equal(store.sync.status, 'error'); assert.equal(gh.puts, n); assert.equal(gh.file, bad); }
  gh.file = good; gh.status = 401; await store.push(); assert.match(store.sync.error, /expired/); assert.equal(store.sync.dirty, true); gh.status = 0; clearTimeout(store.timer);
});
test('public repos are refused', async () => { gh.private = false; await assert.rejects(store.connect('me/data', 'key'), /public/); gh.private = true; });
test('damaged phone data is set aside, not erased', () => {
  wipe(); mem.set('wt.data', '{broken'); store.load();
  assert.ok(store.storageError); assert.ok([...mem].some(([k, v]) => k.startsWith('wt.damaged') && v === '{broken'));
});
test('merge is order-independent and newest wins', () => {
  const a = world({ weights: [{ id: '1', lb: 1, updatedAt: 5 }, { id: '2', lb: 2, updatedAt: 1 }] }), b = world({ weights: [{ id: '1', lb: 9, updatedAt: 6 }] });
  assert.equal(canonical(merge(a, b)), canonical(merge(b, a))); assert.equal(merge(a, b).weights['1'].lb, 9); assert.throws(() => normalize([]));
});

test('volume, travel and time add up', () => {
  const c = compute(world({ workouts: [wo('w', at(3), [press(100, 10), { ex: 'bicep-curl-dumbbell', sets: [{ w: 15, r: 10 }] }, { ex: 'plank', sets: [{ w: '', r: 30 }] }, { ex: 'pull-up-assisted', sets: [{ w: 60, r: 8 }] }])],
    cardio: [{ id: 'c', type: 'row', at: at(3), min: 10, dist: 2000, cal: 90, during: 'w' }, { id: 'd', type: 'treadmill-walk', at: at(3, 20), min: 20, dist: 1, cal: 80 }] }), at(3, 22));
  const d = c.days['2026-11-03'];
  assert.equal(d.volume, 3300); assert.equal(d.minutes, 60); assert.equal(d.calories, 170); assert.deepEqual(d.travel, { row: 2000, foot: 1 });
});
test('streaks survive an unfinished week and break on a missed one', () => {
  const days = [2, 4, 6, 9, 11, 13], s = world({ workouts: days.map(d => wo('w' + d, at(d), [press(90, 12)])) });
  assert.equal(compute(s, at(17)).streak, 2); assert.equal(compute(s, at(24)).streak, 0); assert.equal(compute(s, at(24)).totals.bestStreak, 2);
});
test('longer always pays more, and cardio pays more per minute the longer it goes', () => {
  const day = (min, car) => compute(world({ workouts: min ? [wo('w', at(3), [press(90, 12)], min)] : [], cardio: car ? [{ id: 'c', type: 'bike', at: at(3, 20), min: car }] : [] }), at(3, 23)).days['2026-11-03'].xp;
  for (let m = 5; m < 175; m += 5) { assert.ok(day(m + 5, 0) > day(m, 0)); assert.ok(day(0, m + 5) > day(0, m)); }
  assert.equal(day(0, 10), 130); assert.equal(day(0, 20), 170); assert.equal(day(0, 40), 270);
  assert.ok(day(30, 30) > day(30, 0) + 100);
});
test('bump ups: more weight than the previous session, at 5 or more reps', () => {
  const run = (...sessions) => { const c = compute(world({ workouts: sessions.map((i, k) => wo('w' + k, at(2 + k), [i])) }), at(20)); return [c.totals.bumpDays, c.perWorkout['w' + (sessions.length - 1)].bumps.length]; };
  assert.deepEqual(run(press(80, 12), press(85, 10)), [1, 1]); assert.deepEqual(run(press(80, 12), press(80, 15)), [0, 0]); assert.deepEqual(run(press(80, 12), press(120, 2)), [0, 0]);
  const help = w => ({ ex: 'pull-up-assisted', sets: [{ w, r: 8 }] }); assert.deepEqual(run(help(60), help(50)), [1, 1]); assert.deepEqual(run(help(50), help(60)), [0, 0]);
  const c = compute(world({ workouts: [wo('a', at(2), [press(80, 12)]), wo('b', at(4), [press(90, 12, 2), press(95, 8, 1)])] }), at(20)); assert.equal(c.perWorkout.b.bumps.length, 1); assert.equal(c.perWorkout.b.bumps[0].to, 95);
});
test('finishing a routine counts; quitting early does not', () => {
  const c = n => compute(world({ workouts: [{ ...wo('a', at(2), [press(80, 12, n)]), plan: 9 }] }), at(3)).totals.finishes; assert.equal(c(9), 1); assert.equal(c(8), 0);
});
test('gear that became free is refunded, and all art exists and works offline', async () => {
  const fs = await import('node:fs'), c = compute(world({ workouts: [wo('a', at(2), [press(80, 12)])], purchases: [{ id: 'shirt_red', cost: 150 }] }), at(3)); assert.equal(c.wallet, c.xp);
  const sw = fs.readFileSync('sw.js', 'utf8').match(/ART = '([^']+)'/)[1].split(' '), files = fs.readdirSync('assets').map(f => f.replace('.png', '')).filter(f => f !== 'icon-512');
  assert.deepEqual([...sw].sort(), files.sort());
  const { BADGES } = await import('../js/data.js'); for (const b of BADGES) { assert.ok(sw.includes('badge_' + b.id), b.id); assert.ok(b.stat in c.totals, b.stat); }
  for (const s of SHOP) if (!s.colors && !['model', 'aura', 'emote'].includes(s.slot)) assert.ok(sw.includes(s.id), s.id);
});
test('last time looks back from the workout being edited, and the top set is the new best', () => {
  const s = world({ workouts: [wo('a', at(2), [press(100, 12)]), wo('b', at(4), [press(110, 12), press(120, 12)]), wo('c', at(6), [press(130, 12)])] });
  assert.equal(lastSets(s, 'leg-press-machine', 'b', at(4)).sets[0].w, 100); assert.equal(compute(s, at(7)).perWorkout.b.bests[0].set.w, 120); assert.equal(compute(s, at(7)).totals.bests, 2);
});
test('levels and weeks', () => {
  for (let l = 1; l < 40; l++) { assert.equal(levelFor(xpForLevel(l)), l); assert.equal(levelFor(xpForLevel(l + 1) - 1), l); }
  assert.equal(weekKey(at(1)), '2026-10-26'); assert.equal(weekKey(at(2)), '2026-11-02'); assert.equal(dayKey(at(1, 0)), '2026-11-01');
});
test('Hevy import reads dates, cardio, custom exercises, and is repeatable', () => {
  assert.equal(parseDate('3 Nov 2026, 17:05'), new Date(2026, 10, 3, 17, 5).getTime()); assert.equal(parseDate('Nov 3, 2026, 5:05 PM'), new Date(2026, 10, 3, 17, 5).getTime());
  const csv = 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_lbs,reps,distance_miles,duration_seconds,rpe\n' +
    '"Push, day","3 Nov 2026, 17:05","3 Nov 2026, 17:50","line\nbreak","Chest Press (Machine)",,,0,normal,60,12,,,\n"Push, day","3 Nov 2026, 17:05","3 Nov 2026, 17:50",,"Weird Press",,"say ""hi""",0,normal,30,10,,,\n"Push, day","3 Nov 2026, 17:05","3 Nov 2026, 17:50",,"Treadmill",,,0,normal,,,1.5,1200,\n';
  const a = importHevy(csv), w = Object.values(a.workouts)[0];
  assert.deepEqual(a, importHevy(csv)); assert.equal(w.items[0].ex, 'chest-press-machine'); assert.equal(w.items[1].ex, 'x-weird-press');
  const c = Object.values(a.cardio)[0]; assert.deepEqual([c.min, c.dist, c.during], [20, 1.5, w.id]); assert.equal(Object.values(a.routines).length, 1);
});
test('catalog is sound', () => {
  const ids = new Set(EXERCISES.map(e => e.id)); assert.equal(ids.size, EXERCISES.length);
  for (const r of STARTER_ROUTINES) for (const i of r.items) assert.ok(ids.has(i.ex), i.ex);
  assert.equal(new Set(SHOP.map(s => s.id)).size, SHOP.length);
});
test('phones with the old samples get Day A, B and C, and keep anything edited', () => {
  const old = (id, updatedAt) => ({ id, name: id, updatedAt, items: [] });
  const raw = { ...blank(), routines: { 'r-start-a': old('r-start-a', 1), 'r-start-b': old('r-start-b', 99), mine: old('mine', 5) } };
  assert.deepEqual(Object.keys(normalize(raw).routines).sort(), ['h-r-day-a', 'h-r-day-b', 'h-r-day-c', 'mine', 'r-start-b']);
  raw.routines['h-r-day-a'] = { id: 'h-r-day-a', deleted: true, updatedAt: 7 }; assert.ok(normalize(raw).routines['h-r-day-a'].deleted);
});
test('reconnecting after the welcome screen keeps the saved name and buddy', async () => {
  gh.file = null; wipe(); store.patch('buddy', { name: 'Kong', equipped: { hat: 'hat_crown' } }); store.put('workouts', wo('a', at(2), [press(90, 12)])); await store.connect('me/data', 'key');
  wipe(); store.patch('profile', { name: 'New' }); store.patch('buddy', { name: 'Oops' }); await store.connect('me/data', 'key');
  assert.deepEqual(store.state.buddy.equipped, { hat: 'hat_crown' }); assert.equal(JSON.parse(gh.file).buddy.name, 'Kong'); clearTimeout(store.timer);
});
test('imports lose to deletes in the backup', async () => {
  store.remove('workouts', 'a'); await store.push(); wipe(); store.putAll('workouts', [wo('a', at(2), [press(90, 12)])]); store.changed(); await store.connect('me/data', 'key');
  assert.equal(store.state.workouts.a.deleted, true); clearTimeout(store.timer);
});
test('edits still count after the clock moves back', () => {
  store.state.weights.z = { id: 'z', lb: 1, updatedAt: Date.now() + 9e8 }; const old = structuredClone(store.state);
  store.remove('weights', 'z'); assert.equal(merge(store.state, old).weights.z.deleted, true); clearTimeout(store.timer);
});
test('an edit during the first connect keeps backup on; disconnecting mid-backup turns it off', async () => {
  wipe(); gh.during = () => store.patch('profile', { rest: 60 }); await store.connect('me/data', 'key'); assert.ok(store.gh); clearTimeout(store.timer);
  gh.during = () => store.disconnect(); store.put('weights', { id: 'q', lb: 5, at: 1 }); await store.push(); assert.equal(store.sync.status, 'off'); clearTimeout(store.timer);
});
test('records missing their sets are rejected before they can break the app', () => {
  assert.throws(() => normalize({ v: 1, workouts: { a: { id: 'a', start: 1 } } }), /damaged/); assert.throws(() => normalize({ v: 1, weights: { a: null } }), /damaged/);
});
test('Hevy warm-up and cooldown on the same machine both count', () => {
  const row = '\nLegs,"3 Nov 2026, 17:05","3 Nov 2026, 17:50",Treadmill,0,,,1,600';
  assert.equal(Object.keys(importHevy('title,start_time,end_time,exercise_title,set_index,weight_lbs,reps,distance_miles,duration_seconds' + row + row).cardio).length, 2);
});
test.after(() => clearTimeout(store.timer));
