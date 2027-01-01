import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { pilot, distant, palette } from "../client/src/pilot.ts";
import { fitArms } from "../client/src/arms.ts";
import { device } from "../client/src/models.ts";
import { gear } from "../shared/world.ts";
import { batchPlayers } from "../client/src/combatDraw.ts";

function inspect(rig: T.Group) {
  let meshes = 0, vertices = 0;
  const bounds = new T.Box3();
  const colors = new Set<number>();
  const color = new T.Color();
  rig.updateMatrixWorld(true);
  rig.traverseVisible((node) => {
    if (!(node instanceof T.Mesh)) return;
    const { position, normal, color: paint } = node.geometry.attributes;
    assert.equal(position.count % 3, 0);
    assert.equal(normal.count, position.count);
    assert.equal(paint.count, position.count);
    assert.ok(position.array.every(Number.isFinite));
    assert.ok(normal.array.every(Number.isFinite));
    assert.ok(node.matrixWorld.elements.every(Number.isFinite));
    if (node.material.isMeshBasicMaterial)
      for (let i = 0; i < paint.count; i++)
        colors.add(color.fromBufferAttribute(paint, i).getHex());
    bounds.expandByObject(node, true);
    meshes++;
    vertices += position.count;
  });
  return { meshes, vertices, bounds, colors };
}

test("角色 / 三套装甲的克隆骨架、武器挂点和膝关节可独立活动", () => {
  for (const hero of [true, false]) {
    for (const skin of [0, 1, 2]) {
      const model = pilot(0, skin, hero);
      const { rig, body, head, legs, shield, mount } = model;
      assert.deepEqual(rig.children, [body, ...legs, shield]);
      assert.equal(body.children[0], head);
      assert.equal(body.children.at(-1), mount);
      assert.equal(shield.visible, false);
      assert.equal(mount.children.length, 0);
      const { meshes, bounds } = inspect(rig);
      assert.equal(meshes, 10);
      assert.ok(bounds.min.y >= -0.01 && bounds.min.y < 0.02);
      assert.ok(bounds.max.y > 1.8 && bounds.max.y < 1.96);
      const clone = rig.clone();
      clone.children[0].children[0].rotation.x = 0.4;
      clone.children[0].children.at(-1)!.add(new T.Group());
      for (const index of [1, 2]) {
        const leg = clone.children[index];
        assert.ok(leg instanceof T.Bone && leg.children[0] instanceof T.Bone);
        leg.rotation.x = 1.27;
        leg.children[0].rotation.x = -0.18;
      }
      assert.equal(inspect(clone).meshes, meshes);
      assert.equal(head.rotation.x, 0);
      assert.equal(mount.children.length, 0);
      assert.equal(legs[0].children[0].rotation.x, 0);
    }
  }
});

test("角色 / 近远模型沿用阵营灯色，远景只需两次绘制", () => {
  for (const team of [0, 1]) {
    const light = team ? 0xff4425 : 0x26deff;
    const far = inspect(distant(team));
    assert.equal(far.meshes, 2);
    assert.ok(far.vertices <= 1600);
    assert.ok(far.colors.has(light));
    for (const skin of [0, 1, 2]) {
      const near = inspect(pilot(team, skin).rig);
      assert.ok(near.colors.has(light));
      assert.ok(!near.colors.has(team ? 0x26deff : 0xff4425));
      assert.ok(Math.abs(near.bounds.min.y - far.bounds.min.y) < 0.01);
      assert.ok(Math.abs(near.bounds.max.x - far.bounds.max.x) < 0.07);
    }
  }
});

test("角色 / 全阵营、远景和六件实际装备预热无需扩充顶点缓冲", () => {
  const scene = new T.Scene();
  const prepare = batchPlayers(scene, new T.Camera(), new Map(), () => true);
  for (const team of [0, 1]) {
    for (const skin of [0, 1, 2]) prepare(pilot(team, skin).rig, () => {});
    prepare(distant(team), () => {});
  }
  const batches = scene.children.filter((node) => node instanceof T.BatchedMesh);
  assert.equal(batches.length, 2);
  for (const id of gear.keys()) {
    const model = device(id);
    assert.equal(inspect(model).meshes, 2);
    assert.equal(model.userData.poseArms, undefined);
    prepare(model, () => {});
  }
  for (const batch of batches) {
    assert.equal(batch.geometry.attributes.position.count, batch.castShadow ? 81920 : 12288);
    assert.equal(batch.instanceCount, 0);
    assert.equal(batch.visible, false);
  }
});

test("第一人称 / 三种装甲换装后灯色匹配，跨武器复用几何且姿态独立", () => {
  const primary = new T.Group(), sidearm = new T.Group();
  fitArms(primary, 0, .083, .68, .15);
  fitArms(sidearm, 4, .06, .35, .077);
  for (const skin of [0, 2, 1, 0]) {
    primary.userData.poseArms(skin);
    const { meshes, colors, vertices } = inspect(primary);
    assert.equal(meshes, 6);
    assert.ok(vertices < 18000);
    assert.deepEqual([...colors], [palette(0, skin, true).light]);
    const wrist = primary.children[1];
    const sleeve = wrist.children[0];
    primary.userData.poseArms(skin);
    assert.equal(wrist.children[0], sleeve);
    sidearm.userData.poseArms(skin);
    const other = sidearm.children[1].children[0];
    assert.notEqual(sleeve, other);
    assert.equal((sleeve.children[0] as T.Mesh).geometry, (other.children[0] as T.Mesh).geometry);
    sidearm.userData.poseArms((skin + 1) % 3);
    assert.deepEqual(inspect(primary).colors, colors);
  }
});

test("第一人称 / 检视、充能和聚焦时两臂保持肘部朝向，腕关节紧贴手套", () => {
  for (const id of gear.keys()) {
    const gun = new T.Group();
    fitArms(gun, id, .08, .55, .12);
    gun.scale.setScalar(.82);
    for (const [x, y, z, rx, ry, rz] of [
      [.243, -.186, -.757, .038, .275, 0],
      [.033, -.08, -.819, .038, 1.46, 0],
      [.243, -.281, -.757, -.402, .67, 1.045],
      [0, -.121, -.772, 0, 0, 0],
    ]) {
      gun.position.set(x, y, z);
      gun.rotation.set(rx, ry, rz);
      gun.updateMatrix();
      gun.userData.poseArms(id % 3);
      gun.updateMatrixWorld();
      for (const [index, sign] of [[0, -1], [2, 1]]) {
        const hand = gun.children[index], wrist = gun.children[index + 1];
        assert.ok(hand.position.distanceTo(wrist.position) < .085);
        const elbow = new T.Vector3(sign * .46, -.68, -.24);
        const along = new T.Vector3(0, 1, 0).transformDirection(wrist.matrixWorld);
        const expected = elbow.sub(wrist.getWorldPosition(new T.Vector3())).normalize();
        assert.ok(along.dot(expected) > .99999);
        assert.ok(Math.abs(wrist.quaternion.length() - 1) < 1e-6);
      }
    }
  }
});
