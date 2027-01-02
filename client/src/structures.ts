import * as T from "three";
import { box } from "./models";
import { pavement } from "./sceneBatch.ts";
import type { Block } from "../../shared/world.ts";

// One metre-scaled atlas per district: deck seams, runway paint, contact
// shadows and light spill. Draw only on the main slabs, never over the trench.
export function deck(map, blocks: Block[], city: boolean, ice: boolean, dock: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 2040;
  canvas.height = 1440;
  const c = canvas.getContext("2d")!;
  c.setTransform(30, 0, 0, 30, 1020, 720);
  c.fillStyle = ice ? "#d3e7ef" : city ? "#2f3051" : dock ? "#203e58" : "#485971";
  c.fillRect(-34, -24, 68, 48);
  if (!ice) {
    c.lineWidth = 0.045;
    for (let i = -34; i < 34; i += 2)
      for (let j = -24; j < 24; j += 2) {
        c.strokeStyle = "#131e3466";
        c.strokeRect(i, j, 2, 2);
        c.strokeStyle = "#caddff24";
        c.strokeRect(i + 0.08, j + 0.08, 1.84, 1.84);
        c.fillStyle = "#11223788";
        c.fillRect(i + 0.15, j + 0.14, 0.23, 0.075);
      }
  }
  // Inlaid service channels and fasteners, painted into the existing deck.
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, side);
    c.fillStyle = ice ? "#7698ac" : "#152942";
    c.fillRect(-33, 1.86, 66, 0.33);
    c.fillStyle = ice ? "#badfee" : "#5b718a";
    for (let i = -33; i < 33; i += 0.18) c.fillRect(i, 1.9, 0.094, 0.25);
    c.fillStyle = city ? "#69d9fe" : ice ? "#446780" : "#efad52";
    c.fillRect(-33, 1.79, 66, 0.045);
    c.fillRect(-33, 2.25, 66, 0.045);
    c.fillStyle = "#e1e9fa95";
    for (let i = -31; i < 32; i += 4) {
      c.fillRect(i, 0.16, 0.32, 0.055);
      c.fillRect(i, 0.16, 0.055, 0.32);
      c.fillRect(i + 1.1, 1.44, 0.8, 0.055);
    }
    c.fillStyle = "#121e3240";
    c.fillRect(5, 3, 26, 1.3);
    c.restore();
  }
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,side);
    if(dock){
      c.fillStyle="#091c32";
      c.fillRect(-13,4.92,26,4.16);
      for(let i=-13;i<13;i++){
        c.fillStyle="#78ecef";
        c.fillRect(i,4.68,.57,.085);
        c.fillRect(i,9.24,.57,.085);
        const glow=c.createLinearGradient(0,3,0,5);
        glow.addColorStop(0,"#00dfff00");
        glow.addColorStop(1,"#00dfff69");
        c.fillStyle=glow;
        c.fillRect(i,3,1,2);
      }
    }else if(city){
      c.fillStyle="#f3f1ffae";
      for(let i=0;i<9;i++) c.fillRect(6.25,-3.1+i*.73,2.5,.35);
      c.fillStyle="#ff6bbb";
      c.fillRect(5.95,-3.3,.066,6.6);
    }else if(ice){
      c.strokeStyle="#477089";c.lineWidth=.11;
      for(const radius of [2.04,2.25]){
        c.beginPath();c.arc(0,5.8,radius,0,Math.PI*2);c.stroke();
      }
      c.fillStyle="#e17e24";
      for(let i=0;i<10;i++)c.fillRect(-3.1,7.5+i*.52,.34,.24);
    }else{
      c.fillStyle="#182632";c.fillRect(1.52,-6.9,.48,13.8);
      c.fillStyle="#ffb638";
      for(let i=-11;i<11;i++){
        c.beginPath();c.moveTo(1.52,i*.6);c.lineTo(2,i*.6+.21);
        c.lineTo(2,i*.6+.5);c.lineTo(1.52,i*.6+.29);c.fill();
      }
    }
    c.restore();
  }
  for (const b of blocks) {
    const { x, z, w, d, k } = b;
    if (k === "canopy" || k === "bridge" || k === "roof") {
      c.fillStyle = "#041c3640";
      c.fillRect(x - w / 2, z - d / 2, w, d);
    }
    if (k === "canopy" && x) {
      c.fillStyle = "#425c76";
      c.fillRect(x - w / 2, -6.5, w, 13);
      for (const s of [-1, 1]) {
        c.fillStyle = "#192f47";
        c.fillRect(x-w/2, s*1.85-.19, w, .38);
        c.fillStyle = "#80b0c3";
        for(let i=0;i<84;i++) c.fillRect(x-w/2+.154*i,s*1.85-.155,.078,.31);
        c.fillStyle = "#ddf6ff";
        c.fillRect(x-w/2,s*1.57,w,.045);
        c.save();
        c.translate(x + s*5.82,0);
        c.rotate(s*Math.PI/2);
        c.fillStyle = "#14283a";
        c.fillRect(-1.56,-.38,3.12,.76);
        c.fillStyle = "#ffad47";
        for (let i=-5;i<=5;i++){
          c.save();
          c.translate(i*.265,0);
          c.transform(1, 0, i < 0 ? .4 : -.4, 1, 0, 0);
          c.fillRect(-.07,-.27,.14,.54);
          c.restore();
        }
        c.restore();
      }
      for (let i = -6; i <= 6; i++) {
        c.fillStyle = "#3e586e";
        c.fillRect(x + i, -6.5, 0.055, 13);
        for (const s of [-1, 1]) {
          c.fillStyle = "#ffbb54";
          c.fillRect(x + i, s * 2.2, 0.45, 0.16);
        }
      }
    }
    if (b.y - b.h / 2 > 0.01 || b.y <= 0 || k === "step") continue;
    c.save();
    // Directional shade now comes from the actual meshes. Keep only contact.
    c.shadowColor = "#020e22ee";
    c.shadowBlur = 27;
    c.fillStyle = "#101f3377";
    c.fillRect(x - w / 2, z - d / 2, w, d);
    c.restore();
  }
  // Directional lettering and tyre wear stay on the original floor texture.
  for (const s of [-1, 1]) {
    c.save();
    c.rotate(s * Math.PI / 2);
    if (ice) {
      c.fillStyle = "#b4e0f3ae";
      c.textAlign = "center";
      c.font = "bold 0.65px Arial";
      c.fillText(s > 0 ? "LAB  01" : "LAB  02", 0, 11.4, 2.55);
      // Snowcat treads taper away at the airlocks.
      for (let i = 0; i < 33; i++) {
        c.fillStyle = "rgba(44,86,121," + (0.17 + 0.07*Math.sin(i*3)) + ")";
        c.fillRect(0.79 + .12*Math.sin(i*.24), .23*i, .34, .081);
        c.fillStyle = "#ffffff80";
        c.fillRect(0.79 + .12*Math.sin(i*.24), .23*i+.085, .34, .04);
      }
    } else {
      c.fillStyle = city ? "#dbcfff99" : "#e4ba75c9";
      c.font = "bold 0.57px Arial";
      c.textAlign = "center";
      c.fillText(city ? "M  /  02" : dock ? "DRY  DOCK" : "CARGO", 0, city ? 19.4 : 9.9, 2.5);
      for (let i = 0; i < 32; i++) {
        const v = i*.42+5.6;
        c.fillStyle = "#040c1c33";
        c.fillRect(1.07, v, .24, .34);
        c.fillRect(-1.31, v, .24, .34);
      }
    }
    c.restore();
  }
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, s);
    c.fillStyle = ice ? "#47708c" : city ? "#97eaff" : "#ffbf55";
    for (let i = 0; i < 3; i++) {
      const x = 23 + i * 0.55;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 0.44, -0.72);
      c.lineTo(x + 0.68, -0.72);
      c.lineTo(x + 0.24, 0);
      c.lineTo(x + 0.68, 0.72);
      c.lineTo(x + 0.44, 0.72);
      c.fill();
    }
    for (const j of [-1, 1]) {
      c.fillRect(21, j * 1.26, 6, 0.07);
      if (!ice)
        for (let i = 0; i < 22; i++)
          c.fillRect(7 + i * 0.65, j * 2.85, 0.42, 0.12);
    }
    c.restore();
  }
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height);
  let seed = 23;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const noise = (seed % 11) - 5;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += noise;
  }
  c.putImageData(pixels, 0, 0);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new T.MeshStandardMaterial({
    map: tex,
    roughness: city ? 0.44 : dock ? 0.37 : 0.86,
  });
  const tiles: T.PlaneGeometry[] = [];
  for (const b of blocks) {
    if (b.k !== "slab" || b.y + b.h / 2 !== 0) continue;
    const plane = new T.PlaneGeometry(b.w, b.d),
      uv = plane.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        0.5 + (b.x + (uv.getX(i) - 0.5) * b.w) / 68,
        0.5 + (-b.z + (uv.getY(i) - 0.5) * b.d) / 48,
      );
    plane.rotateX(-Math.PI / 2).translate(b.x, .008, b.z);
    tiles.push(plane);
  }
  if (tiles.length) map.add(pavement(tiles, mat));
}

const ink = 0x122033,
  steel = 0x46627d,
  snow = 0xe5f2f4,
  gold = 0xff9228,
  aqua = 0x65faff;

// Keep all opaque parts in the district's two static colour batches.
function drum(parent, x, y, z, r, h, color, lit = false) {
  const material = lit
    ? new T.MeshBasicMaterial({ color })
    : new T.MeshStandardMaterial({ color });
  const part = new T.Mesh(new T.CylinderGeometry(r, r, h, 16), material);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}
export function structure(map, b: Block, city: boolean, ice: boolean, sign) {
  const { x, y, z, w, d, h, k } = b;
  const band = (c, at, height, extra = 0.04, on = false) =>
    box(map, c, x, at, z, w + extra, height, d + extra, on);
  const neon = x * z > 0 ? 0xff65bc : aqua;
  if (k === "cell") {
    // Vacuum vessel with coolant jackets, vertical fins and connection collars.
    const r = w * 0.48;
    drum(map, x, y, z, r, h, steel);
    for (const t of [0.1, 0.79]) {
      drum(map, x, h * t, z, r * 1.055, 0.34, ink);
      drum(map, x, h * t + 0.19, z, r * 1.06, 0.08, gold, true);
    }
    for (const level of [0.2, 0.67]) {
      drum(map, x, h * level, z, r * 1.04, 0.13, ink);
      drum(map, x, h * level + 0.074, z, r * 1.043, 0.038, gold);
    }
    drum(map, x, h - 0.22, z, r * 1.03, 0.44, snow);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      box(
        map,
        i % 3 ? snow : aqua,
        x + Math.sin(a) * r,
        h * 0.47,
        z + Math.cos(a) * r,
        r * 0.38,
        h * 0.49,
        0.095,
        i % 3 === 0,
      ).rotation.y = a;
    }
  } else if (k === "panel") {
    band(steel, y, h, 0);
    const alongX = w > d,
      span = Math.max(w, d),
      n = Math.ceil(span / 1.6);
    for (let i = 0; i < n; i++) {
      const t = span * ((i + 0.5) / n - 0.5);
      box(
        map,
        snow,
        x + (alongX ? t : 0),
        y,
        z + (alongX ? 0 : t),
        alongX ? span / n - 0.05 : w + 0.09,
        h - 0.25,
        alongX ? d + 0.09 : span / n - 0.05,
        false,
        0.085,
      );
    }
    for (let i = 0; i < n; i++) {
      const t = span * ((i + 0.5) / n - 0.5),
        cx = x + (alongX ? t : 0),
        cz = z + (alongX ? 0 : t);
      const trim = (color, cy, width, height, extra) =>
        box(
          map,
          color,
          cx,
          cy,
          cz,
          alongX ? width : w + extra,
          height,
          alongX ? d + extra : width,
        );
      trim(ink, h - 0.39, (span / n) * 0.64, 0.18, 0.11);
      trim(steel, h - 0.39, (span / n) * 0.49, 0.046, 0.13);
      trim(steel, 0.75, (span / n) * 0.71, 0.31, 0.105);
      trim(ink, 0.75, (span / n) * 0.6, 0.19, 0.114);
      trim(gold, 0.75, 0.19, 0.064, 0.123);
    }
    band(ink, 1.67, 0.78, 0.115);
    band(gold, 1.23, 0.105, 0.14, true);
    band(steel, 0.26, 0.52, 0.13);
    band(snow, h - 0.09, 0.18, 0.16);
    if (w < 1 && Math.abs(x) === 20) {
      sign(
        map,
        z < 0 ? "CRYO   /   01" : "FUSION   /   02",
        x + Math.sign(x) * 0.475,
        1.68,
        z,
        3.55,
        0.61,
        (Math.sign(x) * Math.PI) / 2,
        "#fff3cb",
        "#102337",
      );
      for (const s of [-1, 1])
        box(map, steel, x, 2.9, z + s * 1.76, 0.99, 2.36, 0.18);
      for (let i = 0; i < 5; i++)
        box(map, steel, x, 2.67 + i * 0.13, z, 0.94, 0.07, 1.86);
    }
  } else if (k === "canopy") {
    band(steel, y, h, 0);
    band(snow, y + 0.18, 0.18, 0.12);
    band(gold, y - 0.12, 0.065, 0.13, true);
    if (x) for (const side of [-1, 1]) {
      const door = x + side * 6;
      // Fit the jambs to the existing panels, clear of the door opening.
      for (const j of [-1,1]) {
        const post = j * 2.44;
        box(map, ink, door, 2.08, post, 1.04, 4.16, .36);
        box(map, steel, door, 1.88, post, 1.09, 2.54, .26);
        box(map, gold, door, 2.63, post, 1.125, 1.14, .18, true);
        for (const level of [.36,.54,.72,3.41,3.59])
          box(map, gold, door, level, post, 1.08, .071, .38);
        // Recessed service vents above each side of the airlock.
        box(map, ink, door, 3.02, j*4.32, .94, .95, 1.06);
        for (let i = -2; i <= 2; i++)
          box(map, steel, door, 3.02 + i*.15, j*4.32, .98, .057, .89);
        for (let i = -1; i <= 1; i++)
          box(map, i ? steel : aqua, door, 1.7, j*3.16 + i*.19,
            .98, .29, .093, !i).rotation.x = -.41;
      }
      const pipe = drum(map, x, 3.86, side * 1.94, .12, 12.9, side < 0 ? gold : steel);
      pipe.rotation.z = Math.PI/2;
      for (let i = -2; i <= 2; i++)
        box(map, ink, x+i*2.73, 3.95, side*1.94, .12, .48, .32);
      box(map, ink, door, 4.37, 0, 1.09, .51, 4.92);
      box(map, aqua, door, 4.12, 0, 1.12, .064, 3.93, true);
      sign(map, x < 0 ? "01   /   CRYO LAB" : "02   /   FUSION LAB",
        door + side*.56, 4.39, 0, 3.78, .42, side * Math.PI/2, "#c5faff", "#10263f");
    }
    for (let j = -1; j <= 1; j++) {
      box(map, ink, x + j * w * 0.29, y - h / 2, z, 0.65, 0.11, d);
      box(
        map,
        0xc2faff,
        x + j * w * 0.29,
        y - h / 2 - 0.06,
        z,
        0.31,
        0.04,
        d - 0.7,
        true,
      );
    }
  } else if (k === "store" || k === "tower") {
    box(map, 0x191934, x, y, z, w, h, d, false, 0.17);
    band(0x414577, y, 0.48 * h, 0.015);
    band(ink, 0.55, 0.31, 0.035);
    for (const s of [-1, 1]) {
      for (let i = 1; i < Math.ceil(w); i++)
        box(
          map,
          ink,
          x + w * (i / Math.ceil(w) - 0.5),
          y,
          z + (s * d) / 2,
          0.085,
          h * 0.54,
          0.12,
        );
      for (let i = 1; i < Math.ceil(d); i++)
        box(
          map,
          ink,
          x + (s * w) / 2,
          y,
          z + d * (i / Math.ceil(d) - 0.5),
          0.12,
          h * 0.54,
          0.085,
        );
    }
    band(neon, 0.72, 0.065, 0.12, true);
    band(0x282643, h * 0.76, 0.34, 0.27);
    band(neon, h * 0.76 - 0.15, 0.065, 0.29, true);
    if (k === "store") {
      const face = w > d;
      if (!face) {
        sign(
          map,
          x * z > 0 ? "MIRAI / 08" : "KAI COFFEE",
          x + Math.sign(x) * (w / 2 + 0.04),
          h * 0.89,
          z,
          d * 0.78,
          0.74,
          (Math.sign(x) * Math.PI) / 2,
          x * z > 0 ? "#ff98dc" : "#83ffff",
          "#191934",
        );
        for (let i = -2; i <= 2; i++) {
          box(map, neon, x, 1.48, z + i * 0.93, w + 0.05, 0.07, 0.59, true);
          box(
            map,
            0x9fb4db,
            x,
            2.65,
            z + i * 0.93,
            w + 0.05,
            0.035,
            0.59,
            true,
          );
        }
      }
      sign(
        map,
        x * z > 0 ? "MIRAI   /   08" : "KAI   COFFEE",
        x - (face ? 0 : Math.sign(x) * (w / 2 + 0.04)),
        h * 0.89,
        z - (face ? Math.sign(z) * (d / 2 + 0.04) : 0),
        Math.max(w, d) * 0.77,
        0.68,
        face ? (z > 0 ? Math.PI : 0) : (-Math.sign(x) * Math.PI) / 2,
        x * z > 0 ? "#ff98dc" : "#83ffff",
        "#191934",
      );
    }
  } else if (k === "parapet" || (city && k === "bridge")) {
    band(0x262443, y, h, 0);
    if (city && k === "parapet" && z === 0) {
      const side = Math.sign(x);
      sign(map, "M2    SKYLINE", x + side * (w / 2 + 0.04), y, z, 4.45, 0.59,
        side * Math.PI / 2, "#bfffff", "#211948");
    }
    band(
      k === "parapet" ? 0xff82cd : aqua,
      y + h / 2 - 0.08,
      0.066,
      0.035,
      true,
    );
    band(steel, y - h / 2 + 0.05, 0.09, 0.05);
  } else if (k === "crate" && (city || ice)) {
    box(map, city ? 0x424475 : snow, x, y, z, w, h, d, false, 0.12);
    band(ink, y, 0.39);
    band(city ? neon : gold, y, 0.078, 0.065, true);
    for (const s of [-1, 1])
      box(map, steel, x + s * w * 0.34, y, z, 0.18, h + 0.02, d + 0.045);
  } else return false;
  return true;
}

export function scenery(map, city, ice) {
  for (const s of [-1, 1]) {
    if (city) {
      // Paired luminous circles above the two upper intersections.
      for (const [radius, color] of [
        [2.5, 0xff58bb],
        [2.18, aqua],
      ]) {
        const m = new T.Mesh(
          new T.TorusGeometry(radius, 0.077, 6, 48),
          new T.MeshBasicMaterial({ color }),
        );
        m.rotation.y = Math.PI / 2;
        m.position.set(0, 9, s * 8.5);
        map.add(m);
      }

      box(map, 0x191932, 0, 10, s * 8.5, 14, 0.33, 0.33);
      box(map, aqua, 0, 9.8, s * 8.5, 14, 0.07, 0.35, true);
    } else if (ice) {
      // Tracking dishes mounted behind the lab, outside the playable boundary.
      const x = 18 * s,
        z = -29;
      drum(map, x, 3, z, 1.55, 10, steel);
      const bowl = new T.Mesh(
        new T.SphereGeometry(5, 24, 8, 0, Math.PI * 2, 0, 0.98),
        new T.MeshStandardMaterial({ color: snow, side: T.DoubleSide }),
      );
      bowl.position.set(x, 12, z + 3);
      bowl.rotation.x = Math.PI + 0.76;
      // The batch uses a single-sided material. Face the concave side outward.
      const index = bowl.geometry.index;
      for (let i = 0; i < index.count; i += 3) {
        const a = index.getX(i);
        index.setX(i, index.getX(i + 2));
        index.setX(i + 2, a);
      }
      bowl.geometry.computeVertexNormals();
      map.add(bowl);
      box(map, gold, x, 10.5, z + 2.3, 0.2, 6, 0.2).rotation.x = 0.76;
      drum(map, x, 12.7, z + 4.37, 0.46, 0.72, 0xff6c28, true);
    } else {
      // Port cranes: triangulated boom and spreader cables.
      for (let i = 0; i < 15; i++) {
        box(map, gold, s * (17 + i * 2), 20, -14, 0.2, 2.82, 0.22).rotation.z =
          ((i % 2 ? 1 : -1) * Math.PI) / 4;
      }
      box(map, gold, s * 31, 21, -14, 30, 0.22, 0.44);
      for (let j = -1; j <= 1; j++) {
        box(map, steel, s * 20 + j * 1.6, 9, -14, 0.11, 2.1, 2.13);
        box(map, ink, s * 20 + j * 1.6, 14, -14, 0.06, 9, 0.08);
      }
      box(map, gold, s * 20, 10, -14, 5.2, 0.24, 2.22);
      for (const j of [-1, 1]) {
        drum(map, s * 17 + j, 0.37, -2, 0.4, 2.1, ink).rotation.x = Math.PI / 2;
        drum(map, s * 17 + j, 0.37, -2, 0.22, 2.14, steel).rotation.x =
          Math.PI / 2;
      }
    }
  }
}
