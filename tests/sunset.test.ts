import { test } from "node:test";
import assert from "node:assert/strict";
import { begin, spawn, step } from "../server/match.ts";
import { obscured } from "../client/src/portSight.ts";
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
const routes = [
  [-30, 0, -25],
  [30, 0, -25],
  [31, 3.6, -21], // council and hotel
  [-37, 0, 26],
  [36, 0, 26],
  [-11, 0.18, 28], // warehouse, fish market and boat
  [15, 0, 11],
  [15, 3.6, 11],
  [6, 3.6, 8.5], // restaurant and high crossing
  ...lookout,
  ...portZones.map(([x, z]) => [x, 0, z]),
];
for (const side of [-1, 1]) {
  test("日落港湾 / 从庭院往返 16 处街区和楼层 " + side, () => {
    for (const point of routes) {
      walk([side * portSpawn, 0, 0], point);
      // The nearest return node on the half-metre navigation grid.
      walk(point, [side * 38, 0, 0]);
    }
  });
  test("日落港湾 / 海岸横街可从正面进出装卸门 " + side, () => {
    const p = { map, x: 37 * side, y: 0, z: 21.65, ground: true, v: 0 };
    for (const a of [Math.PI, 0]) {
      for (let i = 0; i < 28; i++) move(p, { a, f: 1, r: 0 }, 1 / 30);
      assert.ok(a ? p.z > 26 : p.z < 22.2, JSON.stringify(p));
    }
  });
  test("日落港湾 / 从门廊滑铲或冲刺均能进入集市 " + side, () => {
    for (const dash of [true, false]) {
      const a = (-side * Math.PI) / 2;
      const p = {
        map,
        x: 29 * side,
        y: 0,
        z: 0,
        ground: true,
        v: 0,
        pace: 1,
        slide: 0,
        dashWait: dash ? 120 : 0,
        dashAngle: a,
      };
      for (let i = 0; i < 28; i++) {
        move(p, { a, f: 1, r: 0, run: true, low: !dash && i < 16 }, 1 / 30);
        if (i === 0 && !dash) assert.ok(p.slide > 0);
        if (p.dashWait) p.dashWait--;
      }
      assert.ok(Math.abs(p.x) < 22 && p.y === 0);
    }
  });
}
test("日落港湾 / 酒架打断长直线，连桥上下挡弹，旅馆可架枪", () => {
  const range = (x, y, z, dir) => trace({ map, x, y, z }, dir, []).dist;
  assert.ok(range(-14, -3.2, 15, [1, 0, 0]) < 9);
  assert.ok(range(9, 0, 8.4, [0, 1, 0]) < 1.8);
  assert.ok(range(9, 3.6, 8.4, [0, -1, 0]) < 1.8);
  assert.ok(range(30, 3.6, -21, [0, 0, 1]) > 12);
});
test("日落港湾 / 从东侧台阶到钟楼连桥，再下西阶", () => {
  const p = { map, x: 22.7, y: 0, z: 6.45, v: 0, ground: true };
  for (const [a, n] of [
    [-Math.PI / 2, 55],
    [Math.PI, 10],
    [-Math.PI / 2, 127],
  ]) {
    for (let i = 0; i < n; i++) move(p, { a, f: 1, r: 0 }, 1 / 30);
    if (n !== 127) assert.equal(p.y, 3.6);
  }
  assert.ok(p.x < -11.6 && p.y === 0, JSON.stringify(p));
});

test("日落港湾 / 两队 AI 离开庭院后分散到钟楼、海岸、地下和北街", () => {
  const r = open("TDM");
  // Isolate routing from eliminations while keeping normal sight and squad avoidance.
  for (const p of r.ps) p.hp = 100000;
  for (let i = 0; i < 360; i++) step(r);
  for (const team of [0, 1]) {
    const squad = r.ps.filter((p) => p.bot && p.team === team);
    assert.ok(squad.every((p) => Math.abs(p.x) < 32));
    assert.ok(squad.some((p) => p.y < -2));
    assert.ok(squad.some((p) => p.y > 3 && p.z > 5));
    assert.ok(squad.some((p) => p.z > 19));
    assert.ok(squad.some((p) => p.z < -14));
  }
});
test("日落港湾 / 两侧 C 门可步行和冲刺穿过，门柱与后方货箱仍挡弹", () => {
  for (const side of [-1, 1]) {
    const x = 26 * side;
    const distance = (dx) =>
      trace({ map, x: x + dx, y: 0, z: 15 }, [0, 0, 1], []).dist;
    assert.ok(distance(0) >= 10 && distance(0) < 11);
    assert.ok(distance(2.5) < 6 && distance(-2.5) < 6);
    for (const a of [0, Math.PI]) {
      const start = a ? 18 : 24;
      const p = {
        map,
        x,
        y: 0,
        z: start,
        ground: true,
        v: 0,
        dashWait: 120,
        dashAngle: a,
      };
      for (let i = 0; i < 15; i++) {
        move(p, { a, f: 1, r: 0 }, 1 / 30);
        p.dashWait--;
      }
      assert.ok(a ? p.z > 23 : p.z < 19);
      walk([x, 0, start], [x, 0, a ? 24 : 18]);
    }
    assert.ok(portRoute({ x, y: 0, z: 15 }, x, 24).length <= 18);
  }
});

test("日落港湾 / 渡船甲板横穿两端，靠海货物不再叠放", () => {
  for (const side of [-1, 1]) {
    const p = { map, x: -11 + side * 4, y: 0.18, z: 27.6, ground: true, v: 0 };
    for (let i = 0; i < 24; i++) move(p, { a: Math.PI, f: 1, r: 0 }, 1 / 30);
    assert.ok(p.z > 29.1 && p.z < 29.6 && Math.abs(p.y - 0.18) < 0.001);
    assert.ok(trace({ ...p, low: true }, [0, 0, 1], []).dist < 1);
    walk([p.x, 0.18, 29], [-11, 0.18, 28]);
  }
});

test("日落港湾 / 连桥转角挡住直冲，左转后仍能上桥", () => {
  const p = {
    map,
    x: 22.5,
    y: 0,
    z: 6.45,
    ground: true,
    v: 0,
    dashAngle: -Math.PI / 2,
    dashWait: 0,
  };
  const advance = (a, n) => {
    for (let i = 0; i < n; i++) {
      move(p, { a, f: 1, r: 0 }, 1 / 30);
      if (p.dashWait) p.dashWait--;
    }
  };
  advance(-Math.PI / 2, 54);
  p.dashWait = 120;
  advance(-Math.PI / 2, 18);
  assert.ok(p.x > 10.9 && p.x < 12 && p.y === 3.6);
  advance(Math.PI, 10);
  advance(-Math.PI / 2, 55);
  assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y - 3.6) < 1e-6 && p.ground);
});

test("日落港湾 / 遮挡剔除保留墙边露出的物件、两侧门洞和酒窖楼梯视野", () => {
  const eye = { x: -20, y: 1.55, z: 0 };
  const min = { x: -8, y: 0.5, z: -1.55 };
  const max = { x: -7, y: 2, z: -1.2 };
  assert.ok(obscured(eye, { min, max }));
  assert.ok(!obscured(eye, { min, max: { ...max, z: 5 } }));
  for (const x of [-26, 26]) {
    assert.ok(
      !obscured(
        { x, y: 1.55, z: 15 },
        {
          min: { x: x - 0.5, y: 0, z: 23.5 },
          max: { x: x + 0.5, y: 2, z: 24.5 },
        },
      ),
    );
  }
  const above = { min: { x: 5, y: 1, z: 3 }, max: { x: 7, y: 2, z: 3.5 } };
  assert.ok(!obscured({ x: 6, y: -1.65, z: 11 }, above));
  assert.ok(obscured({ x: -4, y: -1.65, z: 10 }, above));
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
