import { test } from "node:test";
import assert from "node:assert/strict";
import { begin, step, sendState } from "../server/match.ts";
import { beaconTarget, collectBeacons, dropBeacon } from "../server/beacons.ts";
import { beaconHint } from "../client/src/beacons.ts";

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
  a.x = -8;
  const followers = [-3, -4].map((x) => ({ ...a, x, beacon: r.beacons[0] }));
  r.ps.push(...followers);
  assert.equal(beaconTarget(r, a), null);
  followers[0].dead = 90;
  assert.equal(beaconTarget(r, a), r.beacons[0]);
});
test("a bot prioritizes a nearby enemy beacon and secures it", () => {
  const { r, a, b } = match();
  Object.assign(a, { x: -6, z: 0, seed: 1, bot: true });
  b.off = true;
  dropBeacon(r, { x: 0, y: 0, z: 0, team: 1 });
  for (let i = 0; i < 70 && r.phase === "play"; i++) step(r);
  assert.equal(r.winner, 0);
});
