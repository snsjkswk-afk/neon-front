import { io } from "socket.io-client";
import { gear, move, blocks, zones, clamp } from "../../shared/world.ts";
import { render, flash, burst, resize, renderer, mouse } from "./render";
import { audio, tone, melody, sound } from "./audio";
const $ = (id: string) => document.getElementById(id) as any;
const show = (id, on = true) => ($(id).hidden = !on);
const opts = Object.assign(
  {
    name: "旅人" + Math.floor(1000 + Math.random() * 9000),
    skin: 0,
    kit: 0,
    quality: 1,
    fov: 78,
    sens: 1,
    bob: true,
    master: 0.7,
    music: 0.5,
    fx: 0.8,
  },
  JSON.parse(localStorage.nf || "{}"),
);
const save = () => {
  localStorage.nf = JSON.stringify(opts);
  $("skinNo").textContent = opts.skin + 1;
  $("heroName").textContent = ["霜降", "赤潮", "暮影"][opts.skin];
  $("kitName").textContent = " / " + gear[opts.kit][0];
};
$("name").value = opts.name;
$("name").oninput = (e) => {
  opts.name = e.target.value;
  save();
};
save();
resize(opts.quality);
let room: any,
  me: any,
  uid,
  frame: any,
  dialog = "",
  ping = 0,
  online = 0,
  zoom = false,
  debug = false,
  stats = false,
  rx = 0,
  tx = 0,
  award = "",
  timer,
  hitTimer,
  awardTimer,
  focus = false;
const ps = new Map(),
  socket = io({ transports: ["websocket"] }),
  pending = new Set<string>();
let u = {
  a: 0,
  b: 0,
  f: 0,
  r: 0,
  fire: false,
  run: false,
  jump: false,
  low: false,
  reload: false,
  slot: 0,
  ping: 0,
};
let tap = false;
const modes = { TDM: "团队竞技", ZONE: "区域占领", FFA: "自由混战" };
const button = (key, text, style = "") =>
  '<button data-act="' + key + '" class="' + style + '">' + text + "</button>";
const actions = (...items) =>
  '<div class="actions">' + items.join("") + "</div>";
const close = button("close", "返回");
const select = (id, title, values) =>
  "<label>" +
  title +
  '<select id="' +
  id +
  '">' +
  values
    .map(([k, t]) => '<option value="' + k + '">' + t + "</option>")
    .join("") +
  "</select></label>";
const msg = (m) => {
  clearTimeout(timer);
  $("toast").textContent = m;
  show("toast");
  timer = setTimeout(() => show("toast", false), 2700);
};
const tell = (m) => {
  award = m;
  clearTimeout(awardTimer);
  awardTimer = setTimeout(() => (award = ""), 1250);
};
function stop() {
  pending.clear();
  tap = zoom = false;
  for (let k of ["fire", "jump", "run", "low", "reload"]) u[k] = false;
  u.r = u.f = 0;
}
function popup(id = "", title = "", html = "", wide = false) {
  dialog = id;
  show("overlay", !!id);
  if (id) {
    stop();
    document.exitPointerLock?.();
    $("overlay").innerHTML =
      '<section class="' +
      (wide ? "wide" : "") +
      '"><div class="sub">NF　 /　 NEON FRONT</div><h2>' +
      title +
      "</h2>" +
      html +
      "</section>";
  }
}
function home() {
  sessionStorage.removeItem("nfRoom");
  room = me = frame = uid = null;
  ps.clear();
  popup();
  stop();
  show("menu");
  show("hud", false);
  show("chat", false);
  show("board", false);
  document.exitPointerLock?.();
  if (!socket.connected) socket.connect();
}
function enter(o) {
  if (!socket.connected) return msg("正在连接服务器");
  socket.emit("enter", {
    name: opts.name,
    skin: opts.skin,
    kit: opts.kit,
    ...o,
  });
}
function cmd(k, v = null) {
  socket.emit("cmd", k, v);
}
function pause() {
  popup(
    "pause",
    "战局进行中",
    "<p>联网比赛将继续计时。WASD 移动，Q 地面冲刺，左键发射，右键聚焦，R 充能，1–3 切换，Tab 排名，Enter 聊天。4 秒未受伤后自动恢复生命。</p>" +
      actions(
        button("resume", "继续游戏", "primary"),
        button("copy", "邀请好友"),
        button("settings", "设置"),
        button("leave", "退出房间"),
      ),
  );
}
async function lock() {
  popup();
  try {
    await $("world").requestPointerLock();
  } catch {
    msg("点击游戏画面以启用鼠标控制");
  }
}
const team = (q) => (q.team ? "red" : "blue");
const tag = (q) => (q.bot ? "[AI] " : "") + q.name;
function lobby() {
  let host = uid === room.host;
  popup(
    "lobby",
    "房间　" + room.code,
    "<p>霓虹港湾 · " +
      room.map +
      "　 /　" +
      modes[room.mode] +
      "　 /　" +
      room.duration / 60 +
      " 分钟　 /　" +
      room.goal +
      " 分　 /　" +
      (room.ai ? "AI 补位" : "仅真人") +
      "</p>" +
      "<table>" +
      room.ps
        .map(
          (q) =>
            '<tr class="' +
            (q.id === uid ? "me" : "") +
            '"><td class="' +
            team(q) +
            '">' +
            (q.team ? "红队" : "蓝队") +
            "</td><td>" +
            tag(q) +
            "</td><td>" +
            (q.off
              ? "掉线"
              : q.id === room.host
                ? "房主"
                : q.ready
                  ? "已准备"
                  : "未准备") +
            "</td><td>" +
            (host && q.id !== uid ? button("kick:" + q.id, "移除") : "") +
            "</td></tr>",
        )
        .join("") +
      "</table>" +
      actions(
        button("team:0", "加入蓝队"),
        button("team:1", "加入红队"),
        button("copy", "复制邀请链接"),
      ) +
      actions(
        button("leave", "退出房间"),
        host
          ? button("start", "开始比赛", "primary")
          : button("ready", me?.ready ? "取消准备" : "准备", "primary"),
      ),
  );
}
const rank = () =>
  [...ps.values()].sort((a, b) =>
    room.mode === "FFA" ? b.kills - a.kills : b.score - a.score,
  );
function table() {
  return (
    "<table><tr><th>#</th><th>选手</th><th>淘汰</th><th>阵亡</th><th>助攻</th><th>得分</th><th>Ping</th></tr>" +
    rank()
      .map(
        (q, i) =>
          '<tr class="' +
          (q === me ? "me" : "") +
          '"><td>' +
          (i + 1) +
          '</td><td class="' +
          team(q) +
          '">' +
          tag(q) +
          "</td><td>" +
          q.kills +
          "</td><td>" +
          q.deaths +
          "</td><td>" +
          q.assists +
          "</td><td>" +
          q.score +
          "</td><td>" +
          (q.bot ? "—" : q.ping) +
          "</td></tr>",
      )
      .join("") +
    "</table>"
  );
}
function result() {
  if (!frame || frame.w == null) return;
  const solo = room.mode === "FFA",
    win = frame.w === (solo ? uid : me.team),
    host = uid === room.host;
  if (dialog !== "end") melody(win);
  popup(
    "end",
    (win ? "胜利　" : "战败　") + (solo ? "自由混战" : frame.s.join("　:　")),
    "<p>MVP　" +
      tag(rank()[0]) +
      "　　 我的得分　" +
      me.score +
      "</p>" +
      table() +
      actions(
        button("leave", "返回主菜单"),
        ...(host
          ? [button("back", "返回房间"), button("start", "再来一局", "primary")]
          : ["<small>等待房主选择下一局</small>"]),
      ),
    true,
  );
}
function configure() {
  const slider = (key, title, a, b, step) =>
    "<label>" +
    title +
    " <output>" +
    opts[key] +
    '</output><input type="range" data-key="' +
    key +
    '" min="' +
    a +
    '" max="' +
    b +
    '" step="' +
    step +
    '" value="' +
    opts[key] +
    '"></label>';
  popup(
    "settings",
    "游戏设置",
    select("quality", "画面质量", [
      [0, "低"],
      [1, "中"],
      [2, "高 · 辉光与环境遮蔽"],
    ]) +
      slider("fov", "视野", 60, 110, 1) +
      slider("sens", "灵敏度", 0.2, 3, 0.1) +
      '<label>镜头晃动<input id="bob" type="checkbox" ' +
      (opts.bob ? "checked" : "") +
      "></label>" +
      slider("master", "总音量", 0, 1, 0.05) +
      slider("music", "音乐", 0, 1, 0.05) +
      slider("fx", "音效", 0, 1, 0.05) +
      actions(button("full", "全屏切换"), button("close", "完成", "primary")),
  );
  $("quality").value = opts.quality;
  $("quality").onchange = (e) => {
    resize((opts.quality = +e.target.value));
    save();
  };
  $("bob").onchange = (e) => {
    opts.bob = e.target.checked;
    save();
  };
  document.querySelectorAll("[data-key]").forEach(
    (el: any) =>
      (el.oninput = () => {
        opts[el.dataset.key] = +el.value;
        el.previousElementSibling.value = el.value;
        save();
      }),
  );
}
document.addEventListener("pointerdown", () => audio(opts), { once: true });
document.addEventListener("click", async (e) => {
  const [act, val] = (e.target.closest?.("button")?.dataset.act || "").split(
    ":",
  );
  if (!act) {
    if (
      e.target === $("world") &&
      room?.phase === "play" &&
      !dialog &&
      !document.pointerLockElement
    )
      lock();
    return;
  }
  tone();
  switch (act) {
    case "quick":
      enter({ quick: true });
      break;
    case "create":
      popup(
        "create",
        "创建房间",
        select("map", "地图 · 霓虹港湾", [
          ["日落", "日落"],
          ["深夜", "深夜"],
        ]) +
          select("mode", "比赛模式", Object.entries(modes)) +
          select(
            "duration",
            "比赛时间",
            [10, 1, 3, 5, 15].map((i) => [i * 60, i + " 分钟"]),
          ) +
          select(
            "goal",
            "目标分数",
            [100, 1, 5, 20, 50, 150].map((i) => [i, i + " 分"]),
          ) +
          select("difficulty", "AI 补位", [
            [1, "普通"],
            [0, "简单"],
            [2, "困难"],
            [-1, "关闭"],
          ]) +
          '<label>私人房间<input id="private" type="checkbox"></label>' +
          actions(close, button("make", "创建", "primary")),
      );
      break;
    case "make":
      enter({
        create: true,
        map: $("map").value,
        mode: $("mode").value,
        duration: +$("duration").value,
        goal: +$("goal").value,
        private: $("private").checked,
        ai: +$("difficulty").value >= 0,
        difficulty: +$("difficulty").value,
      });
      break;
    case "join":
      popup(
        "join",
        "加入房间",
        '<label>六位房间码<input id="code" maxlength="6" inputmode="numeric"></label>' +
          actions(close, button("enter", "加入", "primary")),
      );
      $("code").focus();
      break;
    case "enter":
      enter({ code: val || $("code").value.trim() });
      break;
    case "list":
      socket.emit("list");
      break;
    case "kit":
      popup(
        "kit",
        "选择主装备",
        gear
          .slice(0, 4)
          .map(
            ([name, title, , count, , , icon], i) =>
              '<div class="row">' +
              button(
                "setkit:" + i,
                icon + "　" + name + " · " + title,
                opts.kit === i ? "active" : "",
              ) +
              "<small>能量　" +
              count +
              "</small></div>",
          )
          .join("") +
          "<p>2　SPARK 闪光　　 3　AEGIS 护盾（持续 3 秒）</p>" +
          actions(close),
      );
      break;
    case "skin":
      popup(
        "skin",
        "选择角色",
        actions(
          ...["霜降", "赤潮", "暮影"].map((n, i) =>
            button("setskin:" + i, n, i === opts.skin ? "active" : ""),
          ),
        ) + actions(close),
      );
      break;
    case "setskin":
    case "setkit":
      opts[act.slice(3)] = +val;
      save();
      popup();
      break;
    case "settings":
      configure();
      break;
    case "close":
      room?.phase === "play" ? pause() : popup();
      break;
    case "copy":
      try {
        await navigator.clipboard.writeText(
          location.origin + "/?room=" + room.code,
        );
        msg("邀请链接已复制");
      } catch {
        msg("房间码　" + room.code);
      }
      break;
    case "resume":
      lock();
      break;
    case "team":
      cmd(act, +val);
      break;
    case "kick":
      cmd(act, val);
      break;
    case "back":
    case "start":
    case "ready":
      cmd(act);
      break;
    case "leave":
      socket.emit("leave");
      home();
      break;
    case "full":
      if (document.fullscreenElement) document.exitFullscreen();
      else
        document.documentElement
          .requestFullscreen()
          .catch(() => msg("请按 F11"));
      break;
  }
});
socket.on("rooms", (rows) =>
  popup(
    "list",
    "公开房间",
    (rows
      .map(
        ([code, m, map, n, phase]) =>
          '<div class="row">' +
          code +
          "　" +
          modes[m] +
          " · " +
          map +
          "　" +
          n +
          "/16 " +
          button("enter:" + code, phase === "play" ? "加入对局" : "进入") +
          "</div>",
      )
      .join("") || "<p>暂无公开房间</p>") +
      actions(
        close,
        button("list", "刷新"),
        button("create", "创建房间", "primary"),
      ),
  ),
);
socket.on("msg", msg);
socket.on("home", home);
const probe = () => socket.emit("pingNF", Date.now());
socket.on("connect", () => {
  probe();
  let invite = new URLSearchParams(location.search).get("room");
  if (invite) {
    history.replaceState({}, "", location.pathname);
    enter({ code: invite });
  } else if (sessionStorage.nfRoom) enter(JSON.parse(sessionStorage.nfRoom));
});
socket.on("disconnect", (reason) => {
  stop();
  $("online").textContent = "重新连接中";
  if (reason === "io server disconnect") {
    home();
    msg("已离开房间");
  }
});
socket.on("pongNF", (t, n) => {
  ping = Date.now() - t;
  online = n;
  $("online").textContent = "● " + n + " 在线　" + ping + " ms";
});
setInterval(() => {
  if (socket.connected) probe();
}, 1800);
socket.on("identity", (id, resume, code) => {
  uid = id;
  sessionStorage.nfRoom = JSON.stringify({ resume, code });
});
socket.on("room", (r) => {
  const old = room?.phase;
  room = r;
  for (let id of ps.keys()) if (!r.ps.some((q) => q.id === id)) ps.delete(id);
  for (let q of r.ps) ps.set(q.id, Object.assign(ps.get(q.id) || {}, q));
  me = ps.get(uid);
  if (!me) return home();
  show("menu", false);
  show("hud", r.phase === "play");
  if (r.phase !== "play") {
    show("board", false);
    show("chat", false);
    stats = false;
  }
  if (r.phase === "lobby") lobby();
  if (r.phase === "end") result();
  if (r.phase === "play" && old !== "play") {
    frame = null;
    me.hp = null;
    stop();
    popup();
    $("feed").innerHTML = "";
    $("log").innerHTML = "";
    tell("单击画面进入战斗");
  }
});
const fields =
  "x y z a b v low hp dead safe shield reload slot kit energy kills deaths assists score ping ground shieldWait charge dashWait dashAngle recovery".split(
    " ",
  );
socket.on("frame", (f) => {
  if (!me) return;
  for (let [id, arr] of Object.entries(f.d)) {
    const p = ps.get(id);
    if (!p) continue;
    const last = p.dead,
      first = p.hp == null,
      oldhp = p.hp,
      oldAssists = p.assists,
      oldDash = p.dashWait,
      ox = p.x,
      oz = p.z;
    fields.forEach((k, i) => (p[k] = arr[i]));
    if (p === me) {
      if (p.assists > oldAssists) tell("助攻　+40");
      if (p.dashWait > oldDash) tone(390, 0.16);
      if (first || (last && !p.dead)) {
        u.a = p.a;
        u.b = p.b;
        u.slot = p.slot;
      } else if (!p.dead && Math.hypot(p.x - ox, p.z - oz) < 0.8) {
        p.x += (ox - p.x) * 0.32;
        p.z += (oz - p.z) * 0.32;
      }
      if (p.reload === 42 || p.reload === 41) tone(260, 0.37);
      if (p.hp < oldhp) {
        $("hud").style.boxShadow = "inset 0 0 90px #ff472a99";
        setTimeout(() => ($("hud").style.boxShadow = ""), 170);
      }
    }
  }
  if (f.t < 0 && f.t % 30 === 0) tone(760, 0.22);
  frame = f;
});
function line(id, m) {
  const o = document.createElement("div");
  o.textContent = m;
  $(id).append(o);
  if ($(id).children.length > 5) $(id).firstChild.remove();
  setTimeout(() => o.remove(), 5500);
}
socket.on("chat", (m) => line("log", m));
socket.on("kill", (a, b, n) => {
  const p = ps.get(a),
    q = ps.get(b);
  if (!p || !q) return;
  line("feed", tag(p) + "　›　" + tag(q) + (n >= 2 ? "　×" + n : ""));
  burst(q.x, q.y + 1, q.z, q.team ? 0xff6b40 : 0x44ffff, 36);
  if (p === me) {
    tone(1430, 0.32);
    tell("+100　" + q.name + (n > 1 ? "　" + n + " 连击" : ""));
  }
});
socket.on("fx", (a, id, rays) => {
  const p = ps.get(a);
  if (!p || !me) return;
  flash(p, id, rays, p === me);
  sound(p, me, u.a, id);
  if (p === me && rays.some((v) => v[3])) {
    show("hit");
    clearTimeout(hitTimer);
    hitTimer = setTimeout(() => show("hit", false), 130);
    tone(1100);
  }
});
const playable = () => room?.phase === "play" && !dialog && $("chat").hidden;
let lockTime = 0;
document.onpointerlockchange = () => {
  lockTime = performance.now();
  if (!document.pointerLockElement && playable()) pause();
};
document.onmousemove = (e) => {
  mouse.x = e.clientX / innerWidth - 0.5;
  mouse.y = e.clientY / innerHeight - 0.5;
  if (
    !playable() ||
    !document.pointerLockElement ||
    performance.now() - lockTime < 90
  )
    return;
  // Ignore a synthetic warp to the window origin after pointer capture.
  if (
    Math.abs(e.movementX) >= innerWidth * 0.48 &&
    Math.abs(e.movementY) >= innerHeight * 0.48
  )
    return;
  const s = 0.002 * opts.sens * (zoom ? 0.57 : 1);
  u.a += s * e.movementX;
  u.b = clamp(u.b - s * e.movementY, -1.49, 1.49);
};
document.oncontextmenu = (e) => e.preventDefault();
document.onmousedown = (e) => {
  if (playable() && document.pointerLockElement) {
    if (!e.button) u.fire = tap = true;
    if (e.button === 2) zoom = true;
  }
};
document.onmouseup = (e) => {
  if (!e.button) u.fire = false;
  if (e.button === 2) zoom = false;
};
window.onblur = () => {
  stop();
  show("board", false);
  stats = false;
};
document.onkeydown = (e) => {
  const k = e.code;
  if (k === "F3") {
    e.preventDefault();
    show("debug", (debug = !debug));
    return;
  }
  if (k === "Enter" && dialog === "join")
    return $("overlay").querySelector("[data-act=enter]").click();
  if (room?.phase !== "play") {
    if (k === "Escape" && !room) popup();
    return;
  }
  if (k === "Enter" && !dialog) {
    if (e.repeat) return;
    if ($("chat").hidden) {
      stop();
      show("chat");
      $("chat").focus();
    } else {
      cmd("chat", $("chat").value);
      $("chat").value = "";
      show("chat", false);
      $("chat").blur();
    }
    return;
  }
  if (k === "Escape") {
    show("chat", false);
    if (!dialog) pause();
    return;
  }
  if (!playable()) return;
  if (k === "Tab") {
    e.preventDefault();
    stats = true;
    hud();
  }
  if (k === "Space" || k.startsWith("Control") || e.ctrlKey) e.preventDefault();
  if (k.startsWith("Digit") && "123".includes(k[5])) u.slot = +k[5] - 1;
  if (k === "KeyR") u.reload = true;
  if (
    k === "KeyQ" &&
    !e.repeat &&
    document.pointerLockElement &&
    socket.connected
  ) {
    read();
    socket.emit("input", u);
    socket.emit("dash");
  }
  pending.add(k);
};
document.onkeyup = (e) => {
  pending.delete(e.code);
  if (e.code === "Tab") {
    stats = false;
    show("board", false);
  }
};
const key = (k) => pending.has(k);
function read() {
  u.f = +key("KeyW") - +key("KeyS");
  u.r = +key("KeyD") - +key("KeyA");
  u.run = key("ShiftLeft");
  u.jump = key("Space");
  u.low = key("ControlLeft");
  u.ping = ping;
}
setInterval(() => {
  if (room?.phase !== "play" || !socket.connected) return;
  read();
  socket.volatile.emit("input", { ...u, fire: u.fire || tap });
  tap = false;
  u.reload = false;
}, 1000 / 30);
function hud() {
  if (!frame || !me || me.hp == null) return;
  const { s, t, z, c } = frame,
    seconds = room.duration - Math.floor(Math.max(0, t) / 30);
  let time =
    seconds > 0
      ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
      : "加时";
  const zone = room.mode === "ZONE";
  $("top").innerHTML =
    (room.mode === "FFA"
      ? me.kills + "　" + time
      : '<span class="blue">' +
        s[0] +
        "</span>　" +
        time +
        '　<span class="red">' +
        s[1] +
        "</span>") +
    "<small>" +
    modes[room.mode] +
    "　目标 " +
    room.goal +
    (zone
      ? "<br>" +
        z
          .map(
            (v, i) =>
              '<span class="' +
              (v < 0 ? "" : v ? "red" : "blue") +
              '">' +
              "ABC"[i] +
              Math.round((Math.abs(c[i]) * 4) / 3) +
              "%</span>",
          )
          .join("　")
      : "") +
    "</small>";
  $("health").innerHTML =
    '<span class="' +
    team(me) +
    '">' +
    me.name +
    "</span>　<b>" +
    me.hp +
    "</b>　" +
    (me.shield
      ? "护盾 " + (me.shield / 30).toFixed(1)
      : me.safe
        ? "保护中"
        : me.hp > 0 && me.hp < 100
          ? me.recovery
            ? (me.recovery / 30).toFixed(1) + "s 后恢复"
            : "恢复中"
          : "HP") +
    '<i style="width:' +
    me.hp +
    '%"></i><small>Q　冲刺　' +
    (me.dashWait
      ? (me.dashWait / 30).toFixed(1) + "s"
      : me.ground
        ? "就绪"
        : "需落地") +
    "</small>";
  const id = [me.kit, 4, 5][me.slot],
    g = gear[id];
  $("ammo").innerHTML =
    g[6] +
    "　" +
    g[0] +
    "　<b>" +
    (me.reload ? "充能" : me.charge ? me.charge * 10 + "%" : me.energy) +
    "</b> / " +
    g[3] +
    "<br>1　主装备　 2　闪光　 3　护盾" +
    (me.shieldWait ? " " + (me.shieldWait / 30).toFixed(1) + "s" : "");
  $("notice").textContent =
    t < 0
      ? "准备　" + Math.ceil(-t / 30)
      : me.dead
        ? "重构中　" + Math.ceil(me.dead / 30)
        : !document.pointerLockElement
          ? "点击锁定鼠标"
          : award;
  $("hud").classList.toggle("zoom", id === 2 && zoom);
  $("cross").style.transform =
    "translate(-50%,-50%) scale(" +
    (zoom ? 0.76 : me.flash ? 1.3 : u.run ? 1.18 : 1) +
    ")";
  show("board", stats);
  if (stats)
    $("board").innerHTML = '<section class="wide">' + table() + "</section>";
  let ctx = $("radar").getContext("2d");
  ctx.clearRect(0, 0, 204, 144);
  ctx.save();
  ctx.translate(102, 72);
  ctx.scale(3, 3);
  ctx.fillStyle = "#597491";
  for (let b of blocks)
    if (b.y > 0) ctx.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
  if (zone) {
    ctx.fillStyle = "white";
    ctx.font = "bold 4px Arial";
    zones.forEach(([x, z], i) => ctx.fillText("ABC"[i], x - 1, z + 1));
  }
  for (let p of ps.values())
    if (
      !p.dead &&
      !p.off &&
      (p === me || (room.mode !== "FFA" && me.team === p.team))
    ) {
      ctx.save();
      ctx.translate(p.x, p.z);
      ctx.rotate(p === me ? u.a : p.a);
      ctx.fillStyle = p === me ? "white" : p.team ? "#ff6940" : "cyan";
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(1.25, 1);
      ctx.lineTo(-1.25, 1);
      ctx.fill();
      ctx.restore();
    }
  ctx.restore();
}
const bytes = (a) =>
  typeof a === "string" ? new TextEncoder().encode(a).length : 0;
socket.io.on("open", () => {
  socket.io.engine.on("packet", (p) => (rx += bytes(p.data)));
  socket.io.engine.on("packetCreate", (p) => (tx += bytes(p.data)));
});
let lastHUD = 0,
  last = 0,
  count = 0,
  mark = 0,
  foot = 0;
function loop(ms) {
  let dt = Math.min(0.05, (ms - last) / 1000);
  last = ms;
  const active = room?.phase === "play" && me?.hp != null && frame;
  if (active && ms - lastHUD > 75) {
    lastHUD = ms;
    hud();
  }
  if (active && frame.t >= 0 && !me.dead) {
    read();
    if (me.ground && u.jump) tone(200, 0.18);
    if (!me.ground) focus = true;
    else if (focus) {
      tone(93, 0.13);
      focus = false;
    }
    move(me, u, dt);
    if ((u.f || u.r) && me.ground && ms > foot) {
      foot = ms + (u.run ? 260 : 380);
      tone(me.y > 0 ? 180 : me.y < 0 ? 64 : 100, 0.085, 0.055);
    }
  }
  render(ms / 1000, dt, opts, room, frame, ps, active ? me : null, u, zoom);
  count++;
  if (ms - mark > 1000) {
    const rate = 1000 / (ms - mark);
    if (debug)
      $("debug").textContent =
        Math.round(count * rate) +
        " FPS　" +
        ping +
        " ms　Draw " +
        renderer.info.render.calls +
        "　△ " +
        renderer.info.render.triangles +
        "　在线 " +
        online +
        "　Tick " +
        (frame?.rate || "—") +
        "　↓ " +
        ((rx * rate) / 1024).toFixed(1) +
        " ↑ " +
        ((tx * rate) / 1024).toFixed(1) +
        " KB/s";
    count = rx = tx = 0;
    mark = ms;
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
