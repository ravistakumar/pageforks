// Joins the source modules into one HTML file that works offline, and refreshes the agent skill.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GUIDE, EXAMPLE } from "../src/core/prompt.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const ORDER = ["biscuit", "sock", "dragon", "dance", "raindrop", "party", "ghost"];
const virtual = { "src/web/examples.js": `export const EXAMPLES = {${ORDER.filter((k) => fs.existsSync(path.join(root, `examples/${k}.json`))).map((k) => `${JSON.stringify(k)}: ${JSON.stringify(JSON.parse(read(`examples/${k}.json`)))}`).join(",\n")}};` };

// Every module becomes a function that returns its exports, so names never clash.
function bundle(entry) {
  const ids = new Map(), out = [];
  const visit = (file) => {
    if (ids.has(file)) return ids.get(file);
    const id = `m${ids.size}`; ids.set(file, id);
    const names = [];
    let code = (virtual[file] ?? read(file)).replace(/^import\s*\{([^}]*)\}\s*from\s*"([^"]+)";?[ \t]*$/gm, (_, list, from) =>
      `const {${list.replace(/\s+as\s+/g, ": ")}} = ${visit(path.posix.join(path.posix.dirname(file), from))};`);
    if (/^import /m.test(code)) throw new Error(`unsupported import in ${file}`);
    code = code.replace(/^export\s+(const|let|class|async function|function\*?)\s+([\w$]+)/gm, (_, kind, name) => { names.push(name); return `${kind} ${name}`; });
    if (/^export\s+let /m.test(virtual[file] ?? read(file))) throw new Error(`"export let" would be frozen at its first value in ${file}`);
    if (/^export /m.test(code) || /^(const|let) [\w$]+ = [^;{(\n]*, [\w$]+ = /m.test(code.split("\n").filter((l) => names.some((n) => l.startsWith(`const ${n} =`))).join("\n"))) throw new Error(`unsupported export in ${file}`);
    out.push(`// ${file}\nconst ${id} = await (async () => {\n${code}\nreturn { ${names.join(", ")} };\n})();`);
    return id;
  };
  visit(entry);
  return out.join("\n");
}

const script = bundle("src/web/app.js").replace(/<\/script/gi, "<\\/script");
const html = read("src/web/index.html").replace("/*STYLE*/", () => read("src/web/style.css")).replace("/*SCRIPT*/", () => script);
const skill = `---
name: pageforks
description: Write a short story where the reader chooses what happens, and turn it into a printable pocket book folded from one or two sheets of paper, checked so that every path works. Use when someone asks for a choose-your-path story, a branching story, a mini book or zine to print, a personal story book for a child, a playful party invitation or a love note with choices.
license: MIT
---

# pageforks

You write a branching story as a JSON recipe. The pageforks program checks every path, mixes and numbers the pages, draws the pictures from stamps, fits the text, and makes a page to read and print. Don't number pages or lay out the sheet yourself.

## Steps

1. Write the recipe to a file such as \`story.json\`, following the guide below.
2. Run \`node <pageforks folder>/bin/pageforks.mjs make story.json --picture\`. The pageforks folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again.
4. With \`--picture\` it also saves a PNG of all pages in reading order. Look at it if you can. Fix pictures that don't match the text, and jokes that fall flat.
5. Give the user the HTML page. Tell them to print it at 100% on A4 or Letter paper, one side only. A page that shows how to fold is printed with it.

## Recipe guide

${GUIDE}

## Example

\`\`\`json
${EXAMPLE}
\`\`\`
`;
const front = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>pageforks: pocket books where you choose what happens</title>
<meta property="og:title" content="A pocket book where you choose what happens">
<meta property="og:description" content="Read it, watch it unfold into one sheet of paper, then print your own. Free, works with any chatbot.">
<meta property="og:type" content="website">
<meta property="og:image" content="https://ravistakumar.github.io/pageforks/docs/page.png">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace("pageforks.html" + location.hash)</script>
<a href="pageforks.html">Open pageforks</a>
</html>
`;
const files = { "pageforks.html": html, "index.html": front, "skills/pageforks/SKILL.md": skill };
let stale = 0;
for (const [f, body] of Object.entries(files)) {
  const old = fs.existsSync(path.join(root, f)) ? read(f) : null;
  if (process.argv.includes("--check")) { if (old !== body) { console.error(`${f} is out of date. Run: npm run build`); stale = 1; } }
  else { fs.writeFileSync(path.join(root, f), body); console.log(`${f}  ${(body.length / 1024).toFixed(0)} KB`); }
}
process.exitCode = stale;
