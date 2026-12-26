# -*- coding: utf-8 -*-
"""第六批静态系统只读提取器（由 extract_stellaris.main() 调用，保证全量可复现）。

覆盖：舰体尺寸数值、遗物样本、异常、决策、殖民地类型、联邦特长、决议分类、
间谍资产、星基类型、天灾等级。严格保持译名零污染。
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


def _cond(block: Any) -> Any:
    return block.to_plain() if isinstance(block, Block) else None


def _res_block(block: Any, lvars: Dict[str, Any], gvars: Dict[str, Any], keys=("cost", "upkeep")) -> Dict[str, Dict[str, Any]]:
    out: Dict[str, Dict[str, Any]] = {}
    if not isinstance(block, Block):
        return out
    for key in keys:
        got: Dict[str, Any] = {}
        for sub in block.get_all(key):
            got.update(extract_modifiers(sub, lvars, gvars))
        if got:
            out[key] = got
    return out


def _generic(
    folder: Path,
    source_rel: str,
    loc: Dict[str, Any],
    gvars: Dict[str, Any],
    extra_fields: Dict[str, Any] = None,
) -> List[Dict[str, Any]]:
    """通用提取：按顶层 id 取官方中文名，附带指定数值字段与修正。"""
    out: List[Dict[str, Any]] = []
    for path in _txts(folder):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for eid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = E.t(eid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            item: Dict[str, Any] = {
                "id": eid,
                "name": name,
                "desc": E._safe_desc(f"{eid}_desc", loc),
                "source": f"common/{source_rel}/{path.name}",
            }
            for out_key, spec in (extra_fields or {}).items():
                src_key, kind = spec
                raw = block.get_first(src_key)
                if kind == "num":
                    item[out_key] = resolve_number(raw, lvars, gvars)
                elif kind == "str":
                    item[out_key] = str(raw) if raw is not None else ""
                elif kind == "mods":
                    item[out_key] = extract_modifiers(raw, lvars, gvars)
                elif kind == "cond":
                    item[out_key] = _cond(raw)
                elif kind == "res":
                    item[out_key] = _res_block(raw, lvars, gvars)
            out.append(item)
    return out


def extract_all(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Any]:
    common = game_dir / "common"
    return {
        "ship_sizes": _generic(
            common / "ship_sizes", "ship_sizes", loc, gvars,
            {
                "class": ("class", "str"),
                "base_buildtime": ("base_buildtime", "num"),
                "acceleration": ("acceleration", "num"),
                "combat_disengage_chance": ("combat_disengage_chance", "num"),
                "collision_radius": ("collision_radius", "num"),
                "resources": ("resources", "res"),
            },
        ),
        "specimens": _generic(
            common / "specimens", "specimens", loc, gvars,
            {"type": ("type", "str"), "modifiers": ("triggered_country_modifier", "mods")},
        ),
        "anomalies": _generic(
            common / "anomalies", "anomalies", loc, gvars,
            {"level": ("level", "num"), "spawn_chance": ("spawn_chance", "num")},
        ),
        "decisions": _generic(
            common / "decisions", "decisions", loc, gvars,
            {"resources": ("resources", "res"), "potential": ("potential", "cond"), "allow": ("allow", "cond")},
        ),
        "colony_types": _generic(
            common / "colony_types", "colony_types", loc, gvars,
            {"potential": ("potential", "cond")},
        ),
        "federation_perks": _generic(
            common / "federation_perks", "federation_perks", loc, gvars,
            {"members_modifier": ("members_modifier", "mods")},
        ),
        "resolution_categories": _generic(
            common / "resolution_categories", "resolution_categories", loc, gvars,
            {"group": ("group", "str")},
        ),
        "espionage_assets": _generic(
            common / "espionage_assets", "espionage_assets", loc, gvars,
            {"active": ("active", "cond"), "passive": ("passive", "cond"), "potential": ("potential", "cond")},
        ),
        "starbase_types": _generic(
            common / "starbase_types", "starbase_types", loc, gvars,
            {"potential": ("potential", "cond")},
        ),
        "crisis_levels": _generic(
            common / "crisis_levels", "crisis_levels", loc, gvars,
            {"required_crisis_currency": ("required_crisis_currency", "num"), "perks": ("perks", "cond")},
        ),
    }
