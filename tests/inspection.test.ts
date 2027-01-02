import { strict as assert } from "node:assert";
import test from "node:test";
import * as T from "three";
import { Inspection, inspectionSeconds } from "../client/src/inspection.ts";
import { fitArms } from "../client/src/arms.ts";
import { mechanism } from "../client/src/weaponParts.ts";
import { gear } from "../shared/world.ts";

test("检视 / 六套动作分别取景，低帧率下四段机械声各播一次", () => {
  const poses = new Set<string>();
  for (const id of gear.keys()) {
    const action = new Inspection();
    const duration = inspectionSeconds[id];
    action.toggle(id, 5);
    const cues: number[] = [];
    for (let frame = 0; frame < 40; frame++) {
      const time = 5 + (frame / 40) * duration;
      action.update(time, id, false, true);
      if (action.cue) cues.push(action.cue);
      action.update(time, id, false, true);
      assert.equal(action.cue, 0);
      if (frame === 16) {
        assert.equal(action.travel, 1);
        assert.equal(action.reach, 1);
        poses.add([action.z, action.roll, action.yaw].join(","));
      }
    }
    assert.deepEqual(cues, [1, 2, 3, 4]);
    action.update(5 + duration + .001, id, false, true);
    assert.deepEqual(action, new Inspection());
  }
  assert.equal(poses.size, gear.length);
});

test("检视 / 长按停在侧屏，松手续播，再按平滑收回，战斗与切枪立即复位", () => {
  const a = new Inspection();
  a.toggle(0, 12, true);
  a.update(23, 0, false, true);
  assert.equal(a.scan, 1);
  assert.equal(a.cue, 0);
  assert.equal(a.reach, 0);
  const yaw = a.yaw;
  a.release(24);
  a.update(24, 0, false, true);
  assert.equal(a.yaw, yaw);
  a.toggle(0, 24);
  a.update(24.08, 0, false, true);
  assert.ok(Math.abs(a.yaw - yaw / 2) < 1e-6);
  a.update(24.17, 0, false, true);
  assert.deepEqual(a, new Inspection());
  for (const blocked of [false, true]) {
    a.toggle(1, 30, true);
    a.release(30.05);
    a.update(30.7, 1, false, false);
    assert.ok(a.travel > 0);
    a.update(30.8, blocked ? 1 : 4, blocked, false);
    assert.deepEqual(a, new Inspection());
  }
});

test("检视 / 左腕全程连接手套，右手握把固定，打断后活动件和护盾投影复原", () => {
  for (const id of gear.keys()) {
    const gun = new T.Group(), part = new T.Group();
    fitArms(gun, id, .083, .68, .15);
    const [hand, wrist, trigger] = gun.children;
    const grip = trigger.position.clone(), rest = hand.position.clone();
    const distance = wrist.position.distanceTo(rest);
    mechanism(gun, part, id, gear[id][2]);
    const origin = part.position.clone();
    const action = new Inspection();
    action.toggle(id, 0);
    for (let i = 0; i <= 40; i++) {
      action.update(i / 100 * inspectionSeconds[id], id, false, true);
      gun.userData.poseArms(0, action.reach, action.travel);
      gun.userData.mechanism(action, 0);
      assert.ok(Math.abs(wrist.position.distanceTo(hand.position) - distance) < 1e-6);
      assert.deepEqual(trigger.position, grip);
    }
    assert.ok(hand.position.distanceTo(rest) > .025);
    assert.ok(!origin.equals(part.position) || part.rotation.z !== 0);
    if (id === 5) assert.ok(gun.children.at(-1)!.visible);
    action.reset();
    gun.userData.poseArms(0, action.reach, action.travel);
    gun.userData.mechanism(action, 0);
    assert.deepEqual(hand.position, rest);
    assert.ok(part.position.equals(origin));
    assert.equal(Math.abs(part.rotation.z), 0);
    assert.equal(part.scale.x, 1);
    if (id === 5) assert.ok(!gun.children.at(-1)!.visible);
  }
});
