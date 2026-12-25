// A page is a list of pen strokes and filled shapes, in millimetres. The same list becomes the picture on screen,
// the print and the preview, so they can't differ.
// Colours are only names: k ink, c the book's colour, l a pale version of it, w paper.
import { spline, oval, write, width } from "./font.js";
const noise = (x, y, s) => Math.sin(x * 0.83 + y * 0.31 + s * 1.9) * 0.5 + Math.sin(y * 1.07 - x * 0.45 + s * 2.7) * 0.5;
export class Pen {
  constructor({ seed = 1, shake = 0.2 } = {}) { this.items = []; this.seed = seed; this.shake = shake; this.t = { x: 0, y: 0, k: 1, flip: 1, turn: 0 }; this.main = "c"; this.line = 0.42; }
  // Everything drawn inside fn uses its own coordinates, with y going up from the ground.
  within(t, main, fn) { const [old, was] = [this.t, this.main]; this.t = { flip: 1, turn: 0, ...t }; this.main = main; fn(this); this.t = old; this.main = was; }
  map([x, y]) { const { x: ox, y: oy, k, flip, turn } = this.t, c = Math.cos(turn), s = Math.sin(turn); return [ox + (x * c - y * s) * k * flip, oy - (x * s + y * c) * k]; }
  add(points, { fill = null, stroke = "k", w = null, closed = false, still = false } = {}) {
    const p = points.map((q) => this.map(q)), out = [], col = (c) => (c === "m" ? this.main : c); if (closed) p.push([...p[0]]);
    p.forEach((q, i) => { const a = p[i - 1]; if (a && !still) { const n = Math.min(40, Math.floor(Math.hypot(q[0] - a[0], q[1] - a[1]) / 2.4)); for (let j = 1; j <= n; j++) out.push([a[0] + ((q[0] - a[0]) * j) / (n + 1), a[1] + ((q[1] - a[1]) * j) / (n + 1)]); } out.push(q); });
    const s = still ? 0 : this.shake; this.items.push({ p: out.map(([x, y]) => [x + noise(x, y, this.seed) * s, y + noise(y + 40, x, this.seed + 5) * s]), closed, fill: col(fill), stroke: col(stroke), w: w === null ? this.line : w * this.t.k });
  }
  pairs(v) { const p = []; for (let i = 0; i < v.length; i += 2) p.push([v[i], v[i + 1]]); return p; }
  B(v, fill, o) { this.add(spline(this.pairs(v), true), { fill, closed: true, ...o }); } // closed and smooth
  P(v, fill, o) { this.add(this.pairs(v), { fill, closed: true, ...o }); } // closed with corners
  L(v, o) { this.add(this.pairs(v), o); } // straight lines
  S(v, o) { this.add(spline(this.pairs(v)), o); } // smooth line
  O(x, y, rx, ry, fill, { turn = 0, ...o } = {}) { const c = Math.cos(turn), s = Math.sin(turn); this.add(oval(0, 0, rx, ry).map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]), { fill, closed: true, ...o }); }
  T(v, w, fill, { straight = false } = {}) { const p = straight ? this.pairs(v) : spline(this.pairs(v)), edge = this.line * 2 / this.t.k; this.add(p, { w: w + edge }); this.add(p, { stroke: fill, w }); } // a tube, such as a tail or an arm
  dot(x, y, r = 2, fill = "k") { this.O(x, y, r, r, fill, { stroke: null }); }
  M(fn) { fn(1); fn(-1); } // both sides
  text(s, x, y, em, { color = "k", bold = 1, align = "left" } = {}) {
    const track = Math.max(0, bold - 1) * 9, wide = width(s, em, track), x0 = align === "center" ? x - wide / 2 : align === "right" ? x - wide : x;
    for (const st of write(s, x0 + (track * em) / 200, y, em, track)) this.items.push({ words: true, p: st.p, closed: false, fill: null, stroke: color, w: em * 0.078 * bold * (st.dot ? 1.4 : 1) }); return wide;
  }
}
const COLOR = { k: "var(--k)", c: "var(--c)", l: "var(--l)", w: "var(--w)" }, r2 = (v) => Math.round(v * 100) / 100;
const path = (it) => { let d = "", px, py; it.p.forEach(([x, y], i) => { const a = r2(x), b = r2(y); if (i && a === px && b === py && it.p.length > 2) return; d += i ? `L${a} ${b}` : `M${a} ${b}`; px = a; py = b; }); return d + (it.closed ? "Z" : ""); };
export function toSvg(items) { // strokes of one kind next to each other share an element
  const out = []; let last = null;
  for (const it of items) {
    const key = it.fill ? null : `${it.stroke} ${r2(it.w)}`; if (key && last?.key === key) { last.d += path(it); continue; }
    last = { key, d: path(it), a: `fill="${it.fill ? COLOR[it.fill] : "none"}"${it.stroke ? ` stroke="${COLOR[it.stroke]}" stroke-width="${r2(it.w)}"` : ""}` }; out.push(last);
  }
  return out.map((o) => `<path d="${o.d}" ${o.a}/>`).join("");
}
