import test from "node:test";
import assert from "node:assert/strict";
import { bounds, layout, nearby } from "../shared/world.ts";

for (const map of ["日落", "深夜", "天际都市", "极地基地"]) {
  test(
    map + " movement grid preserves contacts and vaults in layout order",
    () => {
      const size = bounds(map),
        all = layout(map);
      let total = 0,
        count = 0;
      for (let x = -size.x; x <= size.x; x += 0.5)
        for (let z = -size.z; z <= size.z; z += 0.5) {
          const bucket = nearby(map, x, z);
          const contact = (b) =>
            Math.abs(b.x - x) < b.w / 2 + 1.55 &&
            Math.abs(b.z - z) < b.d / 2 + 1.55;
          assert.deepEqual(bucket.filter(contact), all.filter(contact));
          total += bucket.length;
          count++;
        }
      assert.ok(total / count < all.length / 2);
    },
  );
}
