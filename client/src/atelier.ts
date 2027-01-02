import * as T from "three";
import { gear } from "../../shared/world.ts";
import { fitArms } from "./arms.ts";
import type { Inspection } from "./inspection.ts";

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
        c.fillStyle = ["#158ccc", "#b88bff", "#18eed1", "#ffc557", "#fff5ad", "#26b8cf"][id];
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
function optic(o: T.Group) {
  const glass = texture(256, 256, (c) => {
    const g = c.createRadialGradient(157, 85, 8, 128, 128, 133);
    g.addColorStop(0, "#112442");
    g.addColorStop(.58, "#0a4661");
    g.addColorStop(.87, "#137b89");
    g.addColorStop(1, "#06182f");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#95ffed34";
    c.beginPath();
    c.ellipse(82, 49, 86, 29, -.49, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#abffef88";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(128, 128, 110, 3.5, 4.6);
    c.stroke();
    c.translate(128, 128);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = "#061727";
      c.fillRect(-2, 28, 4, 100);
      c.fillStyle = "#96fbee";
      for (let j = 0; j < 3; j++) c.fillRect(-6, 47 + j * 16, 12, 2);
      c.rotate(Math.PI / 2);
    }
    c.fillStyle = "#eafffb";
    c.fillRect(-4, -4, 8, 8);
  });
  mesh(o, new T.CircleGeometry(.053, 32),
    new T.MeshBasicMaterial({ map: glass, toneMapped: false }), 0, .15, .166);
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
  // Extrusion runs toward -X after rotation. Account for its full depth on the right.
  for (const s of [-1, 1])
    mesh(o, geometry, shell, s * (w + .024) + (s > 0 ? .021 : 0), 0, 0).rotation.y = -Math.PI / 2;
  if (!close) return;
  if (id === 2) optic(o);
  function serial(c: CanvasRenderingContext2D) {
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
  }
  const ink = texture(512, 128, serial);
  const side = -w - 0.052, scale = id >= 4 ? .82 : 1;
  const plate = mesh(
    o,
    new T.PlaneGeometry(len * 0.41, len * 0.1025),
    new T.MeshStandardMaterial({ map: ink, emissiveMap: ink }),
    side,
    0.002,
    -len * .045,
  );
  plate.rotation.y = -Math.PI / 2;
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
    new T.TorusGeometry(.034 * scale, .004 * scale, 5, 32, 5.15),
    light,
    side - 0.015,
    0.011,
    len * 0.29,
  );
  rotor.rotation.order = "YXZ";
  rotor.rotation.y = -Math.PI / 2;
  const core = mesh(
    o,
    new T.SphereGeometry(.014 * scale, 10, 6),
    light,
    side - .013,
    0.011,
    len * 0.29,
  );
  const screen = texture(256, 128, () => {});
  const width = 2 * w - .032;
  mesh(
    o,
    new T.PlaneGeometry(width, Math.min(.069, width * .58)),
    new T.MeshBasicMaterial({ map: screen, toneMapped: false }),
    0,
    0.017,
    end + .044,
  );
  if (close !== "preview") fitArms(o, id, w, len, end * 0.58);
  let old = "";
  const warning = new T.Color(0xff6439);
  let shown = -1, shownBars = -1;
  o.userData.update = (t, value, level, drop, active = false, pose?: Inspection, kills = 0) => {
    const fill = T.MathUtils.clamp(level, 0, 1);
    const scan = pose?.scan ?? 0;
    const progress = typeof value === "string";
    const low = !progress && id !== 5 && fill <= .25;
    // Use the existing nameplate texture, repainting only on a state change.
    const count = scan > .22 ? kills : -1;
    const bars = count < 0 ? -1 : Math.ceil(fill * 6);
    if (shown !== count || shownBars !== bars) {
      shown = count;
      shownBars = bars;
      const c = ink.image.getContext("2d");
      if (count < 0) {
        plate.material.emissive.set(0);
        serial(c);
      } else {
        plate.material.emissive.setRGB(.55, .55, .55);
        c.fillStyle = "#041321";
        c.fillRect(0, 0, 512, 128);
        c.fillStyle = "#" + tint.getHexString();
        c.fillRect(0, 0, 8, 128);
        c.font = "italic 900 44px Arial";
        c.fillText(name, 24, 55, 183);
        c.font = "bold 37px monospace";
        c.fillText("KILLS", 237, 78);
        c.fillStyle = "#f0fcff";
        c.font = "900 106px monospace";
        c.fillText(String(count).padStart(2, "0"), 360, 98, 143);
        for (let i = 0; i < 6; i++) {
          c.fillStyle = i >= bars ? "#27354c" : low ? "#ff743d" : "#f0fcff";
          c.fillRect(26 + 31 * i, 76, 23, 20);
        }
      }
      ink.needsUpdate = true;
    }
    strip.visible = fill > 0;
    strip.scale.x = fill;
    strip.position.z = -.009 + (1 - fill) * len * .135;
    rotor.rotation.z = t * (low ? 3.6 : .7) + fill * Math.PI * 2 + drop * 4 + 5.4 * scan;
    core.scale.setScalar(.7 + .25 * fill + .08 * Math.sin(t * 5) + drop * .25 + .38 * scan);
    light.color.copy(low ? warning : tint).multiplyScalar(1 + scan * .87);
    const label = active ? "ON" : id === 5 && !progress ? "100%" : String(value).padStart(2, "0");
    const n = Math.round(fill * 12);
    const key = label + "/" + n + "/" + low;
    if (old === key) return;
    old = key;
    const c = screen.image.getContext("2d");
    c.fillStyle = "#07101b";
    c.fillRect(0, 0, 256, 128);
    const accent = "#" + (low ? warning : tint).getHexString();
    c.fillStyle = low ? accent : "#e8fbff";
    c.font = "900 100px monospace";
    c.fillText(label, 13, 81, 163);
    c.fillStyle = accent;
    c.font = "bold 29px monospace";
    c.fillText(id === 5 ? "HEX" : name.slice(0, 3), 192, 40);
    const mode = id === 5 ? active ? "ACT" : fill === 1 ? "MAX" : "CD" : "PWR";
    c.fillText(progress || id === 5 ? mode : "/" + gear[id][3], 192, 77);
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i < n ? accent : "#21364a";
      c.fillRect(9 + i * 20, 94, 16, 24);
    }
    screen.needsUpdate = true;
  };
}
