#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { RecipeError } from "../src/core/recipe.js";
import { chatPrompt } from "../src/core/prompt.js";
import { saveStory, version } from "../src/node.js";

const HELP = `pageforks ${version}: ask any AI for a story where you choose what happens, folded into a pocket book

  pageforks make story.json             check the story, and write a page to read, print and fold
  pageforks prompt "our cat at the bank"  print the text to paste into any chatbot
  pageforks mcp                          run as an MCP server, for apps that support it

Options for make
  --out FOLDER   where to write the page (default: this folder)
  --picture      also save a PNG of all pages in reading order
  --json         print the result as JSON, with every way through the story

Use "-" instead of a file name to read the recipe from standard input.
Exit codes: 0 the story works, 1 the recipe needs changes, 2 wrong command.`;

function wrong(message) { console.error(`${message}\nRun "pageforks help" to see what it can do.`); process.exit(2); }

const [command, ...rest] = process.argv.slice(2);
if (!command || ["help", "--help", "-h"].includes(command) || rest.includes("--help")) console.log(HELP);
else if (["--version", "-v", "version"].includes(command)) console.log(version);
else if (command === "prompt") console.log(chatPrompt(rest.join(" ")));
else if (command === "mcp") (await import("../src/mcp.js")).serve();
else if (command === "make") make(rest);
else wrong(`pageforks has no command called "${command}".`);

function make(args) {
  const files = [];
  let json = false, withPicture = false, folder = process.cwd();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--json") json = true;
    else if (a === "--picture") withPicture = true;
    else if (a === "--out") { if (!args[i + 1]) wrong("--out needs a folder."); folder = path.resolve(args[++i]); }
    else if (a.startsWith("--")) wrong(`make has no option called "${a}".`);
    else files.push(a);
  }
  if (files.length !== 1) wrong("make needs one recipe file, for example: pageforks make story.json");
  let text, result;
  try { text = fs.readFileSync(files[0] === "-" ? 0 : files[0], "utf8"); } catch (e) { wrong(e.code === "ENOENT" ? `There is no file called ${files[0]}.` : `Can't read ${files[0]}: ${e.message}`); }
  try { result = saveStory(text, folder, { withPicture }); } catch (e) {
    if (!(e instanceof RecipeError)) { if (["EACCES", "EPERM", "EEXIST", "ENOTDIR", "ENOSPC", "EROFS"].includes(e.code)) wrong(`Can't write to ${folder}: ${e.message}`); throw e; }
    result = { works: false, problems: e.problems };
  }
  if (json) console.log(JSON.stringify(result, null, 2));
  else if (!result.works) console.log(`The story doesn't quite work yet. Change the recipe and run this again:\n${result.problems.map((p) => `  - ${p}`).join("\n")}`);
  else {
    console.log(`${result.title}\n${result.facts.map((f) => `  ${f}`).join("\n")}`);
    console.log(`  Open, read and print: ${result.html}`);
    if (result.picture) console.log(`  All pages in one picture: ${result.picture}`);
  }
  process.exitCode = result.works ? 0 : 1;
}
