import test from "node:test";
import assert from "node:assert/strict";
import { move, trace } from "../shared/world.ts";
test("floor, wall, pulse, jump and steps", () => {
  let p = { x: -30, y: 0, z: 0, v: 0, low: false },
    u = { a: Math.PI / 2, f: 1, r: 0, jump: false };
  assert.equal(trace(p, [1, 0, 0], [{ ...p, x: -23 }]).hit.x, -23);
  assert.equal(trace(p, [-1, 0, 0], [{ ...p, x: -33 }]).hit, null);
  for (let i = 0; i < 10; i++) move(p, u, 1 / 30);
  assert.equal(p.y, 0);
  move(p, { ...u, jump: true }, 1 / 30);
  assert.ok(p.y > 0);
  Object.assign(p, { x: -21, y: 0, z: -9, v: 0 });
  for (let i = 0; i < 50; i++) move(p, u, 1 / 30);
  assert.ok(p.y > 3);
});
