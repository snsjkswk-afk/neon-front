// Leave a short silence after each of the first three strikes. Only the
// fourth has a sustained tail. All timbres share the same timing.
export const finaleBeats = [0, 0.132, 0.264, 0.432] as const;

// A struck glass core, short upward chirp and detuned stereo reflections.
export function prism(streak: number) {
  const tier = Math.max(1, Math.min(5, Math.floor(streak)));
  const root = [425, 512, 636, 762, 910][tier - 1];
  const notes: ReturnType<typeof chime> = [];
  function voice(from: number, to: number, delay: number, length: number,
    gain: number, pan = 0, type: OscillatorType = "sine") {
    notes.push({ from, to, delay, length, gain, pan, type });
  }
  function ring(f: number, at: number, tail: number, gain: number) {
    voice(f * 0.78, f, at, 0.028, gain * 0.68, 0, "triangle");
    voice(f, f, at + 0.009, tail, gain);
    voice(f * 2.14, f * 2.02, at, 0.115, gain * 0.48);
    voice(f * 3.42, f * 3.39, at, 0.073, gain * 0.24);
    for (const side of [-1, 1]) {
      const detuned = f * (1 + side * 0.006);
      voice(detuned, detuned, at + 0.041 + side * 0.009, tail, gain * 0.27, side * 0.78);
    }
  }
  voice(230, 61, 0, 0.135, 0.29);
  voice(3250, 1020, 0, 0.026, 0.115, 0, "triangle");
  ring(root, 0, tier === 5 ? 0.078 : 0.32 + tier * 0.027, 0.32);
  if (tier === 2) ring(root * 1.32, 0.073, 0.29, 0.19);
  if (tier === 3) {
    ring(root * 0.81, 0.056, 0.21, 0.16);
    ring(root * 1.51, 0.127, 0.37, 0.225);
  }
  if (tier === 4) {
    voice(375, 1760, 0.036, 0.136, 0.12, 0, "triangle");
    ring(root * 1.19, 0.078, 0.25, 0.19);
    ring(root * 1.68, 0.172, 0.49, 0.27);
  }
  if (tier === 5) {
    const [, second, third, last] = finaleBeats;
    ring(root * 1.16, second, 0.078, 0.34);
    ring(root * 1.43, third, 0.1, 0.36);
    voice(168, 39, last, 0.35, 0.36);
    ring(root * 0.69, last, 0.51, 0.3);
    voice(root * 1.38, root * 1.38, last + 0.009, 0.48, 0.18);
    voice(1720, 1713, last, 0.46, 0.095, 0.49);
  }
  return notes;
}

// Keep the impact centered
// and spread only the overtones so they don't imply a direction of travel.
export function chime(streak: number, bright: boolean) {
  const tier = Math.min(5, Math.max(1, Math.floor(streak)));
  const root =
    (bright ? 369.99 : 277.18) * 2 ** ([0, 3, 5, 7, 10][tier - 1] / 12);
  const notes: {
    from: number;
    to: number;
    delay: number;
    length: number;
    gain: number;
    pan: number;
    type: OscillatorType;
  }[] = [];
  function add(
    from: number,
    to: number,
    delay: number,
    length: number,
    gain: number,
    pan = 0,
    type: OscillatorType = "sine",
  ) {
    notes.push({ from, to, delay, length, gain, pan, type });
  }
  if (bright) {
    add(190, 74, 0, 0.21, 0.29);
    add(2600, 720, 0, 0.045, 0.09, 0, "triangle");
  } else {
    // Centered, descending shot body followed by a distinct two-part latch.
    const body = 204 + (tier - 1) * 16;
    add(body, 52, 0, 0.155, 0.36);
    add(body * 3.8, body * 0.8, 0, 0.062, 0.14, 0, "triangle");
    add(body * 6, body * 2, 0.054, 0.033, 0.09, 0, "triangle");
    add(body * 4, body, 0.082, 0.042, 0.065, 0, "triangle");
  }
  if (tier === 5) {
    const [, second, third, last] = finaleBeats;
    const type = bright ? "sine" : "triangle";
    add(root, root, 0, 0.125, 0.3, 0, type);
    add(root * 2.012, root * 2, 0, 0.09, 0.1);
    for (const [at, ratio] of [[second, 1.16], [third, 1.43]]) {
      const f = root * ratio;
      add(f, f, at, 0.128, 0.34, 0, type);
      add(f * 2.1, f * 2, at, 0.08, 0.13);
      add(175, 65, at, 0.105, 0.18);
    }
    add(155, 36, last, 0.37, 0.41);
    add(4100, 430, last, 0.082, 0.085, 0, "triangle");
    add(root * 1.12, root * 1.12, last, 0.46, 0.25, 0, type);
    add(root * 1.68, root * 1.68, last, 0.46, 0.17, -0.55);
    add(root * 2.8, root * 2.8, last, 0.46, 0.11, 0.55);
    return notes;
  }
  add(root, root, 0.012, bright ? 0.36 : 0.23, bright ? 0.22 : 0.14, 0, bright ? "sine" : "triangle");
  add(root * 2.012, root * 2, 0.016, 0.25, 0.095, -0.28);
  add(root * 3.06, root * 3, 0.02, 0.19, bright ? 0.1 : 0.055, 0.28);
  if (tier <= 3) {
    if (tier >= 2) add(root * 1.5, root * 1.5, 0.085, 0.32, 0.17, 0.18);
    if (tier === 3) add(root * 2, root * 2, 0.155, 0.4, 0.14, -0.18);
    return notes;
  }
  // Struck metal: slightly detuned upper partials, short stereo reflections.
  function strike(
    ratio: number,
    at: number,
    gain: number,
    pan: number,
    tail: number,
  ) {
    const f = root * ratio;
    add(f, f, at, tail, gain, pan, "triangle");
    add(f * 2.76, f * 2.72, at, 0.12, gain * 0.33, -pan);
    add(f * 1.012, f, at + 0.032, tail - 0.04, gain * 0.43, -pan);
  }
  strike(1.25, 0.055, 0.17, -0.36, 0.21);
  strike(1.5, 0.112, 0.21, 0.36, 0.26);
  add(root * 0.7, root * 2, 0.108, 0.11, 0.085, 0, "triangle");
  strike(2, 0.215, 0.23, 0, 0.51);
  add(root / 2, root / 2, 0.215, 0.45, 0.23);
  return notes;
}
