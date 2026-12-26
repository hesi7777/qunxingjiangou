# AGENTS

## 静态区
- 定位：《群星》v4.6.2 纯静态构筑模拟器与源码百科（无后端、无第三方依赖）。
- 核心目录：
  - `web/`：可部署静态站（`index.html`、`app.js`、`style.css`、`data/` 100 个 JSON）。
  - `parser/`：Python 只读提取器（`extract_stellaris.py`、`extract_batch2~9.py`、`clausewitz.py`）。
  - `tests/`：`regression.cjs`（Node 回归）、`layout.cjs`（Edge 布局回归）。
  - `Builder4/`：独立预览扩展，不并入 `web/`，不随主站发布。
  - 根目录：`本地预览.bat`、`更新游戏数据.bat`、`发布到Cloudflare.bat`。
- 运行与验证：
  - 预览：`python -m http.server 8765 --directory web` 或 `本地预览.bat`。
  - 检查：`node --check web/app.js`；`node tests/regression.cjs`；涉布局再跑 `node tests/layout.cjs`。
  - 数据：`python parser/extract_stellaris.py`（核验 `meta.counts`、占位符 0、空名 0）。
  - 发布：`发布到Cloudflare.bat`（Cloudflare Pages `hesi-stellaris.pages.dev`，分支 `main`）。
- 硬约束：
  - `D:\Steam\steamapps\common\Stellaris` 严禁写入或修改。
  - `web/data/*.json` 禁止手改，须改 `parser/` 后全量重生成。
  - 仅用 Python/Node 标准库；读写显式 UTF-8；`.bat` 纯 ASCII + CRLF；静态资源带 `?v=`。
  - 条件求值只读传入 `ctx`、保持三态；数值/译名核对游戏源码，缺译名保留 key。
  - 改动小且聚焦；不改历史记录与构建缓存（`.wrangler/`、`parser/__pycache__/`、`Builder4/output/`）。
- 禁读边界：
  - 禁止自动扫描游戏安装目录，仅按需读取。
  - `SPEC.md`、`CHANGELOG-2026-12-22.md` 和 `GAME_SOURCE_MAP.md` 仅按需读取，禁止自动通读。
  - 禁止默认批量读取 `web/data/`，仅按任务需要读取相关 JSON。
  - 主站开发默认不读 `Builder4/`，仅在任务涉及该扩展时按需读取。

## 动态交接区
- 当前目标：维护与迭代纯静态构筑模拟器与源码百科（已完成特定智能体解耦清理）。
- 线上状态：`hesi-stellaris.pages.dev`（部署 ID `01c45367`，2026-12-26）。
- 已改动文件：`AGENTS.md`、`.gitignore`、`发布到Cloudflare.bat`、`web/app.js`（另已删除 `.workbuddy/`、`HANDOFF.md`、`docs/archive/`、`AUDIT-2026-12-23.md`、`Builder4/output/`）。
- 卡点与已知问题：
  - 动态触发器与评分权重未逐条游戏内验证；30 条无官方译名保留 key；338 处修正为动态表达式。
  - `Builder4/` 仅合成样本自测，未跑真实数据全检，未部署。
- 已排除方案：
  - Netlify 部署（额度耗尽，仅用 Cloudflare Pages）；手改 `web/data/*.json`；静态建模 C 层运行时系统；旧版 2.2 加权公式；将 `Builder4/` 并入 `web/`。
- 下一步唯一动作：按新需求定范围，改代码前先跑 `node --check web/app.js` 与 `node tests/regression.cjs`。
