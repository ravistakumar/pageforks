// The one-sheet, one-cut book, as moving geometry. The sheet has 2 rows of 4 panels. This file knows where every
// panel is at any moment while the sheet is folded, and reads the page order off the finished book.
//
// Space: x to the right, y away from the viewer, z up. The flat sheet stands upright in the plane y = 0 with the
// printed side towards the viewer. Units are one panel: w wide and h high.
//   alpha  the top row folds back over the long middle crease (0 flat, 180 folded, print on the outside)
//   theta  the two ends are pushed together, and the cut opens into a diamond (0 flat, 90 a plus sign)
//   turn   the four double leaves of the plus sign, as angles around the spine. A plus is [0, 90, 180, 270];
//          a closed book is [0, 0, 0, 0], and a leaf that was turned over is at -180.
const RAD = Math.PI / 180, PLUS = [0, 90, 180, 270];
// Which leaf each panel belongs to, by column. In the front (bottom) row and the back (top) row.
const LEAF = { front: [2, 3, 3, 0], back: [2, 1, 1, 0] };
export const PANELS = [0, 1].flatMap((row) => [0, 1, 2, 3].map((col) => ({ row, col })));
export const leafOf = ({ row, col }) => LEAF[row ? "front" : "back"][col];

// Where the four corners of a panel are: [top left, top right, bottom right, bottom left], as seen on the printed sheet.
export function corners({ row, col }, { alpha = 0, theta = 0, turn = PLUS } = {}, w = 1, h = 1) {
  const c = Math.cos(theta * RAD), s = Math.sin(theta * RAD), front = row === 1, side = front ? -1 : 1;
  // The crease lines between the columns, seen from above.
  const plan = [[-w * c - w, 0], [-w * c, 0], [0, side * w * s], [w * c, 0], [w * c + w, 0]];
  let a = plan[col], b = plan[col + 1];
  if (theta === 90) { const at = turn[leafOf({ row, col })] * RAD, tip = [w * Math.cos(at), w * Math.sin(at)], spine = [0, 0]; [a, b] = col === 1 || col === 3 ? [spine, tip] : [tip, spine]; }
  if (front) return [[...a, h], [...b, h], [...b, 0], [...a, 0]];
  const up = Math.cos(alpha * RAD) * h, back = alpha === 180 ? 0 : Math.sin(alpha * RAD) * h;
  return [[a[0], a[1] + back, h + up], [b[0], b[1] + back, h + up], [...b, h], [...a, h]];
}
// The creases that hold the sheet together: pairs of panels, and which corners they share. The cut is the missing pair
// of creases between the rows in columns 1 and 2.
export const CREASES = [
  ...[0, 1].flatMap((row) => [0, 1, 2].map((col) => [{ row, col }, { row, col: col + 1 }, [[1, 0], [2, 3]]])),
  ...[0, 3].map((col) => [{ row: 0, col }, { row: 1, col }, [[3, 0], [2, 1]]]),
];
export const CUT = [1, 2];

const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function facing(k) { const n = cross(sub(k[1], k[0]), sub(k[0], k[3])), l = Math.hypot(...n); return n.map((v) => v / l); } // the way the printed side looks
// Reads the page order off a folded book. The plus sign is walked round once, from the front cover, and every printed
// face is taken in the order in which it is met. "turned" says whether its picture has to be printed upside down.
export function pageOrder() {
  const faces = PANELS.map((p) => {
    const k = corners(p, { alpha: 180, theta: 90 }), n = facing(k), mid = [(k[0][0] + k[2][0]) / 2 + n[0] * 0.05, (k[0][1] + k[2][1]) / 2 + n[1] * 0.05];
    return { ...p, angle: (Math.atan2(mid[1], mid[0]) / RAD + 360) % 360, turned: k[0][2] < k[3][2] };
  });
  // The cover is the face just before angle 0: the front of the first leaf.
  return faces.sort((a, b) => ((a.angle + 45) % 360) - ((b.angle + 45) % 360)).map((f, i) => ({ row: f.row, col: f.col, turned: f.turned, page: i + 1 }));
}
export const ORDER = pageOrder();

// Which page of the book is printed on which panel of which sheet. A 16-page book is two such books, the second one
// slipped into the middle of the first: the outer sheet holds pages 1-4 and 13-16, the inner sheet 5-12.
export function impose(sheets) {
  return Array.from({ length: sheets }, (_, s) => ORDER.map((o) => ({ ...o, page: o.page <= 4 ? o.page + 4 * s : o.page + 8 * (sheets - 1) - 4 * s })));
}
// The leaf of the whole book (0, 1, 2 ...) that a sheet's own leaf (0 to 3) becomes.
export const bookLeaf = (sheets, s, leaf) => (leaf < 2 ? leaf + 2 * s : leaf + 4 * (sheets - 1) - 2 * s);
export const PLUS_TURN = PLUS;
