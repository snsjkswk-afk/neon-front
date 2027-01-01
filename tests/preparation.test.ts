import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { mergeParts } from "../client/src/geometryBatch.ts";
import { staged, menuPreparation } from "../client/src/preparation.ts";

test("场景拼装 / 同一几何重复使用、不同缩放与旋转时保留顶点、法线、颜色和 UV", () => {
  const shape = new T.BoxGeometry(2, 1, 3);
  const original = shape.attributes.position.array.slice();
  const parts = [
    shape,
    new T.SphereGeometry(1, 8, 5).toNonIndexed(),
    shape,
  ].map((geo, i) => {
    const mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color: [0x1f99ca, 0xaf3201, 0x1166fe][i] }),
    );
    mesh.position.set(i * 3, 1, i - 2);
    mesh.scale.set(1 + i, 0.43, 2);
    mesh.rotation.set(0.2 * i, 0.75, 0.12);
    mesh.updateMatrix();
    return mesh;
  });
  const merged = mergeParts(parts);
  assert.equal(merged.index, null);
  let offset = 0;
  for (const mesh of parts) {
    const g = mesh.geometry.index
      ? mesh.geometry.toNonIndexed()
      : mesh.geometry.clone();
    g.applyMatrix4(mesh.matrix);
    for (const name of ["position", "normal", "uv"]) {
      const attr = g.attributes[name];
      const start = offset * attr.itemSize;
      assert.deepEqual(
        merged.attributes[name].array.slice(start, start + attr.array.length),
        attr.array,
      );
    }
    const color = Float32Array.from(mesh.material.color.toArray());
    for (let i = 0; i < g.attributes.position.count; i++) {
      assert.deepEqual(
        merged.attributes.color.array.slice(3 * offset, 3 * offset + 3),
        color,
      );
      offset++;
    }
  }
  assert.equal(merged.attributes.position.count, offset);
  assert.deepEqual(shape.attributes.position.array, original);
});

test("场景准备 / 立即进入、中途进入、准备完成后进入都只建一次地图", () => {
  for (const amount of [0, 1, 2, 3, 9]) {
    const work: number[] = [];
    const job = staged(function* () {
      for (let i = 0; i < 3; i++) {
        work.push(i);
        yield;
      }
      return { ready: true };
    });
    for (let i = 0; i < amount; i++) job.advance();
    const map = job.get();
    assert.equal(map.ready, true);
    assert.equal(job.advance(), true);
    assert.equal(job.get(), map);
    assert.deepEqual(work, [0, 1, 2]);
  }
});

test("菜单准备 / 等待 GPU 时不阻塞，进局暂停，回菜单继续，重复调度不重复执行", async () => {
  const callbacks: Array<(deadline: { timeRemaining: () => number }) => void> =
    [];
  const win = globalThis.window;
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      requestIdleCallback: (fn) => callbacks.push(fn),
    },
  });
  try {
    let allowed = true;
    let release: () => void;
    const fence = new Promise<void>((resolve) => {
      release = resolve;
    });
    const log: number[] = [];
    function* steps() {
      log.push(1);
      yield;
      log.push(2);
      yield fence;
      log.push(3);
    }
    const run = menuPreparation(steps(), () => allowed);
    const tick = () => callbacks.shift()!({ timeRemaining: () => 0 });
    run();
    run();
    assert.equal(callbacks.length, 1);
    tick();
    allowed = false;
    tick();
    assert.deepEqual(log, [1]);
    allowed = true;
    run();
    tick();
    run();
    assert.equal(callbacks.length, 0);
    allowed = false;
    release!();
    await fence;
    assert.deepEqual(log, [1, 2]);
    allowed = true;
    run();
    tick();
    run();
    assert.deepEqual(log, [1, 2, 3]);
    assert.equal(callbacks.length, 0);
  } finally {
    if (win)
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        value: win,
      });
    else Reflect.deleteProperty(globalThis, "window");
  }
});
