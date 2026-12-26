// Which endings were found in which book. Only names of books and scenes, as a plain object that can be stored.
const MOST = 80; // books
export function bookId(recipe) { const t = JSON.stringify([recipe.title, recipe.by, recipe.scenes.map((s) => [s.id, s.text, s.choices.map((c) => [c.text, c.to]), s.ending])]); let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
export const endingsOf = (recipe) => recipe.scenes.filter((s) => s.ending !== null).map((s) => s.id);
// Whatever was stored may be old or broken, so only endings that this book really has are counted.
export function foundIn(all, recipe) { const id = bookId(recipe), l = all && typeof all === "object" && Object.hasOwn(all, id) ? all[id] : null; return Array.isArray(l) ? endingsOf(recipe).filter((e) => l.includes(e)) : []; }
export function addFound(all, recipe, ending) {
  const id = bookId(recipe), l = [...new Set([...foundIn(all, recipe), ending])], rest = all && typeof all === "object" && !Array.isArray(all) ? Object.entries(all).filter(([k]) => k !== id) : [];
  return Object.fromEntries([...rest, [id, l]].slice(-MOST));
}
