// Metres, Y up. Yaw 0 faces -Z. World solids are shared by the renderer and simulation.
export type Block = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  k: string;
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
export const zones = [
  [0, -18],
  [0, 0],
  [0, 15],
];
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
export const dashCooldown = 120;
export const dashTicks = 7;
export function move(p: any, u: any, dt: number) {
  const rushing = p.dashWait > dashCooldown - dashTicks;
  if (rushing) u = { ...u, a: p.dashAngle, f: 1, r: 0, jump: false };
  const { a } = u,
    v =
      ((rushing ? 18 : u.low ? 2.85 : u.run ? 8.6 : 5.9) * dt) /
      Math.max(1, Math.hypot(u.f, u.r));
  p.low = u.low;
  if (p.ground && u.jump) p.v = 7.4;
  p.v -= 21 * dt;
  const h = p.low ? 1.25 : 1.82;
  const near = blocks.filter(
    (b) =>
      Math.abs(p.x - b.x) < b.w / 2 + 1 && Math.abs(p.z - b.z) < b.d / 2 + 1,
  );
  for (let [ax, d] of [
    ["x", v * (Math.cos(a) * u.r + Math.sin(a) * u.f)],
    ["z", v * (Math.sin(a) * u.r - Math.cos(a) * u.f)],
  ] as const) {
    const old = p[ax];
    p[ax] += d;
    for (const b of near) {
      if (
        Math.abs(p.x - b.x) >= b.w / 2 + 0.34 ||
        Math.abs(p.z - b.z) >= b.d / 2 + 0.34 ||
        p.y >= b.y + b.h / 2 - 0.0001 ||
        p.y + h <= b.y - b.h / 2
      )
        continue;
      if (b.y + b.h / 2 - p.y <= 0.23) p.y = b.y + b.h / 2;
      else {
        p[ax] = old;
        break;
      }
    }
  }
  p.x = clamp(p.x, -33.4, 33.4);
  p.z = clamp(p.z, -23.4, 23.4);
  p.ground = false;
  let y = p.y + p.v * dt;
  for (const b of near) {
    if (
      Math.abs(p.x - b.x) >= b.w / 2 + 0.34 ||
      Math.abs(p.z - b.z) >= b.d / 2 + 0.34
    )
      continue;
    const top = b.y + b.h / 2,
      bottom = b.y - b.h / 2;
    if (p.y >= top - 0.001 && y <= top) {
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
export function trace(p: any, dir: number[], players: any[]) {
  let dist = 90,
    hit = null;
  for (const b of blocks) dist = Math.min(dist, ray(p.x, eye(p), p.z, dir, b));
  for (const q of players) {
    if (q === p || q.dead || q.off) continue;
    const h = q.low ? 1.25 : 1.86;
    const d = ray(p.x, eye(p), p.z, dir, {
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
