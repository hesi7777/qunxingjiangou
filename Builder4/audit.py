"""云群星构筑器数据自检。只读已有数据，复提取在临时副本中进行。"""
from __future__ import annotations

import argparse
import collections
import hashlib
import json
import math
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import datetime as dt


def read_json(path: Path):
    def reject(x):
        raise ValueError(f"{path.name} 含非法数值 {x}")
    return json.loads(path.read_text(encoding="utf-8-sig"), parse_constant=reject)


def fingerprint(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_data(folder: Path) -> dict:
    data = {file.stem: read_json(file) for file in sorted(folder.glob("*.json"))}
    if not isinstance(data.get("meta"), dict) or not data["meta"].get("version"):
        raise ValueError(f"{folder} 缺少带版本号的 meta.json")
    return data


def tables(data):
    for k, v in data.items():
        if k == "meta":
            continue
        if k == "ships":
            for part, rows in v.items():
                if isinstance(rows, list):
                    yield "ships_" + part, rows
        elif isinstance(v, list):
            yield k, v
        elif isinstance(v, dict):
            yield k, [dict(r, id=r.get("id") or key) if isinstance(r, dict) else r
                      for key, r in v.items()]


def audit(data):
    errors, notes = [], []
    actual = {}
    for table, rows in tables(data):
        actual[table] = len(rows)
        seen = set()
        for i, row in enumerate(rows):
            key = row.get("id") if isinstance(row, dict) else None
            if not isinstance(key, str) or not key.strip():
                errors.append(f"{table} 第 {i+1} 条缺少 ID")
                continue
            if key in seen:
                notes.append(f"{table} / {key} 出现多个同名 ID，需核查作用域")
            seen.add(key)
            name = str(row.get("name") or "").strip()
            if not name or name == key or re.search(r"[$§。]|\['|^[_a-z0-9]+_[a-z_0-9]+$", name) or len(name) > 40:
                notes.append(f"{table} / {key} 译名待检查 {name[:64]}")
            if "object at 0x" in str(row):
                errors.append(f"{table} / {key} 含未解析的脚本对象")
            if table == "districts":
                targets = row.get("convert_to")
                if not isinstance(targets, list) or not all(isinstance(t, str) for t in targets):
                    errors.append(f"{key} 区划转换目标格式错误")
                elif len(set(targets)) != len(targets):
                    notes.append(f"{key} 区划转换目标重复")
            if table == "ships_weapons":
                for field in ("damageMin", "damageMax", "windupMin", "windupMax", "cooldown", "accuracy"):
                    n = row.get(field)
                    if n is not None and (not isinstance(n, (int, float)) or not math.isfinite(n)):
                        errors.append(f"{key} 的 {field} 不是有效数值")
    counts = data["meta"].get("counts", {})
    if not counts:
        errors.append("meta.counts 缺失")
    for k, count in counts.items():
        if count != actual.get(k):
            errors.append(f"{k} 元数据记录 {count} 条，实际 {actual.get(k, '缺失')}")
    for k in set(data) - {"ships", "meta"} - set(counts):
        notes.append(f"{k} 未列入 meta.counts")
    return dict(files=len(data), version=data["meta"]["version"], errors=errors, notes=sorted(notes))


def catalog(data):
    groups = collections.defaultdict(list)
    for table, rows in tables(data):
        for r in rows:
            if isinstance(r, dict) and r.get("id"):
                groups[(table, r["id"])].append(r)
    # 同一个 ID 的多条变体均参与对比，不覆盖前一行。
    for rows in groups.values():
        rows.sort(key=lambda r: json.dumps(r, sort_keys=True, ensure_ascii=False))
    return groups


def diff(old, new):
    a, b = catalog(old), catalog(new)
    changes = []
    for table, key in sorted(set(a) | set(b)):
        left, right = a.get((table, key), []), b.get((table, key), [])
        if left == right:
            continue
        kind = "新增" if not left else "移除" if not right else "改动"
        fields = []
        if left and right:
            fields = sorted(k for k in set().union(*(r.keys() for r in left + right))
                            if [(k in r, r.get(k)) for r in left] != [(k in r, r.get(k)) for r in right])
        changes.append(dict(table=table, id=key, name=(right or left)[0].get("name", key),
                            kind=kind, fields=fields, before=left, after=right))
    return dict(old=old["meta"]["version"], new=new["meta"]["version"],
                added_files=sorted(new.keys()-old.keys()), removed_files=sorted(old.keys()-new.keys()),
                metadata=sorted(k for k in old["meta"].keys() | new["meta"].keys()
                                if k not in ("extractedAt", "extractSeconds") and old["meta"].get(k) != new["meta"].get(k)),
                counts=dict(collections.Counter(x["kind"] for x in changes)), entries=changes)


def fresh(project: Path, game: Path | None):
    """只运行项目现有提取器，复制脚本避免改变 web/data。"""
    if game and not game.is_dir():
        raise ValueError("找不到游戏安装目录")
    with tempfile.TemporaryDirectory(prefix="builder-extract-") as tmp:
        stage = Path(tmp)
        src = project / "parser"
        if not (src/"extract_stellaris.py").is_file():
            raise ValueError("需要原项目的 parser/extract_stellaris.py")
        shutil.copytree(src, stage/"parser", ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
        cmd = [sys.executable, "-B", "-X", "utf8", "parser/extract_stellaris.py"]
        if game:
            cmd.append(str(game.resolve()))
        subprocess.run(cmd, cwd=stage, check=True)
        return read_data(stage/"web"/"data")


def markdown(info, delta=None):
    title = ["# 构筑器数据体检", "", f"数据版本 {info['version']}，共 {info['files']} 个 JSON 文件。", ""]
    for key, label in (("errors","错误"), ("notes","需核查")):
        title += [f"## {label}（{len(info[key])}）", ""]
        title += ["- " + t for t in info[key][:60]] + [""]
        if len(info[key]) > 60:
            title += ["其余项目见同目录 audit.json。", ""]
    if delta:
        title += [f"## 版本对比　{delta['old']} → {delta['new']}", "",
                  "、".join(f"{key} {delta['counts'].get(key,0)} 项" for key in ["新增","移除","改动"]), "",
                  "元数据差异（忽略提取时间与耗时）　" + ("、".join(delta["metadata"]) or "无"), "",
                  "| 变化 | 类型 | 名称 | ID | 改动字段 |", "|---|---|---|---|---|"]
        for r in delta["entries"][:250]:
            fmt = lambda v: str(v).replace("|","／").replace("\n"," ")
            title.append("| " + " | ".join(map(fmt,[r["kind"], r["table"], r["name"], r["id"], "、".join(r["fields"])])) + " |")
        title += ["", "本页最多列出 250 项。全部变动及修改前后的原始值见 diff.json。删除的 ID 可能造成旧构筑失效。"]
    return "\n".join(title) + "\n"


def save_report(out: Path, info, delta=None):
    out.mkdir(parents=True, exist_ok=False)
    for name, payload in (("audit",info), ("diff",delta)):
        if payload is not None:
            (out/(name+".json")).write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    (out/"检查报告.md").write_text(markdown(info,delta), encoding="utf-8")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("project", nargs="?", type=Path, default=Path(__file__).resolve().parent.parent)
    g = p.add_mutually_exclusive_group()
    g.add_argument("--compare", type=Path, help="指定另一版 web/data 目录")
    g.add_argument("--extract", action="store_true", help="使用原项目脚本在临时目录提取当前游戏版本")
    p.add_argument("--game", type=Path, help="可选的游戏安装目录")
    args = p.parse_args()
    base = read_data(args.project/"web"/"data")
    other = read_data(args.compare) if args.compare else fresh(args.project, args.game) if args.extract else None
    info = audit(other or base)
    delta = diff(base,other) if other else None
    out = Path(__file__).resolve().parent/"reports"/dt.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    save_report(out,info,delta)
    print(f"{info['version']}，{len(info['errors'])} 项错误，{len(info['notes'])} 项需核查。报告位于 {out}")
    return 1 if info["errors"] else 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        sys.exit(str(exc))

