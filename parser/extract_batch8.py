# -*- coding: utf-8 -*-
"""第九批静态系统只读提取器（由 extract_stellaris.main() 调用，保证全量可复现）。

覆盖：物种原型（特质点数/槽位）、巨构模块、情报等级、宇宙风暴类型、间谍行动分类、
先驱文明、地图模式、可交易行动、决议分组、舰船分类、通知修正、星区焦点、
属国特化类型、政策分类、星区类型、飞升天赋分类。严格保持译名零污染。
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List

import extract_stellaris as E
from clausewitz import Block, extract_modifiers, parse_script, resolve_number


def _txts(folder: Path) -> List[Path]:
    if not folder.exists():
        return []
    return sorted(
        p for p in folder.glob("*.txt")
        if not any(k in p.name.upper() for k in ("README", "HOW_TO", "DOCUMENTATION", "EXAMPLE"))
    )


def _generic(
    folder: Path,
    source_rel: str,
    loc: Dict[str, Any],
    gvars: Dict[str, Any],
    extra: Dict[str, Any] = None,
) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    seen = set()
    for path in _txts(folder):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for eid, op, block in root.pairs():
            if not isinstance(block, Block) or eid in seen:
                continue
            name = E.t(eid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            seen.add(eid)
            item: Dict[str, Any] = {
                "id": eid,
                "name": name,
                "desc": E._safe_desc(f"{eid}_desc", loc),
                "source": f"common/{source_rel}/{path.name}",
            }
            for out_key, spec in (extra or {}).items():
                src_key, kind = spec
                raw = block.get_first(src_key)
                if kind == "num":
                    item[out_key] = resolve_number(raw, lvars, gvars)
                elif kind == "str":
                    item[out_key] = str(raw) if raw is not None else ""
                elif kind == "mods":
                    item[out_key] = extract_modifiers(raw, lvars, gvars)
                elif kind == "cond":
                    item[out_key] = raw.to_plain() if isinstance(raw, Block) else None
                elif kind == "list":
                    item[out_key] = [str(v) for v in raw.values()] if isinstance(raw, Block) else []
                elif kind == "res":
                    res: Dict[str, Any] = {}
                    if isinstance(raw, Block):
                        for kk in ("cost", "upkeep"):
                            got: Dict[str, Any] = {}
                            for sub in raw.get_all(kk):
                                got.update(extract_modifiers(sub, lvars, gvars))
                            if got:
                                res[kk] = got
                    item[out_key] = res
            out.append(item)
    return out


def extract_all(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Any]:
    common = game_dir / "common"
    return {
        "species_archetypes": _generic(
            common / "species_archetypes", "species_archetypes", loc, gvars,
            {"species_trait_points": ("species_trait_points", "num"),
             "species_max_traits": ("species_max_traits", "num")},
        ),
        "megastructure_modules": _generic(
            common / "megastructure_modules", "megastructure_modules", loc, gvars,
            {"construction_days": ("construction_days", "num"),
             "resources": ("resources", "res"),
             "modifiers": ("triggered_country_modifier", "mods"),
             "potential": ("potential", "cond")},
        ),
        "intel_levels": _generic(
            common / "intel_levels", "intel_levels", loc, gvars,
            {"government": ("government", "num"), "diplomacy": ("diplomacy", "num"),
             "economy": ("economy", "num"), "technology": ("technology", "num"),
             "military": ("military", "num")},
        ),
        "storm_types": _generic(
            common / "storm_types", "storm_types", loc, gvars,
            {"affect_shield_regen": ("affect_shield_regen", "num")},
        ),
        "espionage_operation_categories": _generic(
            common / "espionage_operation_categories", "espionage_operation_categories", loc, gvars,
            {},
        ),
        "precursor_civilizations": _generic(
            common / "precursor_civilizations", "precursor_civilizations", loc, gvars,
            {"size": ("size", "num")},
        ),
        "map_modes": _generic(
            common / "map_modes", "map_modes", loc, gvars,
            {},
        ),
        "tradable_actions": _generic(
            common / "tradable_actions", "tradable_actions", loc, gvars,
            {"potential": ("potential", "cond")},
        ),
        "resolution_groups": _generic(
            common / "resolution_groups", "resolution_groups", loc, gvars,
            {},
        ),
        "ship_categories": _generic(
            common / "ship_categories", "ship_categories", loc, gvars,
            {},
        ),
        "notification_modifiers": _generic(
            common / "notification_modifiers", "notification_modifiers", loc, gvars,
            {},
        ),
        "sector_focuses": _generic(
            common / "sector_focuses", "sector_focuses", loc, gvars,
            {"hidden": ("hidden", "str")},
        ),
        "specialist_subject_types": _generic(
            common / "specialist_subject_types", "specialist_subject_types", loc, gvars,
            {},
        ),
        "policy_categories": _generic(
            common / "policy_categories", "policy_categories", loc, gvars,
            {},
        ),
        "sector_types": _generic(
            common / "sector_types", "sector_types", loc, gvars,
            {"max_jumps": ("max_jumps", "num")},
        ),
        "ascension_perk_categories": _generic(
            common / "ascension_perk_categories", "ascension_perk_categories", loc, gvars,
            {"ascension_perks": ("ascension_perks", "list")},
        ),
    }
