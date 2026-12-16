// One compact pentatonic phrase per elimination. Keep the impact centered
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
  add(190, bright ? 74 : 44, 0, 0.21, bright ? 0.29 : 0.43);
  add(2600, 720, 0, 0.045, 0.09, 0, "triangle");
  add(root, root, 0.012, 0.36, 0.22, 0, bright ? "sine" : "triangle");
  add(root * 2.012, root * 2, 0.016, 0.25, 0.095, -0.28);
  add(root * 3.06, root * 3, 0.02, 0.19, bright ? 0.1 : 0.055, 0.28);
  if (tier >= 2) add(root * 1.5, root * 1.5, 0.085, 0.32, 0.17, 0.18);
  if (tier >= 3) add(root * 2, root * 2, 0.155, 0.4, 0.14, -0.18);
  if (tier >= 4) add(root / 2, root / 2, 0.15, 0.52, 0.2);
  if (tier === 5) {
    add(root * 1.5, root * 1.5, 0.235, 0.34, 0.12, 0.26);
    add(root * 2, root * 2, 0.31, 0.55, 0.15);
  }
  return notes;
}
