// Metres, Y up. Yaw 0 faces -Z. World solids are shared by the renderer and simulation.
import { sunset, portSize, portZones, portPads } from "./sunset.ts";
export type Block = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  k: string;
  uphill?: number;
};
export const blocks: Block[] = [];
function solid(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  k: string,
) {
  blocks.push({ x, y, z, w, h, d, k });
}
solid(0, -2, -6, 68, 4, 36, "slab");
solid(0, -2, 21, 68, 4, 6, "slab");
solid(0, -3.5, 15, 68, 1, 6, "slab");
solid(0, -0.25, 15, 16, 0.5, 6, "tunnel");
solid(0, 3, -9, 24, 0.4, 4, "bridge");
for (const s of [-1, 1]) {
  solid(0, 3.74, -9 + s * 1.92, 12, 1.08, 0.12, "glass");
  solid(s * 28, -1.5, 15, 12, 3, 6, "slab");
  for (let i = 0; i < 16; i++) {
    let h = 3.2 - i * 0.2;
    solid(s * (12.25 + i * 0.5), h / 2, -9, 0.5, h, 4, "step");
    solid(s * (21.55 - i * 0.9), h / 2 - 3.2, 15, 0.9, h, 6, "ramp");
  }
  solid(0, 1, 24 * s, 68, 2, 0.45, "rim");
  solid(34 * s, 1, 0, 0.45, 2, 48, "rim");
  for (const z of [-19, 6]) {
    solid(s * 12, 1.35, z, 7, 2.7, 3, "cargo");
    solid(s * 20, 1.35, z + 2, 3, 2.7, 6, "cargo");
  }
  solid(s * 6, 1.35, -3 * s, 3, 2.7, 5, "cargo");
  solid(s * 26, 1.35, -13, 3, 2.7, 7, "cargo");
  solid(s * 17, 0.65, -2, 3, 1.3, 2, "car");
  solid(s * 24, 0.7, 19.9, 3, 1.4, 2, "crate");
  solid(s * 7, 1.5, -9, 1.2, 3, 3.6, "support");
  solid(s * 4, 0.7, -14, 2, 1.4, 2, "crate");
  solid(s * 30, 3.4, 0, 7, 0.4, 11, "roof");
  for (let z of [-5, 5]) solid(s * 30, 1.6, z, 7, 3.2, 0.5, "wall");
  solid(s * 32, 1.6, 0, 0.5, 3.2, 5, "wall");
}
// Sunset: a loading portal across B and two walkable container tops at A.
for (const s of [-1, 1]) {
  solid(0, 4, s * 4.85, 1.55, 8, 1.35, "gantry");
  for (let i = 0; i < 14; i++) {
    const h = ((i + 1) * 2.7) / 14;
    solid(s * (15.5 - (i + 0.5) * 0.5), h / 2, -16.3, 0.5, h, 2.4, "step");
  }
  solid(s * 14.9, 3.25, -19, 1.2, 1.1, 2.9, "crate");
}
solid(0, 8.55, 0, 2, 1.1, 11.3, "hoist");
solid(0, 5.05, 0, 2.45, 2.3, 5.8, "cargo");

function district(kind: "city" | "ice" | "dock") {
  const list = blocks.filter((b) => ["rim", "roof", "wall"].includes(b.k));
  function put(
    k: string,
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    bottom = 0,
  ) {
    list.push({ x, z, w, d, h, y: bottom + h / 2, k });
  }
  put("slab", 0, 0, 68, 48, 4, -4);
  if (kind === "dock") {
    // Two repair berths. Leave the centre line, pad exits and both ends open.
    for (const s of [-1, 1]) {
      put("hull", 0, s * 7, 12, 3.5, 2.05);
      put("wheelhouse", -s * 1.6, s * 7.5, 4, 2, 2.15, 2.05);
      for (const side of [-1, 1]) {
        put("bollard", side * 8.65, s * 4.25, 1.65, 1.65, 1.86);
        put("dockwall", side * 16, s * 6.5, 1.3, 7, 3);
        put("crate", side * 21, s * 11, 3.4, 2, 1.3);
        put("dockwall", side * 9, s * 18.5, 6, 1, 2.6);
        put("bollard", side * 4, s * 14, 1.65, 1.65, 1.86);
        for (let i = 0; i < 10; i++)
          put(
            "step",
            side * (10.75 - i * 0.5),
            s * 7,
            0.5,
            2.4,
            (i + 1) * 0.205,
          );
      }
    }
  } else if (kind === "city") {
    // Two parallel shopping galleries linked over B. All four staircases
    // face the spawns. The centre stays open for ground-level escorts.
    put("bridge", 0, 0, 4, 13, 0.4, 2.8);
    for (const s of [-1, 1]) {
      put("bridge", 0, s * 8.5, 20, 4, 0.4, 2.8);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 16; i++)
          put("step", side * (10.25 + i * 0.5), s * 8.5, 0.5, 4, 3.2 - i * 0.2);
        put("tower", side * 7, s * 8.5, 2.6, 3.2, 3);
        put("mast", side * 7, s * 8.5, 0.34, 0.34, 6.8, 3.2);
        put("parapet", side * 5, s * 10.28, 5, 0.42, 1.05, 3.2);
        put("store", side * 21, s * 6.6, 3.8, 5.6, 4.5);
        put("store", side * 12, s * 16.8, 7, 3.8, 3.9);
        put("crate", side * 24, s * 18, 3, 2, 1.3);
        put("crate", side * 4.5, s * 3.9, 2.6, 1.5, 1.28);
        // Inward platforms link the elevated concourse to four express stairs.
        put("platform", side * 7.5, s * 4.85, 3, 3.3, 0.4, 2.8);
        put("parapet", side * 7.5, s * 3.36, 3, 0.32, 0.84, 3.2);
        for (let i = 0; i < 16; i++)
          put(
            "step",
            side * (9.25 + i * 0.5),
            s * 4.95,
            0.5,
            2.5,
            3.2 - i * 0.2,
          );
        put("kiosk", side * 4.6, s * 14.4, 3, 2.7, 3.15);
      }
      put("parapet", s * 1.8, 0, 0.38, 5, 0.85, 3.2);
    }
  } else {
    // A pair of walk-through laboratories with side doors. The doors
    // on the inner and outer walls line up with the central snowfield.
    for (const s of [-1, 1]) {
      put("canopy", s * 14, 0, 13, 13, 0.55, 4.2);
      for (const side of [-1, 1]) {
        for (const x of [8, 20])
          put("panel", s * x, side * 4.35, 0.8, 4.2, 4.2);
        for (const x of [10.2, 17.8])
          put("panel", s * x, side * 6.1, 3.6, 0.8, 4.2);
        put("cell", s * 16.9, side * 3.5, 2.2, 2.2, 3.9);
        put("crate", s * 5, side * 4.5, 2.5, 1.7, 1.35);
        put("cell", s * 24, side * 12, 3, 3, 5.2);
      }
      put("panel", s * 10, -16, 1, 8, 3.5);
      put("cell", s * 5, -22, 3.2, 3.2, 5.5);
      put("panel", s * 16, 15, 8, 1, 3.4);
      put("panel", s * 8, 19, 1, 6, 3.4);
      put("crate", s * 5, 12, 3, 2, 1.35);
      put("crate", s * 19, -18, 4, 2, 1.2);
    }
    put("canopy", 0, 19, 17, 6, 0.48, 3.4);
    put("cell", 0, 21, 2.5, 2.5, 3.4);
    for (const s of [-1, 1]) {
      put("drill", 0, s * 5.8, 2.6, 2.6, 6.6);
      put("icebank", s * 4.6, -17.5, 2.4, 5.8, 4.4);
      put("icebank", s * 9.4, 9.9, 2, 4.6, 2.5);
      put("icebank", s * 19, -11, 5.2, 2.1, 2.15);
    }
    put("icearch", 0, -17.5, 6.8, 4.2, 1, 3.4);
  }
  return list;
}
const skyDeck = district("city");
const polar = district("ice");
const dock = district("dock");
export const layout = (map?: string) =>
  map === "日落" ? sunset : map === "天际都市"
    ? skyDeck
    : map === "极地基地"
      ? polar
      : map === "深夜"
        ? dock
        : blocks;
export const zones = [
  [0, -18],
  [0, 0],
  [0, 15],
];
export const zonesFor = (map?: string) => map === "日落" ? portZones : zones;
export const bounds = (map?: string) => map === "日落" ? portSize : {x:34,z:24};
export const rotationTicks = 45 * 30;
export const beaconLifetime = 15 * 30;
export const beaconPriority = 45;
export const returnWait = (b, tick: number) =>
  Math.max(0, b.until - beaconLifetime + beaconPriority - tick);
export function hotspot(tick: number) {
  const t = Math.max(0, tick);
  const round = Math.floor(t / rotationTicks);
  const order = [1, 0, 2];
  return {
    index: order[round % 3],
    next: order[(round + 1) % 3],
    seconds: 45 - Math.floor((t % rotationTicks) / 30),
  };
}
export const gear = [
  ["NOVA-7", "脉冲", 0x55bdff, 30, 0.14, 24, "✦"],
  ["VOLT", "电弧", 0xbf72ff, 44, 0.085, 15, "ϟ"],
  ["ORBIT", "聚能", 0x37ffe4, 6, 0.95, 82, "◎"],
  ["FLARE", "散射", 0xff843e, 9, 0.68, 17, "✺"],
  ["SPARK", "闪光", 0xffdd52, 15, 0.23, 31, "◇"],
  ["AEGIS", "护盾", 0x69fff6, 1, 7, 0, "⬡"],
] as const;
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n));
export const eye = (p: any) => p.y + (p.low ? 1 : 1.55);
export function forward(a: number, b: number) {
  return [Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)];
}
export const rallyLifetime = 270,
  rallyCooldown = 90;
export const pads = [
  [0, -12.5],
  [-12, 10],
  [12, 10],
];
const cityPads = [
  [0, -12.5],
  [-12, 12.3],
  [12, 12.3],
];
export const padsFor = (map?: string) => (map === "日落" ? portPads : map === "天际都市" ? cityPads : pads);
export const dashCooldown = 120;
export const dashTicks = 7;
const radius = 0.34;
// Static layouts. Populate in source order so equal-height contacts resolve
// identically on the server and in prediction. Include the 1.25 m vault probe.
const grids = new WeakMap<Block[], Map<number, Block[]>>();
const cell = (v: number) => Math.floor(v / 4);
function spatialGrid(solids: Block[]) {
  let grid = grids.get(solids);
  if (!grid) {
    grid = new Map();
    for (const b of solids) {
      const dx = b.w / 2 + 1.6, dz = b.d / 2 + 1.6;
      for (let i = cell(b.x - dx); i <= cell(b.x + dx); i++) {
        for (let j = cell(b.z - dz); j <= cell(b.z + dz); j++) {
          const key = i + j * 1024;
          let bucket = grid.get(key);
          if (!bucket) grid.set(key, (bucket = []));
          bucket.push(b);
        }
      }
    }
    grids.set(solids, grid);
  }
  return grid;
}
export function nearby(map: string | undefined, x: number, z: number) {
  const solids = layout(map);
  return spatialGrid(solids).get(cell(x) + cell(z) * 1024) ?? solids;
}
function overlaps(b: Block, x: number, z: number) {
  return Math.abs(x - b.x) < b.w / 2 + radius &&
    Math.abs(z - b.z) < b.d / 2 + radius;
}

// Only locomotion uses the slope. Shots and rendering keep the solid treads.
// The leading edge of the player's footprint meets each riser first.
export function floorTop(b: Block, x: number, z: number) {
  const top = b.y + b.h / 2;
  if (!b.uphill) return top;
  const along = b.w < b.d ? x - b.x : z - b.z;
  const run = Math.min(b.w, b.d);
  const left = run / 2 - radius - along * b.uphill;
  return top - 0.2 * clamp(left / run, 0, 1);
}

// After horizontal prediction and smoothing, a snapshot's original Y may
// be several treads behind. Only reproject grounded movement on this slope.
export function alignStairs(p: any, fromX: number, fromZ: number) {
  if (p.map !== "日落" || !p.ground || p.v) return;
  const tolerance = 0.001 + 0.4 * Math.hypot(p.x - fromX, p.z - fromZ);
  let height = -Infinity;
  let onFlight = false;
  for (const b of sunset) {
    if (!b.uphill && b.k !== "slab" && b.k !== "deck") continue;
    if (b.uphill && overlaps(b, fromX, fromZ) &&
        Math.abs(floorTop(b, fromX, fromZ) - p.y) < 0.001) onFlight = true;
    if (!overlaps(b, p.x, p.z)) continue;
    const top = floorTop(b, p.x, p.z);
    if (Math.abs(top - p.y) > tolerance) continue;
    if (b.uphill) onFlight = true;
    height = Math.max(height, top);
  }
  if (onFlight && height > -Infinity) p.y = height;
}

export function move(p: any, u: any, dt: number) {
  const rushing = p.dashWait > dashCooldown - dashTicks;
  // Keep fast movement within one 0.5 m tread per collision check.
  const port = p.map === "日落";
  if (
    (rushing && dt > (port ? 1 / 36 : 1 / 30)) ||
    (port && dt > 1 / 27 && u.low && (p.slide || u.run))
  ) {
    move(p, u, dt / 2);
    move(p, u, dt / 2);
    return;
  }
  p.slide = Math.max(0, (p.slide || 0) - dt);
  p.slideWait = Math.max(0, (p.slideWait || 0) - dt);
  if (
    !rushing &&
    p.ground &&
    u.low &&
    !p.low &&
    u.run &&
    u.f > 0 &&
    !p.slideWait &&
    p.pace > 0.75
  ) {
    p.slide = 0.57;
    p.slideWait = 1.55;
    p.slideAngle = u.a;
  }
  if (rushing || u.jump || !u.low) p.slide = 0;
  if (p.slide) u = { ...u, a: p.slideAngle, f: 1, r: 0 };
  if (rushing) u = { ...u, a: p.dashAngle, f: 1, r: 0, jump: false };
  const moving = !!(u.f || u.r);
  if (moving) {
    p.travel = u.a + Math.atan2(u.r, u.f);
  }
  p.pace = rushing
    ? 0
    : Math.max(0, Math.min(1, (p.pace || 0) + (moving ? 9 : -14) * dt));
  if (!moving && p.pace) u = { ...u, a: p.travel, f: 1, r: 0 };
  const { a } = u,
    v =
      ((rushing
        ? 18
        : p.slide
          ? 6 + 13 * p.slide
          : p.pace * (u.low ? 2.85 : u.run ? 8.6 : 5.9)) *
        dt) /
      Math.max(1, Math.hypot(u.f, u.r));
  p.low = u.low;
  const near = nearby(p.map, p.x, p.z);
  if (p.ground && u.jump) {
    const vault =
      u.f > 0 &&
      near.some(
        (b) =>
          ["car", "crate"].includes(b.k) &&
          b.y + b.h / 2 - p.y > 0 &&
          b.y + b.h / 2 - p.y < 1.55 &&
          Math.abs(p.x + Math.sin(a) * 1.25 - b.x) < b.w / 2 + 0.3 &&
          Math.abs(p.z - Math.cos(a) * 1.25 - b.z) < b.d / 2 + 0.3,
      );
    p.v =
      p.y === 0 &&
      padsFor(p.map).some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 1.45)
        ? 13.3
        : vault
          ? 8.6
          : 7.4;
  }
  p.v -= (p.gravity || 21) * dt;
  const h = p.low ? 1.25 : 1.82;
  // All overlapping treads share one step allowance, even on a diagonal.
  // While rising, only clear a tread if the jump itself reaches its top.
  const stairLimit = p.y + (p.v > 0 ? p.v * dt : 0.23);
  const followStairs = port && p.ground && p.v <= 0 &&
    near.some((b) => b.uphill && overlaps(b, p.x, p.z) &&
      Math.abs(floorTop(b, p.x, p.z) - p.y) < 0.001);
  for (let [ax, d] of [
    ["x", v * (Math.cos(a) * u.r + Math.sin(a) * u.f)],
    ["z", v * (Math.sin(a) * u.r - Math.cos(a) * u.f)],
  ] as const) {
    const old = p[ax];
    const oldY = p.y;
    p[ax] += d;
    for (const b of near) {
      if (!overlaps(b, p.x, p.z) || p.y + h <= b.y - b.h / 2) continue;
      const top = floorTop(b, p.x, p.z);
      if (p.y >= top - 0.0001) continue;
      if (b.uphill ? top <= stairLimit : top - p.y <= 0.23) {
        if (!b.uphill || p.v <= 0) p.y = top;
      } else {
        p[ax] = old;
        p.y = oldY;
        break;
      }
    }
  }
  const limit = bounds(p.map);
  p.x = clamp(p.x, .6 - limit.x, limit.x - .6);
  p.z = clamp(p.z, .6 - limit.z, limit.z - .6);
  const canDescend = port && p.ground && p.v <= 0;
  p.ground = false;
  let y = p.y + p.v * dt;
  for (const b of near) {
    if (!overlaps(b, p.x, p.z)) continue;
    const top = floorTop(b, p.x, p.z),
      bottom = b.y - b.h / 2;
    // Follow a descending flight, including its last tread, but never
    // pull a jumping player down or attach to a floor across a real drop.
    const descend = canDescend && !p.ground && (b.uphill || followStairs) &&
      p.y - top <= 0.23;
    if (p.y >= top - 0.001 && (y <= top || descend)) {
      y = top;
      p.v = 0;
      p.ground = true;
    }
    if (p.y + h <= bottom + 0.001 && y + h >= bottom) {
      y = bottom - h;
      p.v = 0;
    }
  }
  p.y = y;
}
// Slab intersection along a unit direction
export function ray(x: number, y: number, z: number, dir: number[], b: Block) {
  let lo = 0,
    hi = Infinity;
  for (let i = 0; i < 3; i++) {
    const delta = i === 0 ? b.x - x : i === 1 ? b.y - y : b.z - z;
    const r = (i === 0 ? b.w : i === 1 ? b.h : b.d) / 2;
    if (!dir[i]) {
      if (Math.abs(delta) > r) return Infinity;
      continue;
    }
    let a = (delta - r) / dir[i],
      c = (delta + r) / dir[i];
    lo = Math.max(lo, Math.min(a, c));
    hi = Math.min(hi, Math.max(a, c));
    if (hi < lo) return Infinity;
  }
  return lo;
}
// Traverse the projected ray in cell order. The padded buckets include both
// sides of exact edge/corner hits. Only the slab test decides a collision.
function wallDistance(p: any, y: number, dir: number[]) {
  const grid = spatialGrid(layout(p.map));
  const dx = dir[0], dz = dir[2];
  const sx = Math.sign(dx), sz = Math.sign(dz);
  let i = cell(p.x), j = cell(p.z);
  const stepX = dx ? 4 / Math.abs(dx) : Infinity;
  const stepZ = dz ? 4 / Math.abs(dz) : Infinity;
  let tx = dx ? ((i + Number(dx > 0)) * 4 - p.x) / dx : Infinity;
  let tz = dz ? ((j + Number(dz > 0)) * 4 - p.z) / dz : Infinity;
  let dist = 90;
  // Unit rays cross at most 34 boundaries. Fall back for non-unit callers.
  for (let n = 0; n < 36; n++) {
    const bucket = grid.get(i + j * 1024);
    if (bucket) for (const b of bucket)
      dist = Math.min(dist, ray(p.x, y, p.z, dir, b));
    if (Math.min(tx, tz) >= dist) return dist;
    if (tx < tz) {
      i += sx;
      tx += stepX;
    } else {
      j += sz;
      tz += stepZ;
    }
  }
  for (const b of layout(p.map))
    dist = Math.min(dist, ray(p.x, y, p.z, dir, b));
  return dist;
}
export function trace(p: any, dir: number[], players: any[]) {
  const y = eye(p);
  let dist = wallDistance(p, y, dir), hit = null;
  for (const q of players) {
    if (q === p || q.dead || q.off) continue;
    const h = q.low ? 1.25 : 1.86;
    const d = ray(p.x, y, p.z, dir, {
      x: q.x,
      y: q.y + h / 2,
      z: q.z,
      w: 0.84,
      h,
      d: 0.84,
      k: "",
    });
    if (d < dist) {
      dist = d;
      hit = q;
    }
  }
  return { dist, hit };
}
