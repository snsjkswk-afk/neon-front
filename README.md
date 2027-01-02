# NEON FRONT 霓虹前线 · 8v8 Browser FPS

[中文介绍](#中文介绍) · [English guide](#english-guide) · [下载 V2.0 源码 / Download ZIP](https://github.com/snsjkswk-afk/neon-front/archive/refs/heads/dev.zip) · [V1.0 原版 · Original](https://github.com/snsjkswk-afk/neon-front/tree/main#readme)

**霓虹前线**是一款用 Three.js 和 TypeScript 开发的 3D 多人联机网页游戏，采用第一人称射击（FPS）视角。一个人也能开一场 8v8 对局，15 名 AI 自动补位。朋友加入时会接替同队 AI。

**NEON FRONT** is a real-time multiplayer first-person shooter (FPS) built with Three.js, TypeScript, and Socket.IO for desktop browsers. Start an 8v8 match with 15 bots, then invite friends to take their places using a six-digit room code.

![霓虹前线实机画面 · NEON FRONT gameplay in Neon Harbor](screens/inspect.jpg)

**V2.0 · `dev`**　在三张地图上体验九种模式，按 V 召集队友，或独自进训练场熟悉操作。
Explore three maps and nine modes, call teammates to a rally point, or practice solo.

## 中文介绍

在浏览器里打开游戏，鼠标和键盘就能玩。游戏界面为中文。需要一台电脑运行 Node.js 服务，同一局域网里的朋友只需打开它的网址。

| 版本 | 适合谁 | 内容 |
| --- | --- | --- |
| [V1.0 · main](https://github.com/snsjkswk-afk/neon-front/tree/main#readme) | 想先体验一场经典 8v8 | 霓虹港湾、两种光照、三种模式 |
| [V2.0 · dev](https://github.com/snsjkswk-afk/neon-front/tree/dev#readme) | 想试新地图、训练场和成长系统 | 三张地图、九种模式、装备仓库、个人档案 |

### 开始第一局

1. 安装 [Node.js 24](https://nodejs.org/)，下载本页顶部的 ZIP 并解压。
2. Windows 用户双击 [Start-Windows.cmd](Start-Windows.cmd)。首次启动会下载依赖并构建前端。其他系统可使用下方的[终端命令](#run-from-source)。
3. 保持终端开启，在支持 WebGL 2 的桌面浏览器中打开 [localhost:3000](http://localhost:3000)。点「快速开始」，再点击游戏画面锁定鼠标。按 Esc 释放鼠标，比赛会继续。
4. 想和朋友联机，点「创建房间」。朋友打开同一台服务器的地址，例如 `http://192.168.1.20:3000`，再点「加入房间」输入六位房间码。把示例 IP 换成主机的局域网地址。

### 先玩哪一种？

- **想快速打一局**，选择「限时挑战」，60 秒结束，比分相同就算平局。
- **想练团队配合**，在「天际都市」玩能量核心，或在「极地研究基地」护送晶体。按 V 发起集合，最多两名 AI 队友会响应。
- **想自己慢慢试**，进入「单人训练场」。训练不计入战绩，随时可以退出。

| 天际都市 · Skyline City | 极地研究基地 · Polar Research Base |
| --- | --- |
| ![天际都市能量核心争夺 · Energy Core](screens/stage3.jpg) | ![极地研究基地团队护送 · Escort](screens/stage4.jpg) |

<details>
<summary>展开中文操作表、玩法细节、房间规则和部署说明</summary>

### 邀请朋友

- 同一局域网内，只需要一台主机运行服务。Windows 用 ipconfig 查看主机的局域网 IPv4 地址，例如 192.168.1.20。所有人从各自电脑访问 http://192.168.1.20:3000 ，将示例 IP 换成实际地址。主机应允许专用网络上的对应端口通信。
- 在「创建房间」中选择模式、时间、目标分、AI 难度与是否私密。好友在相同服务器上点「加入房间」输入六位码，也可以打开邀请链接。localhost 只指向打开链接的那台电脑，发给朋友前请换成主机地址。局域网 HTTP 页面可能限制剪贴板，手动发送房间码即可。
- 私房不进入公开列表。房主可移除成员，其他人选队后点击准备，房主开局。真人中途加入会替换同队 AI。断开连接保留席位约 18 秒，原标签页刷新可恢复。房主掉线时其他在线玩家接任。超过保留期且没有真人后销毁房间。
- 机房或家庭网络之间使用同一公网服务。房间码只在创建它的进程中有效。服务器重启会清空房间。

### 快速体验

- 想直接上手可在「模式选择」里进入「单人训练场」。五个静态目标会复活，训练限时十分钟，可以随时按 Esc 退出。训练不计入个人档案。
- 在「装备仓库」选中六件装备中的任意一件，拖动画布旋转预览。前四件可设为主装备，另两件为固定随身装备。对局中按 F 检视，聚焦、奔跑和使用装备会中断检视。
- 首页点「模式选择」，选择地图和模式后匹配同地图的公开对局，找不到时自动开局。和朋友玩可用「创建房间」，设置目标、时间和 AI 难度后邀请。限时挑战和训练场使用固定时长。
- 在「游戏设置 → 按键」点一个动作，再按字母、数字、方向键、左 Shift、左 Ctrl、空格或 Tab。重复键自动互换。Esc 取消录入，按键页可恢复默认值。默认用 C 蹲伏，避免 Ctrl + W 关闭标签页。以下均为默认按键。
- 在「档案」查看当前浏览器中的成长记录。每 300 XP 升一级，每天第 1 和第 3 场结算额外奖励 80 和 120 XP。等级 2、4 解锁紫晶、鎏金界面主题。日任务按本机日期刷新。清除站点数据会删除进度。

### 新模式

| 模式 | 得分方式 |
| --- | --- |
| 能量核心 | 靠近金色核心自动拾取。携带时每秒 +1 队分，持有者被淘汰后核心返回中央。 |
| 团队护送 | 独占晶体周围区域，蓝队向小地图右侧、红队向左侧推进。每秒 +1 队分，抵达终点额外 +10，晶体回到中央。争夺中暂停。 |
| 限时挑战 | 60 秒内按队伍淘汰数排名，平局不加时。 |
| 低重力娱乐 | 按团队竞技计分。创建房间后可选三档重力，改变跳跃高度和滞空时间。 |
| 单人训练场 | 练习移动、装备切换和操作，不能加入其他玩家。 |

### 操作和规则

团队模式下按 **V** 标记前方的集合点。队友可见方向、距离和小地图连线，最多两名同队 AI 响应。标记保留 9 秒，全队共用 3 秒冷却。自由混战不启用集合。

结算页展示排名、有效伤害、最高连击和目标或助攻得分。伤害统计只计算实际扣除的生命值。

首页选择「移动热点」即可快速匹配。热点按 B → A → C 每 45 秒轮换。独占时队伍每秒得 1 分，在场队员每秒获得 10 个人分。双方同时在场或无人占领时暂停计分。小地图上的金色圆圈标出当前热点。

| 操作 | 按键 |
| --- | --- |
| 移动、奔跑、跳跃、蹲下 | WASD、左 Shift、空格、C |
| 视角、发射、聚焦 | 移动鼠标、按住左键、按住右键 |
| 主装备、SPARK、AEGIS | 1、2、3 |
| 滑铲 | 按住左 Shift 向前跑起来，再按住 C，松开结束 |
| 翻越、弹射 | 朝低箱或车辆前进时近距离按空格。在薄荷绿圆环内按空格可高跳 |
| 冲刺、检视装备 | Q（地面，冷却 4 秒）、F |
| 充能、查看排名、聊天 | R、按住 Tab、Enter |
| 暂停菜单、浏览器全屏、性能面板 | Esc、F11、F3 |

切换到 3 后按左键启用护盾，持续 3 秒，冷却共 7 秒。ORBIT 需要短暂按住左键。比赛进行中按 Esc 只释放当前玩家的鼠标，比赛计时继续。角色生命值 100，阵亡 3 秒后复活，出生保护 2 秒，主动发射会提前结束保护。

团队竞技每次淘汰计 1 队分，默认 10 分钟、100 分。占领模式在 A、B、C 区域停留约 2.5 秒可占领中立点，双方同时在场时进度暂停，每个己方点每秒贡献 1 分。自由混战按个人淘汰数决定胜负。除限时挑战和训练场外，平分时继续加时直到出现领先者。个人表现分单独计算。房主可在结算页重开或返回大厅。

### 画面与声音

低、中档关闭阴影并保留粒子与动态分辨率。高档启用动态阴影和 Bloom，极致档额外开启环境遮蔽和适用地图的平面反射。如果不流畅，先选低档并检查浏览器硬件加速。

首次点击后启用音频。在「设置 → 反馈音色」中选择棱光（默认）、雷霆或电光，连续点击「预览连杀」可体验一至五杀的准星爆裂、冠翼徽章与递进音效。「击杀反馈」滑块可单独调节音量，拉到零仍保留视觉反馈。全程无人声。

**Elimination effects** — Choose 棱光 (rising glass tones, default), 雷霆 (bass) or 电光 (bright) under 设置 → 反馈音色. Click 预览连杀 repeatedly to preview all five tiers of crosshair bursts, winged medals and sound cues. Set 击杀反馈 to zero to mute the sounds while keeping visual feedback. No spoken announcements are used.

查看 [更新日志](CHANGELOG.md)、[验收及性能报告](V2-TESTS.md) 和 [已知限制](KNOWN_ISSUES.md)。

### 部署到自己的公网服务器

1. 准备能运行长连接的 Linux 主机和域名，将域名解析到该主机。上传整个项目。纯静态网页托管只能提供前端。
2. 安装 Docker 和 Compose 插件，进入项目根目录，执行下列命令。示例用同一主机上的 Caddy 反向代理，生产环境可将 compose 中的端口映射改为 127.0.0.1:3000:3000，仅由本机代理访问。
3. 将随附 Caddyfile 中的 game.example.com 换成自己的域名，合并到主机 Caddy 配置并重新加载，确保公网 HTTP 和 HTTPS 可达。打开自己的 HTTPS 域名，从两个不同网络测试建房、加入和重连。只需代理同一个服务，包括 /socket.io/ 路径。不要将开发模式暴露到公网。

```sh
docker compose up -d --build
docker compose logs -f neon
# 停止时使用
docker compose down
```

也可以在主机直接按生产模式运行，用系统进程管理器维持 npm start。当前版本适合好友试玩，未部署公网实例。没有统一账号或跨实例状态复制。个人档案只保存在当前浏览器。

### 项目导航

- client/src/main.ts 负责界面、联机事件、预测和输入，render.ts 负责相机、插值和特效。
- client/src/harbor.ts、models.ts、audio.ts 生成地图、角色、装备与声音。
- shared/world.ts 保存几何碰撞体、移动、虚拟能量束判定与装备参数。采用自写 AABB 碰撞，未引入 Rapier。
- server/index.ts 管理 Socket.IO、席位、重连和定时循环。match.ts 负责规则与增量状态，bots.ts 负责方格导航与感知。
- tests 中有自动化脚本，本次验收详见 V2-TESTS.md，TESTS.md 为早期版本记录。notices 包含前端依赖许可。已知问题及范围见 KNOWN_ISSUES.md。

</details>

## English guide

Run one Node.js server for your group. Everyone plays in a desktop browser with WebGL 2, a keyboard, and a mouse. The in-game menus are in Chinese. The labels below match the buttons on screen.

**This branch contains V2.0.** Explore three maps and nine modes, call teammates to a rally point, or practice solo. [V1.0](https://github.com/snsjkswk-afk/neon-front/tree/main#readme) preserves the original three-mode game.

| Mode | What to do |
| --- | --- |
| Team Deathmatch · 团队竞技 | Score one point per elimination as a team. |
| Domination · 区域占领 | Hold A, B, and C to earn points each second. |
| Free-for-All · 自由混战 | Compete for the most individual eliminations. |
| Hardpoint · 移动热点 | Control the active zone alone as a team. It moves every 45 seconds. |
| Energy Core · 能量核心 | Carry the core to score. It returns to the center when the carrier is eliminated. |
| Escort · 团队护送 | Stay near the crystal to move it. Both teams in range will stop it. |
| Time Challenge · 限时挑战 | Finish ahead after 60 seconds. Ties stand. |
| Low Gravity · 低重力娱乐 | Choose one of three gravity settings in a custom room. |
| Solo Training · 单人训练场 | Practice with five respawning targets without affecting your record. |

Open **模式选择** to pick a map and mode. Browse all six items in **装备仓库** and drag to rotate the preview. The **档案** panel tracks XP, achievements, win streaks, and equipment mastery in this browser. Clearing site data removes your progress.

### Run from source

Install [Node.js 24](https://nodejs.org/) with npm. On Windows, you can also extract the ZIP and double-click [Start-Windows.cmd](Start-Windows.cmd).

```sh
git clone --branch dev https://github.com/snsjkswk-afk/neon-front.git
cd neon-front
npm ci
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000), choose **快速开始** (Quick Play), then click the game to capture the mouse. Press Esc to release it. The match clock keeps running. Stop the server with Ctrl+C.

### Play with friends

1. Choose **创建房间** (Create Room), select the match settings, and share the six-digit code.
2. Friends on the same LAN open the host's address, such as `http://192.168.1.20:3000`. Replace the example IP with the host's LAN address. Each player's `localhost` points to their own computer.
3. Choose **加入房间** (Join Room), enter the code, then select **准备** (Ready). The host selects **开始比赛** (Start Match).

For remote play, deploy the Node.js server behind an HTTPS proxy that forwards WebSocket connections. See [Docker Compose](docker-compose.yml) and [Caddyfile](Caddyfile). Static hosting alone cannot run matches.

### Controls

| Action | Default input |
| --- | --- |
| Move / sprint / jump / crouch | WASD / Left Shift / Space / C |
| Look / fire / focus | Mouse / left click / right click |
| Switch equipment / recharge | 1–3 / R |
| Dash | Q while grounded |
| Slide / vault | Hold C while sprinting forward / jump near low cover |
| Rally / inspect | V / F |
| Scoreboard / chat / menu | Hold Tab / Enter / Esc |
| Fullscreen / performance stats | F11 / F3 |

### How the game works

| Component | Implementation |
| --- | --- |
| [3D rendering](client/src/render.ts) | Three.js and WebGL render the arena, characters, and first-person equipment. |
| [Game server](server/index.ts) | Node.js, Express, and Socket.IO handle rooms, live updates, and reconnection. |
| [Match simulation](server/match.ts) | The server runs the match at 30 ticks per second and sends incremental snapshots. |
| [Shared movement](shared/world.ts) | Client and server use the same TypeScript movement and collision code. |
| [AI opponents](server/bots.ts) | Bots navigate a grid of walkable positions and check line of sight. |

Use `npm run dev` for local development and `npm test` to run the automated tests. Stop the production server first if both use port 3000. Restarting the server clears active rooms.

[更新日志 / Changelog](CHANGELOG.md) · [测试与性能 / Test results](V2-TESTS.md) · [已知限制 / Known issues](KNOWN_ISSUES.md) · [依赖许可 / Notices](notices/)

**NEON FRONT 霓虹前线** · [@snsjkswk-afk](https://github.com/snsjkswk-afk) · [反馈问题 / Report an issue](https://github.com/snsjkswk-afk/neon-front/issues)
