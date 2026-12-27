import { test } from "node:test";
import assert from "node:assert/strict";
import { begin, spawn, step } from "../server/match.ts";
import { portRoute } from "../server/portNav.ts";
import { move, trace } from "../shared/world.ts";
import {
  portSpawn,
  portZones,
  lookout,
  escortZ,
  districtName,
} from "../shared/sunset.ts";

const map = "日落";
function open(mode) {
  const r = {
    map,
    mode,
    ai: true,
    difficulty: 1,
    duration: 180,
    goal: 100,
    ps: [{ id: "p", team: 0, kit: 0 }],
    emit() {},
    lobby() {},
  };
  begin(r);
  r.ticks = -1;
  return r;
}

function walk(from, to) {
  const [sx, sy, sz] = from,
    [x, y, z] = to;
  const p = { map, x: sx, y: sy, z: sz, v: 0, ground: true };
  const path = portRoute(p, x, z, y);
  const route = from + " -> " + to;
  assert.ok(path.length, route);
  for (let tick = 0; tick < 720 && path.length; tick++) {
    const n = path.at(-1);
    if (Math.hypot(n.x - p.x, n.z - p.z) < 0.24) {
      path.pop();
      continue;
    }
    move(p, { a: Math.atan2(n.x - p.x, p.z - n.z), f: 0.85, r: 0 }, 1 / 30);
  }
  assert.ok(
    Math.hypot(p.x - x, p.z - z, p.y - y) < 0.25,
    route + " ended at " + [p.x, p.y, p.z],
  );
}
for (const s of [-1, 1]) {
  test(
    "日落港湾 / " +
      (s < 0 ? "西门" : "东门") +
      "可步行至三区、两座民居二楼、钟楼与地下酒窖",
    () => {
      for (const goal of [...portZones.map(([x, z]) => [x, 0, z]), ...lookout])
        walk([s * portSpawn, 0, 0], goal);
    },
  );
  test("日落港湾 / 双向护送绕过摊档并完成交付 " + s, () => {
    const r = open("ESCORT");
    const p = r.ps[0];
    p.team = s > 0 ? 0 : 1;
    r.ps = [p];
    let peak = 0;
    for (let i = 0; i < 450; i++) {
      p.x = r.object.x;
      p.z = r.object.z;
      step(r);
      assert.ok(Math.abs(r.object.z - escortZ(r.object.x)) < 0.001);
      peak = Math.max(peak, Math.abs(r.object.z));
      if (!r.object.x) break;
      assert.ok(s * (r.object.x - p.x) > 0);
    }
    assert.ok(peak > 3 && r.scores[p.team] >= 20);
    assert.equal(r.object.x, 0);
    assert.equal(r.object.z, 0);
  });
}

test("日落港湾 / 地下与楼上均可返回街道，集市楼梯直通酒窖", () => {
  for (const origin of lookout) walk(origin, [0, 0, 0]);
  walk([6, 0, 3], [6, -3.2, 15]);
  walk([6, -3.2, 15], [6, 0, 3]);
  assert.equal(districtName(0, -3.2, 15), "地下酒窖");
  assert.equal(districtName(0, 3.6, 8), "钟楼瞭望台");
});
test("日落港湾 / 双方全部出生位开局和复活后只按前进即可穿过门廊", () => {
  const r = open("TDM");
  assert.equal(r.ps.length, 16);
  for (const p of r.ps) {
    for (const respawn of [false, true]) {
      if (respawn) spawn(r, p);
      const q = { ...p };
      const from = [q.x, q.z];
      // Use the actual initial facing, with no steering, dash or pathfinding.
      for (let i = 0; i < 96; i++) {
        const prev = Math.abs(q.x);
        move(q, { a: q.a, f: 1, r: 0 }, 1 / 30);
        assert.ok(Math.abs(q.x) < prev, from + " stopped at " + [q.x, q.z]);
      }
      assert.ok(Math.abs(q.x) < 21.6 && q.ground && q.y === 0);
    }
  }
});

test("日落港湾 / 门廊前可向两侧转入教堂街和海岸路", () => {
  for (const p of open("TDM").ps) {
    for (const direction of [-1, 1]) {
      const q = { ...p };
      const advance = (a) => move(q, { a, f: 1, r: 0 }, 1 / 30);
      for (let i = 0; i < 55 && Math.abs(q.x) > 30.5; i++) advance(p.a);
      for (let i = 0; i < 90 && q.z * direction < 12.7; i++)
        advance(direction === 1 ? Math.PI : 0);
      assert.ok(q.z * direction >= 12.7, [q.x, q.z].join());
    }
  }
});

test("日落港湾 / 开局对方所有出生位均有实墙阻断直射", () => {
  const r = open("TDM");
  for (const p of r.ps.filter((q) => !q.team))
    for (const q of r.ps.filter((q) => q.team)) {
      const dx = q.x - p.x,
        dz = q.z - p.z,
        d = Math.hypot(dx, dz);
      assert.ok(trace(p, [dx / d, 0, dz / d], []).dist < d - 1);
    }
});
test("日落港湾 / 侧门、前后门、二楼射窗通透，窗垛与地下顶板挡弹", () => {
  const distance = (x, y, z, dir) => trace({ x, y, z, map }, dir, []).dist;
  assert.ok(distance(-9, 0, -19.2, [1, 0, 0]) > 17);
  assert.ok(distance(0, 0, -12, [0, 0, -1]) > 17);
  assert.ok(distance(-14, 3.6, -6, [0, 0, 1]) > 6);
  assert.ok(distance(-17, 3.6, -6, [0, 0, 1]) < 1);
  assert.ok(distance(0, -3.2, 15, [0, 1, 0]) < 1.5);
});
test("日落港湾 / 训练场出生即可瞄准多个靶位", () => {
  const r = open("TRAIN");
  const p = r.ps[0];
  assert.ok(
    r.ps.slice(1).filter((q) => {
      const dx = q.x - p.x,
        dz = q.z - p.z,
        d = Math.hypot(dx, dz);
      return trace(p, [dx / d, 0, dz / d], r.ps).hit === q;
    }).length >= 3,
  );
});
