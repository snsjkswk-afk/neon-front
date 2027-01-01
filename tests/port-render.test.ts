import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { streetFaces } from "../client/src/portFaces.ts";
import { obscured } from "../client/src/portSight.ts";
import { mergeParts } from "../client/src/geometryBatch.ts";

test("港湾渲染 / 混合索引拼装保留接缝、三角形顺序和全景投影", () => {
  const wall = new T.Mesh(new T.BoxGeometry(3, 2, 4));
  wall.position.set(-4, 1, 2);
  const arch = new T.Mesh(new T.CylinderGeometry(0.4, 1, 2, 8));
  arch.rotation.z = 0.22;
  const rock = new T.Mesh(new T.IcosahedronGeometry(0.7));
  const window = wall.clone();
  window.position.set(3, 2, 1);
  window.scale.set(1, 0.6, 0.1);
  const parts = [wall, rock, arch, window];
  const flat = mergeParts(parts);
  const compact = mergeParts(parts, true);
  const full = compact.index!;
  const copy = full.array.slice();
  assert.ok(compact.attributes.position.count < flat.attributes.position.count);
  assert.equal(full.count, flat.attributes.position.count);
  const expanded = compact.toNonIndexed();
  for (const name of ["position", "color", "uv", "normal"])
    assert.deepEqual(expanded.attributes[name].array, flat.attributes[name].array);

  const low = new T.BufferGeometry();
  const originalView = streetFaces(flat, new T.BufferGeometry());
  const compactView = streetFaces(compact, low);
  assert.notEqual(compact.index, full);
  for (const x of [-9, -2, 0, 5, 14, 0, -9]) {
    const eye = new T.Vector3(x, x * 0.4, -x);
    assert.equal(compactView(eye), originalView(eye));
    assert.equal(compact.drawRange.count, flat.drawRange.count);
    assert.equal(low.index, compact.index);
    assert.equal(low.drawRange.count, flat.drawRange.count);
    for (let i = 0; i < flat.drawRange.count; i++)
      assert.equal(compact.index!.getX(i), full.getX(flat.index!.getX(i)));
  }
  assert.deepEqual(full.array, copy);
});

test("港湾渲染 / 大街区超过 16 位索引范围时最后一面不折回起点", () => {
  const box = new T.Mesh(new T.BoxGeometry());
  const blocks = Array(2731).fill(box);
  const merged = mergeParts(blocks, true);
  const count = merged.attributes.position.count;
  assert.equal(count, 65544);
  assert.ok(merged.index!.array instanceof Uint32Array);
  const update = streetFaces(merged, new T.BufferGeometry());
  update(new T.Vector3(-5, -5, -5));
  const drawn = merged.index!.array.slice(0, merged.drawRange.count);
  assert.ok(drawn.includes(count - 1));
  assert.equal(drawn.length, blocks.length * 18);
});

test("港湾渲染 / 转身复用索引，越过墙面或切画质仍保留所有朝向玩家的面", () => {
  const wall = new T.BoxGeometry(2, 2, 2).toNonIndexed();
  const baked = new T.BufferGeometry();
  const update = streetFaces(wall, baked);
  const positions = wall.attributes.position;
  for (const x of [4, 1, 0, -1, -4, 12]) {
    for (const y of [2, -3, 0]) {
      const eye = new T.Vector3(x, y, -x);
      update(eye);
      const version = wall.index!.version;
      update(eye);
      assert.equal(wall.index!.version, version);
      assert.equal(wall.index, baked.index);
      assert.equal(wall.drawRange.count, baked.drawRange.count);
      const ids = new Set(wall.index!.array.slice(0, wall.drawRange.count));
      for (let i = 0; i < positions.count; i++) {
        const point = new T.Vector3().fromBufferAttribute(positions, i);
        const normal = new T.Vector3().fromBufferAttribute(
          wall.attributes.normal,
          i,
        );
        assert.equal(ids.has(i), normal.dot(eye.clone().sub(point)) >= 0);
      }
    }
  }
});

test("港湾渲染 / 斜屋顶保持完整，不参与轴向墙面剔除", () => {
  const roof = new T.BoxGeometry().toNonIndexed().rotateX(0.21).rotateY(0.45);
  const update = streetFaces(roof, new T.BufferGeometry());
  assert.ok(update(new T.Vector3(2, 3, 4)));
  assert.equal(roof.drawRange.count, roof.attributes.position.count);
});

test("港湾渲染 / 跨楼板接缝遮住酒架，三处楼梯开口不遮挡", () => {
  assert.ok(
    obscured(
      { x: -9, y: 1.55, z: 1.25 },
      {
        min: { x: -6, y: -3.2, z: 13.15 },
        max: { x: -5.2, y: -0.8, z: 14.7 },
      },
    ),
  );
  for (const [x, z] of [
    [6, 8],
    [-20, 15],
    [20, 15],
  ]) {
    assert.ok(
      !obscured(
        { x, y: 1.55, z },
        {
          min: { x: x - 0.1, y: -0.25, z: z - 0.1 },
          max: { x: x + 0.1, y: -0.1, z: z + 0.1 },
        },
      ),
    );
  }
});
