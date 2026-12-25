// Every sound is made here, from noise and plain waves. There are no audio files.
let ctx = null, out = null, muted = false, hiss = null;
export const isMuted = () => muted;
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.8; }
export function wake() {
  if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(ctx.destination); hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ctx.state === "suspended") ctx.resume();
}
function rustle(long, loud, from, to, wait = 0, q = 0.8) { // paper: noise through a filter that slides
  if (!ctx) return; const t = ctx.currentTime + wait, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; s.loop = true; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + long * 0.3); g.gain.linearRampToValueAtTime(loud * 0.35, t + long * 0.65); g.gain.exponentialRampToValueAtTime(0.001, t + long); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + long);
}
function tone(f, loud, long, wait = 0, type = "sine") { const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(out); o.start(t); o.stop(t + long); }
export function flip(wait = 0) { rustle(0.34, 0.5, 900, 3800, wait); rustle(0.09, 0.55, 2600, 700, wait + 0.3, 0.6); }
export function crease() { rustle(0.14, 0.4, 2400, 5200, 0, 1.6); }
export function pencil() { rustle(0.07, 0.35, 4200, 5600, 0, 2); rustle(0.09, 0.35, 5200, 3800, 0.09, 2); }
export function theEnd() { if (ctx) [523, 659, 784, 659, 1047].forEach((f, i) => { tone(f, 0.2, 1.3, 0.35 + i * 0.13); tone(f * 3, 0.035, 0.5, 0.35 + i * 0.13); }); } // a small music box
