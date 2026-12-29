import test from "node:test";
import assert from "node:assert/strict";
import { plateSlot, visibleBody } from "../client/src/nameplates.ts";
import { layout } from "../shared/world.ts";

test("头顶标识使用视线判断，不受旧的距离限制或武器射程影响", () => {
  const eye = { x: 0, y: 1.55, z: 0 };
  const wall = { k: "wall", x: 104, y: 1.5, z: 0, w: 1, h: 3, d: 4 };
  for (const x of [1, 15, 29, 41, 101]) {
    const body = { x, y: 1.46, z: 0 };
    assert.ok(visibleBody(eye, body, [wall]));
    assert.ok(!visibleBody(eye, body, [{ ...wall, x: x / 2, w: 0.1 }]));
  }
});

test("日落港湾海岸远端可识别，出生点之间仍有遮挡", () => {
  const walls = layout("日落");
  const eye = { x: 27, y: 1.55, z: 19 };
  for (const z of [11, 21])
    assert.ok(visibleBody(eye, { x: -18, y: 1.46, z }, walls));
  assert.ok(!visibleBody(
    { x: -38.2, y: 1.55, z: 0 },
    { x: 38.2, y: 1.46, z: 0 },
    walls,
  ));
});

test("密集队列的角色标签在画面内错开", () => {
  const used = [];
  for (const x of [576, 607, 545, 584, 575, 570, 1, 1151]) {
    const slot = plateSlot(x, 315, 1152, used);
    assert.ok(slot.x >= 38 && slot.x <= 1152 - 38 && slot.y >= 43);
    for (const other of used)
      assert.ok(Math.abs(other.x - slot.x) >= 76 || Math.abs(other.y - slot.y) >= 43);
    used.push(slot);
  }
});
