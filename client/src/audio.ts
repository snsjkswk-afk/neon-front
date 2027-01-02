import { chime, finaleBeats, prism } from "./chime";
let ctx, opts;
let bus: GainNode | undefined;
let finishUntil = 0;
let texture: AudioBuffer | undefined;
// Band-limited air and a short metallic snap, shared by both sound sets.
function accent(
  output: GainNode,
  start: number,
  duration: number,
  rising: boolean,
) {
  if (!texture || texture.sampleRate !== ctx.sampleRate) {
    texture = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * 0.4),
      ctx.sampleRate,
    );
    const data = texture.getChannelData(0);
    let seed = 31;
    for (let i = 0; i < data.length; i++)
      data[i] = (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
  }
  const source = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    envelope = ctx.createGain();
  source.buffer = texture;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(rising ? 460 : 5400, start);
  filter.frequency.exponentialRampToValueAtTime(
    rising ? 5800 : 700,
    start + duration,
  );
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(
    rising ? 0.14 : 0.35,
    start + (rising ? duration * 0.83 : 0.002),
  );
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter).connect(envelope).connect(output);
  source.start(start, 0, duration);
}
// Short foley on the effects bus. The mechanism and its latch sound only
// when their frames are reached, so an interrupted check cannot play later.
export function handling(id: number, cue: number) {
  if (!ctx || ctx.state !== "running" || document.hidden || !opts.master || !opts.fx) return;
  const output = ctx.createGain(), pan = ctx.createStereoPanner();
  const now = ctx.currentTime, release = cue === 3;
  const cloth = cue === 1 || cue === 4;
  pan.pan.value = cue === 4 ? .26 : -.2;
  output.gain.value = opts.master * opts.fx * (cloth ? .16 : release ? .45 : .34);
  output.connect(pan).connect(ctx.destination);
  accent(output, now, cloth ? .12 : release ? .058 : .09, !release);
  if (cloth) return;
  const resonance = [391, 628, 485, 214, 736, 321][id];
  tone(resonance * (release ? .66 : 1), release ? .072 : .043, .055, -.2);
  if (release) accent(output, now + .025, .032, false);
}
export function silence() {
  finishUntil = 0;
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
  // Same filtered crack as a local shot, with a shorter release.
  const glass = opts.timbre !== 1 && opts.timbre !== 2;
  if (opts.timbre === 2) accent(output, now, 0.052, false);
  if (streak >= 5) {
    finishUntil = now + 1;
    accent(output, now + finaleBeats[3], 0.11, false);
  } else if (streak === 4) {
    const landing = glass ? 0.172 : 0.215;
    accent(output, now, landing, true);
    if (!glass) accent(output, now + landing, 0.16, false);
    finishUntil = now + (glass ? 0.72 : 0.73);
  }
  for (const note of glass ? prism(streak) : chime(streak, opts.timbre === 1)) {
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
    if ((glass || streak >= 4) && note.length >= 0.2 && note.from === note.to)
      env.gain.exponentialRampToValueAtTime(
        note.gain * 0.22,
        start + note.length * 0.57,
      );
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
  if (!ctx || document.hidden || !opts.master || !opts.fx) return;
  if (p === me && id !== 5) {
    // Short noise transient, descending body and a quieter action closing.
    // Keep the separate positional voice for other players.
    const [base, length, snap, volume] = [
      [204, 0.18, 0.082, 0.72],
      [275, 0.115, 0.054, 0.56],
      [155, 0.33, 0.175, 0.86],
      [139, 0.29, 0.19, 0.93],
      [255, 0.145, 0.067, 0.62],
    ][id];
    const t = ctx.currentTime, out = ctx.createGain();
    out.gain.value = opts.master * opts.fx * volume;
    out.connect(ctx.destination);
    accent(out, t, snap, false);
    const layer = (start, from, to, duration, gain, type) => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(to, start + duration * 0.58);
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(gain, start + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(g).connect(out);
      osc.start(start);
      osc.stop(start + duration);
    };
    layer(t, base, 52, length, 0.39, "sine");
    layer(t, base * 3.8, base * 0.8, snap, 0.18, "triangle");
    layer(t + length * 0.38, base * 6, base * 2, 0.032, 0.049, "triangle");
    return;
  }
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
  // A match-winning elimination and the result packet arrive on the same tick.
  if (ctx && ctx.currentTime < finishUntil) return;
  (win ? [392, 493, 587, 784] : [392, 349, 293, 196]).forEach((n, i) =>
    setTimeout(() => tone(n, 0.6, 0.09, 0, true), i * 170),
  );
}
