import test from "node:test";
import assert from "node:assert/strict";
import { begin, step } from "../server/match.ts";

for (const map of ["日落", "深夜", "天际都市", "极地基地"]) {
  test(map + " / TDM allies clear both bunker exits and yield the centre", () => {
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
          if (Math.abs(q.x) < start) assert.ok(Math.abs(q.z) >= 0.8);
        }
      }
      assert.ok(allies.every((q) => Math.abs(q.x) < start - 1.7));
      for (const side of [-1, 1])
        assert.ok(allies.filter((q) => q.z * side > 1).length >= 2);
    }
  });
}
