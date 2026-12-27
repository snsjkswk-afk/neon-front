import * as T from "three";
import { box, group, bake } from "./models";
import { sunset } from "../../shared/sunset.ts";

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
function villa(o, b, detail) {
  const { x, z, w, h, d, k } = b;
  const color = k === "rose" ? rose : k === "honey" ? honey : chalk;
  const paint = x * z > 0 ? teal : 0x3f6478;
  box(o, color, x, h / 2, z, w, h, d);
  box(o, sand, x, 0.39, z, w + 0.07, 0.78, d + 0.07);
  box(o, stone, x, h - 0.16, z, w + 0.18, 0.24, d + 0.18);
  roof(o, x, h, z, w + 0.69, d + 0.66, 0.27);
  box(o, chalk, x + w * 0.27, h + 1.08, z, 0.64, 2.22, 0.71);
  box(o, clay, x + w * 0.27, h + 2.17, z, 0.83, 0.18, 0.91);
  for (const s of [-1, 1]) {
    for (const j of [-1, 1])
      box(
        o,
        sand,
        x + j * (w / 2 - 0.11),
        h / 2,
        z + s * (d / 2 - 0.11),
        0.32,
        h,
        0.31,
      );
    if (Math.abs(z) < 25 || s * z < 0) {
      const n = Math.max(1, Math.floor(w / 3));
      for (let i = 0; i < n; i++)
        windowBay(
          o,
          detail,
          x - w / 2 + ((i + 0.5) * w) / n,
          h - 1.83,
          z + (s * d) / 2,
          s === 1 ? 0 : pi,
          paint,
          i % 2 === 0,
        );
    }
    if (s * x < 0 || Math.abs(x) < 32) {
      const n = Math.floor(d / 3);
      for (let j = 0; j < n; j++)
        windowBay(
          o,
          detail,
          x + (s * w) / 2,
          h - 1.83,
          z - d / 2 + ((j + 0.5) * d) / n,
          (s * pi) / 2,
          paint,
          j === 0,
        );
      const dx = x + s * (w / 2 + 0.05);
      box(o, paint, dx, 1.31, z, 0.17, 2.62, 2);
      for (const j of [-1, 1]) {
        box(o, stone, dx, 1.34, z + j * 1.11, 0.31, 2.68, 0.23);
        box(o, brass, dx + s * 0.1, 1.18, z + j * 0.14, 0.07, 0.38, 0.055);
      }
      box(o, sand, dx, 2.72, z, 0.42, 0.22, 2.52);
    }
  }
}
function flatten(o, local = false) {
  o.updateMatrixWorld(true);
  const inv = o.matrixWorld.clone().invert();
  const parts = [];
  o.traverse((m) => {
    if (m.isMesh && m.parent !== o) parts.push(m);
  });
  for (const m of parts) {
    const mat = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    mat.decompose(m.position, m.quaternion, m.scale);
    o.add(m);
  }
  // Batch by street so a view down one lane doesn't draw every shutter,
  // window, boat and chimney on the other side of the district.
  const sectors = new Map();
  for (const mesh of [...o.children]) {
    if (!mesh.isMesh || mesh.material.map || mesh.material.isMeshBasicMaterial)
      continue;
    const { x, z } = mesh.position;
    const key = Math.floor(x / 18) + ":" + Math.floor(z / 18);
    if (!sectors.has(key)) sectors.set(key, group(o));
    sectors.get(key).add(mesh);
  }
  const visible = [];
  for (const sector of sectors.values()) {
    bake(sector);
    const mesh = sector.children[0];
    if (local) {
      mesh.castShadow = false;
      mesh.geometry.computeBoundingSphere();
      visible.push(mesh);
    }
  }
  bake(o);
  return (camera, quality) => {
    o.visible = quality > 0;
    for (const m of visible) {
      const { center, radius } = m.geometry.boundingSphere;
      m.visible =
        camera.distanceTo(center) < radius + (quality === 1 ? 22 : 33);
    }
  };
}
function floorTex() {
  let seed = 37;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Ground plan with baked directional shade, mortar joints and paving inlays.
  return canvas(2688, 2048, (c) => {
    c.scale(32, 32);
    c.translate(42, 32);
    c.fillStyle = "#b6a494";
    c.fillRect(-42, -32, 84, 64);
    for (let j = -64; j < 64; j++)
      for (let i = -43; i < 43; i++) {
        const z = j * 0.5,
          x = i + (j % 2) * 0.5;
        const lane = Math.abs(z) < 3.5 || Math.abs(x) < 3.5;
        const light = lane ? 66 : z >= 19 ? 72 : 77;
        c.fillStyle =
          "hsl(" + (24 + rand() * 12) + " 29% " + (light + rand() * 6) + "%)";
        c.fillRect(x, z, 0.978, 0.479);
      }
    for (const z of [-3.5, 3.5, 18.5, 29.5]) {
      c.fillStyle = "#a57054";
      c.fillRect(-42, z, 84, 0.22);
      c.fillStyle = "#efe1c9";
      c.fillRect(-42, z + 0.24, 84, 0.14);
    }
    for (let r = 2; r < 5; r += 1.6) {
      c.strokeStyle = "#a87d55";
      c.lineWidth = 0.14;
      c.beginPath();
      c.arc(0, 0, r, 0, pi * 2);
      c.stroke();
    }
    for (let i = 0; i < 16; i++) {
      c.save();
      c.rotate((i * pi) / 8);
      c.fillStyle = i % 2 ? "#a96a47" : "#617884";
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0.33, 1.26);
      c.lineTo(0, i % 2 ? 2.6 : 3.4);
      c.lineTo(-0.33, 1.26);
      c.fill();
      c.restore();
    }
    c.fillStyle = "rgba(44,34,52,.09)";
    for (let i = 0; i < 47000; i++)
      c.fillRect(
        rand() * 84 - 42,
        rand() * 64 - 32,
        0.018 + rand() * 0.13,
        0.026,
      );
    for (const b of sunset) {
      const h = b.y + b.h / 2;
      if (h < 0.35 || b.k === "step" || b.k === "rim") continue;
      const x = b.x - b.w / 2,
        z = b.z - b.d / 2;
      c.fillStyle = "#47314410";
      c.fillRect(x - 0.13, z - 0.13, b.w + 0.26, b.d + 0.26);
      c.fillStyle = "#2c244021";
      c.fillRect(x - 0.05, z - 0.05, b.w + 0.1, b.d + 0.1);
      if (b.y - b.h / 2 > 0.6 && b.k !== "roof" && b.k !== "deck") continue;
      c.fillStyle = "#38365139";
      c.beginPath();
      c.moveTo(x + b.w, z);
      c.lineTo(x + b.w, z + b.d);
      c.lineTo(x, z + b.d);
      c.lineTo(x - h * 0.62, z + b.d - h * 0.77);
      c.lineTo(x - h * 0.62, z - h * 0.77);
      c.lineTo(x + b.w - h * 0.62, z - h * 0.77);
      c.lineTo(x + b.w, z);
      c.fill();
    }
    // Ceramic inlays point straight through the gate from both courtyards.
    for (const side of [-1, 1]) {
      c.save();
      c.scale(-side, 1);
      for (const x of [-34, -32, -30, -28, -26]) {
        c.beginPath();
        c.moveTo(x - 0.4, -1.1);
        c.lineTo(x + 0.35, 0);
        c.lineTo(x - 0.4, 1.1);
        c.lineWidth = 0.44;
        c.strokeStyle = "#285969";
        c.stroke();
        c.lineWidth = 0.21;
        c.strokeStyle = "#ffeba7";
        c.stroke();
      }
      c.restore();
    }
  });
}

function clock(o) {
  const dial = canvas(512, 512, (c) => {
    c.translate(256, 256);
    for (const [r, fill] of [
      [254, "#603526"],
      [244, "#f4bb54"],
      [223, "#234359"],
      [184, "#ffebbf"],
    ]) {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(0, 0, r, 0, pi * 2);
      c.fill();
    }
    c.fillStyle = "#734526";
    for (let i = 0; i < 60; i++) {
      c.rotate(pi / 30);
      c.fillRect(-3, 139, 6, i % 5 ? 11 : 31);
    }
    for (const [a, l] of [
      [-1.12, 97],
      [0.92, 145],
    ]) {
      c.save();
      c.rotate(a);
      c.fillStyle = "#142d3d";
      c.fillRect(-9, -l, 18, l + 31);
      c.restore();
    }
    c.beginPath();
    c.arc(0, 0, 19, 0, pi * 2);
    c.fillStyle = "#b34c27";
    c.fill();
  });
  for (const a of [0, pi / 2, pi, -pi / 2]) {
    const f = group(o, 0, 0, 5.55);
    f.rotation.y = a;
    const z = Math.abs(Math.sin(a)) > 0.5 ? 2.61 : 1.39;
    face(f, dial, 0, 10.23, z + 0.035, 2.22, 2.22);
    for (const s of [-1, 1])
      box(
        f,
        chalk,
        s * (a % pi === 0 ? 2.43 : 1.18),
        8.05,
        z,
        0.25,
        9.35,
        0.22,
      );
    if (a % pi === 0) {
      box(f, ink, 0, 7.31, z, 1.45, 2.3, 0.1);
      arch(f, 0, z + 0.1, 0, 0.73, 1.7, 6.07);
      for (let i = -2; i <= 2; i++)
        box(f, wood, i * 0.26, 7.28, z + 0.07, 0.053, 2.14, 0.06);
    }
  }
  for (const y of [4.2, 8.84, 11.71, 12.77])
    box(o, chalk, 0, y, 5.55, 5.58, 0.26, 3.11);
  for (const s of [-1, 1]) {
    arch(o, s * 2.65, 8.23, (s * pi) / 2, 1.33, 1.82);
    for (const t of [-1, 1])
      box(o, chalk, s * 2.03, 14, 5.55 + t * 1.05, 0.49, 2.4, 0.49);
  }
  tube(o, brass, 0, 13.95, 5.55, 1.36, 1.25, 1.36, 0.48);
  tube(o, wood, 0, 13.34, 5.55, 1.56, 0.17);
  box(o, sand, 0, 15.1, 5.55, 5.4, 0.28, 3.53);
  tube(o, clay, 0, 16.53, 5.55, 8, 2.65, 5.62, 0, 4).rotation.y = pi / 4;
  tube(o, brass, 0, 18, 5.55, 0.13, 1.2);
  box(o, wine, 0.54, 18.37, 5.55, 1.12, 0.52, 0.045);
}
function chapel(o) {
  roof(o, 0, 8.2, -20.75, 15, 15.4, 0.42, true);
  const roseGlass = canvas(512, 512, (c) => {
    c.translate(256, 256);
    c.fillStyle = "#312c41";
    c.beginPath();
    c.arc(0, 0, 256, 0, pi * 2);
    c.fill();
    for (let i = 0; i < 16; i++) {
      c.rotate(pi / 8);
      c.fillStyle = i % 2 ? "#ec893c" : "#3badb6";
      c.beginPath();
      c.ellipse(0, 149, 21, 84, 0, 0, pi * 2);
      c.fill();
    }
    c.fillStyle = "#ffd182";
    c.beginPath();
    c.arc(0, 0, 57, 0, pi * 2);
    c.fill();
  });
  face(o, roseGlass, 0, 6.16, -13.59, 3, 3);
  face(o, roseGlass, 0, 5.85, -27.05, 2.98, 2.98);
  arch(o, 0, -13.6, 0, 2, 1.74);
  arch(o, 0, -14.4, pi, 2, 1.74);
  arch(o, 0, -27.1, 0, 2, 1.57);
  box(o, wood, 0, 10.52, -13.6, 0.24, 2.57, 0.23);
  box(o, wood, 0, 10.85, -13.6, 1.54, 0.23, 0.23);
  for (const s of [-1, 1]) {
    for (const z of [-13.61, -14.4]) {
      box(o, stone, s * 6.3, 4, z, 0.66, 8, 0.45);
      box(o, sand, s * 4.5, 3.41, z, 0.82, 4.45, 0.18);
      for (let i = 0; i < 7; i++)
        box(
          o,
          [teal, brass, wine][i % 3],
          s * 4.5,
          1.63 + i * 0.596,
          z + 0.13 * Math.sign(z + 14),
          0.52,
          0.52,
          0.11,
          true,
        );
    }
    arch(o, s * 7.4, -19.2, (s * pi) / 2, 1.22, 2.02);
    for (const z of [-16, -23.2, -25.35]) {
      box(o, stone, s * 5.85, 0.24, z, 0.95, 0.48, 0.95);
      box(o, stone, s * 5.85, 6.6, z, 1.1, 0.45, 1.1);
      box(o, wood, 0, 6.99, z, 13.7, 0.36, 0.38);
    }
    for (const z of [-15.6, -21.9, -24.7, -26.4]) {
      box(o, stone, s * 6.61, 4.4, z, 0.21, 5, 1.33);
      for (let j = 0; j < 8; j++)
        box(
          o,
          [0xf4ba4d, 0xb34630, 0x317485][(j + 1) % 3],
          s * 6.46,
          2.35 + j * 0.55,
          z,
          0.08,
          0.48,
          1,
          true,
        );
    }
  }
  box(o, wine, 0, 0.014, -20.9, 3.12, 0.023, 12.8);
  for (const s of [-1, 1])
    box(o, brass, s * 1.38, 0.029, -20.9, 0.058, 0.02, 12.8);
  for (const z of [-16, -23.2]) {
    tube(o, ink, 0, 6.2, z, 0.08, 1.67);
    tube(o, brass, 0, 5.35, z, 2.38, 0.12);
    for (let j = 0; j < 8; j++)
      tube(
        o,
        0xffdd87,
        Math.sin((j * pi) / 4),
        5.61,
        z + Math.cos((j * pi) / 4),
        0.18,
        0.51,
        0.18,
        1,
        8,
        true,
      );
  }
}
function sailboat(o, x, z, scale, color) {
  const f = group(o, x, -1.05, z);
  f.scale.setScalar(scale);
  tube(f, color, 0, 0.42, 0, 5.23, 1.12, 2.54, 1.35, 8);
  tube(f, chalk, 0, 1.05, 0, 7.14, 0.17, 3.53, 1, 8);
  box(f, wood, 0, 1.13, 0, 4.6, 0.16, 2.64);
  box(f, chalk, 0.67, 1.76, 0, 2.51, 1.28, 1.93);
  box(f, glass, 0.67, 2.02, 0, 2.54, 0.62, 1.96);
  box(f, color, 0.67, 2.43, 0, 2.82, 0.2, 2.19);
  tube(f, ink, -1.02, 3.27, 0, 0.092, 5.46);
  box(f, clay, -0.62, 5.72, 0, 0.81, 0.43, 0.048);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      tube(
        f,
        ink,
        -1.5 + i,
        1.07,
        s * 1.56,
        0.46,
        0.23,
        0.46,
        1,
        10,
      ).rotation.x = pi / 2;
}
function beacon(o) {
  tube(o, chalk, 11, 4.55, 26, 6.73, 9.1, 6.73, 0.73, 12);
  for (const h of [2.7, 6.8])
    tube(o, wine, 11, h, 26, 6.98 - h * 0.2, 1.5, 6.98 - h * 0.2, 0.954, 12);
  tube(o, ink, 11, 9.14, 26, 6.35, 0.34);
  tube(o, 0xffde76, 11, 10.49, 26, 3.6, 2.42, 3.6, 1, 12, true);
  for (let i = 0; i < 10; i++) {
    const a = (i * pi) / 5;
    tube(
      o,
      ink,
      11 + 1.83 * Math.sin(a),
      10.5,
      26 + 1.83 * Math.cos(a),
      0.16,
      2.58,
    );
    tube(
      o,
      ink,
      11 + 2.92 * Math.sin(a),
      9.76,
      26 + 2.92 * Math.cos(a),
      0.095,
      1.14,
    );
  }
  const ring = box(o, ink, 11, 10.34, 26, 1, 1, 1);
  ring.geometry = new T.TorusGeometry(2.92, 0.065, 4, 20);
  ring.rotation.x = pi / 2;
  tube(o, clay, 11, 12.43, 26, 4.86, 1.68, 4.86, 0.14);
  tube(o, brass, 11, 13.4, 26, 0.19, 1);
}
function fountain(o) {
  tube(o, stone, -4.8, 0.54, 4.85, 4.05, 1.08, 4.05, 1, 8);
  tube(o, chalk, -4.8, 1.12, 4.85, 4.28, 0.23, 4.28, 1, 8);
  tube(o, 0x49b9c9, -4.8, 1.245, 4.85, 3.77, 0.033, 3.77, 1, 8);
  tube(o, sand, -4.8, 2.38, 4.85, 0.84, 0.52, 0.84, 2.4);
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4;
    tube(
      o,
      0x90d3d9,
      -4.8 + 0.96 * Math.cos(a),
      1.92,
      4.85 + 0.96 * Math.sin(a),
      0.053,
      1.35,
      0.053,
      1,
      6,
      true,
    );
  }
  rock(o, brass, -4.8, 2.98, 4.85, 0.57, 0.69, 0.57);
}
function waterfront(o, detail) {
  beacon(o);
  for (const x of [-38, -21, -12, 1, 25, 39])
    sailboat(o, x, 38 + (x % 4), 1.58, x > 0 ? ocean : wine);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 17; i++)
      box(detail, wood, s * 20, 0.025, 19 + i * 0.72, 7, 0.04, 0.68);
    for (let i = 0; i < 6; i++)
      tube(o, wood, s * 20, 0, 32 + i * 1.66, 0.43, 3.74);
    box(o, oak, s * 20, -0.3, 36, 3.9, 0.41, 8);
    box(o, wood, s * 20, 1.07, 35, 0.22, 2.5, 0.22);
    box(o, 0xffcc75, s * 20, 2.45, 35, 0.42, 0.65, 0.42, true);
  }
  for (let i = -10; i <= 10; i++) {
    const x = i * 5,
      z = 52 + 9 * Math.sin(i);
    rock(o, 0x96746a, x, -2, z, 13, 6 + 5 * Math.cos(i), 10);
    if (i % 3 === 0 && Math.cos(i) > 0.15) rock(o, green, x, 1.15, z, 7, 4, 6);
  }
}

export function buildPort(root, sign) {
  const o = group(root),
    detail = group(root),
    ground = group(root);
  const paving = floorTex();
  const street = new T.MeshStandardMaterial({ map: paving, roughness: 1 });
  for (const b of sunset) {
    const { k, x, y, z, w, h, d } = b;
    if (k === "slab" || k === "cellar") {
      box(o, stone, x, y, z, w, h, d);
      if (y + h / 2 > -0.01) {
        const plane = new T.PlaneGeometry(w, d);
        plane.rotateX(-pi / 2);
        const uv = plane.attributes.uv,
          p = plane.attributes.position;
        for (let i = 0; i < uv.count; i++)
          uv.setXY(i, (p.getX(i) + x + 42) / 84, 1 - (p.getZ(i) + z + 32) / 64);
        const m = new T.Mesh(plane, street);
        m.position.set(x, 0.006, z);
        m.receiveShadow = true;
        ground.add(m);
      }
      continue;
    }
    if (k === "gate") {
      const s = Math.sign(x), edge = x + s * w / 2;
      box(o, sand, x, y, z, w, h, d);
      roof(o, x, y + h / 2, z, d + 0.4, w + 0.7, 0.34, true);
      for (const side of [-1, 1]) {
        box(o, wood, x + side * w / 2, y - 0.45, z, 0.18, 0.2, d);
        const end = z + side * (d / 2 + 0.18);
        box(o, stone, x, 2.1, end, w + 0.16, 4.2, 0.36);
        box(o, brass, edge + s * 0.12, 2.9, end, 0.28, 0.7, 0.36, true);
      }
      const direction = s * pi / 2;
      sign(o, "B   ↑   MERCATO", edge + s * 0.1, y, 0, 4.9, 0.84,
        direction, "#fff2c5", "#19495a");
      for (const side of [-1, 1]) {
        const north = side < 0;
        const label = north ? "A   教堂" : "C   码头";
        sign(o, s !== side ? label + "   →" : "←   " + label,
          edge + s * 0.1, y, side * 4.98, 3.5, 0.84, direction,
          "#fff2c5", north ? "#98452a" : "#246269");
      }
      continue;
    }
    if (["rose", "villa", "honey"].includes(k)) {
      villa(o, b, detail);
      continue;
    }
    if (k === "lighthouse" || k === "fountain") continue;
    if (k === "truck") {
      box(o, teal, x, 0.92, z, w, 1.05, d);
      box(o, chalk, x, 1.94, z + 0.88, w, 1.1, 2.84);
      box(o, glass, x, 1.94, z - 1.29, w - 0.1, 0.96, 1.43);
      box(o, honey, x, 2.42, z - 1.43, w, 0.13, 1.64);
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          tube(
            o,
            ink,
            x + (s * w) / 2,
            0.48,
            z + t * 1.45,
            0.94,
            0.26,
            0.94,
            1,
            12,
          ).rotation.z = pi / 2;
      continue;
    }
    if (k === "barrel" || k === "bollard") {
      for (const i of [-1, 1]) {
        tube(o, wood, x + i * w * 0.24, y, z, w * 0.54, h);
        for (const s of [-1, 1])
          tube(o, ink, x + i * w * 0.24, y + s * h * 0.31, z, w * 0.55, 0.1);
      }
      continue;
    }
    if (k === "pew") {
      box(o, wood, x, 0.37, z, w, 0.68, d);
      box(o, oak, x, 0.89, z + 0.31, w, 0.44, 0.15);
      continue;
    }
    if (k === "kiosk" || k === "stall") {
      box(o, k === "kiosk" ? teal : wood, x, y, z, w, h, d);
      for (let j = 0; j < 8; j++)
        box(
          o,
          oak,
          x - w / 2 + ((j + 0.5) * w) / 8,
          0.5,
          z,
          w * 0.11,
          0.93,
          d + 0.07,
        );
      for (const s of [-1, 1]) {
        box(o, ink, x, h * 0.5, z + (s * d) / 2, w * 0.87, h * 0.74, 0.04);
        box(o, sand, x, 1, z + (s * d) / 2, w + 0.12, 0.12, 0.3);
      }
      if (k === "kiosk") {
        roof(o, x, h, z, w + 0.48, d + 0.5, 0.34);
        awning(o, x, 2.52, z - Math.sign(z) * 2.46, w, wine, -Math.sign(z));
        for (const s of [-1, 1])
          windowBay(o, detail, x + (s * w) / 2, 1.43, z, (s * pi) / 2, oak);
      } else {
        awning(o, x, 2.72, z, w, x < 0 ? teal : wine);
        for (const s of [-1, 1])
          box(o, wood, x + s * (w / 2 - 0.15), 1.85, z, 0.09, 1.7, 0.09);
        for (let i = 0; i < 16; i++)
          for (let j = 0; j < 4; j++)
            rock(
              detail,
              [0xeaa127, 0x92ad48, 0xc24632, 0xf28b32][Math.floor(i / 4)],
              x - 1.9 + i * 0.25,
              1.19,
              z - 0.46 + j * 0.29,
              0.27,
              0.25,
              0.29,
            );
      }
      continue;
    }
    if (k === "parasol") {
      tube(o, oak, x, 0.91, z, 2, 0.19);
      tube(o, wood, x, 1.46, z, 0.14, 3);
      tube(o, wine, x, 3, z, 4.8, 0.96, 4.8, 0.13, 12);
      tube(o, chalk, x, 2.57, z, 4.94, 0.15, 4.94, 0.96, 12);
      for (const s of [-1, 1])
        box(o, teal, x + s * 0.85, 0.44, z, 0.56, 0.88, 0.69);
      continue;
    }
    if (k === "planter") {
      box(o, stone, x, y, z, w, h, d);
      box(o, chalk, x, h, z, w + 0.14, 0.14, d + 0.14);
      box(o, green, x, h + 0.1, z, w - 0.2, 0.17, d - 0.2);
      olive(o, x, h, z, 3.48);
      continue;
    }
    if (k === "boatbox" || k === "crate") {
      box(o, oak, x, y, z, w, h, d);
      for (const s of [-1, 1]) {
        box(o, wood, x, y + s * (h / 2 - 0.1), z, w + 0.08, 0.19, d + 0.08);
        box(o, wood, x + s * (w / 2 - 0.11), y, z, 0.2, h, d + 0.1);
        box(
          o,
          wood,
          x,
          y,
          z + s * (d / 2 + 0.04),
          Math.hypot(w, h) - 0.29,
          0.18,
          0.08,
        ).rotation.z = Math.atan2(h, w);
      }
      continue;
    }
    const color =
      {
        tower: honey,
        step: stone,
        stepWall: stone,
        chapel: chalk,
        column: chalk,
        plaster: x < 0 ? rose : honey,
        cafe: chalk,
        deck: stone,
        stone: stone,
        roof: wood,
        rim: sand,
        rail: chalk,
        bench: wood,
      }[k] ?? sand;
    box(o, color, x, y, z, w, h, d);
    if (k === "step")
      box(o, chalk, x, y + h / 2 - 0.052, z, w + 0.025, 0.092, d + 0.025);
    if (
      ["tower", "stone", "rim", "plaster", "chapel", "cafe"].includes(k) &&
      y - h / 2 === 0
    )
      box(o, 0xc09370, x, 0.26, z, w + 0.12, 0.52, d + 0.12);
    if (k === "rail" || k === "rim")
      box(o, stone, x, y + h / 2, z, w + 0.09, 0.14, d + 0.09);
  }
  // Group roof, arch and balcony details by street, keeping sightlines open.
  chapel(o);
  clock(o);
  fountain(o);
  waterfront(o, detail);
  for (const s of [-1, 1]) {
    roof(o, s * 17, 7.25, -9.15, 13.93, 9.24, 0.32);
    // Upper shutters along the back of the houses mark the north cross street.
    box(o, sand, s * 17, 3.42, -13.58, 13.22, 0.23, 0.24);
    for (const dx of [-4, 0, 4])
      windowBay(o, detail, s * (17 + dx), 5.25, -13.55, pi, teal, dx === 0);
    for (const dx of [-5.6, 0, 5.6]) {
      box(o, sand, s * (17 + dx), 3.47, -4.75, 1.83, 6.94, 0.16);
      box(o, stone, s * (17 + dx), 1.5, -13.61, 0.34, 3, 0.27);
    }
    for (const dx of [-3, 3]) {
      box(o, chalk, s * (17 + dx), 4.54, -4.62, 3.98, 0.17, 0.47);
      for (const j of [-1, 1])
        box(
          o,
          teal,
          s * (17 + dx) + j * 1.64,
          5.17,
          -4.66,
          0.58,
          1.31,
          0.13,
        ).rotation.y = -j * 0.48;
    }
    for (const dx of [-4.45, 4.45]) {
      box(o, wood, s * (17 + dx), 2.79, -4.72, 0.11, 5.52, 0.12);
      tube(
        o,
        0xffcf65,
        s * (17 + dx),
        2.37,
        -4.5,
        0.29,
        0.52,
        0.29,
        1,
        6,
        true,
      );
    }
    for (const f of [-1, 1])
      arch(o, s * 15.7 + f * 0.63, -18.4, (f * pi) / 2, 2.02, 1.45);
    for (let i = 0; i < 6; i++)
      cypress(o, s * (11 + i * 4.8), 0, -33, 5 + (i % 3));
    for (const i of [-1, 1]) cypress(o, s * 43, 0, i * 9, 7);
    const a = (s * pi) / 2;
    sign(
      o,
      "A    /    CAPPELLA",
      s * 15.7 + s * 0.62,
      4.06,
      -18.4,
      3.81,
      0.42,
      a,
      "#fff4cb",
      "#9b412c",
    );
    sign(
      o,
      "C    /    MARINA",
      s * 26,
      2.69,
      20.47,
      5,
      0.95,
      pi,
      "#ffeaba",
      "#235978",
    );
    awning(o, s * 26, 3.92, 20.2, 8, teal, -1);
    for (const z of [-7, 7]) {
      box(o, wood, s * 38, 3.81, z, 0.12, 0.12, 5);
      for (let i = 0; i < 9; i++) {
        const dx = s * (25.5 + i * 1.71),
          dy = 4.9 + 0.049 * (i - 4) ** 2;
        box(detail, ink, dx, dy, z, 1.75, 0.029, 0.039).rotation.z =
          s * 0.056 * (i - 4);
        box(
          detail,
          [wine, chalk, teal, brass][i % 4],
          dx,
          dy - 0.32,
          z,
          0.75,
          0.6,
          0.04,
        ).rotation.z = s * 0.056 * (i - 4);
      }
    }
  }
  for (const z of [12.31, 17.69]) {
    for (const x of [-13, -8, -3, 2, 10, 14]) {
      box(o, wood, x, -1.79, z, 0.27, 2.82, 0.31);
      box(o, 0xffb848, x, -1.55, z, 0.28, 0.39, 0.49, true);
      if (z < 15) box(o, wood, x, -0.51, 15, 0.22, 0.26, 5.94);
    }
  }
  for (let i = 0; i < 8; i++)
    box(o, wood, -14 + i * 4, -0.43, 15, 0.23, 0.17, 6);
  roof(o, 16.6, 4.49, 11, 7.6, 6.93, 0.27);
  awning(o, 16.6, 3.24, 14.46, 7, wine);
  sign(
    o,
    "CAFFÈ   MARE",
    16.6,
    3.94,
    14.05,
    5.86,
    0.68,
    0,
    "#ffedce",
    "#883025",
  );
  sign(
    o,
    "B    /    MERCATO",
    0,
    2.03,
    4.11,
    3.73,
    0.83,
    pi,
    "#17364c",
    "#ffd78f",
  );
  sign(o, "CANTINA", 0, -1.34, 12.12, 3.8, 0.74, 0, "#ffedbc", "#713d29");
  // Enameled wayfinding on the retaining walls, readable from both approaches.
  for (const s of [-1, 1]) {
    sign(
      o,
      "CANTINA",
      s * 15.99,
      -0.21,
      15,
      3.4,
      0.34,
      (s * pi) / 2,
      "#ffe8ad",
      "#763c2b",
    );
    for (const x of [17, 21])
      for (const z of [12.12, 17.88]) {
        box(o, brass, s * x, -0.53, z, 0.49, 0.28, 0.15);
        box(o, 0xffdf88, s * x, -0.53, z, 0.36, 0.19, 0.17, true);
      }
  }
  sign(
    o,
    "C     /     MARINA",
    0,
    2.18,
    11.04,
    3.64,
    0.72,
    0,
    "#ffefbb",
    "#185366",
  );
  // Layered headland skyline: progressively smaller architectural silhouettes.
  for (let i = 0; i < 52; i++) {
    const a = 0.22 + i * 2.69,
      r = 53 + (i % 5) * 6,
      x = r * Math.cos(a),
      z = r * Math.sin(a);
    if (z > 32) continue;
    const h = 7 + Math.sin(i * 13) * 5 + (i % 4) * 2.8;
    rock(o, 0x9d7963, x, -3, z, 24, 14, 21);
    box(o, [sand, rose, chalk, honey][i % 4], x, h / 2, z, 8, h, 9);
    box(o, stone, x, h - 0.3, z, 8.34, 0.38, 9.36);
    for (const dx of [-2, 0, 2])
      box(o, teal, x + dx, h - 2, z - Math.sign(z) * 4.5, 1, 1.69, 0.16);
    tube(o, clay, x, h + 1.2, z, 13, 2.49, 14, 0.23, 4).rotation.y = pi / 4;
    cypress(o, x + 5, h * 0.14, z, 8.8);
  }
  // Shore is below the parapet. No decorative obstacle across a walking lane.
  box(o, 0x378ca0, 0, -1.06, 93, 274, 0.08, 124);
  for (let i = 0; i < 174; i++)
    box(
      detail,
      i % 5 ? 0x77bdc3 : 0xffdc96,
      Math.sin(i * 4.25) * 56,
      -1.008,
      32 + ((i * 11.63) % 42),
      1 + (i % 6),
      0.01,
      0.12,
      true,
    );
  flatten(o);
  return flatten(detail, true);
}
