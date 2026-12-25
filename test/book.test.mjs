import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseRecipe, RecipeError, MAX, SPOTS, COLORS } from "../src/core/recipe.js";
import { judge, facts } from "../src/core/report.js";
import { BOX, EM, PAPERS, placeOnPanel, sizeProblem, shuffle, giveaway } from "../src/core/book.js";
import { width, write, wrap, unknownLetters, LETTERS } from "../src/core/font.js";
import { STAMPS, STAMP_NAMES, PLACES, PLACE_NAMES, MOODS, face } from "../src/core/stamps.js";
import { Pen, toSvg } from "../src/core/pen.js";
import { foldPage } from "../src/core/steps.js";
import { EXAMPLE, GUIDE } from "../src/core/prompt.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), examples = fs.readdirSync(path.join(root, "examples")).map((f) => [f, fs.readFileSync(path.join(root, "examples", f), "utf8")]);
const box = (items) => { const p = items.flatMap((i) => i.p.map(([x, y]) => [x - i.w / 2, x + i.w / 2, y - i.w / 2, y + i.w / 2])); return [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1])), Math.min(...p.map((q) => q[2])), Math.max(...p.map((q) => q[3]))]; };
const problems = (r) => { try { return judge(parseRecipe(r)).problems; } catch (e) { if (e instanceof RecipeError) return e.problems; throw e; } };
const small = () => JSON.parse(EXAMPLE);

for (const [name, text] of [...examples, ["the example in the guide", EXAMPLE]]) test(`${name} works, and its text really stays on the page`, () => {
  const r = judge(parseRecipe(text)); assert.deepEqual(r.problems, []); assert.ok(r.works); const recipe = parseRecipe(text);
  assert.equal(r.book.pages.length, r.sheets * 8); r.book.pages.forEach((p, i) => assert.equal(p.n, i + 1)); assert.equal(r.book.pages[1].scene, 0); assert.ok(r.book.em >= EM.min);
  for (const p of r.book.pages) {
    const [x0, x1, y0, y1] = box(p.items.filter((i) => i.words)); assert.ok(x0 > -0.3 && x1 < BOX.w + 0.3 && y0 > -0.3 && y1 < BOX.h + 0.9, `page ${p.n}: ${[x0, x1, y0, y1]}`); const all = box(p.items); assert.ok(all[0] > -4 && all[1] < BOX.w + 4 && all[2] > -4 && all[3] < BOX.h + 1, `drawing on page ${p.n}: ${all}`); // drawings may lean out a little
    p.hits.forEach((h, k) => { assert.ok(h.x >= 0 && h.y >= 0 && h.x + h.w <= BOX.w && h.y + h.h <= BOX.h - 3.5); if (k) assert.ok(h.y > p.hits[k - 1].y + p.hits[k - 1].h); });
    if (p.scene !== null) assert.deepEqual(p.hits.map((h) => [h.text, recipe.scenes[r.book.pages[h.page - 1].scene].id]), recipe.scenes[p.scene].choices.map((c) => [c.text, c.to])); // the number leads to the right scene
    for (const h of p.hits) assert.notEqual(h.page >> 1, p.n >> 1, "a choice leads to the page next to it");
  }
  for (const f of facts(r)) assert.ok(f.length > 20);
});
test("measured text is the text that is drawn: strokes end where the width says", () => {
  for (const t of ["Hello", "The cat sneezes.", "éàüñçß ØÆŁ", "14 biscuits & 3 socks?"]) for (const em of [3.5, 4.5, 12]) { const xs = write(t, 10, 20, em).flatMap((s) => s.p.map((q) => q[0])), w = width(t, em); assert.ok(Math.min(...xs) >= 10 - em * 0.03 && Math.max(...xs) <= 10 + w + em * 0.03); assert.ok(Math.max(...xs) - Math.min(...xs) > w - em * 0.25); }
  for (const l of wrap("A mouse with a donaudampfschifffahrtsgesellschaftskapitaen on its hat", 30, 4)) assert.ok(width(l, 4) <= 30);
  assert.equal(wrap("one  two three", 1000, 4).join("|"), "one two three"); for (const c of LETTERS) assert.ok(width(c, 100) > 10 && width(c, 100) < 110, c);
});
test("the used part of every page keeps 10 mm to the edge of A4 and Letter paper, and clear of all folds", () => {
  for (const paper of Object.values(PAPERS)) for (const page of [2, 3]) { const at = placeOnPanel(page, paper), outer = page % 2 ? at.w - at.x - BOX.w : at.x, inner = page % 2 ? at.x : at.w - at.x - BOX.w; assert.ok(outer >= 10 && inner >= 4, `${paper.name} ${outer} ${inner}`); assert.ok(at.h - at.y - BOX.h >= 10 - 1e-9 && at.y >= 4.9); }
});
test("the ruler on the back cover is 50 mm", () => { const b = judge(parseRecipe(EXAMPLE)).book.pages.at(-1); assert.ok(b.items.some((i) => i.p.length === 2 && i.p[0][1] === i.p[1][1] && Math.abs(i.p[1][0] - i.p[0][0] - 50) < 1e-9)); });
test("the folding page stays inside 190 x 257 mm", () => { for (const n of [1, 2]) { const b = box(foldPage(n)); assert.ok(b[0] >= -0.5 && b[1] <= 190.5 && b[2] >= 0 && b[3] <= 257, `${b}`); } });
test("mixing: for a small book the order is the best of all 120, found again by a plain loop", () => {
  for (const text of [EXAMPLE, ...examples.map((e) => e[1])]) {
    const r = judge(parseRecipe(text)); if (r.sheets > 1) continue; const { next, ends } = r.graph; let best = Infinity;
    for (let code = 0; code < 6 ** 5; code++) { const o = [0]; let c = code; for (let i = 0; i < 5; i++) { o.push(c % 6); c = Math.floor(c / 6); } if (new Set(o).size !== 6) continue; best = Math.min(best, giveaway(o, next, ends)); }
    assert.equal(giveaway(shuffle(6, next, ends), next, ends), best);
  }
});
test("stories have to fill a book", () => {
  for (const n of [3, 4, 5, 6, 11, 12, 13, 14]) assert.equal(sizeProblem(n), null); for (const n of [0, 2, 7, 10, 15, 40]) assert.ok(sizeProblem(n));
  const r = small(); r.scenes = r.scenes.slice(0, 5); r.scenes[2].choices[1].to = "moon"; const j = judge(parseRecipe(r)); assert.ok(j.works, j.problems.join()); assert.equal(j.book.pages.filter((p) => p.decoy).length, 1);
});
test("text that is too long is measured, not guessed", () => {
  const r = small(); r.scenes[0].text = "The cat is asleep and dreams of wide mountains made of ham. ".repeat(3).trim(); r.scenes[0].choices.forEach((c, i) => { c.text = `Try something rather complicated and slow, plan ${i}`; }); assert.match(problems(r).join(), /"start" doesn't fit on its page.*too long/);
  const c = small(); c.scenes[0].choices[0].text = "x".repeat(MAX.choice + 1); assert.match(problems(c).join(), /61 characters long/); const n = small(); n.scenes[0].choices.push({ text: "a", to: "moon" }, { text: "b", to: "soup" }); assert.match(problems(n).join(), /has 4 choices/);
});
test("mistakes in pictures are explained", () => {
  const r = small(); r.scenes[0].picture.stamps[0].stamp = "caat"; assert.match(problems(r).join(), /can't be "caat"\. Did you mean "cat"\?/);
  const q = small(); q.scenes[0].picture = { place: "nihgt", stamps: [{ stamp: "hat", on: "dog" }, { stamp: "cat", mood: "hungry" }] }; const p = problems(q).join("\n"); assert.match(p, /Did you mean "night"/); assert.match(p, /no "dog" before it/); assert.match(p, /can't be "hungry"/);
  const u = small(); u.scenes[0].text = "Кот спит 🐈"; assert.match(problems(u).join(), /can't print: К о т/); assert.deepEqual(unknownLetters("Zoë’s café, señor… “Łódź” ½"), ["½"]);
});
test("every stamp, mood and place draws inside its frame", () => {
  for (const n of STAMP_NAMES) for (const mood of MOODS) { const s = STAMPS[n], g = new Pen({ shake: 0 }); g.within({ x: 0, y: 0, k: 1 }, s.main, (p) => { s.draw(p); if (s.face && mood !== "asleep") face(p, ...s.face, mood); }); const b = box(g.items); assert.ok(b[0] > -58 && b[1] < 58 && b[2] > -118 && b[3] < 8, `${n} ${b}`); assert.ok(b[1] - b[0] < s.w * 1.5 + 6, `${n} is wider than it says: ${b[1] - b[0]} ${s.w}`); assert.ok(-b[2] < s.h * 1.14 + 6, `${n} is taller than it says: ${-b[2]} ${s.h}`); }
  for (const n of PLACE_NAMES) if (n !== "none") for (const H of [80, 100, 125]) { const g = new Pen({ shake: 0 }); g.within({ x: 0, y: 0, k: 1 }, "c", (p) => PLACES[n](p, 160, H, 17)); const b = box(g.items); assert.ok(b[0] > -6 && b[1] < 166 && b[2] > -H - 4 && b[3] < 4, `${n} ${H} ${b}`); }
  assert.ok(STAMP_NAMES.length >= 60 && STAMP_NAMES.every((n) => GUIDE.includes(n)) && PLACE_NAMES.every((n) => GUIDE.includes(n)) && SPOTS.every((n) => GUIDE.includes(n)) && Object.keys(COLORS).every((n) => GUIDE.includes(n)));
});
test("a chatbot's answer is read with talk, code fences, curly quotes and stray commas around it", () => {
  assert.equal(parseRecipe(`Here is your story!\n\`\`\`json\n${EXAMPLE}\n\`\`\`\nEnjoy {it}!`).title, "The Last Biscuit"); assert.equal(parseRecipe(EXAMPLE.replace('"back":', '"back" :').replace(/\n\}$/, ",\n}")).scenes.length, 6);
  assert.equal(parseRecipe('{“title”: “Hi”, “scenes”: [{“id”: “a”, “text”: “b”}]}').title, "Hi"); assert.match(problems("hello").join(), /no story/); assert.match(problems(EXAMPLE.slice(0, 900)).join(), /cut off/);
});
test("hostile and broken input is explained quickly, never a crash", () => {
  const deep = "[".repeat(50000) + "]".repeat(50000), start = Date.now(), wide = { title: "<img src=x onerror=alert(1)>".slice(0, 40), scenes: Array.from({ length: 5000 }, (_, i) => ({ id: `s${i}`, text: "x".repeat(1000), choices: Array(1000).fill({ text: "go", to: "s0" }) })) };
  const web = { title: "Knot", scenes: Array.from({ length: 14 }, (_, i) => (i < 11 ? { id: `s${i}`, text: "x", choices: [1, 2, 3].map((k) => ({ text: `go ${k}`, to: `s${(i + k * k) % 14}` })) } : { id: `s${i}`, text: "x", ending: `E${i}` })) }; assert.ok(Array.isArray(problems(web)));
  for (const bad of [null, undefined, 1, "", "{}", [], {}, deep, `{"scenes": ${deep}}`, wide, { scenes: "x" }, { scenes: [null, 3, []] }, { scenes: [{ id: {}, text: [], choices: {}, picture: 7 }] }, { title: { a: 1 }, scenes: [{ text: 1e999, choices: [{ to: NaN }] }] }, "x".repeat(300000), { __proto__: { scenes: 1 }, cover: { stamps: [{ stamp: "constructor" }, { stamp: "__proto__", on: "toString" }] } }]) { const p = problems(bad); assert.ok(p.length && p.every((q) => typeof q === "string" && q.length < 1500), String(bad).slice(0, 40)); }
  assert.ok(Date.now() - start < 4000);
});
test("recipe text never becomes markup: a page is only numbers and colour names", () => {
  const r = small(); r.title = '<b>"&'; r.scenes[0].text = "</svg><script>alert(1)</script>"; r.scenes[0].picture.stamps[2].says = "<i>&lt;"; const j = judge(parseRecipe(r)); assert.ok(j.works, j.problems.join()); for (const p of j.book.pages) assert.match(toSvg(p.items), /^(<path d="[MLZ\d.\- ]*" fill="(none|var\(--[kclw]\))"( stroke="var\(--[kclw]\)" stroke-width="[\d.]+")?\/>)+$/);
});
