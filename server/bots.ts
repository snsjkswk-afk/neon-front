import { blocks, eye, trace, zones } from "../shared/world.ts";
// Walkable square cells with shared edge links. Restrict bots to the upper deck.
const mesh = new Map<number, any>();
for (let x = -32; x <= 32; x++)
  for (let z = -22; z <= 22; z++) {
    if (z >= 12 && z <= 18 && Math.abs(x) >= 8 && Math.abs(x) <= 22) continue;
    if (
      blocks.some(
        (b) =>
          b.y + b.h / 2 > 0 &&
          b.y - b.h / 2 < 2 &&
          Math.abs(x - b.x) < b.w / 2 + 0.48 &&
          Math.abs(z - b.z) < b.d / 2 + 0.48,
      )
    )
      continue;
    mesh.set(z * 100 + x, { x, z, links: [] });
  }
for (let [i, n] of mesh)
  n.links = [1, -1, 100, -100].map((d) => mesh.get(i + d)).filter(Boolean);
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
function route(p, x, z) {
  const src =
    mesh.get(Math.round(p.z) * 100 + Math.round(p.x)) ||
    [...mesh.values()].reduce((a, b) => (dist(p, a) < dist(p, b) ? a : b));
  const q = [src],
    prev = new Map([[src, null]]);
  for (let n of q) {
    if (Math.hypot(n.x - x, n.z - z) < 1.3) {
      let path = [];
      while (n !== src) {
        path.push(n);
        n = prev.get(n);
      }
      return path;
    }
    for (let next of n.links)
      if (!prev.has(next)) {
        prev.set(next, n);
        q.push(next);
      }
  }
  return [];
}
export function think(r, p) {
  const level = r.difficulty,
    u = p.u;
  if ((r.ticks + p.seed) % 6 === 0) {
    let candidate = null,
      best = 31;
    for (let q of r.ps) {
      if (q === p || q.dead || q.off || (q.team === p.team && r.mode !== "FFA"))
        continue;
      const d = dist(p, q);
      if (d >= best || d < 0.05) continue;
      const dy = eye(q) - 0.42 - eye(p),
        len = Math.hypot(d, dy);
      if (
        trace(p, [(q.x - p.x) / len, dy / len, (q.z - p.z) / len], r.ps).hit ===
        q
      ) {
        candidate = q;
        best = d;
      }
    }
    if (candidate !== p.target) {
      p.target = candidate;
      p.react = r.ticks + [18, 11, 5][level];
    }
  }
  if (!p.path.length || r.ticks % 150 === p.seed || p.stuck > 12) {
    let [x, z] = zones[(p.seed + Math.floor(r.ticks / 360)) % 3];
    if (r.mode !== "ZONE" && Math.random() < 0.5) {
      x = (Math.random() - 0.5) * 44;
      z = Math.random() * 20 - 13;
    }
    p.path = route(p, x, z);
    p.stuck = 0;
  }
  let n = p.path.at(-1);
  if (n && dist(p, n) < 0.24) {
    p.path.pop();
    n = p.path.at(-1);
  }
  const walk = n ? Math.atan2(n.x - p.x, p.z - n.z) : p.a;
  let q = p.target;
  u.fire = false;
  u.a = walk;
  u.b = 0;
  if (q && !q.dead && !q.off) {
    const error = [0.095, 0.047, 0.023][level];
    u.a =
      Math.atan2(q.x - p.x, p.z - q.z) +
      error * Math.sin(p.seed + r.ticks * 0.3);
    u.b =
      Math.atan2(eye(q) - eye(p) - 0.42, dist(p, q)) +
      error * Math.cos(r.ticks * 0.25);
    u.fire = r.ticks >= p.react;
  }
  const speed = n ? (u.fire ? 0.43 : 0.85) : 0;
  u.f = speed * Math.cos(walk - u.a);
  u.r = speed * Math.sin(walk - u.a);
  p.stuck = p.x === p.lx && p.z === p.lz ? p.stuck + 1 : 0;
  p.lx = p.x;
  p.lz = p.z;
}
