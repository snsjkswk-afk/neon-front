import * as T from "three";
import { box, group } from "./models";

const chalk = 0xffefcc,
  stone = 0xdab78b,
  sand = 0xedce9a,
  honey = 0xe7a95f,
  rose = 0xd78560,
  clay = 0xb24d30,
  tile = 0xe27b4c,
  ocean = 0x206579,
  teal = 0x257982,
  ink = 0x273549,
  glass = 0x304756,
  wood = 0x895137,
  oak = 0xc38546,
  green = 0x658047,
  brass = 0xefaf48,
  wine = 0x9c4034;
const pi = Math.PI;
function canvas(w, h, draw) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!);
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function face(o, tex, x, y, z, w, h, a = 0) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex, alphaTest: 0.45 }),
  );
  o.add(m);
  m.position.set(x, y, z);
  m.rotation.y = a;
}
const geometries = new Map();
function shape(o, c, x, y, z, w, h, d, key, create, lit = false) {
  if (!geometries.has(key)) geometries.set(key, create());
  const m = box(o, c, x, y, z, w, h, d, lit);
  m.geometry = geometries.get(key);
  return m;
}
function tube(o, c, x, y, z, w, h, d = w, taper = 1, n = 10, lit = false) {
  return shape(
    o,
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    taper + ":" + n,
    () => new T.CylinderGeometry(taper * 0.5, 0.5, 1, n),
    lit,
  );
}
function rock(o, c, x, y, z, w, h, d) {
  return shape(
    o,
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    "rock",
    () => new T.IcosahedronGeometry(0.5, 0),
  );
}
function awning(o, x, y, z, w, c, dir = 1) {
  const n = Math.ceil(w / 0.48);
  for (let i = 0; i < n; i++) {
    const col = i % 2 ? chalk : c,
      dx = x - w / 2 + ((i + 0.5) * w) / n;
    box(o, col, dx, y, z, w / n, 0.09, 1.72).rotation.x = dir * 0.24;
    box(o, col, dx, y - 0.29, z + dir * 0.79, w / n, 0.22, 0.1);
  }
}
function windowBay(o, detail, x, y, z, a, paint, balcony = false) {
  // Local facade transforms are flattened into a shared batch at the end.
  const f = group(o, x, y, z);
  f.rotation.y = a;
  const trim = group(detail, x, y, z);
  trim.rotation.y = a;
  box(f, stone, 0, 0, 0, 1.33, 1.94, 0.16);
  box(f, glass, 0, 0, 0.092, 1.09, 1.7, 0.04);
  box(f, chalk, 0, 0, 0.125, 0.067, 1.69, 0.05);
  box(f, chalk, 0, 0.2, 0.125, 1.11, 0.067, 0.05);
  for (const s of [-1, 1]) {
    box(f, paint, s * 0.88, 0, 0.14, 0.49, 1.79, 0.12).rotation.y = -s * 0.21;
    for (let j = 0; j < 5; j++)
      box(
        trim,
        paint,
        s * 0.88,
        j * 0.31 - 0.62,
        0.2,
        0.47,
        0.085,
        0.09,
      ).rotation.x = 0.32;
  }
  box(f, chalk, 0, -0.93, 0.12, 1.62, 0.15, 0.44);
  box(f, chalk, 0, 0.96, 0.1, 1.48, 0.135, 0.34);
  if (balcony) {
    const f = trim;
    box(f, chalk, 0, -1.19, 0.42, 2.75, 0.18, 1.1);
    for (let i = -4; i <= 4; i++)
      box(f, ink, i * 0.31, -0.67, 0.92, 0.046, 0.92, 0.055);
    box(f, ink, 0, -0.21, 0.92, 2.63, 0.067, 0.078);
    for (const s of [-1, 1]) {
      box(f, ink, s * 1.25, -0.21, 0.48, 0.067, 0.067, 0.94);
      tube(f, clay, s * 0.82, -0.93, 0.56, 0.34, 0.4, 0.34, 1.3);
      rock(f, green, s * 0.82, -0.62, 0.56, 0.78, 0.52, 0.7);
      rock(f, 0xe44466, s * 0.84, -0.45, 0.6, 0.5, 0.28, 0.44);
    }
  }
}
function arch(o, x, z, a, r, h, base = 0) {
  const f = group(o, x, base, z);
  f.rotation.y = a;
  // Keystone and wedge trims stay on the face of the lintel.
  for (let j = 0; j <= 16; j++) {
    const t = (j * pi) / 16;
    box(
      f,
      j === 8 ? chalk : sand,
      (r + 0.13) * Math.cos(t),
      h + (r + 0.13) * Math.sin(t),
      0,
      j === 8 ? 0.48 : 0.32,
      (r + 0.18) * 0.196,
      0.26,
    ).rotation.z = t;
  }
  for (const s of [-1, 1]) {
    box(f, sand, s * (r + 0.15), h / 2, 0, 0.3, h, 0.24);
    for (const dy of [0.16, h])
      box(f, chalk, s * (r + 0.15), dy, 0, 0.56, 0.25, 0.41);
  }
}
// Terracotta slopes, gable triangles and alternating tile ridges.
function roof(o, x, y, z, w, d, slope = 0.32, flip = false) {
  const f = group(o, x, y, z);
  if (flip) f.rotation.y = pi / 2;
  const rise = (d * slope) / 2,
    span = Math.hypot(d / 2, rise),
    angle = Math.atan(slope);
  for (const s of [-1, 1]) {
    box(f, clay, 0, rise / 2, (s * d) / 4, w, 0.19, span).rotation.x =
      s * angle;
    for (let i = 0; i < w * 2; i++)
      box(
        f,
        i % 3 === 0 ? 0xc7623f : tile,
        -w / 2 + i * 0.5,
        rise / 2 + 0.094,
        (s * d) / 4,
        0.108,
        0.096,
        span,
      ).rotation.x = s * angle;
    box(f, chalk, 0, -0.16, s * (d / 2 - 0.16), w - 0.1, 0.22, 0.28);
    const triangle = new T.Shape();
    triangle.moveTo(-d / 2, 0);
    triangle.lineTo(d / 2, 0);
    triangle.lineTo(0, rise);
    triangle.closePath();
    const g = new T.ExtrudeGeometry(triangle, {
      depth: 0.1,
      bevelEnabled: false,
    });
    const m = box(f, sand, s * (w / 2 - 0.34), 0, 0, 1, 1, 1);
    m.geometry = g;
    m.rotation.y = pi / 2;
  }
  box(f, tile, 0, rise + 0.08, 0, w + 0.18, 0.25, 0.27);
}
function cypress(o, x, y, z, h) {
  tube(o, wood, x, y + h * 0.22, z, 0.23, h * 0.45);
  for (let i = 0; i < 3; i++)
    rock(
      o,
      [0x3e5939, 0x516839, 0x758349][i],
      x + 0.06 * i,
      y + h * (0.43 + i * 0.17),
      z,
      h * (0.34 - i * 0.063),
      h * 0.59,
      h * (0.33 - i * 0.06),
    );
}
function olive(o, x, y, z, h) {
  tube(o, wood, x, y + h * 0.27, z, 0.32, h * 0.55, 0.37, 0.57).rotation.z =
    0.11;
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    rock(
      o,
      [0x617940, 0x839244, 0x4c6f41][i % 3],
      x + h * 0.26 * Math.cos(a),
      y + h * (0.56 + i * 0.062),
      z + h * 0.23 * Math.sin(a),
      h * 0.76,
      h * 0.53,
      h * 0.67,
    );
  }
}

export {
  chalk,
  stone,
  sand,
  honey,
  rose,
  clay,
  tile,
  ocean,
  teal,
  ink,
  glass,
  wood,
  oak,
  green,
  brass,
  wine,
  pi,
  canvas,
  face,
  tube,
  rock,
  awning,
  windowBay,
  arch,
  roof,
  cypress,
  olive,
};
