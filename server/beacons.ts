import {
  beaconLifetime,
  floorTop,
  nearby,
  ray,
  returnWait,
} from "../shared/world.ts";

export function dropBeacon(r, victim) {
  const { x, z, team } = victim;
  let y = -Infinity;
  for (const b of nearby(r.map, x, z)) {
    if (Math.abs(x - b.x) > b.w / 2 || Math.abs(z - b.z) > b.d / 2) continue;
    const top = floorTop(b, x, z);
    if (top <= victim.y + 0.01) y = Math.max(y, top);
  }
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

export function beaconTarget(r, p) {
  let target = null,
    best = Infinity;
  for (const b of r.beacons) {
    if (r.map !== "日落" && Math.abs(p.y - b.y) > 1.1) continue;
    const d = Math.hypot(p.x - b.x, p.z - b.z, p.y - b.y);
    if (d > 28 || d > (b.until - r.ticks) / 6) continue;
    // Reserve two pursuit slots per team. A nearer bot can take over.
    let closer = 0;
    for (const q of r.ps) {
      if (q === p || q.dead || q.off || q.team !== p.team || q.beacon !== b)
        continue;
      const other = Math.hypot(q.x - b.x, q.z - b.z, q.y - b.y);
      if (other < d || (other === d && q.seed < p.seed)) closer++;
    }
    if (closer >= 2) continue;
    const cost = d + (b.team === p.team ? 3 : 0);
    if (cost < best) {
      best = cost;
      target = b;
    }
  }
  return target;
}
