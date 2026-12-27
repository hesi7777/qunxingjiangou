# 云群星构筑器

用浏览器规划《群星》帝国、比较构筑和查阅源码百科。功能范围及判定口径见 [docs/SPEC.md](docs/SPEC.md)。

## 本地使用

- 准备 Python 3.11+ 和 Node.js 22+。主站无需安装 npm 或 pip 包。
- 本地预览：在项目根目录运行 `python -m http.server 8765 --directory web`，打开 http://localhost:8765/ 。
- 更新数据：在项目根目录运行 `python -B -X utf8 parser/extract_stellaris.py` 从本机游戏目录只读提取数据，随后运行 `node tests/regression.cjs --refresh-assets` 校验并刷新资源版本。失败时停止，先检查错误再发布。

## 实战推演

打开顶部「实战推演」可沿用当前帝国，也可以在开局模板中点「开局推演」。从「战备总览」选择水生克隆复盘，在「月度计划」调整交易、研究、传统和造舰顺序，再到「方案对比」比较同月的经济与舰队表现。复盘步骤、校准方法和模型限制见 [docs/实战推演说明.md](docs/实战推演说明.md)。

当前草稿自动保存在本机浏览器。「方案对比」里的「本地存档」提供四个手动档位，还可导出和导入 JSON。导入会替换当前草稿，保留手动档位。`#build=` 分享链接只包含帝国构筑。

### 从游戏存档校准

运行 `python -B -X utf8 tools/measure_saves.py` 只读解析文档目录下的 4.6.2 存档；如需一并读取 Steam 本地云存档副本，附加 `--steam-userdata "<Steam目录>\userdata"`；也可直接传入单个 `.sav` 文件或战役目录。

工具把帝国、玩家舰船和战斗数据写入 `measurements/<时间戳>/` 下的 CSV，空表不生成文件。与最新快照一致时跳过写入。指定其他快照根目录或强制保留一份新快照可运行以下命令。

```powershell
python -B -X utf8 tools/measure_saves.py "存档目录" --out "快照目录" --force
```

## 验证与发布

| 改动范围 | 验证方式 |
| --- | --- |
| 文档、协作规则 | 检查改动差异及规则行数 |
| 条件与评分调试 | `node tests/regression.cjs --logic` 只加载核心数据 |
| 主站代码或数据 | 对改动的脚本运行 `node --check 文件路径`，再运行 `node tests/regression.cjs` |
| 布局或脚本加载顺序 | 完整回归后另跑 `node tests/layout.cjs`，需 Microsoft Edge |
| 存档读取工具 | `python -B -m unittest discover -s tests -p test_measure_saves.py -v`，使用临时生成的离线样本 |

`node tests/regression.cjs --refresh-assets` 在完整回归通过后，按文件内容更新 `web/index.html` 中的脚本、样式和数据版本。普通回归不会写入文件。

发布到 [Cloudflare Pages](https://hesi-stellaris.pages.dev) 的 `main` 分支前，先对改动脚本运行 `node --check` 与 `node tests/regression.cjs --refresh-assets`，全部通过后执行：

```powershell
npx -y wrangler pages deploy web --project-name=hesi-stellaris --branch=main
```

## 本地版本与远程仓库

本机项目使用独立仓库 `history.git/`。在项目根目录运行 `git --git-dir=history.git status` 查看改动，用 `git --git-dir=history.git log --oneline` 查看版本。可用 `git --git-dir=history.git show HEAD:web/app.js` 只读查看已提交的文件。

关联工作树内直接运行 `git status --short --branch` 查看当前分支及改动。`origin` 指向 GitHub 仓库 [hesi7777/qunxingjiangou](https://github.com/hesi7777/qunxingjiangou)，可用 `git remote -v` 核对本机配置。
