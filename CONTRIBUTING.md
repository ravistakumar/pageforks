# Contributing

New example books and stamps are the most welcome contributions. So are photos of folded ones.

- No dependencies. You need Node.js 20 or newer and nothing else.
- `src/core/graph.js` checks the story: what can be reached, where a reader gets stuck, every way through, and the exact odds.
- `src/core/fold.js` folds the sheet and reads the page order off it. The printed sheet, the unfolding book on screen and the folding page all use it.
- `src/core/book.js` lays out the pages and mixes them. `src/core/font.js` holds the letters, so text is measured with the same strokes that are printed.
- `src/core/stamps.js` holds the pictures. A new stamp also shows up in the guide by itself.
- `src/core/recipe.js` reads what an AI wrote and explains mistakes. `src/core/prompt.js` is what every AI reads.
- `src/web` is the page. `npm run build` joins everything into `pageforks.html` and refreshes `skills/pageforks/SKILL.md`. Commit both.
- `npm test` runs all the checks.

If a printed book comes out in the wrong order or cut off, please open an issue with the recipe, your paper size and your printer.
