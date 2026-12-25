// Shared by the command line and the MCP server: check a story and save it as a page and a preview picture.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseRecipe, COLORS } from "./core/recipe.js";
import { BOX } from "./core/book.js";
import { judge, facts } from "./core/report.js";
import { canvas, paint } from "./core/raster.js";
import { png } from "./png.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const version = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
export const fileName = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "story";

export function storyPage(recipe) {
  const page = fs.readFileSync(path.join(root, "pageforks.html"), "utf8");
  const data = `<script type="application/json" id="story-recipe">${JSON.stringify(recipe).replace(/</g, "\\u003c")}</script>\n`;
  const at = page.lastIndexOf('<script type="module">');
  return page.slice(0, at) + data + page.slice(at);
}
export function palette(name) { const c = [1, 3, 5].map((i) => parseInt(COLORS[name].slice(i, i + 2), 16)); return { k: [29, 26, 34], c, l: c.map((v) => Math.round(255 - (255 - v) * 0.32)), w: [255, 255, 255] }; }

// All pages in reading order, upright, as a PNG file. This is how an AI can look at its own book.
export function snapshot(book, color, k = 4.6) {
  const cols = 4, rows = book.total / cols, W = Math.round((BOX.w + 10) * k), H = Math.round((BOX.h + 10) * k), im = canvas(W * cols, H * rows, [222, 216, 205]), colors = palette(color);
  book.pages.forEach((p, i) => { const x = (i % cols) * W, y = Math.floor(i / cols) * H, e = 6, q = [[x + e, y + e], [x + W - e, y + e], [x + W - e, y + H - e], [x + e, y + H - e]]; paint(im, [{ p: q, closed: true, fill: "w", stroke: null, w: 0 }], colors); paint(im, p.items, colors, { x: x + 5 * k, y: y + 5 * k, k }); });
  return png(im);
}

// Writes <title>.html, and <title>.png if a picture is wanted, once the story works. Existing files are never
// replaced: the next story with the same title gets a number.
export function saveStory(input, folder, { withPicture = false } = {}) {
  const recipe = parseRecipe(input), { graph, book, ...report } = judge(recipe);
  if (!report.works) return report;
  const out = { title: report.title, works: true, sheets: report.sheets, pages: report.pages, scenes: report.scenes, ways: report.ways, shortest: report.shortest, longest: report.longest, average: report.average, endings: report.endings.map(({ name, page, odds }) => ({ name, page, odds })), paths: report.paths, facts: facts(report) };
  fs.mkdirSync(folder, { recursive: true });
  let base = path.join(folder, fileName(recipe.title));
  for (let i = 2, first = base; fs.existsSync(`${base}.html`) || fs.existsSync(`${base}.png`); i++) base = `${first}-${i}`;
  fs.writeFileSync(`${base}.html`, storyPage(recipe), { flag: "wx" }); Object.assign(out, { html: `${base}.html` });
  if (withPicture) { fs.writeFileSync(`${base}.png`, snapshot(book, recipe.color), { flag: "wx" }); out.picture = `${base}.png`; }
  return out;
}
