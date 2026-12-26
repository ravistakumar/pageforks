import test from "node:test";
import assert from "node:assert/strict";
import { tale, nameProblem, HEROES, FRIENDS, PROBLEMS, NAME } from "../src/core/tale.js";
import { bookId, endingsOf, foundIn, addFound } from "../src/core/found.js";
import { pickVoice, spoken, languageOf } from "../src/core/aloud.js";
import { parseRecipe, COLORS } from "../src/core/recipe.js";
import { judge } from "../src/core/report.js";
import { BOX, EM } from "../src/core/book.js";

const every = Object.keys(HEROES).flatMap((hero) => Object.keys(PROBLEMS).flatMap((problem) => Object.keys(FRIENDS).map((friend) => ({ hero, problem, friend }))));
const lean = (r) => JSON.parse(JSON.stringify(r, (k, v) => (v === null || v === "" || v === false || (Array.isArray(v) && !v.length) ? undefined : v)));

test("every book about you works: nobody gets stuck, and the text stays on the page, even with the widest name", () => {
  assert.equal(every.length, 192);
  for (const pick of every) for (const name of ["Bo", "W".repeat(NAME)]) {
    const r = judge(parseRecipe(tale({ ...pick, name }))), at = JSON.stringify(pick); assert.deepEqual(r.problems, [], at); assert.equal(r.sheets, 1); assert.equal(r.endings.length, 3); assert.equal(r.side.length, 0, at); assert.ok(r.book.em >= EM.min, at); assert.ok(name !== "Bo" || r.book.em >= 3.8, `${at}: small letters, ${r.book.em}`);
    for (const p of r.book.pages) for (const i of p.items) if (i.words) for (const [x, y] of i.p) assert.ok(x > -0.9 && x < BOX.w + 0.9 && y > -0.6 && y < BOX.h + 1, `${at} page ${p.n}: ${x} ${y}`);
  }
});
test("the name, the hero and the friend are really in the story", () => {
  for (const pick of every) { const t = tale({ ...pick, name: "Zoë" }), all = JSON.stringify(t); assert.ok(t.title.startsWith("Zoë")); assert.ok(t.scenes[0].text.includes("Zoë") && t.scenes[0].text.includes(HEROES[pick.hero].a)); assert.ok(t.scenes.filter((s) => s.ending && (s.text.includes("Zoë") || s.picture.stamps.some((q) => q.stamp === pick.hero))).length === 3); assert.ok(all.includes(FRIENDS[pick.friend].name)); assert.ok(!/undefined|\bnull\b|\[object/.test(all)); assert.ok(t.color in COLORS); }
});
test("a name is checked in plain words", () => {
  assert.equal(nameProblem("  Mia  "), ""); assert.equal(nameProblem("Zoë-Lou O'Neil"), ""); assert.match(nameProblem("   "), /Type a name/); assert.match(nameProblem("x".repeat(NAME + 1)), /a bit long/); assert.match(nameProblem("Маша"), /can't write/);
  assert.equal(tale({ name: "", hero: "cat", problem: "moon", friend: "owl" }), null); assert.equal(tale({ name: "Mia", hero: "constructor", problem: "moon", friend: "owl" }), null); assert.ok(judge(parseRecipe(tale({ name: '<b>"$&', hero: "cat", problem: "moon", friend: "owl" }))).works);
});
test("found endings are remembered for the right book, also after it was stored", () => {
  const a = parseRecipe(tale({ name: "Mia", ...every[0] })), b = parseRecipe(tale({ name: "Tom", ...every[0] })), again = parseRecipe(JSON.parse(JSON.stringify(lean(a)))); assert.equal(bookId(a), bookId(again)); assert.notEqual(bookId(a), bookId(b));
  const [one, two] = endingsOf(a); let all = addFound({}, a, one); all = addFound(all, a, one); all = JSON.parse(JSON.stringify(addFound(all, b, two))); assert.deepEqual(foundIn(all, again), [one]); assert.deepEqual(foundIn(all, b), [two]);
  for (const bad of [null, 3, "x", [], { [bookId(a)]: "nap" }, { [bookId(a)]: ["nowhere", 7] }]) { assert.deepEqual(foundIn(bad, a), []); assert.deepEqual(foundIn(addFound(bad, a, one), a), [one]); }
  for (let i = 0; i < 200; i++) all = addFound(all, { ...a, title: `Book ${i}` }, one); assert.equal(Object.keys(all).length, 80);
});
test("only a decent voice on this device reads aloud, or none", () => {
  const v = (name, lang, localService = true, more = {}) => ({ name, lang, localService, ...more }), all = [v("Albert", "en-US"), v("Google US English", "en-US", false), v("Karen", "en-AU"), v("Anna", "de-DE"), v("Samantha", "en_US", true, { default: true })];
  assert.equal(pickVoice(all, "en-US").name, "Samantha"); assert.equal(pickVoice(all, "de").name, "Anna"); assert.equal(pickVoice(all, "fr"), null); assert.equal(pickVoice([all[0], all[1]], "en"), null); assert.equal(pickVoice([], "en"), null);
  assert.equal(languageOf("You are a cat", "de"), "en"); assert.equal(languageOf("Du bist eine Katze", "de-DE"), "de-DE");
  assert.equal(spoken({ says: "It is dark.", hits: [{ text: "Run!", page: 4 }, { text: "Sit down", page: 6 }] }), "It is dark. Run: page 4. Sit down: page 6.");
});
