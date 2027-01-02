import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Block } from "../../shared/world.ts";
import { portLight } from "./portLight.ts";

// Coordinates match the 68 x 48 m deck. Keep the halo centres and the
// reflected light in one plan, including when the layout is edited.
export function lamps(blocks: Block[]) {
  const plan: {
    x: number;
    y: number;
    z: number;
    color: number;
    radius: number;
  }[] = [];
  function put(x: number, y: number, z: number, color: number, radius: number) {
    plan.push({ x, y, z, color, radius });
  }
  for (const { x, z, w, h, d, k } of blocks) {
    if (k === "store") {
      const color = x * z > 0 ? 0xff328c : 0x20dfff;
      for (const side of [-1, 1]) {
        for (const i of [-1, 0, 1]) {
          put(
            x + i * w * 0.32,
            h * 0.76 - 0.15,
            z + side * (d / 2 + 0.17),
            color,
            2.5,
          );
          put(
            x + side * (w / 2 + 0.17),
            h * 0.76 - 0.15,
            z + i * d * 0.32,
            color,
            2.5,
          );
        }
      }
    } else if (k === "canopy" && x) {
      for (const i of [-1, 0, 1])
        for (const j of [-1, 0, 1])
          put(x + w * 0.29 * i, 4.09, z + j * d * 0.32, 0x97ecff, 3.4);
      for (const side of [-1, 1])
        for (const jamb of [-1, 1])
          put(x + side * 6, 2.54, jamb * 2.44, 0xff8629, 2.65);
    } else if (k === "cell") {
      put(x, h * 0.1 + 0.19, z, 0xff7422, 3.5);
    } else if (k === "hull") {
      for (let i = -5; i <= 5; i += 2)
        put(x + i, 0.24, z - Math.sign(z) * (d / 2 + 0.2), 0x12caff, 2.7);
    } else if (k === "bollard" || k === "dockwall") {
      put(x, 1.5, z, 0xff872b, 3.3);
    } else if (k === "tower") {
      put(x, 2.45, z, 0x8464ff, 4.7);
    }
  }
  return plan;
}

// All lamps share a single additive pass. Depth testing hides the glow
// behind cover and player silhouettes.
export function halos(root: T.Group, sources: ReturnType<typeof lamps>) {
  if (!sources.length) return;
  const geo = new T.BufferGeometry(),
    points = [],
    tint = [],
    size = [];
  for (const { x, y, z, color, radius } of sources) {
    points.push(x, y, z);
    tint.push(...new T.Color(color).toArray());
    size.push(radius);
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("tint", new T.Float32BufferAttribute(tint, 3));
  geo.setAttribute("diameter", new T.Float32BufferAttribute(size, 1));
  const height = { value: 1 };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { height },
    vertexShader: `
      attribute vec3 tint;
      attribute float diameter;
      uniform float height;
      varying vec3 c;
      void main() {
        vec4 v=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(height*projectionMatrix[1][1]*diameter/max(1.,-v.z),1.,200.);
        c=tint*smoothstep(.65,2.,-v.z);
      }`,
    fragmentShader: `
      varying vec3 c;
      void main() {
        vec2 d=gl_PointCoord-.5;
        float s=max(0.,1.-4.*dot(d,d));
        gl_FragColor=vec4(c,.21*s*s*s+.35*pow(s,23.));
      }`,
  });
  const lights = new T.Points(geo, material);
  lights.onBeforeRender = (renderer) => {
    height.value =
      (renderer.getRenderTarget()?.height ?? renderer.domElement.height) * 0.42;
  };
  root.add(lights);
}

// Thin mist under the perimeter floodlights. Clip it against the depth of the
// actual scene and fade to zero before it reaches either fighting lane.
function dockMist(map: T.Group) {
  const cones = [];
  for (const side of [-1, 1])
    for (const x of [-24, 0, 24]) {
      const cone = new T.CylinderGeometry(1.3, 5.3, 17.8, 20, 1, true);
      cone.rotateX(side * 0.765);
      cone.translate(x, 5.48, side * 20.37);
      cones.push(cone);
    }
  const time = { value: 0 };
  const mist = new T.Mesh(
    mergeGeometries(cones),
    new T.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.BackSide,
      vertexShader: `
      varying vec2 st;
      varying vec3 point;
      varying float facing;
      void main() {
        st = uv; point = position;
        facing = dot(normal,normalize(cameraPosition-position));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 st;
      varying vec3 point;
      varying float facing;
      uniform float time;
      void main(){
        float fog = smoothstep(0.,.84,st.y)*(1.-smoothstep(.91,1.,st.y));
        float dust = .85 + .15*sin(point.x*1.4+sin(point.y*3.+time*.33)+time*.36);
        gl_FragColor=vec4(.43,.78,1.,fog*dust*.14*smoothstep(0.,.65,abs(facing)));
      }`,
    }),
  );
  map.add(mist);
  return (quality: number, t: number) => {
    mist.visible = quality > 0;
    time.value = t;
  };
}

export function districtLight(
  renderer: T.WebGLRenderer,
  map: T.Group,
  blocks: Block[],
  wet: boolean,
) {
  const field = document.createElement("canvas");
  field.width = 544;
  field.height = 384;
  const ctx = field.getContext("2d")!;
  ctx.setTransform(8, 0, 0, 8, 272, 192);
  ctx.fillStyle = "black";
  ctx.fillRect(-34, -24, 68, 48);
  ctx.globalCompositeOperation = "lighter";
  const plan = lamps(blocks);
  for (const { x, z, color, radius } of plan) {
    const g = ctx.createRadialGradient(x, z, 0, x, z, radius);
    const rgb = "#" + color.toString(16).padStart(6, "0");
    g.addColorStop(0, rgb + (wet ? "ae" : "98"));
    g.addColorStop(0.24, rgb + (wet ? "54" : "62"));
    g.addColorStop(1, rgb + "00");
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, z - radius, radius * 2, radius * 2);
  }
  const texture = new T.CanvasTexture(field);
  texture.colorSpace = T.SRGBColorSpace;
  const lighting = portLight(renderer, texture, wet);
  // Only static batches directly under the map. Never change the material
  // shared with character rigs, vehicles or the lobby.
  for (const child of map.children) {
    if (
      !(child instanceof T.Mesh) ||
      !child.receiveShadow ||
      !(child.material instanceof T.MeshStandardMaterial)
    )
      continue;
    child.material = lighting.shade(child.material.clone());
    if (child.castShadow) {
      child.updateMatrix();
      lighting.add(child.geometry, child.matrix);
    }
  }
  const bulbs = plan.filter((p) => wet || p.y > 4);
  const mist = blocks.some((b) => b.k === "hull") ? dockMist(map) : null;
  if (mist) {
    for (const side of [-1, 1])
      for (const x of [-24, 0, 24]) {
        bulbs.push({ x, z: side * 26.58, y: 12, radius: 12, color: 0x99eaff });
      }
  }
  halos(map, bulbs);
  return (quality: number, t: number) => {
    lighting.update(quality);
    mist?.(quality, t);
  };
}

// One texture and draw call for all shop windows. Recess the interior
// behind the physical mullions and use clipped highlights on the glass.
export function shopWindows(map: T.Group, blocks: Block[]) {
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = 1024;
  const c = atlas.getContext("2d")!;
  const panels = [];
  for (const row of [0, 1]) {
    c.save();
    c.translate(0, row * 512);
    const neon = row ? "#ff72b6" : "#6cfff2";
    const wall = c.createLinearGradient(0, 0, 0, 512);
    wall.addColorStop(0, "#0c102d");
    wall.addColorStop(0.5, row ? "#ad3f80" : "#27688c");
    wall.addColorStop(1, "#121533");
    c.fillStyle = wall;
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 8; i++) {
      const x = i * 128;
      c.fillStyle = "#13132e";
      c.fillRect(x, 0, 7, 402);
      c.fillRect(x, 65, 128, 12);
      if (i === 3 || i === 4) continue;
      for (let j = 0; j < 3; j++) {
        const y = 188 + 60 * j;
        c.fillStyle = "#201e40";
        c.fillRect(x, y, 128, 10);
        c.fillStyle = neon;
        c.fillRect(x + 12, y, 104, 2);
        for (let a = 0; a < 5; a++) {
          const n = (a * 23 + j * 7 + i * 19) % 11;
          c.fillStyle = ["#231c3c", "#dda780", "#4e436b", "#7dd3ed"][n % 4];
          c.fillRect(x + 18 + a * 20, y - 16 - n * 2, 14, 16 + n * 2);
        }
      }
    }
    c.fillStyle = "#17142c";
    c.fillRect(0, 356, 1024, 156);
    c.fillStyle = neon;
    c.fillRect(0, 362, 1024, 6);
    c.font = "bold 46px Arial";
    c.textAlign = "center";
    c.fillText(row ? "MIRAI" : "K A I", 512, 240);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = "#0e1028";
      c.fillRect(32 + i * 256, 392, 193, 76);
      c.fillStyle = "#35365a";
      for (let j = 0; j < 6; j++)
        c.fillRect(40 + i * 256, 400 + j * 11, 177, 4);
    }
    for (const x of [160, 336, 688, 864]) {
      c.fillStyle = "#10112b";
      c.fillRect(x, 0, 4, 95);
      c.beginPath();
      c.arc(x, 113, 26, Math.PI, 2 * Math.PI);
      c.fill();
      c.shadowColor = neon;
      c.shadowBlur = 21;
      c.fillStyle = "#ffe7b0";
      c.fillRect(x - 24, 113, 48, 7);
      c.shadowBlur = 0;
    }
    c.transform(1, 0, -0.45, 1, 0, 0);
    for (const x of [182, 430, 460, 976]) {
      c.fillStyle = "#c8eeff1c";
      c.fillRect(x, 0, x === 430 ? 13 : 85, 512);
    }
    c.restore();
  }
  for (const { k, x, z, w, h, d } of blocks) {
    if (k !== "store") continue;
    for (const s of [-1, 1])
      for (const alongX of [true, false]) {
        const geo = new T.PlaneGeometry((alongX ? w : d) - 0.18, h * 0.47);
        const uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++)
          uv.setY(i, 0.002 + (x * z > 0 ? 0 : 0.5) + 0.496 * uv.getY(i));
        geo.rotateY(alongX ? (s < 0 ? Math.PI : 0) : (s * Math.PI) / 2);
        geo.translate(
          x + (alongX ? 0 : s * (w / 2 + 0.018)),
          h / 2,
          z + (alongX ? s * (d / 2 + 0.018) : 0),
        );
        panels.push(geo);
      }
  }
  const texture = new T.CanvasTexture(atlas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  map.add(
    new T.Mesh(
      mergeGeometries(panels),
      new T.MeshBasicMaterial({ map: texture }),
    ),
  );
}
