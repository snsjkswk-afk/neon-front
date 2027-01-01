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
      s.on("frame", (f) => {
        s.frame = f;
        if (f.d[s.uid]) s.self = f.d[s.uid];
      });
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
    // A replacement transport can arrive before the old one times out.
    const oldHost = a;
    const closed = once(oldHost, "disconnect");
    const handoff = once(b, "room");
    a = await enter({ resume: oldHost.token, code: oldHost.code });
    await closed;
    const [snapshot] = await handoff;
    assert.equal(a.uid, oldHost.uid);
    assert.equal(snapshot.host, a.uid);
    assert.equal(snapshot.ps.length, 2);
    assert.equal(snapshot.ps.find((q) => q.id === a.uid).off, false);
    const firstDrop = once(a, "room");
    b.close();
    await firstDrop;
    const resumed = once(a, "room");
    let d = await enter({ resume: b.token, code: b.code });
    await resumed;
    assert.equal(d.uid, b.uid);
    const ready = once(a, "room");
    d.emit("cmd", "ready");
    assert.ok((await ready)[0].ps.find((q) => q.id === d.uid).ready);
    const offline = once(a, "room");
    d.close();
    assert.ok((await offline)[0].ps.find((q) => q.id === d.uid).off);
    const denied = Promise.race([
      once(a, "msg").then(([message]) => message),
      once(a, "frame").then(() => "started"),
    ]);
    a.emit("cmd", "start");
    assert.equal(await denied, "好友已离线，请等待重连或邀请其他好友");
    d = await enter({ resume: b.token, code: b.code });
    assert.equal(d.uid, b.uid);
    a.emit("cmd", "start");
    await once(d, "frame");
    await wait(3050);
    const origin = d.frame.d[a.uid][0];
    let seen = once(d, "frame");
    a.emit("input", { a: Math.PI / 2, f: 1 });
    await seen;
    await wait(170);
    assert.ok(d.frame.d[a.uid][0] > origin + .2);
    // Rejoin inside the 450 ms input timeout, before sending fresh input.
    const pose = once(d, "frame");
    d.emit("input", { a: -0.85, b: 0.23, slot: 1, f: 1 });
    await pose;
    while (d.self?.[12] !== 1) await once(d, "frame");
    const previousId = d.uid;
    d.close();
    d = await enter({ resume: b.token, code: b.code });
    assert.equal(d.uid, previousId);
    for (let i = 0; i < 4; i++) {
      await once(d, "frame");
      const state = d.self;
      assert.deepEqual([state[3], state[4], state[12]], [-0.85, 0.23, 1]);
    }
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

test(
  "first player back after a full disconnect hosts the room and keeps it",
  { timeout: 8000 },
  async (t) => {
    const server = spawn(process.execPath, ["server/index.ts"], {
      env: { ...process.env, PORT: "3211" },
    });
    t.after(() => server.kill());
    await once(server.stdout, "data");
    async function join(options) {
      const socket = io("http://127.0.0.1:3211", { transports: ["websocket"] });
      t.after(() => socket.close());
      const identity = once(socket, "identity"),
        state = once(socket, "room");
      socket.emit("enter", options);
      const [id, token, code] = await identity;
      const [room] = await state;
      return { socket, id, token, code, room };
    }
    const a = await join({ create: true });
    const b = await join({ code: a.code });
    const transfer = once(b.socket, "room");
    a.socket.close();
    assert.equal((await transfer)[0].host, b.id);
    b.socket.close();
    // Wait for the last connection to close before restoring the first seat.
    await wait(100);
    const first = await join({ code: a.code, resume: a.token });
    assert.equal(first.id, a.id);
    assert.ok(first.room.ps.find((q) => q.id === b.id).off);
    assert.equal(first.room.host, a.id);
    const second = await join({ code: b.code, resume: b.token });
    assert.equal(second.room.host, a.id);
    assert.equal(second.room.ps.length, 2);
    const ready = once(second.socket, "room");
    second.socket.emit("cmd", "ready");
    assert.ok((await ready)[0].ps.find((q) => q.id === b.id).ready);
    const started = once(second.socket, "room");
    first.socket.emit("cmd", "start");
    assert.equal((await started)[0].phase, "play");
  },
);
