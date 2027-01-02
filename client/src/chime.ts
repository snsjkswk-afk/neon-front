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
  if (tier === 4) {
    strike(1.25, 0.055, 0.17, -0.36, 0.21);
    strike(1.5, 0.112, 0.21, 0.36, 0.26);
    add(root * 0.7, root * 2, 0.108, 0.11, 0.085, 0, "triangle");
    strike(2, 0.215, 0.23, 0, 0.51);
    add(root / 2, root / 2, 0.215, 0.45, 0.23);
  } else {
    strike(2, 0.048, 0.16, 0.42, 0.22);
    strike(1.5, 0.116, 0.19, -0.42, 0.2);
    add(155, 36, 0.244, 0.37, 0.41);
    add(4100, 430, 0.244, 0.082, 0.085, 0, "triangle");
    // Resolve onto the next octave of the first tier, in open voicing.
    const tonic = 2 ** (2 / 12);
    strike(tonic, 0.244, 0.22, 0, 0.65);
    strike(tonic * 1.5, 0.266, 0.16, -0.48, 0.6);
    strike(tonic * 2.5, 0.316, 0.11, 0.48, 0.54);
    strike(tonic * 2, 0.384, 0.13, 0, 0.51);
    add((root * tonic) / 4, (root * tonic) / 4, 0.275, 0.61, 0.22);
  }
  return notes;
}
