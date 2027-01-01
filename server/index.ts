import { rally } from "./bots.ts";
import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { randomUUID, randomInt } from "node:crypto";
import { begin, step, spawn, fill, queuePress, releaseInput, sendState, removePlayer } from "./match.ts";
import { clamp } from "../shared/world.ts";
const app = express(),
  http = createServer(app),
  io = new Server(http, { maxHttpBufferSize: 8192 });
if (process.argv.includes("--dev")) {
  const { createServer: createVite } = await import("vite");
  app.use(
    (
      await createVite({
        root: "client",
        server: {
          middlewareMode: true,
          fs: { allow: [process.cwd()] },
          hmr: { server: http },
        },
      })
    ).middlewares,
  );
} else app.use(express.static("dist"));
const rooms = new Map<string, any>();
const clean = (s: any, n = 12) =>
  String(s ?? "")
    .replace(/[<>&"'\x00-\x1F]/g, "")
    .trim()
    .slice(0, n);
const num = (x: any, min: number, max: number) =>
  clamp(Number(x) || 0, min, max);
const one = (x: any, list: any[]) => (list.includes(x) ? x : list[0]);
const humans = (r: any) => r.ps.filter((p) => !p.bot);
function make(opt: any) {
  let code;
  do code = String(randomInt(100000, 1000000));
  while (rooms.has(code));
  const r: any = {
    code,
    private: !!opt.private,
    gravity: one(opt.gravity, [12, 8, 16]),
    mode: one(opt.mode, [
      "TDM",
      "BEACON",
      "ZONE",
      "FFA",
      "HOT",
      "CORE",
      "ESCORT",
      "TIME",
      "FUN",
      "TRAIN",
    ]),
    duration: one(opt.duration, [600, 60, 180, 300, 900]),
    goal: one(opt.goal, [100, 1, 5, 20, 50, 150]),
    ai: opt.ai !== false,
    difficulty: one(opt.difficulty, [1, 0, 2, 3]),
    map: one(opt.map, ["日落", "深夜", "天际都市", "极地基地"]),
    phase: "lobby",
    ps: [],
    emit: (...args) => io.to(code).emit(...args),
  };
  if (r.mode === "TRAIN")
    Object.assign(r, { private: true, ai: true, goal: 9999, duration: 600 });
  if (r.mode === "TIME") r.duration = 60;
  if (r.mode === "BEACON" && opt.goal == null) r.goal = 20;
  rooms.set(code, r);
  r.lobby = () =>
    r.emit("room", {
      ...r,
      emit: undefined,
      lobby: undefined,
      prev: undefined,
      calls: undefined,
      ps: r.ps.map((p) => ({
        id: p.id,
        name: p.name,
        team: p.team,
        bot: p.bot,
        off: p.off,
        ready: p.ready,
        skin: p.skin,
      })),
    });
  return r;
}
function remove(r, p) {
  removePlayer(r, p);
  const h = humans(r);
  if (!h.length) {
    rooms.delete(r.code);
    return;
  }
  if (p.id === r.host) r.host = (h.find((q) => !q.off) || h[0]).id;
  if (r.phase === "play") fill(r);
  r.lobby();
}
io.on("connection", (s) => {
  let r: any, p: any;
  const error = (m) => s.emit("msg", m);
  const disconnect = (leave = false) => {
    if (!r || p.sid !== s.id) return;
    let a = r,
      b = p;
    s.leave(a.code);
    r = p = null;
    if (leave) remove(a, b);
    else {
      b.off = true;
      // A fast resume can run a tick before the first fresh input arrives.
      releaseInput(b);
      const next = humans(a).find((q) => !q.off);
      if (a.host === b.id && next) a.host = next.id;
      a.lobby();
      setTimeout(() => {
        if (
          b.off &&
          b.sid === s.id &&
          a.ps.includes(b) &&
          rooms.get(a.code) === a
        )
          remove(a, b);
      }, 18000).unref();
    }
  };
  s.on("leave", () => {
    disconnect(true);
    s.emit("home");
  });
  s.on("disconnect", () => disconnect());
  s.on("list", () =>
    s.emit(
      "rooms",
      [...rooms.values()]
        .filter((a) => !a.private)
        .map((a) => [a.code, a.mode, a.map, humans(a).length, a.phase]),
    ),
  );
  s.on("pingNF", (t) => s.emit("pongNF", t, io.engine.clientsCount));
  s.on("enter", (o = {}) => {
    if (r || !o) return;
    let a = rooms.get(String(o.code)),
      b;
    if (o.resume) {
      b = a && humans(a).find((q) => q.token === o.resume);
      if (!b) return s.emit("home");
      const previous = io.sockets.sockets.get(b.sid);
      if (previous) {
        // Claim the seat before disconnect fires synchronously. The old
        // socket's ownership guard then skips offline and host migration.
        b.sid = s.id;
        releaseInput(b);
        previous.disconnect(true);
      }
    } else {
      const quickMode = one(o.mode, [
        "TDM",
        "BEACON",
        "ZONE",
        "FFA",
        "HOT",
        "CORE",
        "ESCORT",
        "TRAIN",
        "TIME",
        "FUN",
      ]);
      if (o.quick)
        a = [...rooms.values()].find(
          (q) =>
            !q.private &&
            q.phase === "play" &&
            q.mode === quickMode &&
            (!o.map || q.map === o.map) &&
            humans(q).length < 16,
        );
      if (o.create || (o.quick && !a))
        a = make(o.quick ? { mode: quickMode, map: o.map } : o);
      if (!a) return error("房间不存在");
      if (a.phase === "end") return error("本局已结束，等待房主重开");
      let h = humans(a);
      if (a.mode === "TRAIN" && h.length) return error("训练场仅限单人");
      if (h.length >= 16) return error("房间已满");
      let team = Number(h.filter((q) => q.team === 0).length > h.length / 2);
      b = {
        id: randomUUID().slice(0, 8),
        token: randomUUID(),
        team,
        name: clean(o.name) || "新星",
        skin: one(o.skin, [0, 1, 2]),
        kit: one(o.kit, [0, 1, 2, 3]),
        ready: false,
        bot: false,
        ping: 0,
      };
      a.ps.push(b);
      if (a.phase !== "lobby") {
        const bot = a.ps.find((q) => q.bot && q.team === team);
        if (bot) removePlayer(a, bot);
        spawn(a, b, true);
      }
    }
    r = a;
    p = b;
    p.sid = s.id;
    p.off = false;
    // The last player to disconnect may still hold the host seat during grace.
    if (!humans(r).some((q) => q.id === r.host && !q.off)) r.host = p.id;
    s.join(r.code);
    s.emit("identity", p.id, p.token, r.code);
    if (o.quick && r.phase === "lobby") begin(r);
    else {
      r.lobby();
      if (r.phase !== "lobby") sendState(r, s);
      const activeCall = r.calls?.[p.team];
      if (r.phase === "play" && activeCall && activeCall.until > r.ticks)
        s.emit("rally", activeCall);
    }
  });
  s.on("cmd", (k, v) => {
    if (!p || p.sid !== s.id) return;
    if (k === "chat" && clean(v, 70) && !(p.lastChat > Date.now())) {
      p.lastChat = Date.now() + 400;
      r.emit("chat", p.name + "　" + clean(v, 70));
      return;
    }
    if (r.mode === "TRAIN" && k === "team") return;
    if (r.phase === "lobby") {
      if (
        k === "team" &&
        [0, 1].includes(v) &&
        r.ps.filter((q) => q.team === v).length < 8
      ) {
        p.team = v;
        p.ready = false;
      }
      if (k === "ready") p.ready = !p.ready;
      if (k === "kick" && p.id === r.host && v !== p.id) {
        const q = r.ps.find((q) => q.id === v);
        if (q) {
          const other = io.sockets.sockets.get(q.sid);
          other?.leave(r.code);
          other?.emit("home");
          other?.disconnect(true);
          if (r.ps.includes(q)) remove(r, q);
        }
      }
    }
    if (p.id === r.host && r.phase !== "play") {
      if (k === "start") {
        const players = humans(r);
        if (!r.ai && !players.some((q) => q !== p && !q.off))
          return error(
            players.length > 1
              ? "好友已离线，请等待重连或邀请其他好友"
              : "请邀请至少一位好友",
          );
        if (r.phase === "lobby" && players.some((q) => q !== p && !q.ready))
          return error("请等待其他玩家准备");
        return begin(r);
      }
      if (k === "back") {
        r.phase = "lobby";
        r.ps = humans(r);
        r.ps.forEach((q) => (q.ready = false));
      }
    }
    r.lobby();
  });
  s.on("rally", () => {
    if (!p || p.sid !== s.id) return;
    const call = rally(r, p);
    if (!call) return;
    for (const mate of humans(r))
      if (mate.team === p.team && !mate.off)
        io.to(mate.sid).emit("rally", call);
  });
  s.on("dash", () => {
    if (
      p &&
      p.sid === s.id &&
      r.phase === "play" &&
      r.ticks >= 0 &&
      !p.dead &&
      !p.dashWait &&
      p.ground
    )
      p.dashQueued = true;
  });
  s.on("input", (u) => {
    if (!p || p.sid !== s.id || !u || r.phase !== "play") return;
    p.u = {
      a: num(u.a, -10000, 10000),
      b: num(u.b, -1.5, 1.5),
      r: num(u.r, -1, 1),
      f: num(u.f, -1, 1),
      jump: !!u.jump,
      low: !!u.low,
      run: !!u.run,
      fire: !!u.fire,
      reload: !!u.reload,
      slot: one(u.slot, [0, 1, 2]),
    };
    // Ordinary keyup preserves a short tap. Focus loss cancels pending actions.
    if (u.release) releaseInput(p, p.u);
    else if (!p.dead && r.ticks >= 0) {
      if (u.jump && p.ground) p.jumpQueued = true;
      queuePress(p, r.ticks, u.press);
    }
    p.ping = Math.round(num(u.ping, 0, 5000));
    p.last = Date.now();
  });
});
let last = performance.now(),
  acc = 0,
  ticks = 0,
  start = last,
  rate = 30;
setInterval(() => {
  let now = performance.now();
  acc += Math.min(200, now - last);
  last = now;
  while (acc >= 1000 / 30) {
    acc -= 1000 / 30;
    ticks++;
    for (const a of rooms.values())
      if (a.phase === "play") {
        a.rate = rate;
        step(a);
      }
  }
  if (now - start >= 1000) {
    rate = Math.round((1000 * ticks) / (now - start));
    ticks = 0;
    start = now;
  }
}, 8);
http.listen(Number(process.env.PORT) || 3000, "0.0.0.0", () =>
  console.log("NEON FRONT listening", http.address()),
);
