# NEON FRONT 霓虹前线 · 8v8 Browser FPS

[中文介绍](#中文介绍) · [English guide](#english-guide) · [下载 V1.0 源码 / Download ZIP](https://github.com/snsjkswk-afk/neon-front/archive/refs/heads/main.zip) · [V2.0 开发版 · Development](https://github.com/snsjkswk-afk/neon-front/tree/dev#readme)

**霓虹前线**是一款用 Three.js 和 TypeScript 开发的 3D 多人联机网页游戏，采用第一人称射击（FPS）视角。一个人也能开一场 8v8 对局，15 名 AI 自动补位。朋友加入时会接替同队 AI。

**NEON FRONT** is a real-time multiplayer first-person shooter (FPS) built with Three.js, TypeScript, and Socket.IO for desktop browsers. Start an 8v8 match with 15 bots, then invite friends to take their places using a six-digit room code.

![霓虹前线实机画面 · NEON FRONT gameplay in Neon Harbor](preview.jpg)

**V1.0 · `main`**　在霓虹港湾的日落或夜色中，选择团队竞技、区域占领或自由混战。
Play Team Deathmatch, Domination, or Free-for-All in Neon Harbor at sunset or after dark.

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

### 三种玩法

- **团队竞技** · 双方各八人，每次淘汰为队伍加一分。默认目标 100 分，时限 10 分钟。
- **区域占领** · 争夺 A、B、C 三个区域，每个己方控制点每秒贡献一分。
- **自由混战** · 按个人淘汰数排名，平分时进入加时。

<details>
<summary>展开中文操作表、玩法细节、房间规则和部署说明</summary>

### 邀请朋友

- 同一局域网内，只需要一台主机运行服务。Windows 用 ipconfig 查看主机的局域网 IPv4 地址，例如 192.168.1.20。所有人从各自电脑访问 http://192.168.1.20:3000 ，将示例 IP 换成实际地址。主机应允许专用网络上的对应端口通信。
- 在「创建房间」中选择模式、时间、目标分、AI 难度与是否私密。好友在相同服务器上点「加入房间」输入六位码，也可以打开邀请链接。localhost 只指向打开链接的那台电脑，发给朋友前请换成主机地址。局域网 HTTP 页面可能限制剪贴板，手动发送房间码即可。
- 私房不进入公开列表。房主可移除成员，其他人选队后点击准备，房主开局。真人中途加入会替换同队 AI。断开连接保留席位约 18 秒，原标签页刷新可恢复。房主掉线时其他在线玩家接任。超过保留期且没有真人后销毁房间。
- 机房或家庭网络之间使用同一公网服务。房间码只在创建它的进程中有效。服务器重启会清空房间。

### 操作和规则

| 操作 | 按键 |
| --- | --- |
| 移动、奔跑、跳跃、蹲下 | WASD、左 Shift、空格、左 Ctrl |
| 视角、发射、聚焦 | 移动鼠标、按住左键、按住右键 |
| 主装备、SPARK、AEGIS | 1、2、3 |
| 地面冲刺 | Q，配合方向键可改变方向，冷却 4 秒 |
| 充能、查看排名、聊天 | R、按住 Tab、Enter |
| 暂停菜单、浏览器全屏、性能面板 | Esc、F11、F3 |

切换到 3 后按左键启用护盾，持续 3 秒，冷却共 7 秒。ORBIT 需要短暂按住左键。比赛进行中按 Esc 只释放当前玩家的鼠标，比赛计时继续。角色生命值 100，连续 4 秒未受伤后每秒恢复 20 点，阵亡 3 秒后复活，出生保护 2 秒，主动发射会提前结束保护。

团队竞技每次淘汰计 1 队分，默认 10 分钟、100 分。占领模式在 A、B、C 区域停留约 2.5 秒可占领中立点，双方同时在场时进度暂停，每个己方点每秒贡献 1 分。自由混战按个人淘汰数决定胜负。平分时继续加时直到出现领先者。个人表现分单独计算。房主可在结算页重开或返回大厅。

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

也可以在主机直接按生产模式运行，用系统进程管理器维持 npm start。当前版本适合好友试玩，未部署公网实例。没有账号体系、持久战绩或跨实例状态复制。

### 项目导航

- client/src/main.ts 负责界面、联机事件、预测和输入，render.ts 负责相机、插值和特效。
- client/src/harbor.ts、models.ts、audio.ts 生成地图、角色、装备与声音。
- shared/world.ts 保存几何碰撞体、移动、虚拟能量束判定与装备参数。采用自写 AABB 碰撞，未引入 Rapier。
- server/index.ts 管理 Socket.IO、席位、重连和定时循环。match.ts 负责规则与增量状态，bots.ts 负责方格导航与感知。
- tests 中有自动化脚本，详见 TESTS.md。notices 包含前端依赖许可。已知问题及范围见 KNOWN_ISSUES.md。

</details>

## English guide

Run one Node.js server for your group. Everyone plays in a desktop browser with WebGL 2, a keyboard, and a mouse. The in-game menus are in Chinese. The labels below match the buttons on screen.

**This branch contains V1.0.** Play Team Deathmatch, Domination, or Free-for-All in Neon Harbor at sunset or after dark. For three maps, nine modes, solo training, and player progression, [switch to V2.0 on dev](https://github.com/snsjkswk-afk/neon-front/tree/dev#readme).

### Run from source

Install [Node.js 24](https://nodejs.org/) with npm. On Windows, you can also extract the ZIP and double-click [Start-Windows.cmd](Start-Windows.cmd).

```sh
git clone --branch main https://github.com/snsjkswk-afk/neon-front.git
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
| Move / sprint / jump / crouch | WASD / Left Shift / Space / Left Ctrl |
| Look / fire / focus | Mouse / left click / right click |
| Switch equipment / recharge | 1–3 / R |
| Dash | Q while grounded |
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

[测试记录 / Test results](TESTS.md) · [已知限制 / Known issues](KNOWN_ISSUES.md) · [依赖许可 / Notices](notices/)

**NEON FRONT 霓虹前线** · [@snsjkswk-afk](https://github.com/snsjkswk-afk) · [反馈问题 / Report an issue](https://github.com/snsjkswk-afk/neon-front/issues)
