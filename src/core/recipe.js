// Reads what a chatbot wrote and turns it into a clean story, or a list of things to fix.
import { STAMPS, STAMP_NAMES, PLACE_NAMES, MOODS } from "./stamps.js";
import { unknownLetters } from "./font.js";
export class RecipeError extends Error { constructor(problems) { super(problems.join("\n")); this.problems = problems; } }
export const COLORS = { tomato: "#f0704a", rose: "#ec7fa9", violet: "#a183e0", sky: "#5aaee0", teal: "#3fb8a6", leaf: "#7fb84a", mustard: "#eab22f", clay: "#c98a63" };
export const SPOTS = ["left", "middle", "right", "sky left", "sky", "sky right"];
export const SIZES = { small: 0.42, medium: 0.68, big: 0.95 };
export const SHADES = { strong: "c", pale: "l", white: "w", black: "k" };
export const MAX = { title: 40, by: 40, text: 230, choice: 60, ending: 34, says: 28, back: 160, stamps: 5, scenes: 14 };

// Every whole { ... } in the text, newest first: a copied chat starts with the request, and the example in it is not the answer.
// Small ones are left out, because an AI may quote a piece of its recipe afterwards. An object that never ends means the answer was cut off.
function objects(text) {
  const all = []; let start = -1, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
    if (depth && c === '"') quoted = true;
    else if (c === "{") { if (depth || /^\{\s*["\u201c\u201d]/.test(text.slice(i, i + 80))) { if (!depth++) start = i; } }
    else if (c === "}" && depth && !--depth) all.push(text.slice(start, i + 1));
  }
  const keys = (t) => { try { return Object.keys(JSON.parse(t)); } catch { return []; } }, most = all.reduce((a, t) => (t.length > a.length ? t : a), ""), like = keys(most);
  // An answer that was cut off hides the ones after it, so look for a later recipe that is whole.
  if (depth && like.length) for (let at = text.lastIndexOf("{"), tries = 0; at > start && tries < 400; at = text.lastIndexOf("{", at - 1), tries++) {
    for (let end = text.lastIndexOf("}"), k = 0; end > at && k < 6; end = text.lastIndexOf("}", end - 1), k++) { const t = text.slice(at, end + 1); if (keys(t).filter((k) => like.includes(k)).length > 2) return { whole: [t], cut: false }; }
  }
  return { whole: all.filter((t) => t.length > most.length * 0.3 || keys(t).filter((k) => like.includes(k)).length > 2).reverse(), cut: depth > 0 && all.length > 0 && text.length - start > 40 };
}
function readJson(input) {
  if (input && typeof input === "object") return input;
  const text = String(input ?? ""); if (text.length > 200000) throw new RecipeError(["That is far too long for a pocket book."]);
  const { whole, cut } = objects(text), tries = [text, ...(cut ? [] : [...whole, ...[...text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map((m) => m[1]).reverse(), text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)])];
  // Chatbots like curly quotes. Inside a story they are wanted, so they are only straightened when nothing else works.
  for (const fix of [(x) => x, (x) => x.replace(/,(\s*[}\]])/g, "$1"), (x) => x.replace(/[\u201c\u201d]/g, '"').replace(/,(\s*[}\]])/g, "$1")]) for (const t of tries) {
    try { const v = JSON.parse(fix(t.trim())); if (v && typeof v === "object") return v; } catch { /* try the next one */ }
  }
  throw new RecipeError([/\{\s*["\u201c\u201d]/.test(text) ? "The answer is cut off or has a typing mistake in it. Ask your AI to send the whole recipe again as one JSON code block." : "There is no story in this text. Copy your AI's whole answer, with the part between { and }."]);
}
const clean = (v) => (typeof v === "string" || typeof v === "number" ? String(v).slice(0, 5000).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim() : "");
const curl = (t) => t.replace(/(^|[\s(“])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s(“])'(?=\S)/g, "$1‘").replace(/'/g, "’");
function near(word, all) { // the name that was probably meant
  const far = (a, b) => { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = q; } } return d[b.length]; };
  const [best, n] = all.map((a) => [a, a.includes(word) || word.includes(a) ? 1 : far(word, a)]).sort((a, b) => a[1] - b[1])[0]; return n <= 2 ? best : null;
}

export function parseRecipe(input) {
  const raw = readJson(input), problems = [], obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
  const words = (v, what, max, usual = "") => { const t = curl(clean(v)); if (!t) return usual; const odd = unknownLetters(t); if (odd.length) problems.push(`${what} has ${odd.length > 1 ? "characters" : "a character"} this book can't print: ${odd.slice(0, 6).join(" ")}. Use Latin letters, and no emoji.`); const n = [...t].length; if (n > max) problems.push(`${what} is ${n} characters long. At most ${max} fit.`); return [...t].slice(0, max).join(""); };
  const one = (v, what, all, usual, list = true) => { if (v === undefined || v === null || v === "") return usual; const t = clean(v).toLowerCase().slice(0, 30).replace(/[_-]+/g, " "); if (all.includes(t)) return t; const m = near(t, all); problems.push(`${what} can't be "${t}".${m ? ` Did you mean "${m}"?` : ""}${list ? ` Choose from: ${all.join(", ")}.` : ""}`); return usual; };
  let told = false;
  const picture = (v, where) => {
    const o = obj(v), out = { place: "none", stamps: [] }; if (v !== undefined && v !== null && !o) { problems.push(`The picture of ${where} should look like { "place": "night", "stamps": [{ "stamp": "cat" }] }.`); return out; } if (!o) return out;
    out.place = one(o.place, `The place in the picture of ${where}`, PLACE_NAMES, "none"); const l = o.stamps ?? []; if (!Array.isArray(l)) { problems.push(`The "stamps" of ${where} should be a list.`); return out; } if (l.length > MAX.stamps) problems.push(`The picture of ${where} has ${l.length} stamps. At most ${MAX.stamps} fit.`);
    for (const s0 of l.slice(0, MAX.stamps)) {
      const s = typeof s0 === "string" ? { stamp: s0 } : obj(s0); if (!s) { problems.push(`A stamp in ${where} should look like { "stamp": "cat", "at": "left" }.`); continue; }
      const stamp = one(s.stamp, `A stamp in the picture of ${where}`, STAMP_NAMES, null, !told); if (!stamp) { if (s.stamp) told = true; else problems.push(`A stamp in the picture of ${where} has no "stamp" name.`); continue; }
      const st = { stamp, at: one(s.at, `"at" of the ${stamp} in ${where}`, SPOTS, null), size: one(s.size, `"size" of the ${stamp} in ${where}`, Object.keys(SIZES), null), mood: one(s.mood, `"mood" of the ${stamp} in ${where}`, MOODS, null), shade: one(s.shade, `"shade" of the ${stamp} in ${where}`, Object.keys(SHADES), null), flip: s.flip === true, on: null, says: words(s.says, `What the ${stamp} says in ${where}`, MAX.says) };
      const on = clean(s.on).toLowerCase().slice(0, 30); if (on) { if (out.stamps.some((x) => x.stamp === on)) { if (STAMPS[on].top) st.on = on; else problems.push(`Nothing can sit on the ${on} in ${where}.`); } else problems.push(`In ${where}, the ${stamp} should be on the "${on}", but there is no "${on}" before it in the list.`); }
      out.stamps.push(st);
    }
    return out;
  };
  const list = (v, what, most) => { if (v === undefined || v === null) return []; if (!Array.isArray(v)) { problems.push(`${what} should be a list.`); return []; } return v.slice(0, most); };
  const r = { title: words(raw.title, "The title", MAX.title, "A Story With Choices"), by: words(raw.by, '"by"', MAX.by), color: one(raw.color, '"color"', Object.keys(COLORS), "tomato"), cover: picture(raw.cover, "the cover"), scenes: [], back: words(raw.back, 'The text on the back ("back")', MAX.back), decoys: list(raw.decoys, '"decoys"', 3).map((d, i) => words(d, `Decoy ${i + 1}`, 130)).filter(Boolean) };
  const scenes = list(raw.scenes, '"scenes"', 40); if (Array.isArray(raw.scenes) && raw.scenes.length > 40) problems.push(`The story has ${raw.scenes.length} scenes. At most ${MAX.scenes} fit.`);
  const ids = new Set();
  scenes.forEach((v, i) => {
    const o = obj(v); if (!o) { problems.push(`Scene ${i + 1} should look like { "id": "start", "text": "...", "choices": [...] }.`); return; }
    const id = clean(o.id).slice(0, 30) || `scene ${i + 1}`, where = `scene "${id}"`; if (ids.has(id)) problems.push(`Two scenes have the id "${id}". Every scene needs its own.`); ids.add(id);
    const s = { id, text: words(o.text, `The text of ${where}`, MAX.text), picture: picture(o.picture, where), choices: [], ending: null }; if (!s.text) problems.push(`The ${where} has no text.`);
    if (o.ending !== undefined && o.ending !== null && o.ending !== false) s.ending = words(o.ending === true ? "" : o.ending, `The ending name of ${where}`, MAX.ending, `Ending ${i}`);
    if (Array.isArray(o.choices) && o.choices.length > 3) problems.push(`The ${where} has ${o.choices.length} choices. At most 3 fit on a page.`);
    list(o.choices, `The choices of ${where}`, 3).forEach((c0, k) => { const c = obj(c0); if (!c) { problems.push(`Choice ${k + 1} of ${where} should look like { "text": "Open the door", "to": "attic" }.`); return; } const t = words(c.text, `Choice ${k + 1} of ${where}`, MAX.choice); if (!t) problems.push(`Choice ${k + 1} of ${where} has no text.`); s.choices.push({ text: t, to: clean(c.to).slice(0, 30) }); });
    r.scenes.push(s);
  });
  if (!r.scenes.length && !problems.length) problems.push('The recipe needs "scenes": a list of pages, each with an "id", a "text", and "choices" or an "ending".');
  if (problems.length) throw new RecipeError(problems.slice(0, 40));
  return r;
}
