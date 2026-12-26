# 云群星构筑器

《群星》(Stellaris) v4.6.2 纯静态构筑模拟器与源码百科。数据只读提取自本机游戏目录，无后端、无第三方依赖。

## 目录结构

- `web/`：可部署静态站（`index.html` / `app.js` / `style.css` / `data/` 100 个 JSON）
- `parser/`：Python 只读提取器（`extract_stellaris.py` 主入口，`extract_batch2~9.py` 批次，`clausewitz.py` AST 解析）
- `tests/`：`regression.cjs`（Node 回归）、`layout.cjs`（Edge 布局回归）
- `Builder4/`：方案④预览扩展（独立构建/预览，不随 `web/` 发布）
- `docs/archive/`：历史文档归档
- 根目录脚本：`本地预览.bat`、`更新游戏数据.bat`、`发布到Cloudflare.bat`

## 启动与验证

- 本地预览：双击 `本地预览.bat`，或 `python -m http.server 8765 --directory web`
- 语法检查：`node --check web/app.js`
- 回归测试：`node tests/regression.cjs`
- 布局回归：`node tests/layout.cjs`（需本机 Edge）
- 重生成数据：双击 `更新游戏数据.bat`，或 `python parser/extract_stellaris.py`
- 发布：双击 `发布到Cloudflare.bat`（线上 https://hesi-stellaris.pages.dev）

## 环境依赖

- Node.js 22+、Python 3.11+、Microsoft Edge（仅布局测试）；无需 npm/pip 安装。
- 游戏数据源：`D:\Steam\steamapps\common\Stellaris`（只读，禁止写入）。
