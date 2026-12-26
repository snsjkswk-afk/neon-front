import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Block } from "../../shared/world.ts";

function painted(
  width: number,
  height: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// All four sides of every freight unit share a single atlas and one draw.
export function freight(
  map: T.Group,
  blocks: Block[],
  city: boolean,
  ice: boolean,
) {
  const panels: T.BufferGeometry[] = [];
  const colors = city
    ? ["#563f8f", "#933a77"]
    : ice
      ? ["#789cb0", "#b17539"]
      : ["#116589", "#b74829"];
  const tex = painted(1024, 1024, (c) => {
    for (let n = 0; n < 4; n++) {
      c.save();
      c.translate((n % 2) * 512, Math.floor(n / 2) * 512);
      const side = n >= 2;
      c.fillStyle = colors[n % 2];
      c.fillRect(0, 0, 512, 512);
      for (let i = 17; i < 500; i += side ? 31 : 63) {
        c.fillStyle = "#07172e4f";
        c.fillRect(i, 16, 12, 480);
        c.fillStyle = "#ffffff26";
        c.fillRect(i + 12, 16, 3, 480);
      }
      const shade = c.createLinearGradient(0, 0, 0, 512);
      shade.addColorStop(0, "#001229a6");
      shade.addColorStop(0.16, "#ffffff10");
      shade.addColorStop(0.65, "#0c203111");
      shade.addColorStop(1, "#061024bc");
      c.fillStyle = shade;
      c.fillRect(0, 0, 512, 512);
      c.strokeStyle = "#0a192c";
      c.lineWidth = 12;
      c.strokeRect(10, 10, 492, 492);
      c.strokeStyle = "#bbdbf599";
      c.lineWidth = 2;
      c.strokeRect(19, 22, 474, 468);
      for (const x of side ? [41, 471] : [51, 229, 281, 461]) {
        c.fillStyle = "#102338";
        c.fillRect(x - 8, 18, 16, 476);
        c.fillStyle = "#8096a5";
        c.fillRect(x - 3, 21, 6, 470);
        for (const y of [49, 370, 441]) {
          c.fillStyle = "#142436";
          c.fillRect(x - 13, y, 26, 25);
          c.fillStyle = "#aac3cb";
          c.fillRect(x - 10, y + 3, 20, 4);
        }
      }
      c.fillStyle = "#0f2236";
      c.fillRect(72, 116, side ? 275 : 136, side ? 154 : 147);
      c.fillStyle = "#edf8f8";
      c.font = "italic 900 113px Arial";
      c.fillText("0" + ((n % 2) + 1), 81, 228, 118);
      if (side) {
        c.font = "900 31px Arial";
        c.fillText("N F  / /", 215, 168);
        c.font = "bold 15px monospace";
        c.fillText(ice ? "POLAR" : city ? "SKYLINE" : "TRANSIT", 216, 210);
      }
      c.fillStyle = "#ffb439";
      c.fillRect(72, 275, 134, 14);
      c.fillStyle = "#d8e4e9";
      c.fillRect(320, 326, 112, 53);
      c.fillStyle = "#132339";
      for (let i = 0; i < 21; i++)
        c.fillRect(325 + 4.9 * i, 334, ((i * 7) % 4) + 1, 29);
      c.font = "bold 16px monospace";
      c.fillStyle = "#eefaff";
      c.fillText("NF   /  74-02", 317, 313);
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(80 + i * 24, 409);
        c.lineTo(94 + i * 24, 409);
        c.lineTo(79 + i * 24, 444);
        c.lineTo(65 + i * 24, 444);
        c.fill();
      }
      c.restore();
    }
  });
  for (const { x, y, z, w, h, d, k } of blocks) {
    if (k !== "cargo" && k !== "crate") continue;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        span = i % 2 ? d : w,
        depth = i % 2 ? w : d;
      const geo = new T.PlaneGeometry(span - 0.12, h - 0.31),
        uv = geo.attributes.uv;
      for (let j = 0; j < 4; j++)
        uv.setXY(
          j,
          (Number(x > 0) + 0.002 + 0.996 * uv.getX(j)) / 2,
          (Number(span <= depth) + 0.002 + 0.996 * uv.getY(j)) / 2,
        );
      geo.rotateY(a);
      geo.translate(
        x + Math.sin(a) * (depth / 2 + 0.009),
        y,
        z + Math.cos(a) * (depth / 2 + 0.009),
      );
      panels.push(geo);
    }
  }
  if (panels.length) {
    const mesh = new T.Mesh(
      mergeGeometries(panels),
      new T.MeshStandardMaterial({ map: tex, roughness: 0.63 }),
    );
    mesh.receiveShadow = true;
    map.add(mesh);
  }
}

// A lit window grid on the actual tower faces replaces stacks of thin boxes.
export function skyline(parent: T.Group, towers: T.BoxGeometry[]) {
  const tex = painted(512, 1024, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 1024);
    sky.addColorStop(0, "#526682");
    sky.addColorStop(0.48, "#283850");
    sky.addColorStop(1, "#18253d");
    c.fillStyle = sky;
    c.fillRect(0, 0, 512, 1024);
    for (let j = 0; j < 40; j++) {
      c.fillStyle = "#0f1d348c";
      c.fillRect(0, j * 26, 512, 5);
      for (let i = 0; i < 14; i++) {
        const seed = Math.abs(Math.sin(i * 77 + j * 421) * 15371) % 1;
        c.fillStyle =
          seed < 0.08
            ? "#ffe1ab"
            : seed < 0.19
              ? "#8ad8ff"
              : seed < 0.4
                ? "#4c6786"
                : "#15264199";
        c.fillRect(i * 36 + 4, j * 26 + 6, 29, 13);
      }
    }
    for (const x of [0, 144, 362, 498]) {
      c.fillStyle = "#112238";
      c.fillRect(x, 0, 14, 1024);
    }
    c.fillStyle = "#95ecff";
    c.fillRect(12, 0, 6, 737);
    c.fillStyle = "#17263c";
    c.fillRect(0, 0, 512, 59);
    c.fillStyle = "#a8d7ed";
    c.fillRect(0, 56, 512, 4);
  });
  parent.add(
    new T.Mesh(
      mergeGeometries(towers),
      new T.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0x839fc7,
        roughness: 0.45,
      }),
    ),
  );
}
