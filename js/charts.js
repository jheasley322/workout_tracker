// One-series SVG charts with a touch readout. Labels sit in text colors; only marks are lime.
const esc = s => String(s).replace(/[&<>"'|]/g, c => c === '|' ? '/' : `&#${c.charCodeAt(0)};`);
const W = 340, H = 170, L = 38, R = 10, T = 12, B = 24;
const nice = (lo, hi) => {
  const step = [1, 2, 2.5, 5, 10].map(m => m * 10 ** Math.floor(Math.log10((hi - lo || 1) / 3))).find(s => (hi - lo || 1) / s <= 4) || 1;
  const a = Math.floor(lo / step) * step, out = [];
  for (let v = a; v < hi + step * .999; v += step) out.push(+v.toFixed(4));
  return out.length > 1 ? out : [a, a + step];
};
const short = v => v >= 1e6 ? +(v / 1e6).toFixed(1) + 'M' : v >= 1e4 ? +(v / 1e3).toFixed(1) + 'k' : v.toLocaleString('en-US');
// points: [{ x: number, y: number, label: string, text: string }]
export function chart(points, { bars = false, name = 'Chart' } = {}) {
  const ys = points.map(p => p.y), lo = bars ? 0 : Math.min(...ys), hi = Math.max(...ys);
  const pad = bars ? 0 : (hi - lo) * .1 || Math.max(1, hi * .05);
  const ticks = nice(Math.max(0, lo - pad), hi + pad), y0 = ticks[0], y1 = ticks[ticks.length - 1];
  const xs = points.map(p => p.x), x0 = Math.min(...xs), x1 = Math.max(...xs), iw = W - L - R, ih = H - T - B;
  const X = (p, i) => bars ? L + iw * (i + .5) / points.length : x1 === x0 ? L + iw / 2 : L + 6 + (iw - 12) * (p.x - x0) / (x1 - x0);
  const Y = v => T + ih * (1 - (v - y0) / (y1 - y0));
  const at = points.map((p, i) => [X(p, i), Y(p.y)].map(n => +n.toFixed(1)));
  const grid = ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${short(v)}</text>`).join('');
  const bw = Math.min(24, iw / points.length - 2);
  const marks = bars
    ? at.map(([x, y], i) => { const h = T + ih - y; if (h < .5) return ''; const r = Math.min(4, h); return `<path class="bar" data-i="${i}" d="M${x - bw / 2} ${T + ih}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>`; }).join('')
    : `<polyline class="line" points="${at.map(a => a.join()).join(' ')}"/>${points.length <= 12 ? at.map(([x, y]) => `<circle class="dot" cx="${x}" cy="${y}" r="4"/>`).join('') : ''}`;
  const ends = points.length === 1 ? [[0, 'middle']] : [[0, bars ? 'middle' : 'start'], [points.length - 1, bars ? 'middle' : 'end']];
  const xl = ends.map(([i, a]) => `<text x="${at[i][0]}" y="${H - 6}" text-anchor="${a}">${esc(points[i].label)}</text>`).join('');
  const last = points[points.length - 1];
  return `<div class="chart" data-at='${JSON.stringify(at)}' data-text="${points.map(p => esc(`${p.label}: ${p.text}`)).join('|')}">
    <div class="readout">${esc(`${last.label}: ${last.text}`)}</div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)}">${grid}${marks}${xl}<line class="cross" y1="${T}" y2="${H - B}" hidden/><circle class="cursor" r="5" hidden/></svg></div>`;
}
export function bindCharts(root) {
  root.addEventListener('pointermove', show); root.addEventListener('pointerdown', show);
  function show(ev) {
    const box = ev.target.closest?.('.chart'); if (!box) return;
    const svg = box.querySelector('svg'), r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, at = JSON.parse(box.dataset.at);
    let i = 0; at.forEach((a, k) => { if (Math.abs(a[0] - x) < Math.abs(at[i][0] - x)) i = k; });
    box.querySelector('.readout').textContent = box.dataset.text.split('|')[i];
    const c = box.querySelector('.cross'), d = box.querySelector('.cursor');
    c.removeAttribute('hidden'); d.removeAttribute('hidden');
    c.setAttribute('x1', at[i][0]); c.setAttribute('x2', at[i][0]); d.setAttribute('cx', at[i][0]); d.setAttribute('cy', at[i][1]);
  }
}
