// Draws the trainer buddy: backdrop, pet, aura, back gear, body, gear. Everything is layered,
// so any item works on any character at any stage.
import { SHOP, STAGES } from './data.js';

const Q = 4; // canvas pixels per sprite pixel
const TALL = [58, 82, 92]; // on-screen height per stage, whatever size the sprite was drawn at
// Per stage: [w, h, head centre x, head width, eyes x, eyes y, neck x, neck y, right hand x, right hand y]
const BODY = {
  gorilla: [[41, 56, 21, 24, 24, 15, 21, 26, 36, 47], [53, 82, 28, 21, 30, 13, 28, 23, 48, 60], [72, 90, 37, 24, 41, 16, 38, 27, 64, 70]],
  wolf: [[40, 63, 20, 28, 24, 17, 21, 29, 36, 51], [51, 104, 27, 26, 31, 17, 28, 29, 46, 69], [73, 114, 38, 28, 43, 17, 41, 30, 66, 80]],
  shark: [[44, 62, 24, 29, 27, 18, 25, 31, 40, 48], [54, 91, 30, 27, 33, 10, 31, 27, 50, 64], [79, 100, 42, 31, 46, 10, 42, 28, 69, 76]],
  robot: [[50, 71, 27, 33, 31, 17, 28, 31, 45, 57], [59, 102, 31, 27, 36, 16, 32, 28, 54, 73], [91, 112, 48, 31, 53, 17, 51, 32, 80, 88]],
  skeleton: [[42, 62, 21, 30, 26, 16, 23, 29, 38, 50], [54, 93, 28, 27, 32, 15, 30, 29, 49, 66], [74, 102, 40, 28, 43, 15, 42, 31, 67, 78]],
  ninja: [[47, 67, 24, 30, 28, 18, 25, 32, 42, 55], [61, 101, 32, 27, 37, 17, 35, 31, 56, 73], [84, 111, 44, 29, 49, 18, 48, 34, 75, 86]],
};
// Per stage: [skull left, skull right, skull top, brow y]. Hats and glasses are sized to this, not to a guess.
const HEAD = {
  gorilla: [[9, 32, 1, 11], [18, 37, 1, 10], [26, 48, 1, 12]], wolf: [[7, 33, 4, 12], [15, 38, 6, 13], [27, 50, 6, 13]], shark: [[9, 37, 4, 12], [18, 43, 1, 7], [27, 57, 2, 7]],
  robot: [[11, 42, 0, 10], [19, 44, 0, 10], [35, 62, 0, 11]], skeleton: [[6, 36, 0, 11], [14, 40, 0, 10], [26, 51, 0, 10]], ninja: [[9, 38, 0, 14], [18, 44, 0, 13], [29, 57, 0, 14]],
};
// rim = the two columns of the item that touch the sides of the skull (or, for glasses, the edges of the frame)
// at = the row of the item that lands on the brow, eyes or top of the skull (to), g = spare width, arm = colour of the glasses' side arm
const WEAR = {
  hat_sweatband: { rim: [1, 44], at: 13, sy: .85 }, hat_cap: { rim: [1, 40], at: 28 }, hat_beanie: { rim: [2, 42], at: 30 }, hat_viking: { rim: [9, 50], at: 41 }, hat_crown: { rim: [4, 41], at: 26 }, hat_ice: { rim: [5, 50], at: 39 },
  hat_ninja: { rim: [1, 40], at: 25, to: 'eye', g: 1 }, hat_wizard: { rim: [16, 49], at: 36 }, hat_snapback: { rim: [5, 48], at: 29 }, hat_samurai: { rim: [10, 47], at: 37 }, hat_pirate: { rim: [13, 51], at: 23 },
  hat_mohawk: { rim: [13, 46], at: 28, to: 'top', y: 1 }, hat_knight: { rim: [1, 37], at: 39, to: 'eye', g: 1 }, hat_tophat: { rim: [11, 46], at: 45 }, hat_headset: { rim: [7, 48], at: 37, to: 'eye', split: 2 }, hat_halo: { rim: [4, 47], at: 26, to: 'top', y: -3 },
  eyes_shades: { rim: [0, 56], at: 8, arm: '#23262e' }, eyes_goggles: { rim: [0, 58], at: 14, arm: '#23262e', t: 4 }, eyes_visor: { rim: [0, 45], at: 8, arm: '#2b2f38', t: 5 }, eyes_3d: { rim: [0, 56], at: 8, arm: '#c9d2dc' }, eyes_star: { rim: [0, 58], at: 14, arm: '#d99a1c' },
  eyes_pixel: { rim: [0, 56], at: 6, arm: '#000' }, eyes_steampunk: { rim: [0, 48], at: 11, arm: '#2b2320', t: 4 }, eyes_flame: { rim: [0, 55], at: 22, arm: '#23262e' }, eyes_patch: { rim: [0, 52], at: 14, full: true },
};
// k = width as a multiple of head width, h = width as a multiple of body height, b = multiple of body width
// (ax, ay) = the point on the item that lands on its anchor, y = nudge in head widths, sy = squash
const FIT = {
  hat_astro: { k: 2, ay: .52, y: .04 }, hat_laurel: { k: 2.3, ay: .55, y: .09, behind: true },
  // the top of each of these goes behind the jaw, which is drawn again on top
  neck_chain: { k: .98, ay: .2 }, neck_medal: { k: .8, ay: .16 }, neck_whistle: { k: .72, ay: .16 }, neck_bandana: { k: 1.15, ay: .42 }, neck_diamond: { k: .86, ay: .16 }, neck_phones: { k: 1.14, ay: .64, skip: 23 },
  // held behind the fist, leaning away from the body. turn is in turns, about the grip
  hand_dumbbell: { h: .42, ax: .44, ay: .47 }, hand_shaker: { h: .2, ay: .42, turn: .03 }, hand_trophy: { h: .36, ay: .72, turn: .1 }, hand_ball: { h: .3, ax: .3, ay: .55 }, hand_kettlebell: { h: .26, ay: .08 }, hand_glove: { h: .2, ax: .55, ay: .4, turn: .5, front: true },
  hand_guitar: { h: .3, ax: .47, ay: .32, turn: -.07 }, hand_laser: { h: .115, ay: .9, turn: .08 }, hand_hammer: { h: .4, ay: .72, turn: .1 }, hand_staff: { h: .22, ay: .6, turn: .06 }, hand_bolt: { h: .27, ax: .4, ay: .68, turn: .07 },
  back_cape: { b: 1.3, ay: .02, fit: true }, back_angel: { b: 2, ay: .4 }, back_dragon: { b: 2, ay: .4 }, back_jetpack: { b: 1.55, ay: .42 }, back_energy: { b: 2.1, ay: .5 }, back_shell: { b: 1.35, ay: .3 },
  back_swords: { b: 1.5, ay: .4 }, back_phoenix: { b: 2.1, ay: .42 }, back_boombox: { b: 1.5, ay: .42 },
};
// n particles; v = how fast they rise (negative falls); orbit = circle the buddy instead
const AURA = {
  aura_bubbles: { n: 14, v: .16, c: ['#7dd3fc', '#bae6fd'], s: 4, ring: true }, aura_snow: { n: 26, v: -.14, c: ['#fff', '#cfe8ff'], s: 2 }, aura_embers: { n: 26, v: .34, c: ['#fb923c', '#fde047', '#ef4444'], s: 2.5 },
  aura_toxic: { n: 20, v: .22, c: ['#a3e635', '#22c55e'], s: 3 }, aura_confetti: { n: 26, v: -.25, c: ['#f472b6', '#60a5fa', '#fde047', '#4ade80'], s: 2.5 }, aura_shadow: { n: 24, v: .2, c: ['#581c87', '#1e1033', '#7e22ce'], s: 6 },
  aura_stars: { n: 12, orbit: .12, c: ['#fde047', '#fff'], s: 3, plus: true }, aura_storm: { n: 10, v: .3, c: ['#67e8f9'], s: 1.5, bolts: '#a5f3fc' }, aura_galaxy: { n: 30, orbit: .2, c: ['#c084fc', '#60a5fa', '#f0abfc', '#fff'], s: 2.5 },
  aura_inferno: { n: 46, v: .55, c: ['#ef4444', '#f97316', '#fde047'], s: 5, bolts: '#fdba74' },
};
const wave = (t, n) => Math.sin(t * Math.PI * 2 * n), jump = (t, n = 1) => Math.abs(Math.sin(t * Math.PI * n));
// t runs 0 to 1. x, y in body heights, r in turns, sx/sy scale, k lean
const EMOTE = {
  emote_hop: { ms: 900, f: t => ({ y: jump(t, 2) * .17 }) }, emote_flex: { ms: 1500, f: t => { const p = jump(t, 3); return { sx: 1 + p * .14, sy: 1 + p * .05 }; } },
  emote_step: { ms: 2400, f: t => ({ x: wave(t, 2) * .16, y: jump(t, 8) * .05, k: wave(t, 2) * .16 }) }, emote_spin: { ms: 1400, f: t => ({ sx: Math.cos(t * Math.PI * 6), y: jump(t) * .1 }) },
  emote_backflip: { ms: 1100, f: t => ({ y: jump(t) * .5, r: -t }) }, emote_moonwalk: { ms: 3200, f: t => ({ x: wave(t, 1) * .42, y: jump(t, 12) * .02, k: Math.cos(t * Math.PI * 2) * .14 }) },
  emote_robot: { ms: 2600, f: t => { const q = Math.floor(t * 12); return { x: [0, .06, .06, -.06, -.06, 0][q % 6], k: [0, .14, -.14, .14, -.14, 0][q % 6], sy: q % 2 ? .95 : 1 }; } },
  emote_stomp: { ms: 1800, f: t => ({ y: jump(t, 3) * .24, sy: jump(t, 3) < .2 ? .86 : 1.03, quake: jump(t, 3) < .15 ? 1 : 0 }) }, emote_giant: { ms: 2200, f: t => ({ sx: 1 + jump(t) * .45, sy: 1 + jump(t) * .45 }) },
  emote_cartwheel: { ms: 1700, f: t => ({ x: wave(t, 1) * .45, r: t * 2, y: jump(t, 4) * .06 }) }, emote_headspin: { ms: 2600, f: t => { const up = Math.min(1, t * 6, (1 - t) * 6); return { r: up * .5, sx: up === 1 ? Math.cos(t * 44) : 1 }; } },
  emote_teleport: { ms: 1800, f: t => ({ x: [0, .4, -.4, .25, 0][Math.floor(t * 5)] || 0, a: Math.min(1, Math.abs((t * 5) % 1 - .02) * 4) }) },
};
export const stageFor = level => STAGES.reduce((s, x, i) => level >= x.level ? i : s, 0);

const cache = {};
export const img = name => cache[name] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete cache[name]; no(new Error(name)); }; i.src = `assets/${name}.png`; });

const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const hue = h => [0, 2, 4].map(k => 255 * Math.max(0, Math.min(1, Math.abs((h * 6 + [0, 4, 2][k / 2]) % 6 - 3) - 1)));
const PATTERN = {
  stripes: (x, y, c) => c[Math.floor(y / 4) % c.length], check: (x, y, c) => c[(Math.floor(x / 4) + Math.floor(y / 4)) % 2], fade: (x, y, c, f) => c[0].map((v, i) => v + (c[1][i] - v) * f),
  camo: (x, y, c) => c[Math.floor((Math.sin(x * .55 + y * .3) + Math.sin(y * .6 - x * .25) + 2) / 4 * c.length) % c.length], rainbow: (x, y, c, f) => hue((f * .9) % 1), stars: (x, y, c) => (x * 13 + y * 29) % 31 === 0 ? [255, 255, 255] : c[0],
};
export const swatch = s => s.pattern === 'rainbow' ? 'linear-gradient(#f55,#fd5,#5e7,#5bf,#b6f)' : s.pattern === 'check' ? `repeating-conic-gradient(${s.colors[0]} 0 25%, ${s.colors[1]} 0 50%) 0 0/16px 16px` : s.pattern === 'stripes' ? `repeating-linear-gradient(${s.colors.map((c, i) => `${c} ${i * 8}px ${i * 8 + 8}px`).join()})` : s.colors.length > 1 ? `linear-gradient(${s.colors.join()})` : s.colors[0];
export const auraSwatch = id => `radial-gradient(circle at 50% 70%, ${AURA[id].c[0]}, transparent 72%), #10161e`;

const painted = {};
async function body(model, stage, skinId, shirtId) {
  const base = await img(`body_${model}_${stage}`), find = id => SHOP.find(s => s.id === id && s.colors), shirt = find(shirtId), skin = find(skinId);
  if (!shirt && !skin) return base;
  const key = [model, stage, skinId, shirtId].join();
  if (painted[key]) return painted[key];
  const c = document.createElement('canvas'), W = c.width = base.width, H = c.height = base.height, g = c.getContext('2d');
  g.drawImage(base, 0, 0);
  const d = g.getImageData(0, 0, W, H), p = d.data, paint = item => { const cs = item.colors.map(hex), f = PATTERN[item.pattern]; return (x, y, at) => f ? f(x, y, cs, at) : cs[0]; };
  const onShirt = shirt && paint(shirt), onSkin = skin && paint(skin);
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 40) continue;
    const [r, gr, b] = [p[i], p[i + 1], p[i + 2]], x = i / 4 % W, y = Math.floor(i / 4 / W), lum = r * .3 + gr * .59 + b * .11;
    const lime = gr > 60 && gr > r * 1.12 && gr > b * 1.3;
    let to, light;
    if (lime) { if (!onShirt) continue; to = onShirt(x, y, Math.max(0, Math.min(1, (y / H - .25) / .4))); light = gr / 215; }
    else { if (!onSkin || lum < 46 || lum > 232) continue; to = onSkin(x, y, y / H); light = .25 + lum / 150; } // leave outlines, shorts and eyes alone
    for (let k = 0; k < 3; k++) p[i + k] = Math.min(255, to[k] * light);
  }
  g.putImageData(d, 0, 0);
  return painted[key] = c;
}

// portrait: a head-and-shoulders close-up. loop: keep repeating the emote.
export async function drawBuddy(canvas, { level, equipped = {}, preview, shift = 0, portrait = false, loop = false }, height = 144) {
  const e = { ...equipped, ...preview }, stage = stageFor(level), model = BODY[(e.model || '').slice(6)] ? e.model.slice(6) : 'gorilla', W = portrait ? 56 : 180;
  if (portrait) height = 56;
  const [w, h, cx, head, ex, ey, nx, ny, hx, hy] = BODY[model][stage], s = TALL[stage] / h;
  const run = canvas.run = (canvas.run || 0) + 1;
  const load = id => id ? img(id).catch(() => null) : null;
  const [bg, me, back, hat, eyes, neck, hand, pet] = await Promise.all([load(e.bg || 'bg_gym'), body(model, stage, e.skin, e.shirt), load(e.back), load(e.hat), load(e.eyes), load(e.neck), load(e.hand), portrait ? null : load(e.pet)]);
  if (canvas.run !== run) return;
  canvas.width = W * Q; canvas.height = height * Q;
  const g = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, zoom = portrait ? 26 / (head * s) : 1;
  const x0 = portrait ? W / 2 / zoom - cx * s : Math.round(W / 2 - cx * s + (pet ? 14 : 0)) + shift, y0 = portrait ? 36 / zoom - ey * s : height - 9 - TALL[stage], floor = y0 + TALL[stage];
  const px = v => x0 + v * s, py = v => y0 + v * s;
  const place = (im, id, ax, ay) => {
    const f = FIT[id]; if (!im || !f) return;
    let iw = f.h ? TALL[stage] * f.h : f.b ? Math.min(w * s, TALL[stage] * .72) * f.b : head * s * f.k * (id.startsWith('neck') && !f.skip && !stage ? .82 : 1), tall = iw * im.height / im.width * (f.sy || 1), room = (h - ny) * s * .92, shrink = f.fit && tall > room ? room / tall : 1, ih = tall * shrink; if (id !== 'back_cape') iw *= shrink; // a cape hangs shorter but stays wide
    g.save(); g.translate(ax * Q, (ay + (f.y || 0) * head * s) * Q); if (f.turn) g.rotate(f.turn * Math.PI * 2);
    const off = f.skip || 0, left = 1 - off / im.height; // skip: rows at the top that would be hidden behind the neck
    g.drawImage(im, 0, off, im.width, im.height - off, -iw * (f.ax ?? .5) * Q, (off / im.height - f.ay) * ih * Q, iw * Q, ih * left * Q); g.restore();
  };
  const [L, R, top, brow] = HEAD[model][stage], glasses = R + 1 - ex;
  // layer: 'back' draws what the skull will cover, 'front' what goes over it
  const wear = (im, id, layer) => {
    const f = WEAR[id]; if (!im) return;
    if (!f) { if (!!FIT[id]?.behind === (layer === 'back')) place(im, id, px(cx), py(ey)); return; }
    if (layer === 'back' && !f.split) return;
    const eyewear = id.startsWith('eyes'), g0 = f.g || 0, from = eyewear && !f.full ? ex - glasses * 1.3 : L - g0, to = eyewear && !f.full ? ex + glasses + 1 : R + 1 + g0, u = (to - from) * s / (f.rim[1] - f.rim[0]);
    const y = py((f.to === 'top' ? top : f.to === 'eye' || eyewear ? ey : brow) + (f.y || 0)), v = f.split ? (ey - top + 2) * s / (f.at - f.split) : u * (f.sy || 1);
    if (f.arm) { const t = f.t || 2.5, x = L + 2; g.fillStyle = '#05070a'; g.fillRect(px(x) * Q, y * Q - (t / 2 + .6) * s * Q, Math.max(0, from - x + 1) * s * Q, (t + 1.2) * s * Q); g.fillStyle = f.arm; g.fillRect(px(x) * Q, y * Q - t / 2 * s * Q, Math.max(0, from - x + 1) * s * Q, t * s * Q); }
    const cut = f.split && layer === 'front' ? im.width / 2 : im.width; // headphones: near cup over the ear, far cup behind the head
    g.drawImage(im, 0, 0, cut, im.height, (px(from) - f.rim[0] * u) * Q, (y - f.at * v) * Q, cut * u * Q, im.height * v * Q);
  };
  // The head on its own, with a rounded jaw, so anything round the neck can pass behind it
  const jaw = () => {
    g.save(); g.beginPath(); g.moveTo(px(L - 3) * Q, py(-1) * Q); g.lineTo(px(L - 3) * Q, py(ey) * Q);
    for (let i = 0; i <= 16; i++) { const a = i / 16 * 2 - 1, mid = (L + R + 1) / 2 + (nx - (L + R + 1) / 2) * .5; g.lineTo(px(mid + a * (R - L + 1) / 2) * Q, py(ey + (ny - ey) * Math.sqrt(1 - Math.abs(a) ** 3)) * Q); }
    g.lineTo(px(R + 4) * Q, py(ey) * Q); g.lineTo(px(R + 4) * Q, py(-1) * Q); g.clip(); g.drawImage(me, x0 * Q, y0 * Q, w * s * Q, h * s * Q); g.restore();
  };
  const A = AURA[e.aura], mid = px(nx);
  const aura = (ms, front) => {
    if (!A || still) return;
    const T = ms / 1000, r = TALL[stage] * .52;
    for (let i = front ? 1 : 0; i < A.n; i += 2) {
      const a = (i * .618) % 1, b = (i * .377) % 1; let x, y, fade = 1;
      if (A.orbit) { const t = (T * A.orbit + a) * Math.PI * 2; if ((Math.sin(t) > 0) !== front) continue; x = mid + Math.cos(t) * r * (.75 + b * .4); y = floor - TALL[stage] * (.15 + b * .8) + Math.sin(t) * 5; }
      else { const t = ((T * Math.abs(A.v) * (.7 + b * .6) + a) % 1); x = mid + (b - .5) * r * 2.3 + Math.sin(T * 2 + i) * 3; y = A.v > 0 ? floor - t * TALL[stage] * 1.1 : floor - (1 - t) * TALL[stage] * 1.2; fade = Math.min(1, t * 5, (1 - t) * 2.5); }
      g.globalAlpha = fade * .9; g.fillStyle = g.strokeStyle = A.c[i % A.c.length]; const z = A.s * Q * (.7 + a * .5);
      if (A.ring) { g.lineWidth = Q; g.strokeRect(x * Q - z / 2, y * Q - z / 2, z, z); } else if (A.plus) { g.fillRect(x * Q - z, y * Q - Q / 2, z * 2, Q); g.fillRect(x * Q - Q / 2, y * Q - z, Q, z * 2); } else g.fillRect(x * Q - z / 2, y * Q - z / 2, z, z);
    }
    g.globalAlpha = 1;
    if (A.bolts && Math.floor(T * 7) % 5 === (front ? 0 : 2)) { // slow flicker, well under strobe rates
      g.strokeStyle = A.bolts; g.lineWidth = Q; g.beginPath(); const seed = Math.floor(T * 1.4), side = seed % 2 ? 1 : -1; let x = mid + side * r * .7, y = y0 - 4; g.moveTo(x * Q, y * Q);
      for (let k = 1; k < 7; k++) { y += TALL[stage] / 6; x += ((seed * 31 + k * 17) % 13 - 6); g.lineTo(x * Q, y * Q); } g.stroke();
    }
  };
  const frame = ms => {
    let m = {}; const em = EMOTE[canvas.emote || e.emote] || EMOTE.emote_hop;
    if (loop && !canvas.hopAt) canvas.hopAt = ms;
    if (canvas.hopAt && !still) { const t = (ms - canvas.hopAt) / em.ms; if (t < 1) m = em.f(Math.max(0, t)); else canvas.hopAt = loop ? ms : 0; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1;
    g.fillStyle = '#0c1219'; g.fillRect(0, 0, canvas.width, canvas.height);
    if (bg) g.drawImage(bg, (bg.width - W) / 2, portrait ? 40 : Math.max(0, bg.height - height), W, Math.min(height, bg.height), 0, m.quake ? Q * 2 : 0, canvas.width, canvas.height);
    if (portrait) g.setTransform(zoom, 0, 0, zoom, 0, 0);
    const shadow = (x, r) => { if (portrait) return; g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x * Q, floor * Q, r * Q, 3.5 * Q, 0, 0, 7); g.fill(); };
    shadow(px(w / 2) + (m.x || 0) * TALL[stage], w * s * .45);
    if (pet) { const ph = 38, pw = ph * pet.width / pet.height, x = x0 - pw - 2, b = still ? 1 : 1 + Math.sin(ms / 480 + 1) * .015, up = e.pet === 'pet_ghost' && !still ? 4 + Math.sin(ms / 500) * 3 : 0; shadow(x + pw / 2, pw * .42); g.drawImage(pet, x * Q, (floor + 1 - ph * b - up - (m.y || 0) * 40) * Q, pw * Q, ph * b * Q); }
    aura(ms, false);
    g.save();
    const breathe = still ? 1 : 1 + Math.sin(ms / 620) * .011, ox = px(w / 2) * Q, oy = floor * Q, half = TALL[stage] / 2 * Q;
    g.translate(ox + (m.x || 0) * TALL[stage] * Q, oy - (m.y || 0) * TALL[stage] * Q);
    if (m.r) { g.translate(0, -half); g.rotate(m.r * Math.PI * 2); g.translate(0, half); }
    g.transform(m.sx ?? 1, 0, -(m.k || 0), (m.sy ?? 1) * breathe, 0, 0); g.translate(-ox, -oy); g.globalAlpha = m.a ?? 1;
    place(back, e.back, px(nx), py(ny));
    wear(hat, e.hat, 'back');
    const held = FIT[e.hand]; if (hand && !held?.front) place(hand, e.hand, px(hx), py(hy));
    g.drawImage(me, x0 * Q, y0 * Q, w * s * Q, h * s * Q);
    if (neck) { place(neck, e.neck, px(nx), py(ny)); jaw(); }
    wear(eyes, e.eyes, 'front'); wear(hat, e.hat, 'front');
    if (hand && held?.front) place(hand, e.hand, px(hx), py(hy));
    g.restore();
    aura(ms, true);
  };
  let last = 0;
  const tick = ms => { if (canvas.run !== run || !canvas.isConnected) return; if (ms - last > 30) { last = ms; frame(ms); } if (!still) requestAnimationFrame(tick); };
  frame(performance.now());
  if (!still) requestAnimationFrame(tick);
}
export const hop = (canvas, emote) => { if (canvas) { canvas.emote = emote; canvas.hopAt = performance.now(); } };
