// The page that shows how to fold. The pictures of the paper come from the same geometry that proves the page order.
import { Pen } from "./pen.js";
import { spline, wrap } from "./font.js";
import { PANELS, corners } from "./fold.js";
const STEPS = [
  ["Turn the sheet so that the cover stands upright. Halve the longer side, three times. Open it: 8 boxes.", { alpha: 0 }, 0.95],
  ["Fold it once, short side to short side. Cut from the fold along the dashed line, to the middle.", "cut", 1],
  ["Open it. Fold the top half back, behind the bottom half. The pictures stay outside.", { alpha: 150 }, 1],
  ["Hold both ends and push them together. The cut opens, and you get a plus sign.", { alpha: 180, theta: 58 }, 1.25],
  ["Keep the cover in front. Swing all other pages round behind it. Press flat.", { alpha: 180, theta: 90, turn: [0, 28, 70, 130] }, 1.45],
  ["Done: page 2 is behind the cover. Hide the page next to yours with your hand.", { alpha: 180, theta: 90, turn: [0, 7, 14, 21] }, 1.5],
];
const TWO = "The coloured box is the cover. On sheet 2 it is page 5. Fold both sheets like this. Then open the first book after page 4, slip the second one in, and hold them with a staple or a rubber band around the spine.";
export function foldPage(sheets) { // 190 x 257 mm, safe on A4 and Letter
  const g = new Pen({ shake: 0.25 }); g.text("How to fold your book", 95, 14, 13, { align: "center", bold: 1.6 });
  STEPS.forEach(([say, how, k], i) => {
    const x = (i % 2) * 97, y = 24 + Math.floor(i / 2) * 68; g.within({ x, y: y + 9, k: 1 }, "c", (p) => p.O(5, 4.5, 5, 5, "c")); g.text(String(i + 1), x + 5, y + 6.6, 6, { align: "center", bold: 1.6 }); wrap(say, 80, 4.3).forEach((l, j) => g.text(l, x + 13, y + 5.6 + j * 5.4, 4.3));
    const cx = x + 47, cy = y + 42; if (how === "cut") { g.within({ x: cx - 17, y: cy + 20, k: 1 }, "w", (p) => { p.P([0, 0, 34, 0, 34, 40, 0, 40], "w");  for (let q = 0; q < 4; q++) p.L([q * 4.4, 20, q * 4.4 + 2.6, 20], { w: 0.8 }); p.L([17, 0, 17, 40], { stroke: "l", w: 0.5 }); p.L([17, 20, 34, 20], { stroke: "l", w: 0.5 }); scissors(p, -4, 20); }); g.text("fold", cx - 20, cy - 10, 4.3, { align: "right" }); return; }
    const look = 0.42, high = 0.44, w = 15, h = 21, see = ([a, b, c]) => [cx + (a * Math.cos(look) + b * Math.sin(look)) * k, cy + 15 - (c * Math.cos(high) - (a * Math.sin(look) - b * Math.cos(look)) * Math.sin(high)) * k];
    const deep = ([a, b]) => a * Math.sin(look) - b * Math.cos(look), all = PANELS.flatMap((p) => corners(p, how, w, h).map(see)), mid = (i) => { const l = all.map((q) => q[i]); return (Math.min(...l) + Math.max(...l)) / 2; }, dx = cx - mid(0), dy = cy + 1 - mid(1); // in the middle of its box
    PANELS.map((p) => ({ p, k: corners(p, how, w, h) })).sort((a, b) => a.k.reduce((t, q) => t + deep(q), 0) - b.k.reduce((t, q) => t + deep(q), 0)).forEach(({ p, k: c }) => { const s = c.map(see), area = (s[1][0] - s[0][0]) * (s[3][1] - s[0][1]) - (s[1][1] - s[0][1]) * (s[3][0] - s[0][0]); g.add(s.map(([a, b]) => [a + dx, -b - dy]), { closed: true, fill: area > 0 ? (p.row === 1 && p.col === 3 ? "c" : "w") : "l" }); });
    if (i === 3) for (const d of [-1, 1]) arrow(g, [[cx + d * 42, -cy + d * 3 + 1], [cx + d * 31, -cy + d * 1 + 1]]);
    if (i === 4) { arrow(g, [[cx - 24, -cy + 14], [cx - 17, -cy + 23], [cx - 4, -cy + 27], [cx + 10, -cy + 24]]); }
    if (i === 0) { const a = see(corners({ row: 0, col: 1 }, how, w, h)[3]), b = see(corners({ row: 0, col: 2 }, how, w, h)[2]); g.add([[a[0] + dx, -a[1] - dy], [b[0] + dx, -b[1] - dy]], { w: 0.9 }); }
  });
  let y = 232; wrap(sheets > 1 ? TWO : "The coloured box in the pictures is the cover.", 186, 4.3).forEach((l) => { g.text(l, 0, y, 4.3); y += 5.6; }); g.text("Print at 100%, not \u201cfit to page\u201d. The line on the back cover should be 5 cm long.", 0, 254, 4.3); return g.items;
}
function arrow(g, p) { g.add(p.length > 2 ? spline(p) : p, { w: 0.6 }); const [a, b] = p.slice(-2), t = Math.atan2(b[1] - a[1], b[0] - a[0]); g.add([-0.5, 0, 0.5].map((q) => (q ? [b[0] - Math.cos(t + q) * 3, b[1] - Math.sin(t + q) * 3] : b)), { w: 0.6 }); }
export function scissors(g, x, y) { g.O(x - 5, y + 2.2, 1.9, 1.5, "w"); g.O(x - 5, y - 2.2, 1.9, 1.5, "w"); g.L([x - 3.4, y + 1.6, x + 3, y - 1.1]); g.L([x - 3.4, y - 1.6, x + 3, y + 1.1]); }
