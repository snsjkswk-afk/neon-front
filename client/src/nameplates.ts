import { ray, type Block } from "../../shared/world.ts";

export const characterNames = ["霜降", "赤潮", "暮影"];

type Point = { x: number; y: number; z: number };
export function visibleBody(eye: Point, body: Point, walls: Block[]) {
  // The segment ends at t = 1. Weapon range must not limit identification.
  const delta = [body.x - eye.x, body.y - eye.y, body.z - eye.z];
  return !walls.some((wall) => ray(eye.x, eye.y, eye.z, delta, wall) < 1);
}

type Slot = { x: number; y: number };
// Reserve room for the largest plate (76 × 43) without measuring DOM nodes
// during rendering. Keep the pin over the player even if the text moves.
export function plateSlot(x: number, y: number, width: number, used: Slot[]) {
  const center = Math.max(40, Math.min(width - 40, x));
  const bottom = Math.max(45, y - 15);
  for (let row = bottom; row >= 45; row -= 47) {
    const nearby = used.filter((p) => Math.abs(row - p.y) < 47);
    let left = center;
    let right = center;
    for (const p of nearby.sort((a, b) => a.x - b.x))
      if (Math.abs(right - p.x) < 80) right = p.x + 80;
    for (const p of nearby.reverse())
      if (Math.abs(left - p.x) < 80) left = p.x - 80;
    const toLeft = left < 40 ? Infinity : center - left;
    const toRight = right > width - 40 ? Infinity : right - center;
    const shift = Math.min(toLeft, toRight);
    if (Number.isFinite(shift) && (shift <= 100 || row - 47 < 45))
      return { x: toLeft <= toRight ? left : right, y: row };
  }
  return { x: center, y: bottom };
}
