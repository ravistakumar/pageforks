// A hand-lettered alphabet, drawn as pen strokes for this project. Because every letter is a drawing with a known
// width, the text that was checked is exactly the text that gets printed, on every computer.
// Units: 100 to the em, baseline at 0, small letters 50 high, capitals 72 high, y goes up.
// s = smooth line through points, l = straight lines, c = closed smooth line, o = oval (middle, radii), d = dot.
const RAW = {
  a: "s 36 40 22 50 6 41 1 22 8 4 21 1 36 16;s 36 50 36 14 39 3 45 2", b: "l 2 74 2 1;s 2 34 14 49 30 46 37 26 30 5 15 0 2 12", c: "s 34 40 21 50 6 43 1 25 7 6 20 0 34 9",
  d: "s 36 36 22 49 7 44 1 24 8 5 20 0 36 14;l 36 74 36 1", e: "s 2 25 20 26 35 29 32 44 19 50 6 42 1 24 7 6 21 0 35 9", f: "s 31 69 21 75 13 66 12 48 12 1;l 1 47 26 47",
  g: "s 36 38 22 50 7 43 1 26 8 8 20 4 36 18;s 36 50 36 18 35 -10 22 -24 4 -17", h: "l 2 74 2 1;s 2 32 15 48 29 46 34 32 34 1", i: "l 2 49 2 1;d 2 67", j: "s 13 49 13 3 10 -17 0 -21;d 13 67",
  k: "l 2 74 2 1;l 29 47 3 19;l 12 28 32 1", l: "s 2 74 2 14 5 3 13 1", m: "l 2 49 2 1;s 2 34 13 48 24 46 28 33 28 1;s 28 34 39 48 50 46 54 33 54 1", n: "l 2 49 2 1;s 2 32 15 48 29 46 34 32 34 1",
  o: "o 20 25 19 25", p: "l 2 49 2 -24;s 2 36 14 49 30 46 37 26 30 5 15 0 2 10", q: "s 36 38 22 50 7 44 1 25 8 5 20 0 36 13;l 36 49 36 -24", r: "l 2 49 2 1;s 2 30 11 44 25 49",
  s: "s 28 41 17 50 5 44 5 33 16 26 28 18 27 5 14 0 1 7", t: "s 12 68 12 14 16 2 27 3;l 1 48 26 48", u: "s 2 49 2 16 8 2 20 1 33 14;l 33 49 33 1", v: "l 1 49 17 1 33 49", w: "l 1 49 13 1 26 38 39 1 51 49",
  x: "l 2 49 32 1;l 31 49 1 1", y: "l 2 49 18 12;s 34 49 18 12 8 -16 0 -22", z: "l 2 48 31 48 2 2 33 2",
  A: "l 1 1 23 72 46 1;l 9 24 38 24", B: "l 3 72 3 1;s 3 72 26 71 35 57 26 41 3 39;s 3 39 30 38 40 20 28 3 3 1", C: "s 45 60 29 73 9 62 1 36 9 10 28 0 46 11", D: "l 3 72 3 1;s 3 72 28 69 46 48 45 24 28 4 3 1",
  E: "l 38 72 3 72 3 1 40 1;l 3 38 32 38", F: "l 38 72 3 72 3 1;l 3 38 31 38", G: "s 46 60 30 73 10 62 1 36 9 9 28 0 47 12;l 30 33 47 33 47 12", H: "l 3 72 3 1;l 43 72 43 1;l 3 38 43 38", I: "l 1 72 23 72;l 12 72 12 1;l 1 1 23 1",
  J: "s 28 72 28 20 22 3 10 1 1 12", K: "l 3 72 3 1;l 38 72 4 32;l 15 43 41 1", L: "l 3 72 3 1 37 1", M: "l 2 1 7 72 28 26 49 72 54 1", N: "l 3 1 3 72 42 1 42 72", O: "o 28 36 27 36", P: "l 3 72 3 1;s 3 72 28 71 38 54 28 36 3 34",
  Q: "o 28 36 27 36;l 36 16 56 -4", R: "l 3 72 3 1;s 3 72 28 71 38 54 28 36 3 34;l 20 35 41 1", S: "s 38 61 23 73 7 65 5 49 20 39 36 29 40 13 25 0 1 9", T: "l 1 72 45 72;l 23 72 23 1", U: "s 3 72 3 24 10 4 23 0 36 4 43 24 43 72",
  V: "l 1 72 22 1 44 72", W: "l 1 72 15 1 33 56 50 1 64 72", X: "l 3 72 41 1;l 40 72 1 1", Y: "l 1 72 21 38;l 42 72 21 38 21 1", Z: "l 3 72 39 72 2 1 41 1",
  0: "o 21 36 20 36", 1: "l 2 56 17 72 17 1", 2: "s 2 56 10 71 27 71 34 56 25 34 2 2;l 2 1 37 1", 3: "s 3 64 17 73 32 66 31 48 14 40;s 14 40 35 36 37 15 22 0 1 8", 4: "l 29 1 29 72 1 22 41 22",
  5: "l 33 72 8 72 5 42;s 5 42 20 47 35 38 36 17 22 0 2 7", 6: "s 32 69 14 56 3 28 8 6 21 0 35 9 36 28 22 40 5 28", 7: "l 2 72 37 72 13 1", 8: "c 20 40 6 48 6 64 20 73 34 64 34 48 20 40 5 30 3 10 20 0 37 10 35 30", 9: "s 35 47 21 34 5 43 5 62 20 73 34 64 36 44 30 18 14 1",
  ".": "d 3 3", ",": "s 6 5 6 -4 1 -12", "!": "l 4 72 4 22;d 4 3", "?": "s 2 58 10 72 27 71 32 56 24 43 16 34 16 22;d 16 3", "'": "l 3 74 2 55", '"': "l 3 74 2 55;l 15 74 14 55", "’": "s 6 75 7 66 1 56", "‘": "s 6 75 1 66 4 56",
  "”": "s 6 75 7 66 1 56;s 19 75 20 66 14 56", "“": "s 6 75 1 66 4 56;s 19 75 14 66 17 56", "-": "l 2 27 22 27", "–": "l 2 27 34 27", "—": "l 2 27 52 27", ":": "d 3 8;d 3 40", ";": "s 6 7 6 -3 1 -11;d 5 40",
  "(": "s 14 78 4 58 2 30 5 2 15 -14", ")": "s 2 78 12 58 14 30 11 2 1 -14", "&": "s 45 2 14 46 12 64 24 72 33 62 26 48 6 26 4 10 16 0 32 6 44 28", "/": "l 2 -8 28 76", "+": "l 2 32 38 32;l 20 50 20 14", "=": "l 2 40 36 40;l 2 22 36 22",
  "*": "l 14 72 14 44;l 2 65 26 51;l 26 65 2 51", "#": "l 14 70 8 2;l 32 70 26 2;l 3 47 38 47;l 1 25 36 25", "%": "o 10 58 9 13;o 40 14 9 13;l 40 70 10 2", "$": "s 35 58 20 67 6 58 8 43 20 37 34 29 34 13 20 5 2 13;l 20 78 20 -6",
  "£": "s 36 60 26 73 14 66 12 48 12 20 2 2;l 2 2 38 2;l 2 36 30 36", "€": "s 44 60 30 72 14 60 9 36 14 11 30 0 45 10;l 1 44 32 44;l 1 28 30 28", "…": "d 3 3;d 19 3;d 35 3", "×": "l 3 42 31 12;l 31 42 3 12", "°": "o 9 62 8 10",
  "_": "l 1 -8 38 -8", "~": "s 1 24 10 32 22 26 32 20 40 28", "<": "l 32 50 3 28 32 6", ">": "l 3 50 32 28 3 6", "@": "s 42 26 32 40 20 30 24 14 36 16 43 30;s 43 44 41 18 54 18 58 38 44 62 20 62 2 38 8 6 30 -6 48 0", "[": "l 14 76 3 76 3 -12 14 -12", "]": "l 2 76 13 76 13 -12 2 -12",
  "♥": "c 22 4 2 28 4 48 14 52 22 40 30 52 40 48 42 28", "★": "l 24 70 31 46 52 46 35 31 42 6 24 21 6 6 13 31 -4 46 17 46 24 70", "→": "l 2 28 46 28;l 32 42 46 28 32 14", "•": "d 8 27", "¡": "d 4 48;l 4 28 4 -22", "¿": "d 18 48;s 18 28 18 16 6 4 4 -12 16 -23 32 -14",
  "«": "l 16 44 3 26 16 8;l 32 44 19 26 32 8", "»": "l 3 44 16 26 3 8;l 19 44 32 26 19 8", ß: "s 2 1 2 56 10 73 26 70 28 54 18 42 32 28 32 8 14 2", æ: "s 30 36 18 49 5 42 1 22 8 3 20 2 31 18;s 31 25 46 26 58 31 54 46 42 50 32 38 31 20 38 3 50 0 60 8", œ: "o 19 25 18 25;s 37 25 52 26 64 31 60 46 48 50 38 38 37 20 44 3 56 0 66 8",
  ø: "o 20 25 19 25;l 3 -4 37 54", Ø: "o 28 36 27 36;l 6 -4 50 76", Æ: "l 1 1 32 72 66 72;l 32 72 32 1 66 1;l 12 26 32 26;l 32 38 58 38", Œ: "o 28 36 27 36;l 90 72 55 72 55 1 90 1;l 55 38 82 38", ł: "l 9 74 9 1;l 1 28 18 44", Ł: "l 8 72 8 1 42 1;l 0 28 24 46", đ: "s 36 36 22 49 7 44 1 24 8 5 20 0 36 14;l 36 74 36 1;l 22 62 46 62", ı: "l 2 49 2 1",
  ð: "s 36 28 22 46 6 38 1 22 8 4 20 0 34 10 36 30 24 60 8 74;l 6 56 30 68", þ: "l 2 74 2 -24;s 2 36 14 49 30 46 37 26 30 5 15 0 2 10",
};
// Accents, drawn around x = 0. Those above sit on a letter 50 high and move up for capitals.
const MARKS = { "\u0300": "l -8 74 5 62", "\u0301": "l 8 74 -5 62", "\u0302": "l -10 62 0 73 10 62", "\u0303": "s -12 64 -5 71 4 65 12 71", "\u0304": "l -10 67 10 67", "\u0306": "s -10 72 0 63 10 72", "\u0307": "d 0 67", "\u0308": "d -9 67;d 9 67", "\u030a": "o 0 69 6 6", "\u030b": "l -2 74 -9 62;l 12 74 5 62", "\u030c": "l -10 73 0 62 10 73", "\u0327": "s 0 0 5 -8 -1 -15 -8 -13", "\u0328": "s 4 0 -4 -8 0 -16 8 -14", "\u0326": "s 2 -8 2 -14 -4 -20" };
const SAME = { "\u00a0": " ", "\t": " ", "‑": "-", "−": "-", "`": "'", "´": "'", "‚": ",", "„": "\"", "❤": "♥", "☆": "★", "·": "•", "➜": "→", "Đ": "D", "Ð": "D", "\ufe0f": "", "\u200b": "", "\u200d": "" };

export function spline(p, closed = false, steps = 5) { // a smooth line through all points (Catmull-Rom)
  const n = p.length, out = [], at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  if (n < 3 && !closed) return p.map((q) => [...q]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k++) { const t = k / steps, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([f(0), f(1)]); }
  }
  out.push([...(closed ? out[0] : p[n - 1])]); return out;
}
export const oval = (cx, cy, rx, ry, n = 22) => Array.from({ length: n + 1 }, (_, i) => [cx + rx * Math.sin((i / n) * 2 * Math.PI), cy + ry * Math.cos((i / n) * 2 * Math.PI)]);
function strokes(raw) {
  return raw.split(";").map((s) => {
    const [kind, ...v] = s.trim().split(" "), n = v.map(Number), p = []; for (let i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]);
    if (kind === "o") return { p: oval(n[0], n[1], n[2], n[3]) }; if (kind === "d") return { p: [p[0], p[0]], dot: true }; return { p: kind === "l" ? p : spline(p, kind === "c") };
  });
}
const glyphs = new Map(), SIDE = 6.5;
for (const [ch, raw] of Object.entries(RAW)) { const st = strokes(raw), xs = st.flatMap((s) => s.p.map((q) => q[0])); glyphs.set(ch, { st, lo: Math.min(...xs), wide: Math.max(...xs) - Math.min(...xs) + SIDE * 2 }); }
const marks = Object.fromEntries(Object.entries(MARKS).map(([k, v]) => [k, strokes(v)]));

// Text as a list of [letter, accents]. Unknown letters are returned so that somebody can be told.
function letters(text) {
  const out = [], unknown = new Set();
  for (const raw of text) {
    const c = raw in SAME ? SAME[raw] : raw; if (c === "") continue; if (c === " " || glyphs.has(c)) { out.push([c, []]); continue; }
    const [base, ...rest] = [...c.normalize("NFD")]; if (!rest.length && marks[base] && out.length) { out.at(-1)[1].push(base); continue; }
    if (glyphs.has(base) && rest.every((m) => marks[m])) out.push([base, rest]); else unknown.add(raw);
  }
  return { out, unknown: [...unknown] };
}
export const unknownLetters = (text) => letters(text).unknown;
const SPACE = 25;
export const width = (text, em, track = 0) => letters(text).out.reduce((a, [c]) => a + track + (c === " " ? SPACE : glyphs.get(c).wide), 0) * em / 100;
// The pen strokes of one line of text. x and y are the start of the baseline, and y goes down here, as on a page.
export function write(text, x, y, em, track = 0) {
  const k = em / 100, out = []; let at = 0, n = 0;
  for (const [c, acc] of letters(text).out) {
    if (c === " ") { at += SPACE + track; continue; } const g = glyphs.get(c), tall = /[A-ZÆŒØŁbdfhklt]/.test(c) ? 24 : 0, base = c === "i" || c === "j" ? (acc.some((m) => "\u0327\u0328\u0326".includes(m)) || !acc.length ? g.st : g.st.filter((s) => !s.dot)) : g.st;
    const turn = Math.sin(n * 2.4 + c.charCodeAt(0)) * 0.018, dy = Math.sin(n * 1.7 + c.charCodeAt(0) * 3) * 0.8; n++; const mid = g.lo + (g.wide - SIDE * 2) / 2;
    const put = (s, ox, oy) => out.push({ dot: s.dot, p: s.p.map(([a, b]) => [x + (at + SIDE - g.lo + ox + a - b * turn) * k, y - (b + oy + dy + (a - 20) * turn) * k]) });
    for (const s of base) put(s, 0, 0); for (const m of acc) for (const s of marks[m]) put(s, mid, "\u0327\u0328\u0326".includes(m) ? 0 : tall); at += g.wide + track;
  }
  return out;
}
// Breaks text into lines that fit. A word that is wider than the whole line is split.
export function wrap(text, wide, em, track = 0) {
  const lines = []; let line = "";
  for (let word of text.split(/\s+/).filter(Boolean)) {
    if (width(line ? `${line} ${word}` : word, em, track) <= wide) { line = line ? `${line} ${word}` : word; continue; }
    if (line) lines.push(line); line = "";
    while (width(word, em, track) > wide) { const all = [...word]; let n = all.length - 1; while (n > 1 && width(all.slice(0, n).join("") + "-", em, track) > wide) n--; lines.push(`${all.slice(0, n).join("")}-`); word = all.slice(n).join(""); }
    line = word;
  }
  if (line) lines.push(line); return lines;
}
export const LETTERS = [...glyphs.keys()];
