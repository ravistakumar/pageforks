// The story as a map of scenes. Everything here is exact: counting, not guessing.
// A story is a list of scenes; next[i] holds the scenes that scene i leads to. A scene without any is an ending.
export function reach(next, from = 0) { const seen = new Set([from]), todo = [from]; while (todo.length) for (const j of next[todo.pop()]) if (!seen.has(j)) { seen.add(j); todo.push(j); } return seen; }
// Scenes from which some way leads to an ending. From any other scene a reader is stuck forever.
export function canFinish(next) { const good = new Set(next.flatMap((n, i) => (n.length ? [] : [i]))); for (let more = true; more;) { more = false; next.forEach((n, i) => { if (!good.has(i) && n.some((j) => good.has(j))) { good.add(i); more = true; } }); } return good; }

// All ways from the start to an ending that visit no scene twice: how many, the shortest and the longest, in pages.
export function ways(next, start = 0) {
  const memo = new Map();
  const go = (i, been) => {
    if (!next[i].length) return { count: 1, short: 1, long: 1 };
    const key = been * 32 + i; if (memo.has(key)) return memo.get(key);
    const r = { count: 0, short: Infinity, long: 0 };
    for (const j of next[i]) { if (been & (1 << j)) continue; const q = go(j, been | (1 << j)); r.count += q.count; r.short = Math.min(r.short, q.short + 1); if (q.count) r.long = Math.max(r.long, q.long + 1); }
    memo.set(key, r); return r;
  };
  return go(start, 1 << start);
}
export function list(next, start = 0, most = 200) { // the ways themselves, shortest first
  const out = [], go = (path) => { if (out.length >= most) return; const i = path.at(-1); if (!next[i].length) { out.push(path); return; } for (const j of next[i]) if (!path.includes(j)) go([...path, j]); };
  go([start]); return out.sort((a, b) => a.length - b.length);
}

// Exact fractions, because 1/3 is not 0.333.
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const F = (a, b = 1n) => { if (b < 0n) { a = -a; b = -b; } const g = gcd(a, b) || 1n; return [a / g, b / g]; };
const mul = (p, q) => F(p[0] * q[0], p[1] * q[1]), sub = (p, q) => F(p[0] * q[1] - q[0] * p[1], p[1] * q[1]), div = (p, q) => F(p[0] * q[1], p[1] * q[0]);
// If a reader picks every choice at random, each equally likely, how often do they get each ending, and how many
// pages do they read on average? For a story with loops these are the solution of a set of linear equations
// (an absorbing Markov chain), solved here with exact fractions.
export function odds(next, start = 0) {
  const ends = next.flatMap((n, i) => (n.length ? [] : [i])), mid = [...reach(next, start)].filter((i) => next[i].length), at = new Map(mid.map((i, k) => [i, k]));
  if (!mid.length) return { ends: new Map([[start, [1n, 1n]]]), pages: [1n, 1n] };
  // Row k: x_k - sum over choices of x_j / n = (chance to step right into each ending | 1 page)
  const rows = mid.map((i) => { const p = F(1n, BigInt(next[i].length)), row = [...mid.map((j) => F(i === j ? 1n : 0n)), ...ends.map(() => F(0n)), F(1n)]; for (const j of next[i]) { if (at.has(j)) row[at.get(j)] = sub(row[at.get(j)], p); else { const c = mid.length + ends.indexOf(j); row[c] = sub(row[c], F(-p[0], p[1])); } } return row; });
  for (let c = 0; c < mid.length; c++) {
    const r = rows.findIndex((row, i) => i >= c && row[c][0] !== 0n); if (r < 0) return null; // no way out of a loop
    [rows[c], rows[r]] = [rows[r], rows[c]]; const lead = rows[c][c]; rows[c] = rows[c].map((v) => div(v, lead));
    rows.forEach((row, i) => { if (i !== c && row[c][0] !== 0n) { const f = row[c]; rows[i] = row.map((v, k) => (rows[c][k][0] === 0n ? v : sub(v, mul(f, rows[c][k])))); } });
  }
  const row = rows[at.get(start)], last = row.at(-1);
  return { ends: new Map(ends.map((e, k) => [e, row[mid.length + k]])), pages: F(last[0] + last[1], last[1]) }; // plus the ending's own page
}

export function checkStory(scenes) {
  const problems = [], id = new Map(scenes.map((s, i) => [s.id, i])), q = (i) => `"${scenes[i].id}"`, names = (l) => l.map(q).join(", ");
  scenes.forEach((s, i) => {
    if (s.ending !== null && s.choices.length) problems.push(`Scene ${q(i)} is an ending, but it also has choices. Remove one of the two.`);
    if (s.ending === null && !s.choices.length) problems.push(`Scene ${q(i)} has no choices and no "ending", so the reader is left hanging. Give it choices, or a name for the ending.`);
    const to = new Map(), said = new Set();
    for (const c of s.choices) {
      if (!id.has(c.to)) problems.push(`In scene ${q(i)}, the choice "${c.text}" goes to "${c.to}", but there is no scene with that id.`);
      else if (c.to === s.id) problems.push(`In scene ${q(i)}, the choice "${c.text}" goes back to the same scene. Send it somewhere else.`);
      else if (to.has(c.to)) problems.push(`In scene ${q(i)}, the choices "${to.get(c.to)}" and "${c.text}" both go to "${c.to}", so it is no real choice. Send one of them somewhere else.`);
      to.set(c.to, c.text); const t = c.text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); if (said.has(t)) problems.push(`In scene ${q(i)}, two choices say the same: "${c.text}".`); said.add(t);
    }
  });
  const next = scenes.map((s) => (s.ending !== null ? [] : [...new Set(s.choices.map((c) => id.get(c.to)).filter((j) => j !== undefined))])), bad = new Set();
  const seen = reach(next), lost = scenes.map((_, i) => i).filter((i) => !seen.has(i));
  if (lost.length) { problems.push(`No choice ever leads to ${lost.length > 1 ? "the scenes" : "the scene"} ${names(lost)}. Add a choice that goes there, or leave it out.`); lost.forEach((i) => bad.add(i)); }
  // An empty scene was reported already. Here it counts as an ending, so that one mistake is told once.
  const fine = canFinish(next), trap = [...seen].filter((i) => !fine.has(i));
  if (trap.length) { problems.push(`From ${names(trap)} there is no way to any ending: the reader goes round in circles forever. Add a choice that leads out.`); trap.forEach((i) => bad.add(i)); }
  const ends = scenes.map((_, i) => i).filter((i) => scenes[i].ending !== null), called = new Map();
  if (ends.length < 2) problems.push(`The story has ${ends.length ? "only one ending" : "no ending"}. It needs at least 2 different ones, or the choices don't matter.`);
  for (const i of ends) { const n = scenes[i].ending.toLowerCase(); if (called.has(n)) problems.push(`Two endings are both called "${scenes[i].ending}". Give each ending its own name.`); called.set(n, i); }
  if (scenes[0]?.ending === null && scenes[0].choices.length === 1) problems.push(`The first scene ${q(0)} has only one choice. Start with a real choice of 2 or 3.`);
  scenes.forEach((s, i) => { if ((s.ending === null && !s.choices.length) || s.choices.some((c) => !id.has(c.to))) bad.add(i); });
  return { problems, next, ends, bad };
}
