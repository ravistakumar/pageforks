import test from "node:test";
import assert from "node:assert/strict";
import { checkStory, reach, canFinish, ways, list, odds } from "../src/core/graph.js";

let seed = 11; const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
const randomMap = (n) => Array.from({ length: n }, (_, i) => (i && rnd(3) === 0 ? [] : [...new Set(Array.from({ length: 1 + rnd(3) }, () => rnd(n)))].filter((j) => j !== i)));
const s = (id, ...to) => ({ id, text: "x", choices: to.map((t, i) => ({ text: `${id} ${i}`, to: t })), ending: null }), e = (id, name = id) => ({ id, text: "x", choices: [], ending: name });

test("reachable scenes and dead ends agree with a slow, separate method", () => {
  for (let t = 0; t < 300; t++) {
    const n = 2 + rnd(9), next = randomMap(n), R = next.map((to, i) => next.map((_, j) => i === j || to.includes(j))); // Warshall's closure
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) R[i][j] ||= R[i][k] && R[k][j];
    assert.deepEqual([...reach(next)].sort((a, b) => a - b), next.map((_, j) => j).filter((j) => R[0][j]));
    assert.deepEqual([...canFinish(next)].sort((a, b) => a - b), next.map((_, i) => i).filter((i) => next.some((to, j) => !to.length && R[i][j])));
  }
});
test("ways through the story: known counts", () => {
  const tree = (d) => Array.from({ length: 2 ** (d + 1) - 1 }, (_, i) => (i < 2 ** d - 1 ? [2 * i + 1, 2 * i + 2] : [])); // a full binary tree
  for (const d of [1, 2, 3]) assert.deepEqual(ways(tree(d)), { count: 2 ** d, short: d + 1, long: d + 1 });
  for (const n of [3, 5, 9, 14]) { const w = ways(Array.from({ length: n }, (_, i) => Array.from({ length: n - 1 - i }, (_, k) => i + 1 + k))); assert.deepEqual(w, { count: 2 ** (n - 2), short: 2, long: n }); } // every scene leads to every later one
  assert.deepEqual(ways([[1, 2], [0, 3], [0, 3], []]), { count: 2, short: 3, long: 3 }); // loops are not walked twice
});
test("ways through the story: the same as writing out every single one", () => {
  for (let t = 0; t < 200; t++) { const next = randomMap(2 + rnd(7)), all = list(next, 0, 1e6), w = ways(next); assert.equal(w.count, all.length); if (all.length) { assert.equal(w.short, all[0].length); assert.equal(w.long, all.at(-1).length); } }
});
test("odds: the gambler's ruin has a known exact answer, loops and all", () => {
  // Someone with i coins of N wins or loses one coin at a time. They win everything with chance i/N, after i(N - i) rounds on average.
  for (const N of [2, 3, 5, 10]) for (let i = 1; i < N; i++) {
    const next = Array.from({ length: N + 1 }, (_, k) => (k === 0 || k === N ? [] : [k - 1, k + 1])), o = odds(next, i), win = o.ends.get(N);
    assert.equal(win[0] * BigInt(N), win[1] * BigInt(i)); assert.deepEqual(o.pages, [BigInt(i * (N - i) + 1), 1n]);
  }
});
test("odds: the same as following a crowd of readers step by step, and they add up to exactly 1", () => {
  for (let t = 0; t < 120; t++) {
    const next = randomMap(3 + rnd(8)); next.push([]); if ([...reach(next)].some((i) => !canFinish(next).has(i))) continue;
    let crowd = next.map((_, i) => (i ? 0 : 1)); for (let k = 0; k < 6000; k++) { const after = next.map(() => 0); crowd.forEach((c, i) => { if (!next[i].length) after[i] += c; else for (const j of next[i]) after[j] += c / next[i].length; }); crowd = after; }
    const o = odds(next); let sum = 0; for (const [i, [a, b]] of o.ends) { sum += Number(a) / Number(b); assert.ok(Math.abs(Number(a) / Number(b) - crowd[i]) < 1e-9); } assert.ok(Math.abs(sum - 1) < 1e-12);
  }
});
test("a good story has no problems, and a loop with a way out is fine", () => {
  assert.deepEqual(checkStory([s("a", "b", "c"), s("b", "a", "x"), s("c", "b", "y"), e("x"), e("y")]).problems, []);
});
const broken = {
  "a choice that goes nowhere": [[s("a", "x", "attic"), e("x"), s("b", "x"), e("y")], /goes to "attic", but there is no scene/],
  "a scene nobody can reach": [[s("a", "x", "y"), e("x"), e("y"), s("lost", "x", "y")], /No choice ever leads to the scene "lost"/],
  "an ending nobody can reach": [[s("a", "x", "y"), e("x"), e("y"), e("secret")], /No choice ever leads to the scene "secret"/],
  "a circle without a way out": [[s("a", "x", "b"), s("b", "c", "d"), s("c", "b"), s("d", "b", "c"), e("x"), e("y")], /From "b", "c", "d" there is no way to any ending/],
  "a scene that just stops": [[s("a", "b", "x"), s("b"), e("x"), e("y")], /"b" has no choices and no "ending"/],
  "an ending with choices": [[s("a", "x", "y"), { ...s("x", "a"), ending: "X" }, e("y")], /"x" is an ending, but it also has choices/],
  "two choices to one place": [[s("a", "x", "x"), e("x"), e("y")], /both go to "x", so it is no real choice/],
  "a choice back to its own scene": [[s("a", "a", "x"), e("x"), e("y")], /goes back to the same scene/],
  "only one ending": [[s("a", "b", "x"), s("b", "x"), e("x")], /only one ending/],
  "no ending at all": [[s("a", "b", "c"), s("b", "a", "c"), s("c", "a", "b")], /has no ending/],
  "two endings with one name": [[s("a", "x", "y"), e("x", "Home"), e("y", "home")], /both called/],
  "two choices with the same words": [[{ ...s("a", "x", "y"), choices: [{ text: "Run!", to: "x" }, { text: "run", to: "y" }] }, e("x"), e("y")], /two choices say the same/],
  "a start without a choice": [[s("a", "b"), s("b", "x", "y"), e("x"), e("y")], /has only one choice/],
};
for (const [name, [story, says]] of Object.entries(broken)) test(`finds ${name}`, () => { const { problems } = checkStory(story); assert.match(problems.join("\n"), says); });
test("tells one mistake once", () => {
  assert.equal(checkStory(broken["a scene that just stops"][0].slice(0, 3).concat(e("y"), s("q")).slice(0, 3).concat(e("z"))).problems.filter((p) => /round in circles/.test(p)).length, 0);
  assert.equal(checkStory(broken["a scene nobody can reach"][0]).problems.length, 1);
});
