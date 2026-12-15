// Draws the trainer buddy: backdrop, pet, gorilla, gear. Sprites are layered, so any gear works on any stage.
import { SHOP, STAGES } from './data.js';

const Q = 4; // canvas pixels per sprite pixel
// Measured on the sprites, in sprite pixels from each gorilla's top-left
const BODY = [
  { w: 41, h: 56, cx: 21, head: 24, ex: 24, ey: 15, nx: 21, ny: 26, hx: 36, hy: 47 },
  { w: 53, h: 82, cx: 28, head: 21, ex: 30, ey: 13, nx: 28, ny: 23, hx: 48, hy: 60 },
  { w: 72, h: 90, cx: 37, head: 24, ex: 41, ey: 16, nx: 38, ny: 27, hx: 64, hy: 70 },
];
// k = width as a multiple of head width; (ax, ay) = point on the item that lands on the anchor
const FIT = {
  hat_sweatband: { k: 1.12, ay: 1, y: -3, sy: .62 }, hat_cap: { k: 1.4, ax: .55, ay: 1, y: -2 }, hat_beanie: { k: 1.3, ay: 1, y: -2 }, hat_viking: { k: 1.65, ay: 1, y: -2 },
  hat_crown: { k: 1.15, ay: 1, y: -6 }, hat_ninja: { k: 1.6, ax: .37, ay: .52, y: 0 }, hat_astro: { k: 2, ay: .52, y: 1 }, hat_wizard: { k: 2, ay: .95, y: -3 }, hat_laurel: { k: 2.3, ay: .55, y: 2, behind: true },
  eyes_shades: { k: 1, ay: .62 }, eyes_goggles: { k: 1.05, ay: .5 }, eyes_visor: { k: 1.05, ay: .62 },
  neck_chain: { k: .95, ay: .02 }, neck_medal: { k: .72, ay: .02 }, neck_whistle: { k: .68, ay: .02 },
  hand_dumbbell: { h: .42, ay: .5, fist: true }, hand_shaker: { h: .2, ay: .55 }, hand_trophy: { h: .34, ay: .6 },
};
export const stageFor = level => STAGES.reduce((s, x, i) => level >= x.level ? i : s, 0);

const cache = {};
export const img = name => cache[name] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete cache[name]; no(new Error(name)); }; i.src = `assets/${name}.png`; });

const shirts = {};
async function body(stage, shirtId) {
  const base = await img('buddy_' + stage), shirt = SHOP.find(s => s.id === shirtId);
  if (!shirt) return base;
  const key = stage + shirtId;
  if (shirts[key]) return shirts[key];
  const c = document.createElement('canvas'); c.width = base.width; c.height = base.height;
  const g = c.getContext('2d'); g.drawImage(base, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  const rgb = [1, 3, 5].map(i => parseInt(shirt.color.slice(i, i + 2), 16));
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 40 || p[i + 1] < p[i] * 1.12 || p[i + 1] < p[i + 2] * 1.3 || p[i + 1] < 60) continue; // only the lime fabric
    const light = p[i + 1] / 215, n = i / 4, star = shirt.stars && (n * 7919) % 23 === 0;
    for (let k = 0; k < 3; k++) p[i + k] = star ? 240 : Math.min(255, rgb[k] * light);
  }
  g.putImageData(d, 0, 0);
  return shirts[key] = c;
}

export async function drawBuddy(canvas, { level, equipped = {}, preview, shift = 0 }, height = 144) {
  const e = { ...equipped, ...preview }, stage = stageFor(level), B = BODY[stage], W = 180;
  canvas.width = W * Q; canvas.height = height * Q;
  const load = id => id ? img(id).catch(() => null) : null;
  const [bg, me, hat, eyes, neck, hand, pet] = await Promise.all([load(e.bg || 'bg_gym'), body(stage, e.shirt), load(e.hat), load(e.eyes), load(e.neck), load(e.hand), load(e.pet)]);
  const g = canvas.getContext('2d'), floor = height - 9, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const x0 = Math.round(W / 2 - B.cx + (pet ? 14 : 0) + shift), y0 = floor - B.h;
  const place = (im, id, ax, ay) => {
    const f = FIT[id], w = f.h ? B.h * f.h : B.head * f.k, h = w * im.height / im.width * (f.sy || 1);
    g.drawImage(im, (ax - w * (f.ax ?? .5)) * Q, (ay + (f.y || 0) - h * f.ay) * Q, w * Q, h * Q);
  };
  const frame = ms => {
    const hop = canvas.hopAt && ms - canvas.hopAt < 900 ? Math.abs(Math.sin((ms - canvas.hopAt) / 900 * Math.PI * 2)) * 14 : 0;
    const breathe = still ? 1 : 1 + Math.sin(ms / 620) * .011;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    g.fillStyle = '#0c1219'; g.fillRect(0, 0, canvas.width, canvas.height);
    if (bg) g.drawImage(bg, (bg.width - W) / 2, bg.height - height, W, height, 0, 0, canvas.width, canvas.height);
    const shadow = (x, w) => { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(x * Q, floor * Q, w * Q, 3.5 * Q, 0, 0, 7); g.fill(); };
    shadow(x0 + B.cx, B.w * .45);
    if (pet) {
      const h = 38, w = h * pet.width / pet.height, x = x0 - w - 2, b = still ? 1 : 1 + Math.sin(ms / 480 + 1) * .015;
      shadow(x + w / 2, w * .42);
      g.drawImage(pet, x * Q, (floor + 1 - h * b - hop * .6) * Q, w * Q, h * b * Q);
    }
    g.setTransform(1, 0, 0, breathe, 0, floor * Q * (1 - breathe) - hop * Q);
    const hx = x0 + B.cx, eyeY = y0 + B.ey;
    const drawHat = () => hat && place(hat, e.hat, hx, eyeY);
    if (hat && FIT[e.hat].behind) drawHat();
    g.drawImage(me, x0 * Q, y0 * Q, B.w * Q, B.h * Q);
    if (neck) place(neck, e.neck, x0 + B.nx, y0 + B.ny);
    if (eyes) place(eyes, e.eyes, x0 + B.ex - 1, eyeY);
    if (hat && !FIT[e.hat].behind) drawHat();
    if (hand) {
      place(hand, e.hand, x0 + B.hx, y0 + B.hy);
      if (FIT[e.hand].fist) g.drawImage(me, B.hx - 5, B.hy - 5, 10, 8, (x0 + B.hx - 5) * Q, (y0 + B.hy - 5) * Q, 10 * Q, 8 * Q);
    }
  };
  const run = canvas.run = (canvas.run || 0) + 1;
  let last = 0;
  const loop = ms => {
    if (canvas.run !== run || !canvas.isConnected) return;
    if (ms - last > 45) { last = ms; frame(ms); }
    if (!still) requestAnimationFrame(loop);
  };
  frame(performance.now());
  if (!still) requestAnimationFrame(loop);
}
export const hop = canvas => { if (canvas) canvas.hopAt = performance.now(); };
