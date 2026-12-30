import { io } from "socket.io-client";
import { once } from "node:events";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
const server = spawn(process.execPath, ["server/index.ts"], {
  env: { ...process.env, PORT: "3221" },
});
const clients = [];
const timer = setTimeout(() => {
  console.error("16-client timeout", clients.length, clients[0]?.room?.phase, clients[0]?.room?.scores);
  server.kill();
  process.exit(1);
}, 50000);
let loop,
  frames = 0,
  code,
  bytes = 0,
  start,
  inputs = 0,
  delay = [],
  rate = [];
try {
  await once(server.stdout, "data");
  for (let i = 0; i < 16; i++) {
    const s = io("http://127.0.0.1:3221", { transports: ["websocket"] });
    clients.push(s);
    s.on("room", (r) => (s.room = r));
    s.on("frame", (f) => {
      frames++;
      bytes += JSON.stringify(f).length;
      s.t = f.t;
      if (f.d[s.uid]) s.pos = f.d[s.uid];
      if (!i && f.rate) rate.push(f.rate);
    });
    s.on("pongNF", (t) => delay.push(Date.now() - t));
    s.emit("enter", {
      name: "Client " + i,
      create: !i,
      code,
      ai: false,
      // Fixed aim needs a clear center lane. Sunset has covered spawns.
      map: "天际都市",
      goal: 5,
      duration: 60,
    });
    const identity = await once(s, "identity");
    s.uid = identity[0];
    code = identity[2];
    if (i) s.emit("cmd", "ready");
  }
  await wait(250);
  const host = clients[0];
  assert.equal(host.room.ps.filter((q) => q.ready).length, 15);
  assert.equal(host.room.ps.filter((q) => q.team === 1).length, 8);
  assert.ok(host.room.ps.every((q) => !q.bot));
  start = Date.now();
  host.emit("cmd", "start");
  loop = setInterval(() => {
    clients.forEach((s, i) => {
      if (!s.pos) return;
      const u = {
        a: ((i % 2 ? -1 : 1) * Math.PI) / 2,
        r:
          i < 2
            ? Math.sign(-s.pos[2]) *
              (i ? -1 : 1) *
              Math.min(1, Math.abs(s.pos[2]) * 2)
            : 0,
        fire: i === 0,
      };
      s.emit("input", u);
      inputs++;
      if (inputs % 480 < 16) s.emit("pingNF", Date.now());
    });
  }, 33);
  while (!clients.every((c) => c.room.phase === "end")) await wait(50);
  console.log({
    elapsed: (Date.now() - start) / 1000,
    clients: clients.length,
    inputs,
    frames,
    bytes,
    score: host.room.scores,
    meanRTT: delay.reduce((a, b) => a + b) / delay.length,
    meanTick: rate.reduce((a, b) => a + b) / rate.length,
  });
  assert.ok(clients.every((c) => c.room.scores[0] === 5));
  host.emit("cmd", "start");
  await wait(220);
  assert.ok(clients.every((c) => c.room.phase === "play" && c.t < 0));
  console.log("16/16 restarted");
} finally {
  clearInterval(loop);
  clearTimeout(timer);
  clients.forEach((c) => c.close());
  server.kill();
}
