import * as T from "three";
import { box, group, bake } from "./models";
import { mergeParts } from "./geometryBatch";
import { pavement } from "./sceneBatch";
import { sunset } from "../../shared/sunset.ts";

import {
  chalk,
  stone,
  sand,
  honey,
  rose,
  clay,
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
} from "./portCraft";
import { neighbourhood, stores } from "./portLandmarks";
import { waterfrontLife } from "./waterfront";
import { streetBatch } from "./portFaces";
import { portLight } from "./portLight";
import { halos } from "./districtGlow";
import { staticObscured } from "./portSight";
function villa(o, b, detail) {
  const { x, z, w, h, d, k } = b;
  const style =
    Math.abs(x) === 38
      ? x < 0
        ? 1
        : 2
      : Math.abs(x) === 37
        ? x > 0
          ? 3
          : 4
        : z > 0
          ? 2
          : 0;
  const color =
    style === 1
      ? 0xcd8465
      : style === 2
        ? 0xeeba7a
        : style === 3
          ? 0x84a8a8
          : style === 4
            ? 0xe9a394
            : k === "rose"
              ? rose
              : k === "honey"
                ? honey
                : chalk;
  const paint = x * z > 0 ? teal : 0x3f6478;
  box(o, color, x, h / 2, z, w, h, d);
  box(o, sand, x, 0.39, z, w + 0.07, 0.78, d + 0.07);
  box(o, stone, x, h - 0.16, z, w + 0.18, 0.24, d + 0.18);
  if (style === 1 || style === 4) {
    for (const s of [-1, 1]) {
      box(o, stone, x + s * (w / 2 - 0.12), h + 0.33, z, 0.26, 0.7, d);
      box(o, stone, x, h + 0.33, z + s * (d / 2 - 0.12), w, 0.7, 0.26);
    }
    box(o, sand, x, h + 1.29, z, w * 0.56, 2.6, d * 0.56);
    roof(o, x, h + 2.6, z, w * 0.56 + 0.54, d * 0.56 + 0.57, 0.43);
    if (style === 4) tube(o, teal, x, h + 3.87, z, 3.25, 2.2, 3.25, 0.03, 8);
  } else if (style === 2) {
    roof(o, x, h, z, d + 0.61, w + 0.61, 0.45, true);
    box(o, stone, x, h - 3.17, z, w + 0.17, 0.21, d + 0.21);
  } else {
    roof(o, x, h, z, w + 0.69, d + 0.66, style === 3 ? 0.21 : 0.31);
    if (style === 3)
      for (let i = -1; i <= 1; i++) {
        const a = x + i * 2.51;
        box(o, chalk, a, h + 0.52, z - d / 2 + 1.1, 1.63, 1.72, 1.65);
        box(o, teal, a, h + 0.56, z - d / 2 + 0.24, 1, 1, 0.14);
        roof(o, a, h + 1.38, z - d / 2 + 1.1, 2.18, 2.1, 0.49, true);
      }
  }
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
// The sun and fill lights are fixed in this district. For low and medium
// quality, evaluate their diffuse contribution once when the city is built.
// Keep the full material and shadow receivers for high and ultra quality.
// Weathered plaster grain in world units so a large facade never stretches
// one texture across its entire width.
function plaster() {
  let seed = 6720;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const map = canvas(128, 128, (c) => {
    c.fillStyle = "#f1f1f1";
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = i % 4 ? "#ffffff58" : "#71524519";
      c.fillRect(128 * rand(), 128 * rand(), 1 + rand() * 2, 1);
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = "#a067400e";
      c.fillRect(128 * rand(), 128 * rand(), 3 + rand() * 18, 2 + rand() * 7);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 1;
  return map;
}
function staticDaylight(source: T.BufferGeometry) {
  const { position, normal, color } = source.attributes;
  const light = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  const n = new T.Vector3(),
    sun = new T.Vector3(24, 31, 30).normalize(),
    fill = new T.Vector3(-3, 12, 6).normalize();
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(normal, i);
    const warm = Math.max(n.dot(sun), 0);
    const cool = Math.max(n.dot(fill), 0);
    light.setXYZ(
      i,
      color.getX(i) * (0.235 + 0.01 * n.y + 0.88 * warm + 0.21 * cool),
      color.getY(i) * (0.242 + 0.077 * n.y + 0.50 * warm + 0.29 * cool),
      color.getZ(i) * (0.34 + 0.082 * n.y + 0.21 * warm + 0.44 * cool),
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", position);
  geo.setAttribute("color", light);
  geo.setAttribute("normal", normal);
  geo.setAttribute("uv", source.attributes.uv);
  geo.boundingBox = source.boundingBox;
  geo.boundingSphere = source.boundingSphere;
  return geo;
}
function* flatten(source, o, lighting, daylight, masonry, compile, local = false) {
  // Both groups are in district space. Keep the modelling tree detached.
  // Moving each prop twice through Object3D.add would search and splice
  // arrays of thousands of siblings. Only signs and lights need live nodes.
  source.updateMatrixWorld(true);
  const parts = source.children.filter((m) => m.isMesh);
  source.traverse((m) => {
    if (m.isMesh && m.parent !== source) parts.push(m);
  });
  let work = 0;
  // Batch by street so a view down one lane doesn't draw every shutter,
  // window, boat and chimney on the other side of the district.
  const signs = [];
  const programs = new Set();
  const sectors = new Map();
  for (const mesh of parts) {
    if (++work % 256 === 0) yield;
    if (mesh.parent !== source)
      mesh.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
    if (mesh.material.isMeshBasicMaterial && !mesh.material.map) {
      o.add(mesh);
      continue;
    }
    if (mesh.material.map) {
      const key = mesh.material.side + ":" + mesh.material.alphaTest;
      if (!programs.has(key)) {
        programs.add(key);
        compile(mesh);
      }
      o.add(mesh);
      mesh.updateMatrix();
      mesh.geometry.computeBoundingBox();
      const bounds = mesh.geometry.boundingBox
        .clone()
        .applyMatrix4(mesh.matrix);
      const normal = new T.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion);
      signs.push({ mesh, bounds, normal, offset: normal.dot(mesh.position) });
      continue;
    }
    const { x, z } = mesh.position;
    // Do not let a whole underground floor enlarge a street's bounds.
    const key =
      mesh.position.y < -0.02 && Math.abs(x) <= 42 && z <= 32
        ? "basement"
        : Math.floor(x / 18) + ":" + Math.floor(z / 18);
    if (!sectors.has(key)) sectors.set(key, []);
    sectors.get(key).push(mesh);
  }
  bake(o);
  const visible = [];
  let chunk: T.BufferGeometry[] = [], vertices = 0;
  function pack() {
    const { geometry, caster, select } = streetBatch(chunk);
    if (!local) lighting.add(caster);
    const mesh = new T.Mesh(geometry, masonry);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false; // select() already tests individual sectors
    o.add(mesh);
    const baked = staticDaylight(geometry);
    baked.setIndex(geometry.index);
    visible.push({ mesh, geometry, baked, select });
    chunk = [];
    vertices = 0;
  }
  for (const sector of sectors.values()) {
    yield;
    const geometry = mergeParts(sector, true);
    // Bake contact darkening into the merged vertex colours, including at
    // street and cellar level. No screen-space pass is needed on low quality.
    const { position, color, normal, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i);
      const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i));
      const nz = Math.abs(normal.getZ(i));
      uv.setXY(i, (nx > ny && nx > nz ? position.getZ(i) : position.getX(i)) / 2.5,
        (ny > nx && ny > nz ? position.getZ(i) : y) / 2.5);
      const base = y < -0.05 ? -3.2 : y > 3.56 ? 3.6 : 0;
      const k = 1 - 0.24 * Math.max(0, 1 - Math.abs(y - base) / 1.35);
      color.setXYZ(
        i,
        color.getX(i) * k,
        color.getY(i) * k,
        color.getZ(i) * (0.15 + 0.85 * k),
      );
    }
    // Bound each rebuild and keep the ordinary batches on 16-bit indices.
    if (vertices && vertices + position.count > 48000) {
      pack();
      yield;
    }
    chunk.push(geometry);
    vertices += position.count;
  }
  if (chunk.length) pack();
  return (camera, quality, view: T.Frustum) => {
    o.visible = !local || quality > 0;
    if (!o.visible) return;
    for (const { mesh, bounds, normal, offset } of signs) {
      mesh.visible =
        normal.dot(camera) > offset &&
        view.intersectsBox(bounds) &&
        !staticObscured(camera, bounds);
    }
    const inView = (box: T.Box3) =>
      view.intersectsBox(box) &&
      (!local || box.distanceToPoint(camera) < (quality === 1 ? 20 : 32)) &&
      !staticObscured(camera, box);
    for (const { mesh, geometry, baked, select } of visible) {
      mesh.material = quality < 2 ? daylight : masonry;
      mesh.geometry = quality < 2 ? baked : geometry;
      mesh.visible = select(camera, inView);
      baked.setDrawRange(0, geometry.drawRange.count);
    }
  };
}
function* paintFloor(texture: T.CanvasTexture) {
  let seed = 37;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Ground plan with baked directional shade, mortar joints and paving inlays.
  const c = texture.image.getContext("2d");
  function* paint() {
    c.scale(32, 32);
    c.translate(42, 32);
    c.fillStyle = "#b6a494";
    c.fillRect(-42, -32, 84, 64);
    for (let j = -64; j < 64; j++) {
      if (j % 8 === 0) yield;
      for (let i = -43; i < 43; i++) {
        const z = j * 0.5,
          x = i + (j % 2) * 0.5;
        const lane = Math.abs(z) < 3.5 || Math.abs(x) < 3.5;
        const light = lane ? 66 : z >= 19 ? 72 : 77;
        c.fillStyle =
          "hsl(" + (24 + rand() * 12) + " 29% " + (light + rand() * 6) + "%)";
        c.fillRect(x, z, 0.969, 0.465);
        c.fillStyle = "#fff3ce75";
        c.fillRect(x + .025, z + .424, .92, .04);
        c.fillRect(x + .934, z + .03, .035, .4);
      }
    }
    for (const z of [-3.5, 3.5, 18.5, 29.5]) {
      c.fillStyle = "#a57054";
      c.fillRect(-42, z, 84, 0.22);
      c.fillStyle = "#efe1c9";
      c.fillRect(-42, z + 0.24, 84, 0.14);
      c.fillStyle = "#315c63";
      c.fillRect(-42, z - .13, 84, .105);
      for (let x = -42; x < 42; x += .5) {
        c.fillStyle = "#edca90";
        c.fillRect(x, z - .13, .06, .35);
        c.fillRect(x + .22, z + .05, .12, .12);
      }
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
    for (let i = 0; i < 47000; i++) {
      if (i % 4096 === 0) yield;
      c.fillRect(
        rand() * 84 - 42,
        rand() * 64 - 32,
        0.018 + rand() * 0.13,
        0.026,
      );
    }
    for (const b of sunset) {
      const h = b.y + b.h / 2;
      if (h < 0.35 || b.k === "step" || b.k === "rim") continue;
      const x = b.x - b.w / 2,
        z = b.z - b.d / 2;
      c.fillStyle = "#47314410";
      c.fillRect(x - 0.13, z - 0.13, b.w + 0.26, b.d + 0.26);
      c.fillStyle = "#2c244021";
      c.fillRect(x - 0.05, z - 0.05, b.w + 0.1, b.d + 0.1);
    }
    // Paint the interiors and door thresholds on the existing pavement atlas.
    for (const s of [-1, 1]) {
      const cx = s * 37;
      c.fillStyle = s < 0 ? "#97806b" : "#83a5a6";
      c.fillRect(cx - 4.75, 23.93, 9.5, 6.25);
      for (let i = -9; i < 9; i++)
        for (let j = 0; j < 12; j++) {
          c.fillStyle = s < 0 ? "#bda085" : (i + j) % 2 ? "#cfdfd9" : "#b1cfca";
          c.fillRect(cx + i * 0.5, 24 + j * 0.5, 0.465, 0.465);
        }
      c.fillStyle = "#e5bc68";
      for (const k of [-1, 1]) c.fillRect(cx + k * 1.48, 23.74, 0.09, 4.2);
      for (let i = 0; i < 6; i++) {
        c.fillRect(cx - 1.42 + i * 0.48, 23.76, 0.28, 0.18);
        c.fillRect(s * 26 - 1.42 + i * 0.48, 20.12, 0.28, 0.18);
      }
      if (s < 0) {
        c.save();
        c.transform(1, -0.22, 0, 1, -40.3, 25.3);
        c.fillStyle = "#ffd18c94";
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 7; j++)
            c.fillRect(i * 1.55, j * 0.63, 1.43, 0.56);
        c.restore();
      }
    }
    // Oblique stained-glass spill from the chapel's two banks of windows.
    // Paint it once, leaving the centre runner and the exits clear.
    for (const side of [-1, 1]) {
      for (const z of [-15.6, -21.9, -24.7]) {
        c.save();
        c.translate(side * 5.96, z);
        c.transform(-side, -0.48, 0, 1, 0, 0);
        const patch = c.createLinearGradient(0, 0, 3.95, 0);
        patch.addColorStop(0, "#fff6b900");
        patch.addColorStop(.52, "#ffdc6e70");
        patch.addColorStop(1, "#ffd56800");
        c.fillStyle = patch;
        c.fillRect(0, -1.16, 3.95, 2.32);
        for (let j = 0; j < 8; j++) {
          c.fillStyle = ["#ffca56b0", "#e25e3fa8", "#2abad1aa"][(j+1)%3];
          c.fillRect(.45 + j*.42, -.77, .37, 1.54);
        }
        c.restore();
      }
    }
    for (const s of [-1, 1]) for (const dx of [-4.45, 4.45]) {
      const x = s * 17 + dx;
      const warm = c.createRadialGradient(x, -4.24, 0, x, -4.24, 2.5);
      warm.addColorStop(0, "#ffcf67d9");
      warm.addColorStop(1, "#ffa54900");
      c.fillStyle = warm;
      c.fillRect(x-2.5, -4.75, 5, 3.05);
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
  }
  yield* paint();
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
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 45px Georgia";
    const numerals = "XII I II III IV V VI VII VIII IX X XI".split(" ");
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6;
      c.fillText(numerals[j], 109 * Math.sin(a), -109 * Math.cos(a), 67);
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
  tube(o, 0xcf872c, 0, 13.41, 5.55, 1.76, 0.29, 1.76, 0.71, 16);
  tube(o, 0xa66b30, 0, 14.64, 5.55, 0.35, 0.58);
  for (let i = 0; i < 13; i++)
    box(o, ink, 0, 4.09, 10.995, 0.047, 0.76, 0.071).position.x =
      (i - 6) * 0.393;
  for (const s of [-1, 1])
    for (let i = 0; i < 13; i++) {
      box(o, stone, 2.43 * s, i * 0.625 + 0.34, 4.14, 0.37, 0.57, 0.16);
    }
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
    for (let j = 0; j < 48; j++) {
      c.rotate(pi / 24);
      c.fillStyle = ["#52aab8", "#d75645", "#f4c86b"][j % 3];
      c.beginPath();
      c.ellipse(0, 226, 11, 18, 0, 0, pi * 2);
      c.fill();
    }
    c.strokeStyle = "#d5ad60";
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, 0, 202, 0, pi * 2);
    c.stroke();
    for (let i = 0; i < 16; i++) {
      c.rotate(pi / 8);
      c.fillStyle = i % 2 ? "#ec893c" : "#3badb6";
      c.beginPath();
      c.ellipse(0, 126, 20, 69, 0, 0, pi * 2);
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
  box(o, teal, 7.76, 1.34, 26, 0.3, 2.7, 1.6);
  arch(o, 7.54, 26, -pi / 2, 0.83, 2.14);
  tube(o, 0xffaa56, 11, 14.07, 26, 0.27, 0.29, 0.27, 1, 8, true);
  for (const z of [-1, 1]) {
    box(o, glass, 11, 4.51, 26 + z * 2.96, 0.69, 1.28, 0.14);
    box(o, stone, 11, 3.86, 26 + z * 3.02, 0.94, 0.14, 0.31);
  }
}
// Cables cross the street above playable head height. Attach the ends to
// the existing stall frames, apartments, church and clock tower.
function festival(o: T.Group, root: T.Group) {
  const bulbs = [];
  function line(x: number, start: number, end: number, height: number, sag: number) {
    const steps = Math.ceil((end - start) / 0.83);
    const dz = (end - start) / steps;
    const level = (i: number) => height - 4 * sag * (i / steps) * (1 - i / steps);
    for (let i = 0; i < steps; i++) {
      const z = start + (i + 0.5) * dz;
      const dy = level(i + 1) - level(i);
      const y = (level(i) + level(i + 1)) / 2;
      box(o, ink, x, y, z, 0.036, 0.036, Math.hypot(dy, dz) + 0.015)
        .rotation.x = -Math.atan2(dy, dz);
      if (i % 3 !== 1) {
        const flag = tube(o, [teal, chalk, wine, brass][i % 4], x, y - 0.29, z,
          0.047, 0.61, dz * 0.78, 0, 4);
        flag.rotation.set(Math.PI - Math.atan2(dy, dz), 0, 0.17 * Math.sin(z));
      } else {
        tube(o, wood, x, y - 0.075, z, 0.065, 0.15, 0.065, 1, 5);
        tube(o, 0xffedab, x, y - 0.21, z, 0.14, 0.18, 0.14, 0.64, 6, true);
        bulbs.push({ x, y: y - 0.2, z, color: 0xffaf47, radius: 1.55 });
      }
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 20;
    box(o, wood, x, 3.96, 4.94, 0.1, 2.85, 0.1);
    line(x, -4.84, 4.94, 5.33, 0.88);
    line(s * 2.14, -13.7, 4.28, 7.2, 1.42);
    for (const j of [-1, 1])
      bulbs.push({ x: s * 17 + j * 4.45, y: 2.37, z: -4.36, color: 0xffac52, radius: 2.55 });
  }
  halos(root, bulbs);
}
function fountain(o) {
  const ripple = new T.TorusGeometry(.14,.014,3,8);
  tube(o, stone, -4.8, 0.54, 4.85, 4.05, 1.08, 4.05, 1, 8);
  tube(o, chalk, -4.8, 1.12, 4.85, 4.28, 0.23, 4.28, 1, 8);
  tube(o, 0x49b9c9, -4.8, 1.245, 4.85, 3.77, 0.033, 3.77, 1, 8);
  tube(o, stone, -4.8, 1.69, 4.85, .67, .92, .67, .72, 8);
  tube(o, brass, -4.8, 1.39, 4.85, .84, .14, .84, .87, 8);
  tube(o, teal, -4.8, 1.61, 4.85, .66, .13, .66, .94, 8);
  tube(o, sand, -4.8, 2.38, 4.85, 0.84, 0.52, 0.84, 2.4);
  tube(o, brass, -4.8, 2.62, 4.85, 2.09, .07, 2.09, 1, 8);
  tube(o, 0x46bbcf, -4.8, 2.66, 4.85, 1.9, .03, 1.9, 1, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4;
    const ring = box(o, 0xabefed, -4.8 + .96*Math.cos(a), 1.27, 4.85 + .96*Math.sin(a), 1,1,1,true);
    ring.geometry = ripple;
    ring.rotation.x = pi / 2;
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
function marinaGate(o, detail, sign, side) {
  const x = side * 26;
  const paint = side < 0 ? wine : teal;
  box(o, stone, x, 4.58, 21, 8.34, 0.22, 1.36);
  awning(o, x, 4.38, 20.2, 8, paint, -1);
  for (const face of [-1, 1]) {
    const z = 21 + face * 0.52;
    box(o, wood, x, 3.08, z, 8, 0.16, 0.17);
    box(o, brass, x, 4.13, z, 7.95, 0.08, 0.16);
    sign(
      o,
      face < 0 ? "C   /   MARINA" : "B   /   MERCATO",
      x,
      3.62,
      z + face * 0.05,
      4.28,
      0.8,
      face < 0 ? pi : 0,
      "#fff1ca",
      face < 0 ? "#185665" : "#893f30",
    );
    for (const j of [-1, 1]) {
      const center = x + j * 2.8;
      box(o, oak, x + j * 1.71, 1.5, z, 0.22, 3, 0.17);
      box(o, paint, center, 1.71, z, 1.66, 2.18, 0.09);
      for (let k = 0; k < 8; k++)
        box(
          detail,
          ink,
          center,
          0.8 + k * 0.26,
          z + face * 0.05,
          1.49,
          0.065,
          0.065,
        );
      box(o, stone, center, 0.55, z, 1.89, 0.15, 0.28);
      box(o, brass, x + j * 1.71, 2.74, z, 0.29, 0.1, 0.23);
    }
  }
}
function waterfront(o, detail) {
  beacon(o);
  // The moored pilot boat joins the promenade. Decorative vessels are instanced.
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

export function* buildPort(root, sign, renderer, compile, quality) {
  const lighting = portLight(renderer);
  const map = plaster();
  const daylight = lighting.shade(new T.MeshBasicMaterial({ vertexColors: true, map }));
  const masonry = lighting.shade(new T.MeshStandardMaterial({
    map, vertexColors: true, roughness: 0.85, flatShading: true,
  }));
  const o = new T.Group(),
    detail = new T.Group(),
    blocksRoot = group(root),
    detailRoot = group(root);
  const tiles: T.PlaneGeometry[] = [];
  const animate = waterfrontLife(root, lighting, compile);
  yield;
  const paving = canvas(2688, 2048, () => {});
  const street = lighting.shade(new T.MeshStandardMaterial({ map: paving, roughness: 1 }));
  const litStreet = lighting.shade(new T.MeshBasicMaterial({ map: paving }));
  litStreet.color.setRGB(1.16, 0.98, 0.84);
  // The shader variants depend on the presence of a texture, not its pixels.
  // Start linking before painting the atlas or merging the street meshes.
  const surfaces = new T.Mesh(new T.PlaneGeometry(), quality >= 2
    ? [masonry, street]
    : [daylight, litStreet]);
  compile(surfaces);
  compile(root);
  renderer.getContext().flush();
  yield;
  yield* paintFloor(paving);
  yield;
  // Upload while buildings are still being generated. Deferring this large
  // canvas to the first street draw stalls the next program query.
  renderer.initTexture(paving);
  yield;
  // The paving already closes the slab. A second top face can bleed through
  // the 84 m wide tiles on low precision depth buffers at grazing angles.
  const foundation = new T.BoxGeometry();
  foundation.setIndex(Array.from(foundation.index!.array).filter(
    i => foundation.attributes.normal.getY(i) < 0.5,
  ));
  for (const b of sunset) {
    yield;
    const { k, x, y, z, w, h, d } = b;
    if (k === "slab" || k === "cellar") {
      const slab = box(o, stone, x, y, z, w, h, d);
      if (y + h / 2 > -0.01) {
        slab.geometry = foundation;
        const plane = new T.PlaneGeometry(w, d);
        plane.rotateX(-pi / 2);
        const uv = plane.attributes.uv,
          p = plane.attributes.position;
        for (let i = 0; i < uv.count; i++)
          uv.setXY(i, (p.getX(i) + x + 42) / 84, 1 - (p.getZ(i) + z + 32) / 64);
        plane.translate(x, .006, z);
        tiles.push(plane);
      }
      continue;
    }
    if (k === "gate") {
      const s = Math.sign(x),
        edge = x + (s * w) / 2;
      box(o, sand, x, y, z, w, h, d);
      roof(o, x, y + h / 2, z, d + 0.4, w + 0.7, 0.34, true);
      for (const side of [-1, 1]) {
        box(o, wood, x + (side * w) / 2, y - 0.45, z, 0.18, 0.2, d);
        const end = z + side * (d / 2 + 0.18);
        box(o, stone, x, 2.1, end, w + 0.16, 4.2, 0.36);
        box(o, brass, edge + s * 0.12, 2.9, end, 0.28, 0.7, 0.36, true);
      }
      const direction = (s * pi) / 2;
      sign(
        o,
        "B   ↑   MERCATO",
        edge + s * 0.1,
        y,
        0,
        4.9,
        0.84,
        direction,
        "#fff2c5",
        "#19495a",
      );
      for (const side of [-1, 1]) {
        const north = side < 0;
        const label = north ? "A   教堂" : "C   码头";
        sign(
          o,
          s !== side ? label + "   →" : "←   " + label,
          edge + s * 0.1,
          y,
          side * 4.98,
          3.5,
          0.84,
          direction,
          "#fff2c5",
          north ? "#98452a" : "#246269",
        );
      }
      continue;
    }
    if (["rose", "villa", "honey"].includes(k)) {
      villa(o, b, detail);
      continue;
    }
    if (k === "lighthouse" || k === "fountain" || k === "scooter") continue;
    if (k === "cart") {
      box(o, teal, x, 0.77, z, w - 0.09, 0.76, d - 0.17);
      for (let i = 0; i < 3; i++)
        box(o, i === 1 ? wood : oak, x, 1.17 + i * 0.108, z, w, 0.1, d);
      for (const s of [-1, 1])
        for (const f of [-1, 1]) {
          tube(
            o,
            ink,
            x + s * 0.99,
            0.36,
            z + f * (d / 2 - 0.05),
            0.7,
            0.12,
            0.7,
            1,
            12,
          ).rotation.x = pi / 2;
          tube(
            o,
            brass,
            x + s * 0.99,
            0.36,
            z + f * (d / 2 + 0.026),
            0.22,
            0.05,
            0.22,
          ).rotation.x = pi / 2;
          box(
            o,
            brass,
            x + s * (w / 2 - 0.13),
            1.17,
            z + (f * d) / 2,
            0.13,
            0.57,
            0.06,
          );
        }
      continue;
    }
    if (k === "vintner") {
      box(o, wood, x, y, z, w, h, d);
      for (const s of [-1, 1])
        for (const f of [-1, 1])
          box(
            o,
            oak,
            x + s * (w / 2 - 0.04),
            y,
            z + f * (d / 2 - 0.04),
            0.19,
            h,
            0.17,
          );
      continue;
    }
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
        for (let i = 0; i < (x === -20 ? 0 : Math.floor(w / 0.28)); i++)
          for (let j = 0; j < 4; j++)
            rock(
              detail,
              [0xeaa127, 0x92ad48, 0xc24632, 0xf28b32][Math.floor(i / 4)],
              x - w / 2 + 0.17 + i * 0.28,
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
      const base = y - h / 2;
      tube(o, oak, x, base + 0.91, z, 2, 0.19);
      tube(o, wood, x, base + 1.46, z, 0.14, 3);
      tube(o, wine, x, base + 3, z, 4.8, 0.96, 4.8, 0.13, 12);
      tube(o, chalk, x, base + 2.57, z, 4.94, 0.15, 4.94, 0.96, 12);
      continue;
    }
    if (k === "planter") {
      box(o, stone, x, y, z, w, h, d);
      box(o, chalk, x, h, z, w + 0.14, 0.14, d + 0.14);
      box(o, green, x, h + 0.1, z, w - 0.2, 0.17, d - 0.2);
      olive(o, x, h, z, 3.48);
      continue;
    }
    if (k === "boatbox" || k === "crate" || k === "cargo") {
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
        inn: 0xdb7854,
        civic: chalk,
        desk: wood,
        cabinet: wood,
        warehouse: 0xb5714e,
        fishery: 0x90bcb9,
        icebox: teal,
        wheelhouse: chalk,
        bar: teal,
        pulpit: oak,
      }[k] ?? sand;
    box(o, color, x, y, z, w, h, d);
    if (k === "step")
      box(o, chalk, x, y + h / 2 - 0.042, z, w + 0.025, 0.092, d + 0.025);
    if (
      ["tower", "stone", "rim", "plaster", "chapel", "cafe"].includes(k) &&
      y - h / 2 === 0
    )
      box(o, 0xc09370, x, 0.26, z, w + 0.12, 0.52, d + 0.12);
    if (k === "rail" || k === "rim")
      box(o, stone, x, y + h / 2, z, w + 0.09, 0.14, d + 0.09);
  }
  // Group roof, arch and balcony details by street, keeping sightlines open.
  yield;
  chapel(o);
  yield;
  clock(o);
  fountain(o);
  festival(o, root);
  yield;
  waterfront(o, detail);
  for (const s of [-1, 1]) {
    yield;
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
    marinaGate(o, detail, sign, s);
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
  yield;
  neighbourhood(o, detail, sign);
  yield;
  stores(o, detail, sign);
  yield;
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
  const ground = pavement(tiles, street);
  root.add(ground);
  const blocks = yield* flatten(o, blocksRoot, lighting, daylight, masonry, compile);
  const lod = yield* flatten(detail, detailRoot, lighting, daylight, masonry, compile, true);
  function update(cam, quality, t, prepare = false) {
    if (prepare) lighting.prepare();
    else lighting.update(quality);
    const view = animate(t, quality, cam);
    if (!view) return;
    ground.material = quality >= 2 ? street : litStreet;
    blocks(cam.position, quality, view);
    lod(cam.position, quality, view);
  }
  return { update, shadow: lighting.update };
}
