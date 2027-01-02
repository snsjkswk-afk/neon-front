import { dress } from "./atelier.ts";
import { hardware, tube, mechanism } from "./weaponParts.ts";
import * as T from "three";
import { gear } from "../../shared/world.ts";
import { bake, box, forged } from "./modelParts.ts";
export { bake, box, group } from "./modelParts.ts";
export { pilot, distant } from "./pilot.ts";

const dark = 0x112033,
  black = 0x050d19,
  steel = 0x425972,
  white = 0xe4ebed,
  orange = 0xff5824;
export function device(id: number, close: boolean | "preview" = false) {
  const o = new T.Group(),
    c = gear[id][2],
    shell = [white, 0x675394, 0x9ebccb, 0xce5023, 0xf9ba35, white][id],
    len = [0.68, 0.5, 0.81, 0.54, 0.35, 0.29][id],
    end = len * 0.38,
    w = [0.083, 0.071, 0.065, 0.108, 0.06, 0.07][id];
  const moving = close === true ? new T.Group() : o;
  let owner = o;
  const b = (color, x, y, z, width, h, d, on = false) =>
    box(
      owner,
      color,
      x,
      y,
      z,
      width,
      h,
      d,
      on,
      close && Math.min(width, h, d) > 0.032 ? 0.007 : 0,
    );
  function ring(z, r, t, color, on = false, y = 0) {
    const m = new T.Mesh(
      new T.TorusGeometry(r, t, close ? 5 : 3, close ? 18 : 8),
      on
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({ color }),
    );
    m.position.set(0, y, z);
    owner.add(m);
    return m;
  }
  b(black, 0, 0, -len * 0.06, w * 1.88, 0.152, len * 0.84);
  b(steel, 0, -0.094, 0.045, w * 1.55, 0.055, len * 0.51);
  b(dark, 0, -0.18, end * 0.58, 0.092, 0.215, 0.107).rotation.x = -0.28;
  b(black, 0, 0.084, 0, w * 1.54, 0.034, len * 0.69);
  for (const s of [-1, 1]) {
    const x = s * w;
    b(shell, x, 0, len * 0.09, 0.036, 0.154, len * 0.55).rotation.x = -0.09;
    b(steel, x * 0.86, 0.078, len * 0.09, 0.045, 0.036, len * 0.54).rotation.z =
      -s * 0.55;
    b(dark, x * 1.04, -0.018, -len * 0.31, 0.045, 0.122, len * 0.33);
    b(c, x + s * 0.019, 0.023, len * 0.095, 0.006, 0.016, len * 0.46, true);
    b(c, x * 0.83, 0.099, 0.025, 0.014, 0.006, len * 0.52, true);
    if (close) {
      for (let i = 0; i < 5; i++)
        b(
          black,
          x + s * 0.018,
          -0.027,
          len * (0.23 - i * 0.062),
          0.008,
          0.051,
          0.012,
        ).rotation.x = -0.42;
      for (let i = 0; i < 4; i++)
        b(steel, x * 0.95, 0.049, -len * 0.23 - i * 0.032, 0.05, 0.022, 0.014);
    }
  }
  if (id === 0) {
    for (let i = 0; i < 3; i++)
      ring(-0.31 - i * 0.046, 0.082, 0.012, i === 1 ? c : steel, i === 1);
    for (const s of [-1, 1])
      b(dark, s * 0.05, 0.137, 0.043, 0.018, 0.087, 0.055).rotation.z =
        s * 0.28;
    b(shell, 0, 0.176, 0.043, 0.096, 0.015, 0.055);
    b(c, 0, 0.114, 0.06, 0.012, 0.022, 0.012, true);
  } else if (id === 1) {
    for (const s of [-1, 1]) {
      owner = moving;
      b(shell, s * 0.096, 0.021, -0.195, 0.047, 0.103, 0.32).rotation.y =
        -s * 0.09;
      b(c, s * 0.087, 0.074, -0.21, 0.016, 0.01, 0.296, true);
      owner = o;
      b(black, s * 0.071, 0.106, 0.03, 0.026, 0.093, 0.18).rotation.z =
        -s * 0.45;
    }
  } else if (id === 2) {
    tube(o, dark, -0.022, 0.053, 0.368, 0.15, close ? 20 : 8);
    for (const z of [-0.195, 0.1, 0.15]) {
      ring(z, 0.067, 0.015, black, false, 0.15);
      ring(z + 0.012, 0.057, 0.004, c, true, 0.15);
    }
    if (!close) tube(o, 0x125066, 0.161, 0.051, 0.008, 0.15, 8, true);
    for (let i = 0; i < 4; i++)
      ring(-0.34 - i * 0.055, 0.072, 0.009, i % 2 ? steel : c, i % 2 === 0);
  } else if (id === 3) {
    owner = moving;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      b(
        i % 2 ? steel : shell,
        0.115 * Math.cos(a),
        0.115 * Math.sin(a),
        -0.146,
        0.06,
        0.102,
        0.304,
      ).rotation.z = a;
    }
    ring(-0.067, 0.142, 0.012, black);
    ring(-0.11, 0.144, 0.007, c, true);
    ring(-0.3, 0.122, 0.021, steel);
  } else if (id === 4) {
    owner = moving;
    b(shell, 0, 0.092, -0.015, 0.102, 0.04, 0.28);
    b(black, 0, 0.12, 0.073, 0.09, 0.023, 0.044);
    for (const s of [-1, 1])
      b(c, s * 0.034, 0.13, 0.094, 0.016, 0.018, 0.012, true);
  } else {
    owner = moving;
    ring(-0.132, 0.163, 0.024, steel);
    ring(-0.11, 0.157, 0.008, c, true);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      b(
        shell,
        0.175 * Math.cos(a),
        0.175 * Math.sin(a),
        -0.13,
        0.061,
        0.09,
        0.093,
      ).rotation.z = a;
    }
  }
  owner = o;
  // Seat the forward rings on a continuous barrel even on the world models.
  if (id !== 5) {
    const front = [-0.49, -0.382, -0.605, -0.37, -0.232][id];
    const bore = [0.057, 0.047, 0.046, 0.085, 0.036][id];
    const back = -len * 0.34;
    o.userData.muzzleZ = front;
    tube(o, dark, (front + back) / 2, bore, back - front, 0, close ? 16 : 6);
    if (close) {
      tube(o, steel, front + 0.039, bore * 1.16, 0.069);
      tube(o, black, front - 0.001, bore * 0.87, 0.004);
      ring(front, bore, 0.009, black);
      ring(front - 0.001, bore * 0.72, 0.004, c, true);
      for (const s of [-1, 1]) {
        b(black, s * bore * 1.13, 0, front + 0.041, 0.008, bore, 0.052);
        for (let j = 0; j < 3; j++)
          b(j ? steel : c, s * bore * 1.21, 0, front + 0.025 + j * 0.016,
            0.006, bore * 0.73, 0.007, !j).rotation.x = 0.21;
      }
      // Trigger guard, paddle and grip base, visible during inspection.
      const grip = end * 0.58;
      b(dark, 0, -0.195, grip - 0.104, 0.036, 0.016, 0.134);
      b(steel, 0, -0.15, grip - 0.167, 0.032, 0.097, 0.016).rotation.x = -0.29;
      b(orange, 0, -0.142, grip - 0.09, 0.019, 0.048, 0.015).rotation.x = 0.27;
      b(steel, 0, -0.281, grip + 0.029, 0.105, 0.026, 0.121);
    }
  }
  if (close) {
    hardware(o, id, w, len, end, shell, c, moving);
    // Chamfered housing around the live ammunition display.
    for (const s of [-1, 1]) {
      b(dark, s * w, 0.003, end + 0.021, 0.027, 0.13, 0.039);
      b(shell, s * w, 0.007, end + 0.039, 0.018, 0.088, 0.009);
      for (const y of [-0.042, 0.055]) {
        const bolt = box(o, black, s * w, y, end + 0.045, 1, 1, 1);
        bolt.geometry = new T.CylinderGeometry(0.007, 0.007, 0.006, 6);
        bolt.rotation.x = Math.PI / 2;
        b(steel, s * w, y, end + 0.049, 0.008, 0.002, 0.002).rotation.z = s * 0.7;
      }
      b(black, s * w * 0.7, -0.048, end + 0.023, 0.036, 0.017, 0.009);
      b(c, s * w * 0.7, -0.048, end + 0.029, 0.023, 0.004, 0.004, true);
    }
    // Recessed top rail and segmented receiver. Batch with the static gun shell.
    forged(
      "rail",
      o,
      steel,
      0,
      0.099,
      -len * 0.06,
      w * 1.24,
      0.021,
      len * 0.61,
    );
    for (let i = 0; i < 10; i++) {
      const z = len * (0.218 - i * 0.059);
      b(dark, 0, 0.111, z, w * 1.11, 0.009, len * 0.036);
      if (i === 1 || i === 8)
        b(c, 0, 0.116, z, w * 0.48, 0.002, len * 0.021, true);
    }
    for (const s of [-1, 1]) {
      forged(
        "rail",
        o,
        steel,
        s * w * 0.9,
        0.005,
        end - 0.019,
        0.026,
        0.143,
        0.096,
      ).rotation.x = -0.15;
      b(black, s * w * 0.86, 0.063, end + 0.013, 0.021, 0.018, 0.019);
      b(c, s * w * 0.86, 0.063, end + 0.024, 0.011, 0.006, 0.004, true);
      forged(
        "rail",
        o,
        dark,
        s * w * 0.8,
        0.084,
        -len * 0.25,
        0.036,
        0.052,
        len * 0.32,
      );
      for (let i = 0; i < 4; i++)
        b(
          i === 0 ? c : steel,
          s * (w + 0.046),
          0.068,
          -len * (0.25 + i * 0.036),
          0.012,
          0.036,
          len * 0.018,
          i === 0,
        ).rotation.x = -0.34;
    }
    if (id === 0) {
      if (close === true) {
        b(dark, -.119, .078, -.105, .035, .044, .225);
        b(black, -.138, .078, -.105, .004, .022, .196);
        b(c, -.141, .078, -.105, .004, .006, .177, true);
      }
      for (const s of [-1, 1]) {
        forged(
          "rail",
          o,
          steel,
          s * 0.046,
          0.149,
          0.073,
          0.019,
          0.056,
          0.021,
        ).rotation.z = s * 0.28;
        b(c, s * 0.046, 0.15, 0.085, 0.006, 0.022, 0.004, true).rotation.z =
          s * 0.28;
      }
      b(dark, 0, 0.182, 0.044, 0.092, 0.01, 0.067);
      const lens = new T.Mesh(
        new T.PlaneGeometry(0.078, 0.056),
        new T.MeshBasicMaterial({ color: 0x5edfff, transparent: true, opacity: 0.18, depthWrite: false }),
      );
      lens.position.set(0, 0.146, 0.057);
      o.add(lens);
      b(c, 0, 0.181, 0.079, 0.026, 0.003, 0.003, true);
    }
  }
  b(steel, 0, 0, end, w * 1.95, 0.14, 0.036);
  if (close) {
    b(black, 0, 0.017, end + 0.03, w * 1.76, 0.08, 0.027);
    b(dark, 0, 0.068, end - .001, w * 1.52, .019, .076);
    b(steel, 0, 0.077, end - .007, w * 1.18, .008, .046);
    for (let i = -2; i <= 2; i++)
      b(i ? black : c, w * i * .19, .081, end - .007, w * .115, .004, .029, !i);
  } else {
    b(black, 0, 0.018, end + 0.019, w * 1.7, 0.08, 0.012);
  }
  b(c, 0, -0.044, end + 0.019, 0.035, 0.009, 0.007, true);
  if (!close) {
    dress(o, id, w, end, len, false);
    for (const s of [-1, 1]) {
      const side = s * (w + 0.053);
      b(dark, side, 0.004, 0, 0.009, 0.07, len * 0.46);
      b(c, side + s * 0.006, 0.03, 0, 0.005, 0.009, len * 0.42, true);
      for (let i = 0; i < 4; i++)
        b(
          i === 0 ? orange : steel,
          side + s * 0.007,
          -0.008,
          len * (i * 0.051 - 0.135),
          0.006,
          0.033,
          len * 0.024,
        ).rotation.x = -0.32;
      b(
        c,
        side + s * 0.007,
        -0.008,
        len * 0.145,
        0.006,
        0.022,
        len * 0.079,
        true,
      );
    }
  }
  bake(o);
  if (close === true) mechanism(o, moving, id, c);
  if (close) dress(o, id, w, end, len, close);
  return o;
}
