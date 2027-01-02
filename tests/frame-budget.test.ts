import { strict as assert } from "node:assert";
import test from "node:test";
import { FrameBudget } from "../client/src/frameBudget.ts";

function second(b: FrameBudget, fps: number, active = true, missed = 0) {
  for (let i = 0; i < fps; i++) b.sample((i < missed ? 2000 : 1000) / fps);
  return b.finish(active);
}

test("帧时间 / 高刷下用连续慢帧触发，波动时不反复调整画面比例", () => {
  const b = new FrameBudget();
  second(b, 165, false);
  assert.equal(second(b, 165, true, 2), false);
  assert.equal(second(b, 165, true, 46), false);
  assert.equal(second(b, 165, true, 46), true);
  assert.equal(b.goal, 165);
  assert.equal(b.scale, .88);
  assert.ok(b.p95 > 12);
  for (let i = 0; i < 6; i++) assert.equal(second(b, 165), false);
  assert.equal(second(b, 165), true);
  for (let i = 0; i < 30; i++) second(b, 165);
  assert.equal(b.scale, 1);
});

test("帧时间 / 目标不超过实测刷新率，固定比例、切到后台和暂停不会降画质", () => {
  const b = new FrameBudget();
  b.configure(144);
  second(b, 60, false);
  for (let i = 0; i < 3; i++) second(b, 60);
  assert.equal(b.goal, 60);
  assert.equal(b.scale, 1);
  second(b, 30);
  b.interrupt();
  b.sample(2000);
  assert.equal(b.finish(true), false);
  assert.equal(second(b, 30), false);
  for (let i = 0; i < 3; i++) second(b, 20, false);
  assert.equal(b.scale, 1);
  b.configure(0);
  second(b, 165, false);
  for (let i = 0; i < 10; i++) second(b, 30);
  assert.equal(b.scale, 1);
});

test("帧时间 / 手动设置是分辨率调整目标，过载有下限，关闭后恢复原比例", () => {
  const b = new FrameBudget();
  b.configure(90);
  second(b, 144, false);
  for (let i = 0; i < 8; i++) second(b, 100);
  assert.equal(b.goal, 90);
  assert.equal(b.scale, 1);
  for (let i = 0; i < 18; i++) second(b, 30);
  assert.equal(b.scale, .7);
  b.configure(0);
  assert.equal(b.scale, 1);
});
