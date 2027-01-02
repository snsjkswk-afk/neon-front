import {
  forward,
  rallyLifetime,
  rallyCooldown,
  layout,
  eye,
  trace,
  zonesFor,
  hotspot,
} from "../shared/world.ts";
import { portCell, portRoute } from "./portNav.ts";
import { lookout, portZones } from "../shared/sunset.ts";
// Walkable square cells with shared edge links. Restrict bots to the upper deck.
const meshes = new Map();
function navigation(p) {
  const blocks = layout(p.map);
  if (meshes.has(blocks)) return meshes.get(blocks);
  const mesh = new Map<number, any>();
  const trench = blocks.some((b) => b.k === "tunnel");
  for (let x = -32; x <= 32; x++)
    for (let z = -22; z <= 22; z++) {
      if (trench && z >= 12 && z <= 18 && Math.abs(x) >= 8 && Math.abs(x) <= 22)
        continue;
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
  meshes.set(blocks, mesh);
  return mesh;
}
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
function route(p, x, z, clearExit = false) {
  const mesh = navigation(p);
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
    for (let next of n.links) {
      // A patrol across the street should cross beyond the spawn sightline.
      // Otherwise the shortest route can turn back into the lane just cleared.
      if (clearExit && next.z === 0 && Math.abs(next.x) > 19) continue;
      if (!prev.has(next)) {
        prev.set(next, n);
        q.push(next);
      }
    }
  }
  return [];
}
// Select a navigable point on the upper deck, even when looking at a wall.
export function rally(r, p) {
  if (
    r.phase !== "play" ||
    r.mode === "FFA" ||
    r.ticks < 0 ||
    p.dead ||
    p.off ||
    (r.calls[p.team]?.until ?? 0) > r.ticks + rallyLifetime - rallyCooldown
  )
    return;
  const dir = forward(p.u.a, p.u.b);
  const range = Math.min(18, trace(p, dir, []).dist);
  const goal = { x: p.x + dir[0] * range, z: p.z + dir[2] * range };
  const port = r.map === "日落";
  const mesh = port ? null : navigation(p);
  let cell = port ? portCell(goal.x,goal.z,eye(p)+dir[1]*range-1.35) : null,
    best = Infinity;
  for (const n of mesh?.values() ?? []) {
    const d = dist(goal, n);
    if (d < best) {
      cell = n;
      best = d;
    }
  }
  if (!cell) return;
  const followers = r.ps
    .filter((q) => q.bot && q.team === p.team && !q.dead && !q.off)
    .sort((a, b) => dist(a, cell) - dist(b, cell))
    .slice(0, 2)
    .map((q) => q.id);
  return (r.calls[p.team] = {
    x: cell.x,
    y: cell.y ?? 0,
    z: cell.z,
    until: r.ticks + rallyLifetime,
    followers,
    by: p.id,
  });
}
// Split departures around the spawn houses. Use the actual spawn row
// (including backfills), keeping the middle free until normal routing resumes.
function departure(p) {
  if (p.map === "日落") {
    if (p.safe === 60) {
      const side = Math.sign(p.z) || (Math.abs(p.x) > 39 ? -1 : 1);
      p.exitLane = side * (5.4 + (p.seed % 3) * .7);
    }
    if (!p.safe || Math.abs(p.z) > 5 || Math.abs(p.x) < 33) p.exitLane = 0;
    return p.exitLane ? { x: Math.sign(p.x) * 32.9, z: p.exitLane } : null;
  }
  if (p.safe === 60) {
    const rear = Math.abs(p.x) > 29;
    p.exitLane = p.z === 0 ? (rear ? -1.65 : 1.65)
      : Math.sign(p.z) * (Math.abs(p.z) > 3 ? 4.4 : 2.5) * (rear ? 1.35 : 1);
  }
  if (!p.safe || Math.abs(p.x) <= 23.9) p.exitLane = 0;
  if (!p.exitLane) return null;
  const limit = Math.abs(p.x) > 26 ? 4.1 : 6;
  return {
    x: Math.sign(p.x) * 23.6,
    z: Math.max(-limit, Math.min(limit, p.exitLane)),
  };
}
// Keep one route per squad slot for a full approach. A patrol switches ends
// only after the squad has had time to reach the raised and underground paths.
function portPatrol(p, ticks) {
  const wave = Math.floor(ticks / 540);
  const side = p.team ? 1 : -1;
  const role = (p.seed + wave) % 8;
  switch (role) {
    case 0:
      return lookout[p.team];
    case 1:
      return [-side * 7, -3.2, 15];
    case 2:
      return wave % 2 ? [15, 3.6, 11] : lookout[2];
    case 3:
      return [side * 8.5, 0, -19];
    case 4:
      return side < 0 ? [-11, 0.18, 28] : [6.5, 0, 23];
    default: {
      const [x, z] = portZones[role - 5];
      return [x, 0, z];
    }
  }
}
export function think(r, p, beacon = null) {
  if (r.mode === "TRAIN") {
    p.u.fire = false;
    return;
  }
  const level = r.difficulty ?? 1,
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
      p.react = r.ticks + [17, 10, 6, 3][level] + Math.floor(Math.random() * 5);
    }
  }
  const call = r.calls[p.team];
  const order =
    call && call.until > r.ticks && call.followers.includes(p.id) ? call : null;
  const hot = r.mode === "HOT" ? hotspot(r.ticks).index : -1;
  const port = r.map === "日落";
  const zones = zonesFor(r.map);
  const looseCore = r.mode === "CORE" && !r.object.holder;
  if (beacon) p.exitLane = 0;
  const exit = r.mode === "TDM" || (r.beacons && !beacon) ? departure(p) : null;
  if (order) p.exitLane = 0;
  let n = order ? null : exit;
  if (!n && (
    p.looseCore !== looseCore ||
    p.beacon !== beacon ||
    (r.object && (r.ticks + p.seed) % 39 === 0) ||
    p.order !== order ||
    p.lastHot !== hot ||
    (!p.path.length && r.ticks >= (p.retryAt ?? 0)) ||
    r.ticks % 150 === p.seed ||
    p.stuck > 12
  )) {
    p.order = order;
    p.beacon = beacon;
    p.looseCore = looseCore;
    p.lastHot = hot;
    p.retryAt = r.ticks + 30;
    let [x, z] = zones[(p.seed + Math.floor(r.ticks / 360)) % 3];
    let y = 0;
    if (order) {
      y = order.y;
      x = order.x;
      z = order.z;
    } else if (beacon) {
      ({ x, y, z } = beacon);
    } else if (looseCore) {
      // Formation offsets plus route tolerance can exceed the pickup radius.
      x = r.object.x;
      z = r.object.z;
    } else if (r.object) {
      y = r.object.y ?? 0;
      const spacing = [0.45, 1.2, 2.1][p.seed % 3];
      x = r.object.x + Math.cos(p.seed * 2.4) * spacing;
      z = r.object.z + Math.sin(p.seed * 2.4) * spacing;
    } else if (hot >= 0 || r.mode === "ZONE") {
      if (hot >= 0) [x, z] = zones[hot];
      const angle = p.seed * 2.4;
      x += 1.95 * Math.cos(angle);
      z += 1.95 * Math.sin(angle);
    } else if (port) {
      [x, y, z] = portPatrol(p, r.ticks);
    } else if (Math.random() < 0.5) {
      x = (Math.random() - 0.5) * 44;
      z = Math.random() * 20 - 13;
    }
    // All three grid maps share the same two bunker exits. An explicit
    // rally order can still send a bot through the middle.
    const clearExit = r.mode === "TDM" && p.safe > 0 && !order;
    p.path = port ? portRoute(p, x, z, y) : route(p, x, z, clearExit);
    p.stuck = 0;
  }
  n ??= p.path.at(-1);
  if (n && dist(p, n) < 0.24) {
    p.path.pop();
    n = p.path.at(-1);
  }
  // Once on a balcony or at an entrance, watch the approach into town.
  const watch = port && !order && !n && !r.object && hot < 0 && r.mode !== "ZONE";
  const walk = n
    ? Math.atan2(n.x - p.x, p.z - n.z)
    : watch
      ? Math.atan2(-p.x, p.z)
      : p.a;
  let q = p.target;
  u.fire = false;
  u.a = walk;
  u.b = 0;
  if (q && !q.dead && !q.off) {
    const dx = q.x - p.x,
      dz = q.z - p.z,
      dy = eye(q) - 0.42 - eye(p),
      d = Math.hypot(dx, dy, dz) || 1;
    if (trace(p, [dx / d, dy / d, dz / d], r.ps).hit !== q) q = p.target = null;
  }
  if (q && !q.dead && !q.off) {
    const error = [0.095, 0.047, 0.023, 0.016][level];
    u.a =
      Math.atan2(q.x - p.x, p.z - q.z) +
      error * Math.sin(p.seed + r.ticks * 0.3);
    u.b =
      Math.atan2(eye(q) - eye(p) - 0.42, dist(p, q)) +
      error * Math.cos(r.ticks * 0.25);
    u.fire = r.ticks >= p.react;
  }
  u.run = !!n && !u.fire && (!!beacon || (port && (looseCore || Math.abs(p.x) > 25)));
  const speed = n ? (u.fire ? [0.32, 0.51, 0.64][p.seed % 3] : 0.85) : 0;
  u.f = speed * Math.cos(walk - u.a);
  u.r = speed * Math.sin(walk - u.a);
  // Bound separation so nearby players cannot completely block a route.
  let dx = 0,
    dz = 0;
  for (const other of r.ps) {
    if (other === p || other.dead || other.off || Math.abs(other.y - p.y) > 1.5)
      continue;
    const d = dist(p, other);
    if (
      r.mode === "TDM" && !other.bot && other.team === p.team &&
      Math.abs(p.x) > 19 && d < 8
    ) {
      // Yield sideways in a teammate's sightline without reversing the route.
      const sx = Math.sin(other.a), cz = Math.cos(other.a);
      const x = p.x - other.x, z = p.z - other.z;
      const lateral = x * cz + z * sx;
      if (x * sx - z * cz > 0 && Math.abs(lateral) < 1.45) {
        const push = (Math.sign(lateral) || Math.sign(p.exitLane || 1)) *
          (1.45 - Math.abs(lateral)) * 0.75;
        dx += cz * push;
        dz += sx * push;
      }
    }
    const spread = r.mode === "TDM" && other.team === p.team && Math.abs(p.x) > 19;
    const radius = spread ? 2.1 : 1.65;
    if (d >= radius) continue;
    const weight = (radius - d) * (spread || !other.bot ? 0.85 : 0.55);
    dx += weight * (d ? (p.x - other.x) / d : Math.cos(p.seed));
    dz += weight * (d ? (p.z - other.z) / d : Math.sin(p.seed));
  }
  // On narrow stairs prioritize the path after a stalled step.
  const steering = port && !exit ? (p.stuck > 4 ? 0.1 : 0.48) : 0.85;
  const scale = Math.max(
    1,
    Math.hypot(dx, dz) / (speed ? speed * steering : 0.45),
  );
  u.f += (dx * Math.sin(u.a) - dz * Math.cos(u.a)) / scale;
  u.r += (dx * Math.cos(u.a) + dz * Math.sin(u.a)) / scale;
  const stopped = port
    ? n && Math.hypot(p.x - p.lx, p.z - p.lz) < 0.019
    : p.x === p.lx && p.z === p.lz;
  p.stuck = stopped ? p.stuck + 1 : 0;
  p.lx = p.x;
  p.lz = p.z;
}
