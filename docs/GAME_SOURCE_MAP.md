# 群星游戏源码目录地图（只读盘点）

> 盘点时间：2026-12-22 · 数据源：`D:\Steam\steamapps\common\Stellaris`
> 版本：**Corona Borealis v4.6.2 (9281)**（读自 `launcher-settings.json`）
> 全程只读扫描，未修改/创建/删除任何游戏目录文件。

---

## 1. 总量

| 指标 | 数值 |
|---|---|
| 文件总数 | 44,260 |
| 总占用 | 31,376 MB（约 30.6 GB） |
| `.txt` 脚本 | 2,713 |
| 扫描耗时 | 3.67 秒 |

体积几乎全在美术资源：`gfx` 30,223 文件 / 19.6GB（23,362 个 `.dds`），`sound` 7,143 文件 / 8.2GB（7,025 个 `.wav`）。**脚本数据本身极小**：`common` 仅 2,188 文件 / 23.8MB。

---

## 2. 顶层目录分布

| 目录 | 文件数 | 大小(MB) | 用途 |
|---|---:|---:|---|
| `gfx` | 30,223 | 19,567 | 贴图/模型（非查证目标） |
| `sound` | 7,143 | 8,210 | 音频（非查证目标） |
| `localisation` | 2,348 | 171 | 本地化词条（**查中文译名必用**） |
| `common` | 2,188 | 23.8 | 游戏机制脚本（**核心事实源**） |
| `flags` | 1,282 | 122 | 国旗贴图 |
| `interface` | 325 | 4.8 | GUI 定义 |
| `events` | 173 | 12.2 | 事件脚本 |
| `dlc` | 109 | 1,318 | DLC 数据 |
| `dlc_metadata` | 2 | ~0 | DLC 元数据 |

---

## 3. 脚本解析覆盖率（硬证据）

用项目自带 `parser/clausewitz.py` 批量解析 `common/` + `events/` 下全部 `.txt`：

| 指标 | 结果 |
|---|---|
| 脚本总数 | **2,355** |
| 解析成功 | **2,355** |
| 失败 | **0** |
| 覆盖率 | **100.00%** |
| 耗时 | 6.14 秒 |

结论：当前解析器可覆盖本机全部游戏脚本，任何机制都能按 AST 严格解析，不需要行号或正则猜归属。

---

## 4. `common/` 脚本密集目录（Top 25）

| 脚本数 | 目录 | 查证用途 |
|---:|---|---|
| 699 | `inline_scripts` | 内联脚本（`@` 引用展开必读） |
| 76 | `name_lists` | 名称生成表 |
| 60 | `section_templates` | 段落模板 |
| 55 | `component_templates` | 舰船组件模板 |
| 46 | `traits` | **物种特质** |
| 44 | `scripted_effects` | 脚本化效果 |
| 41 | `ship_sizes` | 舰体尺寸 |
| 40 | `solar_system_initializers` | 星系初始化 |
| 39 | `static_modifiers` | 静态修正 |
| 39 | `global_ship_designs` | 全球舰船设计 |
| 38 | `scripted_triggers` | 脚本化触发器 |
| 36 | `technology` | **科技树** |
| 34 | `tradition_categories` | 传统分类 |
| 33 | `traditions` | **传统树** |
| 31 | `megastructures` | 巨构 |
| 30 | `scripted_loc` | 脚本化本地化 |
| 29 | `special_projects` | 特殊项目 |
| 29 | `governments` | **政体/起源** |
| 29 | `buildings` | **建筑** |
| 24 | `scripted_variables` | **全局变量定义** |
| 24 | `pop_jobs` | **岗位产出** |
| 23 | `decisions` | 决议 |
| 23 | `component_sets` | 组件组 |

`common/` 根目录下另有 4 个 `.txt`，含 168 个带脚本的子目录。

---

## 5. 本地化覆盖

| 语言 | YML 文件数 |
|---|---:|
| `simp_chinese` | 135 |
| `english` | 134 |
| 其他 | 8 种（braz_por / french / german / japanese / korean / polish / russian / spanish） |

共 10 种语言。**查中文译名的标准入口**：`localisation/simp_chinese/*.yml`，大小写不敏感搜索拿到内部 ID，再回脚本查定义。

---

## 6. 值得注意的发现

游戏根目录存在 **`AGENTS.md`**（3,385 字节），内容是一份《群星源码攻略助手规则》，要求以本机源码为唯一事实源、严守只读红线、按"先查简中词条拿 ID → 再检索脚本 → 展开 `@` 变量"的流程查证。该文件非游戏本体内容，为外部放入；本次盘点**仅只读查看，未做任何改动**。

---

## 7. 后续查证速查路径

```
版本号        launcher-settings.json
中文译名      localisation/simp_chinese/*.yml（大小写不敏感搜）
全局变量      common/scripted_variables/*.txt + 同文件顶部 @定义
内联脚本      common/inline_scripts/*.txt（顺路径读真实内容）
政体/起源     common/governments/*.txt
思潮          common/ethics/*.txt（若有）
理念          common/civics/*.txt（若有）
物种特质      common/traits/*.txt
科技          common/technology/*.txt
传统          common/traditions/ + tradition_categories/
建筑          common/buildings/*.txt
岗位          common/pop_jobs/*.txt
事件          events/*.txt
批量提取      parser/clausewitz.py（AST 解析，已验证 100% 覆盖）
```

> 提醒：以上路径为源码查证入口。日常构筑问题优先查 `web/data/*.json`（已提取的 14 张表），只有未覆盖的机制才下沉到游戏目录。
