# -*- coding: utf-8 -*-
"""第七批静态系统只读提取器（由 extract_stellaris.main() 调用，保证全量可复现）。

覆盖：游戏概念术语词典、考古遗址类型、附庸特长、协定预设。严格保持译名零污染。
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


def extract_all(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Any]:
    common = game_dir / "common"
    out: Dict[str, List[Dict[str, Any]]] = {
        "game_concepts": [], "archaeological_site_types": [],
        "specialist_subject_perks": [], "agreement_presets": [],
    }
    # 游戏概念术语词典
    seen = set()
    for path in _txts(common / "game_concepts"):
        root, _ = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for cid, op, block in root.pairs():
            if not isinstance(block, Block) or not cid.startswith("concept_") or cid in seen:
                continue
            name = E.t(cid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            seen.add(cid)
            alias = block.get_first("alias")
            out["game_concepts"].append({
                "id": cid,
                "name": name,
                "desc": E._safe_desc(f"{cid}_desc", loc),
                "aliases": [str(v) for v in alias.values()] if isinstance(alias, Block) else [],
                "source": f"common/game_concepts/{path.name}",
            })
    # 考古遗址类型
    for path in _txts(common / "archaeological_site_types"):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for sid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = E.t(sid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            out["archaeological_site_types"].append({
                "id": sid, "name": name,
                "desc": E._safe_desc(f"{sid}_desc", loc),
                "level": resolve_number(block.get_first("level", 0), lvars, gvars),
                "spawn_chance": resolve_number(block.get_first("spawn_chance", 0), lvars, gvars),
                "source": f"common/archaeological_site_types/{path.name}",
            })
    # 附庸特长
    for path in _txts(common / "specialist_subject_perks"):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for pid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = E.t(pid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            out["specialist_subject_perks"].append({
                "id": pid, "name": name,
                "desc": E._safe_desc(f"{pid}_desc", loc),
                "main_perk": block.get_first("main_perk") == "yes",
                "modifiers": extract_modifiers(block.get_first("subject_modifier"), lvars, gvars),
                "source": f"common/specialist_subject_perks/{path.name}",
            })
    # 协定预设
    for path in _txts(common / "agreement_presets"):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for pid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = E.t(pid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            out["agreement_presets"].append({
                "id": pid, "name": name,
                "desc": E._safe_desc(f"{pid}_desc", loc),
                "overlord_weight": resolve_number(block.get_first("overlord_weight", 0), lvars, gvars),
                "subject_weight": resolve_number(block.get_first("subject_weight", 0), lvars, gvars),
                "source": f"common/agreement_presets/{path.name}",
            })
    return out
