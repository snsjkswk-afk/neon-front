import { sunset } from "../../shared/sunset.ts";

type Point = { x: number; y: number; z: number };
type Bounds = { min: Point; max: Point };

// Use only solid rectangular faces. Never treat a group of walls with a
// doorway between them as one occluder, or use a prop's collision proxy.
const opaque = new Set([
  "slab",
  "cellar",
  "civic",
  "inn",
  "villa",
  "honey",
  "rose",
  "chapel",
  "tower",
  "plaster",
  "vintner",
  "warehouse",
  "fishery",
  "kiosk",
  "wall",
  "stone",
  "stepWall",
  "cafe",
  "wheelhouse",
  "deck",
  "boatbox",
  "cargo",
  "crate",
]);
const blockers = sunset
  .filter((b) => opaque.has(b.k))
  .map((b) => {
    // Use a vertical plane for shops and crates, even when wider than tall.
    const floor = b.k === "slab" || b.k === "cellar" || b.k === "deck";
    const a = floor ? "y" : b.w < b.d ? "x" : "z";
    const u = a === "x" ? "z" : "x";
    const v = a === "y" ? "z" : "y";
    const half = { x: b.w / 2, y: b.h / 2, z: b.d / 2 };
    return {
      a,
      u,
      v,
      plane: b[a],
      left: b[u] - half[u],
      right: b[u] + half[u],
      bottom: b[v] - half[v],
      top: b[v] + half[v],
    } as const;
  });

// The street slabs meet edge to edge at y=0, but their centres are at
// different heights. Use their shared top surface for the cellar test.
// Extend the covered interval only across touching slabs, never a stairwell.
const street = sunset
  .filter(
    (b) =>
      (b.k === "slab" || b.k === "cellar") && Math.abs(b.y + b.h / 2) < 0.0001,
  )
  .sort((a, b) => a.z - a.d / 2 - (b.z - b.d / 2));

function behindStreet(eye: Point, min: Point, max: Point) {
  const a = eye.y / (eye.y - min.y),
    b = eye.y / (eye.y - max.y);
  const near = Math.max(a, b),
    far = Math.min(a, b);
  const left = eye.x + (min.x - eye.x) * (min.x < eye.x ? near : far);
  const right = eye.x + (max.x - eye.x) * (max.x > eye.x ? near : far);
  let start = eye.z + (min.z - eye.z) * (min.z < eye.z ? near : far);
  const end = eye.z + (max.z - eye.z) * (max.z > eye.z ? near : far);
  for (const slab of street) {
    if (slab.z - slab.d / 2 > start) break;
    if (left <= slab.x - slab.w / 2 || right >= slab.x + slab.w / 2) continue;
    start = Math.max(start, slab.z + slab.d / 2);
    if (start > end) return true;
  }
  return false;
}

// Project both ends of the box onto a wall plane. A loose bound can only
// cause extra drawing. The complete projection must fit behind ONE wall.
function covered(
  origin: number,
  lo: number,
  hi: number,
  near: number,
  far: number,
  left: number,
  right: number,
) {
  return (
    origin + (lo - origin) * (lo < origin ? near : far) > left &&
    origin + (hi - origin) * (hi > origin ? near : far) < right
  );
}

export function obscured(eye: Point, { min, max }: Bounds) {
  if (
    ((eye.y > 0.01 && max.y < -0.01) || (eye.y < -0.01 && min.y > 0.01)) &&
    behindStreet(eye, min, max)
  )
    return true;
  for (const { a, u, v, plane, left, right, bottom, top } of blockers) {
    const offset = plane - eye[a];
    if (
      Math.abs(offset) < 0.001 ||
      (offset > 0 ? min[a] <= plane : max[a] >= plane)
    )
      continue;
    const near = offset / ((offset > 0 ? min[a] : max[a]) - eye[a]);
    const far = offset / ((offset > 0 ? max[a] : min[a]) - eye[a]);
    if (
      covered(eye[u], min[u], max[u], near, far, left, right) &&
      covered(eye[v], min[v], max[v], near, far, bottom, top)
    )
      return true;
  }
  return false;
}
