import test from "node:test";
import assert from "node:assert/strict";
import { begin, step } from "../server/match.ts";

test("天际都市 / 对侧巡逻目标不会让队友折回出生点正前方", (t) => {
  // Select a patrol behind the shop on the opposite side of the lane.
  t.mock.method(Math, "random", () => 0.1);
  for (const team of [0, 1]) {
    const r = {
      mode: "TDM", map: "天际都市", ai: true, difficulty: 1,
      goal: 50, duration: 90, ps: [{ id: "player", kit: 0, team }],
      emit() {}, lobby() {},
    };
    begin(r);
    r.ticks = -1;
    const allies = r.ps.filter((q) => q.bot && q.team === team);
    for (let i = 0; i < 60; i++) {
      step(r);
      for (const q of allies) {
        if (Math.abs(q.x) < 28.2 && Math.abs(q.x) > 20)
          assert.ok(Math.abs(q.z) >= 0.8, `队友挡住出口 ${q.x}, ${q.z}`);
      }
    }
    assert.ok(allies.some((q) => Math.abs(q.x) < 20));
  }
});

for (const map of ["日落", "深夜", "天际都市", "极地基地"]) {
  test(map + " / TDM allies clear both bunker exits and yield the centre", (t) => {
    // Seed 60 sent a night patrol back through (-24, 0) on tick 37.
    let seed = 60;
    t.mock.method(Math, "random", () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    });
    for (const team of [0, 1]) {
      const r = {
        mode: "TDM",
        map,
        ai: true,
        difficulty: 1,
        goal: 50,
        duration: 90,
        ps: [{ id: "player", kit: 0, team }],
        emit() {},
        lobby() {},
      };
      begin(r);
      r.ticks = -1;
      const start = Math.abs(r.ps[0].x);
      const allies = r.ps.filter((q) => q.bot && q.team === team);
      assert.equal(allies.length, 7);
      for (let tick = 0; tick < 40; tick++) {
        step(r);
        for (const q of allies) {
          if (Math.abs(q.x) < start)
            assert.ok(Math.abs(q.z) >= 0.8, `team ${team}, tick ${tick}: ${q.x}, ${q.z}`);
        }
      }
      assert.ok(allies.every((q) => Math.abs(q.x) < start - 1.7));
      for (const side of [-1, 1])
        assert.ok(allies.filter((q) => q.z * side > 1).length >= 2);
    }
  });
}
