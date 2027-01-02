import { strict as assert } from "node:assert";
import test from "node:test";
import * as T from "three";
import { streetBatch, streetFaces } from "../client/src/portFaces.ts";
import { pavement } from "../client/src/sceneBatch.ts";
import { obscured, staticObscured } from "../client/src/portSight.ts";

test("港湾遮挡 / 转身复用静态遮挡，移动视点和进入地下通道后重新判断", () => {
  const box = new T.Box3(new T.Vector3(-6, -3.2, 13.15), new T.Vector3(-5.2, -.8, 14.7));
  const eye = new T.Vector3(-9, 1.55, 1.25);
  assert.ok(staticObscured(eye, box));
  for (const x of [-9, -5.4, -9]) {
    for (const z of [1.25, 14, 1.25]) {
      for (const y of [1.55, -1.5, 1.55]) {
        eye.set(x, y, z);
        assert.equal(staticObscured(eye, box), obscured(eye, box));
        assert.equal(staticObscured(eye.clone(), box), obscured(eye, box));
      }
    }
  }
  assert.equal(staticObscured(eye.set(-5.4, -1.5, 14), box), false);
});

test("街区合批 / 走动、旋转、整批隐藏再出现，显示面与分区单独绘制一致", () => {
  const parts = [
    new T.BoxGeometry(2, 3, 5).translate(-8, 1, 0),
    new T.BoxGeometry(3, 5, 2).translate(0, 2, 2),
    new T.CylinderGeometry(1, 2, 3, 7).translate(8, 1, 0),
  ];
  const { geometry, caster, select } = streetBatch(parts);
  const depth = caster.index!.array.slice();
  let base = 0;
  const singles = parts.map((part) => {
    const offset = base;
    base += part.attributes.position.count;
    const faces = streetFaces(part, new T.BufferGeometry());
    return { part, offset, faces };
  });
  for (const x of [0, -11, 3, 10, -8, 0]) {
    const eye = new T.Vector3(x, 1.7, 5);
    for (const mask of [7, 2, 6, 1, 0, 5, 3, 7]) {
      const visible = (b: T.Box3) => !!(mask & (b.min.x < -5 ? 1 : b.min.x < 4 ? 2 : 4));
      const expected: number[] = [];
      singles.forEach(({ part, offset, faces }, i) => {
        if (!(mask & (1 << i)) || !faces(eye)) return;
        for (let j = 0; j < part.drawRange.count; j++)
          expected.push(part.index!.getX(j) + offset);
      });
      assert.equal(select(eye, visible), !!expected.length);
      const version = geometry.index!.version;
      select(eye, visible);
      assert.equal(geometry.index!.version, version);
      assert.deepEqual(Array.from(geometry.index!.array.slice(0, geometry.drawRange.count)), expected);
      assert.deepEqual(caster.index!.array, depth);
    }
  }
});

test("街区合批 / 大批次不截断高位顶点编号", () => {
  const a = new T.PlaneGeometry(1, 1);
  a.setAttribute("position", new T.Float32BufferAttribute(new Float32Array(65536 * 3), 3));
  a.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(65536 * 2), 2));
  a.setAttribute("normal", new T.Float32BufferAttribute(new Float32Array(65536 * 3), 3));
  const b = new T.PlaneGeometry(1, 1);
  const batch = streetBatch([a, b]);
  batch.select(new T.Vector3(0, 0, 2), () => true);
  assert.ok(batch.geometry.index!.array instanceof Uint32Array);
  assert.ok(batch.geometry.index!.array.includes(65539));
});

test("路面合批 / 保留楼梯开口、贴图坐标及投影", () => {
  const planes = [-3, 3].map(x => {
    const p = new T.PlaneGeometry(4, 4);
    p.rotateX(-Math.PI / 2).translate(x, .008, 0);
    return p;
  });
  const mesh = pavement(planes, new T.MeshStandardMaterial());
  assert.ok(mesh.receiveShadow);
  assert.equal(mesh.geometry.attributes.uv.count, 8);
  const ray = new T.Raycaster(new T.Vector3(0, 2, 0), new T.Vector3(0, -1, 0));
  assert.equal(ray.intersectObject(mesh).length, 0);
  ray.ray.origin.x = 3;
  assert.ok(ray.intersectObject(mesh).length > 0);
});
