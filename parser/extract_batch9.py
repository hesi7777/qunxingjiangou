# -*- coding: utf-8 -*-
"""第十批静态系统只读提取器（由 extract_stellaris.main() 调用，保证全量可复现）。

覆盖：国家类型、外交行动、变异、AI 性格、超空间通道、失落帝国、游戏规则、
星界裂隙、协定资源、人口分类、议会日程。严格保持译名零污染（无官方中文名跳过）。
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


def _generic(folder: Path, source_rel: str, loc: Dict[str, Any], gvars: Dict[str, Any], extra: Dict[str, Any] = None) -> List[Dict[str, Any]]:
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
            for out_key, (src_key, kind) in (extra or {}).items():
                raw = block.get_first(src_key)
                if kind == "num":
                    val = resolve_number(raw, lvars, gvars)
                    if isinstance(val, (int, float)):
                        item[out_key] = val
                elif kind == "str":
                    if raw is not None and not isinstance(raw, Block):
                        item[out_key] = str(raw)
                elif kind == "mods":
                    mods = extract_modifiers(raw, lvars, gvars)
                    if mods:
                        item[out_key] = mods
                elif kind == "res":
                    res: Dict[str, Any] = {}
                    if isinstance(raw, Block):
                        for kk in ("cost", "upkeep"):
                            got: Dict[str, Any] = {}
                            for sub in raw.get_all(kk):
                                got.update(extract_modifiers(sub, lvars, gvars))
                            if got:
                                res[kk] = got
                    if res:
                        item[out_key] = res
            out.append(item)
    return out


def _extract_mutations(folder: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取太空兽群全部变异定义（mutations.txt + unique_mutations.txt），通过 ship_components 回退解析官方简中名称与描述。"""
    import re as _re
    out: List[Dict[str, Any]] = []
    seen = set()
    for path in _txts(folder):
        root, _lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for eid, op, block in root.pairs():
            if not isinstance(block, Block) or eid in seen:
                continue
            sc_blk = block.get_first("ship_components")
            ship_components: Dict[str, str] = {}
            comp_keys: List[str] = []
            if isinstance(sc_blk, Block):
                for sz_k, _, ck in sc_blk.pairs():
                    if isinstance(ck, str):
                        ship_components[str(sz_k)] = ck
                        comp_keys.append(ck)
            cands: List[str] = [eid, eid.upper(), f"MUTATION_{eid.upper()}"]
            for ck in comp_keys:
                base = _re.sub(r"_(EXTRA_LARGE|LARGE|MEDIUM|SMALL)$", "", ck)
                cands.extend([base, ck])
            name = ""
            for c in cands:
                if c in loc:
                    cleaned = E.clean_loc_text(loc[c], loc)
                    if E._is_acceptable_loc_name(cleaned):
                        name = cleaned
                        break
            if not name:
                continue
            desc = ""
            for c in cands:
                for dk in (f"{c}_DESC" if c.isupper() else f"{c}_desc", f"{c}_desc", f"{c}_DESC"):
                    if dk in loc:
                        dclean = E.clean_loc_text(loc[dk], loc)
                        if dclean and "$" not in dclean:
                            desc = dclean
                            break
                if desc:
                    break
            seen.add(eid)
            item: Dict[str, Any] = {
                "id": eid,
                "name": name,
                "desc": desc,
                "type": str(block.get_first("type") or ""),
                "is_unique": block.get_first("is_unique") == "yes",
                "source": f"common/mutations/{path.name}",
            }
            upgrades_to = block.get_first("upgrades_to")
            if isinstance(upgrades_to, str) and upgrades_to:
                item["upgrades_to"] = upgrades_to
            disables = block.get_first("component_slot_size_to_disable")
            if isinstance(disables, str) and disables:
                item["disables_slot"] = disables
            if ship_components:
                item["ship_components"] = ship_components
            out.append(item)
    return out


def extract_all(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Any]:
    common = game_dir / "common"
    return {
        "country_types": _generic(
            common / "country_types", "country_types", loc, gvars,
            {"counts_for_victory": ("counts_for_victory", "str"), "diplomatic_wars": ("diplomatic_wars", "str"),
             "observable": ("observable", "str"), "needs_survey": ("needs_survey", "str"),
             "is_space_critter": ("is_space_critter", "str")},
        ),
        "diplomatic_actions": _generic(
            common / "diplomatic_actions", "diplomatic_actions", loc, gvars,
            {"action_type": ("action_type", "str"), "require_envoy": ("require_envoy", "str")},
        ),
        "mutations": _extract_mutations(common / "mutations", loc, gvars),
        "personalities": _generic(
            common / "personalities", "personalities", loc, gvars,
            {"aggressiveness": ("aggressiveness", "num"), "bravery": ("bravery", "num")},
        ),
        "bypass": _generic(
            common / "bypass", "bypass", loc, gvars,
            {"ftl_multiplier": ("ftl_multiplier", "num"), "connection_type": ("connection_type", "str")},
        ),
        "fallen_empires": _generic(common / "fallen_empires", "fallen_empires", loc, gvars, {}),
        "game_rules": _generic(common / "game_rules", "game_rules", loc, gvars, {}),
        "astral_rifts": _generic(common / "astral_rifts", "astral_rifts", loc, gvars, {}),
        "agreement_resources": _generic(
            common / "agreement_resources", "agreement_resources", loc, gvars,
            {"resources": ("resources", "res")},
        ),
        "pop_categories": _generic(
            common / "pop_categories", "pop_categories", loc, gvars,
            {"rank": ("rank", "num")},
        ),
        "council_agendas": _generic(
            common / "council_agendas", "council_agendas", loc, gvars,
            {"modifier": ("modifier", "mods"), "finish_modifier": ("finish_modifier", "mods")},
        ),
    }
