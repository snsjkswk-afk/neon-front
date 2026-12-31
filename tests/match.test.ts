import test from "node:test";
import assert from "node:assert/strict";
import { begin, fill, spawn, step, releaseInput } from "../server/match.ts";

test("substitutes and respawns avoid occupied team spawn points", () => {
  for (const team of [0, 1]) {
    const r = {
      mode: "TDM",
      ai: true,
      ps: [{ id: "host", team, kit: 0 }],
      emit() {},
      lobby() {},
    };
    begin(r);
    const unique = () => new Set(r.ps.map((p) => [p.x, p.z].join())).size;
    const removed = r.ps.find((p) => p.bot && p.team === team);
    r.ps.splice(r.ps.indexOf(removed), 1);
    const joiner = { id: "late", team, kit: 0 };
    r.ps.push(joiner);
    spawn(r, joiner, true);
    assert.equal(unique(), 16, "human replacement");
    r.ps.shift();
    fill(r);
    assert.equal(unique(), 16, "bot backfill");
    spawn(r, joiner);
    assert.equal(unique(), 16, "respawn");
  }
});
for (const mode of ["TDM", "ZONE", "FFA", "HOT"])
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
for (const [kit, gap] of [[0, 5], [2, 38], [3, 21]]) {
  test(`kit ${kit} retains its firing interval across weapon swaps`, () => {
    for (const alternate of [null, 1, 2]) {
      const r = arena(), p = r.ps[0];
      p.kit = kit;
      spawn(r, p);
      const shots = [];
      for (let i = 0; i < 60 && shots.length < 2; i++) {
        p.u.slot = alternate && i === shots[0] + 1 ? alternate : 0;
        p.u.fire = p.u.slot === 0;
        const ammo = p.ammo[0];
        step(r);
        if (p.ammo[0] < ammo) shots.push(i);
      }
      assert.equal(shots[1] - shots[0], gap, `alternate slot ${alternate}`);
    }
  });
}

test("a shotgun cooldown permits sidearm fire and resets on respawn", () => {
  const r = arena(), p = r.ps[0];
  p.kit = 3;
  spawn(r, p);
  p.u.fire = true;
  step(r);
  p.u.slot = 1;
  for (let i = 0; i < 7; i++) step(r);
  assert.equal(p.ammo[1], 14);
  spawn(r, p);
  p.u.fire = true;
  step(r);
  assert.equal(p.ammo[0], 8);
});

test("a jump released before the tick is consumed once and expires on timeout", () => {
  const r = arena();
  const [fresh, stale] = r.ps;
  fresh.last = Date.now();
  stale.last = fresh.last - 500;
  stale.dashQueued = true;
  const origin = stale.x;
  fresh.jumpQueued = stale.jumpQueued = true;
  fresh.u.jump = stale.u.jump = false;
  step(r);
  assert.ok(fresh.y > 0);
  assert.equal(fresh.u.jump, false);
  assert.equal(stale.y, 0);
  assert.equal(stale.dashWait, 0);
  assert.equal(stale.x, origin);
  assert.ok(r.ps.every((p) => !p.jumpQueued));
  for (let i = 0; i < 30; i++) step(r);
  assert.ok(r.ps.every((p) => p.ground && p.y === 0));
});
test("focus loss keeps aim and slot but cancels pending actions and charge", () => {
  const r = arena(), p = r.ps[0];
  p.jumpQueued = p.dashQueued = true;
  p.charge = 9;
  const view = { a: 0.7, b: -0.2, slot: 1 };
  releaseInput(p, { ...view, fire: true, jump: true, f: 1 });
  assert.equal(p.charge, 0);
  assert.deepEqual(p.u, { ...view, f: 0, r: 0 });
  step(r);
  assert.equal(p.dashWait, 0);
  assert.equal(p.y, 0);
  assert.equal(p.slot, 1);
  p.dashQueued = true;
  step(r);
  assert.equal(p.dashWait, 120);
  releaseInput(p);
  step(r);
  assert.equal(p.dashWait, 119);
});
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
test("hotspot scores only exclusive control and rotates at 45 seconds", () => {
  const r = arena();
  r.mode = "HOT";
  r.ticks = 28;
  const [p, q] = r.ps;
  p.x = p.z = 0;
  step(r);
  assert.deepEqual(r.scores, [1, 0]);
  q.x = q.z = 0;
  r.ticks = 58;
  step(r);
  assert.equal(r.contested, true);
  assert.deepEqual(r.scores, [1, 0]);
  r.ticks = 1349;
  step(r);
  assert.deepEqual(r.zones, [-1, -1, -1]);
  q.z = -18;
  r.ticks = 1378;
  step(r);
  assert.deepEqual(r.scores, [1, 1]);
});

import { rally } from "../server/bots.ts";
test("team rally is bounded, expires, and clears on restart", () => {
  const r = arena();
  r.ai = true;
  r.difficulty = 1;
  begin(r);
  const p = r.ps[0];
  assert.equal(rally(r, p), undefined);
  r.ticks = 1;
  const call = rally(r, p);
  assert.equal(call.followers.length, 2);
  assert.equal(rally(r, p), undefined);
  step(r);
  const followers = r.ps.filter((q) => q.order === call);
  assert.equal(followers.length, 2);
  assert.ok(followers.every((q) => q.team === p.team && q.bot));
  r.ticks = call.until - 1;
  step(r);
  assert.ok(followers.every((q) => !q.order));
  r.mode = "FFA";
  assert.equal(rally(r, p), undefined);
  begin(r);
  assert.deepEqual(r.calls, [null, null]);
});
test("report counts actual health lost, keeps best streak, resets on restart", () => {
  const r = arena(),
    [a, b] = r.ps;
  b.hp = 7;
  b.safe = 0;
  a.u.fire = true;
  step(r);
  assert.equal(a.damage, 7);
  assert.equal(a.best, 1);
  a.u.fire = false;
  for (let i = 0; i < 92; i++) step(r);
  assert.equal(a.damage, 7);
  begin(r);
  assert.equal(a.damage + a.best + a.objective, 0);
});
