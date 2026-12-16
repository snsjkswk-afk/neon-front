import { chime } from "./chime";
let ctx, opts;
let bus: GainNode | undefined;
export function silence() {
  if (!bus) return;
  bus.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
  bus = undefined;
}
export function elimination(streak: number) {
  if (!ctx || document.hidden || !opts.master || !opts.feedback) return;
  silence();
  const output = ctx.createGain();
  bus = output;
  output.gain.value = opts.master * opts.feedback;
  output.connect(ctx.destination);
  const now = ctx.currentTime;
  for (const note of chime(streak, opts.timbre === 1)) {
    const osc = ctx.createOscillator(),
      env = ctx.createGain(),
      pan = ctx.createStereoPanner();
    const start = now + note.delay,
      end = start + note.length;
    pan.pan.value = note.pan;
    osc.type = note.type;
    osc.frequency.setValueAtTime(note.from, start);
    osc.frequency.exponentialRampToValueAtTime(note.to, end);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(note.gain, start + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(env).connect(pan).connect(output);
    osc.start(start);
    osc.stop(end);
  }
}
export function audio(o) {
  opts = o;
  if (ctx) {
    ctx.resume();
    return;
  }
  ctx = new AudioContext();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) silence();
  });
  let beat = 0;
  setInterval(() => {
    if (ctx.state !== "running" || document.hidden) return;
    if (!document.getElementById("menu").hidden) {
      const notes = [130.81, 196, 261.63, 293.66, 110, 164.81, 220, 196];
      tone(notes[beat++ % 8], 1.35, 0.043, Math.sin(beat) * 0.4, true, "sine");
    } else if (!document.getElementById("hud").hidden && beat++ % 4 === 0) {
      tone(
        54 + Math.random() * 7,
        2.5,
        0.045,
        Math.sin(beat),
        false,
        "sine",
        true,
      );
    }
  }, 550);
}
export function tone(
  f = 720,
  d = 0.07,
  v = 0.06,
  pan = 0,
  music = false,
  type = "triangle",
  ambient = false,
) {
  if (!ctx) return;
  const a = ctx.createOscillator(),
    g = ctx.createGain(),
    p = ctx.createStereoPanner(),
    t = ctx.currentTime;
  p.pan.value = Math.max(-1, Math.min(1, pan));
  a.type = type;
  a.frequency.setValueAtTime(f, t);
  a.frequency.exponentialRampToValueAtTime(f * (music ? 1.002 : 0.37), t + d);
  g.gain.setValueAtTime(
    0.00001 +
      v * opts.master * (ambient ? opts.ambient : music ? opts.music : opts.fx),
    t,
  );
  g.gain.exponentialRampToValueAtTime(0.00001, t + d);
  a.connect(g).connect(p).connect(ctx.destination);
  a.start();
  a.stop(t + d);
}
export function sound(p, me, a, id) {
  const x = p.x - me.x,
    z = p.z - me.z,
    d = Math.hypot(x, z);
  tone(
    [440, 685, 215, 99, 815, 1250][id],
    id === 2 ? 0.46 : 0.17,
    0.15 / (1 + d * 0.23),
    (x * Math.cos(a) + z * Math.sin(a)) / (1 + d),
    false,
    id === 3 ? "sawtooth" : "triangle",
  );
}
export function melody(win) {
  (win ? [392, 493, 587, 784] : [392, 349, 293, 196]).forEach((n, i) =>
    setTimeout(() => tone(n, 0.6, 0.09, 0, true), i * 170),
  );
}
