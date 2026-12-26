# -*- coding: utf-8 -*-
"""第四批静态系统只读提取器（由 extract_stellaris.main() 调用，保证全量可复现）。

覆盖：间谍行动、陆军、好感修正、局势、协定条款、经济分类。
严格保持译名零污染（复用 E.t / E.clean_loc_text / E._is_acceptable_loc_name / E._safe_desc）。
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


def _cond(block: Any) -> Any:
    return block.to_plain() if isinstance(block, Block) else None


def extract_espionage_operations(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in _txts(game_dir / "common" / "espionage_operation_types"):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for oid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = E.t(oid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            cats = block.get_first("categories")
            out.append({
                "id": oid,
                "name": name,
                "desc": E._safe_desc(f"{oid}_desc", loc),
                "spy_power_cost": resolve_number(block.get_first("spy_power_cost", 0), lvars, gvars),
                "stage": resolve_number(block.get_first("stage", 0), lvars, gvars),
                "categories": [str(v) for v in cats.values()] if isinstance(cats, Block) else [],
                "resources": _res_block(block.get_first("resources"), lvars, gvars),
                "potential": _cond(block.get_first("potential")),
                "allow": _cond(block.get_first("allow")),
                "source": f"common/espionage_operation_types/{path.name}",
            })
    return out


def extract_armies(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in _txts(game_dir / "common" / "armies"):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for aid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = E.t(aid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            out.append({
                "id": aid,
                "name": name,
                "desc": E._safe_desc(f"{aid}_desc", loc),
                "damage": resolve_number(block.get_first("damage", 0), lvars, gvars),
                "health": resolve_number(block.get_first("health", 0), lvars, gvars),
                "morale": resolve_number(block.get_first("morale", 0), lvars, gvars),
                "defensive": block.get_first("defensive") == "yes",
                "collateral_damage": resolve_number(block.get_first("collateral_damage", 0), lvars, gvars),
                "war_exhaustion": resolve_number(block.get_first("war_exhaustion", 0), lvars, gvars),
                "resources": _res_block(block.get_first("resources"), lvars, gvars),
                "potential": _cond(block.get_first("potential")),
                "source": f"common/armies/{path.name}",
            })
    return out


def extract_opinion_modifiers(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in _txts(game_dir / "common" / "opinion_modifiers"):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for oid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = E.t(oid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            ob = block.get_first("opinion")
            opinion = None
            if isinstance(ob, Block):
                for key in ("base", "add"):
                    val = resolve_number(ob.get_first(key), lvars, gvars)
                    if isinstance(val, (int, float)):
                        opinion = val
                        break
            else:
                opinion = resolve_number(ob, lvars, gvars)
            if not isinstance(opinion, (int, float)):
                continue
            out.append({
                "id": oid,
                "name": name,
                "opinion": opinion,
                "source": f"common/opinion_modifiers/{path.name}",
            })
    return out


def extract_situations(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in _txts(game_dir / "common" / "situations"):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for sid, op, block in root.pairs():
            if not isinstance(block, Block) or not sid.startswith("situation_"):
                continue
            name = E.t(sid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            out.append({
                "id": sid,
                "name": name,
                "desc": E._safe_desc(f"{sid}_desc", loc),
                "monthly_progress": resolve_number(block.get_first("monthly_progress", 0), lvars, gvars),
                "category": str(block.get_first("situation_log_category", "")),
                "source": f"common/situations/{path.name}",
            })
    return out


def extract_agreement_terms(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in _txts(game_dir / "common" / "agreement_terms"):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for tid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = E.t(tid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            out.append({
                "id": tid,
                "name": name,
                "desc": E._safe_desc(f"{tid}_desc", loc),
                "term_type": str(block.get_first("term_type", "")),
                "hidden": block.get_first("hidden") == "yes",
                "source": f"common/agreement_terms/{path.name}",
            })
    return out


def extract_economic_categories(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    seen = set()
    for path in _txts(game_dir / "common" / "economic_categories"):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for cid, op, block in root.pairs():
            if not isinstance(block, Block) or cid in seen:
                continue
            name = E.t(cid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            seen.add(cid)
            out.append({
                "id": cid,
                "name": name,
                "hidden": block.get_first("hidden") == "yes",
                "use_for_ai_budget": block.get_first("use_for_ai_budget") == "yes",
                "source": f"common/economic_categories/{path.name}",
            })
    return out


def extract_all(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "espionage_operations": extract_espionage_operations(game_dir, loc, gvars),
        "armies": extract_armies(game_dir, loc, gvars),
        "opinion_modifiers": extract_opinion_modifiers(game_dir, loc, gvars),
        "situations": extract_situations(game_dir, loc, gvars),
        "agreement_terms": extract_agreement_terms(game_dir, loc, gvars),
        "economic_categories": extract_economic_categories(game_dir, loc, gvars),
    }
