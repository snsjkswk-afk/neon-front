import test from "node:test";
import assert from "node:assert/strict";
import { begin, queuePress, releaseInput, step } from "../server/match.ts";
import { TriggerFeedback, WeaponMotion } from "../client/src/gunfeel.ts";

function range(kit = 0) {
  const p = { id: "user", team: 0, kit };
  const enemy = { id: "target", team: 1, kit: 0 };
  const fx = [];
  const r = {
    mode: "TDM", goal: 10, duration: 60, ps: [p, enemy],
    lobby() {},
    emit(event, ...args) {
      if (event === "fx") fx.push(args);
    },
  };
  begin(r);
  r.ticks = 0;
  enemy.safe = 0;
  const advance = (n = 1) => {
    for (let i = 0; i < n; i++) step(r);
  };
  const click = (n = 1) => {
    p.u.fire = true;
    queuePress(p, r.ticks, n);
    p.u.fire = false;
    queuePress(p, r.ticks, undefined);
  };
  return { p, r, enemy, fx, advance, click };
}

test("短按松开后移开准星，仍按点击方向结算一次", () => {
  const { p, enemy, click, advance, fx } = range();
  click(73);
  p.u.a = 0;
  advance(8);
  assert.equal(enemy.hp, 76);
  assert.equal(p.ammo[0], 29);
  assert.equal(fx.length, 1);
  assert.equal(fx[0][3], 73);
  assert.equal(p.a, 0);
});

test("点射只缓冲冷却末段，提前点击不会缩短射击间隔或排成长队", () => {
  const { click, advance, fx } = range();
  click();
  advance();
  click(2);
  advance(5);
  assert.equal(fx.length, 1);
  click(3);
  advance(3);
  click(4);
  click(5);
  advance(2);
  assert.equal(fx.length, 2);
  advance(8);
  assert.deepEqual(fx.map(f => f[3]), [1, 3, 5]);
});

test("失焦、换弹、切枪、空弹匣和聚能短按不产生迟发射击", () => {
  for (const action of ["blur", "reload", "slot", "empty", "charge"]) {
    const { p, advance, click, fx } = range(action === "charge" ? 2 : 0);
    p.ammo[0]--;
    click();
    if (action === "blur") releaseInput(p);
    if (action === "reload") p.u.reload = true;
    if (action === "slot") p.u.slot = 1;
    if (action === "empty") p.ammo[0] = 0;
    advance(60);
    assert.equal(fx.length, 0, action);
  }
});

test("长按保留各武器原始射速、聚能与护盾规则", () => {
  for (const [kit, slot, first, next] of [
    [0, 0, 1, 5], [1, 0, 1, 3], [2, 0, 10, 38],
    [3, 0, 1, 21], [0, 1, 1, 7], [0, 2, 1, 210],
  ]) {
    const { p, r, fx, advance } = range(kit);
    p.u.slot = slot;
    p.u.fire = true;
    queuePress(p, r.ticks, 7);
    advance(first);
    assert.equal(fx.length, 1);
    advance(next - 1);
    assert.equal(fx.length, 1);
    advance();
    assert.equal(fx.length, 2);
    assert.equal(fx[1][3], undefined);
  }
});

test("首发立即反馈，乱序确认不重复，未预测的后续子弹正常反馈", () => {
  const trigger = new TriggerFeedback();
  const me = { slot: 0, kit: 0, energy: 30 };
  const u = { slot: 0 };
  const first = trigger.press(me, u, 0);
  assert.ok(first.local);
  assert.equal(trigger.press(me, u, 80).local, false);
  const second = trigger.press(me, u, 170);
  assert.ok(second.local);
  assert.equal(trigger.confirm(0, second.serial, 220), false);
  assert.equal(trigger.confirm(0, first.serial, 230), false);
  assert.equal(trigger.confirm(0, undefined, 420), true);
  for (const change of [{ energy: 0 }, { kit: 2 }, { dead: 1 }, { reload: 7 }, { slot: 2 }]) {
    assert.equal(trigger.press({ ...me, ...change }, u, 2000).local, false);
  }
});

test("五种枪械聚焦减震，切枪清除旧后坐力，停火完全回正", () => {
  for (const hz of [20, 30, 60, 144]) {
    for (const id of [0, 1, 2, 3, 4]) {
      const hip = new WeaponMotion(), ads = new WeaponMotion();
      hip.fire(id);
      ads.fire(id);
      hip.update(id, 1 / hz, 0, true);
      ads.update(id, 1 / hz, 1, true);
      assert.ok(hip.pitch > ads.pitch && ads.pitch > 0 && hip.glow > 0);
      ads.update(5, 1 / hz, 0, true);
      assert.equal(ads.back, 0);
      for (let i = 0; i < hz / 2; i++) hip.update(id, 1 / hz, 0, true);
      assert.deepEqual([hip.pitch, hip.back, hip.gap, hip.roll, hip.glow], [0, 0, 0, 0, 0]);
    }
  }
});
