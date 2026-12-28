# -*- coding: utf-8 -*-
"""第三批静态系统只读提取器（由 extract_stellaris.main() 调用，保证全量可复现）。

覆盖：舰船组件集（含 component_templates 数值聚合）、星球类别、恒星类别、矿藏、
联邦类型/法律、银河焦点、舰段模板。严格保持译名零污染。
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List

import extract_stellaris as E
import gameplay
from clausewitz import Block, extract_modifiers, parse_script, resolve_number


def _expand_utility(game_dir: Path, block: Block) -> Block:
    items = []
    for entry in block.items:
        if len(entry) == 3 and entry[0] == "inline_script" and gameplay.inline_name(entry[2]) in {
            "ship_components/bio_ship_armor", "ship_components/bio_lm_ship_armor",
            "grand_archive/mutations/core_components/component_thrusters_bio",
        }:
            items.extend(gameplay.expand_inline(game_dir, entry[2]).items)
        else:
            items.append(entry)
    return Block(items)


def _collect_component_templates(game_dir: Path, gvars: Dict[str, Any]) -> Dict[str, List[Dict[str, Any]]]:
    """扫描 component_templates，按 component_set 聚合各尺寸模板的数值（power/modifiers/cost/upkeep）。"""
    by_set: Dict[str, List[Dict[str, Any]]] = {}
    behaviors = gameplay.extract_ship_behaviors(game_dir, gvars)["behaviors"]
    for path in E._txts(E._common_dir(game_dir, "component_templates")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for _k, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            utility = _k == "utility_component_template"
            if utility and block.get_first("inline_script"):
                block = _expand_utility(game_dir, block)
            behavior = block.get_first("ship_behavior")
            cs = block.get_first("component_set")
            # 恒星吞噬者的电脑没有 component_set，按行为归档并显式保留源脚本的缺项。
            if utility and behavior and not cs:
                cs = "combat_computers"
            if not isinstance(cs, str):
                continue
            size = block.get_first("size")
            tkey = block.get_first("key")
            variant: Dict[str, Any] = {
                "size": str(size) if isinstance(size, str) else "",
                "key": str(tkey) if isinstance(tkey, str) else "",
                "power": resolve_number(block.get_first("power", 0), lvars, gvars),
            }
            up = block.get_first("upgrades_to")
            if isinstance(up, str) and up:
                variant["upgrades_to"] = up
            pre = block.get_first("prerequisites")
            if isinstance(pre, Block):
                prereqs = [str(v) for v in pre.values()]
                if prereqs:
                    variant["prerequisites"] = prereqs
            elif isinstance(pre, str) and pre:
                variant["prerequisites"] = [pre]
            mods = extract_modifiers(block.get_first("modifier"), lvars, gvars)
            if mods:
                variant["modifiers"] = mods
            ship_mods = extract_modifiers(block.get_first("ship_modifier"), lvars, gvars)
            if ship_mods:
                variant["ship_modifiers"] = ship_mods
            for field in ("triggered_ship_modifier", "triggered_ship_design_modifier"):
                if block.get_first(field):
                    variant[field + "s"] = gameplay.triggered_modifiers(block, field, lvars, gvars)
            types = []
            if behavior:
                types.append("combat_computer" if utility else "strike_craft")
                variant["ship_behavior"] = behavior
                variant["preferred_attack_range"] = behaviors.get(behavior, {}).get("preferred_attack_range")
            if cs in ("thruster_components", "thruster_components_bio"):
                types.append("thruster")
            for layer in ("shield", "armor", "hull"):
                if f"ship_{layer}_add" in mods:
                    types.append(layer)
            if ship_mods.keys() & {"ship_shield_hardening_add", "ship_armor_hardening_add"}:
                types.append("hardening")
            if types:
                variant["types"] = types
                variant["source"] = f"common/component_templates/{path.name}"
                if not block.get_first("component_set"):
                    variant["component_set"] = None
                if block.get_first("potential"):
                    variant["potential"] = gameplay.condition(block.get_first("potential"), lvars, gvars)
                if block.get_first("hidden") == "yes":
                    variant["hidden"] = True
            res = block.get_first("resources")
            if isinstance(res, Block):
                cost: Dict[str, Any] = {}
                upkeep: Dict[str, Any] = {}
                for cb in res.get_all("cost"):
                    cost.update(extract_modifiers(cb, lvars, gvars))
                for ub in res.get_all("upkeep"):
                    upkeep.update(extract_modifiers(ub, lvars, gvars))
                if cost:
                    variant["cost"] = cost
                if upkeep:
                    variant["upkeep"] = upkeep
            by_set.setdefault(cs, []).append(variant)
    return by_set


def extract_component_sets(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取舰船组件集（武器/护盾/反应堆/推进器/实用模块），以 key 反查官方中文名，并聚合模板数值。"""
    out: List[Dict[str, Any]] = []
    seen = set()
    templates = _collect_component_templates(game_dir, gvars)
    for path in E._txts(E._common_dir(game_dir, "component_sets")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for _k, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            key = block.get_first("key")
            if not isinstance(key, str) or key in seen:
                continue
            name = E.t(key, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            seen.add(key)
            item: Dict[str, Any] = {
                "id": key,
                "name": name,
                "desc": E._safe_desc(f"{key}_desc", loc),
                "icon": str(block.get_first("icon", "")),
                "icon_frame": resolve_number(block.get_first("icon_frame", 0), lvars, gvars),
                "source": f"common/component_sets/{path.name}",
            }
            variants = templates.get(key)
            if variants:
                item["variants"] = variants
            out.append(item)
    return out


def extract_planet_classes(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取星球类别（气候、可殖民性、区划集、携带量）。"""
    path = E._common_dir(game_dir, "planet_classes") / "00_planet_classes.txt"
    out: List[Dict[str, Any]] = []
    if not path.exists():
        return out
    root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
    for pid, op, block in root.pairs():
        if not isinstance(block, Block) or not pid.startswith("pc_"):
            continue
        name = E.t(pid, loc)
        if not E._is_acceptable_loc_name(name):
            continue
        dset = block.get_first("district_set")
        ds_key = str(dset) if isinstance(dset, str) else ""
        out.append({
            "id": pid,
            "name": name,
            "desc": E._safe_desc(f"{pid}_desc", loc),
            "climate": str(block.get_first("climate", "")),
            "colonizable": block.get_first("colonizable") == "yes",
            "district_set": ds_key,
            "district_set_name": (E.t(ds_key, loc) if ds_key and E._is_acceptable_loc_name(E.t(ds_key, loc)) else ""),
            "carry_cap": resolve_number(block.get_first("carry_cap_per_free_district", 0), lvars, gvars),
            "source": f"common/planet_classes/{path.name}",
        })
    return out


def extract_star_classes(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取恒星类别（光谱、行星数、生成权重）。"""
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, "star_classes")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for sid, op, block in root.pairs():
            if not isinstance(block, Block) or not sid.startswith("sc_"):
                continue
            name = E.t(sid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            np = block.get_first("num_planets")
            np_min = np_max = None
            if isinstance(np, Block):
                np_min = resolve_number(np.get_first("min", 0), lvars, gvars)
                np_max = resolve_number(np.get_first("max", 0), lvars, gvars)
                num_planets = {"min": np_min, "max": np_max}
            else:
                num_planets = resolve_number(np, lvars, gvars) if np is not None else None
            planet_weights: Dict[str, Any] = {}
            for pk, _pop, pv in block.pairs():
                if pk.startswith("pc_") and isinstance(pv, Block):
                    w = resolve_number(pv.get_first("spawn_odds", 0), lvars, gvars)
                    if isinstance(w, (int, float)):
                        planet_weights[pk] = w
            item: Dict[str, Any] = {
                "id": sid,
                "name": name,
                "desc": E._safe_desc(f"{sid}_desc", loc),
                "class": str(block.get_first("class", "")),
                "num_planets": num_planets,
                "num_planets_min": np_min,
                "num_planets_max": np_max,
                "spawn_odds": resolve_number(block.get_first("spawn_odds", 0), lvars, gvars),
                "source": f"common/star_classes/{path.name}",
            }
            if planet_weights:
                item["planet_weights"] = planet_weights
            out.append(item)
    return out


def extract_deposits(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取星球矿藏/沉积（产出资源、生成权重）。"""
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, "deposits")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for did, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = E.t(did, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            res = block.get_first("resources")
            produces: Dict[str, Any] = {}
            if isinstance(res, Block):
                for pb in res.get_all("produces"):
                    produces.update(extract_modifiers(pb, lvars, gvars))
            out.append({
                "id": did,
                "name": name,
                "desc": E._safe_desc(f"{did}_desc", loc),
                "produces": produces,
                "drop_weight": resolve_number(block.get_first("drop_weight", 0), lvars, gvars),
                "is_null": block.get_first("is_null") == "yes",
                "source": f"common/deposits/{path.name}",
            })
    return out


def extract_federations(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, List[Dict[str, Any]]]:
    """提取联邦类型与联邦法律。"""
    result: Dict[str, List[Dict[str, Any]]] = {"types": [], "laws": []}
    for path in E._txts(E._common_dir(game_dir, "federation_types")):
        root, _ = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for fid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = E.t(fid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            result["types"].append({
                "id": fid, "name": name, "desc": E._safe_desc(f"{fid}_desc", loc),
                "potential": E._cond(block.get_first("potential")),
                "allow": E._cond(block.get_first("allow")),
                "source": f"common/federation_types/{path.name}",
            })
    for path in E._txts(E._common_dir(game_dir, "federation_laws")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for lid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = E.t(lid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            result["laws"].append({
                "id": lid, "name": name, "desc": E._safe_desc(f"{lid}_desc", loc),
                "cohesion_growth": resolve_number(block.get_first("cohesion_growth", 0), lvars, gvars),
                "modifiers": extract_modifiers(block.get_first("modifier"), lvars, gvars),
                "potential": E._cond(block.get_first("potential")),
                "allow": E._cond(block.get_first("allow")),
                "source": f"common/federation_laws/{path.name}",
            })
    return result


def extract_galactic_focuses(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取银河焦点（议会阶段目标）。"""
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, "galactic_focuses")):
        root, _ = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for fid, op, block in root.pairs():
            if not isinstance(block, Block) or not fid.startswith("galactic_focus_"):
                continue
            name = E.t(fid, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            out.append({
                "id": fid, "name": name, "desc": E._safe_desc(f"{fid}_desc", loc),
                "potential": E._cond(block.get_first("potential")),
                "trigger": E._cond(block.get_first("trigger")),
                "source": f"common/galactic_focuses/{path.name}",
            })
    return out


_SLOT_SIZE_MAP = {
    "small": "S",
    "medium": "M",
    "large": "L",
    "extra_large": "X",
    "titanic": "T",
    "torpedo": "G",
    "point_defence": "P",
    "planet_killer": "W",
    "engulf": "E",
    "aux": "A",
}


def _load_slot_template_map(game_dir: Path) -> Dict[str, str]:
    """只读解析 component_slot_templates，映射 template 名 -> S/M/L/X/T/G/P/H/W/E/A。"""
    tpl_map: Dict[str, str] = {}
    for path in E._txts(E._common_dir(game_dir, "component_slot_templates")):
        root, _ = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for tpl_id, op, tblk in root.pairs():
            if op != "=" or not isinstance(tblk, Block):
                continue
            comp = str(tblk.get_first("component", "")).lower()
            sz = str(tblk.get_first("size", "")).lower()
            if comp == "strike_craft":
                tpl_map[tpl_id] = "H"
            elif sz in _SLOT_SIZE_MAP:
                tpl_map[tpl_id] = _SLOT_SIZE_MAP[sz]
    return tpl_map


def _infer_slot_code(tpl_name: str, tpl_map: Dict[str, str]) -> str:
    if tpl_name in tpl_map:
        return tpl_map[tpl_name]
    low = tpl_name.lower()
    if "strike_craft" in low:
        return "H"
    if "point_defence" in low:
        return "P"
    if "missile" in low or "torpedo" in low:
        return "G"
    if "extra_large" in low:
        return "X"
    if "titanic" in low:
        return "T"
    if "planet_killer" in low:
        return "W"
    if "engulf" in low:
        return "E"
    if "large" in low:
        return "L"
    if "medium" in low:
        return "M"
    if "small" in low:
        return "S"
    return ""


def extract_section_templates(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取舰段模板（舰艏/舰身/舰尾的真实武器/舰载机槽与防御/辅助实用槽，取官方中文名）。"""
    tpl_map = _load_slot_template_map(game_dir)
    out: List[Dict[str, Any]] = []
    seen = set()
    for path in E._txts(E._common_dir(game_dir, "section_templates")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for _k, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            key = block.get_first("key")
            if not isinstance(key, str) or key in seen:
                continue
            name = E.t(key, loc)
            if not E._is_acceptable_loc_name(name):
                continue
            seen.add(key)
            ship_size = str(block.get_first("ship_size", ""))
            fits_on_slot = str(block.get_first("fits_on_slot", ""))
            slots: List[str] = []
            for cs in block.get_all("component_slot"):
                if isinstance(cs, Block):
                    tpl = str(cs.get_first("template", ""))
                    code = _infer_slot_code(tpl, tpl_map)
                    if code:
                        slots.append(code)
            res = block.get_first("resources")
            cost: Dict[str, Any] = {}
            if isinstance(res, Block):
                for cb in res.get_all("cost"):
                    cost.update(extract_modifiers(cb, lvars, gvars))
            out.append({
                "id": key,
                "name": name,
                "ship_size": ship_size,
                "fits_on_slot": fits_on_slot,
                "component_slots": slots,
                "small_utility_slots": int(resolve_number(block.get_first("small_utility_slots", 0), lvars, gvars) or 0),
                "medium_utility_slots": int(resolve_number(block.get_first("medium_utility_slots", 0), lvars, gvars) or 0),
                "large_utility_slots": int(resolve_number(block.get_first("large_utility_slots", 0), lvars, gvars) or 0),
                "aux_utility_slots": int(resolve_number(block.get_first("aux_utility_slots", 0), lvars, gvars) or 0),
                "cost": cost,
                "icon": str(block.get_first("icon", "")),
                "source": f"common/section_templates/{path.name}",
            })
    return out


def extract_all(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Any]:
    feds = extract_federations(game_dir, loc, gvars)
    return {
        "component_sets": extract_component_sets(game_dir, loc, gvars),
        "planet_classes": extract_planet_classes(game_dir, loc, gvars),
        "star_classes": extract_star_classes(game_dir, loc, gvars),
        "deposits": extract_deposits(game_dir, loc, gvars),
        "federation_types": feds["types"],
        "federation_laws": feds["laws"],
        "galactic_focuses": extract_galactic_focuses(game_dir, loc, gvars),
        "section_templates": extract_section_templates(game_dir, loc, gvars),
    }
