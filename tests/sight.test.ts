import assert from "node:assert/strict";
import test from "node:test";
import { eye, layout, ray, trace } from "../shared/world.ts";

for (const map of ["霓虹港湾", "天际都市", "极地基地", "深夜", "日落"]) {
  test(map + " grid rays agree with exhaustive geometry", () => {
    let seed = 858;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    const cases = [];
    const axes = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 0],
      [1, 0, 1],
      [-1, 0, -1],
    ];
    for (let i = 0; i < 6000; i++) {
      const edge = i % 3 === 0;
      const p = {
        map,
        x: edge ? 4 * Math.floor(rand() * 20 - 10) : rand() * 80 - 40,
        z: edge ? 4 * Math.floor(rand() * 16 - 8) : rand() * 64 - 32,
        y: i % 2 ? 0 : rand() * 10 - 3,
        low: i % 7 === 0,
      };
      const v = edge
        ? axes[(i / 3) % axes.length]
        : [rand() - 0.5, (rand() - 0.5) * 0.35, rand() - 0.5];
      const dir = v.map((x) => x / (Math.hypot(...v) || 1));
      cases.push({ p, dir });
    }
    function exhaustive(p, dir) {
      let dist = 90;
      for (const b of layout(map))
        dist = Math.min(dist, ray(p.x, eye(p), p.z, dir, b));
      return dist;
    }
    for (const { p, dir } of cases)
      assert.equal(trace(p, dir, []).dist, exhaustive(p, dir));
    if (process.env.BENCH_RAYS) {
      for (const fn of [exhaustive, (p, dir) => trace(p, dir, []).dist]) {
        const times = [];
        let sum = 0;
        for (let run = 0; run < 9; run++) {
          const start = performance.now();
          for (const { p, dir } of cases) sum += fn(p, dir);
          times.push(performance.now() - start);
        }
        console.log(
          map,
          fn.name || "grid",
          times.sort((a, b) => a - b)[4].toFixed(2),
          "ms",
          sum,
        );
      }
    }
  });
}
