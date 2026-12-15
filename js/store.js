// Phone storage first (instant, offline), then a private GitHub repo as the safety copy.
import { STARTER_ROUTINES, OLD_SAMPLES } from './data.js';

const KEY = 'wt.data', ACTIVE = 'wt.active', GH = 'wt.gh', SYNC = 'wt.sync', RUN = 'wt.run';
export const COLLECTIONS = ['routines', 'exercises', 'workouts', 'cardio', 'weights', 'goals', 'purchases'];
const SINGLES = ['profile', 'buddy'];
export const FILE = 'data.json';

export function blank() {
  const s = { v: 1, profile: { name: '', rest: 90, sound: true, targets: [], updatedAt: 0 }, buddy: { name: '', equipped: {}, updatedAt: 0 } };
  for (const c of COLLECTIONS) s[c] = {};
  for (const r of STARTER_ROUTINES) s.routines[r.id] = structuredClone(r);
  return s;
}
export function normalize(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.v === undefined) throw new Error('That is not a workout backup');
  if (raw.v > 1) throw new Error('This backup is from a newer version of the app. Close and reopen the app to update it.');
  const base = blank(), s = { ...base, ...raw };
  for (const k of SINGLES) s[k] = { ...base[k], ...raw[k] };
  if (!s.buddy.equipped || typeof s.buddy.equipped !== 'object') s.buddy.equipped = {};
  for (const c of COLLECTIONS) {
    if (raw[c] !== undefined && (raw[c] === null || typeof raw[c] !== 'object' || Array.isArray(raw[c]))) throw new Error('This backup looks damaged');
    for (const r of Object.values(raw[c] || {})) {
      const ok = r && typeof r === 'object' && (r.deleted || !['workouts', 'routines'].includes(c) || (Array.isArray(r.items) && (c === 'routines' || r.items.every(i => Array.isArray(i?.sets)))));
      if (!ok) throw new Error('This backup looks damaged');
    }
    s[c] = { ...base[c], ...raw[c] };
  }
  for (const id of OLD_SAMPLES) if (s.routines[id]?.updatedAt === 1) delete s.routines[id];
  return s;
}
const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v;
export const canonical = v => JSON.stringify(sorted(v));
const newer = (a, b) => {
  if (!a) return b; if (!b) return a;
  const x = a.updatedAt || 0, y = b.updatedAt || 0;
  return x !== y ? (x > y ? a : b) : (canonical(a) >= canonical(b) ? a : b);
};
// Record-by-record, newest edit wins. Deletes are kept as markers so they don't come back.
export function merge(a, b) {
  const out = { ...b, ...a, v: 1 };
  for (const k of SINGLES) out[k] = newer(a[k], b[k]);
  for (const c of COLLECTIONS) {
    out[c] = {};
    for (const id of new Set([...Object.keys(a[c]), ...Object.keys(b[c])])) out[c][id] = newer(a[c][id], b[c][id]);
  }
  return out;
}

// Always later than the record it replaces, even if the phone's clock was moved back
const stamp = old => Math.max(Date.now(), (old?.updatedAt || 0) + 1);
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const store = {
  state: blank(), active: null, run: null, rev: 0, storageError: '', listeners: new Set(),
  sync: { status: 'off', at: 0, error: '', dirty: false },

  load() {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      try { this.state = normalize(JSON.parse(raw)); }
      catch (e) { try { if (!Object.keys(localStorage).some(k => localStorage.getItem(k) === raw && k !== KEY)) localStorage.setItem('wt.damaged.' + Date.now(), raw); } catch { /* storage full: the original is still there until the next save */ } this.storageError = 'Saved data could not be read. A copy was kept. Restore from your backup in Settings.'; }
    }
    this.active = read(ACTIVE); this.run = read(RUN);
    Object.assign(this.sync, read(SYNC) || {});
    this.sync.status = this.gh ? (this.sync.dirty ? 'waiting' : 'ok') : 'off';
    navigator.storage?.persist?.().catch(() => {});
  },
  on(fn) { this.listeners.add(fn); },
  emit(what) { for (const f of this.listeners) f(what); },
  write() {
    try { localStorage.setItem(KEY, JSON.stringify(this.state)); this.storageError = ''; }
    catch { this.storageError = 'This phone is out of storage space, so the last change was not saved.'; }
  },
  changed() {
    this.rev++; this.sync.dirty = true; this.write(); this.saveSync();
    if (this.gh) { this.sync.status = 'waiting'; this.queue(); }
    this.emit('data');
  },
  put(coll, rec) { const id = rec.id || uid(), r = { ...rec, id, updatedAt: stamp(this.state[coll][id]) }; this.state[coll][r.id] = r; this.changed(); return r; },
  // Imports get the oldest possible stamp, so real edits and deletes in a backup always beat them
  putAll(coll, recs) { for (const r of recs) this.state[coll][r.id] = { ...r, updatedAt: 1 }; },
  remove(coll, id) { this.state[coll][id] = { id, deleted: true, updatedAt: stamp(this.state[coll][id]) }; this.changed(); },
  patch(single, fields) { this.state[single] = { ...this.state[single], ...fields, updatedAt: stamp(this.state[single]) }; this.changed(); },
  setRun(r) { this.run = r; try { r ? localStorage.setItem(RUN, JSON.stringify(r)) : localStorage.removeItem(RUN); } catch { /* the clock keeps running on screen */ } },
  // On a fresh phone, the name and buddy just typed into the welcome screen must lose to the saved ones
  yieldTo(saved) { for (const k of SINGLES) if (saved[k].updatedAt) this.state[k] = { ...this.state[k], updatedAt: 0 }; },
  setActive(a) {
    this.active = a;
    try { a ? localStorage.setItem(ACTIVE, JSON.stringify(a)) : localStorage.removeItem(ACTIVE); }
    catch { this.storageError = 'This phone is out of storage space, so the last change was not saved.'; }
  },
  absorb(other) { const o = normalize(other); if (![...Object.values(this.state.workouts), ...Object.values(this.state.cardio)].some(r => !r.deleted)) this.yieldTo(o); this.state = merge(this.state, o); this.changed(); },

  get gh() { return read(GH); },
  saveSync() { try { localStorage.setItem(SYNC, JSON.stringify({ at: this.sync.at, dirty: this.sync.dirty })); } catch { /* write() reports it */ } },

  async api(path, opts = {}, gh = this.gh) {
    const res = await fetch(`https://api.github.com/repos/${gh.repo}${path}`, {
      cache: 'no-store', ...opts,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${gh.token}`, ...opts.headers },
    });
    return res;
  },
  async connect(repo, token) {
    repo = repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/\.git$|\/$/g, '');
    token = token.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('The repo should look like owner/name');
    const gh = { repo, token };
    const res = await this.api('', {}, gh);
    if (res.status === 401) throw new Error('GitHub did not accept that key');
    if (!res.ok) throw new Error('That key cannot see that repo');
    if (!(await res.json()).private) throw new Error('That repo is public. Use a private one so this data stays private.');
    localStorage.setItem(GH, JSON.stringify(gh));
    this.sync.dirty = true;
    await this.push();
    if (this.sync.status === 'error' || !this.sync.at) { const m = this.sync.error; this.disconnect(); throw new Error(m); }
  },
  disconnect() { localStorage.removeItem(GH); this.sync.status = 'off'; this.emit('sync'); },

  queue(ms = 3000) { clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), ms); },
  push() { return this.running ||= this.doPush().finally(() => { this.running = null; if (this.gh && this.sync.status === 'again') this.queue(500); }); },
  async doPush() {
    if (!this.gh) return;
    this.sync.status = 'busy'; this.emit('sync');
    try {
      for (let attempt = 0; ; attempt++) {
        const meta = await this.api(`/contents/${FILE}`);
        let sha, remote = null;
        if (meta.ok) {
          const info = await meta.json(); sha = info.sha;
          const raw = await this.api(`/git/blobs/${sha}`, { headers: { Accept: 'application/vnd.github.raw+json' } });
          if (!raw.ok) throw new Error('Could not read the backup');
          let parsed; try { parsed = JSON.parse(await raw.text()); } catch { throw new Error('The backup file is damaged. Nothing was overwritten.'); }
          remote = normalize(parsed);
        } else if (meta.status !== 404) throw new Error(meta.status === 401 ? 'The GitHub key has expired or was removed' : `GitHub error ${meta.status}`);
        const rev = this.rev;
        if (remote) {
          if (!this.sync.at) this.yieldTo(remote);
          const merged = merge(this.state, remote);
          if (canonical(merged) !== canonical(this.state)) { this.state = merged; this.write(); this.emit('data'); }
        }
        if (!remote || canonical(remote) !== canonical(this.state)) {
          const bytes = new TextEncoder().encode(JSON.stringify(sorted(this.state), null, 1));
          let bin = ''; for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
          const put = await this.api(`/contents/${FILE}`, { method: 'PUT', body: JSON.stringify({ message: `Workout backup ${new Date().toISOString().slice(0, 16)}`, content: btoa(bin), ...(sha && { sha }) }) });
          if ((put.status === 409 || put.status === 422) && attempt < 2) continue;
          if (!put.ok) throw new Error(put.status === 403 || put.status === 404 ? 'The GitHub key needs "Contents: read and write" access' : `GitHub error ${put.status}`);
        }
        this.sync.at = Date.now(); this.sync.error = '';
        this.sync.dirty = rev !== this.rev;
        this.sync.status = this.sync.dirty ? 'again' : 'ok';
        break;
      }
    } catch (e) {
      const offline = e instanceof TypeError;
      this.sync.status = offline ? 'waiting' : 'error';
      this.sync.error = offline ? 'No internet. It will back up later.' : e.message;
    }
    if (!this.gh) this.sync.status = 'off';
    this.saveSync(); this.emit('sync');
  },
};
