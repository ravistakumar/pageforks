# pageforks

**Star in a story where you choose what happens, or ask any AI for one. It folds into a pocket book from one sheet of paper.**

**[Open pageforks](https://ravistakumar.github.io/pageforks/)** on your phone or computer. Nothing to install, no account.

[![Someone types an idea into pageforks, copies it for their AI, and the AI writes a small recipe. They paste the recipe back, and a small book with choices opens, and unfolds into one sheet of paper. Then the printed sheets slide in.](docs/film.gif)](docs/film.mp4)

<sub>28 seconds, no sound. [Sharper video](docs/film.mp4). The page is real. The chat is a mock-up, and its answer is [one of the examples](examples/party.json).</sub>

Your AI writes the story and picks the pictures. pageforks walks every path to check that nobody gets stuck, mixes up the pages so that no choice leads to the page right next to it, numbers them, and prints it all so that one cut and a few folds make a real book.

For your child, with their own hamster as the hero. For a class. For a party invitation that can be answered in three ways. For someone you like.

## Make one

1. [Open pageforks](https://ravistakumar.github.io/pageforks/).
2. Press **Put me in a book**, type a name and pick a hero, a problem and a friend. No AI needed.
3. Or press **Ask my AI**, say what the story is about and press **ChatGPT**, **Claude** or **Gemini**. That copies your request and opens the chat. Paste it there and send it. The answer looks like code. That is right: copy all of it, come back and press **Paste the answer**. Read your book on screen, and try to find every ending.
4. Press **Print this book**, on one side of the paper only. Make one cut, and fold it.

The whole app is one file, so you can also keep it: open [`pageforks.html`](pageforks.html) here on GitHub, press the download button, and open the saved file. It works offline.

pageforks itself sends nothing anywhere: the only thing that sees your idea is the chatbot you paste it into. Your wish, your last 12 books and the endings you found are kept in your own browser, and one button forgets them.

![A small paper book. Someone picks "Tickle the cat's nose", the pages turn to page 7, then to an ending. Then the book unfolds into one flat sheet](docs/demo.gif)

## How it works

```mermaid
flowchart TD
    A[Your idea] --> B[Your AI writes<br/>a small recipe]
    B --> C[pageforks<br/>walks every path of the story]
    C -->|good| D[Print, cut once, fold a book]
    C -->|a problem| E[A message to paste<br/>back to your AI]
    E --> B
```

## Folding it

One extra page shows how to fold, in six pictures. You need scissors, and no glue.

- Print at 100%, not "fit to page". The line on the back cover should be 5 cm long. A4 and Letter both work.
- A small book is one sheet: a cover, 6 pages of story and a back. A big book is two sheets, one slipped inside the other: 14 pages of story. A staple or a rubber band holds the two together.
- The page next to yours may give something away. On screen it is covered. On paper, use your hand.
- Black and white is fine.

## Let your AI agent do all of it

You need [Node.js](https://nodejs.org) 20 or newer and a copy of this repository. There is nothing else to install.

**Apps that support MCP** (Claude Desktop, Cursor and many others): add this to the app's MCP settings, with your own path.

```json
{
  "mcpServers": {
    "pageforks": { "command": "node", "args": ["/path/to/pageforks/bin/pageforks.mjs", "mcp"] }
  }
}
```

Then say "make a pocket book about our cat, where the reader chooses". The AI gets a picture of all the pages, so it can look at its own book and improve it. The page lands in a `pageforks` folder in your home folder.

**Coding agents** (Claude Code, Codex and others that read skills): point the agent at [`skills/pageforks/SKILL.md`](skills/pageforks/SKILL.md).

**Scripts:**

```bash
node bin/pageforks.mjs make examples/sock.json --picture
```

It writes the page and a picture of all pages, and exits with 0 when the story works and 1 when the recipe needs changes, and says which. `--json` prints the same as data, with every way through the story.

## What a recipe looks like

<details>
<summary>See a complete example</summary>

The AI writes scenes and choices, never page numbers. This is a complete, very short book:

```json
{
  "title": "The Button",
  "color": "violet",
  "scenes": [
    { "id": "start", "text": "There is a button. The sign says: do not press.",
      "picture": { "place": "room", "stamps": [{ "stamp": "owl", "mood": "sly" }] },
      "choices": [{ "text": "Press it", "to": "press" }, { "text": "Walk away", "to": "away" }] },
    { "id": "press", "text": "It was the light switch. The owl is so proud of you.", "ending": "Let There Be Light" },
    { "id": "away", "text": "Ten years later you still think about that button.", "ending": "The Long Wonder" }
  ]
}
```

There are more than 60 stamps for the pictures, from a dragon to a washing machine, and each can be happy, sly, scared or in love. The full format is in the [guide the AI reads](skills/pageforks/SKILL.md), and there are seven books to start from in [`examples`](examples).

</details>

## Good to know

- **What does it check?** That every choice leads to a scene that exists, every scene and every ending can be reached, no path runs in circles without a way out, no two choices of a scene lead to the same place, and all words fit on their page. If something is wrong, the page writes a fix request for your AI.
- **What does it not check?** If the story is good, or right for a small child. Read it before you give it away.
- **How likely is each ending?** Open "Every way through this book" to see the exact odds for a reader who picks blindly, and the shortest and longest way.
- **Why is there an owl on some pages?** A story with fewer scenes than pages leaves a page over. No choice leads there, so whoever finds the owl has been peeking.
- **Will the pages be in the right order?** The page folds the sheet in code, panel by panel, and reads the order off the folded paper. It matches the usual layout for this kind of book. Real paper is thicker and printers shift a little, so fold with care. In a book of two sheets the inner pages stick out a tiny bit.

## Licence

[MIT](LICENSE). The books you make are yours.
