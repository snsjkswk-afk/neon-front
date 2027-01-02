import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { lamps, halos } from "../client/src/districtGlow.ts";
import { portLight } from "../client/src/portLight.ts";
import { layout } from "../shared/world.ts";

test("light fields follow the district geometry without changing collision data", () => {
  for (const map of ["天际都市", "极地基地", "深夜"]) {
    const blocks = layout(map);
    const original = structuredClone(blocks);
    const plan = lamps(blocks);
    assert.ok(plan.length > 0 && plan.length < 128);
    assert.ok(
      plan.every(
        (l) => Math.abs(l.x) < 34 && Math.abs(l.z) < 24 && l.radius > 0,
      ),
    );
    assert.deepEqual(blocks, original);
    const group = new T.Group();
    halos(group, plan);
    assert.equal(group.children.length, 1);
    const batch = group.children[0] as T.Points<
      T.BufferGeometry,
      T.ShaderMaterial
    >;
    assert.equal(batch.geometry.attributes.position.count, plan.length);
    assert.ok(batch.material.depthTest && !batch.material.depthWrite);
  }
  const [shop] = layout("天际都市").filter((b) => b.k === "store");
  const before = lamps([shop]);
  const after = lamps([{ ...shop, x: shop.x + 1 }]);
  assert.equal(before.length, 12);
  after.forEach((l, i) => assert.equal(l.x, before[i].x + 1));
});

test("static shadows survive quality switches and rebuild on context restore", () => {
  const domElement = new EventTarget();
  const prior = new T.WebGLRenderTarget();
  let bound = prior,
    renders = 0;
  const renderer = {
    domElement,
    getRenderTarget: () => bound,
    setRenderTarget: (target: T.WebGLRenderTarget) => {
      bound = target;
    },
    render(scene: T.Scene) {
      assert.notEqual(bound, prior);
      assert.ok(bound.depthTexture);
      assert.equal(scene.children.length, 1);
      renders++;
    },
  };
  const lighting = portLight(
    renderer as unknown as T.WebGLRenderer,
    new T.Texture(),
    true,
  );
  lighting.add(new T.BoxGeometry());
  for (const quality of [1, 1, 3, 2, 0, 1]) lighting.update(quality);
  assert.equal(renders, 1);
  assert.equal(bound, prior);
  domElement.dispatchEvent(new Event("webglcontextrestored"));
  lighting.update();
  assert.equal(renders, 2);
  assert.equal(bound, prior);
});
