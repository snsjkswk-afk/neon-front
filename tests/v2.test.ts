import { test } from "node:test";
import assert from "node:assert/strict";
import { move, layout, pads, padsFor, zonesFor, trace } from "../shared/world.ts";
import { begin, fill, removePlayer, spawn, step } from "../server/match.ts";
import { settle, fresh, level } from "../client/src/career.ts";
function game(mode, map = "日落", ai = false) {
  const r = {
    mode,
    map,
    ai,
    goal: 5,
    duration: 60,
    difficulty: 3,
    ps: (ai ? [0] : [0, 1]).map((team) => ({ id: String(team), team, kit: 0 })),
    emit() {},
    lobby() {},
  };
  begin(r);
  r.ticks = 0;
  return r;
}
test("slide requires momentum and ends on release", () => {
  const p = game("TDM").ps[0],
    u = { ...p.u, f: 1, run: true };
  for (let i = 0; i < 8; i++) move(p, u, 1 / 30);
  move(p, { ...u, low: true }, 1 / 30);
  assert.ok(p.slide > 0.5);
  move(p, u, 1 / 30);
  assert.equal(p.slide, 0);
  move(p, { ...u, low: true }, 1 / 30);
  assert.equal(p.slide, 0);
});
test("jump pad reaches upper deck; low crate can be vaulted", () => {
  const p = game("TDM").ps[0];
  [p.x, p.z] = pads[0];
  move(p, { ...p.u, jump: true }, 1 / 30);
  assert.ok(p.v > 12);
  Object.assign(p, { x: -19, z: -2, v: 0, ground: true, y: 0 });
  for (let i = 0; i < 18; i++) move(p, { ...p.u, f: 1, jump: i === 0 }, 1 / 30);
  assert.ok(p.x > -18.5 && p.y >= 1.3);
});
test("core follows holder and resets on elimination", () => {
  const r = game("CORE"),
    p = r.ps[0];
  p.x = 0;
  r.ticks = 28;
  step(r);
  assert.equal(r.object.holder, p.id);
  assert.equal(r.scores[0], 1);
  p.x = 2;
  step(r);
  assert.equal(r.object.x, 2);
  p.dead = 90;
  step(r);
  assert.equal(r.object.holder, null);
});
test("same-tick backfill cannot transfer the core to the opposing team", () => {
  const r = game("CORE");
  r.ai = true;
  fill(r);
  const opponent = r.ps[1];
  const carrier = r.ps.find((p) => p.bot && p.team === 0);
  carrier.x = carrier.z = 0;
  r.ticks = 27;
  step(r);
  assert.equal(r.object.holder, carrier.id);

  const joiner = { id: "late", team: 0, kit: 0 };
  r.ps.push(joiner);
  removePlayer(r, carrier);
  spawn(r, joiner, true);
  assert.deepEqual(r.object, { x: 0, z: 0, holder: null, team: -1 });
  removePlayer(r, opponent);
  fill(r);
  const replacement = r.ps.find((p) => p.seed === carrier.seed);
  assert.equal(replacement.team, 1);
  assert.notEqual(replacement.id, carrier.id);
  step(r);
  assert.equal(r.object.holder, null);
  assert.deepEqual(r.scores, [0, 0]);

  joiner.x = joiner.z = 0;
  step(r);
  assert.equal(r.object.holder, joiner.id);
  removePlayer(r, replacement);
  assert.equal(r.object.holder, joiner.id);
  removePlayer(r, joiner);
  assert.equal(r.object.holder, null);
});

test("bot IDs stay unique across repeated substitutions and rematches", () => {
  const r = game("TDM", undefined, true);
  const seen = new Set(r.ps.map((p) => p.id));
  for (let i = 0; i < 32; i++) {
    if (i === 16) begin(r);
    const bot = r.ps.find((p) => p.bot);
    removePlayer(r, bot);
    fill(r);
    const next = r.ps.find((p) => p.seed === bot.seed);
    assert.equal(seen.has(next.id), false);
    seen.add(next.id);
    assert.equal(r.ps.length, 16);
  }
});

test("every isolated bot can collect the unclaimed core from its spawn", () => {
  for (const map of ["日落", "天际都市", "极地基地"]) {
    for (let seed = 1; seed <= 15; seed++) {
      const r = game("CORE", map, true);
      const bot = r.ps.find((p) => p.seed === seed);
      r.ps = [bot];
      for (let i = 0; i < 270 && !r.object.holder; i++) step(r);
      assert.equal(r.object.holder, bot.id, map + " bot " + seed);
    }
  }
});
test("escort moves, contest stops, delivery grants bonus", () => {
  const r = game("ESCORT"),
    [p, q] = r.ps;
  p.x = 0;
  step(r);
  const x = r.object.x;
  assert.ok(x > 0);
  q.x = 0;
  step(r);
  assert.equal(r.object.x, x);
  assert.ok(r.contested);
  p.x = r.object.x = 22.99;
  step(r);
  assert.equal(r.winner, 0);
});
test("timed challenge ends on clock and supports draw", () => {
  const r = game("TIME");
  r.ticks = 1799;
  step(r);
  assert.equal(r.winner, -1);
});
test("training only creates five passive targets", () => {
  const r = game("TRAIN", "极地基地", true);
  assert.equal(r.ps.length, 6);
  for (let i = 0; i < 110; i++) step(r);
  assert.ok(r.ps.every((p) => !p.u.fire && p.hp === 100));
});
test("local XP, daily reward and equipment progress are idempotent", () => {
  const p = { kit: 1, score: 100, best: 3, assists: 0, kills: 3 },
    c = fresh();
  const r = { mode: "TDM", matchId: "a" };
  assert.equal(settle(c, r, p, true, "day"), 210);
  assert.equal(settle(c, r, p, true, "day"), 0);
  r.matchId = "b";
  assert.equal(settle(c, r, p, true, "day"), 130);
  assert.equal(level(c), 2);
  r.matchId = "c";
  assert.equal(settle(c, r, p, true, "day"), 250);
  assert.ok(c.badges.includes("三连胜"));
  assert.equal(c.mastery[1], 15);
  assert.equal(settle(c, { mode: "TRAIN", matchId: "d" }, p, true), 0);
});
for (const map of ["日落", "天际都市", "极地基地"])
  test(map + " independent geometry and 16-player simulation", () => {
    const r = game("FUN", map, true);
    assert.equal(r.ps.length, 16);
    if (map !== "日落") assert.notDeepEqual(layout(map), layout("日落"));
    for (let i = 0; i < 520 && r.phase === "play"; i++) step(r);
    assert.ok(
      r.ps.every((p) => Number.isFinite(p.x + p.y + p.z) && p.y >= -3.5),
    );
    assert.ok(r.ps.some((p) => p.x > -15 && p.x < 15));
  });

test("city stairs reach both galleries, polar side doors and harbour underpass are traversable", () => {
  function walk(map, x, z, a, ticks) {
    const p = game("TDM", map).ps[0];
    Object.assign(p, { x, z, y: 0, v: 0, ground: true });
    for (let i = 0; i < ticks; i++) move(p, { ...p.u, f: 1, a }, 1 / 30);
    return p;
  }
  for (const side of [-1, 1]) {
    for (const z of [-7.3, 7.3]) {
      const p = walk("天际都市", side * 18.5, z, (-side * Math.PI) / 2, 93);
      assert.ok(Math.abs(p.x) < 2 && p.y === 3.2);
    }
    assert.ok(walk("极地基地", side * 14, 9, 0, 90).z < -7);
  }
  assert.ok(walk("日落", -23, 15, Math.PI / 2, 110).y < -2.9);
  assert.equal(walk("天际都市", -23, 15, Math.PI / 2, 25).y, 0);
});

test("objectives, launch pads and ground escort path are clear", () => {
  for (const map of ["日落", "天际都市", "极地基地"]) {
    for (const [x, z] of [...padsFor(map), ...zonesFor(map)]) {
      assert.ok(
        !layout(map).some(
          (b) =>
            b.y + b.h / 2 > 0 &&
            b.y - b.h / 2 < 1.82 &&
            Math.abs(x - b.x) < b.w / 2 + 0.34 &&
            Math.abs(z - b.z) < b.d / 2 + 0.34,
        ),
      );
    }
    const line = trace({ map, x: -26, z: 0, y: 0 }, [1, 0, 0], []);
    if (map === "日落") assert.ok(Math.abs(line.dist - 13.15) < .001);
    else assert.ok(line.dist >= 52);
  }
});

test("training targets fit all arena layouts", () => {
  for (const map of ["日落", "天际都市", "极地基地"]) {
    const r = game("TRAIN", map, true);
    for (const p of r.ps) {
      assert.ok(
        !layout(map).some(
          (b) =>
            b.y + b.h / 2 > 0 &&
            b.y - b.h / 2 < 1.82 &&
            Math.abs(p.x - b.x) < b.w / 2 + 0.34 &&
            Math.abs(p.z - b.z) < b.d / 2 + 0.34,
        ),
        map + " " + p.id,
      );
    }
  }
});
