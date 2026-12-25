---
name: pageforks
description: Write a short story where the reader chooses what happens, and turn it into a printable pocket book folded from one or two sheets of paper, checked so that every path works. Use when someone asks for a choose-your-path story, a branching story, a mini book or zine to print, a personal story book for a child, a playful party invitation or a love note with choices.
license: MIT
---

# pageforks

You write a branching story as a JSON recipe. The pageforks program checks every path, mixes and numbers the pages, draws the pictures from stamps, fits the text, and makes a page to read and print. Don't number pages or lay out the sheet yourself.

## Steps

1. Write the recipe to a file such as `story.json`, following the guide below.
2. Run `node <pageforks folder>/bin/pageforks.mjs make story.json --picture`. The pageforks folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again.
4. With `--picture` it also saves a PNG of all pages in reading order. Look at it if you can. Fix pictures that don't match the text, and jokes that fall flat.
5. Give the user the HTML page. Tell them to print it at 100% on A4 or Letter paper, one side only. A page that shows how to fold is printed with it.

## Recipe guide

pageforks makes a real pocket book out of a story where the reader chooses what happens. You write the scenes and pick the stamps for the pictures. pageforks mixes and numbers the pages, turns your choices into "page 5", fits the text, and prints it all on one or two sheets of paper that fold into a book. Never write page numbers yourself.

HOW MANY SCENES
- A small book: 5 or 6 scenes (one sheet of paper), with 3 endings. This is the usual choice.
- A big book: 13 or 14 scenes (two sheets), with 4 to 6 endings. Only when the person wants a longer story.
- Nothing in between: 7 to 10 scenes would leave too many pages empty.

THE RECIPE is one JSON object:
- "title": up to 40 characters. "by": a short line for the cover, such as "For Ida, who is 7". "back": one or two teasing sentences for the back cover, up to 160 characters.
- "color": the one colour of the book: tomato, rose, violet, sky, teal, leaf, mustard, clay.
- "cover": a picture (see below).
- "scenes": the list of scenes. The first one is the start.

EACH SCENE:
- "id": a short name, such as "attic". "text": what happens, 60 to 150 characters. The page is small: 2 to 4 short sentences.
- "choices": 2 choices (3 at most), each { "text": "Open the door", "to": "attic" }. Up to 40 characters, better 25. "to" is the id of another scene.
- OR "ending": the name of the ending, up to 34 characters. An ending has no choices.
- "picture".

EACH PICTURE: { "place": "...", "stamps": [ up to 5 ] }. Good pictures have 1 to 3 stamps.
- "place": none, room, kitchen, bedroom, night, hills, forest, sea, underwater, cave, town, space, snow, stage.
- A stamp is { "stamp": "cat", "at": "left", "size": "big", "mood": "sly" }. Only "stamp" is needed.
- "stamp", creatures: cat, dog, mouse, bear, rabbit, frog, duck, bird, owl, fish, snail, octopus, dragon, ghost, monster, robot, kid, friend, grandma, man, woman, cow, wizard, knight, pirate.
- "stamp", things: moon, sun, star, snowflake, cloud, heart, door, key, chest, crown, hat, sock, letter, book, map, lantern, candle, bell, gift, umbrella, balloon, rope, cake, cheese, biscuit, egg, bread, tea, soup, potato, apple, carrot, tree, pine, flower, mushroom, rock, hole, house, castle, boat, rocket, bus, bed, washer, fridge, sign, phone, trophy, fire, bone, drop.
- "at": left, middle, right, sky left, sky, sky right. "size": small, medium, big. "flip": true looks the other way.
- "mood": happy, sad, angry, scared, surprised, asleep, sly, love. A thing with a mood gets a face, so there can be a scared cake or a sly door.
- "on": "cat" puts this stamp on top of the cat that comes before it in the list: a hat on a dog, a mouse on a cake.
- "says": a speech bubble, up to 28 characters, best 1 to 3 words. "shade": strong, pale, white, black changes the main colour of a stamp.
- There are no other stamps. Tell the story so that these are enough.

A STORY THAT WORKS
- Write to "you". Start in the middle of a small problem with real stakes: the last biscuit, a lost sock, a dragon with no fire on the day of the party.
- Every choice must be tempting, and lead to something really different. Never one good and one stupid choice.
- Different ways may meet again in the same scene, which makes a small book feel big. Then the text of that scene must make sense from every way that leads there.
- Going back to an earlier scene is allowed, as long as there is a way out.
- Every ending should be worth finding: funny, strange or warm, and all different. No ending is a punishment.
- Be concrete and a little odd. Surprise beats explanation. Keep names, facts and things the person told you.
- Use Latin letters and no emoji. In a text, use '...' for speech.
- Check yourself: every id in "to" exists, every scene is reached by some choice, and at least 2 endings.

## Example

```json
{
  "title": "The Last Biscuit",
  "by": "For small mice with big plans",
  "color": "tomato",
  "cover": { "place": "kitchen", "stamps": [{ "stamp": "cat", "size": "big", "mood": "asleep" }, { "stamp": "biscuit", "on": "cat" }, { "stamp": "mouse", "at": "left", "size": "small", "mood": "love" }] },
  "scenes": [
    { "id": "start", "text": "It is midnight. One biscuit is left. The cat is asleep under it. You are a very small mouse with a very big plan.",
      "picture": { "place": "kitchen", "stamps": [{ "stamp": "cat", "at": "right", "size": "big", "mood": "asleep", "flip": true }, { "stamp": "biscuit", "on": "cat" }, { "stamp": "mouse", "at": "left", "size": "small", "mood": "sly" }] },
      "choices": [{ "text": "Tickle the cat's nose", "to": "tickle" }, { "text": "Ask politely", "to": "ask" }] },
    { "id": "tickle", "text": "The cat sneezes. The biscuit flies up. So do you. Below you are an open window and a bowl of soup.",
      "picture": { "place": "kitchen", "stamps": [{ "stamp": "mouse", "at": "sky", "size": "medium", "mood": "surprised" }, { "stamp": "biscuit", "at": "sky right" }, { "stamp": "soup", "at": "left" }, { "stamp": "cat", "at": "right", "mood": "angry" }] },
      "choices": [{ "text": "Aim for the window", "to": "moon" }, { "text": "Aim for the soup", "to": "soup" }] },
    { "id": "ask", "text": "The cat opens one eye. 'Nobody has ever asked before,' she says. 'They just scream.'",
      "picture": { "place": "kitchen", "stamps": [{ "stamp": "cat", "at": "right", "size": "big", "mood": "surprised" }, { "stamp": "mouse", "at": "left", "size": "small", "says": "May I?" }] },
      "choices": [{ "text": "Scream, to be polite", "to": "tickle" }, { "text": "Offer to share it", "to": "share" }] },
    { "id": "moon", "text": "You land on the roof, with the biscuit. The moon is full. Soon, so are you.",
      "picture": { "place": "night", "stamps": [{ "stamp": "house" }, { "stamp": "mouse", "on": "house", "mood": "love" }] }, "ending": "The Rooftop Picnic" },
    { "id": "soup", "text": "It is tomato. You float on your back and the biscuit goes soft in just the right way. It is the best bath of your life.",
      "picture": { "place": "kitchen", "stamps": [{ "stamp": "soup", "size": "big" }, { "stamp": "mouse", "on": "soup", "mood": "asleep" }] }, "ending": "The Soup Bath" },
    { "id": "share", "text": "Half for you, half for her. The crumbs go to the dog, who was awake the whole time and is so proud of you both.",
      "picture": { "place": "kitchen", "stamps": [{ "stamp": "mouse", "at": "left", "size": "small", "mood": "love" }, { "stamp": "cat", "at": "middle" }, { "stamp": "dog", "at": "right", "mood": "love" }] }, "ending": "Two Halves and a Dog" }
  ],
  "back": "One biscuit. One cat. One mouse who has thought about this a lot."
}
```
