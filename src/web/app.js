import { parseRecipe, RecipeError, COLORS } from "../core/recipe.js";
import { judge, facts } from "../core/report.js";
import { makeBook, placeOnPanel, PAPERS } from "../core/book.js";
import { impose } from "../core/fold.js";
import { chatPrompt, changePrompt, fixPrompt } from "../core/prompt.js";
import { Pen, toSvg } from "../core/pen.js";
import { width } from "../core/font.js";
import { foldPage, scissors } from "../core/steps.js";
import { buildRig, moments } from "./rig.js";
import { drawMap } from "./map.js";
import { wake, mute, isMuted, flip, crease, pencil, theEnd } from "./sound.js";
import { EXAMPLES } from "./examples.js";

const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, online = location.protocol.startsWith("http"), phone = () => innerWidth <= 760;
let current = null, report = null, book = null, rig = null, problems = [], failed = null, link = "", trail = [], seen = new Set(), walked = new Set(), extra = [], spreadMoves = [], fold = null, keyed = false, touched = false, slot = 0;

function toast(message) { $("toast").textContent = message; $("toast").classList.add("on"); clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("on"), 3200); }
async function copy(value, done) {
  try { await navigator.clipboard.writeText(value); } catch {
    const t = document.createElement("textarea"); t.value = value; t.style.position = "fixed"; t.style.opacity = "0"; document.body.append(t); t.select(); const ok = document.execCommand("copy"); t.remove();
    if (!ok) { toast("Your browser didn't allow copying."); return; }
  }
  toast(done);
}
// Hand lettering, as a picture that is one em high.
function hand(text, bold = 1.4) { const g = new Pen(), w = g.text(text, 0, 72, 100, { bold }); return `<svg class="hand" viewBox="0 0 ${Math.ceil(w)} 100" role="img" aria-hidden="true">${toSvg(g.items)}</svg>`; }
$("board").querySelector("h1").innerHTML = hand("pageforks", 1.7);
document.querySelectorAll("[data-n]").forEach((h) => { const g = new Pen({ shake: 0.6, seed: +h.dataset.n }); g.line = 1.6; g.within({ x: 18, y: 18, k: 1 }, "c", (p) => p.O(0, 0, 17, 17, "c")); g.text(h.dataset.n, 18, 26, 23, { align: "center", bold: 1.5 }); h.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 36 36" aria-hidden="true">${toSvg(g.items)}</svg>`); });

// ---- the book on the desk
const paperKind = () => PAPERS[document.querySelector("[name=paper]:checked").value], pageNow = () => trail.at(-1) ?? 1, sceneOn = (n) => book.pages[n - 1].scene;
document.querySelector(`[name=paper][value=${/-(US|CA|MX|PH|CL|CO)\b/i.test(navigator.language) ? "letter" : "a4"}]`).checked = true;
function room() { const d = $("desk"); return { x: phone() ? 10 : 30, y: phone() ? 12 : 16, w: d.clientWidth - (phone() ? 20 : 60), h: d.clientHeight - (phone() ? 20 : 48) }; }
function size() { if (!rig) return; const v = room(), wide = phone() ? v.w * 0.93 : v.w / 2.1; rig.size(Math.floor(Math.min(wide, (v.h - 8) / rig.ratio))); dirty = true; }
let dirty = true, last = 0;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
function tick(now) {
  const dt = Math.min(0.2, (now - last) / 1000 || 0); last = now;
  if (rig) {
    for (const m of spreadMoves) { m.t += dt; const k = Math.max(0, Math.min(1, m.t / m.long)); if (k > 0 && !m.on) { m.on = true; if (touched) flip(); } rig.turned[m.leaf] = m.from + (m.to - m.from) * ease(k); dirty = true; if (k === 1) m.done = true; }
    if (spreadMoves.length && spreadMoves.every((m) => m.done)) { spreadMoves = []; arrive(); }
    const aim = focusFor(pageNow()); if (Math.abs(rig.focus - aim) > 0.001) { rig.focus += (aim - rig.focus) * (calm ? 1 : Math.min(1, dt * 6)); dirty = true; }
    if (fold) { fold.t += dt; const k = Math.min(1, fold.t / fold.long); setFold(fold.from + (fold.to - fold.from) * k); if (k === 1) { const f = fold; fold = null; f.done?.(); } }
    if (dirty) { rig.draw(room()); dirty = false; }
  }
  requestAnimationFrame(tick);
}
// On a phone the page you read fills the screen. On a wide screen the whole spread is in the middle.
function focusFor(n) { if (n === 1) return 0.5; if (n === book.total) return -0.5; return phone() ? (n % 2 ? 0.5 : -0.5) : 0; }
const leavesFor = (n) => n >> 1; // so many leaves lie on the left when page n is open
function setSpread(n, { quick = false } = {}) {
  const want = leavesFor(n), moves = []; rig.turned.forEach((v, i) => { const to = i < want ? 1 : 0; if (v !== to) moves.push({ leaf: i, from: v, to }); }); if (moves.length && moves[0].to === 0) moves.reverse();
  rig.panels.forEach((p) => p.box.classList.remove("here", "veiled")); quiet(); if (quick || calm) { for (const m of moves) rig.turned[m.leaf] = m.to; if (moves.length && touched) flip(); dirty = true; arrive(); return; }
  const gap = Math.min(0.13, 0.5 / moves.length); spreadMoves = moves.map((m, i) => ({ ...m, t: -i * gap, long: 0.62 })); if (!moves.length) arrive();
}
function quiet() { for (const p of rig.panels) for (const b of p.front.querySelectorAll("button")) b.tabIndex = -1; const old = $("space").querySelector(".boil"); if (old) old.classList.remove("boil"); }
const isWords = (it) => it.words === true;
function arrive() { // the pages have stopped moving
  const n = pageNow(), p = rig.byPage.get(n), mate = n > 1 && n < book.total ? rig.byPage.get(n ^ 1) : null; if (rig.u > 0) return; p.box.classList.add("here"); p.front.querySelectorAll(".choice").forEach((b) => { b.tabIndex = 0; });
  if (mate && mate.page > 1 && mate.page < book.total && sceneOn(n) !== null) { mate.box.classList.add("veiled"); const c = mate.front.querySelector(".peek"); c.classList.remove("lifted"); c.tabIndex = 0; }
  if (!calm) { const art = p.front.querySelector(".art"); if (art.children.length && !art.dataset.boils) { art.dataset.boils = "1"; art.innerHTML = [book, ...extra].map((b) => `<g>${toSvg(b.pages[n - 1].items.filter((i) => !isWords(i)))}</g>`).join("") + `<g class="words">${toSvg(book.pages[n - 1].items.filter(isWords))}</g>`; } art.classList.add("boil"); }
  const s = sceneOn(n), end = s !== null && current.scenes[s].ending; if (s !== null && !seen.has(s)) { seen.add(s); if (end && touched) theEnd(); else if (touched) pencil(); } map(); words();
  if (keyed) { (p.front.querySelector(".choice") ?? $("again")).focus({ preventScroll: true }); keyed = false; }
}
function words() {
  const n = pageNow(), page = book.pages[n - 1], s = page.scene, end = s !== null && current.scenes[s].ending, open = rig.u > 0; $("lead").textContent = open ? caption(rig.u) : "";
  $("again").hidden = open || !(end || n === book.total); $("undo").hidden = open || trail.length < 2; $("unfold").textContent = open ? "Fold it back" : "Unfold the book"; document.body.classList.toggle("unfolded", open);
  if (!open) $("reader").textContent = `${n === 1 ? "The cover. " : `Page ${n}. `}${page.says}${page.shows ? ` Picture: ${page.shows}.` : ""}`;
}
function caption(u) { const m = moments(book.sheets), s = book.sheets > 1; return u < 0.02 ? "" : s && u < m.apart[1] ? "Two small books, one inside the other." : u < m.plus[1] ? "The pages open into a plus sign." : u < m.strip[1] ? "Pull the ends apart, and the cut closes." : u < m.flat[1] - 0.01 ? "Fold the back half up." : s ? "Two sheets of paper, one cut in each." : "One sheet of paper, one cut."; }
function map() {
  const e = report.graph.ends, got = e.filter((i) => seen.has(i)).length, line = `${got} of ${e.length} endings found`; const h = $("found").querySelector("h2"); if (h.dataset.line !== line) { h.dataset.line = line; h.innerHTML = `<span class="quiet">${line}</span>${hand(line, 1.3)}`; }
  drawMap($("map"), { next: report.graph.next, ends: e, seen, walked, now: sceneOn(pageNow()), label: (i) => (seen.has(i) ? String(book.pageOf.get(current.scenes[i].id)) : "?"), name: (i) => book.pageOf.get(current.scenes[i].id), onGo: (i) => { if (busy()) return; touched = true; wake(); go(book.pageOf.get(current.scenes[i].id)); } });
}
const busy = () => spreadMoves.length > 0 || fold || rig.u > 0;
function go(n) { trail.push(n); setSpread(n); $("undo").hidden = true; }
function choose(hit) { if (busy()) return; touched = true; wake(); document.body.classList.remove("fresh"); const from = sceneOn(pageNow()), to = sceneOn(hit.page); walked.add(`${from}>${to}`); go(hit.page); }
function setFold(u) { const m = moments(book.sheets), was = rig.u; rig.u = Math.max(0, Math.min(1, u)); for (const edge of [m.plus[0], ...m.strip, ...m.flat]) if (touched && (was - edge) * (rig.u - edge) < 0) crease(); dirty = true; $("slide").querySelector("input").value = String(Math.round(rig.u * 1000)); words(); }
$("unfold").onclick = function unfold() {
  if (fold) return; if (spreadMoves.length) { setTimeout(unfold, 60); return; } touched = true; wake(); document.body.classList.remove("fresh"); if (rig.u > 0) { fold = { from: rig.u, to: 0, t: 0, long: calm ? 0.01 : 4.2 * rig.u + 0.3, done: () => { rig.u = 0; words(); setSpread(pageNow()); } }; return; }
  const begin = () => { fold = { from: 0.001, to: 1, t: 0, long: calm ? 0.01 : 5.2 }; }; rig.panels.forEach((p) => p.box.classList.remove("here", "veiled")); quiet(); const open = rig.turned.some((v) => v); if (!open) { begin(); return; } rig.turned.forEach((v, i) => { if (v) spreadMoves.push({ leaf: i, from: v, to: 0, t: 0, long: calm ? 0.01 : 0.6 }); }); const n = trail.length; trail.push(1); const wait = setInterval(() => { if (spreadMoves.length) return; clearInterval(wait); trail.length = n; rig.panels.forEach((p) => p.box.classList.remove("here", "veiled")); quiet(); begin(); }, 30);
};
$("slide").querySelector("input").oninput = (e) => { touched = true; wake(); fold = null; setFold(Math.max(0.002, e.target.value / 1000)); };
$("again").onclick = () => { if (busy()) return; touched = true; wake(); trail = []; go(2); };
$("undo").onclick = () => { if (busy() || trail.length < 2) return; touched = true; wake(); trail.pop(); setSpread(pageNow()); };
$("mine").onclick = () => $("make").scrollIntoView({ behavior: calm ? "auto" : "smooth" });
addEventListener("keydown", (e) => { if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey || !rig || busy()) return; const h = book.pages[pageNow() - 1].hits[+e.key - 1]; if (h) { keyed = true; choose(h); } else if (e.key === "Backspace" && trail.length > 1) { e.preventDefault(); $("undo").click(); } });
$("space").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") keyed = true; }); addEventListener("pointerdown", () => { keyed = false; });
new ResizeObserver(size).observe($("desk"));

function paintBook(color) { const c = COLORS[color], v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); document.documentElement.style.setProperty("--c", c); document.documentElement.style.setProperty("--l", `rgb(${v.map((x) => Math.round(255 - (255 - x) * 0.32)).join(",")})`); }
function lay() { // builds the paper again, for a new story or another paper size
  const u = rig?.u ?? 0; rig = buildRig($("space"), book, paperKind(), choose, (n) => { touched = true; wake(); pencil(); toast("Caught you peeking."); const p = book.pages[n - 1]; $("reader").textContent = `Page ${n}: ${p.says}`; }); const eyes = hand("No peeking!", 1.6); rig.panels.forEach((p) => { p.front.querySelector(".peek span").innerHTML = eyes; }); rig.u = u; size(); rig.focus = focusFor(pageNow());
}
function trouble(title, list, { fixable = true, sick = null } = {}) {
  problems = list; $("fix").hidden = $("normal").hidden = !fixable; $("wait").hidden = !list.length; $("trouble").querySelector("details").open = !fixable; $("trouble").hidden = !list.length; $("promise").hidden = !!list.length; $("trouble").querySelector("h3").textContent = title; $("trouble").querySelector("ul").replaceChildren(...list.slice(0, 12).map((p) => Object.assign(document.createElement("li"), { textContent: p })));
  const show = sick?.graph.next.length > 1 && sick.graph.next.length <= 20; $("sick").style.display = show ? "" : "none"; if (show) drawMap($("sick"), { next: sick.graph.next, ends: sick.graph.ends, bad: sick.graph.bad, label: (i) => sick.names[i] });
}
function open(input, { key = null, shared = false } = {}) {
  let recipe, r;
  try { recipe = parseRecipe(input); r = judge(recipe); } catch (e) { if (!(e instanceof RecipeError)) console.error(e); failed = shared ? null : input; trouble("This recipe needs a fix first", e instanceof RecipeError ? e.problems : ["pageforks couldn't read this. Ask your AI for a simpler story."], { fixable: !shared }); return false; }
  if (!r.works) { failed = shared ? null : input; trouble("The story doesn't quite work yet", r.problems, { fixable: !shared, sick: { graph: r.graph, names: recipe.scenes.map((s) => s.id.slice(0, 9)) } }); return false; }
  current = recipe; report = r; book = r.book; extra = [11, 23].map((seed) => makeBook(recipe, r.graph, { seed })); failed = null; link = ""; trouble("", []); trail = []; seen = new Set(); walked = new Set(); spreadMoves = []; fold = null; if (rig) rig.u = 0; paintBook(recipe.color); lay(); map(); words(); report.first = true;
  $("print").textContent = `Print \u201c${recipe.title}\u201d`; for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key)); document.title = `${recipe.title}, a pageforks book`; $("space").setAttribute("aria-label", `A small paper book: ${recipe.title}`); document.body.classList.add("fresh");
  const mine = ++slot; if (calm) go(2); else { rig.byPage.get(1).box.classList.add("here"); setTimeout(() => { if (mine === slot && !busy() && !trail.length) go(2); }, 1100); }
  const say = facts(r), box = $("facts"); box.replaceChildren(...say.filter((_, i) => i !== 1).map((t) => Object.assign(document.createElement("p"), { textContent: t }))); const head = Object.assign(document.createElement("p"), { textContent: "If you choose with your eyes closed, you get:" }), ul = document.createElement("ul"); ul.append(...r.endings.map((e) => Object.assign(document.createElement("li"), { textContent: `${e.name}: ${e.odds}` }))); const ways = Object.assign(document.createElement("p"), { className: "paths", textContent: `Pages, way by way: ${r.paths.slice(0, 60).map((p) => p.join("-")).join(", ")}${r.ways > 60 ? " ..." : "."}` }); box.append(head, ul, ways);
  makeLink(); return true;
}

// ---- making your own
const mode = () => document.querySelector("[name=mode]:checked").value, hints = { new: "Our cat Biscuit gets a job at the bank. For Sam, who is 6", change: "Set it at sea, and give the cat a rival" };
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = () => { $("wish").placeholder = hints[mode()]; $("long").hidden = mode() === "change"; })); $("wish").placeholder = hints.new;
$("copy").onclick = () => { const w = $("wish").value.trim(), big = document.querySelector("[name=long]:checked").value === "big"; copy(mode() === "change" && current ? changePrompt(w, current) : chatPrompt(`${w || "Surprise me with something funny and warm."}\nLENGTH: ${big ? "the big book, 13 or 14 scenes" : "the small book, 6 scenes"}.`), "Copied. Now paste it into your AI."); };
$("fix").onclick = () => copy(fixPrompt(problems, failed ?? current), "Copied. Paste it into the same chat.");
let typing;
function readAnswer() { if (!$("answer").value.trim()) { trouble("", []); return; } if (open($("answer").value)) { history.replaceState(null, "", location.pathname + location.search); scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); toast("Your book is ready. Try it first."); } }
$("answer").addEventListener("paste", () => setTimeout(readAnswer)); $("answer").addEventListener("input", (e) => { clearTimeout(typing); if (e.inputType !== "insertFromPaste") typing = setTimeout(readAnswer, 700); });
const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${d}"/></svg>`, ON = SVG("M16.5 8.5a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"), OFF = SVG("m17 9 5 6m0-6-5 6");
$("sound").innerHTML = ON; $("sound").onclick = () => { const m = !isMuted(); mute(m); $("sound").innerHTML = m ? OFF : ON; $("sound").setAttribute("aria-label", m ? "Turn the sound on" : "Turn the sound off"); };

// ---- printing, in true millimetres. The wide sheet is turned to fit an upright page, and centred on it.
document.querySelectorAll("[name=paper]").forEach((r) => (r.onchange = () => { if (!busy()) { const t = [...rig.turned]; lay(); t.forEach((v, i) => { rig.turned[i] = v; }); arrive(); } else { const { turned, u } = rig; lay(); turned.forEach((v, i) => { rig.turned[i] = v; }); rig.u = u; } }));
function forPrint() {
  const paper = paperKind(), pages = impose(book.sheets).map((sheet, s) => {
    const g = new Pen({ shake: 0 }), pw = paper.w / 4, mid = paper.h / 2; g.items.push({ p: [[pw, mid], [pw * 3, mid]], closed: false, fill: null, stroke: "k", w: 0.35 }); // the cut, drawn as dashes below
    const fold = [[[pw, 10], [pw, 14]], [[pw * 2, 10], [pw * 2, 14]], [[pw * 3, 10], [pw * 3, 14]], [[10, mid], [14, mid]], [[paper.w - 14, mid], [paper.w - 10, mid]]].concat([1, 2, 3].map((i) => [[pw * i, paper.h - 14], [pw * i, paper.h - 10]])), marks = new Pen({ shake: 0 }); for (const p of fold) marks.items.push({ p, closed: false, fill: null, stroke: "k", w: 0.2 });
    if (book.sheets > 1) marks.text(`Sheet ${s + 1} of 2`, 16, mid + 3.4, 2.8);
    const tool = new Pen({ shake: 0.1 }); tool.line = 0.3; tool.within({ x: pw - 3, y: mid, k: 0.55 }, "w", (q) => scissors(q, 0, 0));
    const art = sheet.map((o) => { const at = placeOnPanel(o.page, paper), x = o.col * pw, y = o.row * mid; return `<g transform="${o.turned ? `translate(${x + pw} ${y + mid}) rotate(180)` : `translate(${x} ${y})`} translate(${at.x} ${at.y})">${toSvg(book.pages[o.page - 1].items)}</g>`; }).join("");
    return `<div><svg width="${paper.h}mm" height="${paper.w}mm" viewBox="0 0 ${paper.h} ${paper.w}"><g transform="translate(${paper.h} 0) rotate(90)">${art}<g stroke-dasharray="3 2">${toSvg(g.items)}</g>${toSvg(marks.items)}${toSvg(tool.items)}</g></svg></div>`;
  });
  if ($("how").checked) pages.push(`<div><svg width="190mm" height="257mm" viewBox="0 0 190 257">${toSvg(foldPage(book.sheets))}</svg></div>`);
  let css = $("sheet-size"); if (!css) { css = Object.assign(document.createElement("style"), { id: "sheet-size" }); document.head.append(css); } css.textContent = `@page { size: ${paper === PAPERS.a4 ? "A4" : "letter"} portrait; margin: 0; }`; $("paper").innerHTML = pages.join("");
}
$("print").onclick = $("now").onclick = () => { if (!book) return; forPrint(); print(); }; addEventListener("beforeprint", () => { if (book) forPrint(); });

// ---- a link holds the whole recipe after the #, which browsers never send to a server
const squeeze = async (stream, bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function pack(data) { const z = await squeeze(new CompressionStream("deflate-raw"), new TextEncoder().encode(JSON.stringify(data))); return btoa(String.fromCharCode(...z)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
async function unpack(s) {
  const bytes = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), decoder = new TextDecoder(); let out = "";
  for (let part; !(part = await reader.read()).done;) { out += decoder.decode(part.value, { stream: true }); if (out.length > 90000) { reader.cancel(); throw new Error("too long"); } }
  return out + decoder.decode();
}
const lean = (r) => JSON.parse(JSON.stringify(r, (k, v) => (v === null || v === "" || v === false || (Array.isArray(v) && !v.length) ? undefined : v)));
function makeLink() { const r = current; if (online) pack(lean(r)).then((z) => { if (r === current) link = `${location.origin}${location.pathname}#book=${z}`; }, () => {}); } // made early, because Safari only allows copying right at the click
if (!online) $("share").textContent = "Copy the recipe to share";
$("share").onclick = () => { if (link) copy(link, "Link copied. How many endings will they find?"); else if (current) copy(JSON.stringify(lean(current), null, 2), "Copied. Your friend can paste it into step 2."); };
const brokenLink = () => trouble("This link is broken", ["Part of the link is missing. Ask for it again, or start a new story."], { fixable: false });
async function fromLink() {
  if (!location.hash.startsWith("#book=")) return false; const m = location.hash.match(/^#book=([\w-]+)$/) ?? [];
  try { if (!m[1] || m[1].length > 30000) throw new Error("too long"); return open(JSON.parse(await unpack(m[1])), { shared: true }); } catch { brokenLink(); return false; }
}
addEventListener("hashchange", fromLink);

const halves = (t) => { if (t.length < 17) return [t]; const w = t.split(" "); let k = 1; while (w.slice(0, k + 1).join(" ").length <= t.length / 2 + 2) k++; return [w.slice(0, k).join(" "), w.slice(k).join(" ")]; };
for (const [key, r] of Object.entries(EXAMPLES)) {
  const b = document.createElement("button"); b.type = "button"; b.dataset.key = key; b.setAttribute("aria-label", r.title); b.style.setProperty("--c", COLORS[r.color]); b.innerHTML = halves(r.title).map((t) => hand(t, 1.35)).join("");
  b.onclick = () => { touched = true; wake(); history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(r, { key }); if (phone()) scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); }; $("shelf").append(b);
}
const given = $("story-recipe"); // set when an AI agent saved this page with a story inside
if (!(await fromLink())) { const [key, r] = Object.entries(EXAMPLES)[0]; if (!(given && open(given.textContent, { shared: true }))) open(r, { key }); if (location.hash.startsWith("#book=")) brokenLink(); }
requestAnimationFrame(tick);
window.pageforks = { get page() { return pageNow(); }, get busy() { return busy(); }, get rig() { return rig; }, setFold, forPrint, get report() { return report; } };
