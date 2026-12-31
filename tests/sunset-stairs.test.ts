import { test } from "node:test";
import assert from "node:assert/strict";
import { alignStairs, dashCooldown, dashTicks, move } from "../shared/world.ts";

const map = "日落";

test("日落港湾 / 从侧边进楼梯只能迈上一级，沿梯脚移动后仍能上楼", () => {
  const p = { map, x: 21.37, y: 0, z: 7.96, pace: 1, v: 0, ground: true };
  const forward = { a: 0, f: 1, r: 0, run: true };
  for (let i = 0; i < 4; i++) move(p, forward, 1 / 30);
  assert.equal(p.y, 0);
  assert.ok(p.z >= 7.74);
  for (let i = 0; i < 3; i++) move(p, { ...forward, a: Math.PI / 2 }, 1 / 30);
  move(p, forward, 1 / 30);
  assert.ok(p.ground && p.z < 7.74 && p.y > 0 && p.y <= 0.23);
});

test("日落港湾 / 同一踏步朝上和朝下起跳不额外叠加台阶高度", () => {
  for (const hz of [20, 30, 60, 144]) {
    const p = { map, x: 22.7, y: 0, z: 6.45, v: 0, ground: true, pace: 1 };
    const u = { a: -Math.PI / 2, f: 1, r: 0, run: true };
    for (let i = 0; i < 14; i++) move(p, u, 1 / 30);
    const up = { ...p }, down = { ...p };
    for (let i = 0; i < Math.floor(0.25 * hz); i++) {
      move(up, { ...u, jump: i === 0 }, 1 / hz);
      move(down, { ...u, a: -u.a, jump: i === 0 }, 1 / hz);
      assert.ok(up.x < p.x && down.x > p.x && up.y > p.y);
      assert.ok(Math.abs(up.y - down.y) < 1e-6);
    }
  }
});

// Include the outer edges where the parapet, café and hotel rail used to snag.
const flights = [
  [22.7, 0, 6.45, 12.1, 3.6, 6.45],
  [22.7, 0, 5.91, 12.1, 3.6, 5.91],
  [-12.3, 0, 8.4, -1.5, 3.6, 8.4],
  [6, -3.2, 12.9, 6, 0, 3.2],
  [-15.25, -3.2, 15, -25, 0, 15],
  [15.25, -3.2, 15, 25, 0, 15],
  [15.25, -3.2, 13.5, 25, 0, 13.5],
  [22.55, 0, -11.4, 12.1, 3.6, -11.4],
  [-22.55, 0, -11.4, -12.1, 3.6, -11.4],
  [26.52, 0, -30.25, 33, 2, -30.25],
  [33, 2, -29.9, 33, 3.6, -24.2],
  [32.4, 2, -29.9, 32.4, 3.6, -24.2],
];

for (const hz of [20, 30, 60, 120, 144]) {
  test(`日落港湾 / ${hz} Hz 九段楼梯双向跑动和贴边通行不腾空、不突跳`, () => {
    for (const [x, y, z, tx, ty, tz] of flights) {
      const p = { map, x, y, z, v: 0, ground: true, pace: 1 };
      const distance = Math.hypot(tx - x, tz - z);
      const ticks = Math.ceil(distance * hz / 8.6);
      for (const sign of [1, -1]) {
        const a = Math.atan2(tx - x, z - tz) + (sign < 0 ? Math.PI : 0);
        for (let i = 0; i < ticks; i++) {
          const before = p.y;
          move(p, { a, f: 1, r: 0, run: true }, 1 / hz);
          const rise = sign * (p.y - before);
          assert.ok(p.ground && p.v === 0);
          assert.ok(rise >= -1e-6 && rise <= 0.4 * 8.6 / hz + 1e-6);
        }
        assert.ok(Math.abs(p.y - (sign > 0 ? ty : y)) < 1e-6);
        const travel = Math.hypot(p.x - x, p.z - z);
        assert.ok(Math.abs(travel - (sign > 0 ? distance : 0)) < 8.6 / hz + 1e-6);
      }
    }
  });
}

test("日落港湾 / 酒窖三出口冲刺不被跨级拦停，延迟预测与梯面一致", () => {
  for (const [x, y, z, tx, , tz] of flights.filter((f) => f[1] < 0)) {
    const a = Math.atan2(tx - x, z - tz);
    const u = { a, f: 1, r: 0 };
    const p = { map, x, y, z, v: 0, ground: true, dashAngle: a, dashWait: dashCooldown };
    for (let i = 0; i < dashTicks; i++) {
      const ghost = { ...p };
      move(ghost, u, 1 / 30);
      move(ghost, u, 0.066 - 1 / 30);
      const client = { ...p, x: ghost.x, z: ghost.z };
      alignStairs(client, p.x, p.z);
      assert.ok(Math.abs(client.y - ghost.y) < 0.001);
      move(p, u, 1 / 30);
      p.dashWait--;
      assert.ok(p.ground);
      assert.ok(Math.abs(Math.hypot(p.x - x, p.z - z) - (i + 1) * 0.6) < 1e-6);
    }
  }
});

test("日落港湾 / 梯面停步稳定，跳跃和从侧面走下仍能离地", () => {
  const p = { map, x: 22.7, y: 0, z: 6.45, v: 0, ground: true, pace: 1 };
  const u = { a: -Math.PI / 2, f: 1, r: 0, run: true };
  for (let i = 0; i < 17; i++) move(p, u, 1 / 30);
  p.pace = 0;
  const y = p.y;
  for (let i = 0; i < 60; i++) move(p, { ...u, f: 0 }, 1 / 60);
  assert.ok(p.ground && p.y === y && y > 1 && y < 3);
  const jump = { ...p };
  move(jump, { ...u, jump: true }, 1 / 30);
  assert.ok(!jump.ground && jump.v > 0 && jump.y > y);
  p.pace = 1;
  for (let i = 0; i < 6; i++) move(p, { ...u, a: 0 }, 1 / 30);
  assert.ok(!p.ground && p.v < 0 && p.y < y);
});
