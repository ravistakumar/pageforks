// Puts a story on the pages of a small book: which scene goes on which page, and what each page looks like.
import { Pen } from "./pen.js";
import { width, wrap } from "./font.js";
import { STAMPS, PLACES, face, star } from "./stamps.js";
import { SIZES, SHADES } from "./recipe.js";

export const BOX = { w: 54, h: 90 }; // the part of a page that is used, in mm
export const EM = { max: 4.5, min: 3.5 }; // letter size in mm: 3.5 mm is as big as 10-point type, small letters are half as high
export const PAPERS = { a4: { name: "A4", w: 297, h: 210 }, letter: { name: "Letter", w: 279.4, h: 215.9 } };
export const FORE = 10; // the outer and lower margins that printers need, in mm. On A4 the wider pages get a little more
export const FOOT = 10;

export const sheetsFor = (n) => (n <= 6 ? 1 : 2);
export const DECOYS = ["Nobody can get to this page. And yet, here you are. We are not angry. Just impressed.", "This page is resting. Please go back and make a proper choice.", "You were only looking, weren’t you? The owl saw everything. The owl will tell nobody."];
export function sizeProblem(n) { // scenes have to fill the book: 6 inside pages from one sheet, 14 from two, and at most 3 left over
  if (n < 3) return "A story with choices needs at least 3 scenes: a start and 2 endings."; if (n > 14) return `The story has ${n} scenes. The book has room for 14 (6 from one sheet of paper, 14 from two). Leave out or join ${n - 14}.`;
  if (n > 6 && n < 11) return `The story has ${n} scenes. One sheet of paper has room for 6, and two sheets for 14, which would leave ${14 - n} pages empty. Make it 6 scenes or fewer, or 11 to 14.`; return null;
}

const spread = (p) => p >> 1;
// How badly an arrangement gives things away. order[k] is the scene on page k + 2 (null for a decoy).
export function giveaway(order, next, ends) {
  const page = new Map(); order.forEach((s, k) => { if (s !== null) page.set(s, k + 2); }); let cost = 0;
  next.forEach((to, i) => { const a = page.get(i); for (const j of to) { const b = page.get(j); if (spread(a) === spread(b)) cost += 100; else if (b === a + 1) cost += 40; else if (b === a - 1) cost += 6; if (b === a + 2 && a % 2 === 0) cost += 3; } for (let x = 0; x < to.length; x++) for (let y = 0; y < x; y++) if (spread(page.get(to[x])) === spread(page.get(to[y]))) cost += 8; });
  const start = page.get(0); for (const e of ends) { if (spread(page.get(e)) === spread(start)) cost += 30; if (page.get(e) === order.length + 1) cost += 2; for (const f of ends) if (f < e && spread(page.get(e)) === spread(page.get(f))) cost += 2; }
  for (let k = 1; k < order.length; k++) if (order[k] !== null && order[k - 1] !== null && order[k] === order[k - 1] + 1) cost += 1;
  return cost;
}
// Mixes the pages so that turning one page, or looking at the page next to yours, gives away as little as possible.
// The start is always on page 2. Same story, same order, every time.
export function shuffle(count, next, ends) {
  const pages = sheetsFor(count) * 8 - 2, rest = [...Array(count).keys()].slice(1).concat(Array(pages - count).fill(null)); let best = [0, ...rest], low = giveaway(best, next, ends), seed = 7;
  const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  if (pages <= 6) { const go = (done, left) => { if (!left.length) { const c = giveaway(done, next, ends); if (c < low) { low = c; best = done; } return; } left.forEach((v, i) => { if (v !== null || left.indexOf(null) === i) go([...done, v], left.filter((_, j) => j !== i)); }); }; go([0], rest); return best; }
  for (let run = 0; run < 24; run++) {
    const o = [...best]; if (run) for (let i = o.length - 1; i > 1; i--) { const j = 1 + rnd(i); [o[i], o[j]] = [o[j], o[i]]; }
    let c = giveaway(o, next, ends);
    for (let more = true; more;) { more = false; for (let i = 1; i < o.length; i++) for (let j = 1; j < i; j++) { [o[i], o[j]] = [o[j], o[i]]; const d = giveaway(o, next, ends); if (d < c) { c = d; more = true; } else [o[i], o[j]] = [o[j], o[i]]; } }
    if (c < low) { low = c; best = o; }
  }
  return best;
}

// One picture. x, y is its top left corner, in mm.
const U = 160; // drawing units across a full picture
export function drawPicture(pen, pic, x, y, wide, high) {
  const k = wide / U, H = high / k, G = 17, base = G - 7, at = { x, y: y + high, k };
  if (pic.place !== "none") { pen.within(at, "c", (g) => PLACES[pic.place](g, U, H, G)); pen.within(at, "c", (g) => g.add([[0, 0], [U, 0], [U, H], [0, H]], { closed: true, w: 0.55 / k })); }
  const SPOT = { left: 0.2, middle: 0.5, right: 0.8 }, todo = pic.stamps.map((s) => ({ ...s, d: STAMPS[s.stamp], scale: SIZES[s.size ?? (s.on || s.at?.startsWith("sky") ? "small" : "medium")], up: s.at?.startsWith("sky") }));
  const ground = todo.filter((s) => !s.on && !s.up), free = ground.filter((s) => !s.at); free.forEach((s, i) => { const taken = ground.filter((q) => q.at).length; s.want = taken ? [0.5, 0.8, 0.2, 0.65, 0.35][i] : (i + 1) / (free.length + 1); }); for (const s of ground) if (s.at) s.want = SPOT[s.at];
  const says = todo.some((s) => s.says), room = H - base - 4 - (says ? 27 : 0), tall = (s) => { const kid = todo.find((c) => c.on === s.stamp && c !== s); return kid ? Math.max(s.d.h, s.d.top[1]) * s.scale - (s.d.h - s.d.top[1]) * s.scale + tall(kid) : s.d.h * s.scale; };
  for (const s of ground) { const t = tall(s); if (t > room) { const f = room / t; s.scale *= f; for (let c = s; (c = todo.find((q) => q.on === c.stamp && q !== c));) c.scale *= f; } }
  // Side by side: start where they were asked to be, then push them apart until they stand next to each other.
  const row = [...ground].sort((a, b) => a.want - b.want), need = row.reduce((a, s) => a + s.d.w * s.scale, 0); if (need > U - 8) for (const s of row) s.scale *= (U - 8) / need;
  row.forEach((s) => { s.half = (s.d.w * s.scale) / 2; s.x = Math.max(4 + s.half, Math.min(U - 4 - s.half, s.want * U)); });
  for (let t = 0; t < 80; t++) row.forEach((s, i) => { const n = row[i + 1]; if (n) { const over = s.x + s.half * 0.94 - (n.x - n.half * 0.94); if (over > 0) { s.x -= over / 2; n.x += over / 2; } } s.x = Math.max(4 + s.half, Math.min(U - 4 - s.half, s.x)); });
  for (const s of row) s.y = base; const sky = { "sky left": 0.2, sky: 0.5, "sky right": 0.8 }, slots = {};
  for (const s of todo.filter((q) => q.up && !q.on)) { const n = (slots[s.at] = (slots[s.at] ?? 0) + 1); s.half = (s.d.w * s.scale) / 2; const t = s.d.h * s.scale; if (t > H * 0.6) s.scale *= (H * 0.6) / t; s.x = Math.max(4 + s.half, Math.min(U - 4 - s.half, sky[s.at] * U + (n - 1) * 26 * (sky[s.at] > 0.5 ? -1 : 1))); s.y = H - 5 - s.d.h * s.scale - (n - 1) * 8; }
  for (const s of todo) if (s.on) { const p = todo.find((q) => q.stamp === s.on && q !== s); s.x = p.x + p.d.top[0] * p.scale * (p.flip ? -1 : 1); s.y = p.y + p.d.top[1] * p.scale - 2 * s.scale; s.half = (s.d.w * s.scale) / 2; }
  for (const s of [...todo.filter((q) => q.up), ...row, ...todo.filter((q) => q.on)]) pen.within({ x: x + s.x * k, y: y + high - s.y * k, k: k * s.scale, flip: s.flip ? -1 : 1 }, s.shade ? SHADES[s.shade] : s.d.main, (g) => { s.d.draw(g); const mood = s.mood ?? (s.d.alive ? "happy" : null); if (mood && s.d.face) face(g, ...s.d.face, mood); });
  // Speech goes into the free space at the top, with a tail towards the speaker's head.
  const said = todo.filter((s) => s.says).sort((a, b) => a.x - b.x), bw = said.length > 1 ? Math.min(24, wide / said.length - 4) : 32, spots = said.map((s) => { const lines = wrap(s.says, bw, 3.5), w = Math.max(...lines.map((l) => width(l, 3.5))) + 4; return { s, lines, w, h: lines.length * 4 + 2.4, x: Math.max(x + 1.5 + w / 2, Math.min(x + wide - 1.5 - w / 2, x + s.x * k + (s.x > U / 2 ? -1 : 1) * 5)) }; });
  spots.forEach((b, i) => { const n = spots[i + 1]; if (n) { const over = b.x + b.w / 2 + 1 - (n.x - n.w / 2); if (over > 0) { b.x = Math.max(x + 1.5 + b.w / 2, b.x - over); n.x = Math.max(n.x, b.x + b.w / 2 + 1 + n.w / 2); } } });
  for (const { s, lines, w, h, x: cx } of spots) {
    const top = y + 1.6, hx = x + s.x * k + s.d.top[0] * s.scale * k * (s.flip ? -1 : 1), hy = Math.max(top + h + 1.5, y + high - (s.y + s.d.h * s.scale) * k - 0.6), tx = Math.max(cx - w / 2 + 3, Math.min(cx + w / 2 - 3, hx));
    pen.within({ x: cx, y: top + h, k: 1 }, "w", (g) => g.B([-w / 2, h / 2, -w / 2 + 1.5, h - 0.4, 0, h, w / 2 - 1.5, h - 0.4, w / 2, h / 2, w / 2 - 1.5, 0.4, 0, 0, -w / 2 + 1.5, 0.4], "w"));
    const p = [[tx - 1.5, top + h - 0.5], [hx + (tx - hx) * 0.3, hy], [tx + 1.5, top + h - 0.5]]; pen.items.push({ p, closed: true, fill: "w", stroke: null, w: 0 }, { p, closed: false, fill: null, stroke: "k", w: pen.line }); lines.forEach((l, i) => pen.text(l, cx, top + 4 + i * 4, 3.5, { align: "center" }));
  }
}

const LEAD = 1.28, TAG = 15.5, INSET = 1.6, GAP = 1.5, FOOTER = 5; // line distance, the "page 5" flag, room inside and between the choices, page number
// How much room a scene needs under its picture, at one letter size.
function measure(s, em) {
  const text = wrap(s.text, BOX.w, em); let y = 0; const parts = { text, choices: [] }; y += text.length * em * LEAD + 1.2;
  for (const c of s.choices) { const lines = wrap(c.text, BOX.w - TAG - INSET * 2, em), h = Math.max(6.6, lines.length * em * 1.16 + 2.2); parts.choices.push({ lines, h }); y += h + GAP; }
  if (s.ending !== null) { parts.name = wrap(s.ending, BOX.w - 14, em * 1.18, 3); parts.band = parts.name.length * em * 1.4 + 3.4; y += parts.band + 1.5 + em * 1.3; }
  return { ...parts, high: y };
}
const PIC = { min: 27, max: 42, gap: 2.2 };
// The biggest letter size at which every scene of the book fits, or what is too long.
export function fit(scenes) {
  const room = BOX.h - FOOTER - PIC.gap - PIC.min, over = (em) => scenes.map((s) => measure(s, em).high - room);
  for (let em = EM.max; em > EM.min - 0.001; em -= 0.1) if (over(em).every((o) => o <= 0)) return { em: Math.round(em * 10) / 10, problems: [] };
  const perLine = Math.round(BOX.w / (EM.min * 0.47)); return { em: EM.min, problems: over(EM.min).flatMap((o, i) => { if (o <= 0) return []; const n = Math.ceil(o / (EM.min * LEAD)); return [`Scene "${scenes[i].id}" doesn't fit on its page. Its text and choices together are about ${n} line${n > 1 ? "s" : ""} (${n * perLine} characters) too long.`]; }) };
}

const number = (g, n) => g.text(String(n), BOX.w / 2, BOX.h - 0.4, 3.6, { align: "center", bold: 1.2 });
const ribbon = (g, y, h, fill) => g.within({ x: BOX.w / 2, y: y + h, k: 1 }, "l", (p) => { p.M((d) => p.P([d * 20, h - 1.6, d * 26.6, h - 1.6, d * 24.4, h / 2 - 1.6, d * 26.6, -1.6, d * 20, -1.6], "c")); p.P([-23, 0, 23, 0, 23, h, -23, h], fill); });
function scenePage(g, s, n, em, pageOf, endNo, endCount) {
  const m = measure(s, em), pic = Math.min(PIC.max, BOX.h - FOOTER - PIC.gap - m.high), hits = [], slack = Math.max(0, BOX.h - FOOTER - PIC.gap - m.high - pic); drawPicture(g, s.picture, 0, 0, BOX.w, pic);
  let y = pic + PIC.gap + Math.min(2, slack / 3); m.text.forEach((l, i) => g.text(l, 0, y + em * 0.85 + i * em * LEAD, em)); y += m.text.length * em * LEAD + 1.2 + Math.min(3, slack / 3);
  s.choices.forEach((c, i) => {
    const { lines, h } = m.choices[i], to = pageOf.get(c.to); g.within({ x: 0, y: y + h, k: 1 }, "l", (p) => { p.P([0, 0, BOX.w - 3, 0, BOX.w, h / 2, BOX.w - 3, h, 0, h], "w"); p.P([BOX.w - TAG, 0, BOX.w - 3, 0, BOX.w, h / 2, BOX.w - 3, h, BOX.w - TAG, h], "l"); });
    const top = y + (h - lines.length * em * 1.16) / 2 + em * 0.88; lines.forEach((l, j) => g.text(l, INSET, top + j * em * 1.16, em)); g.text(`page ${to}`, BOX.w - TAG / 2 - 0.9, y + h / 2 + 1.2, Math.min(em, 3.6), { align: "center", bold: 1.25 }); hits.push({ x: 0, y, w: BOX.w, h, to: c.to, page: to, text: c.text }); y += h + GAP;
  });
  if (s.ending !== null) { ribbon(g, y, m.band, "l"); m.name.forEach((l, i) => g.text(l, BOX.w / 2, y + 1.7 + em * 1.18 * 0.85 + i * em * 1.4, em * 1.18, { align: "center", bold: 1.4 })); y += m.band + 1.5; g.text(`The end, number ${endNo} of ${endCount}.`, BOX.w / 2, y + em * 1.1, Math.min(em, 3.8), { align: "center" }); }
  number(g, n); return hits;
}
function cover(g, r) {
  let em = 12, lines; for (; em > 6; em -= 0.25) { lines = wrap(r.title, BOX.w, em, 6); if (lines.length <= 3 && lines.length * em * 1.05 <= 29 && !lines.some((l) => l.endsWith("-") && !r.title.includes(l))) break; }
  lines = wrap(r.title, BOX.w, em, 6); lines.forEach((l, i) => g.text(l, BOX.w / 2, em * 0.8 + i * em * 1.05, em, { align: "center", bold: 1.65 })); let y = lines.length * em * 1.05 + 2; const pic = Math.min(52, BOX.h - y - (r.by ? 14 : 9)); drawPicture(g, r.cover, 0, y, BOX.w, pic); y += pic;
  g.text("You choose what happens.", BOX.w / 2, y + 5.6, 4, { align: "center" }); if (r.by) { let e = 4; while (width(r.by, e) > BOX.w && e > 2.6) e -= 0.1; g.text(r.by, BOX.w / 2, y + 11.4, e, { align: "center", bold: 1.3 }); }
}
function back(g, r, ends) {
  let y = 0; if (r.back) { const l = wrap(r.back, BOX.w, 3.8); l.forEach((t, i) => g.text(t, BOX.w / 2, 3.6 + i * 4.8, 3.8, { align: "center" })); y = l.length * 4.8 + 4; }
  g.text("Which endings did you find?", BOX.w / 2, y + 4, 3.9, { align: "center", bold: 1.25 }); y += 8; const step = Math.min(8, (72 - y) / ends.length), em = Math.min(4, step * 0.72);
  for (const e of ends) { g.within({ x: 2, y: y + em * 0.95, k: 1 }, "w", (p) => p.P([0, 0, em * 0.9, 0, em * 0.9, em * 0.9, 0, em * 0.9], "w")); let q = em; while (width(e, q) > BOX.w - 9) q -= 0.1; g.text(e, 8, y + em * 0.82, q); y += step; }
  const pet = r.cover.stamps[0]; if (pet && y < 50) drawPicture(g, { place: "none", stamps: [{ ...pet, at: "middle", size: "medium", mood: STAMPS[pet.stamp].alive ? "asleep" : null, on: null, says: "" }] }, 12, y + 1, 30, 72 - y);
  g.items.push({ p: [[2, 82], [52, 82]], closed: false, fill: null, stroke: "k", w: 0.4 }, { p: [[2, 80.4], [2, 83.6]], closed: false, fill: null, stroke: "k", w: 0.4 }, { p: [[52, 80.4], [52, 83.6]], closed: false, fill: null, stroke: "k", w: 0.4 });
  g.text("This line is 5 cm long.", BOX.w / 2, 79.2, 3.4, { align: "center" }); g.text("folded with pageforks", BOX.w / 2, 88.4, 3.4, { align: "center" });
}
const plainPicture = (p) => p.stamps.map((s) => s.stamp).join(", ");

// The whole book: every page as pen strokes, with what a screen reader should say and where the choices are.
// "seed" gives the hand-drawn lines another shake, for the moving pictures on screen.
export function makeBook(r, graph, { seed = 1 } = {}) {
  const { em } = fit(r.scenes), order = shuffle(r.scenes.length, graph.next, graph.ends), sheets = sheetsFor(r.scenes.length), total = sheets * 8, pageOf = new Map(), ends = graph.ends, decoys = [...r.decoys, ...DECOYS]; order.forEach((s, k) => { if (s !== null) pageOf.set(r.scenes[s].id, k + 2); });
  const page = (n, draw, extra = {}) => { const g = new Pen({ seed: seed + n * 3, shake: 0.2 }), hits = draw(g) ?? []; return { n, items: g.items, hits, scene: null, ...extra }; }; let d = 0;
  const pages = [page(1, (g) => cover(g, r), { says: `${r.title}. ${r.by}` }), ...order.map((s, k) => {
    const n = k + 2; if (s !== null) return page(n, (g) => scenePage(g, r.scenes[s], n, em, pageOf, ends.indexOf(s) + 1, ends.length), { scene: s, says: `${r.scenes[s].text}${r.scenes[s].ending !== null ? ` The end: ${r.scenes[s].ending}.` : ""}`, shows: plainPicture(r.scenes[s].picture) });
    const t = decoys[d++ % decoys.length]; return page(n, (g) => { drawPicture(g, { place: "none", stamps: [{ stamp: "owl", at: "middle", size: "big", mood: ["surprised", "asleep", "sly"][(d - 1) % 3], shade: null, flip: false, on: null, says: "" }] }, 4, 8, 46, 34); wrap(t, BOX.w - 4, em).forEach((l, i) => g.text(l, BOX.w / 2, 51 + i * em * LEAD, em, { align: "center" })); number(g, n); }, { says: t, decoy: true });
  }), page(total, (g) => back(g, r, ends.map((e) => r.scenes[e].ending)), { says: r.back })];
  return { title: r.title, em, sheets, total, order, pageOf, pages };
}
// Where the used part of a page lies on its panel. Every page keeps its outer edge at a printer-safe distance.
export function placeOnPanel(page, paper) { const pw = paper.w / 4, ph = paper.h / 2, spare = (pw - BOX.w - FORE - 4) / 2, fore = FORE + Math.min(2.5, Math.max(0, spare / 2)); return { x: page % 2 ? pw - fore - BOX.w : fore, y: ph - FOOT - BOX.h, w: pw, h: ph }; }
