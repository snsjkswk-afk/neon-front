import { dress } from "./atelier";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { gear } from "../../shared/world.ts";
const cube = new T.BoxGeometry(),
  flat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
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
    box(o, color, x, y, z, width, h, d, on, close ? 0.009 : 0);
  function ring(z, r, t, color, on = false, y = 0) {
    const m = new T.Mesh(
      new T.TorusGeometry(r, t, close ? 8 : 4, close ? 24 : 10),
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
  b(steel, 0, 0, end, w * 1.95, 0.14, 0.036);
  b(black, 0, 0.018, end + 0.019, w * 1.7, 0.08, 0.012);
  b(c, 0, -0.044, end + 0.019, 0.035, 0.009, 0.007, true);
  if (!close) dress(o, id, w, end, len, false);
  bake(o);
  if (close) dress(o, id, w, end, len, close);
  return o;
}
export function pilot(team, skin = 0, hero = false) {
  const rig = new T.Group(),
    body = group(rig),
    head = group(body, 0, 1.62, 0);
  const cyan = team ? 0xff4b30 : 0x31f5ff,
    shell = [white, 0xc34027, 0x46577f][skin],
    accent = team ? orange : 0x168dbe;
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
  // Faceted helmet brow, curved visor and layered shoulder caps.
  function shellPart(parent, color, x, y, z, w, h, depth, glow = false) {
    const m = new T.Mesh(
      new T.SphereGeometry(1, hero ? 20 : 10, hero ? 12 : 6),
      glow
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({ color }),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, depth);
    parent.add(m);
    return m;
  }
  shellPart(head, shell, 0, 0.108, 0, 0.227, 0.159, 0.222);
  shellPart(head, black, 0, 0.014, -0.174, 0.218, 0.104, 0.114);
  shellPart(head, cyan, 0, 0.014, -0.195, 0.197, 0.035, 0.102, true);
  plate(black, 0, 1.14, 0, 0.44, 0.64, 0.29, 0.08);
  plate(steel, 0, 1.22, 0.195, 0.43, 0.55, 0.22);
  plate(black, 0, 1.44, 0, 0.29, 0.27, 0.27);
  helm(shell, 0, 0.046, 0, 0.426, 0.39, 0.406, 0.113);
  helm(dark, 0, -0.036, -0.044, 0.414, 0.268, 0.414, 0.084);
  helm(black, 0, 0.018, -0.194, 0.396, 0.152, 0.154, 0.047);
  helm(cyan, 0, 0.012, -0.273, 0.326, 0.033, 0.009, 0.002, true);
  helm(white, 0, 0.012, -0.279, 0.14, 0.01, 0.006, 0.001, true);
  helm(shell, 0, 0.134, -0.12, 0.285, 0.13, 0.25, 0.05).rotation.x = 0.14;
  helm(black, 0, -0.109, -0.205, 0.145, 0.15, 0.134).rotation.x = -0.32;
  helm(steel, 0, -0.136, -0.246, 0.104, 0.09, 0.064);
  for (let j = 0; j < 3; j++)
    helm(black, 0, -0.16 + j * 0.023, -0.28, 0.072, 0.011, 0.01, 0.002);
  const legs = [];
  for (let s of [-1, 1]) {
    const leg = new T.Bone();
    shellPart(
      body,
      shell,
      s * 0.373,
      1.373,
      0,
      0.154,
      0.147,
      0.203,
    ).rotation.z = -s * 0.43;
    shellPart(body, accent, s * 0.461, 1.373, 0, 0.074, 0.109, 0.157);
    leg.position.set(s * 0.135, 0.87, 0);
    rig.add(leg);
    const knee = new T.Bone();
    knee.position.y = -0.42;
    leg.add(knee);
    legs.push(leg);
    part(leg, dark, 0, -0.21, 0, 0.204, 0.42, 0.22);
    part(leg, shell, 0, -0.2, -0.019, 0.235, 0.28, 0.26);
    part(leg, steel, 0, -0.427, -0.04, 0.2, 0.19, 0.265);
    part(knee, black, 0, -0.346, -0.05, 0.243, 0.19, 0.35);
    part(knee, shell, 0, -0.186, -0.05, 0.193, 0.235, 0.218);
    part(knee, cyan, 0, -0.11, -0.162, 0.113, 0.022, 0.016, 0.005, true);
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
    plate(dark, s * 0.352, 1.208, 0, 0.187, 0.45, 0.243, 0.042).rotation.x =
      0.26;
    plate(shell, s * 0.372, 1.352, 0, 0.247, 0.218, 0.358, 0.055).rotation.z =
      -s * 0.32;
    plate(accent, s * 0.464, 1.325, 0, 0.086, 0.156, 0.279).rotation.z =
      -s * 0.32;
    plate(
      shell,
      s * 0.306,
      1.112,
      -0.219,
      0.187,
      0.199,
      0.398,
      0.042,
    ).rotation.y = s * 0.34;
    plate(black, s * 0.226, 1.125, -0.412, 0.161, 0.184, 0.179);
    plate(steel, s * 0.224, 0.94, 0, 0.13, 0.223, 0.32);
    plate(black, s * 0.223, 0.956, -0.184, 0.124, 0.177, 0.104);
    plate(cyan, s * 0.229, 1.43, 0.307, 0.04, 0.29, 0.04, 0.005, true);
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
  plate(orange, 0, 1.3, -0.238, 0.083, 0.085, 0.026, 0.01, true).rotation.z =
    0.785;
  plate(black, 0, 0.875, 0, 0.487, 0.116, 0.347);
  plate(steel, 0, 0.88, -0.178, 0.142, 0.097, 0.039);
  head.scale.set(0.84, 0.91, 0.92);
  body.scale.x = 0.86;
  bake(head);
  bake(body);
  const mount = group(body, 0.163, 1.17, -0.52);
  if (hero) {
    mount.add(device(2));
    mount.rotation.set(0.23, 1.05, 0);
    mount.position.set(0.076, 1.1, -0.47);
    mount.scale.setScalar(1.29);
    head.rotation.y = 0.23;
  }
  const shield = new T.Mesh(
    new T.IcosahedronGeometry(1.1, 1),
    new T.MeshBasicMaterial({
      color: cyan,
      transparent: true,
      opacity: 0.23,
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
  box(g, steel, 0, 1.61, 0, 0.42, 0.4, 0.39);
  box(g, c, 0, 1.64, 0, 0.44, 0.09, 0.42, true);
  box(g, c, 0, 1.25, 0, 0.78, 0.24, 0.35, true);
  for (let s of [-1, 1]) box(g, dark, s * 0.153, 0.42, 0, 0.209, 0.84, 0.23);
  return bake(g);
}
