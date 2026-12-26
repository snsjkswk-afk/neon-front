import test from "node:test";
import assert from "node:assert/strict";
import { begin, step } from "../server/match.ts";

function duel(mode, reverse) {
  const events = [];
  const a = { id: "a", team: 0, kit: 0 };
  const b = { id: "b", team: 1, kit: 0 };
  const r = {
    mode,
    goal: 1,
    duration: 60,
    ps: [a, b],
    emit: (...args) => events.push(args),
    lobby() {},
  };
  begin(r);
  r.ticks = 7;
  for (const p of r.ps) {
    p.hp = 5;
    p.safe = 0;
    p.u.fire = true;
  }
  if (reverse) r.ps.reverse();
  return { r, a, b, events };
}

for (const reverse of [false, true]) {
  for (const mode of ["TDM", "FFA"]) {
    test(`${mode} simultaneous lethal shots trade at match point (reverse=${reverse})`, () => {
      const { r, a, b, events } = duel(mode, reverse);
      step(r);
      for (const p of [a, b]) {
        assert.equal(p.kills, 1);
        assert.equal(p.deaths, 1);
        assert.equal(p.dead, 90);
        assert.equal(p.ammo[0], 29);
        assert.equal(p.damage, 5);
      }
      assert.equal(events.filter(([k]) => k === "kill").length, 2);
      assert.equal(r.winner, null);
      assert.equal(r.phase, "play");
      if (mode === "TDM") assert.deepEqual(r.scores, [1, 1]);
      for (let i = 0; i < 90; i++) step(r);
      assert.ok(r.ps.every((p) => !p.dead && p.hp === 100));
      b.safe = 0;
      b.hp = 5;
      a.u.fire = true;
      step(r);
      assert.equal(r.winner, mode === "FFA" ? a.id : a.team);
    });
  }

  test(`shield activated this tick blocks incoming damage (reverse=${reverse})`, () => {
    const { r, b } = duel("TDM", reverse);
    b.u.slot = 2;
    step(r);
    assert.equal(b.hp, 5);
    assert.equal(b.shield, 90);
  });

  test(`focus fire credits one kill and caps damage (reverse=${reverse})`, () => {
    const { r, a, b, events } = duel("TDM", reverse);
    b.u.fire = false;
    b.hp = 30;
    const c = structuredClone(a);
    c.id = "c";
    c.kit = 1;
    a.x = c.x = 24;
    a.z = -1;
    c.z = 1;
    for (const p of [a, c]) p.u.a = Math.atan2(b.x - p.x, p.z - b.z);
    if (reverse) r.ps.unshift(c);
    else r.ps.push(c);
    step(r);
    assert.equal(a.kills, 1);
    assert.equal(c.assists, 1);
    assert.equal(a.damage + c.damage, 30);
    for (const [, id, , rays] of events.filter(([k]) => k === "fx")) {
      const shooter = id === a.id ? a : c;
      assert.equal(
        rays.reduce((sum, ray) => sum + ray[4], 0),
        shooter.damage,
      );
    }
    assert.equal(events.filter(([k]) => k === "kill").length, 1);
    assert.deepEqual(r.scores, [1, 0]);
  });
}

test("shotgun pellets cannot score multiple kills on one victim", () => {
  const { r, a, b, events } = duel("TDM", false);
  a.kit = 3;
  a.x = 26;
  b.u.fire = false;
  step(r);
  const rays = events.find(([name]) => name === "fx")[3];
  assert.equal(rays.length, 8);
  assert.equal(
    rays.reduce((sum, ray) => sum + ray[4], 0),
    5,
  );
  assert.equal(a.kills, 1);
  assert.equal(b.deaths, 1);
});
