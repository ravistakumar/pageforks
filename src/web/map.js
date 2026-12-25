// The story as a chalk drawing: one circle for each page, one star for each ending. It fills up while you read.
import { Pen, toSvg } from "../core/pen.js";
import { star } from "../core/stamps.js";
const NS = "http://www.w3.org/2000/svg", make = (tag, a) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };

export function drawMap(svg, { next, ends, label, seen = new Set(), walked = new Set(), now = null, bad = new Set(), onGo = null, name = String }) {
  // Rows by distance from the start, each row in the order that crosses the fewest lines (roughly).
  const depth = next.map(() => -1), rows = []; depth[0] = 0; const todo = [0]; while (todo.length) { const i = todo.shift(); for (const j of next[i]) if (depth[j] < 0) { depth[j] = depth[i] + 1; todo.push(j); } }
  const last = Math.max(...depth); depth.forEach((d, i) => { const r = d < 0 ? last + 1 : d; (rows[r] ??= []).push(i); }); const x = [], y = [], W = 300, gap = Math.max(56, Math.min(125, 400 / Math.max(1, rows.length - 1))), place = () => rows.forEach((row, r) => row.forEach((i, k) => { x[i] = (W * (k + 0.5)) / row.length + (r % 2 ? 5 : -5); y[i] = 24 + r * gap; })); place();
  const from = next.map((_, j) => next.flatMap((to, i) => (to.includes(j) ? [i] : []))); for (let t = 0; t < 6; t++) for (const row of rows) { row.sort((a, b) => { const m = (i) => { const l = [...from[i], ...next[i]]; return l.reduce((s, j) => s + x[j], 0) / (l.length || 1); }; return m(a) - m(b); }); place(); }
  const H = 62 + (rows.length - 1) * gap; svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.replaceChildren();
  const R = 15, lines = make("g", {}); svg.append(lines);
  next.forEach((to, i) => to.forEach((j) => {
    const on = walked.has(`${i}>${j}`), g = new Pen({ seed: i * 7 + j, shake: 0.9 }), dx = x[j] - x[i], dy = y[j] - y[i], d = Math.hypot(dx, dy) || 1, far = Math.abs(depth[j] - depth[i]) !== 1, bend = far ? (dy <= 0 ? 34 : 20) * (x[i] + x[j] > W ? 1 : -1) * (dy < 0 ? -1 : 1) : 5, c = [(x[i] + x[j]) / 2 + (dy / d) * bend, (y[i] + y[j]) / 2 - (dx / d) * bend], p = [];
    const s = [c[0] - x[i], c[1] - y[i]], e = [x[j] - c[0], y[j] - c[1]], ls = Math.hypot(...s) || 1, le = Math.hypot(...e) || 1, a = [x[i] + (s[0] / ls) * (R + 3), y[i] + (s[1] / ls) * (R + 3)], b = [x[j] - (e[0] / le) * (R + 5), y[j] - (e[1] / le) * (R + 5)];
    for (let t = 0; t <= 8; t++) { const q = t / 8; p.push([(1 - q) ** 2 * a[0] + 2 * q * (1 - q) * c[0] + q * q * b[0], (1 - q) ** 2 * a[1] + 2 * q * (1 - q) * c[1] + q * q * b[1]]); }
    const flipY = (l) => l.map(([u, v]) => [u, -v]), ang = Math.atan2(e[1], e[0]), w = on ? 2.6 : 1.5; g.add(flipY(p), { w }); g.add(flipY([[b[0] - Math.cos(ang - 0.5) * 7, b[1] - Math.sin(ang - 0.5) * 7], b, [b[0] - Math.cos(ang + 0.5) * 7, b[1] - Math.sin(ang + 0.5) * 7]]), { w });
    const el = make("g", { class: on ? "walked" : "way" }); el.innerHTML = toSvg(g.items); lines.append(el);
  }));
  next.forEach((_, i) => {
    const found = seen.has(i), end = ends.includes(i), g = new Pen({ seed: i * 3 + 1, shake: 0.8 }); g.line = found ? 2.2 : 1.6;
    g.within({ x: x[i], y: y[i], k: 1 }, "c", (p) => { if (end) star(p, 0, 0, R + 5, found ? "c" : "l"); else p.O(0, 0, R, R, found ? "w" : "l"); }); if (now === i) g.within({ x: x[i], y: y[i], k: 1 }, "c", (p) => p.O(0, 0, R + 8, R + 8, null));
    const text = found || label ? (label ? label(i) : "") : "?"; const long = text.length > 3; if (text) g.text(text, x[i], y[i] + (long ? 29 : 5.4), long ? 13 : 15, { align: "center", bold: 1.2, color: found ? "k" : "w" });
    const go = found && onGo && now !== i, el = make("g", { class: `spot${found ? " found" : ""}${bad.has(i) ? " bad" : ""}${now === i ? " now" : ""}`, ...(go && { role: "button", tabindex: 0, "aria-label": `Go back to page ${name(i)}` }) }); el.innerHTML = toSvg(g.items) + `<circle cx="${x[i]}" cy="${y[i]}" r="${R + 6}" fill="transparent"/>`;
    if (go) { el.onclick = () => onGo(i); el.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onGo(i); } }; } svg.append(el);
  });
}
