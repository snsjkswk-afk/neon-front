import test from "node:test";
import assert from "node:assert/strict";
import { begin, step } from "../server/match.ts";
for (const mode of ["TDM", "ZONE", "FFA"])
  test("1 + 15 " + mode + " score, finish, restart", () => {
    let r = {
      mode,
      ps: [{ id: "user", kit: 0, team: 0 }],
      ai: true,
      goal: 5,
      duration: 60,
      emit() {},
      lobby() {},
      difficulty: 1,
    };
    begin(r);
    assert.equal(r.ps.length, 16);
    for (let i = 0; i < 2400 && r.phase === "play"; i++) step(r);
    assert.equal(r.phase, "end");
    assert.ok(r.ps.some((p) => p.score > 0));
    begin(r);
    assert.equal(r.ticks, -90);
    assert.ok(r.ps.every((p) => p.hp === 100 && !p.score));
  });
test("respawn at 90 ticks", () => {
  let r = {
    mode: "TDM",
    ps: [0, 1].map((team) => ({ id: String(team), team, kit: 0 })),
    goal: 10,
    duration: 60,
    emit() {},
    lobby() {},
  };
  begin(r);
  r.ticks = 5;
  let [a, b] = r.ps;
  a.z = b.z = 0;
  b.safe = 0;
  b.hp = 5;
  a.u.fire = true;
  step(r);
  assert.equal(a.kills, 1);
  a.u.fire = false;
  for (let i = 0; i < 90; i++) step(r);
  assert.equal(b.hp, 100);
  assert.ok(b.safe > 0);
});

function arena() {
  const r = {
    mode: "TDM",
    ps: [0, 1].map((team) => ({ id: String(team), team, kit: 0 })),
    goal: 10,
    duration: 60,
    emit() {},
    lobby() {},
  };
  begin(r);
  r.ticks = 5;
  return r;
}
test("dash travels 4.2 m, respects cooldown and walls", () => {
  const r = arena(),
    p = r.ps[0];
  const start = p.x;
  p.dashQueued = true;
  for (let i = 0; i < 7; i++) step(r);
  assert.ok(Math.abs(p.x - start - 4.2) < 0.001);
  p.dashQueued = true;
  step(r);
  assert.equal(p.dashWait, 113);
  assert.ok(Math.abs(p.x - start - 4.2) < 0.001);
  for (let i = 0; i < 113; i++) step(r);
  p.x = -29;
  p.z = 0;
  p.u.a = Math.PI;
  p.dashQueued = true;
  for (let i = 0; i < 7; i++) step(r);
  assert.ok(p.z > 3 && p.z < 4.42);
});
test("a second hit restarts recovery and health caps at 100", () => {
  const r = arena(),
    [a, b] = r.ps;
  b.safe = 0;
  for (let i = 0; i < 2; i++) {
    a.u.fire = true;
    step(r);
    a.u.fire = false;
    for (let j = 0; j < 119; j++) step(r);
    assert.equal(b.hp, 100 - 24 * (i + 1));
  }
  step(r);
  assert.equal(b.hp, 54);
  for (let i = 0; i < 90; i++) step(r);
  assert.equal(b.hp, 100);
});
