import test from "node:test";
import assert from "node:assert/strict";
import { chime } from "../client/src/chime.ts";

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
