// Draws the pen strokes into dots, so that an AI agent can look at the pages without a browser.
export function canvas(width, height, rgb = [255, 255, 255]) { const data = new Uint8Array(width * height * 3); for (let i = 0; i < data.length; i++) data[i] = rgb[i % 3]; return { width, height, data }; }
function blend(im, cover, x0, y0, w, h, rgb) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = Math.min(1, cover[j * w + i]); if (a <= 0) continue; const k = ((y0 + j) * im.width + x0 + i) * 3; for (let c = 0; c < 3; c++) im.data[k + c] = Math.round(im.data[k + c] * (1 - a) + rgb[c] * a); }
}
export function paint(im, items, colors, { x = 0, y = 0, k = 1 } = {}) {
  for (const it of items) {
    const p = it.p.map(([a, b]) => [x + a * k, y + b * k]), r = it.stroke ? Math.max(0.35, (it.w * k) / 2) : 0, xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    const x0 = Math.max(0, Math.floor(Math.min(...xs) - r - 1)), y0 = Math.max(0, Math.floor(Math.min(...ys) - r - 1)), x1 = Math.min(im.width, Math.ceil(Math.max(...xs) + r + 1)), y1 = Math.min(im.height, Math.ceil(Math.max(...ys) + r + 1)), w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0) continue;
    if (it.fill) {
      const cover = new Float32Array(w * h), SUB = 4;
      for (let j = 0; j < h * SUB; j++) {
        const yy = y0 + (j + 0.5) / SUB, hits = [];
        for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (a[1] <= yy !== b[1] <= yy) hits.push([a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), a[1] < b[1] ? 1 : -1]); }
        hits.sort((a, b) => a[0] - b[0]); let turn = 0;
        for (let i = 0; i + 1 < hits.length; i++) { turn += hits[i][1]; if (!turn) continue; const from = Math.max(0, hits[i][0] - x0), to = Math.min(w, hits[i + 1][0] - x0); for (let q = Math.floor(from); q < to; q++) cover[(j >> 2) * w + q] += Math.max(0, Math.min(to, q + 1) - Math.max(from, q)) / SUB; }
      }
      blend(im, cover, x0, y0, w, h, colors[it.fill]);
    }
    if (it.stroke) {
      const cover = new Float32Array(w * h);
      for (let i = 0; i < Math.max(1, p.length - (it.closed ? 0 : 1)); i++) {
        const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
        for (let yy = Math.max(y0, Math.floor(Math.min(a[1], b[1]) - r - 1)); yy < Math.min(y1, Math.max(a[1], b[1]) + r + 1); yy++) for (let xx = Math.max(x0, Math.floor(Math.min(a[0], b[0]) - r - 1)); xx < Math.min(x1, Math.max(a[0], b[0]) + r + 1); xx++) {
          const u = xx + 0.5 - a[0], v = yy + 0.5 - a[1], t = L ? Math.max(0, Math.min(1, (u * dx + v * dy) / L)) : 0, c = r + 0.5 - Math.hypot(u - t * dx, v - t * dy), q = (yy - y0) * w + xx - x0; if (c > cover[q]) cover[q] = Math.min(1, c);
        }
      }
      blend(im, cover, x0, y0, w, h, colors[it.stroke]);
    }
  }
}
