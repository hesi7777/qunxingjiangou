# AGENTS

## 静态区
- 《群星》v4.6.2 纯静态构筑模拟器与源码百科，无后端、无第三方依赖。
- `web/` 为主站，`index.html` 依次加载 `conditions.js`（三态）、`strength.js`（评分）、`campaign.js`（实战推演）、`campaign-ui.js`（推演交互与存档）、`app.js`（构筑交互与结算）。
- `parser/` 只读提取数据，`tests/` 做回归。独立预览 `Builder4/` 仅涉及扩展或入口兼容时按需读取，不并入主站。
- 按函数定位源码，禁止无目的通读 `app.js`、批量读取 `web/data/`。完整回归与提取按任务运行。
- `SPEC.md`、`CHANGELOG-2026-12-22.md`、`GAME_SOURCE_MAP.md` 仅按需读取，禁止自动通读。
- 禁止扫描或改写 `D:\Steam\steamapps\common\Stellaris`。按需只读核对数值与译名，缺译保留 key。
- 不改历史记录、实验结果或缓存（`.netlify/`、`.wrangler/`、`parser/__pycache__/`、`Builder4/output/`）。删除须确认且只走回收站。
- 小范围改动，仅用 Python/Node 标准库，显式 UTF-8，`.bat` 纯 ASCII + CRLF，静态资源带 `?v=`。
- 条件求值只读传入的 `ctx`，保持三态。未知条件不拦截，不把未确认的加成计入总值。
- 预览用 `本地预览.bat` 或 `python -m http.server 8765 --directory web`。
- 只改文档或规则时核对差异与行数。改代码前跑 `node --check web/app.js` 和 `node tests/regression.cjs`。
- 调试逻辑用 `node tests/regression.cjs --logic`。改完逐个 `node --check` 变更的 JS 并跑完整回归，改页面或入口另跑 `node tests/layout.cjs`。
- 禁止手改 `web/data/*.json`。改提取器后用 `python parser/extract_stellaris.py` 全量生成，运行 `node tests/regression.cjs --refresh-assets` 核验计数、占位符和空名，通过后刷新资源版本。
- 存档工具改动后运行 `python -B -m unittest discover -s tests -p test_measure_saves.py -v`，用临时样本验证，保留既有快照。
- 仅用 `发布到Cloudflare.bat` 发布 `web/` 到 Cloudflare Pages 的 `main` 分支。主目录用 `git --git-dir=history.git status`，关联工作树用 `git status`。

## 动态交接区
- 首屏仅加载 20 组核心数据，舰船组件、推演所需科技和百科按需加载，翻页追加卡片。
- 实战推演包含 10 套开局模板、月度计划和同场对比。四个本地档位及 JSON 导入导出共用版本 1，`#build=` 仍仅分享构筑。
- 已从 4.6.2 脚本提取全部 32 棵传统树的节点前置，购买和年份模式共用三态校验，未知加成不计入。
- `批量读取存档.bat` 与 `tools/measure_saves.py` 只读提取存档用于校准。默认跳过与最新快照相同的 CSV，支持 `--out`、`--force`。
- 已关联 GitHub `origin`（`hesi7777/qunxingjiangou`）。本轮仅在 `hesi7777/群星` 工作树修改和验证，未合并、推送或发布。
- 上次发布为 `hesi-stellaris.pages.dev` 的 `01c45367`（2026-12-26）。
- 338 处动态倍率和 82 处信条倍率已对照脚本。触发器和评分未逐项游戏内验证，30 条无官方译名保留 key。
- `Builder4/` 未做真实数据全检，未部署。回收站不可写，旧 `netlify.toml` 留在本地。
- 下一步只在回收站可写且确认可恢复后，将根目录 `netlify.toml` 移入回收站。
