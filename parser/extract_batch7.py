# -*- coding: utf-8 -*-
"""第八批静态系统只读提取器（由 extract_stellaris.main() 调用，保证全量可复现）。

覆盖：星界行动、文物行动、传统分类、联邦法分类、星系类型、巨构超频类型、
情报分类、物种命名表、协定条款取值、脚本动作、殖民地自动化分类。
严格保持译名零污染（无官方中文名的条目直接跳过）。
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
    list_only: bool = False,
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
            out.append(item)
    return out


def extract_all(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Any]:
    common = game_dir / "common"
    return {
        "astral_actions": _generic(
            common / "astral_actions", "astral_actions", loc, gvars,
            {"cooldown": ("cooldown", "num"), "unlock_threshold": ("unlock_threshold", "num"),
             "activation_cost": ("activation_cost", "mods"), "potential": ("potential", "cond")},
        ),
        "artifact_actions": _generic(
            common / "artifact_actions", "artifact_actions", loc, gvars,
            {"potential": ("potential", "cond"), "allow": ("allow", "cond")},
        ),
        "tradition_categories": _generic(
            common / "tradition_categories", "tradition_categories", loc, gvars,
            {"traditions": ("traditions", "list"), "tree_template": ("tree_template", "str")},
        ),
        "federation_law_categories": _generic(
            common / "federation_law_categories", "federation_law_categories", loc, gvars,
            {"laws": ("laws", "list")},
        ),
        "system_types": _generic(
            common / "system_types", "system_types", loc, gvars,
            {"potential": ("potential", "cond")},
        ),
        "megastructure_overclock_types": _generic(
            common / "megastructure_overclock_types", "megastructure_overclock_types", loc, gvars,
            {"potential": ("potential", "cond")},
        ),
        "intel_categories": _generic(
            common / "intel_categories", "intel_categories", loc, gvars,
            {"intel_level": ("intel_level", "num")},
        ),
        "species_names": _generic(
            common / "species_names", "species_names", loc, gvars,
            {},
        ),
        "agreement_term_values": _generic(
            common / "agreement_term_values", "agreement_term_values", loc, gvars,
            {"term": ("term", "str")},
        ),
        "scripted_actions": _generic(
            common / "scripted_actions", "scripted_actions", loc, gvars,
            {"possible": ("possible", "cond")},
        ),
        "colony_automation_categories": _generic(
            common / "colony_automation_categories", "colony_automation_categories", loc, gvars,
            {},
        ),
    }
