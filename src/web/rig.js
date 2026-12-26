// The paper book on screen: real panels in space, moved by the same geometry that proves the page order.
import { corners, impose, leafOf, bookLeaf, PLUS_TURN } from "../core/fold.js";
import { placeOnPanel } from "../core/book.js";
import { toSvg } from "../core/pen.js";

const mix = (a, b, t) => a + (b - a) * t, clamp = (t) => Math.max(0, Math.min(1, t)), smooth = (t) => t * t * (3 - 2 * t), part = (u, a, b) => smooth(clamp((u - a) / (b - a)));
const el = (tag, cls, more = {}) => Object.assign(document.createElement(tag), { className: cls, ...more });
// u is how far the book is unfolded: 0 a closed book, 1 flat sheets. These are the moments in between.
export function moments(sheets) { const s = sheets > 1 ? 0.18 : 0; return { apart: [0, s], plus: [s, s + (1 - s) * 0.36], strip: [s + (1 - s) * 0.36, s + (1 - s) * 0.68], flat: [s + (1 - s) * 0.68, 1] }; }

// The same moments, told while the book is being folded instead of opened.
export function folding(u, sheets) { const m = moments(sheets); return u > m.flat[1] - 0.02 ? `${sheets > 1 ? "Two sheets" : "One sheet"} of paper, one cut${sheets > 1 ? " in each" : ""}.` : u > m.flat[0] ? "Fold the back half down." : u > m.strip[0] ? "Push the ends together, and the cut opens." : u > m.plus[0] ? "Swing the pages round the cover." : sheets > 1 && u > 0.02 ? "Slip one small book into the other." : ""; }

export function buildRig(space, book, paper, onChoice, onPeek) {
  space.replaceChildren(); const { sheets, total } = book, leaves = total / 2, spot = placeOnPanel(1, paper), ratio = spot.h / spot.w, shadow = el("div", "shadow"), cuts = Array.from({ length: sheets }, () => el("div", "cut")), panels = [], byPage = new Map(); space.append(shadow, ...cuts);
  impose(sheets).forEach((sheet, s) => sheet.forEach((o) => {
    const p = book.pages[o.page - 1], at = placeOnPanel(o.page, paper), box = el("div", "panel"), front = el("div", `front ${o.page % 2 ? "odd" : "even"}`), blank = el("div", "blank"), shade = el("div", "shade");
    front.innerHTML = `<svg viewBox="0 0 ${at.w} ${at.h}" aria-hidden="true"><g transform="translate(${at.x} ${at.y})"><g class="art">${toSvg(p.items)}</g></g></svg>`; // only numbers and colour names from the pen, never text from a recipe
    p.hits.forEach((h, i) => { const b = el("button", "choice", { type: "button", tabIndex: -1 }); b.setAttribute("aria-label", `${h.text}: turn to page ${h.page}`); Object.assign(b.style, { left: `${((at.x + h.x) / at.w) * 100}%`, top: `${((at.y + h.y) / at.h) * 100}%`, width: `${(h.w / at.w) * 100}%`, height: `${(h.h / at.h) * 100}%` }); b.onclick = () => onChoice(h, i); front.append(b); });
    const cover = el("button", "peek", { type: "button", tabIndex: -1 }); cover.innerHTML = "<span></span>"; cover.setAttribute("aria-label", "Peek at the page next to yours"); cover.onclick = () => { cover.classList.add("lifted"); onPeek(o.page); }; front.append(cover, shade); box.append(blank, front); space.append(box);
    const item = { ...o, sheet: s, leaf: bookLeaf(sheets, s, leafOf(o)), own: leafOf(o), box, front, shade, blank, at }; panels.push(item); byPage.set(o.page, item);
  }));
  const turned = Array(leaves).fill(0), rig = { panels, byPage, leaves, turned, u: 0, W: 200, ratio, sheets, focus: 0.5, page: 1 };
  rig.size = (w) => { rig.W = w; for (const p of panels) { p.box.style.width = `${w}px`; p.box.style.height = `${w * ratio}px`; } shadow.style.width = `${w * 2}px`; shadow.style.height = `${w * ratio}px`; for (const c of cuts) c.style.width = `${w * 2}px`; };
  // Puts every panel in its place. view: { x, y, w, h } is the free space on screen, close: how much one page may fill it.
  rig.draw = (view) => {
    const { u, W } = rig, H = W * ratio, m = moments(sheets), thick = 1.3, plus = part(u, ...m.plus), theta = u >= m.strip[0] ? 90 * (1 - part(u, ...m.strip)) : 90, alpha = 180 * (1 - part(u, ...m.flat)), apart = part(u, ...m.apart), loose = 1 - plus;
    for (const p of panels) {
      const turn = PLUS_TURN.map((full, own) => (u > 0 ? full * plus : -180 * turned[bookLeaf(sheets, p.sheet, own)])), k = corners(p, { alpha, theta: theta > 89.99 ? 90 : theta, turn }, W, H), t = turned[p.leaf], push = sheets > 1 ? (p.sheet ? 1 : -1) * apart * H * mix(0.54, 1.04, part(u, ...m.flat)) : 0;
      const [o, a, b] = p.turned ? [k[2], k[3], k[1]] : [k[0], k[1], k[3]], css = ([x, y, z]) => [x, -z, -y], O = css(o), X = css(a).map((v, i) => (v - O[i]) / W), Y = css(b).map((v, i) => (v - O[i]) / H), N = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
      const pile = (u > 0 ? -p.leaf : mix(-p.leaf, p.leaf - leaves + 1, t)) * thick * loose, F = [O[0] + N[0] * 0.5, O[1] + N[1] * 0.5 + push, O[2] + N[2] * 0.5 + pile];
      p.box.style.transform = `matrix3d(${[...X, 0, ...Y, 0, ...N, 0, ...F, 1].map((v) => (Math.abs(v) < 1e-6 ? 0 : v.toFixed(5))).join(",")})`; p.shade.style.opacity = (Math.max(0, 1 - Math.abs(N[2])) * 0.38).toFixed(3);
      const open = u > 0 && (plus > 0.02 || apart > 0.02);
      p.deep = u === 0 && !isTop(rig, p); p.open = open; p.box.style.visibility = p.deep ? "hidden" : "visible"; p.N = N; p.mid = [0, 1, 2].map((i) => F[i] + (X[i] * W + Y[i] * H) / 2);
    }
    // The camera: close to the open book, further away for the big sheet, and looking down while it stands like a plus sign.
    const flat = part(u, ...m.flat), strip = part(u, ...m.strip), stand = plus * (1 - flat), wide = mix(mix(u > 0 ? 1.15 : 1, 2.3, plus), 4.1, strip), rows = mix(1, sheets > 1 ? 2.3 : 1, clamp(apart * 3)) * mix(1, 2, flat) * mix(1, 1.5, stand), fitted = Math.min(view.w / (W * wide), view.h / (H * rows)), scale = u > 0 ? mix(Math.min(rig.zoom ?? 1, view.h / H), fitted, clamp(u * 9)) : rig.zoom ?? 1, fx = u > 0 ? mix(rig.focus, 0, plus) : rig.focus, fy = mix(0.5, 1, flat);
    space.style.transform = `translate3d(${view.x + view.w / 2}px, ${view.y + view.h / 2}px, 0) rotateX(${(mix(5, -32, stand) * (1 - flat)).toFixed(2)}deg) rotateY(${(stand * -24).toFixed(2)}deg) scale(${scale.toFixed(4)}) translate3d(${(-fx * W).toFixed(2)}px, ${(fy * H).toFixed(2)}px, 0)`;
    // Which side of each panel does the reader see? Worked out here, because browsers disagree when two sheets touch.
    const rx = (mix(5, -32, stand) * (1 - flat) * Math.PI) / 180, ry = (stand * -24 * Math.PI) / 180, spin = ([x, y, z]) => { const a = x * Math.cos(ry) + z * Math.sin(ry), b = z * Math.cos(ry) - x * Math.sin(ry); return [a, y * Math.cos(rx) - b * Math.sin(rx), y * Math.sin(rx) + b * Math.cos(rx)]; };
    for (const p of panels) { const at = p.at3 = spin([(p.mid[0] - fx * W) * scale, (p.mid[1] + fy * H) * scale, p.mid[2] * scale]), n = spin(p.N), eye = [space.parentNode.clientWidth / 2 - view.x - view.w / 2 - at[0], space.parentNode.clientHeight / 2 - view.y - view.h / 2 - at[1], 2400 - at[2]], front = n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2] > 0; p.front.style.visibility = front && !p.deep ? "visible" : "hidden"; p.blank.style.visibility = !front && p.open ? "visible" : "hidden"; }
    [...panels].sort((a, b) => a.at3[2] - b.at3[2]).forEach((p, i) => { p.box.style.zIndex = i + 1; }); // for browsers that lose the depth
    cuts.forEach((c, s) => { c.style.opacity = Math.max(0, flat * 12 - 11); c.style.transform = `translate3d(${-W}px, ${-H - 2 + (sheets > 1 ? (s ? 1 : -1) * H * 1.04 : 0)}px, 2px)`; });
    const half = Math.min(1, turned.reduce((a, b) => a + b, 0)), right = Math.min(1, leaves - turned.reduce((a, b) => a + b, 0)); shadow.style.transform = `translate3d(${-W * half}px, ${-H + 10}px, ${-leaves * thick - 8}px) scaleX(${(half + right) / 2})`; shadow.style.opacity = u > 0 ? Math.max(0, 1 - u * 14) : 1;
  };
  return rig;
}
// Only the pages on top of the two piles, and those on the move, need to be drawn.
function isTop(rig, p) { const t = rig.turned, at = t[p.leaf]; if (at > 0 && at < 1) return true; return at === 0 ? p.leaf === t.findIndex((v) => v === 0) : p.leaf === t.findLastIndex((v) => v === 1); }
