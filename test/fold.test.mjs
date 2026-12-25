import test from "node:test";
import assert from "node:assert/strict";
import { ORDER, PANELS, CREASES, corners, facing, impose, leafOf, bookLeaf } from "../src/core/fold.js";

const near = (a, b, m) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, m)), dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const rows = (l) => [0, 1].map((r) => l.filter((o) => o.row === r).sort((a, b) => a.col - b.col));
// Every moment of the folding: the fold over the long crease, the push into a plus sign, and the wrapping into a book.
const moments = []; for (let i = 0; i <= 20; i++) { const t = i / 20; moments.push({ alpha: 180 * t }, { alpha: 180, theta: 90 * t }, { alpha: 180, theta: 90, turn: [0, 90, 180, 270].map((a) => a * (1 - t)) }); }

test("the page order read off the folded paper is the well-known layout of the 8-page one-cut book", () => {
  // Written down by hand from the usual printed template: 5 4 3 2 upside down on top, 6 7 back front below.
  const [top, bottom] = rows(ORDER);
  assert.deepEqual(top.map((o) => [o.page, o.turned]), [[5, true], [4, true], [3, true], [2, true]]); assert.deepEqual(bottom.map((o) => [o.page, o.turned]), [[6, false], [7, false], [8, false], [1, false]]);
});
test("a second way to get the order: after the cut the sheet is a ring of 8 panels, and a book is that ring in zigzag", () => {
  const ring = []; let at = [1, 3], from = null; // walk from the front cover over the creases that are left, first over the short end
  const joined = (a, b) => CREASES.some(([p, q]) => [[p, q], [q, p]].some(([x, y]) => x.row === a[0] && x.col === a[1] && y.row === b[0] && y.col === b[1]));
  while (ring.length < 8) { ring.push(at); const go = PANELS.map((p) => [p.row, p.col]).filter((b) => joined(at, b) && `${b}` !== `${from}`); const step = ring.length === 1 ? go.find((b) => b[0] === 0) : go[0]; from = at; at = step; }
  assert.deepEqual(at, [1, 3]); assert.deepEqual(ring.map(([row, col]) => ORDER.find((o) => o.row === row && o.col === col).page), [1, 2, 3, 4, 5, 6, 7, 8]);
});
test("the paper never stretches or tears while it is folded: panels keep their shape and creases stay closed", () => {
  for (const m of moments) {
    for (const p of PANELS) { const k = corners(p, m, 74.25, 105); for (const [a, b, d] of [[0, 1, 74.25], [1, 2, 105], [2, 3, 74.25], [3, 0, 105], [0, 2, Math.hypot(74.25, 105)], [1, 3, Math.hypot(74.25, 105)]]) assert.ok(Math.abs(dist(k[a], k[b]) - d) < 1e-9, JSON.stringify([p, m])); }
    for (const [p, q, pairs] of CREASES) for (const [a, b] of pairs) near(corners(p, m)[a], corners(q, m)[b], JSON.stringify([p, q, m]));
  }
  assert.equal(CREASES.length, 8); // 10 creases between 8 panels, minus the 2 that are cut
});
test("in the finished book all pages stand upright and lie on top of each other", () => {
  for (const o of ORDER) { const k = corners(o, { alpha: 180, theta: 90, turn: [0, 0, 0, 0] }), top = o.turned ? k[2] : k[0], bottom = o.turned ? k[1] : k[3]; assert.ok(Math.abs(top[2] - 1) < 1e-9 && Math.abs(bottom[2]) < 1e-9, `page ${o.page} is upside down`); }
});
test("odd pages open on the right, even pages on the left, and every pair meets at the spine", () => {
  for (const o of ORDER) {
    // Open the book at this page: turned leaves lie at -180 degrees, the others at 0. The reader looks along +y.
    const open = Math.floor(o.page / 2), k = corners(o, { alpha: 180, theta: 90, turn: [0, 1, 2, 3].map((l) => (l < open ? -180 : 0)) }), mid = (k[0][0] + k[2][0]) / 2; assert.ok(facing(k)[1] < -0.999, `page ${o.page} looks away`); assert.equal(Math.sign(mid), o.page % 2 ? 1 : -1);
    const left = o.turned ? k[2] : k[0], right = o.turned ? k[3] : k[1]; assert.ok(right[0] > left[0], `page ${o.page} is mirrored`); assert.equal(leafOf(o), Math.floor((o.page - 1) / 2));
  }
});
test("two sheets, one inside the other, make pages 1 to 16", () => {
  const [outer, inner] = impose(2), read = (l) => [...l].sort((a, b) => ORDER.findIndex((o) => o.row === a.row && o.col === a.col) - ORDER.findIndex((o) => o.row === b.row && o.col === b.col)).map((o) => o.page), a = read(outer), b = read(inner);
  assert.deepEqual([...a.slice(0, 4), ...b, ...a.slice(4)], Array.from({ length: 16 }, (_, i) => i + 1)); // put the second book in the middle of the first
  impose(2).forEach((sheet, s) => sheet.forEach((o) => assert.equal(bookLeaf(2, s, leafOf(o)), Math.floor((o.page - 1) / 2))));
});
test("the paper never jumps: each part of the folding starts exactly where the last one ended", () => {
  for (const [a, b] of [[{ alpha: 180 }, { alpha: 180, theta: 0 }], [{ alpha: 180, theta: 90 - 1e-7 }, { alpha: 180, theta: 90 }], [{ alpha: 180 - 1e-7 }, { alpha: 180 }]]) for (const p of PANELS) corners(p, a).forEach((v, i) => assert.ok(dist(v, corners(p, b)[i]) < 1e-6, JSON.stringify([p, a])));
});
