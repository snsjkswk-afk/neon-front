import { io } from "socket.io-client";
import { once } from "node:events";
import { spawn } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
const wait = (ms) => new Promise((res) => setTimeout(res, ms));
test(
  "room isolation, teams, resume, host transfer and movement",
  { timeout: 12000 },
  async (t) => {
    const server = spawn(process.execPath, ["server/index.ts"], {
      env: { ...process.env, PORT: "3210" },
    });
    t.after(() => server.kill());
    await once(server.stdout, "data");
    async function enter(o) {
      let s = io("http://localhost:3210", { transports: ["websocket"] });
      t.after(() => s.close());
      s.on("room", (r) => (s.room = r));
      s.on("frame", (f) => (s.frame = f));
      s.emit("enter", o);
      [s.uid, s.token, s.code] = await once(s, "identity");
      return s;
    }
    let a = await enter({ create: true, ai: false }),
      b = await enter({ code: a.code }),
      c = await enter({ create: true });
    await wait(80);
    assert.deepEqual(
      a.room.ps.map((q) => q.team),
      [0, 1],
    );
    assert.equal(c.room.ps.length, 1);
    b.close();
    await wait(80);
    let d = await enter({ resume: b.token, code: b.code });
    assert.equal(d.uid, b.uid);
    d.emit("cmd", "ready");
    await wait(80);
    a.emit("cmd", "start");
    await once(d, "frame");
    await wait(3050);
    let seen = once(d, "frame");
    a.emit("input", { a: Math.PI / 2, f: 1 });
    await seen;
    await wait(170);
    assert.ok(d.frame.d[a.uid][0] > -28);
    let teammate = await enter({ code: a.code });
    let leaked = false;
    d.on("rally", () => (leaked = true));
    c.on("rally", () => (leaked = true));
    const marker = once(teammate, "rally");
    a.emit("rally");
    const [mark] = await marker;
    assert.equal(mark.by, a.uid);
    await wait(100);
    assert.equal(leaked, false);
    teammate.close();
    await wait(100);
    a.close();
    await wait(100);
    assert.equal(d.room.host, d.uid);
    assert.equal(c.room.phase, "lobby");
  },
);
