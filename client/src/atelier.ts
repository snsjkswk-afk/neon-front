import * as T from "three";
import { gear } from "../../shared/world.ts";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function texture(w, h, paint) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const ctx = el.getContext("2d");
  paint(ctx);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
const weave = texture(128, 128, (c) => {
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 32; j++) {
      c.fillStyle = (i + j) % 4 < 2 ? "#273447" : "#152133";
      c.fillRect(i * 4, j * 4, 4, 4);
    }
});
const textile = new T.MeshStandardMaterial({ map: weave, roughness: 0.72 });
const metal = new T.MeshStandardMaterial({
  color: 0x45566e,
  metalness: 0.48,
  roughness: 0.32,
});
const shapes = [
  [
    [-0.31, -0.03],
    [-0.19, -0.09],
    [0.13, -0.09],
    [0.22, -0.03],
    [0.21, 0.061],
    [0.14, 0.093],
    [-0.18, 0.093],
    [-0.31, 0.043],
  ],
  [
    [-0.29, 0.07],
    [-0.12, -0.075],
    [0.03, -0.08],
    [0.16, -0.02],
    [0.12, 0.1],
    [-0.03, 0.12],
    [-0.12, 0.05],
  ],
  [
    [-0.45, 0.03],
    [-0.13, -0.055],
    [0.04, -0.102],
    [0.25, -0.04],
    [0.23, 0.07],
    [-0.05, 0.095],
    [-0.18, 0.055],
  ],
  [
    [-0.22, -0.01],
    [-0.15, -0.11],
    [0.08, -0.105],
    [0.17, -0.04],
    [0.14, 0.074],
    [0.06, 0.115],
    [-0.17, 0.09],
  ],
  [
    [-0.17, 0.043],
    [-0.075, -0.072],
    [0.08, -0.071],
    [0.108, 0.081],
    [-0.16, 0.095],
  ],
  [
    [-0.14, 0],
    [-0.07, -0.12],
    [0.045, -0.1],
    [0.091, 0.001],
    [0.03, 0.11],
    [-0.06, 0.11],
  ],
];
function mesh(parent, geo, material, x, y, z) {
  const m = new T.Mesh(geo, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function glove(parent, x, y, z, side) {
  const groups = new Map();
  function pad(mat, a, b, r) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b),
      dir = to.clone().sub(from);
    const geo = new T.CapsuleGeometry(r, dir.length(), 2, 8);
    geo.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        dir.normalize(),
      ),
    );
    const mid = from.lerp(to, 0.5);
    geo.translate(mid.x, mid.y, mid.z);
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat).push(geo);
  }
  const s = side;
  const axis = new T.Vector3(s * 0.2, -0.32, 0.37).normalize();
  for (const k of [0, 0.024, 0.045]) {
    const ring = mesh(
      parent,
      new T.CylinderGeometry(0.099, 0.099, 0.015, 18),
      k === 0.024 ? new T.MeshBasicMaterial({ color: 0x4bdcd7 }) : metal,
      x + s * 0.048 + axis.x * k,
      y - 0.142 + axis.y * k,
      z + 0.107 + axis.z * k,
    );
    ring.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis);
  }
  pad(textile, [0, -0.04, 0], [s * 0.018, -0.095, 0.048], 0.073);
  pad(textile, [s * 0.02, -0.1, 0.05], [s * 0.26, -0.81, 0.57], 0.085);
  pad(metal, [s * 0.045, -0.136, 0.097], [s * 0.14, -0.305, 0.29], 0.096);
  pad(textile, [s * 0.062, -0.135, 0.117], [s * 0.14, -0.25, 0.263], 0.09);
  for (let i = 0; i < 3; i++) {
    const p = 0.054 + i * 0.027;
    pad(
      metal,
      [s * p, -0.15 - i * 0.049, 0.164 + i * 0.053],
      [s * (p + 0.008), -0.159 - i * 0.049, 0.179 + i * 0.053],
      0.092,
    );
  }
  pad(metal, [-s * 0.008, -0.06, 0.039], [-s * 0.04, 0.022, 0.09], 0.032);
  for (let j = 0; j < 4; j++) {
    const b = 0.064 - j * 0.041;
    const a = s < 0 ? [0, 0.003, b] : [0, 0.038 - j * 0.041, -0.027];
    const tip =
      s < 0
        ? [-s * 0.039, 0.038 - Math.abs(1.5 - j) * 0.009, b]
        : [-0.058, 0.038 - j * 0.041, -0.066];
    pad(textile, a, tip, 0.022);
    pad(metal, a, [a[0] + s * 0.007, a[1] + 0.004, a[2]], 0.019);
    pad(
      textile,
      tip,
      [tip[0] - s * 0.039, tip[1] - 0.01, tip[2] + (s > 0 ? 0.009 : 0)],
      0.019,
    );
  }
  for (const [mat, geos] of groups)
    mesh(parent, mergeGeometries(geos), mat, x, y, z);
}
const enamel = new Map();
function finish(id) {
  if (!enamel.has(id))
    enamel.set(
      id,
      texture(1024, 384, (c) => {
        const grad = c.createLinearGradient(0, 0, 88, 384);
        grad.addColorStop(0, "#aeb1bb");
        grad.addColorStop(0.24, "white");
        grad.addColorStop(0.83, "#d0d3d6");
        grad.addColorStop(1, "#7f8389");
        c.fillStyle = grad;
        c.fillRect(0, 0, 1024, 384);
        c.save();
        c.transform(1, 0, -0.31, 1, 82, 0);
        c.fillStyle = "#263448";
        c.fillRect(0, 0, 148, 384);
        c.fillStyle = "#0d1521";
        c.fillRect(820, 0, 300, 384);
        for (let i = 0; i < 3; i++) {
          c.fillStyle = i === 1 ? "#111e31" : "#60758c";
          c.fillRect(154 + 18 * i, 0, 10, 384);
        }
        c.fillStyle = "#465369";
        c.fillRect(215, 0, 3, 384);
        c.fillRect(798, 0, 5, 384);
        c.fillStyle = "#ef8621";
        c.fillRect(737, 0, 52, 384);
        for (let i = 0; i < 7; i++) {
          c.fillStyle = i === 0 ? "#f29433" : "#e5eaf1";
          c.fillRect(832 + i * 20, 28, 10, 63);
        }
        c.fillStyle = "#151d2b";
        c.fillRect(237, 305, 187, 47);
        c.fillStyle = "#ddeafa";
        for (let i = 0; i < 25; i++)
          c.fillRect(244 + i * 7, 311, 1 + ((i * 7) % 5), 33);
        for (let i = 0; i < 6; i++) {
          c.fillStyle = "#1b2938";
          c.fillRect(293 + i * 43, 34, 28, 38);
          c.fillStyle = "#71819b";
          c.fillRect(293 + i * 43, 72, 28, 5);
          c.fillStyle = "#344458";
          c.fillRect(481 + i * 37, 314, 24, 29);
        }
        c.restore();
        c.fillStyle = "#2c3a4d";
        c.fillRect(0, 263, 1024, 5);
        c.fillRect(0, 91, 1024, 5);
        c.font = "bold 19px monospace";
        c.fillText(
          "NF    /    SERIES  0" + (id + 1) + "    •    20" + (76 + id),
          243,
          302,
        );
        for (const x of [94, 258, 756, 945])
          for (const y of [119, 233]) {
            c.fillStyle = "#78828b";
            c.beginPath();
            c.arc(x, y, 12, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = "#1b2735";
            c.beginPath();
            c.arc(x, y, 8, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = "#d4dfed";
            c.fillRect(x - 6, y - 1, 12, 2);
          }
        for (let i = 0; i < 490; i++) {
          c.fillStyle = i % 3 ? "#17253f28" : "#ffffff77";
          c.fillRect(
            (i * 173) % 1024,
            Math.floor(i * 141.81) % 384,
            1 + (i % 22),
            1,
          );
        }
      }),
    );
  return enamel.get(id);
}
export function dress(o, id, w, end, len, close) {
  const [name, , color] = gear[id],
    tint = new T.Color(color);
  const path = shapes[id];
  const panel = new T.Shape(path.map(([z, y]) => new T.Vector2(z, y)));
  const geometry = new T.ExtrudeGeometry(panel, {
    depth: 0.021,
    bevelSegments: close ? 2 : 1,
    bevelThickness: 0.005,
    bevelSize: 0.006,
  });
  if (close) {
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (position.getX(i) - min.x) / (max.x - min.x),
        (position.getY(i) - min.y) / (max.y - min.y),
      );
  }
  const shell = new T.MeshStandardMaterial({
    map: close ? finish(id) : null,
    color: [0xcddae3, 0x744fbc, 0x087080, 0xe44d1b, 0xf7b849, 0xe9f1fa][id],
    roughness: 0.37,
    metalness: 0.31,
  });
  for (const s of [-1, 1])
    mesh(o, geometry, shell, s * (w + 0.024), 0, 0).rotation.y = -Math.PI / 2;
  if (!close) return;
  const ink = texture(512, 128, (c) => {
    c.fillStyle = "#101c2a";
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = "#" + tint.getHexString();
    c.fillRect(0, 0, 512, 9);
    c.font = "italic 900 58px Arial";
    c.fillText(name, 18, 71, 330);
    c.fillStyle = "#ff9845";
    c.font = "italic 900 43px Arial";
    c.fillText("0" + (id + 1), 415, 67);
    c.font = "bold 23px monospace";
    c.fillStyle = "#eefbff";
    c.fillText("NEON LABS   //   0" + (id + 1) + "   ·   MK II", 17, 107);
    for (let i = 0; i < 75; i++) {
      c.fillStyle = i % 2 ? "#fff4" : "#0006";
      c.fillRect((i * 137) % 512, (i * 71) % 128, i % 19, 1);
    }
  });
  const side = -w - 0.052;
  mesh(
    o,
    new T.PlaneGeometry(len * 0.43, len * 0.1075),
    new T.MeshStandardMaterial({ map: ink }),
    side,
    0.002,
    -0.01,
  ).rotation.y = -Math.PI / 2;
  const light = new T.MeshBasicMaterial({ color });
  const strip = mesh(
    o,
    new T.PlaneGeometry(len * 0.27, 0.006),
    light,
    side,
    0.052,
    -0.009,
  );
  strip.rotation.y = -Math.PI / 2;
  const rotor = mesh(
    o,
    new T.TorusGeometry(0.036, 0.006, 7, 32, 5.15),
    light,
    side - 0.004,
    0.011,
    len * 0.29,
  );
  rotor.rotation.order = "YXZ";
  rotor.rotation.y = -Math.PI / 2;
  const core = mesh(
    o,
    new T.SphereGeometry(0.023, 10, 6),
    light,
    side,
    0.011,
    len * 0.29,
  );
  const screen = texture(256, 128, () => {});
  mesh(
    o,
    new T.PlaneGeometry(w * 1.68, w * 0.84),
    new T.MeshBasicMaterial({ map: screen, toneMapped: false }),
    0,
    0.017,
    end + 0.032,
  );
  if (close !== "preview") {
    glove(o, -w - 0.06, -0.098, -len * 0.26, -1);
    glove(o, 0.063, -0.159, end * 0.58, 1);
  }
  let old = "";
  o.userData.update = (t, value, level, drop) => {
    strip.scale.x =
      0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (3 + id) + drop * 6));
    strip.position.z = -0.01 + (0.5 - strip.scale.x * 0.5) * len * 0.27;
    rotor.rotation.z = t * (2 + id * 0.52) + drop * 4;
    core.scale.setScalar(0.87 + 0.14 * Math.sin(t * 6) + drop * 0.25);
    const label = String(value).padStart(2, "0"),
      n = Math.round(level * 12);
    if (old === label + n) return;
    old = label + n;
    const c = screen.image.getContext("2d");
    c.fillStyle = "#07101b";
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = n < 4 ? "#ff7544" : "#" + tint.getHexString();
    c.font = "900 82px monospace";
    c.fillText(label, 9, 80, 160);
    c.font = "bold 25px monospace";
    c.fillText("NF", 194, 40);
    c.fillText("0" + (id + 1), 194, 77);
    for (let i = 0; i < 12; i++) {
      if (i === n) c.fillStyle = "#21364a";
      c.fillRect(9 + i * 20, 96, 16, 18);
    }
    screen.needsUpdate = true;
  };
}
