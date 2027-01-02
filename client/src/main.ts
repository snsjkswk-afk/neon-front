import { fresh, level, settle, today } from "./career";
import { io } from "socket.io-client";
import {
  gear,
  rallyLifetime,
  rallyCooldown,
  move,
  alignStairs,
  padsFor,
  layout,
  zonesFor,
  bounds,
  clamp,
  hotspot,
} from "../../shared/world.ts";
import { drawPortRadar } from "./portRadar";
import { districtName, escortZ } from "../../shared/sunset.ts";
import { characterNames } from "./nameplates";
import { budget, render, flash, burst, resize, renderer, mouse, kick, prepareGame, inspection } from "./render";
import { menuPreparation } from "./preparation";
import { arenas } from "./lobby";
import { TriggerFeedback } from "./gunfeel";
import { preview } from "./preview";
import { beaconHint } from "./beacons";
import "./beacons.css";
import { audio, tone, melody, sound, elimination, silence } from "./audio";
import {
  finish,
  clearFinisher,
  keepFinalHit,
  playingFinalHit,
} from "./finisher";
let sample = 0;
const $ = (id: string) => document.getElementById(id) as any;
const show = (id, on = true) => {
  const el = $(id);
  if (el.hidden !== !on) el.hidden = !on;
};
const opts = Object.assign(
  {
    name: "旅人" + Math.floor(1000 + Math.random() * 9000),
    skin: 0,
    kit: 0,
    quality: 1,
    targetFPS: -1,
    arena: 0,
    fov: 78,
    sens: 1,
    bob: true,
    master: 0.7,
    music: 0.5,
    fx: 0.8,
    feedback: 0.8,
    timbre: 0,
    ambient: 0.25,
  },
  JSON.parse(localStorage.nf || "{}"),
);
const career = Object.assign(
  fresh(),
  JSON.parse(localStorage.nfCareer || "{}"),
);
function saveCareer() {
  localStorage.nfCareer = JSON.stringify(career);
  $("level").textContent = "LV " + level(career) + " · 档案";
  document.body.dataset.theme = String(career.themes);
}
saveCareer();
function profile() {
  const c = career,
    day = c.day === today() ? c.daily : 0;
  popup(
    "career",
    "个人档案",
    `<div class="report"><div>等级<strong>LV ${level(c)}</strong></div><div>胜场 / 场次<strong>${c.wins} / ${c.games}</strong></div><div>最佳连胜<strong>${c.best}</strong></div><div>淘汰 / 助攻<strong>${c.kills} / ${c.assists}</strong></div></div>
 <p>下一级　${c.xp % 300} / 300 XP　 ·　当前连胜 ${c.streak}</p><progress max="300" value="${c.xp % 300}"></progress>
 <p>今日完成 ${day} 局　·　首局 +80 XP，第三局 +120 XP　·　训练不计入</p>
 <div class="sub">成就　${c.badges.join("　") || "赢下第一场比赛可解锁初胜"}</div>
 <p>主装备熟练度　${c.mastery.map((n, i) => gear[i][0] + " " + n).join("　")}</p>
 <div class="actions">${["冰蓝", "紫晶", "鎏金"].map((n, i) => button("theme:" + i, n + " · LV " + [1, 2, 4][i], c.themes === i ? "active" : "")).join("")}</div>
 <p>最近对局 · 仅保存在此浏览器</p>${c.history
   .slice(0, 5)
   .map(
     (r) =>
       "<p>" +
       modes[r.mode] +
       "　" +
       r.k +
       " / " +
       r.d +
       "　" +
       r.score +
       " 分　+" +
       r.reward +
       " XP</p>",
   )
   .join("")}` + actions(close),
    true,
  );
}
const controls = {
  KeyW: "前进",
  KeyS: "后退",
  KeyA: "左移",
  KeyD: "右移",
  ShiftLeft: "奔跑",
  ControlLeft: "蹲伏 / 滑铲",
  Space: "跳跃 / 翻越",
  KeyQ: "冲刺",
  KeyF: "检视",
  KeyV: "集合",
  KeyR: "充能",
  Digit1: "主装备",
  Digit2: "副装备",
  Digit3: "护盾",
  Tab: "计分板",
};
opts.bindings ??= {};
// Keep the saved action ID. Ctrl+W is reserved by desktop browsers.
function crouchDefault() {
  const used = new Set(Object.keys(controls).map(k => opts.bindings[k] || k));
  return Array.from("CZXABCDEFGHIJKLMNOPQRSTUVWXYZ", c => "Key" + c)
    .find(code => !used.has(code))!;
}
let crouchKey = crouchDefault();
const physical = (k) => opts.bindings[k] || (k === "ControlLeft" ? crouchKey : k);
const logical = (k) =>
  Object.keys(controls).find((code) => physical(code) === k) ??
  (k in controls ? "" : k);
let binding = "";
function keys() {
  popup(
    "keys",
    "自定义按键",
    '<div class="keygrid">' +
      Object.entries(controls)
        .map(([k, name]) =>
          button(
            "bind:" + k,
            name +
              "　" +
              (binding === k ? "请按键" : physical(k).replace("Key", "")),
          ),
        )
        .join("") +
      "</div>" +
      "<small>推荐用 C 蹲伏。Ctrl + W 可能关闭网页。</small>" +
      actions(button("defaults", "恢复默认"), button("settings", "完成")),
  );
}
if (!Number.isInteger(opts.arena) || !arenas[opts.arena]) opts.arena = 0;
function lobbyScene() {
  const live = !!opts.liveScene;
  $("menu").classList.toggle("live", live);
  $("sceneLabel").textContent = live ? "查看近景" : "查看全身";
  $("sceneLabel").parentElement.setAttribute("aria-pressed", String(live));
  $("arenaName").textContent = arenas[opts.arena].name;
  $("arenaNo").textContent = "0" + (opts.arena + 1);
  $("mapSteps").style.setProperty("--arena", opts.arena);
}
const save = () => {
  lobbyScene();
  localStorage.nf = JSON.stringify(opts);
  $("heroName").textContent = characterNames[opts.skin];
  $("kitName").textContent = gear[opts.kit][0];
};
$("name").value = opts.name;
$("name").oninput = (e) => {
  opts.name = e.target.value;
  save();
};
save();
resize(opts.quality, opts.targetFPS);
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
const trigger = new TriggerFeedback();
let jumpTap = false;
let lastDamageAt = -Infinity, lastVictim = "", damageSum = 0;
let call = null,
  impactAt = 0,
  bearing = 0,
  defeatedBy = "";
function feedback(now) {
  const charging = me.kit === 2 && me.slot === 0 && u.fire && !me.dead && me.charge > 0;
  show("orbitRing", charging);
  if (charging) $("orbitRing").style.setProperty("--charge", me.charge * 10 + "%");
  const hurt = now - impactAt;
  const visible = impactAt > 0 && hurt < 850 && !me.dead;
  show("impact", visible);
  if (visible) {
    $("impact").style.transform =
      `translate(-50%,-50%) rotate(${bearing - u.a}rad)`;
    $("impact").style.opacity = String(Math.min(1, (850 - hurt) / 540));
  }
  if (call && frame.t >= call.until) call = null;
  const rally = $("call");
  show("call", !!call && !me.dead && $("chat").hidden);
  if (!call || me.dead) return;
  const dx = call.x - me.x,
    dz = call.z - me.z,
    dy = room.map === "日落" ? (call.y ?? 0) - me.y : 0,
    d = Math.hypot(dx, dy, dz);
  const arrow = rally.querySelector("b");
  arrow.style.transform = `rotate(${Math.atan2(dx, -dz) - u.a}rad)`;
  const glyph = d < 2 ? "✓" : "↑";
  if (arrow.textContent !== glyph) arrow.textContent = glyph;
  if (d < 2) arrow.style.transform = "none";
  const label =
    (d < 2 ? "已到达" : "集合 " + Math.round(d) + " m") +
    " · " +
    (dy > 2 ? "上层 · " : dy < -2 ? "下层 · " : "") +
    Math.ceil((call.until - frame.t) / 30) +
    "s";
  if (rally.lastChild.textContent !== label)
    rally.lastChild.textContent = label;
}
socket.on("rally", (mark) => {
  if (!me || room?.phase !== "play") return;
  call = mark;
  $("call").innerHTML = "<b></b><span></span>";
  line(
    "log",
    (mark.by === uid ? "你" : (ps.get(mark.by)?.name ?? "队友")) +
      " 发起集合" +
      (mark.followers.length
        ? " · " + mark.followers.length + " 名 AI 响应"
        : ""),
  );
  tone(820, 0.16);
});
const modes = {
  TDM: "团队竞技",
  BEACON: "信标争夺",
  ZONE: "区域占领",
  CORE: "能量核心",
  ESCORT: "团队护送",
  TIME: "限时挑战",
  FUN: "低重力娱乐",
  TRAIN: "单人训练场",
  HOT: "移动热点",
  FFA: "自由混战",
};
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
  inspection.reset();
  pending.clear();
  stats = false;
  show("board", false);
  jumpTap = zoom = false;
  for (let k of ["fire", "jump", "run", "low", "reload"]) u[k] = false;
  u.r = u.f = 0;
  // A background tab can suspend the 30 Hz input timer before its next tick.
  // Send a reliable release now, retaining view angles and the selected slot.
  if (room?.phase === "play" && frame && socket.connected)
    socket.emit("input", { ...u, release: true });
}
function popup(id = "", title = "", html = "", wide = false) {
  if (id !== "end" || !keepFinalHit()) clearFinisher();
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
  silence();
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
  prepareMenu();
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
    "<p>联网比赛将继续计时。WASD 移动，Q 地面冲刺，" +
    physical("KeyF").replace(/^(Digit|Key)/, "") +
    " 检视装备，按住查看本局淘汰数，再按收回。V 队伍集合，左键发射，右键聚焦，R 充能，1–3 切换，Tab 排名，Enter 聊天。4 秒未受伤后自动恢复生命。</p>" +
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
// Preserve lobby team names; match colours are relative to the local player.
const team = (q) => {
  if (room.phase === "lobby") return q.team ? "red" : "blue";
  if (room.mode === "FFA") return q === me ? "blue" : "red";
  return q.team === me.team ? "blue" : "red";
};
const tag = (q) => (q.bot ? "[AI] " : "") + q.name;
function lobby() {
  let host = uid === room.host;
  popup(
    "lobby",
    "房间　" + room.code,
    "<p>地图 · " +
      (room.map === "日落" ? "日落港湾" : room.map) +
      "　 /　" +
      modes[room.mode] +
      "　 /　" +
      room.duration / 60 +
      " 分钟　 /　" +
      (["TIME", "TRAIN"].includes(room.mode) ? "限时" : room.goal + " 分") +
      "　 /　" +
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
      (room.mode === "TRAIN"
        ? ""
        : actions(
            button("team:0", "加入蓝队"),
            button("team:1", "加入红队"),
            button("copy", "复制邀请链接"),
          )) +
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
  const earned = settle(career, room, me, win);
  if (earned) saveCareer();
  const reward = career.history.find((row) => row.id === room.matchId)?.reward;
  if (dialog !== "end") {
    melody(win);
  }
  popup(
    "end",
    (frame.w === -1 ? "平局　" : win ? "胜利　" : "战败　") +
      (solo ? "自由混战" : frame.s[me.team] + "　:　" + frame.s[1 - me.team]),
    `<div class="report"><div>本局排名<strong>#${rank().indexOf(me) + 1}</strong></div><div>有效伤害<strong>${me.damage}</strong></div><div>最高连击<strong>${me.best}</strong></div><div>${frame.object || frame.beacons || room.mode === "HOT" || room.mode === "ZONE" ? "目标得分" : "助攻得分"}<strong>${frame.object || frame.beacons || room.mode === "HOT" || room.mode === "ZONE" ? me.objective : me.assists * 40}</strong></div></div>` +
      (reward
        ? "<p class=blue>本局 +" +
          reward +
          " XP　·　LV " +
          level(career) +
          "</p>"
        : "") +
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
      [2, "高 · 辉光"],
      [3, "极致 · 辉光与环境遮蔽"],
    ]) +
      select("targetFPS", "动态分辨率", [
        [-1, "自动 · 跟随刷新率"],
        ...[60, 90, 120, 144, 165, 240].map((fps) => [fps, "目标 " + fps + " FPS"]),
        [0, "关闭 · 固定渲染比例"],
      ]) +
      slider("fov", "视野", 60, 110, 1) +
      slider("sens", "灵敏度", 0.2, 3, 0.1) +
      '<label>镜头晃动<input id="bob" type="checkbox" ' +
      (opts.bob ? "checked" : "") +
      "></label>" +
      slider("master", "总音量", 0, 1, 0.05) +
      slider("music", "音乐", 0, 1, 0.05) +
      slider("feedback", "击杀反馈", 0, 1, 0.05) +
      select("timbre", "反馈音色", [
        [0, "清脆递进 · 棱光"],
        [1, "明快 · 电光"],
        [2, "重低音 · 雷霆"],
      ]) +
      slider("ambient", "环境音", 0, 1, 0.05) +
      slider("fx", "音效", 0, 1, 0.05) +
      actions(
        button("listen", "预览连杀"),
        button("keys", "按键"),
        button("full", "全屏切换"),
        button("close", "完成", "primary"),
      ),
  );
  $("quality").value = opts.quality;
  $("targetFPS").value = opts.targetFPS;
  $("targetFPS").onchange = (e) => {
    resize(opts.quality, opts.targetFPS = +e.target.value);
    save();
  };
  $("timbre").value = opts.timbre;
  $("timbre").onchange = (e) => {
    silence();
    opts.timbre = +e.target.value;
    sample = 0;
    save();
  };
  $("quality").onchange = (e) => {
    resize((opts.quality = +e.target.value), opts.targetFPS);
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
        if (!opts.master || !opts.feedback) silence();
        el.previousElementSibling.value = el.value;
        save();
      }),
  );
}
document.addEventListener("pointerdown", () => audio(opts), { once: true });
document.addEventListener("pointerdown", () => {
  if (playingFinalHit()) clearFinisher();
});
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
  if (act !== "listen") tone();
  switch (act) {
    case "career":
      profile();
      break;
    case "theme":
      if (level(career) < [1, 2, 4][+val]) return msg("等级不足");
      career.themes = +val;
      saveCareer();
      profile();
      break;
    case "arena":
      opts.arena = (opts.arena + Number(val) + arenas.length) % arenas.length;
      save();
      break;
    case "modes":
      popup(
        "modes",
        "选择模式",
        select("quickmap", "对局地图", arenas.map(a => [a.id, a.name])) +
          '<div class="modegrid">' +
          Object.entries(modes)
            .map(([k, n], i) =>
              button(
                "play:" + k,
                n +
                  "<small>" +
                  {
                    TDM: "率先达到目标分",
                    BEACON: "夺取橙标 +1　·　1.5 秒后可回收蓝标阻止得分　·　信标保留 15 秒",
                    ZONE: "占领 A / B / C",
                    CORE: "携带核心持续得分",
                    ESCORT: "靠近晶体将其送达终点",
                    TIME: "60 秒冲榜",
                    FUN: "低重力跳跃",
                    TRAIN: "单人 · 5 个静态目标",
                    HOT: "45 秒轮换控制点",
                    FFA: "个人淘汰排名",
                  }[k] +
                  "</small>",
              ),
            )
            .join("") +
          "</div>" +
          actions(close),
        true,
      );
      $("quickmap").value = arenas[opts.arena].id;
      break;
    case "play":
      enter({ quick: true, mode: val, map: $("quickmap").value });
      break;
    case "hot":
      enter({ quick: true, mode: "HOT", map: arenas[opts.arena].id });
      break;
    case "quick":
      enter({ quick: true, mode: "TDM", map: arenas[opts.arena].id });
      break;
    case "create":
      popup(
        "create",
        "创建房间",
        select("map", "地图", arenas.map(a => [a.id, a.name])) +
          select("mode", "比赛模式", Object.entries(modes)) +
          '<div id="funOptions" hidden>' +
          select("gravity", "娱乐重力", [
            [12, "轻盈"],
            [8, "月面"],
            [16, "微重力"],
          ]) +
          "</div>" +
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
            [3, "专家"],
            [-1, "关闭"],
          ]) +
          '<label>私人房间<input id="private" type="checkbox"></label>' +
          actions(close, button("make", "创建", "primary")),
      );
      $("map").value = arenas[opts.arena].id;
      $("mode").onchange = () => {
        if ($("mode").value === "BEACON" && $("goal").value === "100") $("goal").value = "20";
        show("funOptions", $("mode").value === "FUN");
        const fixed = ["TRAIN", "TIME"].includes($("mode").value);
        for (const k of ["goal", "duration"]) $(k).disabled = fixed;
        $("difficulty").disabled = $("mode").value === "TRAIN";
      };
      break;
    case "make":
      enter({
        create: true,
        gravity: +$("gravity").value,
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
        "装备仓库",
        '<div class="hangar"><canvas id="turntable" width="940" height="310"></canvas><small>拖动旋转　/　点击下方装备预览</small></div><div class="modegrid">' +
          gear
            .slice(0, 6)
            .map(
              ([name, title, , count, , , icon], i) =>
                '<div class="row">' +
                button(
                  "preview:" + i,
                  icon + "　" + name + " · " + title,
                  opts.kit === i ? "active" : "",
                ) +
                "<small>能量　" +
                count +
                "</small></div>",
            )
            .join("") +
          "</div>" +
          actions(close, button("equip", "设为主装备", "primary")),
        true,
      );
      preview(opts.kit);
      break;
    case "preview":
      preview(+val);
      break;
    case "equip":
      opts.kit = +$("turntable").dataset.id;
      save();
      popup();
      break;
    case "scene":
      opts.liveScene = !opts.liveScene;
      save();
      break;
    case "skin":
      popup(
        "skin",
        "选择角色",
        actions(
          ...characterNames.map((n, i) =>
            button("setskin:" + i, n, i === opts.skin ? "active" : ""),
          ),
        ) + actions(close),
      );
      break;
    case "setskin":
    case "setkit":
      if (act === "setskin") opts.liveScene = true;
      opts[act.slice(3)] = +val;
      save();
      popup();
      break;
    case "keys":
      keys();
      break;
    case "defaults":
      opts.bindings = {};
      crouchKey = "KeyC";
      binding = "";
      save();
      keys();
      break;
    case "bind":
      binding = val;
      keys();
      break;
    case "listen": {
      audio(opts);
      const n = (sample++ % 5) + 1;
      finish(n, "NEON FRONT", true);
      if (!opts.master || !opts.feedback) msg("击杀反馈已静音");
      elimination(n);
      break;
    }
    case "settings":
      binding = "";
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
          (map === "日落" ? "日落港湾" : map) +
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
  show("network", false);
  probe();
  let invite = new URLSearchParams(location.search).get("room");
  if (invite) {
    history.replaceState({}, "", location.pathname);
    enter({ code: invite });
  } else if (sessionStorage.nfRoom) enter(JSON.parse(sessionStorage.nfRoom));
});
socket.on("disconnect", (reason) => {
  silence();
  show("network", true);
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
  for (const p of ps.values()) {
    p.map = r.map;
    p.gravity = r.mode === "FUN" ? r.gravity : 21;
  }
  me = ps.get(uid);
  if (!me) return home();
  show("menu", false);
  show("hud", r.phase === "play");
  if (r.phase !== "play") {
    show("board", false);
    show("chat", false);
    stats = false;
  }
  if (r.phase === "lobby") {
    silence();
    lobby();
  }
  if (r.phase === "end") result();
  if (r.phase === "play" && old !== "play") {
    playedRound = !!document.pointerLockElement;
    silence();
    frame = null;
    call = null;
    impactAt = 0;
    defeatedBy = "";
    $("damage").replaceChildren();
    show("recap", false);
    show("call", false);
    show("impact", false);
    me.hp = null;
    $("hud").style.removeProperty("--injury");
    stop();
    popup();
    $("feed").innerHTML = "";
    $("log").innerHTML = "";
    tell("单击画面进入战斗");
  }
});
const fields =
  "x y z a b v low hp dead safe shield reload slot kit energy kills deaths assists score ping ground shieldWait charge dashWait dashAngle recovery damage best objective slide slideWait slideAngle pace travel".split(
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
      const serverX = p.x, serverZ = p.z;
      if (
        !first &&
        !last &&
        !p.dead &&
        f.w == null &&
        f.t >= 0 &&
        ping > 35 &&
        ping < 350
      ) {
        // Predict the horizontal component over at most two simulation steps.
        const ghost = { ...p };
        for (
          let lag = Math.min(0.066, ping / 2000);
          lag > 0.0001;
          lag -= 1 / 30
        )
          move(ghost, u, Math.min(lag, 1 / 30));
        p.x = ghost.x;
        p.z = ghost.z;
      }
      if (p.assists > oldAssists) tell("助攻　+40");
      if (p.dashWait > oldDash) tone(390, 0.16);
      if (first || (last && !p.dead)) {
        trigger.reset();
        lastDamageAt = -Infinity;
        $("damage").replaceChildren();
        show("hit", false);
        defeatedBy = "";
        impactAt = 0;
        u.a = p.a;
        u.b = p.b;
        u.slot = p.slot;
      } else if (!p.dead && Math.hypot(p.x - ox, p.z - oz) < 0.8) {
        p.x += (ox - p.x) * 0.32;
        p.z += (oz - p.z) * 0.32;
      }
      if (!p.dead && (p.x !== serverX || p.z !== serverZ))
        alignStairs(p, serverX, serverZ);
      if (p.reload === 42 || p.reload === 41) tone(260, 0.37);
      if (first || p.hp !== oldhp || !!last !== !!p.dead) {
        const injury = !p.dead && p.hp > 0 ? Math.max(0, (50 - p.hp) / 50) : 0;
        $("hud").style.setProperty("--injury", String(injury));
      }
      if (p.hp < oldhp) {
        $("hud").style.boxShadow = "inset 0 0 90px #ff472a99";
        setTimeout(() => ($("hud").style.boxShadow = ""), 170);
      }
    }
  }
  if (f.t < 0 && f.t % 30 === 0) tone(760, 0.22);
  frame = f;
  if (room.phase === "end" && dialog !== "end") result();
});
function line(id, m) {
  const o = document.createElement("div");
  o.textContent = m;
  $(id).append(o);
  if ($(id).children.length > 5) $(id).firstChild.remove();
  setTimeout(() => o.remove(), 5500);
}
socket.on("chat", (m) => line("log", m));
socket.on("collect", (id, captured, points, x, y, z) => {
  const player = ps.get(id);
  if (!player || !me) return;
  burst(x, y + 0.85, z, player.team === me.team ? 0x68faff : 0xff903e, 14);
  if (player === me) {
    tell((captured ? "夺取成功 · 团队 +1" : "回收成功 · 阻止得分") + "　个人 +" + points);
    tone(captured ? 1180 : 680, 0.23);
  }
});
socket.on("kill", (a, b, n) => {
  const p = ps.get(a),
    q = ps.get(b);
  if (!p || !q) return;
  if (q === me) defeatedBy = p.name;
  line("feed", tag(p) + "　›　" + tag(q) + (n >= 2 ? "　×" + n : ""));
  burst(q.x, q.y + 1, q.z, team(q) === "red" ? 0xff6b40 : 0x44ffff, 36, p === me ? n : 0);
  if (p === me) {
    finish(n, q.name);
    elimination(n);
  }
});
function localReport(id: number) {
  if (id === 2) show("orbitRing", false);
  if (id !== 5) kick(id);
  sound(me, me, u.a, id);
}
socket.on("fx", (a, id, rays, serial) => {
  const p = ps.get(a);
  if (!p || !me) return;
  flash(p, id, rays, p === me);
  if (p !== me) sound(p, me, u.a, id);
  else if (trigger.confirm(id, serial, performance.now())) localReport(id);
  if (p !== me && rays.some((v) => v[3] === uid)) {
    impactAt = performance.now();
    bearing = Math.atan2(p.x - me.x, me.z - p.z);
  }
  if (p === me && rays.some((v) => v[4] > 0)) {
    const now = performance.now();
    const hits = rays.filter(v => v[4] > 0);
    const target = hits.every(v => v[3] === hits[0][3]) ? hits[0][3] : "";
    const total = rays.reduce((sum, v) => sum + (v[4] || 0), 0);
    damageSum = target && target === lastVictim && now - lastDamageAt < 370
      ? damageSum + total : total;
    lastDamageAt = now;
    lastVictim = target;
    const chip = document.createElement("span");
    chip.textContent = String(damageSum);
    $("damage").replaceChildren(chip);
    chip.onanimationend = () => chip.remove();
    const heavy = total >= 50;
    $("hit").classList.toggle("heavy", heavy);
    show("hit");
    for (const anim of $("hit").getAnimations()) anim.cancel();
    $("hit").animate(
      [
        { opacity: 1, scale: heavy ? "1.36" : "1.15" },
        { opacity: 1, scale: "0.91", offset: 0.32 },
        { opacity: 0, scale: "1.07" },
      ],
      { duration: 175, fill: "forwards" },
    );
    clearTimeout(hitTimer);
    hitTimer = setTimeout(() => show("hit", false), 180);
    tone(heavy ? 940 : 1470, 0.069, 0.095);
    tone(heavy ? 390 : 685, 0.046, 0.058, 0, false, "sine");
  }
});
const playable = () => room?.phase === "play" && !dialog && $("chat").hidden;
// Chrome may unlock the pointer before it asks to close the tab.
let playedRound = false;
window.addEventListener("beforeunload", (event) => {
  if (!playedRound || room?.phase !== "play") return;
  stop();
  event.preventDefault();
  event.returnValue = true;
});
let lockTime = 0;
window.addEventListener("focus", () => {
  lockTime = performance.now();
});
document.onpointerlockchange = () => {
  if (document.pointerLockElement && playable()) playedRound = true;
  lockTime = performance.now();
  if (!document.pointerLockElement && playable()) pause();
};
document.onmousemove = (e) => {
  mouse.x = e.clientX / innerWidth - 0.5;
  mouse.y = e.clientY / innerHeight - 0.5;
  if (
    !playable() ||
    document.pointerLockElement !== $("world") ||
    document.hidden ||
    !document.hasFocus() ||
    performance.now() - lockTime < 90
  )
    return;
  // Reject isolated pointer warps on either axis, not accumulated frame motion.
  const s = 0.002 * opts.sens * (zoom ? 0.57 : 1);
  const dx = e.movementX,
    dy = e.movementY;
  const limit = Math.min(280, 0.58 / s);
  if (
    !Number.isFinite(dx) ||
    !Number.isFinite(dy) ||
    Math.abs(dx) >= Math.min(innerWidth * 0.45, limit) ||
    Math.abs(dy) >= Math.min(innerHeight * 0.45, limit)
  )
    return;
  u.a += s * dx;
  u.b = clamp(u.b - s * dy, -1.49, 1.49);
};
document.oncontextmenu = (e) => e.preventDefault();
document.onmousedown = (e) => {
  if (playable() && document.pointerLockElement) {
    if (!e.button || e.button === 2) inspection.reset();
    if (!e.button && !u.fire && socket.connected && frame?.t >= 0 && me && !me.dead) {
      read();
      u.fire = true;
      const { id, serial, local } = trigger.press(me, u, performance.now());
      socket.emit("input", { ...u, press: serial });
      if (local) localReport(id);
    }
    if (e.button === 2) zoom = true;
  }
};
document.onmouseup = (e) => {
  if (!e.button && u.fire) {
    u.fire = false;
    if (socket.connected && playable()) socket.emit("input", { ...u });
  }
  if (e.button === 2) zoom = false;
};
window.addEventListener("blur", stop);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
document.onkeydown = (e) => {
  // Candidate selection belongs to the IME. Some browsers still report 229
  // on the commit key after isComposing has switched back to false.
  if (
    e.target instanceof HTMLInputElement &&
    (e.isComposing || e.keyCode === 229)
  )
    return;
  if (dialog === "keys") {
    e.preventDefault();
    if (e.code === "Escape") {
      binding = "";
      configure();
      return;
    }
    if (
      !binding ||
      !/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Right|Left)|Space|Tab|ShiftLeft|ControlLeft)$/.test(
        e.code,
      )
    )
      return;
    const other = logical(e.code);
    if (other in controls) opts.bindings[other] = physical(binding);
    opts.bindings[binding] = e.code;
    binding = "";
    save();
    keys();
    return;
  }
  const k = logical(e.code);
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
    $("boardHint").textContent = "松开 " + physical("Tab").replace(/^(Digit|Key)/, "") + " 返回";
    stats = true;
    hud();
  }
  if (k === "Space" || k.startsWith("Control") || e.ctrlKey) e.preventDefault();
  if (k.startsWith("Digit") && "123".includes(k[5])) u.slot = +k[5] - 1;
  if (k === "KeyF" && !e.repeat && document.pointerLockElement && me && !me.dead)
    inspection.toggle([me.kit, 4, 5][me.slot], performance.now() / 1000, true);
  if (k === "KeyR" || k === "KeyQ" || k === "ShiftLeft" || u.slot !== me?.slot)
    inspection.reset();
  if (
    k === "KeyV" &&
    !e.repeat &&
    document.pointerLockElement &&
    socket.connected &&
    !me.dead
  ) {
    if (room.mode === "FFA") tell("自由混战无法集合");
    else if (frame?.t < 0) tell("开局后可集合");
    else if (call && call.until - frame.t > rallyLifetime - rallyCooldown)
      tell("集合冷却中");
    else {
      read();
      socket.emit("input", u);
      socket.emit("rally");
    }
  }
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
  if (k in controls) e.preventDefault();
  pending.add(k);
  if (
    k === "Space" &&
    !e.repeat &&
    frame?.t >= 0 &&
    !me.dead &&
    socket.connected
  ) {
    // A short press may end before either the next render or the 30 Hz send.
    jumpTap = true;
    read();
    socket.emit("input", { ...u });
  }
};
document.onkeyup = (e) => {
  if (logical(e.code) === "KeyF") inspection.release(performance.now() / 1000);
  pending.delete(logical(e.code));
  if (logical(e.code) === "Tab") {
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
  socket.volatile.emit("input", { ...u });
  u.reload = false;
}, 1000 / 30);
// Preserve child nodes (including animated shield indicators) on unchanged frames.
const lastMarkup = new WeakMap<HTMLElement, string>();
function hudMarkup(id: string, html: string) {
  const el = $(id);
  if (lastMarkup.get(el) === html) return;
  el.innerHTML = html;
  lastMarkup.set(el, html);
}
function hudText(id: string, text: string) {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
}

// Cache only stationary geometry. Pads, objectives and contacts remain live.
const terrainLayers = new WeakMap<object, HTMLCanvasElement>();
function radarTerrain(map: string, scale: number) {
  const solids = layout(map);
  const cached = terrainLayers.get(solids);
  if (cached) return cached;
  const layer = document.createElement("canvas");
  layer.width = 204;
  layer.height = 144;
  const ctx = layer.getContext("2d")!;
  ctx.translate(102, 72);
  ctx.scale(scale, scale);
  for (const b of solids) {
    if (b.k === "slab" || b.k === "roof" || b.k === "canopy" ||
        (b.y - b.h/2 >= 2 && b.k !== "bridge" && b.k !== "platform")) continue;
    ctx.fillStyle =
      b.k === "bridge" || b.k === "step" || b.k === "platform"
        ? "#69d2ff65"
        : b.k === "ramp" || b.k === "tunnel"
          ? "#283951"
          : "#597491";
    ctx.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
  }
  terrainLayers.set(solids, layer);
  return layer;
}

function hud() {
  if (!frame || !me || me.hp == null) return;
  const { s, t, z, c } = frame,
    seconds = room.duration - Math.floor(Math.max(0, t) / 30);
  let time =
    seconds > 0
      ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
      : "加时";
  const zone = room.mode === "ZONE";
  const zones = zonesFor(room.map);
  const port = room.map === "日落";
  const hot = room.mode === "HOT" ? hotspot(t) : null;
  let objective = "";
  if (frame.beacons) {
    const { side, text } = beaconHint(frame.beacons, me, t, u.a);
    objective = `<br><span class="signal ${side}">${text}</span>`;
  }
  if (frame.object) {
    const o = frame.object;
    objective = `<br><span class="objective">${frame.contested ? "争夺中" : o.team < 0 ? "靠近目标" : o.team === me.team ? "我方控制" : "对方控制"} · ${Math.round(Math.hypot(o.x - me.x, o.z - me.z, port ? (o.y ?? 0) - me.y : 0))} m</span>`;
  }
  if (hot) {
    const i = hot.index,
      [x, d] = zones[i];
    const distance = Math.round(Math.hypot(me.x - x, me.z - d, port ? me.y : 0));
    const state = frame.contested
      ? "争夺中"
      : z[i] < 0
        ? "待占领"
        : z[i] === me.team
          ? "我方得分"
          : "对方得分";
    objective = `<br><span class="objective">${"ABC"[i]} · ${distance}m　${state}　${hot.seconds}s → ${"ABC"[hot.next]}</span>`;
  }
  hudMarkup("top",
    (room.mode === "FFA"
      ? me.kills + "　" + time
      : '<span class="blue"><em>我方</em> ' +
        s[me.team] +
        "</span>　" +
        time +
        '　<span class="red">' +
        s[1 - me.team] +
        " <em>敌方</em></span>") +
    "<small>" +
    modes[room.mode] +
    (["TIME", "TRAIN"].includes(room.mode)
      ? "　计时中"
      : "　目标 " + room.goal) +
    objective +
    (zone
      ? "<br>" +
        z
          .map(
            (v, i) =>
              '<span class="' +
              (v < 0 ? "" : v === me.team ? "blue" : "red") +
              '">' +
              "ABC"[i] +
              Math.round((Math.abs(c[i]) * 4) / 3) +
              "%</span>",
          )
          .join("　")
      : "") +
    "</small>");
  const timer = (ticks) => (Math.ceil(ticks / 3) / 10).toFixed(1) + " 秒";
  hudMarkup("health",
    '<span class="' +
    team(me) +
    '">' +
    me.name +
    "</span>　<b>" +
    me.hp +
    "</b>　" +
    (me.shield
      ? "护盾 " + timer(me.shield)
      : me.safe
        ? "保护中"
        : me.hp > 0 && me.hp < 100
          ? me.recovery
            ? (me.recovery / 30).toFixed(1) + "s 后恢复"
            : "恢复中"
          : "HP") +
    '<i style="width:' +
    me.hp +
    '%"></i><small>' +
    physical("KeyQ").replace("Key", "") +
    "　冲刺　" +
    (me.dashWait
      ? (me.dashWait / 30).toFixed(1) + "s"
      : me.ground
        ? "就绪"
        : "需落地") +
    (room.mode === "FFA"
      ? ""
      : "　 " + physical("KeyV").replace("Key", "") + " 集合") +
    "</small>");
  const id = [me.kit, 4, 5][me.slot],
    g = gear[id];
  const keys = [1, 2, 3].map((i) => physical("Digit" + i).replace(/^(Digit|Key)/, ""));
  const selected = me.slot === 2;
  const state = me.shield ? "active" : me.shieldWait ? "cooling" : "ready";
  const hint = me.shield
    ? "生效中 " + timer(me.shield)
    : me.shieldWait
      ? "冷却 " + timer(me.shieldWait)
      : selected ? "已选中 · 左键激活" : "就绪 · 选中后左键激活";
  const energy = me.reload ? "充能" : me.charge ? me.charge * 10 + "%" : me.energy;
  hudMarkup("ammo",
    (selected
      ? (me.shieldWait ? `按 ${keys[0]} 切回主装备<br>` : "")
      : `${g[6]}　${g[0]}　<b>${energy}</b> / ${g[3]}<br>`) +
    ["主装备", "闪光", "护盾"].map((name, i) =>
      `<span class="${i === me.slot ? "equipped" : ""}">${keys[i]} ${name}</span>`
    ).join("　") +
    (me.dead ? "" : `<div id="shieldStatus" class="${state}"><kbd>${keys[2]}</kbd>护盾　${hint}</div>`));
  show("recap", !!me.dead && !!defeatedBy);
  hudText("recap",
    "被 " + defeatedBy + " 淘汰　·　本局伤害 " + me.damage);
  $("hud").classList.toggle("critical", !me.dead && me.hp <= 30);
  hudText("notice",
    t < 0
      ? "准备　" + Math.ceil(-t / 30)
      : me.dead
        ? "重构中　" + Math.ceil(me.dead / 30)
        : !document.pointerLockElement
          ? "点击锁定鼠标"
          : hot && t < 135
            ? "独占每秒 +1 · 争夺时暂停"
            : award);
  $("hud").classList.toggle("zoom", id === 2 && zoom);
  show("board", stats);
  if (stats) hudMarkup("standings", table());
  let ctx = $("radar").getContext("2d");
  ctx.clearRect(0, 0, 204, 144);
  ctx.save();
  ctx.translate(102, 72);
  const ext = bounds(room.map);
  const scale = Math.min(102 / ext.x, 72 / ext.z);
  ctx.scale(scale, scale);
  show("place", port);
  const slice = me.y > 2.8 ? 4.35 : me.y < -0.45 ? -1.7 : 0.85;
  if (port) {
    const name = "日落港湾　/　" + districtName(me.x, me.y, me.z);
    if ($("place").textContent !== name) $("place").textContent = name;
    drawPortRadar(ctx, slice);
  } else {
    ctx.drawImage(radarTerrain(room.map, scale), -ext.x, -ext.z, ext.x * 2, ext.z * 2);
  }
  ctx.fillStyle = "#7cffdf";
  if (port && room.mode === "ESCORT") {
    ctx.strokeStyle = "#ffe99baa";
    ctx.lineWidth = .75;
    ctx.beginPath();
    for (let x = -23; x <= 23; x++) ctx.lineTo(x, escortZ(x));
    ctx.stroke();
  }
  if (!port || slice === .85) for (const [x, z] of padsFor(room.map))
    ctx.fillRect(x - 0.65, z - 0.65, 1.3, 1.3);
  if (frame.object) {
    ctx.save();
    ctx.translate(frame.object.x, frame.object.z);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#ffe766";
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }
  if (frame.beacons) for (const b of frame.beacons) {
    ctx.save();
    ctx.translate(b.x, b.z);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = b.team === me.team ? "#56ecff" : "#ff9b37";
    ctx.strokeStyle = "#061125";
    ctx.lineWidth = 0.45;
    const size = b.until - t < 90 && t % 12 < 6 ? 1 : 1.55;
    ctx.fillRect(-size, -size, 2 * size, 2 * size);
    ctx.strokeRect(-size, -size, 2 * size, 2 * size);
    ctx.restore();
  }
  if (hot) {
    const [x, z] = zones[hot.index];
    ctx.beginPath();
    ctx.arc(x, z, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffcf4055";
    ctx.fill();
    ctx.strokeStyle = "#ffda57";
    ctx.lineWidth = 0.55;
    ctx.stroke();
    ctx.fillStyle = "#ffe979";
    ctx.font = "bold 4px Arial";
    ctx.fillText("ABC"[hot.index], x - 1.5, z - 4);
  }
  if (zone || (port && !hot && slice >= 0)) {
    ctx.fillStyle = "white";
    ctx.font = port ? "bold 5px Arial" : "bold 4px Arial";
    zones.forEach(([x, z], i) => ctx.fillText("ABC"[i], x - 1, z + 1));
  }
  if (call) {
    ctx.strokeStyle = "#92ffbe";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(me.x, me.z);
    ctx.lineTo(call.x, call.z);
    ctx.stroke();
    ctx.save();
    ctx.translate(call.x, call.z);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-1.8, -1.8, 3.6, 3.6);
    ctx.restore();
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
      if (port) {
        if (Math.abs(p.y - me.y) > 2.6) ctx.globalAlpha = 0.52;
        const size = p === me ? 1.8 : 1.2;
        ctx.scale(size, size);
      }
      ctx.fillStyle = p === me ? "white" : "cyan";
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(1.25, 1);
      ctx.lineTo(-1.25, 1);
      if (port && p === me) {
        ctx.closePath();
        ctx.lineWidth = 0.65;
        ctx.strokeStyle = "#061529";
        ctx.stroke();
      }
      ctx.fill();
      ctx.restore();
    }
  ctx.restore();
}
const encoder = new TextEncoder();
const bytes = (a) =>
  debug && typeof a === "string" ? encoder.encode(a).length : 0;
socket.io.on("open", () => {
  socket.io.engine.on("packet", (p) => (rx += bytes(p.data)));
  socket.io.engine.on("packetCreate", (p) => (tx += bytes(p.data)));
});
let lastLobby = -Infinity;
let lastHUD = 0,
  last = 0,
  count = 0,
  mark = 0,
  foot = 0;
document.addEventListener("visibilitychange", () => {
  budget.interrupt();
  mark = last = performance.now();
  count = rx = tx = 0;
});
function loop(ms) {
  if (!document.hidden) budget.sample(ms - last);
  let dt = Math.min(0.05, (ms - last) / 1000);
  last = ms;
  const active = room?.phase === "play" && me?.hp != null && frame;
  if (active && ms - lastHUD > 75) {
    lastHUD = ms;
    hud();
  }
  if (active && frame.t >= 0 && !me.dead) {
    read();
    if (jumpTap) u.jump = true;
    if (me.ground && u.jump) tone(200, 0.18);
    if (
      me.ground &&
      padsFor(room.map).some(
        ([x, z]) => Math.hypot(me.x - x, me.z - z) < 1.45,
      ) &&
      !award
    )
      tell(physical("Space") + " · 弹射跳跃");
    if (!me.ground) focus = true;
    else if (focus) {
      me.landed = 0.065;
      tone(93, 0.13);
      focus = false;
    }
    move(me, u, dt);
    if ((u.f || u.r) && me.ground && ms > foot) {
      foot = ms + (u.run ? 260 : 380);
      tone(me.y > 0 ? 180 : me.y < 0 ? 64 : 100, 0.085, 0.055);
    }
  }
  jumpTap = false;
  if (active) feedback(ms);
  // Resize before drawing. Assigning canvas dimensions clears its pixels.
  if (ms - mark > 1000 && budget.finish(!!active && !document.hidden && !dialog))
    resize();
  // Keep rendering the last shot without resuming input or prediction.
  const showBattle = active || (room?.phase === "end" && playingFinalHit());
  // A room event can precede the first snapshot. Don't construct a lobby
  // avatar for the single frame between the two messages.
  const menu = !$("menu").hidden;
  if ((room?.phase !== "play" || active) &&
      (!menu || (!document.hidden && ms - lastLobby >= (opts.quality ? 31 : 48)))) {
    if (menu) lastLobby = ms;
    render(ms / 1000, dt, opts, room, frame, ps, showBattle ? me : null, u, zoom);
  }
  count++;
  if (ms - mark > 1000) {
    const rate = 1000 / (ms - mark);
    if (debug)
      $("debug").textContent =
        Math.round(count * rate) +
        " FPS　P95 " + budget.p95.toFixed(1) + " ms　" +
        renderer.domElement.width + "×" + renderer.domElement.height + "　" +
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
const prepareMenu = menuPreparation(
  prepareGame(opts.kit),
  () => !document.hidden && !room && !$("menu").hidden,
);
document.addEventListener("visibilitychange", prepareMenu);
prepareMenu();
