# SPEC

## 核心需求

1. 纯静态 Web 应用：开局前设定 → 游戏中期 → 游戏后期结算/诊断 → 舰船工坊 → 源码百科。
2. 数据以本机《群星》v4.6.2 (9281) 脚本为唯一事实源，`web/data/*.json` 全部由 `parser/` 提取生成。
3. 支持构筑合法性校验、帝国修正汇总、强度四维诊断、分享链接哈希往返、游戏控制台指令导出。
4. 支持数据分级按需加载，桌面与移动端可用。

## 边界约束

- 游戏目录只读：禁止在 `D:\Steam\steamapps\common\Stellaris` 内增删改任何文件。
- 不臆造数值/译名/指令；无官方中文译名保留 key，记入 `meta.unlocalized`。
- 不做 C 层运行时动态系统（事件链/AI/外交谈判/星系生成/随机异常）静态建模。
- 数据变更必须集成进 `parser/extract_stellaris.py` 并可全量复现；禁止手改孤立 JSON。
- 无后端、无第三方依赖；只使用 Node/Python 标准库。

## 已定决策

- 生产发布：Cloudflare Pages（`hesi-stellaris.pages.dev`，分支 `main`）；Netlify 已停用。
- 强度评级：4.6 社区定性分档 S/A/B/C/D，按政体分组；不采用旧版 2.2 加权公式。
- 条件求值保持三态 `true|false|unknown`；unknown 不拦截但须在结算面板列出。
- 起源/理念强制特质不占点数与槽位；物种/副物种修正不并入国家全局 `totalMods`。
- 数据分级集合 `CORE_FILES` / `SHIP_FILES` / `CODEX_ONLY_FILES` 必须覆盖全部 JSON。
- `Builder4/` 为独立预览扩展，不放入 `web/`，不自动上线。
