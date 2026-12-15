import { EXERCISES, GROUPS, CARDIO, TRAVEL, SHOP, SLOTS, STAGES, TIER_NAMES, TIER_XP, HEAVY, slug, rarity, stageName } from './data.js';
import { compute, live, num, dayKey, keyDate, addDays, weekKey, exercise, cardioType, workoutMinutes, setScore, lastSets, XP, cardioXp, cardioRate, workingWeight, isBump, setVolume } from './calc.js';
import { store, uid } from './store.js';
import { importHevy } from './hevy.js';
import { drawBuddy, hop, stageFor, swatch, auraSwatch } from './buddy.js';
import { chart, bindCharts } from './charts.js';

const $ = (s, r = document) => r.querySelector(s);
const view = $('#view'), sheetEl = $('#sheet'), tabsEl = $('#tabs'), restEl = $('#rest'), party = $('#party');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const n0 = n => Math.round(n).toLocaleString('en-US');
const n1 = n => (+(+n).toFixed(n < 10 ? 2 : 1)).toLocaleString('en-US');
const icons = {
  today: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>', train: '<path d="M6.5 6v12M3 9v6M17.5 6v12M21 9v6M6.5 12h11"/>', progress: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  buddy: '<circle cx="12" cy="8" r="4.5"/><path d="M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7"/>', gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>', cloud: '<path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.8 3.8 0 0 1 17.5 18z"/>', off: '<path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.8 3.8 0 0 1 17.5 18zM4 3l17 18"/>', edit: '<path d="M4 20l1-4L16.5 4.5l3 3L8 19z"/>',
};
const I = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${icons[n]}</svg>`;
const art = (n, alt = '') => `<img class="px" src="assets/${n}.png" alt="${alt}">`;
const pct = (a, b) => Math.max(0, Math.min(100, a / b * 100 || 0));
const bar = (a, b) => `<div class="bar"><i style="width:${pct(a, b)}%"></i></div>`;
const dayName = k => k === dayKey(Date.now()) ? 'Today' : k === addDays(dayKey(Date.now()), -1) ? 'Yesterday' : keyDate(k).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const shortDate = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const mins = m => m >= 60 ? `${Math.floor(m / 60)}h ${Math.round(m % 60)}m` : `${Math.round(m)}m`;
const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600); return (h ? h + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'); };
const setText = (kind, s) => kind === 'time' ? `${s.r}s` : num(s.w) ? `${s.w} × ${s.r}` : `${s.r} reps`;
const UNIT = { w: 'lb', pair: 'lb each', bw: '+ lb', assist: 'assist lb', time: '' };

const ui = { tab: 'today', day: dayKey(Date.now()), seg: 'lifts', slot: 'model', run: false, preview: null, ex: null, workout: false, routine: null, back: 'routine' };
let C = null;
const S = () => store.state;
const calc = () => C ||= compute(S());
store.on(what => { if (what === 'data') C = null; if (what === 'data' && !isTyping()) later(); if (what === 'sync') paintSync(); });
const isTyping = () => /INPUT|SELECT/.test(document.activeElement?.tagName) && view.contains(document.activeElement);
let queued; const later = () => { if (!queued) queued = setTimeout(() => { queued = 0; render(); }, 0); };

function toast(msg) { $('#cheer').hidden = true; const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); }

// ---------- sheets ----------
function sheet(title, html, opts = {}) {
  sheetEl.innerHTML = `<section role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="top"><h2>${esc(title)}</h2>${opts.locked ? '' : `<button class="icon" data-a="close" aria-label="Close">${I('x')}</button>`}</div>${html}</section>`;
  sheetEl.hidden = false; sheetEl.locked = !!opts.locked; document.body.style.overflow = 'hidden';
}
function close() { sheetEl.hidden = true; sheetEl.innerHTML = ''; sheetEl.locked = false; document.body.style.overflow = ''; }
let onYes;
function confirmSheet(title, text, yes, fn, bad = true, no = 'Cancel') { onYes = fn; sheet(title, `<p class="dim" style="margin-bottom:18px">${esc(text)}</p><div class="stack"><button class="btn wide ${bad ? 'bad' : 'go'}" data-a="yes">${esc(yes)}</button><button class="btn wide" data-a="close">${no}</button></div>`); }
const val = id => $('#' + id, sheetEl)?.value.trim() ?? '';
const field = (id, label, value = '', attrs = '') => `<label class="f">${label}<input id="${id}" value="${esc(value)}" autocomplete="off" ${attrs}></label>`;
const select = (id, label, opts, cur, attrs = '') => `<label class="f">${label}<select id="${id}" ${attrs}>${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const NUM = 'inputmode="decimal" maxlength="7"', INT = 'inputmode="numeric" maxlength="5"';
const localISO = t => { const d = new Date(t); return `${dayKey(t)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

// ---------- main render ----------
function render() {
  const key = [ui.tab, ui.run, ui.workout, !!ui.routine, ui.ex, ui.seg].join(), y = scrollY, same = render.key === key;
  render.key = key;
  const full = ui.run && store.run || ui.workout && store.active || ui.routine;
  view.innerHTML = (store.storageError ? `<div class="note">${esc(store.storageError)}</div>` : '') + (ui.run && store.run ? runView() : ui.workout && store.active ? workoutView() : ui.routine ? routineView() : ui.ex ? exerciseView() : { today: todayView, train: trainView, progress: progressView, buddy: buddyView }[ui.tab]());
  tabsEl.hidden = !!full;
  tabsEl.innerHTML = [['today', 'Today'], ['train', 'Train'], ['progress', 'Progress'], ['buddy', 'Buddy']].map(([id, t]) => `<button data-a="tab" data-id="${id}" class="${ui.tab === id ? 'on' : ''}" ${ui.tab === id ? 'aria-current="page"' : ''}>${I(id)}${t}</button>`).join('');
  scrollTo(0, same ? y : 0);
  const cv = $('#buddy');
  if (cv) drawBuddy(cv, { level: calc().level, equipped: S().buddy.equipped, preview: ui.preview, shift: +cv.dataset.shift || 0, loop: !!cv.dataset.loop }, +cv.dataset.h).catch(() => {});
  const chip = $('#slots .on'); if (chip) chip.parentElement.scrollLeft = chip.offsetLeft - 90;
  paintRest(); paintSync(); paintRun();
}
function syncInfo() {
  const s = store.sync;
  if (s.status === 'off') return ['off', 'Backup is not set up'];
  if (s.status === 'error') return ['off', s.error];
  if (s.status === 'ok') return ['cloud', 'Backed up ' + (Date.now() - s.at < 9e5 ? 'just now' : shortDate(s.at))];
  return ['cloud', s.error || 'Backing up...'];
}
function paintSync() {
  const el = $('#sync'); if (!el) return;
  const [i, t] = syncInfo(); el.innerHTML = I(i); el.setAttribute('aria-label', t); el.style.color = i === 'off' ? 'var(--gold)' : store.sync.status === 'ok' ? 'var(--lime)' : '';
  const s = $('#syncText'); if (s) s.textContent = t;
}
const head = (title, right = '') => `<div class="top"><h1 class="grow">${title}</h1>${right}<button class="icon" id="sync" data-a="settings"></button><button class="icon" data-a="settings" aria-label="Settings">${I('gear')}</button></div>`;

// ---------- today ----------
function buddyLine(c) {
  const me = S().profile.name, d = c.days[dayKey(Date.now())], left = c.weekTarget - c.weekDays;
  const pick = list => list[Math.floor(Date.now() / 36e5) % list.length];
  if (store.active) return 'We have a workout going. Jump back in!';
  if (!c.totals.workouts && !c.totals.cardioMin) return `Hey ${me}! Pick a routine and let's get our first one.`;
  if (store.run) return 'Cardio is running. Get back in there!';
  if (d?.bumps) return pick(['You bumped up the weight today. HUGE.', 'Heavier than last time? Let\'s GO!']);
  if (d?.bests) return pick(['New best today. I saw that!', 'You just beat your old self.']);
  if (d) return pick(['Great work today. Drink some water!', 'Done for today. Go eat something good.', 'Muscles grow while you rest.']);
  if (left <= 0) return pick(['Weekly goal hit! Rest days count too.', 'You already won this week.']);
  if (left === 1) return 'One more day and we hit our weekly goal!';
  return pick([`${left} more days to hit this week's goal.`, 'Today is a great day to bump one machine up.', 'Longer cardio pays more XP per minute!', `Ready when you are, ${me}.`, 'Warm up first. Then we go.']);
}
const levelBlock = c => `<div class="level"><div class="row between"><b>Level ${c.level} <span class="dim">${stageName(stageFor(c.level), S().buddy.equipped.model)}</span></b><span class="wallet num">${n0(c.wallet)} XP to spend</span></div>${bar(c.levelXp, c.levelNeed)}<span class="small dim num">${n0(c.levelNeed - c.levelXp)} XP to level ${c.level + 1}</span></div>`;
function todayView() {
  const c = calc(), today = dayKey(Date.now()), k = ui.day, d = c.days[k] || { minutes: 0, volume: 0, calories: 0, travel: {} }, week = weekKey(k);
  const dist = t => { const v = d.travel[t] || 0; return t === 'row' ? `${n0(v)} <small class="dim">m</small>` : `${n1(v)} <small class="dim">mi</small>`; };
  const extra = ['glide', 'stairs'].filter(t => d.travel[t]).map(t => `${TRAVEL[t]} ${n1(d.travel[t])} ${t === 'stairs' ? 'floors' : 'mi'}`).join(', ');
  const heavy = HEAVY.filter(h => h[0] <= d.volume).pop();
  const entries = [...c.workouts.filter(w => dayKey(w.start) === k).map(workoutRow), ...c.cardio.filter(x => dayKey(x.at) === k).map(cardioRow)].join('');
  const goals = c.goals.filter(g => !g.doneAt).slice(0, 3);
  return head(S().profile.name ? `Hey, ${esc(S().profile.name)}` : 'Hey there') +
    (store.sync.status === 'off' && c.totals.workouts ? `<button class="note" data-a="settings">Workouts are only saved on this phone. Tap to turn on backup.</button>` : '') +
    `<div class="scene"><button style="display:block;width:100%" data-a="hop" aria-label="Say hi to your buddy"><canvas id="buddy" data-h="112" data-shift="30" style="aspect-ratio:180/112"></canvas><span class="say">${esc(buddyLine(c))}</span></button>${levelBlock(c)}</div>
    <div class="stack" style="margin-top:12px">${store.run ? '<button class="btn go wide" data-a="runOpen">Back to cardio</button>' : ''}${store.active ? `<button class="btn go wide" data-a="resume">Back to ${esc(store.active.name)}</button>` : `<button class="btn go wide" data-a="tab" data-id="train">Start a workout</button>`}
    <div class="two"><button class="btn" data-a="cardio">Do cardio</button><button class="btn" data-a="weigh">Log weight</button></div></div>
    <div class="row between" style="margin:20px 0 8px"><button class="icon" data-a="day" data-n="-1" aria-label="Day before">${I('back')}</button><h2 style="margin:0">${dayName(k)}</h2><button class="icon" data-a="day" data-n="1" aria-label="Day after" ${k >= today ? 'disabled style="opacity:.25"' : ''}>${I('next')}</button></div>
    ${k < today ? `<div class="stack" style="margin-bottom:12px"><button class="btn wide" data-a="pastWorkout" data-day="${k}">Add a workout for this day</button><div class="two"><button class="btn" data-a="cardio" data-day="${k}">Add cardio</button><button class="btn" data-a="weigh" data-day="${k}">Add weight</button></div></div>` : ''}
    <div class="stats"><div class="stat"><span class="dim">Workout time</span><strong class="num">${mins(d.minutes)}</strong></div><div class="stat"><span class="dim">Weight lifted</span><strong class="num">${n0(d.volume)} <small>lb</small></strong></div></div>
    <div class="card" style="margin-top:10px"><div class="travel"><div><span class="dim small">${TRAVEL.foot}</span><strong class="num">${dist('foot')}</strong></div><div><span class="dim small">Rowed</span><strong class="num">${dist('row')}</strong></div><div><span class="dim small">Ridden</span><strong class="num">${dist('ride')}</strong></div></div>
      <div class="row between" style="margin-top:10px"><span class="dim">Calories from cardio</span><b class="num">${n0(d.calories)}</b></div>${extra ? `<p class="small dim" style="margin-top:6px">${extra}</p>` : ''}</div>
    ${heavy ? `<p style="margin:12px 4px 0">That's like lifting <b>${heavy[1]}</b>.</p>` : ''}
    <div class="card" style="margin-top:14px"><div class="row between"><b>${c.weekDays} of ${+c.weekTarget} days this week</b>${c.streak ? `<span class="row" style="gap:6px"><img class="px" src="assets/badge_flame.png" width="20" height="24" alt="">${c.streak} week${c.streak > 1 ? 's' : ''}</span>` : ''}</div>
      <div class="week">${[...'MTWTFSS'].map((l, i) => { const q = addDays(week, i), x = c.days[q]; return `<div class="${x ? 'hit' : ''} ${q === k ? 'now' : ''}">${l}<b>${keyDate(q).getDate()}</b></div>`; }).join('')}</div></div>
    ${goals.length ? `<h2>Goals</h2><div class="stack">${goals.map(goalCard).join('')}</div>` : ''}
    ${entries ? `<h2>What you did</h2><div class="list">${entries}</div>` : ''}`;
}
const workoutRow = w => { const p = calc().perWorkout[w.id]; return `<button data-a="workout" data-id="${esc(w.id)}"><span class="grow"><b>${esc(w.name)}</b><br><span class="small dim num">${shortDate(w.start)}, ${mins(workoutMinutes(w))}, ${n0(p.volume)} lb, ${p.sets} sets</span></span>${p.bumps.length ? `<span class="small" style="color:var(--lime);font-weight:700">${p.bumps.length} bump${p.bumps.length > 1 ? 's' : ''}</span>` : p.bests.length ? `<span class="small" style="color:var(--gold);font-weight:700">${p.bests.length} best${p.bests.length > 1 ? 's' : ''}</span>` : ''}</button>`; };
const cardioRow = x => { const t = cardioType(x.type); return `<button data-a="cardio" data-id="${esc(x.id)}"><span class="grow"><b>${t.name}</b><br><span class="small dim num">${[shortDate(x.at), mins(num(x.min)), num(x.dist) && `${n1(x.dist)} ${t.unit}`, num(x.cal) && `${n0(x.cal)} cal`, num(x.level) && `${t.level} ${x.level}${t.levelUnit}`].filter(Boolean).map(esc).join(', ')}</span></span></button>`; };

// ---------- train ----------
function trainView() {
  const c = calc(), rs = live(S().routines);
  const lastOf = id => c.workouts.filter(w => w.routineId === id || 'h-r-' + slug(w.name) === id).pop();
  return head('Train') + (past() ? `<div class="note row"><span class="grow">Pick what you did on <b>${dayName(past())}</b>.</span><button class="btn slim" data-a="pastOff">Cancel</button></div>` : '') + (store.active ? `<button class="btn go wide" data-a="resume" style="margin-bottom:14px">Back to ${esc(store.active.name)}</button>` : '') +
    `<div class="stack">${rs.map(r => { const l = lastOf(r.id); return `<div class="card"><div class="row between"><div class="grow"><h3 style="font-size:19px">${esc(r.name)}</h3><p class="small dim">${r.items.length} exercises${l ? `, last done ${dayName(dayKey(l.start))}` : ''}</p></div><button class="icon" data-a="editRoutine" data-id="${esc(r.id)}" aria-label="Edit ${esc(r.name)}">${I('edit')}</button></div><p class="small dim" style="margin:6px 0 12px">${r.items.slice(0, 5).map(i => esc(exercise(S(), i.ex).name.replace(/ \(.*/, ''))).join(', ')}${r.items.length > 5 ? '...' : ''}</p><button class="btn go wide" data-a="start" data-id="${esc(r.id)}" ${store.active ? 'disabled' : ''}>Start</button></div>`; }).join('')}
    <button class="btn wide" data-a="editRoutine">New routine</button><div class="two"><button class="btn" data-a="start" ${store.active ? 'disabled' : ''}>Empty workout</button><button class="btn" data-a="cardio">Do cardio</button></div></div>`;
}
function routineView() {
  const r = ui.routine;
  return `<div class="top"><button class="icon" data-a="routineCancel" aria-label="Cancel">${I('x')}</button><h1 class="grow" style="font-size:21px">${r.id ? 'Edit routine' : 'New routine'}</h1><button class="btn go slim" data-a="routineSave">Save</button></div>
    <label class="f" style="margin-bottom:14px">Name<input data-i="rname" value="${esc(r.name)}" placeholder="Leg day" maxlength="40"></label>
    ${r.items.map((it, i) => { const e = exercise(S(), it.ex); return `<div class="ex"><header><h3>${esc(e.name)}</h3><button class="icon" data-a="rUp" data-n="${i}" aria-label="Move ${esc(e.name)} up" ${i ? '' : 'disabled style="opacity:.25"'}><span style="transform:rotate(90deg)">${I('back')}</span></button><button class="icon" data-a="rDel" data-n="${i}" aria-label="Remove ${esc(e.name)}">${I('x')}</button></header>
      <div class="two" style="grid-template-columns:repeat(${e.kind === 'time' ? 2 : 3},1fr);padding-bottom:6px"><label class="f">Sets<input data-i="r:${i}:sets" value="${esc(it.sets)}" ${INT}></label><label class="f">${e.kind === 'time' ? 'Seconds' : 'Reps'}<input data-i="r:${i}:reps" value="${esc(it.reps)}" ${INT}></label>${e.kind === 'time' ? '' : `<label class="f">${UNIT[e.kind]}<input data-i="r:${i}:w" value="${esc(it.w)}" ${NUM} placeholder="any"></label>`}</div></div>`; }).join('')}
    <div class="stack"><button class="btn wide" data-a="pick">Add exercise</button>${r.id ? '<button class="btn wide bad" data-a="routineDel">Delete routine</button>' : ''}</div>`;
}

// ---------- live workout ----------
const atFive = k => { const d = keyDate(k); d.setHours(17 + live(S().workouts).filter(w => dayKey(w.start) === k).length, 0, 0, 0); return d.getTime(); };
const past = () => ui.past && ui.past < dayKey(Date.now()) ? ui.past : null;
function startWorkout(id) {
  const r = id && S().routines[id];
  const a = { id: uid(), name: r ? r.name : 'Workout', routineId: r?.id || null, start: Date.now(), lastAt: Date.now(), items: [] };
  store.setActive(null);
  if (past()) { a.past = past(); a.start = a.lastAt = atFive(a.past); ui.past = null; }
  for (const it of r?.items || []) a.items.push(newItem(it.ex, it, a));
  if (r) a.plan = a.items.reduce((t, i) => t + i.sets.length, 0);
  store.setActive(a); ui.workout = true; unlockAudio(); wake(); render();
}
function newItem(ex, plan = { sets: 3, reps: 12, w: '' }, a = store.active) {
  const last = lastSets(S(), ex, a?.id, a?.start)?.sets, n = Math.max(1, Math.min(12, Math.round(num(plan.sets)) || 3));
  return { ex, reps: num(plan.reps) || 0, sets: Array.from({ length: n }, (_, i) => { const l = last && (last[i] || last[last.length - 1]); return { w: l ? l.w : plan.w || '', r: l ? l.r : plan.reps || '', done: false }; }) };
}
function workoutView() {
  const a = store.active;
  return `<div class="top"><button class="icon" data-a="minimize" aria-label="Back to the app">${I('back')}</button><div class="grow"><h1 style="font-size:20px">${esc(a.name)}</h1><span class="dim num" id="clock">${a.editing ? 'Editing' : a.past ? `For ${dayName(a.past)}` : clock(Date.now() - a.start)}</span></div><button class="btn go slim" data-a="finish">${a.editing ? 'Save' : 'Finish'}</button></div>
    ${a.items.map((it, i) => exCard(it, i)).join('')}
    <div class="stack"><button class="btn wide" data-a="pick">Add exercise</button>${a.editing ? '' : '<button class="btn wide" data-a="cardio">Do cardio</button>'}<button class="btn wide bad" data-a="discard">${a.editing ? 'Cancel changes' : 'Discard workout'}</button></div>`;
}
function exCard(it, i) {
  const a = store.active, e = exercise(S(), it.ex), last = lastSets(S(), it.ex, a.id, a.start)?.sets, plan = num(it.reps);
  const ready = last && plan && e.kind !== 'assist' && last.length >= 2 && last.every(s => num(s.r) >= plan) && !it.sets.some(s => s.done);
  const tip = !ready ? '' : e.kind === 'time' ? 'You held them all last time. Try 5 more seconds.' : e.kind === 'bw' ? 'Every rep last time! Try one more.' : `Every rep last time! Bump it up for +${XP.bump} XP.`;
  return `<div class="ex"><header><h3>${esc(e.name)}</h3><button class="icon" data-a="exMenu" data-n="${i}" aria-label="Options for ${esc(e.name)}">${I('more')}</button></header>${tip ? `<p class="hint">${tip}</p>` : ''}
    <div class="set head"><span></span><span>Last time</span><span>${UNIT[e.kind]}</span><span>${e.kind === 'time' ? 'sec' : 'reps'}</span><span></span></div>
    ${it.sets.map((s, j) => `<div class="set ${s.done ? 'done' : ''}" id="s${i}-${j}"><button class="n" data-a="setDel" data-n="${i}" data-j="${j}" aria-label="Set ${j + 1}, tap to remove">${j + 1}</button><span class="prev num">${last?.[j] ? esc(setText(e.kind, last[j])) : 'New'}</span>
      ${e.kind === 'time' ? '<span></span>' : `<input class="num" data-i="s:${i}:${j}:w" value="${esc(s.w)}" ${NUM} aria-label="Weight, set ${j + 1}" placeholder="${e.kind === 'bw' ? '0' : ''}">`}<input class="num" data-i="s:${i}:${j}:r" value="${esc(s.r)}" ${INT} aria-label="${e.kind === 'time' ? 'Seconds' : 'Reps'}, set ${j + 1}"><button class="tick" data-a="tick" data-n="${i}" data-j="${j}" aria-pressed="${s.done}" aria-label="Set ${j + 1} done">${I('check')}</button></div>`).join('')}
    <button class="btn slim wide" style="margin-top:6px" data-a="setAdd" data-n="${i}">Add set</button></div>`;
}
const saveActive = () => store.setActive(store.active);

// ---------- rest timer ----------
let audio;
function unlockAudio() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* no sound */ } }
function beep() { if (!S().profile.sound || !audio) return; [0, .18, .36].forEach((t, i) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = i === 2 ? 880 : 660; g.gain.setValueAtTime(.25, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + t + .15); o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .16); }); }
let lock; async function wake() { try { if ((store.run?.on || store.active && !store.active.editing && !store.active.past) && document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch { /* optional */ } }
function paintRest() {
  const a = store.active, left = a?.rest ? a.rest - Date.now() : 0, on = !!(ui.workout && a && left > 0);
  view.classList.toggle('resting', on); restEl.hidden = !on;
  if (on) { const t = clock(left + 999); if (!restEl.firstChild) restEl.innerHTML = `<span>Rest</span><strong class="num" style="text-align:center"></strong><button data-a="rest" data-n="-15" aria-label="15 seconds less">-15</button><button data-a="rest" data-n="15" aria-label="15 seconds more">+15</button><button data-a="rest" data-n="0">Skip</button>`; $('strong', restEl).textContent = t; }
}
setInterval(() => {
  const a = store.active; if (!a) return;
  if (a.rest && a.rest <= Date.now()) { const late = Date.now() - a.rest; a.rest = 0; saveActive(); if (late < 3000) { beep(); navigator.vibrate?.([120, 80, 120]); if (!ui.workout) toast('Rest is over. Next set!'); } }
  if (ui.workout && !a.editing && !a.past) { const c = $('#clock'); if (c) c.textContent = clock(Date.now() - a.start); }
  paintRest();
}, 500);

// ---------- buddy pop-ups ----------
const cheerEl = $('#cheer');
function cheer(text, big = false) {
  cheerEl.innerHTML = `<canvas aria-hidden="true"></canvas><span class="${big ? 'big' : ''}">${text}</span>`; cheerEl.hidden = false;
  cheerEl.style.animation = 'none'; void cheerEl.offsetWidth; cheerEl.style.animation = '';
  const cv = $('canvas', cheerEl); drawBuddy(cv, { level: calc().level, equipped: S().buddy.equipped, portrait: true }).then(() => hop(cv, 'emote_hop')).catch(() => {});
  clearTimeout(cheer.t); cheer.t = setTimeout(() => { cheerEl.hidden = true; cheerEl.innerHTML = ''; }, big ? 4200 : 3000);
}
const pickOne = l => l[Math.floor(Math.random() * l.length)];
function cheerSet(a, it, s, e) {
  const last = lastSets(S(), it.ex, a.id, a.start)?.sets, before = last && workingWeight(e.kind, last), now = workingWeight(e.kind, [s], true), all = a.items.flatMap(i => i.sets), left = all.filter(x => !x.done).length;
  a.bumped ||= [];
  if (isBump(e.kind, now, before) && !a.bumped.includes(it.ex)) { a.bumped.push(it.ex); saveActive(); return cheer(`<b>BUMP UP!</b> ${esc(e.name)} ${e.kind === 'assist' ? `with ${before - now} lb less help` : `+${+(now - before).toFixed(1)} lb`}. <b class="wallet">+${XP.bump} XP</b>`, true); }
  if (!left) return cheer(`<b>Every set done!</b> ${a.plan >= 6 ? `<b class="wallet">+${XP.finish} XP</b> finisher bonus.` : 'That is how it is done.'}`, true);
  if (left === 1) return cheer('LAST SET! Empty the tank.');
  if (all.length >= 6 && left === Math.floor(all.length / 2)) return cheer(pickOne(['Halfway! Do not stop now.', 'Halfway there. You look strong.']));
  if (left === 3) cheer(pickOne(['Three sets left. Finish what you started!', 'Only three more. We do NOT quit.']));
}

// ---------- live cardio ----------
const STOPS = [10, 20, 30, 45, 60, 90, 120];
const runMs = r => r.acc + (r.on ? Date.now() - r.on : 0);
const cardioToday = () => calc().days[dayKey(Date.now())]?.cardioMin || 0;
const runXp = m => Math.round(cardioXp(cardioToday() + m) - cardioXp(cardioToday()));
function runView() {
  const r = store.run, t = cardioType(r.type);
  return `<div class="top"><button class="icon" data-a="runMin" aria-label="Back to the app">${I('back')}</button><h1 class="grow" style="font-size:20px">${t.name}</h1></div>
    <div class="scene"><canvas id="buddy" data-h="112" data-shift="30" data-loop="${r.on ? 1 : ''}" style="aspect-ratio:180/112"></canvas><span class="say" id="runSay"></span></div>
    <div style="text-align:center;margin:18px 0"><div class="num" id="runClock" style="font-size:64px;font-weight:850;line-height:1"></div><div class="wallet num" id="runXp" style="font-size:24px;margin-top:8px"></div></div>
    <div class="card"><p class="small" id="runNext" style="margin-bottom:8px"></p><div class="bar"><i id="runBar"></i></div></div>
    <div class="stack" style="margin-top:16px"><button class="btn wide" data-a="runPause">${r.on ? 'Pause' : 'Keep going'}</button><button class="btn go wide" data-a="runDone">Finish</button><button class="btn wide bad" data-a="runDrop">Cancel cardio</button></div>`;
}
function paintRun() {
  const r = store.run; if (!r || !ui.run || !$('#runClock')) return;
  const m = runMs(r) / 60000, next = STOPS.find(x => x > m), prev = [...STOPS].reverse().find(x => x <= m) || 0, rate = cardioRate(cardioToday() + m);
  $('#runClock').textContent = clock(runMs(r)); $('#runXp').textContent = `+${runXp(m)} XP, earning ${rate} a minute`;
  $('#runNext').textContent = next ? `${Math.ceil(next - m)} min to the ${next} minute mark${rate < 5 ? '. XP speeds up the longer you go!' : ''}` : 'You passed every mark. Unreal.';
  $('#runBar').style.width = pct(m - prev, (next || m) - prev) + '%';
  $('#runSay').textContent = !r.on ? 'Quick breather. Then back at it!' : next && next - m <= 2 ? `So close to ${next} minutes. Don't stop!` : m < 2 ? 'Find a pace you can hold.' : ['Breathe in. Breathe out. Easy.', 'Every minute pays. Stay on!', 'This is where champions are made.', 'Your legs can do more than you think.', 'Shoulders down. Nice and smooth.'][Math.floor(m / 2) % 5];
  if (prev && r.hit !== prev) { r.hit = prev; store.setRun(r); beep(); navigator.vibrate?.([80, 60, 80]); hop($('#buddy')); toast(`${prev} minutes! Keep it rolling.`); }
}
setInterval(paintRun, 500);

// ---------- progress ----------
function progressView() {
  const segs = { lifts: 'Lifts', goals: 'Goals', badges: 'Badges', weight: 'Weight', log: 'History' };
  return head('Progress') + `<div class="chips fit">${Object.entries(segs).map(([k, t]) => `<button class="chip ${ui.seg === k ? 'on' : ''}" data-a="seg" data-id="${k}" aria-pressed="${ui.seg === k}">${t}</button>`).join('')}</div>` + { lifts: liftsSeg, goals: goalsSeg, badges: badgesSeg, weight: weightSeg, log: logSeg }[ui.seg]();
}
const empty = (text, btn = '') => `<div class="card" style="text-align:center;padding:28px 20px"><p class="dim" style="margin-bottom:${btn ? 14 : 0}px">${text}</p>${btn}</div>`;
function history(ex) {
  const kind = exercise(S(), ex).kind, out = [];
  for (const w of calc().workouts) {
    const sets = w.items.filter(i => i.ex === ex).flatMap(i => i.sets).filter(s => num(s.r));
    if (sets.length) out.push({ w, sets, top: sets.reduce((a, b) => setScore(kind, b) > setScore(kind, a) ? b : a) });
  }
  return out;
}
function liftsSeg() {
  const c = calc(); if (!c.workouts.length) return empty('Your charts show up here after your first workout.', '<button class="btn go wide" data-a="tab" data-id="train">Start a workout</button>');
  const pts = Array.from({ length: 8 }, (_, i) => { const k = addDays(c.thisWeek, (i - 7) * 7), v = c.weeks[k]?.volume || 0; return { x: i, y: v, label: i === 7 ? 'This week' : shortDate(keyDate(k)), text: `${n0(v)} lb` }; });
  const count = {}; for (const w of c.workouts) for (const it of w.items) count[it.ex] = Math.max(count[it.ex] || 0, w.start);
  return `<div class="card"><h3 style="margin-bottom:8px">Weight lifted each week</h3>${chart(pts, { bars: true, name: 'Pounds lifted per week, last 8 weeks' })}</div><h2>Exercises</h2><div class="list">${Object.entries(count).sort((a, b) => b[1] - a[1]).map(([id]) => { const e = exercise(S(), id), h = history(id); if (!h.length) return ''; const best = h.reduce((a, b) => setScore(e.kind, b.top) > setScore(e.kind, a.top) ? b : a).top; return `<button data-a="ex" data-id="${esc(id)}"><span class="grow"><b>${esc(e.name)}</b><br><span class="small dim">Best ${esc(setText(e.kind, best))}</span></span><span class="dim">${I('next')}</span></button>`; }).join('')}</div>`;
}
function exerciseView() {
  const e = exercise(S(), ui.ex), h = history(ui.ex), useReps = e.kind === 'time' || (e.kind === 'bw' && !h.some(x => num(x.top.w)));
  const pts = h.slice(-30).map(x => ({ x: x.w.start, y: num(useReps ? x.top.r : x.top.w), label: shortDate(x.w.start), text: setText(e.kind, x.top) }));
  return `<div class="top"><button class="icon" data-a="exBack" aria-label="Back">${I('back')}</button><h1 class="grow" style="font-size:22px">${esc(e.name)}</h1></div>${pts.length ? `<div class="card"><h3 style="margin-bottom:8px">${useReps ? (e.kind === 'time' ? 'Longest hold (seconds)' : 'Most reps') : e.kind === 'assist' ? 'Assist weight (lower is harder)' : 'Best set (lb)'}</h3>${chart(pts, { name: e.name + ' over time' })}</div><button class="btn wide" style="margin-top:10px" data-a="goal" data-ex="${esc(ui.ex)}">Set a goal for this</button><h2>Every session</h2><div class="list">${[...h].reverse().map(x => `<button data-a="workout" data-id="${esc(x.w.id)}"><span class="grow"><b>${dayName(dayKey(x.w.start))}</b><br><span class="small dim num">${x.sets.map(s => esc(setText(e.kind, s))).join(', ')}</span></span></button>`).join('')}</div>` : empty('No sets logged yet.')}`;
}
const goalTitle = g => g.type === 'lift' ? `${exercise(S(), g.ex).name}: ${g.target} lb × ${g.reps}` : g.type === 'distance' ? `${{ foot: 'Walk or run', row: 'Row', ride: 'Ride' }[g.travel]} ${n0(g.target)} ${g.travel === 'row' ? 'meters' : 'miles'}` : g.type === 'cardio' ? `${n0(g.target)} minutes of cardio` : `Finish ${n0(g.target)} workouts`;
const goalCard = g => `<button class="card" data-a="goalView" data-id="${esc(g.id)}"><span class="row between" style="margin-bottom:8px"><b>${esc(goalTitle(g))}</b><span class="num nw ${g.doneAt ? '' : 'dim'}" ${g.doneAt ? 'style="color:var(--lime);font-weight:700"' : ''}>${g.doneAt ? 'Done' : `${n1(g.value)} / ${n0(g.target)}`}</span></span>${bar(g.value, g.target)}</button>`;
function goalsSeg() { const gs = calc().goals.filter(g => !g.hidden || !g.doneAt).sort((a, b) => !!a.doneAt - !!b.doneAt || b.createdAt - a.createdAt); return (gs.length ? `<div class="stack">${gs.map(goalCard).join('')}</div>` : empty('Pick something to chase. Your buddy will track it.')) + '<button class="btn go wide" style="margin-top:12px" data-a="goal">New goal</button>'; }
function badgesSeg() { const bs = calc().badges; return `<p class="dim" style="margin:0 4px 12px">${bs.reduce((a, b) => a + b.got, 0)} of ${bs.reduce((a, b) => a + b.tiers.length, 0)} earned</p><div class="badges">${bs.map(b => `<button class="badge t${b.got} ${b.got ? '' : 'off'}" data-a="badge" data-id="${b.id}">${art('badge_' + b.id)}${b.name}<small>${b.got ? TIER_NAMES[b.got - 1] : 'Locked'}</small>${b.next ? bar(b.value, b.next) : ''}</button>`).join('')}</div>`; }
function weightSeg() {
  const ws = live(S().weights).sort((a, b) => a.at - b.at), pts = ws.slice(-60).map(w => ({ x: w.at, y: num(w.lb), label: shortDate(w.at), text: `${w.lb} lb` }));
  return (ws.length ? `<div class="card"><h3 style="margin-bottom:8px">Body weight (lb)</h3>${chart(pts, { name: 'Body weight over time' })}</div><p class="small dim" style="margin:10px 4px">Going up is normal when you're growing and getting stronger. Once a week is plenty.</p><div class="list">${[...ws].reverse().slice(0, 30).map(w => `<button data-a="weigh" data-id="${esc(w.id)}"><span class="grow">${dayName(dayKey(w.at))}</span><b class="num">${esc(w.lb)} lb</b></button>`).join('')}</div>` : empty('Track how you grow. Once a week is plenty.')) + '<button class="btn go wide" style="margin-top:12px" data-a="weigh">Log weight</button>';
}
function logSeg() {
  const c = calc(), all = [...c.workouts.map(w => [w.start, workoutRow(w)]), ...c.cardio.map(x => [x.at, cardioRow(x)])].sort((a, b) => b[0] - a[0]), max = ui.more || 40;
  return all.length ? `<div class="list">${all.slice(0, max).map(x => x[1]).join('')}</div>${all.length > max ? '<button class="btn wide" style="margin-top:12px" data-a="more">Show more</button>' : ''}` : empty('Finished workouts and cardio land here.');
}

// ---------- buddy ----------
const owned = id => { const s = SHOP.find(x => x.id === id); return !!s && (!s.cost || live(S().purchases).some(p => p.id === id)); };
const wearing = (slot, eq = S().buddy.equipped) => eq[slot] || { model: 'model_gorilla', bg: 'bg_gym', emote: 'emote_hop' }[slot];
const EMOTE_ART = { emote_hop: 'badge_star', emote_flex: 'badge_dumbbell', emote_step: 'ui_note', emote_spin: 'ui_tornado', emote_robot: 'pet_robot', emote_moonwalk: 'badge_sneaker', emote_stomp: 'hand_hammer', emote_backflip: 'ui_flip', emote_cartwheel: 'badge_wheel', emote_headspin: 'hat_headset', emote_giant: 'badge_mountain', emote_teleport: 'hand_bolt' };
const face = s => s.slot === 'model' ? `<img class="px" src="assets/body_${s.id.slice(6)}_1.png" alt="" style="height:88px;width:auto">` : s.slot === 'aura' ? `<span class="sw" style="background:${auraSwatch(s.id)}"></span>` : s.colors ? `<span class="sw" style="background:${swatch(s)}"></span>` : art(EMOTE_ART[s.id] || s.id);
function buddyView() {
  const c = calc(), b = S().buddy, p = ui.preview && SHOP.find(s => s.id === Object.values(ui.preview)[0]), st = stageFor(c.level), next = STAGES[st + 1], items = SHOP.filter(s => s.slot === ui.slot), have = SHOP.filter(s => owned(s.id)).length, rar = p && rarity(p);
  const looks = b.looks || [];
  return head(esc(b.name || 'Your buddy'), `<button class="icon" data-a="rename" aria-label="Rename buddy">${I('edit')}</button>`) +
    `<div class="stage"><div class="scene"><button style="display:block;width:100%" data-a="hop" aria-label="Play your buddy's emote"><canvas id="buddy" data-h="118" style="aspect-ratio:180/118"></canvas></button></div>${p ? `<div class="card row buy"><span class="grow"><b>${p.name}</b> <span class="small" style="color:${rar[2]};font-weight:700">${rar[1]}</span><br><span class="small dim">${c.level < p.level ? `Unlocks at level ${p.level}` : c.wallet < p.cost ? `${n0(p.cost - c.wallet)} XP to go` : 'Looks good on!'}</span></span><button class="btn go slim num" data-a="buy" data-id="${p.id}" ${c.level < p.level || c.wallet < p.cost ? 'disabled' : ''}>Buy for ${n0(p.cost)}</button></div>` : ''}</div><div class="card" style="padding:0;margin-top:10px">${levelBlock(c)}</div>
    ${p ? '' : `<div class="two" style="margin-top:10px"><button class="btn slim" data-a="shuffle">Surprise me</button><button class="btn slim" data-a="xpHelp">How to earn XP</button></div><p class="small dim" style="margin:10px 4px 0">${next ? `Evolves into ${stageName(st + 1, b.equipped.model)} at level ${next.level}. ` : ''}Tap your buddy to see the emote. Tap gear to try it on.</p>`}
    <div class="chips" style="margin-top:14px" id="slots">${[...Object.entries(SLOTS), ['looks', 'Saved looks']].map(([k, t]) => `<button class="chip ${ui.slot === k ? 'on' : ''}" data-a="slot" data-id="${k}" aria-pressed="${ui.slot === k}">${t}</button>`).join('')}</div>
    ${ui.slot === 'looks' ? `<div class="list">${[0, 1, 2, 3].map(i => `<div><b class="grow">Look ${i + 1}</b>${looks[i] ? `<button class="btn go slim" data-a="lookWear" data-n="${i}">Wear</button>` : ''}<button class="btn slim" data-a="lookSave" data-n="${i}">${looks[i] ? 'Replace' : 'Save this look'}</button></div>`).join('')}</div>`
    : `<div class="shop">${items.map(s => { const o = owned(s.id), on = wearing(s.slot) === s.id, lock = !o && c.level < s.level, q = rarity(s); return `<button class="item ${s.slot} ${on ? 'on' : ''} ${lock ? 'lock' : ''} ${p?.id === s.id ? 'try' : ''}" style="--r:${q[2]}" data-a="item" data-id="${s.id}">${face(s)}${s.name}<small class="num">${on ? (s.slot === 'emote' || s.slot === 'model' || s.slot === 'bg' ? 'Equipped' : 'Wearing') : o ? (s.cost ? 'Owned' : 'Free') : lock ? `Level ${s.level}` : `${n0(s.cost)} XP`}</small></button>`; }).join('')}</div>`}
    <p class="small dim" style="text-align:center;margin-top:16px">${have} of ${SHOP.length} items collected</p>`;
}

// ---------- celebrate ----------
let pages = [];
function confetti(n) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.className = 'conf'; s.style.cssText = `left:${Math.random() * 100}%;background:${['#a3e635', '#fbbf24', '#60a5fa', '#f472b6'][i % 4]};animation-duration:${2 + Math.random() * 2}s;animation-delay:${Math.random() * .6}s`; party.append(s); }
}
// The buddy hands over everything that was just earned, one thing at a time
function celebrate(before, title, lines) {
  C = null; const c = calc(), gain = c.xp - before.xp, me = esc(S().buddy.name), name = esc(S().profile.name);
  const badges = c.badges.filter(b => b.got > before.badges.find(x => x.id === b.id).got), goals = c.goals.filter(g => g.doneAt && !before.goals.find(x => x.id === g.id)?.doneAt);
  if (gain <= 0 && !badges.length) return false;
  pages = [{ h: title, say: pickOne([`That was awesome, ${name}!`, `So proud of you, ${name}!`, 'Look at what you just did!']), xp: gain, lines }];
  if (stageFor(c.level) > stageFor(before.level)) pages.push({ h: `${me} evolved!`, say: `Look at me now! I'm a ${stageName(stageFor(c.level), S().buddy.equipped.model)}!`, lines: [`You reached <b>level ${c.level}</b>.`], big: true });
  else if (c.level > before.level) { const fresh = SHOP.filter(s => s.cost && s.level > before.level && s.level <= c.level); pages.push({ h: `Level ${c.level}!`, say: 'We leveled up! New gear just unlocked.', lines: fresh.length ? [`Now in the shop: ${fresh.slice(0, 4).map(s => `<b>${s.name}</b>`).join(', ')}${fresh.length > 4 ? ` and ${fresh.length - 4} more` : ''}`] : [], big: true }); }
  for (const b of badges) pages.push({ h: b.name, say: b.say, badge: b, lines: [`${TIER_NAMES[b.got - 1]} badge: ${b.text(b.tiers[b.got - 1])}`, ...(b.next ? [`<span class="dim">Next: ${b.text(b.next)}</span>`] : [])] });
  for (const g of goals) pages.push({ h: 'Goal reached!', say: 'You said you would, and you DID.', art: 'badge_target', lines: [`<b>${esc(goalTitle(g))}</b>`], big: true });
  party.hidden = false; partyPage(); return true;
}
function partyPage() {
  const p = pages[0], last = pages.length === 1, b = p.badge;
  party.innerHTML = `<div><h1>${esc(p.h)}</h1><div class="scene"><canvas id="partyBuddy" style="aspect-ratio:180/130"></canvas><span class="say">${p.say}</span>${b || p.art ? `<img class="px drop" src="assets/${b ? 'badge_' + b.id : p.art}.png" alt="">` : ''}</div>
    ${p.xp ? `<div class="gain num">+${n0(p.xp)} XP</div>` : ''}${b ? `<div class="t${b.got}"><small style="font-size:20px;font-weight:800">${TIER_NAMES[b.got - 1]}</small> <span class="wallet">+${TIER_XP[b.got - 1]} XP</span></div>` : ''}${p.lines.map(l => `<p>${l}</p>`).join('')}<button class="btn go wide" data-a="partyNext">${last ? 'Nice!' : b ? 'What else?' : 'Next'}</button></div>`;
  party.scrollTop = 0; confetti(p.xp || p.big ? 46 : 18);
  const cv = $('#partyBuddy'); drawBuddy(cv, { level: calc().level, equipped: S().buddy.equipped, shift: 34 }, 130).then(() => hop(cv)).catch(() => {});
}

// ---------- pickers and forms ----------
function pickSheet() {
  sheet('Add exercise', `<label class="f" style="margin-bottom:10px"><input data-i="find" placeholder="Search" aria-label="Search exercises" autocomplete="off"></label><div class="chips" id="groups" style="margin:0 -18px 10px;padding:2px 18px"></div><div id="found"></div>`);
  ui.find = ''; ui.group = ''; found();
}
function found() {
  const used = {}; for (const w of calc().workouts) for (const it of w.items) used[it.ex] = (used[it.ex] || 0) + 1;
  const q = ui.find.toLowerCase(), all = [...EXERCISES, ...live(S().exercises)].filter(e => (!ui.group || e.group === ui.group) && q.split(' ').every(w => e.name.toLowerCase().includes(w))).sort((a, b) => (used[b.id] || 0) - (used[a.id] || 0));
  $('#groups', sheetEl).innerHTML = ['', ...GROUPS].map(g => `<button class="chip ${ui.group === g ? 'on' : ''}" data-a="group" data-id="${g}">${g || 'All'}</button>`).join('');
  $('#found', sheetEl).innerHTML = `${all.length ? `<div class="list">${all.map(e => `<button data-a="picked" data-id="${esc(e.id)}"><span class="grow"><b>${esc(e.name)}</b><br><span class="small dim">${esc(e.group)}</span></span></button>`).join('')}</div>` : ''}<button class="btn wide" style="margin-top:12px" data-a="newEx">Create ${q ? `"${esc(ui.find)}"` : 'a custom exercise'}</button>`;
}
function cardioSheet(id) {
  const x = id && S().cardio[id], last = calc().cardio[calc().cardio.length - 1], type = cardioType(ui.ctype || x?.type || last?.type), keep = ui.cvals || x || {};
  sheet(x ? 'Edit cardio' : 'Log cardio', `<div class="stack" data-form="cardio" data-id="${esc(id || '')}">${select('cType', 'Activity', CARDIO.map(c => [c.id, c.name]), type.id, 'data-i="ctype"')}${x || ui.fromRun || ui.backfill ? '' : '<button class="btn go wide" data-a="runStart">Start timer</button><p class="small dim" style="text-align:center">or log one you already did</p>'}<div class="two">${field('cMin', 'Minutes', keep.min, NUM + ' data-i="cend"')}${field('cDist', type.unit === 'mi' ? 'Distance (miles)' : type.unit === 'm' ? 'Distance (meters)' : 'Floors', keep.dist, NUM)}${field('cCal', 'Calories', keep.cal, INT)}${type.level ? field('cLevel', type.level + (type.levelUnit ? ` (${type.levelUnit})` : ''), keep.level, NUM) : ''}</div>${field('cAt', 'Finished at', typeof keep.at === 'string' ? keep.at : localISO(keep.at ? keep.at + num(keep.min) * 6e4 : Date.now()), 'type="datetime-local" data-i="cend"')}<p class="small dim" id="cStart" style="margin-top:-4px"></p><p class="small dim">Copy the numbers off the machine. Only minutes are needed.</p><p class="err" id="err"></p><button class="btn ${x || ui.fromRun || ui.backfill ? 'go' : ''} wide" data-a="cardioSave">Save</button>${x ? '<button class="btn wide bad" data-a="cardioDel">Delete</button>' : ''}</div>`);
  paintCardioStart();
}
// The form asks when he finished; the start is that minus the minutes, and the start is what gets stored
const cardioEnd = () => new Date(val('cAt')).getTime();
function paintCardioStart() {
  const el = $('#cStart'), end = cardioEnd(), m = num(val('cMin')), t = x => new Date(x).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  if (el) el.textContent = m && Number.isFinite(end) ? `Started at ${t(end - m * 6e4)} (${mins(m)} earlier)` : 'Start time is figured out from the minutes.';
}
function runLog() { const r = store.run; if (r.on) { r.acc = runMs(r); r.on = 0; r.end = Date.now(); store.setRun(r); render(); } ui.ctype = r.type; ui.fromRun = true; ui.backfill = false; ui.cvals = { min: Math.max(1, Math.round(r.acc / 6000) / 10), at: localISO(r.end || Date.now()) }; cardioSheet(''); }
function goalSheet(ex) {
  const type = ui.gtype || 'lift', tried = [...new Set(calc().workouts.flatMap(w => w.items.map(i => i.ex)))].map(i => exercise(S(), i)).filter(e => e.kind === 'w' || e.kind === 'pair');
  const list = (tried.length ? tried : EXERCISES.filter(e => e.kind === 'w')).slice(); if (ex && !list.some(e => e.id === ex)) list.push(exercise(S(), ex));
  const body = { lift: select('gEx', 'Exercise', list.map(e => [e.id, e.name]), ex) + `<div class="two">${field('gTarget', 'Weight (lb)', '', NUM)}${select('gReps', 'For how many reps', [8, 10, 12, 15].map(n => [n, n]), 10)}</div>`, distance: select('gTravel', 'How', [['foot', 'Walk or run (miles)'], ['row', 'Row (meters)'], ['ride', 'Ride (miles)']]) + field('gTarget', 'Distance', '', NUM), cardio: field('gTarget', 'Minutes of cardio', '', INT), workouts: field('gTarget', 'Number of workouts', '', INT) }[type];
  sheet('New goal', `<div class="stack">${select('gType', 'Goal type', [['lift', 'Lift a weight'], ['distance', 'Cover a distance'], ['cardio', 'Cardio minutes'], ['workouts', 'Finish workouts']], type, `data-i="gtype" data-ex="${esc(ex || '')}"`)}${body}${type === 'lift' ? '' : '<p class="small dim">Counting starts now.</p>'}<p class="err" id="err"></p><button class="btn go wide" data-a="goalSave">Set goal</button></div>`);
}
const daysOpts = [2, 3, 4, 5].map(n => [n, `${n} days a week`]);
function setTarget(days) { const wk = weekKey(Date.now()), t = (S().profile.targets || []).filter(x => x.from !== wk); return [...t, { from: t.length ? wk : '2000-01-03', days: +days }]; }
const modelGrid = () => { ui.model = ui.model || S().buddy.equipped.model || 'model_gorilla'; return `<div class="shop">${SHOP.filter(s => s.slot === 'model').map(s => `<button class="item model ${s.id === ui.model ? 'on' : ''}" data-a="pickModel" data-id="${s.id}">${face(s)}${s.name}</button>`).join('')}</div>`; };
function chooseModel() { sheet('Pick your character', `<div class="stack"><p class="dim">New characters are here! You keep your level and all your gear, and you can switch any time.</p>${modelGrid()}<button class="btn go wide" data-a="modelDone">That's the one</button></div>`); }
function welcome() { sheet('Welcome to Silverback', `<div class="stack"><p class="dim">Train, earn XP, and level up your trainer buddy.</p>${field('wName', 'Your first name', '', 'maxlength="20"')}${field('wBuddy', 'Name your buddy', 'Ace', 'maxlength="16"')}<p class="small dim" style="font-weight:600;margin-bottom:-4px">Pick your character. You can switch any time.</p>${modelGrid()}${select('wDays', 'How often do you want to train?', daysOpts, 3)}<p class="err" id="err"></p><button class="btn go wide" data-a="welcomeDone">Let's go</button><button class="btn wide" data-a="settings">Restore a backup</button></div>`, { locked: true }); }
function settings() {
  const p = S().profile, gh = store.gh, home = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  sheet('Settings', `<div class="stack">${home ? '' : '<p class="note" style="margin:0">Add this to the Home Screen first: tap Share, then Add to Home Screen. Open it from there before logging workouts, because Safari keeps its data separate.</p>'}
    ${p.name ? `${field('sName', 'Name', p.name, 'maxlength="20" data-i="set:name"')}<div class="two">${select('sDays', 'Weekly goal', daysOpts, calc().weekTarget, 'data-i="set:days"')}${select('sRest', 'Rest timer', [[0, 'Off'], [45, '45 sec'], [60, '1 min'], [90, '1.5 min'], [120, '2 min'], [180, '3 min']], p.rest, 'data-i="set:rest"')}</div>${select('sSound', 'Rest timer sound', [[1, 'On'], [0, 'Off']], p.sound ? 1 : 0, 'data-i="set:sound"')}` : ''}
    <h2 style="margin-bottom:0">Automatic backup</h2>${gh ? `<p id="syncText" class="dim">${esc(syncInfo()[1])}</p><p class="small dim">Saving to ${esc(gh.repo)}</p><div class="two"><button class="btn" data-a="syncNow">Back up now</button><button class="btn" data-a="ghOff">Disconnect</button></div>` : `<p class="small dim">Saves every workout to a private GitHub repo. Connecting also brings back anything already saved there.</p>${field('ghRepo', 'Private repo', '', 'placeholder="owner/repo-name" autocapitalize="off" autocorrect="off" spellcheck="false"')}${field('ghToken', 'Access key', '', 'type="password" placeholder="github_pat_..."')}<p class="err" id="err"></p><button class="btn go wide" data-a="ghOn">Connect</button>`}
    <h2 style="margin-bottom:0">Files</h2><div class="two"><button class="btn" data-a="fileOut">Save a copy</button><button class="btn" data-a="fileIn" data-id="backup">Restore a copy</button></div><button class="btn wide" data-a="fileIn" data-id="hevy">Import from Hevy</button></div>`);
}
const fileInput = Object.assign(document.createElement('input'), { type: 'file', hidden: true }); fileInput.id = 'file'; document.body.append(fileInput);
fileInput.onchange = async () => {
  const f = fileInput.files[0], mode = fileInput.mode; fileInput.value = ''; if (!f) return;
  try {
    const text = await f.text();
    if (mode === 'backup') { let j; try { j = JSON.parse(text); } catch { throw new Error('That file is not a workout backup'); } store.absorb(j); close(); toast('Backup restored'); if (!S().profile.name) welcome(); return; }
    const h = importHevy(text), fresh = Object.keys(h.workouts).filter(i => !S().workouts[i]).length, count = Object.keys(h.workouts).length;
    onYes = () => { for (const k of ['exercises', 'workouts', 'cardio', 'routines']) store.putAll(k, Object.values(h[k]).filter(r => !S()[k][r.id])); store.changed(); close(); toast('Hevy history added'); if (!S().profile.name) welcome(); };
    sheet('Import from Hevy', `<div class="stack"><p>Found <b>${count} workouts</b>, ${fresh} of them new, and ${Object.keys(h.cardio).length} cardio entries.</p><p class="dim">Your repeated workouts also become routines.${h.skipped ? ` ${h.skipped} empty rows will be skipped.` : ''}</p><button class="btn go wide" data-a="yes">Import</button></div>`);
  } catch (e) { toast(e.message); }
};

// ---------- actions ----------
const A = {
  close() { close(); if (!S().profile.name) welcome(); }, yes() { const f = onYes; onYes = null; close(); f?.(); },
  tab(d) { ui.past = null; ui.tab = d.id; ui.ex = null; ui.preview = null; ui.day = dayKey(Date.now()); render(); },
  day(d) { const k = addDays(ui.day, +d.n); if (k <= dayKey(Date.now())) { ui.day = k; render(); } },
  hop(d, el) { hop($('canvas', el)); }, seg(d) { ui.seg = d.id; render(); }, more() { ui.more = (ui.more || 40) + 100; render(); },
  ex(d) { ui.ex = d.id; render(); }, exBack() { ui.ex = null; render(); },
  settings, resume() { ui.workout = true; unlockAudio(); wake(); render(); }, minimize() { ui.workout = false; render(); },
  start(d) { if (!store.active) startWorkout(d.id); },
  editRoutine(d) { ui.routine = d.id ? structuredClone(S().routines[d.id]) : { name: '', items: [] }; render(); },
  routineCancel() { ui.routine = null; render(); },
  routineSave() { const r = ui.routine; if (!r.name.trim()) return toast('Give it a name'); if (!r.items.length) return toast('Add an exercise'); ui.routine = null; store.put('routines', { ...r, name: r.name.trim() }); toast('Routine saved'); },
  routineDel() { const id = ui.routine.id; confirmSheet('Delete this routine?', 'Workouts you already did with it stay in your history.', 'Delete', () => { ui.routine = null; store.remove('routines', id); }); },
  rUp(d) { const l = ui.routine.items, i = +d.n; if (i) [l[i - 1], l[i]] = [l[i], l[i - 1]]; render(); }, rDel(d) { ui.routine.items.splice(+d.n, 1); render(); },
  pick() { ui.swap = null; pickSheet(); }, group(d) { ui.group = d.id; found(); },
  picked(d) {
    close();
    if (ui.routine) ui.routine.items.push({ ex: d.id, sets: 3, reps: exercise(S(), d.id).kind === 'time' ? 30 : 12, w: '' });
    else if (store.active) { const it = newItem(d.id, { sets: 3, reps: exercise(S(), d.id).kind === 'time' ? 30 : 12 }); if (ui.swap != null) store.active.items[ui.swap] = it; else store.active.items.push(it); ui.swap = null; saveActive(); }
    render();
  },
  newEx() { sheet('New exercise', `<div class="stack">${field('nName', 'Name', ui.find, 'maxlength="50"')}${select('nGroup', 'Muscle group', GROUPS.map(g => [g, g]), ui.group || 'Other')}${select('nKind', 'How is it measured?', [['w', 'Weight and reps'], ['pair', 'Dumbbells, weight in each hand'], ['bw', 'Body weight'], ['assist', 'Assisted machine'], ['time', 'Time held']], 'w')}<p class="err" id="err"></p><button class="btn go wide" data-a="newExSave">Add</button></div>`); },
  newExSave() { const name = val('nName'); if (!name) return err('Give it a name'); const e = store.put('exercises', { id: 'x-' + uid(), name, group: val('nGroup'), kind: val('nKind') }); A.picked({ id: e.id }); },
  tick(d) {
    const a = store.active, it = a.items[d.n], s = it.sets[d.j], e = exercise(S(), it.ex), row = $(`#s${d.n}-${d.j}`);
    if (!s.done) {
      if (!num(s.r)) { $('[data-i$=":r"]', row).focus(); return toast(e.kind === 'time' ? 'How many seconds?' : 'How many reps?'); }
      if (!num(s.w) && (e.kind === 'w' || e.kind === 'pair')) { $('[data-i$=":w"]', row).focus(); return toast('How much weight?'); }
    }
    s.done = !s.done; a.lastAt = Date.now();
    // First time on a machine: carry the weight down to the sets that are still blank
    if (s.done && num(s.w)) it.sets.forEach((x, j) => { if (j > +d.j && !x.done && x.w === '') { x.w = s.w; const el = $(`#s${d.n}-${j} [data-i$=":w"]`); if (el) el.value = s.w; } });
    if (s.done && !a.editing && !a.past) { unlockAudio(); const rest = num(S().profile.rest); a.rest = rest && a.items.some(i => i.sets.some(x => !x.done)) ? Date.now() + rest * 1000 : 0; navigator.vibrate?.(15); }
    row.classList.toggle('done', s.done); row.classList.toggle('pop', s.done); $('.tick', row).setAttribute('aria-pressed', s.done);
    saveActive(); paintRest();
    if (s.done && !a.editing) cheerSet(a, it, s, e);
  },
  setAdd(d) { const l = store.active.items[d.n].sets, s = l[l.length - 1]; l.push({ w: s?.w || '', r: s?.r || '', done: false }); saveActive(); render(); },
  setDel(d) { const l = store.active.items[d.n].sets, rm = () => { l.splice(+d.j, 1); if (!l.length) store.active.items.splice(+d.n, 1); saveActive(); render(); }; confirmSheet(`Remove set ${+d.j + 1}?`, l[d.j].done ? 'This set is checked off.' : 'You can add it back any time.', 'Remove set', rm); },
  exMenu(d) { sheet(exercise(S(), store.active.items[d.n].ex).name, `<div class="stack"><button class="btn wide" data-a="exSwap" data-n="${d.n}">Swap for another exercise</button>${+d.n ? `<button class="btn wide" data-a="exUp" data-n="${d.n}">Move up</button>` : ''}<button class="btn wide bad" data-a="exDel" data-n="${d.n}">Remove from this workout</button></div>`); },
  exSwap(d) { pickSheet(); ui.swap = +d.n; }, exUp(d) { const l = store.active.items, i = +d.n; [l[i - 1], l[i]] = [l[i], l[i - 1]]; saveActive(); close(); render(); }, exDel(d) { store.active.items.splice(+d.n, 1); saveActive(); close(); render(); },
  rest(d) { const a = store.active; a.rest = +d.n ? a.rest + d.n * 1000 : 0; saveActive(); paintRest(); },
  discard() { const a = store.active, go = () => { store.setActive(null); ui.workout = false; lock?.release?.(); render(); }; a.editing ? go() : confirmSheet('Discard this workout?', 'Everything in it will be lost.', 'Discard', go); },
  finish() {
    const a = store.active, done = a.items.reduce((t, i) => t + i.sets.filter(s => s.done && num(s.r)).length, 0), all = a.items.reduce((t, i) => t + i.sets.length, 0);
    if (!done) return toast('Check off at least one set first');
    const end = a.editing ? a.end : a.past ? a.start + 45 * 60000 : Date.now() - a.lastAt > 18e5 ? a.lastAt : Date.now();
    sheet(a.editing ? 'Save changes' : 'Finish workout', `<div class="stack">${done < all ? `${a.editing || a.past ? '' : `<div class="nudge"><canvas id="nudge"></canvas><span><b>${all - done} ${all - done > 1 ? 'sets' : 'set'} left!</b><br>Finish for <b class="wallet">+${(all - done) * XP.set + (a.plan >= 6 && done < a.plan && all >= a.plan ? XP.finish : 0)} XP</b> more. You've got this.</span></div><button class="btn go wide" data-a="close">Keep going</button>`}<p class="small dim">Unchecked sets won't be saved.</p>` : `<p>All ${all} sets done.</p>`}${field('fName', 'Name', a.name, 'maxlength="40"')}${field('fMin', 'Minutes', Math.max(1, Math.round((end - a.start) / 60000)), INT)}${field('fWhen', 'Started', localISO(a.start), `type="datetime-local" max="${localISO(Date.now())}"`)}<p class="err" id="err"></p><button class="btn ${done < all && !a.editing && !a.past ? '' : 'go'} wide" data-a="finishSave">${done < all && !a.editing && !a.past ? 'Finish early' : 'Save workout'}</button></div>`);
    const cv = $('#nudge'); if (cv) drawBuddy(cv, { level: calc().level, equipped: S().buddy.equipped, portrait: true }).catch(() => {});
  },
  finishSave() {
    const a = store.active, before = calc(), len = Math.min(600, Math.max(1, num(val('fMin')))), when = val('fWhen'), start = when === localISO(a.start) ? a.start : new Date(when).getTime();
    if (!Number.isFinite(start) || start > Date.now()) return err('Pick a time that is not in the future');
    const items = a.items.map(i => ({ ex: i.ex, sets: i.sets.filter(s => s.done && num(s.r)).map(s => ({ w: num(s.w) || '', r: num(s.r) })) })).filter(i => i.sets.length);
    if (!items.length) { close(); return toast('Check off at least one set first'); }
    const w = store.put('workouts', { id: a.id, name: val('fName') || 'Workout', routineId: a.routineId, start, end: start + len * 60000, items, ...(a.plan && { plan: a.plan }) });
    if (store.storageError) { close(); return render(); } // keep the live copy if saving failed
    const edited = a.editing; store.setActive(null); ui.workout = false; ui.tab = 'today'; ui.day = dayKey(w.start); lock?.release?.(); close(); C = null;
    const p = calc().perWorkout[w.id], heavy = HEAVY.filter(h => h[0] <= p.volume).pop();
    if (edited || !celebrate(before, 'Workout done!', [`<b>${p.sets} sets</b> in ${mins(len)}${p.volume ? `, <b>${n0(p.volume)} lb</b> lifted` : ''}`, heavy && `That's like lifting <b>${heavy[1]}</b>.`, p.finished && 'You finished <b>every set</b>.', ...p.bumps.map(b => { const e = exercise(S(), b.ex); return `Bump up: <b>${esc(e.name)}</b> ${b.from} to ${b.to} lb`; }), ...p.bests.filter(b => !p.bumps.some(x => x.ex === b.ex)).map(b => `New best: <b>${esc(exercise(S(), b.ex).name)}</b> ${esc(setText(exercise(S(), b.ex).kind, b.set))}`)].filter(Boolean))) toast('Workout saved');
    render();
  },
  partyNext() { pages.shift(); if (pages.length) return partyPage(); party.hidden = true; party.innerHTML = ''; render(); },
  shuffle() { const eq = { ...S().buddy.equipped }; for (const slot of Object.keys(SLOTS)) { if (slot === 'model') continue; const l = SHOP.filter(s => s.slot === slot && owned(s.id)), skip = !['bg', 'emote'].includes(slot) && Math.random() < .25; if (!l.length || skip) delete eq[slot]; else eq[slot] = pickOne(l).id; } ui.preview = null; store.patch('buddy', { equipped: eq }); setTimeout(() => hop($('#buddy')), 120); },
  lookSave(d) { const looks = [...(S().buddy.looks || [])]; looks[+d.n] = { ...S().buddy.equipped }; store.patch('buddy', { looks: Array.from(looks, l => l || null) }); toast('Look saved'); },
  lookWear(d) { const l = S().buddy.looks[+d.n]; store.patch('buddy', { equipped: Object.fromEntries(Object.entries(l).filter(([, id]) => owned(id))) }); },
  pickModel(d) { for (const b of sheetEl.querySelectorAll('[data-a=pickModel]')) b.classList.toggle('on', b.dataset.id === d.id); ui.model = d.id; },
  modelDone() { const m = ui.model || 'model_gorilla'; close(); store.patch('buddy', { equipped: { ...S().buddy.equipped, model: m } }); ui.tab = 'buddy'; render(); },
  xpHelp() { sheet('How to earn XP', `<div class="list">${[['Any day you train', XP.day], ['Weights and cardio on the same day', XP.second], ['Every set you finish', XP.set], ['Every minute of lifting', XP.liftMin], ['Cardio, first 10 minutes', '3 a min'], ['Cardio, next 10 minutes', '4 a min'], ['Cardio after 20 minutes', '5 a min'], ['Bump up the weight on a machine', XP.bump], ['Beat your all-time best', XP.best], ['Finish every set in a routine', XP.finish], ['Hit your weekly goal', XP.week], ['Reach a goal you set (once a week)', XP.goal], ['Earn a badge', '50 to 500']].map(([t, x]) => `<div><span class="grow">${t}</span><b class="wallet num">+${x}</b></div>`).join('')}</div><p class="small dim" style="margin-top:12px">A bump counts when you do at least 5 reps with more weight than last time.</p>`); },
  runStart() { ui.ctype = null; const type = val('cType'); close(); store.setRun({ type, acc: 0, on: Date.now(), at: Date.now() }); ui.run = true; unlockAudio(); wake(); render(); },
  runOpen() { ui.run = true; unlockAudio(); wake(); render(); }, runMin() { ui.run = false; render(); },
  runPause() { const r = store.run; if (r.on) { r.acc = runMs(r); r.on = 0; r.end = Date.now(); } else r.on = Date.now(); store.setRun(r); wake(); render(); },
  runDone() { const r = store.run, m = runMs(r) / 60000; if (m < 1) return toast('Give it at least a minute!'); const next = STOPS.find(x => x > m); if (next && next - m <= 3) return confirmSheet(`Only ${Math.ceil(next - m)} more to hit ${next} minutes`, `You have earned ${runXp(m)} XP. Hang on and make it ${runXp(next)}?`, 'Finish now', runLog, true, 'Keep going'); runLog(); },
  runDrop() { confirmSheet('Cancel this cardio?', 'The time will not be saved.', 'Cancel cardio', () => { store.setRun(null); ui.run = false; lock?.release?.(); render(); }); },
  workout(d) { const w = S().workouts[d.id], p = calc().perWorkout[d.id]; sheet(w.name, `<p class="dim num" style="margin-bottom:12px">${dayName(dayKey(w.start))}, ${mins(workoutMinutes(w))}, ${n0(p.volume)} lb</p><div class="stack">${w.items.map(i => { const e = exercise(S(), i.ex); return `<div><b>${esc(e.name)}</b>${p.bumps.some(b => b.ex === i.ex) ? ' <span class="small" style="color:var(--lime);font-weight:700">Bump up</span>' : ''}${p.bests.some(b => b.ex === i.ex) ? ' <span class="small" style="color:var(--gold);font-weight:700">New best</span>' : ''}<br><span class="dim num">${i.sets.map(s => esc(setText(e.kind, s))).join(', ')}</span></div>`; }).join('')}<div class="two" style="margin-top:8px"><button class="btn" data-a="workoutEdit" data-id="${esc(d.id)}" ${store.active ? 'disabled' : ''}>Edit</button><button class="btn bad" data-a="workoutDel" data-id="${esc(d.id)}">Delete</button></div></div>`); },
  workoutEdit(d) { const w = structuredClone(S().workouts[d.id]); w.items.forEach(i => i.sets.forEach(s => { s.done = true; })); store.setActive({ ...w, editing: true, lastAt: w.end }); ui.workout = true; ui.ex = null; close(); render(); },
  workoutDel(d) { confirmSheet('Delete this workout?', 'Its XP and records go away too.', 'Delete', () => store.remove('workouts', d.id)); },
  cardio(d) { if (!d.id && store.run) return A.runOpen(); const day = store.active?.past || d.day; ui.ctype = null; ui.backfill = !d.id && !!day; ui.cvals = !d.id && day ? { at: localISO(atFive(day)) } : null; ui.fromRun = false; cardioSheet(d.id); },
  pastWorkout(d) { if (store.active) return toast('Finish the workout you have open first'); ui.past = d.day; ui.tab = 'train'; render(); }, pastOff() { ui.past = null; render(); },
  cardioSave(d, el) {
    const id = el.closest('[data-form]').dataset.id, old = id && S().cardio[id], end = cardioEnd(), at = end - num(val('cMin')) * 6e4, before = calc();
    if (!num(val('cMin'))) return err('How many minutes?'); if (num(val('cMin')) > 600) return err('That is more than 10 hours. Check the minutes.'); if (!Number.isFinite(end) || end > Date.now() + 6e4) return err('Pick a time that is not in the future');
    const type = cardioType(val('cType')); if (type.travel !== 'row' && type.unit === 'mi' && num(val('cDist')) > 200) return err('Distance is in miles. Check that number.');
    store.put('cardio', { ...old, ...(id && { id }), type: type.id, at, min: num(val('cMin')), dist: num(val('cDist')) || '', cal: num(val('cCal')) || '', level: num(val('cLevel')) || '', during: old ? old.during || null : store.active && !store.active.editing && !store.active.past && at >= store.active.start - 12e4 ? store.active.id : null });
    if (ui.fromRun) { ui.fromRun = false; store.setRun(null); ui.run = false; lock?.release?.(); if (store.active) wake(); }
    if (!id && store.active && !store.active.editing && !store.active.past && at >= store.active.start - 12e4) { store.active.lastAt = Math.max(store.active.lastAt, Math.min(Date.now(), at + num(val('cMin')) * 6e4)); saveActive(); }
    close(); C = null; if (id || store.active || !celebrate(before, 'Cardio done!', [`<b>${type.name}</b> for ${mins(num(val('cMin')) || calc().cardio.find(x => x.at === at)?.min || 0)}`])) toast('Cardio saved'); render();
  },
  cardioDel(d, el) { const id = el.closest('[data-form]').dataset.id; confirmSheet('Delete this cardio?', 'This cannot be undone.', 'Delete', () => store.remove('cardio', id)); },
  weigh(d) { const w = d.id && S().weights[d.id]; sheet(w ? 'Edit weight' : 'Log weight', `<div class="stack">${field('wLb', 'Weight (lb)', w?.lb, NUM)}${field('wDay', 'Day', w ? dayKey(w.at) : d.day || dayKey(Date.now()), `type="date" max="${dayKey(Date.now())}"`)}<p class="err" id="err"></p><button class="btn go wide" data-a="weighSave" data-id="${esc(d.id || '')}">Save</button>${w ? `<button class="btn wide bad" data-a="weighDel" data-id="${esc(d.id)}">Delete</button>` : ''}</div>`); if (!w) $('#wLb', sheetEl).focus(); },
  weighSave(d) { const lb = num(val('wLb')); if (lb < 40 || lb > 600) return err('Check that number'); if (!val('wDay') || val('wDay') > dayKey(Date.now())) return err('Pick today or earlier'); store.put('weights', { ...(d.id && { id: d.id }), lb, at: keyDate(val('wDay')).getTime() }); close(); toast('Weight saved'); },
  weighDel(d) { store.remove('weights', d.id); close(); },
  goal(d) { ui.gtype = 'lift'; goalSheet(d.ex); },
  goalSave() {
    const type = val('gType'), target = num(val('gTarget')); if (!target) return err('Enter a number');
    const g = { id: uid(), type, target, createdAt: Date.now(), ...(type === 'lift' && { ex: val('gEx'), reps: +val('gReps') }), ...(type === 'distance' && { travel: val('gTravel') }) };
    if (type === 'lift' && compute({ ...S(), goals: { g } }).goals[0].doneAt) return err('You already did that one. Aim higher!');
    store.put('goals', g); close(); ui.tab = 'progress'; ui.seg = 'goals'; ui.ex = null; toast('Goal set'); render();
  },
  goalView(d) { const g = calc().goals.find(x => x.id === d.id); sheet(goalTitle(g), `<div class="stack"><p class="dim">${g.doneAt ? `Reached ${shortDate(g.doneAt)}.` : `${n1(g.value)} of ${n0(g.target)} so far.`}</p>${bar(g.value, g.target)}<button class="btn wide ${g.doneAt ? '' : 'bad'}" data-a="goalDel" data-id="${esc(d.id)}">${g.doneAt ? 'Clear from list' : 'Delete goal'}</button></div>`); },
  goalDel(d) { const g = calc().goals.find(x => x.id === d.id); close(); g.doneAt ? store.put('goals', { ...S().goals[d.id], hidden: true }) : store.remove('goals', d.id); },
  badge(d) { const b = calc().badges.find(x => x.id === d.id); sheet(b.name, `<div class="stack"><div class="list">${b.tiers.map((n, i) => `<div><span class="grow"><b>${TIER_NAMES[i]}</b><br><span class="small dim">${b.text(n)}</span></span>${i < b.got ? `<span style="color:var(--lime)">${I('check')}</span>` : `<span class="small wallet">+${TIER_XP[i]} XP</span>`}</div>`).join('')}</div>${b.next ? `<p class="dim num">${n1(b.value)} of ${n0(b.next)}</p>${bar(b.value, b.next)}` : ''}</div>`); },
  slot(d) { ui.slot = d.id; ui.preview = null; render(); },
  item(d) { const s = SHOP.find(x => x.id === d.id), eq = { ...S().buddy.equipped }, show = () => s.slot === 'emote' && setTimeout(() => hop($('#buddy'), s.id), 150); show(); if (!owned(s.id)) { ui.preview = { [s.slot]: s.id }; return render(); } ui.preview = null; if (eq[s.slot] === s.id && s.slot !== 'model') delete eq[s.slot]; else eq[s.slot] = s.id; store.patch('buddy', { equipped: eq }); },
  buy(d) { const s = SHOP.find(x => x.id === d.id), c = calc(); if (owned(s.id) || c.wallet < s.cost || c.level < s.level) return; ui.preview = null; store.put('purchases', { id: s.id, cost: s.cost, at: Date.now() }); store.patch('buddy', { equipped: { ...S().buddy.equipped, [s.slot]: s.id } }); C = null; if (!celebrate(c, `${s.name} unlocked!`, ['Looking sharp.'])) toast(`${s.name} is yours!`); render(); setTimeout(() => hop($('#buddy')), 60); },
  rename() { sheet('Rename buddy', `<div class="stack">${field('bName', 'Name', S().buddy.name, 'maxlength="16"')}<button class="btn go wide" data-a="renameSave">Save</button></div>`); }, renameSave() { const n = val('bName'); if (n) store.patch('buddy', { name: n }); close(); },
  welcomeDone() { const n = val('wName'); if (!n) return err('What should we call you?'); const b = val('wBuddy') || 'Ace', t = setTarget(val('wDays')); close(); store.patch('profile', { name: n, targets: t }); store.patch('buddy', { name: b, equipped: { ...S().buddy.equipped, model: ui.model } }); },
  async ghOn(d, el) { el.disabled = true; el.textContent = 'Connecting...'; try { await store.connect(val('ghRepo'), val('ghToken')); close(); toast('Backup is on'); render(); if (!S().profile.name) welcome(); } catch (e) { if (!el.isConnected) return; err(e instanceof TypeError ? 'No internet connection' : e.message); el.disabled = false; el.textContent = 'Connect'; } },
  ghOff() { confirmSheet('Turn off backup?', 'Workouts will only be saved on this phone. What is already on GitHub stays there.', 'Turn off', () => { store.disconnect(); render(); }); },
  async syncNow(d, el) { el.disabled = true; await store.push(); el.disabled = false; toast(syncInfo()[1]); },
  async fileOut() { const f = new File([JSON.stringify(S())], `silverback-${dayKey(Date.now())}.json`, { type: 'application/json' }); try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  fileIn(d) { fileInput.mode = d.id; fileInput.accept = d.id === 'hevy' ? '.csv,text/csv,text/plain' : '.json,application/json'; fileInput.click(); },
};
function err(m) { const e = $('#err', sheetEl); if (e) e.textContent = m; else toast(m); }
document.addEventListener('click', ev => {
  if (ev.target === sheetEl && !sheetEl.locked) return A.close();
  const el = ev.target.closest('[data-a]'); if (el && !el.disabled) A[el.dataset.a]?.(el.dataset, el);
});
document.addEventListener('input', ev => {
  const el = ev.target, [k, a, b, c] = (el.dataset.i || '').split(':');
  if (k === 's') { const it = store.active.items[a], s = it.sets[b], kind = exercise(S(), it.ex).kind; s[c] = el.value.replace(',', '.');
    if (s.done && (!num(s.r) || (!num(s.w) && (kind === 'w' || kind === 'pair')))) { s.done = false; el.closest('.set').classList.remove('done'); $('.tick', el.closest('.set')).setAttribute('aria-pressed', false); }
    saveActive(); }
  if (k === 'r') ui.routine.items[a][b] = el.value.replace(',', '.');
  if (k === 'cend') paintCardioStart();
  if (k === 'rname') ui.routine.name = el.value;
  if (k === 'find') { ui.find = el.value; found(); }
});
document.addEventListener('change', ev => {
  const el = ev.target, [k, a] = (el.dataset.i || '').split(':');
  if (k === 'ctype') { ui.ctype = el.value; ui.cvals = { min: val('cMin'), dist: val('cDist'), cal: val('cCal'), level: val('cLevel'), at: val('cAt') }; cardioSheet(el.closest('[data-form]').dataset.id); }
  if (k === 'gtype') { ui.gtype = el.value; goalSheet(el.dataset.ex); }
  if (k === 'set') { if (a === 'name' && !el.value.trim()) return; store.patch('profile', a === 'days' ? { targets: setTarget(el.value) } : { [a]: a === 'name' ? el.value.trim() : a === 'sound' ? el.value === '1' : +el.value }); }
});
document.addEventListener('focusin', ev => { if (ev.target.matches('.set input, .ex input')) setTimeout(() => { try { ev.target.select(); } catch { /* gone */ } }, 0); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !sheetEl.hidden && !sheetEl.locked) close(); if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.target.blur(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; C = null; if (store.active || store.run) wake(); if (store.gh && (store.sync.dirty || store.sync.status === 'error')) store.push(); if (sheetEl.hidden && !isTyping()) { if (!ui.workout && !ui.routine) ui.day = dayKey(Date.now()); render(); } });
addEventListener('online', () => { if (store.gh && store.sync.dirty) store.push(); });

bindCharts(document);
store.load(); ui.workout = !!store.active;
render(); if (!S().profile.name) welcome(); else if (!S().buddy.equipped.model && !store.active) chooseModel();
if (store.gh) store.queue(1500);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const had = navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // A new version finished downloading: switch to it now unless he is in the middle of something
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !ui.workout && !ui.run && !ui.routine && sheetEl.hidden && party.hidden) location.reload(); });
}
