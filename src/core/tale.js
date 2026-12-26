// A book about you, without any AI: a name, a hero, a problem and a friend, put together into a recipe.
// It goes through the same checks as a recipe from a chatbot, and the tests walk every combination.
import { unknownLetters } from "./font.js";
export const NAME = 14; // the longest name, in letters

export const HEROES = {
  kid: { a: "a kid", color: "tomato", way: "Ask why, forty times", did: "You ask why. Then you ask why again. After the fortieth why, somebody cracks." },
  cat: { a: "a cat", color: "mustard", way: "Push a cup off the table", did: "You look everyone in the eye and push a cup off the table. Crash. Now they listen." },
  dragon: { a: "a dragon", color: "leaf", way: "Breathe a little fire", did: "You breathe a very small fire. It is still a fire. Suddenly everybody is helpful." },
  pirate: { a: "a pirate", color: "teal", way: "Shout ARRR", did: "You shout ARRR so loudly that a shelf falls down. Behind it is a map. Classic." },
  robot: { a: "a robot", color: "sky", way: "Press the red button", did: "You press your own red button and beep for a minute. Then you print out an answer." },
  dog: { a: "a dog", color: "clay", way: "Sniff everything, twice", did: "You sniff a shoe, a lamp and your own tail. Somewhere in there is a clue." },
  ghost: { a: "a ghost", color: "violet", way: "Walk through the wall", did: "You walk through a wall, then back again for your hat. Walls hear everything. This one talks." },
  grandma: { a: "a grandma", color: "rose", way: "Use the hard stare", did: "You put on your glasses and stare. Nobody has ever lasted longer than a minute." },
};
export const FRIENDS = {
  potato: { name: "Gary", a: "a potato", did: "Gary says nothing. Gary is a potato. But Gary is clearly looking at something." },
  snail: { name: "Turbo", a: "a snail", did: "“Keep up!” shouts Turbo. It takes ages. You get there first, twice." },
  duck: { name: "Brenda", a: "a duck", did: "Brenda says quack, in a way that means: obviously. So you follow Brenda." },
  octopus: { name: "Inky", a: "an octopus", did: "Inky has eight ideas and points in eight directions. One of them is right." },
  mouse: { name: "Crumb", a: "a mouse", did: "Crumb knows every hole in the world, and has lived in most of them." },
  owl: { name: "Otis", a: "an owl", did: "Otis has only read one book, but has read it ninety times. It helps." },
};

// Each problem gets the hero h, the friend f and the name n, and gives back the story. me and pal put the two in a picture.
const me = (h, at, mood, more = {}) => ({ stamp: h.key, at, mood, ...more }), pal = (f, at, mood, more = {}) => ({ stamp: f.key, at, mood, size: "small", ...more });
const scene = (id, text, place, stamps, choices) => ({ id, text, picture: { place, stamps }, choices: choices.map(([t, to]) => ({ text: t, to })) }), end = (id, text, place, stamps, ending) => ({ id, text, picture: { place, stamps }, ending });
export const PROBLEMS = {
  moon: {
    say: "The moon is missing", stamp: { stamp: "moon", mood: "asleep" },
    tell: (h, f, n) => ({
      title: `${n} and the Missing Moon`, back: `${h.A}, ${f.a} and no moon at all. What could go wrong?`, cover: { place: "forest", stamps: [me(h, "middle", "surprised", { size: "big" }), pal(f, "left", "happy")] },
      scenes: [
        scene("start", `Somebody has taken the moon. The night is so dark that it bumps into things. “Send for ${n}!” says everyone. That's you. You are ${h.a}.`, "forest", [me(h, "left", "surprised"), pal(f, "right", "scared", { says: "So dark!" })], [[h.way, "way"], [`Follow ${f.name} ${f.the}`, "friend"]]),
        scene("way", `${h.did} The trail leads to a tall, tall hill.`, "hills", [me(h, "middle", "sly", { size: "big" })], [["Climb to the top", "nap"], ["Look under the hill", "monster"]]),
        scene("friend", `${f.did} There is a hole in a hill, and something round and bright is stuck in it.`, "hills", [me(h, "left", "surprised"), { stamp: "hole", at: "middle", size: "small" }, pal(f, "right", "sly")], [["Pull very hard", "pop"], ["Squeeze in past it", "monster"]]),
        end("nap", "The moon is lying on the hilltop. “Five more minutes,” it says. So you lie down too. They are the best five minutes of the year.", "hills", [{ stamp: "moon", at: "right", size: "medium", mood: "asleep" }, me(h, "left", "asleep")], "Five More Minutes"),
        end("monster", "A monster took the moon home, because the dark is scary. You find it a lantern instead. The moon says it was nice to be needed.", "cave", [me(h, "left", "love"), { stamp: "lantern", at: "middle", size: "small" }, { stamp: "monster", at: "right", mood: "happy" }], "A Light for the Monster"),
        end("pop", `Pop! The moon flies out like a cork and rolls home across the sky. It has a dent now. The dent looks exactly like ${n}.`, "space", [{ stamp: "moon", at: "sky left", size: "medium", mood: "surprised" }, me(h, "middle", "happy"), pal(f, "right", "love")], "That Dent Is You"),
      ],
    }),
  },
  cake: {
    say: "The cake ran away", stamp: { stamp: "cake", mood: "scared" },
    tell: (h, f, n) => ({
      title: `${n} and the Runaway Cake`, back: `${h.A}, ${f.a} and a cake with other plans. Please bring a fork, just in case.`, cover: { place: "hills", stamps: [{ stamp: "cake", at: "right", mood: "scared", size: "medium" }, me(h, "left", "surprised", { size: "medium" })] },
      scenes: [
        scene("start", `It's party time. The cake sees the candles, says “no thank you” and runs. “After it, ${n}!” shout the guests. You are ${h.a}. You run too.`, "town", [{ stamp: "cake", at: "right", mood: "scared", says: "No thank you!" }, me(h, "left", "surprised")], [[h.way, "way"], [`Follow ${f.name} ${f.the}`, "friend"]]),
        scene("way", `${h.did} The cake was seen on its way to the sea.`, "town", [me(h, "middle", "sly", { size: "big" })], [["Run to the sea", "boat"], [`Ask ${f.name} ${f.the}`, "friend"]]),
        scene("friend", `${f.did} The cake is hiding behind a tree. It is a very thin tree.`, "forest", [me(h, "left", "sly"), pal(f, "middle", "happy"), { stamp: "cake", at: "right", mood: "scared" }], [["Dress up as a cake", "twins"], ["Say sorry to the cake", "guest"]]),
        end("boat", "The cake has bought a small boat. It waves. You wave back until it is only a crumb. Some cakes are meant to travel.", "sea", [{ stamp: "boat", at: "right", size: "medium" }, { stamp: "cake", on: "boat", size: "small", mood: "happy" }, me(h, "left", "love", { size: "small" })], "Goodbye, Cake"),
        end("twins", "You put a candle on your head. The cake is delighted. At last, somebody who understands! You dance until your candle goes out.", "stage", [me(h, "left", "happy"), { stamp: "candle", on: h.key, size: "small" }, { stamp: "cake", at: "right", mood: "love" }], "The Two Cakes"),
        end("guest", `“Nobody ever asks me to dance,” says the cake. ${n} does. It comes back as a guest, and everybody eats biscuits.`, "room", [me(h, "left", "love"), { stamp: "cake", at: "middle", mood: "love" }, pal(f, "right", "happy")], "The Cake Is Invited"),
      ],
    }),
  },
  bed: {
    say: "A monster is in my bed", stamp: { stamp: "monster", mood: "asleep" },
    tell: (h, f, n) => ({
      title: `${n} and the Bed Monster`, back: `${h.A}, ${f.a} and one bed. Somebody will have to sleep on the floor.`, cover: { place: "bedroom", stamps: [{ stamp: "bed", at: "right", size: "medium" }, { stamp: "monster", on: "bed", mood: "asleep", size: "medium" }, me(h, "left", "angry", { size: "medium" })] },
      scenes: [
        scene("start", `There is a monster in your bed, and it's wearing your socks. “Goodnight, ${n},” it says, and turns off the light. You are ${h.a}. It is your bed.`, "bedroom", [me(h, "left", "angry"), { stamp: "bed", at: "right" }, { stamp: "monster", on: "bed", size: "small", mood: "sly", says: "Goodnight!" }], [[h.way, "way"], [`Wake up ${f.name} ${f.the}`, "friend"]]),
        scene("way", `${h.did} The monster hides under the blanket and says it is a pillow.`, "bedroom", [me(h, "left", "sly"), { stamp: "bed", at: "right", size: "medium", mood: "scared" }], [["Sit on the pillow", "pillow"], ["Tell it a story", "story"]]),
        scene("friend", `${f.did} Under the bed is a tiny suitcase. This monster has run away from home!`, "bedroom", [me(h, "left", "surprised"), { stamp: "chest", at: "middle", size: "small" }, pal(f, "right", "sad")], [["Call its mother", "mother"], ["Tell it a story", "story"]]),
        end("pillow", "It is the softest thing you have ever sat on, and it giggles. You both fall asleep and miss breakfast. And lunch.", "bedroom", [{ stamp: "monster", at: "right", size: "medium", mood: "happy" }, me(h, "left", "asleep")], "The Giggling Pillow"),
        end("story", `You tell the one about ${n} and ${f.name}. The monster laughs, cries and snores, in that order. It comes back every Friday.`, "bedroom", [me(h, "left", "happy"), { stamp: "book", at: "middle", size: "small" }, { stamp: "monster", at: "right", mood: "love" }], "Friday Is Story Night"),
        end("mother", `She comes at once. She is as big as a bus. “Thank you, ${n},” she says, and gives you a biscuit the size of a door.`, "bedroom", [{ stamp: "monster", at: "right", size: "big", mood: "love" }, { stamp: "biscuit", at: "middle", size: "medium" }, me(h, "left", "surprised", { size: "small" })], "A Very Big Biscuit"),
      ],
    }),
  },
  sock: {
    say: "My sock wants to be king", stamp: { stamp: "sock", mood: "sly" },
    tell: (h, f, n) => ({
      title: `${n} and the Sock King`, back: `${h.A}, ${f.a} and a sock with a crown. Only one of them can rule the bedroom.`, cover: { place: "bedroom", stamps: [{ stamp: "sock", at: "right", mood: "sly", size: "medium" }, { stamp: "crown", on: "sock" }, me(h, "left", "surprised", { size: "medium" })] },
      scenes: [
        scene("start", `You wake up, and your left sock is wearing a crown. “Kneel, ${n}!” it says. You are ${h.a}. You don't kneel for socks. Not on a Monday.`, "bedroom", [me(h, "left", "surprised"), { stamp: "sock", at: "right", mood: "sly", says: "Kneel!" }, { stamp: "crown", on: "sock" }], [[h.way, "way"], [`Fetch ${f.name} ${f.the}`, "friend"]]),
        scene("way", `${h.did} The sock is impressed. It offers you a job.`, "bedroom", [me(h, "left", "sly", { size: "medium" }), { stamp: "sock", at: "right", mood: "surprised" }, { stamp: "crown", on: "sock" }], [["Take the job", "job"], ["Ask for an election", "vote"]]),
        scene("friend", `${f.did} Behind the washing machine sit forty more socks. They all want a crown.`, "room", [{ stamp: "washer", at: "middle", size: "medium" }, me(h, "left", "surprised"), pal(f, "right", "surprised")], [["Give them all crowns", "kings"], ["Ask for an election", "vote"]]),
        end("job", "You are now the Minister of Left Feet. You get a hat, a desk and a long lunch. The right feet write angry letters.", "room", [me(h, "left", "happy"), { stamp: "hat", on: h.key }, { stamp: "letter", at: "right", size: "medium", mood: "angry" }], "Minister of Left Feet"),
        end("vote", `Every sock in the house votes for itself. You get two votes: one from you and one from ${f.name}. You win. All hail ${n}!`, "stage", [me(h, "middle", "love"), { stamp: "crown", on: h.key }, pal(f, "left", "happy"), { stamp: "sock", at: "right", size: "small", mood: "sad" }], "Two Votes Are Enough"),
        end("kings", "Now everybody is a king, so nobody has to kneel. It is very peaceful. Then you step on a crown with your bare foot.", "bedroom", [{ stamp: "sock", at: "left", mood: "happy", size: "small" }, { stamp: "crown", at: "right", size: "small" }, me(h, "middle", "surprised", { says: "Ow!" })], "Forty Kings and One Ow"),
      ],
    }),
  },
};

const tidy = (v) => String(v ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim();
// What is wrong with a name, in words for the person who typed it. Empty when it is fine.
export function nameProblem(v) {
  const n = tidy(v); if (!n) return "Type a name first. Any name will do."; if ([...n].length > NAME) return `That name is a bit long for a small book. ${NAME} letters fit.`;
  const odd = unknownLetters(n); return odd.length ? `This book can't write ${odd.slice(0, 3).join(" ")} yet. Letters like A, é and ñ work.` : "";
}
export function tale({ name, hero, problem, friend }) {
  if (nameProblem(name) || !Object.hasOwn(HEROES, hero) || !Object.hasOwn(PROBLEMS, problem) || !Object.hasOwn(FRIENDS, friend)) return null; const h = HEROES[hero], f = FRIENDS[friend], n = tidy(name);
  return { ...PROBLEMS[problem].tell({ ...h, key: hero, A: h.a[0].toUpperCase() + h.a.slice(1) }, { ...f, key: friend, the: `the ${friend}` }, n), by: `Starring ${n}`, color: h.color };
}
