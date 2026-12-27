import { test } from "node:test";
import assert from "node:assert/strict";
import { layout, move, padsFor, trace, zonesFor, bounds } from "../shared/world.ts";
import { escortZ } from "../shared/sunset.ts";
import { begin, spawn, step } from "../server/match.ts";

const maps = ["日落", "深夜", "天际都市", "极地基地"];
function player(map, x, z) {
  return { map, x, z, y: 0, v: 0, ground: true };
}
function walk(p, a, ticks) {
  for (let i = 0; i < ticks; i++) move(p, { a, f: 1, r: 0 }, 1 / 30);
}
function clear(map, x, z) {
  const block = layout(map).find(
    (b) =>
      Math.abs(x - b.x) < b.w / 2 + 0.34 &&
      Math.abs(z - b.z) < b.d / 2 + 0.34 &&
      b.y + b.h / 2 > 0.001 &&
      b.y - b.h / 2 < 1.82,
  );
  assert.ok(!block, `${map} ${x},${z}: ${block?.k}`);
  const p = player(map, x, z);
  move(p, { a: 0, f: 0, r: 0 }, 1 / 30);
  assert.ok(p.ground && p.y === 0);
}
for (const map of maps) {
  test(map + " / objectives, pads and escort lane", () => {
    for (const [x, z] of [...zonesFor(map), ...padsFor(map)]) clear(map, x, z);
    for (let i = -92; i <= 92; i++) clear(map, i / 4, map === "日落" ? escortZ(i / 4) : 0);
  });
  test(map + " / cover stops both shots and movement", () => {
    const city = map === maps[2];
    const p = player(map, city ? 4.6 : 0, city ? 11 : 0);
    const distance = [4.175, 5.25, 2.05, 4.5][maps.indexOf(map)];
    assert.ok(Math.abs(trace(p, [0, 0, 1], []).dist - distance) < 0.001);
    const start = p.z;
    walk(p, Math.PI, 45);
    assert.ok(Math.abs(p.z - start - distance + 0.34) < 0.2);
  });
  test(map + " / all modes, opening roster, respawns and simulation", () => {
    for (const mode of [
      "TDM",
      "FFA",
      "ZONE",
      "HOT",
      "TIME",
      "FUN",
      "TRAIN",
      "CORE",
      "ESCORT",
    ]) {
      const r = {
        mode,
        map,
        ai: true,
        difficulty: 1,
        goal: 50,
        duration: 90,
        ps: [{ id: "p", team: 0, kit: 0 }],
        emit() {},
        lobby() {},
      };
      begin(r);
      const n = mode === "TRAIN" ? 6 : 16;
      assert.equal(r.ps.length, n, mode);
      assert.equal(new Set(r.ps.map((p) => [p.x, p.z].join())).size, n, mode);
      for (const p of r.ps) {
        clear(map, p.x, p.z);
        spawn(r, p);
        clear(map, p.x, p.z);
      }
      r.ticks = -1;
      for (let i = 0; i < 150; i++) step(r);
      for (const p of r.ps)
        assert.ok(
          Math.abs(p.x) <= bounds(map).x - 0.6 &&
            Math.abs(p.z) <= bounds(map).z - 0.6 &&
            p.y >= (map === "日落" ? -3.21 : -3.01) &&
            p.y < 15,
          mode,
        );
    }
  });
}
test("access to container tops, both boat decks and elevated galleries", () => {
  for (const side of [-1, 1]) {
    const a = (-side * Math.PI) / 2;
    const cargo = player(undefined, side * 16, -16.3);
    walk(cargo, a, 35);
    walk(cargo, 0, 14);
    assert.ok(cargo.z < -18.5 && cargo.y === 2.7);
    for (const s of [-1, 1]) {
      const boat = player(maps[1], side * 11.6, s * 5.9);
      walk(boat, a, 86);
      assert.ok(boat.x * side < -4 && boat.y === 2.05);
      const train = player(maps[2], side * 17.6, s * 4.95);
      walk(train, a, 52);
      walk(train, s > 0 ? Math.PI : 0, 13);
      assert.ok(Math.abs(train.z) > 7 && train.y === 3.2);
    }
  }
});
