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
