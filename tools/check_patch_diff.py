"""离线比较两次提取的逐条指纹。

python -B -X utf8 tools/check_patch_diff.py old.json new.json [--json]
python -B -X utf8 tools/check_patch_diff.py --ref HEAD [--json]
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[1]
MANIFEST = "web/data/source_manifest.json"


def _index(manifest: dict) -> dict:
    if not isinstance(manifest, dict) or manifest.get("schemaVersion") != 1 or manifest.get("algorithm") != "sha256":
        raise ValueError("仅支持 schemaVersion=1 且 algorithm=sha256 的版本清单")
    domains = manifest.get("domains")
    if not isinstance(domains, dict) or not domains:
        raise ValueError("版本清单缺少 domains")
    index = {}
    for name, domain in domains.items():
        hashes = domain.get("fingerprints") if isinstance(domain, dict) else None
        if not isinstance(hashes, dict) or domain.get("count") != len(hashes):
            raise ValueError(f"{name} 缺少指纹或计数不一致")
        for entity_id, digest in hashes.items():
            if not entity_id or not isinstance(digest, str) or not re.fullmatch("[a-f0-9]{64}", digest):
                raise ValueError(f"{name}/{entity_id} 的 ID 或 SHA-256 无效")
        index[name] = hashes
    return index


def compare_manifests(old: dict, new: dict) -> dict:
    before, after = _index(old), _index(new)
    changes = {}
    totals = {"added": 0, "removed": 0, "changed": 0}
    for name in sorted(before.keys() | after.keys()):
        a, b = before.get(name, {}), after.get(name, {})
        diff = {
            "added": sorted(b.keys() - a.keys()),
            "removed": sorted(a.keys() - b.keys()),
            "changed": sorted(k for k in a.keys() & b.keys() if a[k] != b[k]),
        }
        if any(diff.values()):
            changes[name] = diff
            for key, ids in diff.items():
                totals[key] += len(ids)
    return {"from": old.get("version"), "to": new.get("version"), "totals": totals, "domains": changes}


def read_ref(ref: str, root: Path) -> dict:
    if not ref or ref.startswith("-") or ":" in ref:
        raise ValueError("请提供有效的 Git 引用")
    result = subprocess.run(
        ["git", "show", "--no-ext-diff", "--end-of-options", f"{ref}:{MANIFEST}"],
        cwd=root, capture_output=True, encoding="utf-8",
    )
    if result.returncode:
        raise ValueError(f"无法从 {ref} 读取 {MANIFEST}，{result.stderr.strip()}")
    return json.loads(result.stdout)


def summary(report: dict) -> str:
    labels = {"added": "新增", "removed": "删除", "changed": "变更"}
    lines = [f"{report['from']} → {report['to']}",
             "，".join(f"{label} {report['totals'][k]}" for k, label in labels.items())]
    for domain, diff in report["domains"].items():
        for key, ids in diff.items():
            if ids:
                lines.append(f"{domain} {labels[key]} {len(ids)}  " + "、".join(ids))
    return "\n".join(lines)


def main(argv=None) -> None:
    parser = argparse.ArgumentParser(description="按 ID 比较两份 source_manifest.json")
    parser.add_argument("files", nargs="*", type=Path, metavar="FILE", help="旧清单与新清单，新清单默认用当前工作树")
    parser.add_argument("--ref", help="从指定 Git 引用读取旧清单，可另给一个新清单路径")
    parser.add_argument("--json", action="store_true", help="输出机器可读的 JSON 差异")
    args = parser.parse_args(argv)
    if len(args.files) + (args.ref is not None) not in (1, 2):
        parser.error("需要 OLD [NEW] 或 --ref REF [NEW]")
    try:
        paths = iter(args.files)
        old = read_ref(args.ref, ROOT) if args.ref is not None else json.loads(next(paths).read_text(encoding="utf-8"))
        new = json.loads(next(paths, ROOT / MANIFEST).read_text(encoding="utf-8"))
        report = compare_manifests(old, new)
    except (OSError, ValueError) as exc:
        parser.error(str(exc))
    print(json.dumps(report, ensure_ascii=False, indent=2) if args.json else summary(report))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
