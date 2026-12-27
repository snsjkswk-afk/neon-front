import { dress } from "./atelier";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { gear } from "../../shared/world.ts";
import armor from "./armor.json";

// Normalized Blender meshes, converted to Y up and -Z forward at export.
const profiles = new Map(
  Object.entries(armor).map(([name, { v, i }]) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setAttribute(
      "uv",
      new T.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2),
    );
    g.setIndex(i);
    g.computeVertexNormals();
    return [name, g] as const;
  }),
);
function forged(
  profile: keyof typeof armor,
  parent,
  color,
  x,
  y,
  z,
  w,
  h,
  d,
  lit = false,
) {
  const part = box(parent, color, x, y, z, w, h, d, lit);
  part.geometry = profiles.get(profile)!;
  return part;
}
const cube = new T.BoxGeometry(),
  flat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.49,
    metalness: 0.19,
    flatShading: true,
  }),
  lit = new T.MeshBasicMaterial({ vertexColors: true });
const mat = new Map();
export function group(parent, x = 0, y = 0, z = 0) {
  const o = new T.Group();
  parent.add(o);
  o.position.set(x, y, z);
  return o;
}
export function box(o, c, x, y, z, w, h, d, glow = false, round = 0) {
  const key = c + ":" + glow;
  if (!mat.has(key))
    mat.set(
      key,
      glow
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({ color: c, flatShading: true }),
    );
  const part = new T.Mesh(
    round ? new RoundedBoxGeometry(w, h, d, 1, round) : cube,
    mat.get(key),
  );
  part.position.set(x, y, z);
  if (!round) part.scale.set(w, h, d);
  o.add(part);
  return part;
}
export function bake(o) {
  for (let luminous of [false, true]) {
    const geos = [];
    for (let m of [...o.children]) {
      // The vertex-colour batches cannot preserve signage or glass.
      if (
        !m.isMesh ||
        m.material.map ||
        m.material.transparent ||
        !!m.material.isMeshBasicMaterial !== luminous
      )
        continue;
      m.updateMatrix();
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(m.matrix);
      const n = g.attributes.position.count,
        cs = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) m.material.color.toArray(cs, i * 3);
      g.setAttribute("color", new T.BufferAttribute(cs, 3));
      geos.push(g);
      o.remove(m);
    }
    if (!geos.length) continue;
    const mesh = new T.Mesh(mergeGeometries(geos), luminous ? lit : flat);
    mesh.receiveShadow = mesh.castShadow = !luminous;
    o.add(mesh);
  }
  return o;
}
const dark = 0x112033,
  black = 0x050d19,
  steel = 0x425972,
  white = 0xe4ebed,
  orange = 0xff5824;
export function device(id, close = false) {
  const o = new T.Group(),
    c = gear[id][2],
    shell = [white, 0x675394, 0x9ebccb, 0xce5023, 0xf9ba35, white][id],
    len = [0.68, 0.5, 0.81, 0.54, 0.35, 0.29][id],
    end = len * 0.38,
    w = [0.083, 0.071, 0.065, 0.108, 0.06, 0.07][id];
  const b = (color, x, y, z, width, h, d, on = false) =>
    box(
      o,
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
    o.add(m);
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
      b(shell, s * 0.096, 0.021, -0.195, 0.047, 0.103, 0.32).rotation.y =
        -s * 0.09;
      b(c, s * 0.087, 0.074, -0.21, 0.016, 0.01, 0.296, true);
      b(black, s * 0.071, 0.106, 0.03, 0.026, 0.093, 0.18).rotation.z =
        -s * 0.45;
    }
  } else if (id === 2) {
    b(dark, 0, 0.15, -0.024, 0.087, 0.088, 0.33);
    for (const z of [-0.195, 0.1, 0.15]) {
      ring(z, 0.067, 0.015, black, false, 0.15);
      ring(z + 0.012, 0.057, 0.004, c, true, 0.15);
    }
    b(0x125066, 0, 0.15, 0.15, 0.09, 0.09, 0.009, true);
    for (let i = 0; i < 4; i++)
      ring(-0.34 - i * 0.055, 0.072, 0.009, i % 2 ? steel : c, i % 2 === 0);
  } else if (id === 3) {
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
    b(shell, 0, 0.092, -0.015, 0.102, 0.04, 0.28);
    b(black, 0, 0.12, 0.073, 0.09, 0.023, 0.044);
    for (const s of [-1, 1])
      b(c, s * 0.034, 0.13, 0.094, 0.016, 0.018, 0.012, true);
  } else {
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
  if (close) {
    // Recess the bore inside concentric shrouds, with a distinct muzzle per kit.
    if (id !== 5) {
      const front = [-0.49, -0.382, -0.605, -0.37, -0.232][id];
      o.userData.muzzleZ = front;
      const bore = [0.057, 0.047, 0.046, 0.085, 0.036][id];
      const tube = (z, radius, length, color) => {
        const m = box(o, color, 0, 0, z, 1, 1, 1);
        m.geometry = new T.CylinderGeometry(radius, radius, length, 16);
        m.rotation.x = Math.PI / 2;
      };
      const back = -len * 0.34;
      tube((front + back) / 2, bore, back - front, dark);
      tube(front + 0.039, bore * 1.16, 0.069, steel);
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
      b(orange, s * w * 0.86, 0.063, end + 0.024, 0.011, 0.006, 0.004, true);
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
          i === 0 ? orange : steel,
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
  b(black, 0, 0.018, end + 0.019, w * 1.7, 0.08, 0.012);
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
  if (close) dress(o, id, w, end, len, close);
  return o;
}
export function pilot(team, skin = 0, hero = false) {
  const rig = new T.Group(),
    body = group(rig),
    head = group(body, 0, 1.62, 0);
  const cyan = team ? 0xff4b30 : 0x31f5ff,
    shell = hero
      ? [white, 0xc34027, 0x46577f][skin]
      : (team ? [0xff653b, 0xdc3721, 0xbd3643] : [white, 0x379cdb, 0x435b89])[
          skin
        ],
    accent = team ? 0xfe4423 : 0x129cdc;
  const part = (o, c, x, y, z, w, h, d, r = 0.032, l = false) =>
    box(
      o,
      c,
      x,
      y,
      z,
      w,
      h,
      d,
      l,
      hero || w > 0.32 ? Math.min(r, Math.min(w, h, d) * 0.42) : 0,
    );
  const plate = (...a) => part(body, ...a),
    helm = (...a) => part(head, ...a);
  forged("helmet", head, shell, 0, 0.047, 0, 0.437, 0.407, 0.439);
  forged("guard", head, dark, 0, -0.04, -0.045, 0.409, 0.3, 0.423);
  forged("rail", head, black, 0, 0.014, -0.19, 0.438, 0.164, 0.188);
  forged("guard", body, dark, 0, 1.15, 0, 0.54, 0.65, 0.335);
  forged("plate", body, steel, 0, 1.205, 0.191, 0.415, 0.5, 0.215);
  forged("plate", body, black, 0, 1.21, 0.274, 0.286, 0.4, 0.103);
  for (const s of [-1, 1]) {
    forged("rail", body, black, s * 0.188, 1.31, 0.213, 0.107, 0.328, 0.15);
    forged("plate", body, shell, s * 0.187, 1.332, 0.221, 0.118, 0.28, 0.156);
    plate(accent, s * 0.188, 1.366, 0.303, 0.076, 0.066, 0.016);
  }
  plate(accent, 0, 1.258, 0.33, 0.169, 0.241, 0.022);
  for (let i = 0; i < 3; i++)
    plate(cyan, 0, 1.21 + i * 0.048, 0.345, 0.121, 0.017, 0.008, 0, true);
  plate(black, 0, 1.44, 0, 0.29, 0.27, 0.27);
  for (const s of [-1, 1]) {
    helm(
      cyan,
      s * 0.093,
      0.018,
      -0.285,
      0.187,
      0.031,
      0.012,
      0,
      true,
    ).rotation.z = s * 0.145;
    helm(
      white,
      s * 0.056,
      0.014,
      -0.293,
      0.079,
      0.008,
      0.006,
      0,
      true,
    ).rotation.z = s * 0.145;
    forged(
      "rail",
      head,
      shell,
      s * 0.1,
      0.096,
      -0.19,
      0.207,
      0.068,
      0.196,
    ).rotation.z = s * 0.113;
    helm(
      accent,
      s * 0.081,
      0.226,
      -0.038,
      0.031,
      0.02,
      0.176,
      0.003,
    ).rotation.x = 0.12;
  }
  helm(black, 0, -0.109, -0.205, 0.145, 0.15, 0.134).rotation.x = -0.32;
  helm(steel, 0, -0.136, -0.246, 0.104, 0.09, 0.064);
  for (let j = 0; j < 3; j++)
    helm(black, 0, -0.16 + j * 0.023, -0.28, 0.072, 0.011, 0.01, 0.002);
  const legs = [];
  for (let s of [-1, 1]) {
    const leg = new T.Bone();
    forged(
      "guard",
      body,
      shell,
      s * 0.374,
      1.35,
      0,
      0.298,
      0.286,
      0.405,
    ).rotation.z = -s * 0.27;
    forged(
      "guard",
      body,
      accent,
      s * 0.45,
      1.35,
      0,
      0.17,
      0.23,
      0.37,
    ).rotation.z = -s * 0.27;
    leg.position.set(s * 0.143, 0.87, s * 0.046);
    leg.rotation.y = -s * 0.115;
    leg.rotation.z = s * 0.066;
    rig.add(leg);
    const knee = new T.Bone();
    knee.position.y = -0.42;
    leg.add(knee);
    legs.push(leg);
    forged("plate", leg, dark, 0, -0.19, 0, 0.208, 0.434, 0.206);
    forged("plate", leg, shell, 0, -0.184, -0.022, 0.222, 0.265, 0.237);
    part(leg, accent, s * 0.099, -0.176, -0.018, 0.032, 0.158, 0.145, 0);
    part(leg, black, 0, -0.262, 0.002, 0.209, 0.047, 0.231, 0);
    forged("guard", knee, steel, 0, -0.007, -0.033, 0.195, 0.187, 0.243);
    forged("plate", knee, accent, 0, -0.013, -0.139, 0.137, 0.119, 0.063);
    forged("boot", knee, black, 0, -0.363, -0.046, 0.213, 0.155, 0.334);
    forged("boot", knee, steel, 0, -0.342, -0.068, 0.198, 0.094, 0.302);
    forged("plate", knee, dark, 0, -0.187, 0, 0.172, 0.26, 0.184);
    forged("plate", knee, shell, 0, -0.182, -0.061, 0.178, 0.236, 0.128);
    part(knee, cyan, 0, -0.113, -0.127, 0.089, 0.017, 0.009, 0, true);
    bake(knee);
    bake(leg);
    helm(shell, s * 0.15, -0.092, -0.159, 0.107, 0.2, 0.136, 0.03).rotation.z =
      -s * 0.45;
    helm(steel, s * 0.21, 0.008, 0.022, 0.074, 0.218, 0.152);
    helm(accent, s * 0.235, 0, 0.024, 0.045, 0.14, 0.106);
    helm(black, s * 0.18, 0.101, -0.162, 0.11, 0.052, 0.13, 0.014).rotation.z =
      s * 0.28;
    helm(
      cyan,
      s * 0.165,
      0.012,
      -0.249,
      0.087,
      0.032,
      0.026,
      0.005,
      true,
    ).rotation.y = -s * 0.54;
    if (s === 1 || skin === 2)
      helm(dark, s * 0.215, 0.197, 0.072, 0.032, 0.32, 0.054, 0.01).rotation.z =
        -s * 0.23;
    plate(
      shell,
      s * 0.144,
      1.308,
      -0.132,
      0.303,
      0.25,
      0.189,
      0.052,
    ).rotation.z = s * 0.26;
    plate(dark, s * 0.139, 1.228, -0.22, 0.18, 0.039, 0.025, 0.006).rotation.z =
      s * 0.26;
    plate(
      cyan,
      s * 0.144,
      1.235,
      -0.238,
      0.12,
      0.018,
      0.008,
      0.001,
      true,
    ).rotation.z = s * 0.26;
    forged(
      "rail",
      body,
      dark,
      s * 0.352,
      1.208,
      0,
      0.184,
      0.426,
      0.211,
    ).rotation.x = 0.26;
    plate(
      cyan,
      s * 0.399,
      1.359,
      -0.198,
      0.15,
      0.034,
      0.024,
      0,
      true,
    ).rotation.z = -s * 0.32;
    const palmX = hero ? s * 0.188 : s === 1 ? 0.16 : 0.038;
    const palmZ = hero ? -0.468 : s === 1 ? -0.393 : -0.666;
    const elbow = new T.Vector3(s * 0.355, 1.045, -0.071);
    const grip = new T.Vector3(palmX, 1.068, palmZ);
    const length = elbow.distanceTo(grip);
    const tilt = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0), grip.clone().sub(elbow).normalize(),
    );
    // Place the gauntlet and cuff on the same elbow-to-palm line.
    forged("guard", body, dark, elbow.x, elbow.y, elbow.z, 0.211, 0.197, 0.218);
    for (const [at, span, width, color, glow] of [
      [0.5, 0.96, 0.153, black, false],
      [0.4, 0.57, 0.191, shell, false],
      [0.68, 0.12, 0.187, accent, false],
      [0.77, 0.05, 0.166, cyan, true],
    ] as const) {
      const v = elbow.clone().lerp(grip, at);
      forged("guard", body, color, v.x, v.y, v.z, width, length * span, width, glow)
        .quaternion.copy(tilt);
    }
    forged("guard", body, black, palmX, 1.068, palmZ, 0.171, 0.169, 0.183);
    for (let j = 0; j < 3; j++)
      plate(
        steel,
        palmX + 0.04 * (j - 1),
        1.059,
        palmZ - 0.079,
        0.029,
        0.064,
        0.031,
        0,
      );
    plate(steel, s * 0.224, 0.94, 0, 0.13, 0.223, 0.32);
    plate(black, s * 0.223, 0.956, -0.184, 0.124, 0.177, 0.104);
    plate(cyan, s * 0.177, 1.32, 0.301, 0.028, 0.199, 0.035, 0.005, true);
    for (let i = 0; i < 3; i++)
      plate(
        dark,
        s * 0.374,
        1.31 + i * 0.027,
        -0.18,
        0.083,
        0.011,
        0.013,
        0.002,
      );
  }
  for (let i = 0; i < 3; i++)
    plate(
      steel,
      0,
      0.967 + i * 0.077,
      -0.137,
      0.285 + i * 0.04,
      0.084,
      0.087,
      0.018,
    );
  plate(cyan, 0, 1.3, -0.238, 0.083, 0.085, 0.026, 0.01, true).rotation.z =
    0.785;
  plate(black, 0, 0.875, 0, 0.487, 0.116, 0.347);
  plate(steel, 0, 0.88, -0.178, 0.142, 0.097, 0.039);
  head.scale.set(0.79, 0.88, 0.86);
  body.scale.x = 0.86;
  bake(head);
  bake(body);
  const mount = group(body, 0.14, 1.17, -0.52);
  if (hero) {
    mount.rotation.order = "YXZ";
    mount.rotation.set(-0.24, 1.74, 0);
    mount.position.set(0.042, 1.143, -0.473);
    mount.scale.setScalar(1.18);
    head.rotation.y = 0.23;
  }
  const shield = new T.Mesh(
    new T.IcosahedronGeometry(1.1, 1),
    new T.MeshBasicMaterial({
      color: cyan,
      transparent: true,
      opacity: 0.135,
      wireframe: true,
    }),
  );
  shield.position.y = 1;
  shield.visible = false;
  rig.add(shield);
  return { rig, body, head, legs, mount, shield };
}

// One two-material silhouette per faction for distant players.
export function distant(team) {
  const g = new T.Group(),
    c = team ? 0xff542a : 0x28e6ff;
  box(g, dark, 0, 0.94, 0, 0.46, 0.52, 0.32);
  forged("helmet", g, steel, 0, 1.61, 0, 0.375, 0.418, 0.39);
  box(g, c, 0, 1.64, 0, 0.44, 0.09, 0.42, true);
  forged("plate", g, c, 0, 1.25, 0, 0.735, 0.28, 0.35, true);
  for (let s of [-1, 1]) box(g, dark, s * 0.153, 0.42, 0, 0.209, 0.84, 0.23);
  return bake(g);
}
