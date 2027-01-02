import test from "node:test";
import assert from "node:assert/strict";
import { chime, prism } from "../client/src/chime.ts";

test("every five-kill cue has four separated attacks, with bass on the last", () => {
  for (const notes of [prism(5), chime(5, false), chime(5, true)]) {
    const strikes = notes.filter(n => !n.pan && n.from === n.to && n.gain >= 0.24);
    assert.equal(strikes.length, 4);
    for (let i = 1; i < 4; i++) {
      assert.ok(strikes[i].delay - strikes[i-1].delay >= 0.12);
      assert.ok(strikes[i-1].delay + strikes[i-1].length < strikes[i].delay);
    }
    const last = strikes[3];
    assert.ok(notes.some(n => n.to < 45 && Math.abs(n.delay - last.delay) < 0.01));
    assert.ok(last.length >= 0.45);
  }
});

test("prism tiers rise immediately and separate sweep from final impact", () => {
  let last = 0;
  for (let tier = 1; tier <= 5; tier++) {
    const notes = prism(tier);
    const core = notes.find(n => !n.pan && n.from === n.to);
    assert.ok(core && core.from > last && core.delay < 0.01);
    last = core.from;
    assert.ok(notes.every(n => n.delay + n.length < 1 && n.gain > 0));
    assert.ok(notes.some(n => n.pan < -0.6) && notes.some(n => n.pan > 0.6));
  }
  assert.ok(prism(4).some(n => n.to > 4 * n.from));
  assert.ok(prism(5).some(n => n.delay > 0.2 && n.to < 45));
  assert.deepEqual(prism(8), prism(5));
});

test("heavy confirmations keep the shot impact and two mechanical clicks", () => {
  for (let tier = 1; tier <= 5; tier++) {
    const notes = chime(tier, false);
    assert.ok(notes.some(n => !n.delay && !n.pan && n.from > 200 && n.to === 52));
    const clicks = notes.filter(n => n.type === "triangle" && !n.pan &&
      n.delay >= 0.05 && n.delay < 0.1 && n.from > n.to && n.length < 0.05);
    assert.equal(clicks.length, 2);
  }
});

test("four sweeps upward and five lands a second bass hit with a wide chord", () => {
  for (const bright of [true, false]) {
    assert.ok(chime(4, bright).some((n) => n.to > n.from * 2));
    const finale = chime(5, bright).filter((n) => n.delay > 0.2);
    assert.ok(finale.some((n) => n.to < 50 && n.pan === 0));
    assert.ok(finale.some((n) => n.pan < -0.4 && n.length > 0.45));
    assert.ok(finale.some((n) => n.pan > 0.4 && n.length > 0.45));
  }
});

test("both sound sets rise through five tiers with bounded tails", () => {
  for (const bright of [true, false]) {
    let pitch = 0;
    for (let n = 1; n <= 5; n++) {
      const notes = chime(n, bright);
      assert.ok(notes.some((note) => note.delay === 0 && note.pan === 0));
      const root = notes.find(
        (note) => note.from === note.to && note.pan === 0,
      );
      assert.ok(root && root.from > pitch);
      pitch = root.from;
      for (const note of notes) {
        assert.ok(note.delay + note.length < 0.9);
        assert.ok(note.gain > 0 && note.from > 0 && note.to > 0);
      }
    }
    assert.deepEqual(chime(99, bright), chime(5, bright));
  }
  assert.notDeepEqual(chime(1, true), chime(1, false));
});
