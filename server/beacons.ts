import {
  beaconLifetime,
  floorTop,
  nearby,
  ray,
  returnWait,
} from "../shared/world.ts";

// Ground contact uses the whole player footprint. A point directly below
// the centre can be on another floor when a player stands near an edge.
function landingHeight(map, victim) {
  if (victim.ground) return victim.y;
  const { x, z } = victim;
  let y = -Infinity;
  for (const b of nearby(map, x, z)) {
    if (Math.abs(x - b.x) > b.w / 2 || Math.abs(z - b.z) > b.d / 2) continue;
    const top = floorTop(b, x, z);
    if (top <= victim.y + 0.01) y = Math.max(y, top);
  }
  return y;
}

export function dropBeacon(r, victim) {
  const { x, z, team } = victim;
  const y = landingHeight(r.map, victim);
  if (!Number.isFinite(y)) return;
  r.beacons.push({ x, y, z, team, until: r.ticks + beaconLifetime });
}

export function collectBeacons(r) {
  const list = r.beacons;
  let kept = 0;
  for (const b of list) {
    if (r.ticks >= b.until) continue;
    let winner = null,
      best = 1.6 ** 2,
      tied = false;
    for (const p of r.ps) {
      if (p.dead || p.off || Math.abs(p.y - b.y) > 1.1) continue;
      if (p.team === b.team && returnWait(b, r.ticks)) continue;
      const dx = b.x - p.x,
        dy = b.y - p.y,
        dz = b.z - p.z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d > best) continue;
      // Full displacement makes ray parameter 1 the beacon position.
      const delta = [dx, dy, dz];
      if (
        nearby(r.map, p.x, p.z).some(
          (block) => ray(p.x, p.y + 0.85, p.z, delta, block) < 1,
        )
      )
        continue;
      if (winner && best === d) {
        if (winner.team !== p.team) tied = true;
        continue;
      }
      best = d;
      winner = p;
      tied = false;
    }
    if (!winner || tied) {
      list[kept++] = b;
      continue;
    }
    const captured = winner.team !== b.team;
    if (captured) r.scores[winner.team]++;
    const points = captured ? 75 : 35;
    winner.score += points;
    winner.objective += points;
    r.emit("collect", winner.id, captured, points, b.x, b.y, b.z);
  }
  list.length = kept;
}

// Match the entire squad before anyone changes routes. A bot gets one
// assignment, and each team has two slots per beacon.
export function assignBeacons(r) {
  const assignments = new Map();
  for (const team of [0, 1]) {
    const candidates = [];
    const call = r.calls[team];
    for (const p of r.ps) {
      if (!p.bot || p.dead || p.off || p.team !== team) continue;
      if (call && call.until > r.ticks && call.followers.includes(p.id))
        continue;
      for (const b of r.beacons) {
        if (b.until <= r.ticks) continue;
        if (r.map !== "日落" && Math.abs(p.y - b.y) > 1.1) continue;
        const d = Math.hypot(p.x - b.x, p.z - b.z, p.y - b.y);
        if (d > 28 || d > (b.until - r.ticks) / 6) continue;
        candidates.push({ p, b, cost: d + (b.team === team ? 3 : 0) });
      }
    }
    candidates.sort((a, b) => a.cost - b.cost || a.p.seed - b.p.seed);
    const used = new Map();
    for (const { p, b } of candidates) {
      const count = used.get(b) ?? 0;
      if (count >= 2 || assignments.has(p)) continue;
      assignments.set(p, b);
      used.set(b, count + 1);
    }
  }
  return assignments;
}
