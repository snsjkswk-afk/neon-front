import { portSize, sunset } from "../shared/sunset.ts";
import { floorTop } from "../shared/world.ts";

// Half-metre cells, with a separate node for each floor in the same column.
// Only intentional walking surfaces become destinations. Do not route through props.
type Node = { x: number; y: number; z: number; links: Node[] };
const key = (x: number, z: number) =>
  Math.round(x * 2) * 256 + Math.round(z * 2);
const columns = new Map<number, Node[]>();
const surfaces = new Set(["slab", "deck", "cellar", "step"]);
const cache = new Map<Node, Map<Node, Node>>();
function build() {
  if (columns.size) return;
  for (let x = 1 - portSize.x; x < portSize.x; x += 0.5) {
    const row = sunset.filter((b) => Math.abs(b.x - x) < b.w / 2 + 0.38);
    for (let z = 1 - portSize.z; z < portSize.z; z += 0.5) {
      const stack = row.filter((b) => Math.abs(b.z - z) < b.d / 2 + 0.38);
      const nodes: Node[] = [];
      for (const floor of stack) {
        if (!surfaces.has(floor.k)) continue;
        if (
          Math.abs(floor.x - x) >= floor.w / 2 + 0.34 ||
          Math.abs(floor.z - z) >= floor.d / 2 + 0.34
        )
          continue;
        const y = floorTop(floor, x, z);
        if (
          stack.some(
            (b) => floorTop(b, x, z) > y + 0.001 && b.y - b.h / 2 < y + 1.86,
          )
        )
          continue;
        if (!nodes.some((n) => n.y === y)) nodes.push({ x, y, z, links: [] });
      }
      if (nodes.length) columns.set(key(x, z), nodes);
    }
  }
  for (const [k, nodes] of columns)
    for (const n of nodes) {
      const next = (offset: number) =>
        columns.get(k + offset)?.find((q) => Math.abs(q.y - n.y) < 0.225);
      for (const d of [256, -256, 1, -1]) {
        const q = next(d);
        if (q) n.links.push(q);
      }
      for (const x of [-256, 256])
        for (const z of [-1, 1]) {
          const q = next(x + z);
          if (q && next(x) && next(z) && q.y === n.y) n.links.push(q);
        }
    }
}
export function portCell(x: number, z: number, y = 0) {
  build();
  let best: Node | undefined,
    score = Infinity;
  const k = key(x, z);
  for (let r = 0; r <= 16; r++) {
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const col = columns.get(k + i * 256 + j);
        if (!col) continue;
        for (const n of col) {
          const d = (n.x - x) ** 2 + (n.z - z) ** 2 + 3 * (n.y - y) ** 2;
          if (d < score) {
            score = d;
            best = n;
          }
        }
      }
    if (score < (r * 0.5 + 0.24) ** 2) break;
  }
  return best;
}
// Reverse breadth-first fields are shared by the squad. Grow a field only
// until the start is reached, and resume it if another bot starts further out.
const pending = new Map<Node, { queue: Node[]; cursor: number }>();
export function portRoute(p, x: number, z: number, y = 0) {
  const start = portCell(p.x, p.z, p.y),
    goal = portCell(x, z, y);
  if (!start || !goal || start === goal) return [];
  if (!cache.has(goal)) {
    if (cache.size >= 24) {
      const first = cache.keys().next().value!;
      cache.delete(first);
      pending.delete(first);
    }
    cache.set(goal, new Map([[goal, goal]]));
    pending.set(goal, { queue: [goal], cursor: 0 });
  }
  const next = cache.get(goal)!,
    field = pending.get(goal)!;
  while (!next.has(start) && field.cursor < field.queue.length) {
    const q = field.queue[field.cursor++];
    for (const n of q.links)
      if (!next.has(n)) {
        field.queue.push(n);
        next.set(n, q);
      }
  }
  if (!next.has(start)) return [];
  const path: Node[] = [];
  for (let n = start; n !== goal;) {
    n = next.get(n)!;
    path.push(n);
  }
  return path.reverse();
}
