// Looks at a finished story and says whether the book will work.
import { checkStory, odds, ways, list } from "./graph.js";
import { fit, makeBook, sizeProblem } from "./book.js";
export const share = ([a, b]) => { const n = Number((a * 1000n) / b) / 10; return a === b ? "always" : `${a} in ${b}${b > 6n ? ` (${n < 0.1 ? "under 0.1" : n < 10 ? n : Math.round(n)}%)` : ""}`; };
export function judge(recipe) {
  const graph = checkStory(recipe.scenes), problems = [...graph.problems], size = sizeProblem(recipe.scenes.length); if (size) problems.push(size); problems.push(...fit(recipe.scenes).problems);
  if (problems.length) return { title: recipe.title, works: false, problems, graph };
  const { next, ends } = graph, book = makeBook(recipe, graph), o = odds(next), w = ways(next), page = (i) => book.pageOf.get(recipe.scenes[i].id), side = next.flatMap((to, i) => to.filter((j) => page(i) >> 1 === page(j) >> 1).map((j) => [page(i), page(j)]));
  return {
    title: recipe.title, works: true, problems: [], graph, book, sheets: book.sheets, pages: book.total, scenes: recipe.scenes.length, loops: next.some((to, i) => to.some((j) => canComeBack(next, j, i))),
    ways: w.count, shortest: w.short, longest: w.long, paths: list(next).map((p) => p.map(page)), average: Number((o.pages[0] * 100n) / o.pages[1]) / 100,
    endings: ends.map((e) => ({ name: recipe.scenes[e].ending, page: page(e), odds: share(o.ends.get(e)), chance: o.ends.get(e) })).sort((a, b) => Number(b.chance[0] * a.chance[1] - a.chance[0] * b.chance[1])), letters: book.em, side,
  };
}
function canComeBack(next, from, to) { const seen = new Set([from]), todo = [from]; while (todo.length) { const i = todo.pop(); if (i === to) return true; for (const j of next[i]) if (!seen.has(j)) { seen.add(j); todo.push(j); } } return false; }
export function facts(r) { // the same few sentences for the page, the command line and the AI
  const n = (k, one, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;
  return [`${n(r.endings.length, "ending")}, and ${n(r.ways, "way")} through the story${r.loops ? " without reading a page twice" : ""}. The shortest is ${r.shortest} pages, the longest ${r.longest}.`,
    `Choosing with your eyes closed? ${r.endings.map((e) => `${e.name}: ${e.odds}`).join("; ")}.`,
    `Prints on ${n(r.sheets, "sheet")} of paper, one side only. ${r.side.length ? `${n(r.side.length, "choice leads", "choices lead")} to the page right next to it, because there was no better order.` : "No choice leads to the page right next to it."}`];
}
