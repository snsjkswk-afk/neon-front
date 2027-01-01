import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeParts } from "./geometryBatch.ts";
import armor from "./armor.json" with { type: "json" };

// Normalized Blender meshes, converted to Y up and -Z forward at export.
const profiles = new Map(
  Object.entries(armor).map(([name, { v, i }]) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setAttribute(
      "uv",
      new T.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2),
    );
    g.setIndex(i);
    g.computeVertexNormals();
    return [name, g] as const;
  }),
);
export function forged(
  profile: keyof typeof armor,
  parent,
  color,
  x,
  y,
  z,
  w,
  h,
  d,
  lit = false,
) {
  const part = box(parent, color, x, y, z, w, h, d, lit);
  part.geometry = profiles.get(profile)!;
  return part;
}
const cube = new T.BoxGeometry(),
  flat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.49,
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
    const parts = [];
    for (const m of o.children) {
      // The vertex-colour batches cannot preserve signage or glass.
      if (
        !m.isMesh ||
        m.material.map ||
        m.material.transparent ||
        !!m.material.isMeshBasicMaterial !== luminous
      )
        continue;
      parts.push(m);
    }
    if (!parts.length) continue;
    const mesh = new T.Mesh(mergeParts(parts), luminous ? lit : flat);
    for (const part of parts) o.remove(part);
    mesh.receiveShadow = mesh.castShadow = !luminous;
    o.add(mesh);
  }
  return o;
}
