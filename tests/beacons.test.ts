import { test } from "node:test";
import assert from "node:assert/strict";
import { begin, step, sendState } from "../server/match.ts";
import {
  assignBeacons,
  collectBeacons,
  dropBeacon,
} from "../server/beacons.ts";
import { beaconHint } from "../client/src/beacons.ts";
import { move } from "../shared/world.ts";

function match() {
  const ps = [
    { id: "a", team: 0, kit: 0 },
    { id: "b", team: 1, kit: 0 },
  ];
  const events = [];
  const r = {
    ps,
    mode: "BEACON",
    goal: 1,
    duration: 60,
    emit: (...args) => events.push(args),
    lobby() {},
  };
  begin(r);
  r.ticks = 7;
  return { r, a: ps[0], b: ps[1], events };
}
test("a kill drops a beacon, only recovery scores and ends the match", () => {
  const { r, a, b, events } = match();
  a.u.fire = true;
  b.hp = 5;
  b.safe = 0;
  step(r);
  assert.equal(a.kills, 1);
  assert.equal(r.beacons.length, 1);
  assert.equal(r.winner, null);
  sendState(r);
  assert.equal(events.at(-1)[1].beacons[0].team, 1);
  a.x = b.x;
  a.z = b.z;
  step(r);
  assert.equal(r.winner, 0);
  assert.equal(a.objective, 75);
  assert.equal(r.beacons.length, 0);
  assert.equal(events.filter(([k]) => k === "collect").length, 1);
  begin(r);
  assert.deepEqual(r.beacons, []);
});
test("returns deny the enemy, expiry and disconnected players do not score", () => {
  const { r, a, b } = match();
  dropBeacon(r, b);
  r.ticks += 44;
  collectBeacons(r);
  assert.equal(r.beacons.length, 1);
  r.ticks++;
  b.off = true;
  collectBeacons(r);
  assert.equal(r.beacons.length, 1);
  b.off = false;
  collectBeacons(r);
  assert.equal(b.objective, 35);
  assert.equal(r.beacons.length, 0);
  dropBeacon(r, a);
  r.ticks += 450;
  collectBeacons(r);
  assert.equal(a.objective, 0);
  assert.deepEqual(r.scores, [0, 0]);
  assert.equal(r.beacons.length, 0);
});
test("contested beacon waits for a unique closest team, even with reversed roster", () => {
  const { r, a, b } = match();
  a.x = -1;
  b.x = 1;
  dropBeacon(r, { x: 0, y: 2, z: 0, team: 1 });
  r.ticks += 45;
  assert.equal(r.beacons[0].y, 0);
  collectBeacons(r);
  r.ps.reverse();
  collectBeacons(r);
  assert.equal(r.beacons.length, 1);
  a.x = 0;
  collectBeacons(r);
  assert.deepEqual(r.scores, [1, 0]);
});
test("日落港湾 / 梯边信标留在脚下，同层可拾取，离开边缘后落到摊位上", () => {
  const { r, a, b } = match();
  const map = "日落";
  const room = { ...r, map };
  Object.assign(b, { map, x: 22.7, y: 0, z: 6.45, pace: 1, v: 0, ground: true });
  const run = (yaw: number) =>
    move(b, { a: yaw, f: 1, r: 0, run: true }, 1 / 30);
  for (let i = 0; i < 17; i++) run(-Math.PI / 2);
  const { x, y, z } = b;
  for (let i = 0; i < 4; i++) run(0);
  assert.ok(b.ground && b.y > 1.6 && b.z < 5.5);
  dropBeacon(room, b);
  assert.equal(room.beacons[0].y, b.y);
  Object.assign(a, { map, x: 17.3, y: 0, z: 5.1 });
  collectBeacons(room);
  assert.equal(room.beacons.length, 1);
  Object.assign(a, { x, y, z });
  collectBeacons(room);
  assert.deepEqual(room.scores, [1, 0]);
  assert.equal(room.beacons.length, 0);

  run(0);
  assert.ok(!b.ground && b.y > 1.6);
  dropBeacon(room, b);
  assert.equal(room.beacons[0].y, 1.08);
});

test("floors and thin walls block collection", () => {
  const { r, a, b } = match();
  Object.assign(a, { x: 0, z: -9, y: 0 });
  dropBeacon(r, { x: 0, y: 4, z: -9, team: 1 });
  assert.equal(r.beacons[0].y, 3.2);
  collectBeacons(r);
  assert.equal(r.beacons.length, 1);
  a.y = 3.2;
  a.z = -7.7;
  r.beacons[0].z = -6.5;
  collectBeacons(r);
  assert.equal(r.beacons.length, 1);
});
test("guidance follows yaw, height and remaining seconds", () => {
  const b = { x: 5, y: 3, z: 0, team: 1, until: 450 };
  const me = { x: 0, y: 0, z: 0, team: 0 };
  assert.match(beaconHint([b], me, 30, 0).text, /^→ 夺取橙标.*上层.*14s/);
  assert.match(beaconHint([b], me, 449, Math.PI / 2).text, /^↑ .*1s/);
  assert.match(
    beaconHint([b], { ...me, team: 1 }, 30, 0).text,
    /蓝标解锁.*0.5s/,
  );
});
test("bots leave a beacon to two closer pursuing teammates", () => {
  const { r, a } = match();
  dropBeacon(r, { x: 0, y: 0, z: 0, team: 1 });
  Object.assign(a, { x: -8, bot: true, seed: 1 });
  const followers = [-3, -4].map((x, i) => ({
    ...a,
    x,
    id: "ally" + i,
    seed: i + 2,
  }));
  r.ps.push(...followers);
  assert.ok(!assignBeacons(r).has(a));
  followers[0].dead = 90;
  assert.equal(assignBeacons(r).get(a), r.beacons[0]);
  followers[0].dead = 0;
  r.calls[0] = { until: r.ticks + 30, followers: [followers[0].id] };
  assert.equal(assignBeacons(r).get(a), r.beacons[0]);
  assert.ok(!assignBeacons(r).has(followers[0]));
  r.calls[0] = null;
  dropBeacon(r, { x: 5, y: 0, z: 0, team: 1 });
  assert.equal(assignBeacons(r).get(a), r.beacons[1]);
});
test("first pursuit tick reserves two slots per team regardless of roster order", () => {
  for (const reverse of [false, true]) {
    const { r } = match();
    r.ai = true;
    r.ps = [];
    begin(r);
    r.ticks = 10;
    for (const team of [0, 1]) {
      r.ps
        .filter((p) => p.team === team)
        .forEach((p, i) => {
          Object.assign(p, { x: (team ? 1 : -1) * (12 - i), z: 0, safe: 0 });
        });
    }
    if (reverse) r.ps.reverse();
    dropBeacon(r, { x: 0, y: 0, z: 0, team: 1 });
    step(r);
    for (const team of [0, 1]) {
      const chasing = r.ps.filter((p) => p.team === team && p.beacon);
      assert.equal(chasing.length, 2);
      assert.ok(chasing.every((p) => Math.abs(p.x) < 7));
    }
  }
});
test("a bot prioritizes a nearby enemy beacon and secures it", () => {
  const { r, a, b } = match();
  Object.assign(a, { x: -6, z: 0, seed: 1, bot: true });
  b.off = true;
  dropBeacon(r, { x: 0, y: 0, z: 0, team: 1 });
  for (let i = 0; i < 70 && r.phase === "play"; i++) step(r);
  assert.equal(r.winner, 0);
});
