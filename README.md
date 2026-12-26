# 云群星构筑器

用浏览器规划《群星》帝国、比较构筑和查阅源码百科。功能范围及判定口径见 [SPEC.md](SPEC.md)。

## 本地使用

- 准备 Python 3.11+ 和 Node.js 22+。主站无需安装 npm 或 pip 包。
- 双击 `本地预览.bat`，或在项目根目录运行 `python -m http.server 8765 --directory web`，打开 http://localhost:8765/ 。
- 双击 `更新游戏数据.bat` 从本机游戏目录只读提取数据，随后自动执行完整回归并刷新资源版本。失败时停止，先检查错误再发布。

## 验证与发布

| 改动范围 | 验证方式 |
| --- | --- |
| 文档、协作规则 | 检查改动差异及规则行数 |
| 条件与评分调试 | `node tests/regression.cjs --logic` 只加载核心数据 |
| 主站代码或数据 | 对改动的脚本运行 `node --check 文件路径`，再运行 `node tests/regression.cjs` |
| 布局或脚本加载顺序 | 完整回归后另跑 `node tests/layout.cjs`，需 Microsoft Edge |

`node tests/regression.cjs --refresh-assets` 在完整回归通过后，按文件内容更新 `web/index.html` 中的脚本、样式和数据版本。普通回归不会写入文件。

`发布到Cloudflare.bat` 先检查脚本、运行完整回归并刷新版本，再用 Wrangler 将 `web/` 发布到 [Cloudflare Pages](https://hesi-stellaris.pages.dev) 的 `main` 分支。

## 本地版本

本机项目使用独立仓库 `history.git/`。在项目根目录运行 `git --git-dir=history.git status` 查看改动，用 `git --git-dir=history.git log --oneline` 查看版本。可用 `git --git-dir=history.git show HEAD:web/app.js` 只读查看已提交的文件。
