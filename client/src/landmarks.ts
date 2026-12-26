import * as T from "three";
import { box } from "./models";
import type { Block } from "../../shared/world.ts";
import type { sign as label } from "./harbor";

const graphite = 0x14253a,
  steel = 0x526581,
  ivory = 0xe1edf1,
  copper = 0xf18122,
  aqua = 0x74ffff,
  rose = 0xff4986;
const sides = [-1, 1];

// Keep the outer shell on the shared solid. Thin trim goes into the static batches.
export function landmark(map: T.Group, b: Block, sign: typeof label) {
  const { x, y, z, w, h, d, k } = b;
  const plate = (c, dy, height, extra = 0, lit = false) =>
    box(map, c, x, y + dy, z, w + extra, height, d + extra, lit);
  const face = (text, dy, width, height, col = "#ffffff", bg = "#0c1b32") => {
    for (const side of sides)
      sign(
        map,
        text,
        x + side * (w / 2 + 0.046),
        y + dy,
        z,
        width,
        height,
        (side * Math.PI) / 2,
        col,
        bg,
      );
  };
  switch (k) {
    case "gantry":
      plate(copper, 0, h);
      for (const s of sides) {
        box(map, graphite, x + s * 0.78, y, z, 0.03, h - 0.3, 0.95);
        for (let i = 0; i < 7; i++)
          box(
            map,
            copper,
            x + s * 0.8,
            0.95 + i,
            z,
            0.047,
            0.143,
            1.37,
          ).rotation.x = (i % 2 ? 1 : -1) * 0.76;
      }
      for (const dy of [-3.6, -1.4, 2.8, 3.8]) plate(graphite, dy, 0.34, 0.084);
      plate(0xffcf4d, -1.4, 0.085, 0.1, true);
      plate(ivory, -3.15, 0.12, 0.06);
      break;
    case "hoist":
      plate(copper, 0, h);
      plate(graphite, -0.42, 0.22, 0.025);
      for (const s of sides) {
        for (let i = -5; i <= 5; i++)
          box(
            map,
            graphite,
            x + s * 1.005,
            y + 0.06,
            i * 0.96,
            0.02,
            0.53,
            0.52,
          );
        box(
          map,
          0xffdf81,
          x + s * 1.025,
          y - 0.42,
          z,
          0.03,
          0.08,
          d - 0.2,
          true,
        );
        for (const a of sides) {
          box(map, graphite, s * 0.8, 7.22, a * 2.22, 0.057, 1.67, 0.057);
          box(map, copper, s * 0.8, 6.35, a * 2.22, 0.32, 0.28, 0.52);
        }
      }
      box(map, copper, x, 6.26, z, 2.36, 0.18, 5.82);
      face("LIFT   /   07", 0.06, 3.8, 0.78);
      break;
    case "dockwall":
      plate(steel, 0, h);
      plate(graphite, -0.79, 0.88, 0.035);
      plate(aqua, 0.95, 0.085, 0.05, true);
      for (const side of sides) {
        if (d > w)
          for (let i = -3; i <= 3; i++)
            box(
              map,
              graphite,
              x + (side * w) / 2,
              y,
              z + (i * (d - 0.48)) / 6,
              0.063,
              h,
              0.14,
            );
        else
          sign(
            map,
            "SERVICE   //   04",
            x,
            y,
            z + side * (d / 2 + 0.04),
            4,
            0.82,
            side > 0 ? 0 : Math.PI,
            "#97ffec",
          );
      }
      if (d > w)
        face(
          z < 0 ? "BERTH    01" : "BERTH    02",
          0.17,
          3.35,
          0.88,
          "#97ffec",
        );
      break;
    case "bollard":
      plate(graphite, 0, h);
      for (const s of sides) {
        plate(copper, 0.67 * s, 0.21, 0.039);
        plate(0xfce879, 0.5 * s, 0.05, 0.045, true);
        for (let j = -2; j <= 2; j++)
          box(map, steel, x + s * 0.83, y, z + j * 0.262, 0.046, 0.71, 0.16);
      }
      break;
    case "hull":
      plate(0x275477, 0, h);
      plate(graphite, -0.65, 0.7, 0.02);
      plate(aqua, -0.33, 0.056, 0.035, true);
      plate(ivory, 0.77, 0.46, 0.032);
      for (const s of sides) {
        for (let i = -5; i <= 5; i++) {
          box(map, graphite, i, y + 0.24, z + s * 1.754, 0.73, 0.32, 0.035);
          box(
            map,
            0xffcf74,
            i,
            y + 0.24,
            z + s * 1.775,
            0.53,
            0.16,
            0.018,
            true,
          );
        }
        for (const j of [-1, 1])
          sign(
            map,
            z < 0 ? "NF   /   MARLIN" : "NF   /   ORCA",
            j * 4,
            y + 0.76,
            z + s * 1.78,
            2.55,
            0.4,
            s > 0 ? 0 : Math.PI,
            "#14253a",
            "#d2edf1",
          );
      }
      break;
    case "wheelhouse":
      plate(ivory, 0, h);
      plate(graphite, 0.12, 0.98, 0.035);
      plate(0x137aa2, 0.14, 0.65, 0.06, true);
      for (const s of sides) {
        for (let i = -1; i <= 1; i++)
          box(
            map,
            graphite,
            x + s * 2.03,
            y + 0.14,
            z + i * (d / 2 - 0.19),
            0.035,
            0.83,
            0.12,
          ).rotation.x = 0.2;
        for (let i = -2; i <= 2; i++)
          box(
            map,
            graphite,
            x + i * 0.89,
            y + 0.14,
            z + s * (d / 2 + 0.03),
            0.12,
            0.83,
            0.035,
          ).rotation.z = -0.2;
      }
      plate(0xfc6636, 0.86, 0.18, 0.065);
      plate(aqua, 0.74, 0.041, 0.07, true);
      face(z < 0 ? "01" : "02", -0.67, 0.96, 0.51);
      break;
    case "platform":
      plate(0x514889, 0, h);
      plate(rose, 0.086, 0.079, 0.04, true);
      plate(graphite, -0.14, 0.083, 0.025);
      face("EXPRESS", -0.016, 1.42, 0.34, "#ffe0f7");
      break;
    case "mast":
      plate(graphite, 0, h);
      plate(aqua, 0, h * 0.92, 0.009, true);
      break;
    case "kiosk":
      plate(0x332b59, 0, h);
      plate(graphite, 0.14, 1.43, 0.02);
      plate(rose, 1.25, 0.09, 0.04, true);
      plate(aqua, -0.69, 0.063, 0.047, true);
      for (const side of sides) {
        for (let i = -2; i <= 2; i++) {
          box(
            map,
            i % 2 ? rose : aqua,
            x + side * 1.52,
            y + 0.04,
            z + i * 0.45,
            0.02,
            0.78,
            0.28,
            true,
          );
          box(
            map,
            0x7365bc,
            x + i * 0.58,
            y + 0.06,
            z + side * 1.36,
            0.47,
            1.05,
            0.03,
          );
        }
        sign(
          map,
          "TICKETS",
          x,
          y + 1.01,
          z + side * 1.38,
          2.31,
          0.49,
          side > 0 ? 0 : Math.PI,
          "#ffc9ee",
          "#23163b",
        );
      }
      break;
    case "icebank":
    case "icearch": {
      // Faceted ice. Keep perimeter vertices flush with the collider and
      // break the broad faces into shallow, irregular planes.
      const geo = new T.BoxGeometry(w, h, d, 4, 3, 4);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const a = pos.getX(i),
          b = pos.getY(i),
          c = pos.getZ(i);
        if (Math.abs(b) > h / 2 - 0.001) continue;
        const t = Math.sin(17 * a + 89 * b + 13 * c);
        const edgeX = Math.abs(a) > w / 2 - 0.001,
          edgeZ = Math.abs(c) > d / 2 - 0.001;
        if (edgeX === edgeZ) continue;
        pos.setXYZ(
          i,
          a + (edgeX ? Math.sign(a) * 0.06 : 0.22) * t,
          b + 0.08 * t,
          c + (edgeZ ? Math.sign(c) * 0.06 : 0.21) * t,
        );
      }
      const facets = geo.toNonIndexed();
      facets.computeVertexNormals();
      const glacier = new T.Mesh(
        facets,
        new T.MeshLambertMaterial({ color: 0x89cbed }),
      );
      glacier.position.set(x, y, z);
      map.add(glacier);
      plate(0xe1faff, h / 2 - 0.07, 0.14, 0.04);
      if (k === "icearch")
        for (const s of sides)
          sign(
            map,
            "SECTOR    A",
            0,
            y,
            z + s * (d / 2 + 0.08),
            3.15,
            0.67,
            s > 0 ? 0 : Math.PI,
            "#f2ffff",
            "#174562",
          );
      break;
    }
    case "drill": {
      plate(0x28455e, 0, h);
      for (let i = 0; i < 9; i++) {
        const dy = -2.72 + i * 0.64;
        plate(i % 3 === 0 ? copper : ivory, dy, 0.35, 0.025);
        plate(aqua, dy - 0.21, 0.061, 0.03, true);
      }
      for (const a of sides)
        for (const s of sides) {
          box(map, copper, x + a * 1.22, y, z + s * 1.22, 0.2, h, 0.2);
          for (let i = 0; i < 4; i++) {
            box(
              map,
              steel,
              x + a * 1.328,
              0.85 + i * 1.6,
              z,
              0.044,
              0.142,
              2.82,
            ).rotation.x = (i % 2 ? 1 : -1) * 0.56;
            box(
              map,
              steel,
              x,
              0.85 + i * 1.6,
              z + s * 1.328,
              2.82,
              0.142,
              0.044,
            ).rotation.z = (i % 2 ? 1 : -1) * 0.56;
          }
        }
      plate(0xff7925, 3.06, 0.46, 0.06);
      plate(graphite, -2.9, 0.79, 0.07);
      face(z < 0 ? "ICE  /  01" : "ICE  /  02", 0, 2.06, 0.57);
      break;
    }
    default:
      return false;
  }
  return true;
}

// Masts are outside the perimeter. No visual obstacles across the playable lanes.
export function dockLights(map: T.Group) {
  for (const s of sides)
    for (const x of [-24, 0, 24]) {
      const z = s * 27;
      box(map, steel, x, 6, z, 0.57, 12, 0.56);
      box(map, graphite, x, 12, z, 6, 1.62, 0.6);
      for (let j = -3; j <= 3; j++)
        box(
          map,
          0xadf6ff,
          x + j * 0.79,
          12,
          z - 0.32 * s,
          0.58,
          1.13,
          0.045,
          true,
        );
      box(map, rose, x, 13, z, 0.23, 0.36, 0.23, true);
      for (const a of sides)
        box(map, steel, x + a, 11, z, 0.17, 2.92, 0.3).rotation.z = -a * 0.88;
    }
}
