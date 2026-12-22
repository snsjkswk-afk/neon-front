import {
  move,
  forward,
  trace,
  eye,
  gear,
  zones,
  hotspot,
  dashCooldown,
} from "../shared/world.ts";
export const empty = () => ({ f: 0, r: 0, a: 0, b: 0, slot: 0 });
function spawnPoint(r, p, preferred, opening) {
  const side = p.team ? 1 : -1;
  let best,
    clearance = -1;
  // Roster changes can move a player's index while teammates stay in place.
  for (let offset = 0; offset < 8; offset++) {
    const slot = (preferred + offset) % 8;
    const x = side * (28.2 + (slot % 2) * 1.6);
    const z = [0, -2, 2, 3.7][slot >> 1];
    if (opening || r.mode === "TRAIN") return { x, z };
    let nearest = Infinity;
    for (const q of r.ps) {
      if (q === p || q.dead || q.off || q.y >= 1.86) continue;
      nearest = Math.min(nearest, Math.hypot(q.x - x, q.z - z));
    }
    if (!offset && nearest >= 1.2) return { x, z };
    if (nearest > clearance) {
      clearance = nearest;
      best = { x, z };
    }
  }
  return best;
}

export function spawn(r, p, reset = false, opening = false) {
  const s = p.team ? -1 : 1,
    i = r.ps.filter((q) => q.team === p.team).indexOf(p);
  if (reset)
    Object.assign(p, {
      kills: 0,
      deaths: 0,
      assists: 0,
      score: 0,
      damage: 0,
      best: 0,
      objective: 0,
    });
  Object.assign(p, {
    ...spawnPoint(r, p, i, opening),
    y: 0,
    v: 0,
    ground: true,
    low: false,
    a: (s * Math.PI) / 2,
    b: 0,
    u: { ...empty(), a: (s * Math.PI) / 2 },
    map: r.map,
    gravity: r.mode === "FUN" ? (r.gravity ?? 12) : 21,
    hp: 100,
    pace: 0,
    travel: 0,
    slide: 0,
    slideAngle: 0,
    slideWait: 0,
    dashQueued: false,
    jumpQueued: false,
    dashWait: 0,
    dashAngle: 0,
    recoverAt: 0,
    dead: 0,
    safe: 60,
    shield: 0,
    charge: 0,
    cool: 0,
    reload: 0,
    slot: 0,
    ammo: [gear[p.kit][3], 15, 1],
    streak: 0,
    helpers: {},
    path: [],
    retryAt: 0,
    lastHot: null,
    stuck: 0,
    target: null,
  });
  if (r.mode === "TRAIN" && p.bot)
    Object.assign(p, {
      x: [-21, -14, -8, 0, 9][i],
      z: [1.1, 2.4, -1.7, 0, 1.9][i],
      safe: 15,
    });
}
import { think } from "./bots.ts";
export function fill(r) {
  if (!r.ai) return;
  for (let team of [0, 1])
    while (
      r.ps.filter((p) => p.team === team).length <
      (r.mode === "TRAIN" ? (team ? 5 : 1) : 8)
    ) {
      let seed = 1;
      while (r.ps.some((p) => p.seed === seed)) seed++;
      const p = {
        team,
        seed,
        bot: true,
        id: "ai" + seed,
        skin: seed % 3,
        kit: seed % 4,
        name: [
          "凌光",
          "夜航",
          "潮汐",
          "猎户",
          "回声",
          "雨燕",
          "氦星",
          "白鲸",
          "北辰",
          "电波",
          "七海",
          "余烬",
          "弧光",
          "南风",
          "晨雾",
          "风铃",
        ][seed - 1],
      };
      r.ps.push(p);
      spawn(r, p, true);
    }
}
export function begin(r) {
  Object.assign(r, {
    matchId: crypto.randomUUID(),
    phase: "play",
    ticks: -90,
    scores: [0, 0],
    contested: false,
    zones: [-1, -1, -1],
    cap: [0, 0, 0],
    winner: null,
    object: ["CORE", "ESCORT"].includes(r.mode)
      ? { x: 0, z: 0, holder: null, team: -1 }
      : null,
    calls: [null, null],
    prev: {},
  });
  r.ps.forEach((p) => spawn(r, p, true, true));
  fill(r);
  r.lobby();
  sendState(r);
}
export function sendState(r, s = null) {
  const delta = {},
    all = !r.prev || s || r.ticks % 60 === 0 || r.phase === "end";
  for (const p of r.ps) {
    const nums = [p.x, p.y, p.z, p.a, p.b, p.v].map((v) => +v.toFixed(3));
    const pack = [
      ...nums,
      p.low ? 1 : 0,
      p.hp,
      p.dead,
      p.safe,
      p.shield,
      p.reload,
      p.slot,
      p.kit,
      p.ammo[p.slot],
      p.kills,
      p.deaths,
      p.assists,
      p.score,
      p.ping || 0,
      p.ground ? 1 : 0,
      p.ammo[2] ? 0 : Math.max(0, p.resetShield - r.ticks),
      p.charge,
      p.dashWait,
      p.dashAngle,
      Math.max(0, p.recoverAt - r.ticks),
      p.damage,
      p.best,
      p.objective,
      ...[p.slide, p.slideWait, p.slideAngle, p.pace, p.travel].map(
        (n) => +n.toFixed(3),
      ),
    ];
    const snapshot = String(pack);
    if (all || snapshot !== r.prev[p.id]) delta[p.id] = pack;
    if (!s) r.prev[p.id] = snapshot;
  }
  (s || r).emit("frame", {
    t: r.ticks,
    d: delta,
    s: r.scores,
    z: r.zones,
    object: r.object,
    contested: r.contested,
    c: r.cap,
    w: r.winner,
    rate: r.rate,
  });
}
function pulse(r, p, id) {
  const g = gear[id];
  p.cool = Math.ceil(g[4] * 30);
  p.ammo[p.slot]--;
  if (id === 5) {
    p.shield = 90;
    r.emit("fx", p.id, id, []);
    return;
  }
  p.safe = 0;
  const rays = [];
  for (let i = 0; i < (id === 3 ? 8 : 1); i++) {
    const dir = forward(
      p.a + (i ? Math.sin(i * 2.7) * 0.075 : 0),
      p.b + (i ? Math.cos(i * 2.7) * 0.075 : 0),
    );
    const { hit: q, dist } = trace(p, dir, r.ps);
    let valid =
      q && !q.safe && !q.shield && (q.team !== p.team || r.mode === "FFA");
    rays.push([
      p.x + dir[0] * dist,
      eye(p) + dir[1] * dist,
      p.z + dir[2] * dist,
      valid ? q.id : null,
      valid ? Math.min(q.hp, g[5]) : 0,
    ]);
    if (!valid) continue;
    p.damage += Math.min(q.hp, g[5]);
    q.hp = Math.max(0, q.hp - g[5]);
    q.recoverAt = r.ticks + 120;
    q.helpers[p.id] = r.ticks;
    if (!q.hp) {
      q.dead = 90;
      q.deaths++;
      p.kills++;
      p.streak++;
      p.best = Math.max(p.best, p.streak);
      p.score += 100;
      if (["TDM", "TIME", "TRAIN", "FUN"].includes(r.mode)) r.scores[p.team]++;
      for (let a of r.ps)
        if (a !== p && q.helpers[a.id] >= r.ticks - 180) {
          a.assists++;
          a.score += 40;
        }
      r.emit("kill", p.id, q.id, p.streak);
      if (r.mode === "TDM" && r.scores[p.team] >= r.goal) break;
    }
  }
  r.emit("fx", p.id, id, rays);
}
function player(r, p) {
  if (p.off) return;
  if (p.dead) {
    if (!--p.dead) spawn(r, p);
    return;
  }
  if (p.bot) think(r, p);
  else if (Date.now() - p.last > 450) {
    p.u = { ...empty(), a: p.a, b: p.b, slot: p.slot };
    p.jumpQueued = false;
  }
  const u = p.jumpQueued && !p.u.jump ? { ...p.u, jump: true } : p.u;
  p.jumpQueued = false;
  p.a = u.a;
  p.b = u.b;
  if (p.dashWait) p.dashWait--;
  if (p.dashQueued && !p.dashWait && p.ground) {
    p.dashWait = dashCooldown;
    p.dashAngle = u.a + (u.f || u.r ? Math.atan2(u.r, u.f) : 0);
  }
  p.dashQueued = false;
  if (p.hp < 100 && r.ticks >= p.recoverAt && (r.ticks - p.recoverAt) % 3 === 0)
    p.hp = Math.min(100, p.hp + 2);
  move(p, u, 1 / 30);
  for (let k of ["safe", "shield", "cool"]) if (p[k]) p[k]--;
  if (p.slot !== u.slot) {
    p.slot = u.slot;
    p.reload = 0;
    p.cool = Math.min(p.cool, 6);
  }
  const id = [p.kit, 4, 5][p.slot],
    max = gear[id][3];
  if (!p.ammo[2] && !p.shield && r.ticks >= p.resetShield) p.ammo[2] = 1;
  if (id !== 2 || !u.fire || p.reload || u.reload) p.charge = 0;
  if (p.reload) {
    if (!--p.reload) p.ammo[p.slot] = max;
    return;
  }
  if (id !== 5 && ((u.reload && p.ammo[p.slot] < max) || !p.ammo[p.slot])) {
    p.reload = 42;
    return;
  }
  if (u.fire && !p.cool && p.ammo[p.slot]) {
    if (id === 2 && ++p.charge < 10) return;
    p.charge = 0;
    pulse(r, p, id);
    if (id === 5) {
      p.resetShield = r.ticks + 210;
      p.cool = 10;
    }
  }
}
function capture(r) {
  const hot = r.mode === "HOT" ? hotspot(r.ticks).index : -1;
  if (hot >= 0) r.zones.fill(-1);
  zones.forEach(([x, z], i) => {
    if (hot >= 0 && i !== hot) return;
    const near = r.ps.filter(
      (p) =>
        !p.dead && !p.off && p.y > -0.2 && Math.hypot(p.x - x, p.z - z) <= 3.5,
    );
    let v = near.some((p) => !p.team) ? 1 : 0;
    if (near.some((p) => p.team)) v--;
    if (hot >= 0) {
      r.contested = near.length > 0 && !v;
      if (v) r.zones[i] = v > 0 ? 0 : 1;
      if (v && (r.ticks + 1) % 30 === 0) {
        r.scores[r.zones[i]]++;
        for (const p of near) {
          p.score += 10;
          p.objective += 10;
        }
      }
      return;
    }
    r.cap[i] = Math.max(-75, Math.min(75, r.cap[i] + v));
    if (Math.abs(r.cap[i]) === 75) r.zones[i] = Number(r.cap[i] < 0);
    if (!r.cap[i]) r.zones[i] = -1;
    if (r.ticks % 30 === 0 && r.zones[i] >= 0) {
      r.scores[r.zones[i]]++;
      near
        .filter((p) => p.team === r.zones[i])
        .forEach((p) => {
          p.score += 10;
          p.objective += 10;
        });
    }
  });
}
function objective(r) {
  const o = r.object,
    live = r.ps.filter((p) => !p.dead && !p.off);
  const near = live.filter(
    (p) =>
      Math.abs(p.y) < 1 &&
      Math.hypot(p.x - o.x, p.z - o.z) < (r.mode === "CORE" ? 1.8 : 3.8),
  );
  if (r.mode === "CORE") {
    let holder = live.find((p) => p.id === o.holder);
    if (!holder && o.holder) {
      o.holder = null;
      o.team = -1;
      o.x = o.z = 0;
      return;
    }
    if (!holder)
      holder = near.sort(
        (a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z),
      )[0];
    if (!holder) return;
    Object.assign(o, {
      x: holder.x,
      z: holder.z,
      holder: holder.id,
      team: holder.team,
    });
    if ((r.ticks + 1) % 30 === 0) {
      r.scores[holder.team]++;
      holder.score += 10;
      holder.objective += 10;
    }
  } else {
    r.contested =
      near.some((p) => p.team === 0) && near.some((p) => p.team === 1);
    o.team = r.contested || !near.length ? -1 : near[0].team;
    if (o.team < 0) return;
    o.x += (o.team ? -1 : 1) * 0.068;
    if ((r.ticks + 1) % 30 === 0) {
      r.scores[o.team]++;
      for (const p of near) {
        p.objective += 10;
        p.score += 10;
      }
    }
    if (Math.abs(o.x) >= 23) {
      r.scores[o.team] += 10;
      o.x = 0;
    }
  }
}
function winner(r) {
  if (r.mode === "TIME" || r.mode === "TRAIN") {
    if (r.ticks < r.duration * 30) return null;
    return r.scores[0] === r.scores[1] ? -1 : Number(r.scores[1] > r.scores[0]);
  }
  if (r.mode === "FFA") {
    let [a, b] = [...r.ps].sort((a, b) => b.kills - a.kills);
    if (
      a.kills >= r.goal ||
      (r.ticks >= r.duration * 30 && a.kills > (b?.kills ?? -1))
    )
      return a.id;
  } else {
    const [a, b] = r.scores;
    if (a !== b && (Math.max(a, b) >= r.goal || r.ticks >= r.duration * 30))
      return a > b ? 0 : 1;
  }
  return null;
}
export function step(r) {
  r.ticks++;
  if (r.ticks >= 0) {
    for (const p of r.ps) {
      player(r, p);
      if (
        (r.mode === "TDM" || r.mode === "FFA") &&
        (r.mode === "TDM" ? r.scores[p.team] : p.kills) >= r.goal
      )
        break;
    }
    if (r.mode === "ZONE" || r.mode === "HOT") capture(r);
    if (r.object) objective(r);
    r.winner = winner(r);
    if (r.winner !== null) {
      r.phase = "end";
      sendState(r);
      r.lobby();
      return;
    }
  }
  if (r.ticks % 2 === 0) sendState(r);
}
