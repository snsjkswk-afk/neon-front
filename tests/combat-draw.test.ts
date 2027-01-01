import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { batchPlayers, tracers } from "../client/src/combatDraw.ts";

test("战斗渲染 / 切画质、切模型、退出和反射不残留上帧人物", () => {
  const scene = new T.Scene(),
    camera = new T.Camera(),
    rig = new T.Group();
  const material = new T.MeshStandardMaterial({ vertexColors: true });
  const body = new T.Mesh(new T.BoxGeometry().toNonIndexed(), material);
  const helmet = body.clone();
  const shield = new T.Mesh(
    body.geometry,
    new T.MeshBasicMaterial({ transparent: true }),
  );
  const hidden = body.clone();
  hidden.visible = false;
  rig.add(body, helmet, shield, hidden);
  rig.position.set(2, 3, 4);
  scene.add(rig);
  let enabled = true;
  const players = new Map([["player", { rig }]]);
  batchPlayers(scene, camera, players, () => enabled);
  function begin() {
    scene.updateMatrixWorld();
    scene.onBeforeRender(null, scene, camera, null);
  }
  function end() {
    scene.onAfterRender(null, scene, camera, null);
  }
  begin();
  const batch = scene.children.find((m) => m instanceof T.BatchedMesh);
  assert.ok(batch);
  assert.equal(batch.instanceCount, 2);
  const pose = new T.Matrix4();
  batch.getMatrixAt(0, pose);
  assert.deepEqual(pose, body.matrixWorld);
  assert.ok(!body.visible && shield.visible);
  scene.onAfterRender(null, scene, new T.Camera(), null);
  assert.ok(!body.visible);
  end();
  assert.ok(body.visible && !hidden.visible);
  rig.remove(helmet);
  begin();
  assert.ok(!batch.getVisibleAt(1));
  end();
  enabled = false;
  begin();
  assert.ok(!batch.visible && body.visible);
  end();
  enabled = true;
  rig.add(helmet);
  begin();
  assert.ok(batch.visible && batch.getVisibleAt(1));
  end();
  players.clear();
  begin();
  assert.ok(!batch.visible);
  end();
});

test("战斗渲染 / 连续弹道复用同一批，淡出后重置位置和颜色", () => {
  const scene = new T.Scene();
  const pool = tracers(scene);
  const start = new T.Vector3(0, 1, 0);
  const target = new T.Vector3(0, 1, 10);
  for (let i = 0; i < 60; i++) pool.launch(start, target, 1, 0xff0000, 0.9);
  pool.update(0.01);
  assert.equal(scene.children.length, 1);
  const mesh = scene.children[0] as T.InstancedMesh;
  assert.equal(mesh.count, 50);
  pool.update(0.2);
  assert.ok(!mesh.visible && mesh.count === 0);
  pool.launch(start, target.set(4, 1, 0), 0.5, 0x00ffff, 0.8);
  pool.update(0.01);
  const color = new T.Color(),
    matrix = new T.Matrix4();
  mesh.getColorAt(0, color);
  mesh.getMatrixAt(0, matrix);
  assert.equal(mesh.count, 1);
  assert.equal(color.getHex(), 0x00ffff);
  assert.deepEqual(
    new T.Vector3().setFromMatrixPosition(matrix),
    new T.Vector3(2, 1, 0),
  );
});
