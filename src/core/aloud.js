// Reading a page aloud with a voice that is already on this device.
const TOYS = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|eddy|flo|fred|good news|grandma|grandpa|jester|junior|kathy|organ|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox)\b/i; // voices that are jokes, or sound like 1984
const NICE = /premium|enhanced|natural|neural/i, FINE = /^(samantha|ava|allison|karen|daniel|moira|serena|tessa|microsoft (aria|jenny|zira|david))/i;
export const languageOf = (text, usual = "en") => (/\b(the|you|and|your)\b/i.test(text) ? "en" : usual);
// Only voices that work on the device itself. Others would send the story to a company's computer.
export function pickVoice(voices, language) {
  const two = String(language).slice(0, 2).toLowerCase(), score = (v) => (NICE.test(v.name) ? 8 : 0) + (FINE.test(v.name) ? 4 : 0) + (v.default ? 2 : 0) + (String(v.lang).replace("_", "-").toLowerCase() === String(language).toLowerCase() ? 1 : 0);
  return voices.filter((v) => v.localService && String(v.lang).slice(0, 2).toLowerCase() === two && !TOYS.test(v.name)).sort((a, b) => score(b) - score(a))[0] ?? null;
}
export const spoken = (page) => [page.says, ...page.hits.map((h) => `${h.text.replace(/[.!?,;:]+$/, "")}: page ${h.page}.`)].join(" ");
