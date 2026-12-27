import { io } from "socket.io-client";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import test from "node:test";
import assert from "node:assert/strict";
test(
  "delayed input and snapshot delivery (80 ms each way)",
  { timeout: 11000 },
  async (t) => {
    const server = spawn(process.execPath, ["server/index.ts"], {
      env: { ...process.env, PORT: "3230" },
    });
    t.after(() => server.kill());
    await once(server.stdout, "data");
    const s = io("http://127.0.0.1:3230", { transports: ["websocket"] });
    t.after(() => s.close());
    s.emit("enter", { quick: true });
    const [id] = await once(s, "identity");
    let x,
      tick = -90;
    s.on("frame", (f) =>
      setTimeout(() => {
        tick = f.t;
        if (f.d[id]) x = f.d[id][0];
      }, 80),
    );
    while (tick < 0 || x == null) await wait(50);
    const origin = x;
    const start = Date.now();
    setTimeout(() => s.emit("input", { f: 1, a: Math.PI / 2 }), 80);
    while (x < origin + .1) await wait(10);
    const dt = Date.now() - start;
    console.log("Delayed movement in ms", dt);
    assert.ok(dt >= 150 && dt < 1200);
  },
);
