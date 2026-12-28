# OVERTAKE (WeCard Web Game API v1)

单人步进超车网页游戏（`template: "step"`，理论 RTP **95%**），已完整接入 WeCard 网页游戏 API v1（`window.WeCardGame`）。

## 目录结构

- `game.json` — 游戏登记配置（`gameId: "overtake"`，`currency: "gold"`）
- `index.html` — 游戏入口页（含极简 wecard × OVERTAKE 摩托追卡车加载动画与独立打开拦截）
- `lobby-icon.png` — 大厅入口图标（`200 × 220` PNG）
- `assets/` — 全部静态资源、`wecard-game.js` SDK、`wecard-bridge.js` 接口桥接层与 `sprites.pack` 合并资源包
- `RULES.md` — 玩法规则与 `EASY / MEDIUM / HARD` 三档 95% RTP 完整倍数表（供平台服务端配置）

## 平台打包下载

可直接从本仓库 **Releases (`v1.0.0`)** 下载已通过全部自测的标准上传包 `overtake-wecard-v1.0.0.zip`（根目录严格仅含 `game.json`、`index.html`、`lobby-icon.png`、`assets/`）。
