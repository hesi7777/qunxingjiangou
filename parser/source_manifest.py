"""按实体记录数值和逻辑的 SHA-256，独立于翻译、路径和提取时刻。"""

from __future__ import annotations

from hashlib import sha256
import json


ROW_DOMAINS = (
    "origins", "civics", "traditions", "ascension_perks", "species_traits", "technologies",
    "component_sets", "section_templates",
)
METADATA = {"desc", "effect_desc", "category_name", "source", "sources", "icon", "icon_frame",
            "extractedAt", "extractSeconds", "base_build_cost_source"}


def _content(value):
    if isinstance(value, dict):
        # 仅忽略有 id 的实体译名。tradition_swap.name 等逻辑标识必须进入指纹。
        return {k: _content(v) for k, v in value.items()
                if k not in METADATA and not (k == "name" and "id" in value)}
    if isinstance(value, list):
        # 组件变体可来自不同文件，文件名变更不应影响集合指纹。条件与阶段的顺序仍保留。
        if value and all(isinstance(v, dict) and "key" in v for v in value):
            value = sorted(value, key=lambda v: v["key"])
        return [_content(v) for v in value]
    if isinstance(value, float) and value.is_integer():
        return int(value)
    return value


def fingerprint(value) -> str:
    raw = json.dumps(_content(value), ensure_ascii=False, allow_nan=False,
                     sort_keys=True, separators=(",", ":"))
    return sha256(raw.encode("utf-8")).hexdigest()


def _rules(gameplay: dict):
    for section, data in gameplay.items():
        for key in ("defines", "resources", "behaviors"):
            for entity_id, entity in data.get(key, {}).items():
                if section == "shortages":
                    entity_id = entity["id"]
                yield f"{section}.{entity_id}", entity
        if data.get("edict_size_effect") is not None:
            yield f"{section}.edict_size_effect", data["edict_size_effect"]


def _domain(entries) -> dict:
    hashes = {}
    for entity_id, value in entries:
        if not entity_id or entity_id in hashes:
            raise ValueError(f"指纹实体 ID 为空或重复：{entity_id!r}")
        hashes[entity_id] = fingerprint(value)
    return {"count": len(hashes), "fingerprints": dict(sorted(hashes.items()))}


def build_manifest(datasets: dict) -> dict:
    meta = datasets["meta.json"]
    domains = {}
    for name in ROW_DOMAINS:
        domains[name] = _domain((row["id"], row) for row in datasets[name + ".json"])
    domains["ships"] = _domain(
        (row["id"], row) for items in datasets["ships.json"].values() if isinstance(items, list)
        for row in items
    )
    domains["gameplay_defines"] = _domain(_rules(datasets["gameplay_defines.json"]))
    return {
        "schemaVersion": 1, "algorithm": "sha256",
        "version": meta["version"], "rawVersion": meta["rawVersion"], "extractedAt": meta["extractedAt"],
        "domains": dict(sorted(domains.items())),
    }
