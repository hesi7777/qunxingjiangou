# -*- coding: utf-8 -*-
"""第二批静态系统只读提取器（由 extract_stellaris.main() 调用，保证全量可复现）。

覆盖：星基建筑/模块、区划、领袖职业与等级、派系、星球与静态修正、战争目标、
地球化链接、遗物，以及巨构建成修正/产出补全。严格保持 AST 作用域分离与译名零污染。
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import extract_stellaris as E
from clausewitz import Block, extract_modifiers, parse_script, resolve_number

_NON_MOD_KEYS = {
    "icon", "icon_frame", "category", "potential", "possible", "allow", "custom_tooltip",
    "custom_tooltip_with_modifiers", "show_only_custom_tooltip", "trigger_true_key_override",
    "fix_key", "should_mult_desc", "mult", "is_null", "spawn_chance", "desc", "name",
    "text", "trigger", "limit", "resources", "inline_script", "ai_weight",
}
_BARE_ID_RE = re.compile(r"^[a-z0-9_]+$")


def _good_name(name: str, raw_id: str = "") -> bool:
    """允许真实中文或英文官方译名；拒绝占位符、颜色码、括号残留、裸 ID、异常长与 *_DESC。"""
    if not name or len(name) > 36:
        return False
    if any(ch in name for ch in "$§['"):
        return False
    if name.upper().endswith("_DESC") or _BARE_ID_RE.fullmatch(name):
        return False
    if raw_id and name == raw_id:
        return False
    if re.search(r"\[[A-Za-z]", name):
        return False
    return True


def _pick_name(keys: List[str], loc: Dict[str, str], raw_id: str = "") -> str:
    """先查简中，再回退英文官方译名；仍无则空串（调用方跳过该条目）。"""
    for key in keys:
        if not key:
            continue
        for table in (loc, E._EN_LOC):
            if key in table:
                val = E.clean_loc_text(table[key], table).strip()
                if _good_name(val, raw_id):
                    return val
    return ""


def _pick_desc(keys: List[str], loc: Dict[str, str]) -> str:
    for key in keys:
        if not key:
            continue
        for table in (loc, E._EN_LOC):
            if key in table:
                raw = E.clean_loc_text(table[key], table)
                val = E._VAR_REF_RE.sub("", raw).strip()
                if val and not any(ch in val for ch in "$§['") and not val.startswith("["):
                    return val
    return ""


def _mod_dict(block: Any, lvars: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Any]:
    got = extract_modifiers(block, lvars, gvars)
    return {k: v for k, v in got.items() if isinstance(v, (int, float)) and k not in _NON_MOD_KEYS}


def _merge_mod(dst: Dict[str, Any], src: Dict[str, Any]) -> None:
    for k, v in src.items():
        dst[k] = round(dst.get(k, 0) + v, 6) if isinstance(dst.get(k), (int, float)) else v


_MOD_BUCKETS = (
    "country_modifier", "station_modifier", "orbit_modifier", "planet_modifier",
    "system_modifier", "ship_modifier", "defense_platform_modifier",
    "waystation_network_country_modifier", "waystation_network_system_modifier",
)


def _bucket_name(k: str) -> str:
    base = k.replace("triggered_", "", 1)
    plural = base + "s" if base.endswith("modifier") else base
    return ("triggered_" if k.startswith("triggered_") else "") + plural


def _mod_fields(block: Block, lvars: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Dict[str, Any]]:
    """按 AST 分离顶层与 triggered_* 修正，各作用域独立字段，不混入国家全局。"""
    out: Dict[str, Dict[str, Any]] = {}
    for k, op, v in block.pairs():
        if not k.endswith("modifier") or k in ("modifier", "custom_tooltip"):
            continue
        if not isinstance(v, Block):
            continue
        bucket = _bucket_name(k)
        out[bucket] = out.get(bucket, {})
        _merge_mod(out[bucket], _mod_dict(v, lvars, gvars))
        for ib in v.get_all("inline_script"):
            if isinstance(ib, Block):
                _merge_mod(out[bucket], _inline_mods(ib, lvars, gvars))
    top = block.get_first("modifier")
    if isinstance(top, Block):
        out["modifiers"] = dict(_mod_dict(top, lvars, gvars))
        for ib in top.get_all("inline_script"):
            if isinstance(ib, Block):
                _merge_mod(out["modifiers"], _inline_mods(ib, lvars, gvars))
    return {k: v for k, v in out.items() if v}


_INLINE_CACHE: Dict[str, Tuple[Block, Dict[str, Any]]] = {}


def _load_inline(game_dir: Path, script_rel: str) -> Optional[Tuple[Block, Dict[str, Any]]]:
    if script_rel in _INLINE_CACHE:
        return _INLINE_CACHE[script_rel]
    path = game_dir / "common" / "inline_scripts" / f"{script_rel}.txt"
    if not path.exists():
        _INLINE_CACHE[script_rel] = (Block([]), {})
        return _INLINE_CACHE[script_rel]
    parsed = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
    _INLINE_CACHE[script_rel] = parsed
    return parsed


def _subst_params(node: Any, params: Dict[str, Any]) -> Any:
    if isinstance(node, str):
        out = node
        for pk, pv in params.items():
            out = out.replace(f"${pk}$", str(pv))
        return out
    if isinstance(node, Block):
        return Block([tuple(_subst_params(x, params) for x in it) for it in node.items])
    return node


def _inline_params(ib: Block, lvars: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Any]:
    params: Dict[str, Any] = {}
    for k, op, v in ib.pairs():
        if k == "script":
            continue
        params[k] = resolve_number(v, lvars, gvars)
    return params


def _inline_mods(ib: Block, lvars: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Any]:
    """顺路径展开 inline_script，仅取静态修正（已展开 @变量与 $PARAM$）。"""
    script = ib.get_first("script")
    if not isinstance(script, str):
        return {}
    got = _load_inline(E.DEFAULT_GAME_DIR if False else _ACTIVE_GAME_DIR, script)
    if not got:
        return {}
    root, ilv = got
    params = _inline_params(ib, lvars, gvars)
    merged_gvars = dict(gvars)
    merged_gvars.update(ilv)
    merged: Dict[str, Any] = {}
    for k, op, v in root.pairs():
        if k in ("modifier", "planet_modifier", "country_modifier", "station_modifier", "orbit_modifier", "system_modifier") and isinstance(v, Block):
            blk = _subst_params(v, params)
            _merge_mod(merged, _mod_dict(blk, {}, merged_gvars))
    return merged


def _inline_resources(ib: Block, lvars: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Dict[str, Any]]:
    script = ib.get_first("script")
    if not isinstance(script, str):
        return {}
    got = _load_inline(_ACTIVE_GAME_DIR, script)
    if not got:
        return {}
    root, ilv = got
    params = _inline_params(ib, lvars, gvars)
    merged_gvars = dict(gvars)
    merged_gvars.update(ilv)
    return E._res_block(_subst_params(root, params), {}, merged_gvars, ("cost", "upkeep", "produces"))


_ACTIVE_GAME_DIR: Path = Path(".")


def _res_with_inline(block: Any, lvars: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, Dict[str, Any]]:
    out = E._res_block(block, lvars, gvars, ("cost", "upkeep", "produces"))
    if isinstance(block, Block):
        for ib in block.get_all("inline_script"):
            if isinstance(ib, Block):
                for k, v in _inline_resources(ib, lvars, gvars).items():
                    out.setdefault(k, {}).update(v)
    return out


def _flag_values(block: Any, prefix: str) -> List[str]:
    if not isinstance(block, Block):
        return []
    out: List[str] = []

    def walk(node: Any) -> None:
        if isinstance(node, Block):
            for k, op, v in node.pairs():
                if k.startswith(prefix) and k.endswith("flag") and isinstance(v, str):
                    out.append(v)
                walk(v)
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for v in node:
                walk(v)

    walk(block)
    return list(dict.fromkeys(out))


def _list_values(block: Any, key: str) -> List[str]:
    if not isinstance(block, Block):
        return []
    val = block.get_first(key)
    return [str(x) for x in val.values()] if isinstance(val, Block) else []


def _extract_starbase_items(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any], rel: str) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, rel)):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for sid, op, block in root.pairs():
            if op != "=" or not isinstance(block, Block) or sid == "inline_script":
                continue
            name = _pick_name([f"sm_{sid}", f"sm_{sid}_name", sid], loc, sid)
            if not name:
                continue
            fields: Dict[str, Any] = {
                "id": sid,
                "name": name,
                "desc": _pick_desc([f"sm_{sid}_desc", f"{sid}_desc"], loc),
                "category": str(block.get_first("category", "")),
                "starbase_type": _list_values(block, "starbase_type"),
                "potential": E._cond(block.get_first("potential")),
                "possible": E._cond(block.get_first("possible")),
                "resources": _res_with_inline(block.get_first("resources"), lvars, gvars),
                "starbase_limit": resolve_number(block.get_first("starbase_limit"), lvars, gvars),
                "fits_on_slots": _list_values(block, "fits_on_slots"),
                "cannot_fit_on_slots": _list_values(block, "cannot_fit_on_slots"),
                "component_set": str(block.get_first("component_set", "")) or None,
                "triggered_component_set": _list_values(block, "triggered_component_set"),
                "section": str(block.get_first("section", "")) or None,
                "source": f"common/{rel}/{path.name}",
            }
            el = block.get_first("empire_limit")
            fields["empire_limit"] = resolve_number(el, lvars, gvars) if not isinstance(el, Block) else E._cond(el)
            fields.update(_mod_fields(block, lvars, gvars))
            out.append(fields)
    return out


def extract_starbase_buildings(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    return _extract_starbase_items(game_dir, loc, gvars, "starbase_buildings")


def extract_starbase_modules(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    return _extract_starbase_items(game_dir, loc, gvars, "starbase_modules")


def _triggered_localised(block: Any, key: str, loc: Dict[str, str]) -> List[Dict[str, Any]]:
    if not isinstance(block, Block):
        return []
    out: List[Dict[str, Any]] = []
    for sub in block.get_all(key):
        if not isinstance(sub, Block):
            continue
        text_key = sub.get_first("text")
        name = _pick_name([str(text_key)] if isinstance(text_key, str) else [], loc)
        if name:
            out.append({"trigger": E._cond(sub.get_first("trigger")), "text": name})
    return out


def extract_districts(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, "districts")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for did, op, block in root.pairs():
            if op != "=" or not isinstance(block, Block) or did == "inline_script":
                continue
            name = _pick_name([did, f"{did}_name"], loc, did)
            if not name:
                continue
            mods = _mod_fields(block, lvars, gvars)
            # 展开条目内 inline_script（如 jobs/miners_add 中的 planet_modifier）
            for ib in block.get_all("inline_script"):
                if isinstance(ib, Block):
                    # 内联脚本的修正按作用域合并
                    script = ib.get_first("script")
                    if isinstance(script, str):
                        got = _load_inline(game_dir, script)
                        if got:
                            iroot, ilv = got
                            params = _inline_params(ib, lvars, gvars)
                            mg = dict(gvars)
                            mg.update(ilv)
                            for ik, iop, iv in iroot.pairs():
                                if ik.endswith("modifier") and isinstance(iv, Block):
                                    bk = _bucket_name(ik)
                                    _merge_mod(mods.setdefault(bk, {}), _mod_dict(_subst_params(iv, params), {}, mg))
            fields: Dict[str, Any] = {
                "id": did,
                "name": name,
                "desc": _pick_desc([f"{did}_desc"], loc),
                "potential": E._cond(block.get_first("potential")),
                "allow": E._cond(block.get_first("allow")),
                "resources": _res_with_inline(block.get_first("resources"), lvars, gvars),
                "zone_slots": resolve_number(block.get_first("zone_slots"), lvars, gvars),
                "prerequisites": _list_values(block, "prerequisites"),
                "convert_to": list(dict.fromkeys(_list_values(block, "convert_to"))),
                "triggered_names": _triggered_localised(block, "triggered_name", loc),
                "triggered_flavor_descs": _triggered_localised(block, "triggered_flavor_desc", loc),
                "source": f"common/districts/{path.name}",
            }
            fields.update(mods)
            out.append(fields)
    return out


def extract_leader_classes(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, "leader_classes")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for cid, op, block in root.pairs():
            if op != "=" or not isinstance(block, Block):
                continue
            name_key = str(block.get_first("name", cid))
            desc_key = str(block.get_first("description", f"{cid}_description"))
            name = _pick_name([name_key, cid], loc, cid)
            if not name:
                continue
            abilities = {k: True for k, op, v in block.pairs() if k.startswith("can_") and v == "yes"}
            fields: Dict[str, Any] = {
                "id": cid,
                "name": name,
                "desc": _pick_desc([desc_key, f"{cid}_desc"], loc),
                "abilities": abilities,
                "max_trait_points": resolve_number(block.get_first("max_trait_points"), lvars, gvars),
                "leader_capacity": resolve_number(block.get_first("leader_capacity"), lvars, gvars),
                "resources": _res_with_inline(block.get_first("resources"), lvars, gvars),
                "replaces_old_class": str(block.get_first("replaces_old_class", "")) or None,
                "icon": resolve_number(block.get_first("icon"), lvars, gvars),
                "source": f"common/leader_classes/{path.name}",
            }
            fields.update(_mod_fields(block, lvars, gvars))
            out.append(fields)
    return out


def extract_leader_tiers(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, "leader_tiers")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for tid, op, block in root.pairs():
            if op != "=" or not isinstance(block, Block):
                continue
            suffix = re.sub(r"^leader_tier_", "", tid).upper()
            name = _pick_name([f"CLASS_TIER_{suffix}", tid, f"{tid}_name"], loc, tid)
            if not name:
                continue
            out.append({
                "id": tid,
                "name": name,
                "desc": _pick_desc([f"{tid}_desc"], loc),
                "tier": resolve_number(block.get_first("tier"), lvars, gvars),
                "texture_postfix": str(block.get_first("texture_postfix", "")) or None,
                "source": f"common/leader_tiers/{path.name}",
            })
    return out


def extract_pop_faction_types(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, "pop_faction_types")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for fid, op, block in root.pairs():
            if op != "=" or not isinstance(block, Block) or fid == "inline_script":
                continue
            name = _pick_name([f"pft_{fid}", fid, f"faction_{fid}"], loc, fid)
            if not name:
                continue
            fields: Dict[str, Any] = {
                "id": fid,
                "name": name,
                "desc": _pick_desc([f"pft_{fid}_desc", f"{fid}_desc"], loc),
                "guiding_ethic": str(block.get_first("guiding_ethic", "")) or None,
                "attraction": E._cond(block.get_first("attraction")),
                "is_potential": E._cond(block.get_first("is_potential")),
                "can_join_faction": E._cond(block.get_first("can_join_faction")),
                "support_multiplier": resolve_number(block.get_first("support_multiplier"), lvars, gvars),
                "unique": block.get_first("unique") == "yes",
                "resources": _res_with_inline(block.get_first("resources"), lvars, gvars),
                "swappable_data": E._cond(block.get_first("swappable_data")),
                "source": f"common/pop_faction_types/{path.name}",
            }
            fields.update(_mod_fields(block, lvars, gvars))
            out.append(fields)
    return out


def extract_planet_modifiers(
    game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any], static_by_id: Optional[Dict[str, Dict[str, Any]]] = None
) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, "planet_modifiers")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for pid, op, block in root.pairs():
            if op != "=" or not isinstance(block, Block):
                continue
            short = re.sub(r"^pm_", "", pid)
            name = _pick_name([short, f"{pid}_name", pid], loc, pid)
            if not name:
                continue
            ref = block.get_first("modifier")
            if isinstance(ref, Block):
                mods = _mod_dict(ref, lvars, gvars)
            elif isinstance(ref, str) and static_by_id:
                # 00_planet_modifiers.txt 中 modifier = hazardous_weather 为 static_modifiers 引用
                mods = dict(static_by_id.get(ref, {}))
            else:
                mods = {}
            sc = block.get_first("spawn_chance")
            spawn = E._cond(sc) if isinstance(sc, Block) else resolve_number(sc, lvars, gvars)
            out.append({
                "id": pid,
                "name": name,
                "desc": _pick_desc([f"{short}_desc", f"{pid}_desc"], loc),
                "modifier_ref": str(ref) if isinstance(ref, str) else None,
                "modifiers": mods,
                "is_null": block.get_first("is_null") == "yes",
                "spawn_chance": spawn,
                "source": f"common/planet_modifiers/{path.name}",
            })
    return out


def _static_modifier_name(mid: str, block: Block, loc: Dict[str, str]) -> str:
    up = mid.upper()
    cands = [mid, mid.upper()]
    for scope in E._MOD_NAME_SCOPES:
        cands.append(f"MOD_{scope}{up}" if scope else f"MOD_{up}")
    cands.append(f"MOD_PLANET_{up}")
    return _pick_name(cands, loc, mid)


def extract_static_modifiers(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> Tuple[List[Dict[str, Any]], Dict[str, Dict[str, Any]]]:
    out: List[Dict[str, Any]] = []
    by_id: Dict[str, Dict[str, Any]] = {}
    for path in E._txts(E._common_dir(game_dir, "static_modifiers")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for mid, op, block in root.pairs():
            if op != "=" or not isinstance(block, Block):
                continue
            mods = _mod_dict(block, lvars, gvars)
            name = _static_modifier_name(mid, block, loc)
            if not name:
                continue
            item = {
                "id": mid,
                "name": name,
                "modifiers": mods,
                "is_null": block.get_first("is_null") == "yes",
                "spawn_chance": resolve_number(block.get_first("spawn_chance"), lvars, gvars),
                "source": f"common/static_modifiers/{path.name}",
            }
            out.append(item)
            by_id[mid] = mods
    return out, by_id


def extract_war_goals(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, "war_goals")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for wid, op, block in root.pairs():
            if op != "=" or not isinstance(block, Block):
                continue
            short = re.sub(r"^wg_", "", wid)
            name = _pick_name([f"war_goal_{wid}", wid, short], loc, wid)
            if not name:
                continue
            out.append({
                "id": wid,
                "name": name,
                "desc": _pick_desc([f"war_goal_{wid}_desc", f"{wid}_desc"], loc),
                "casus_belli": str(block.get_first("casus_belli", "")) or None,
                "potential": E._cond(block.get_first("potential")),
                "possible": E._cond(block.get_first("possible")),
                "total_war": block.get_first("total_war") == "yes",
                "surrender_acceptance": resolve_number(block.get_first("surrender_acceptance"), lvars, gvars),
                "war_exhaustion": E._cond(block.get_first("war_exhaustion")),
                "source": f"common/war_goals/{path.name}",
            })
    return out


def extract_terraform(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, "terraform")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for _key, op, block in root.pairs():
            if op != "=" or not isinstance(block, Block):
                continue
            src_cls = str(block.get_first("from", ""))
            dst_cls = str(block.get_first("to", ""))
            src_name = _pick_name([src_cls], loc, src_cls) or src_cls
            dst_name = _pick_name([dst_cls], loc, dst_cls) or dst_cls
            if not src_name or not dst_name:
                continue
            out.append({
                "id": f"{src_cls}__{dst_cls}",
                "name": f"{src_name} → {dst_name}",
                "from": src_cls,
                "from_name": src_name,
                "to": dst_cls,
                "to_name": dst_name,
                "resources": _res_with_inline(block.get_first("resources"), lvars, gvars),
                "duration": resolve_number(block.get_first("duration"), lvars, gvars),
                "potential": E._cond(block.get_first("potential")),
                "condition": E._cond(block.get_first("condition")),
                "source": f"common/terraform/{path.name}",
            })
    return out


def extract_relics(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    for path in E._txts(E._common_dir(game_dir, "relics")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for rid, op, block in root.pairs():
            if op != "=" or not isinstance(block, Block):
                continue
            name = _pick_name([rid], loc, rid)
            if not name:
                continue
            fields: Dict[str, Any] = {
                "id": rid,
                "name": name,
                "desc": _pick_desc([f"{rid}_desc"], loc),
                "possible": E._cond(block.get_first("possible")),
                "active_effect": E._cond(block.get_first("active_effect")),
                "activation_duration": resolve_number(block.get_first("activation_duration"), lvars, gvars),
                "resources": _res_with_inline(block.get_first("resources"), lvars, gvars),
                "score": resolve_number(block.get_first("score"), lvars, gvars),
                "can_be_stolen": block.get_first("can_be_stolen") == "yes",
                "source": f"common/relics/{path.name}",
            }
            fields.update(_mod_fields(block, lvars, gvars))
            out.append(fields)
    return out


def augment_megastructures(
    megastructures: List[Dict[str, Any]],
    game_dir: Path,
    gvars: Dict[str, Any],
    static_by_id: Dict[str, Dict[str, Any]],
    planet_by_id: Dict[str, Dict[str, Any]],
) -> None:
    """向后兼容地补全巨构：顶层/阶段修正、产出、建成 flags 与 flag→static_modifiers 反查。"""
    blocks: Dict[str, Tuple[Block, Dict[str, Any], str]] = {}
    for path in E._txts(E._common_dir(game_dir, "megastructures")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for mid, op, blk in root.pairs():
            if op == "=" and isinstance(blk, Block):
                blocks[mid] = (blk, lvars, path.name)
    for item in megastructures:
        mid = item["id"]
        hit = blocks.get(mid)
        if not hit:
            continue
        blk, lvars, fname = hit
        mods: Dict[str, Any] = dict(item.get("modifiers") or {})
        pmods: Dict[str, Any] = dict(item.get("planet_modifiers") or {})
        own_fields = _mod_fields(blk, lvars, gvars)
        for fk, fv in own_fields.items():
            if fk == "modifiers":
                _merge_mod(mods, fv)
            elif fk == "planet_modifiers":
                _merge_mod(pmods, fv)
            else:
                item[fk] = fv
        done = blk.get_first("on_build_complete")
        if isinstance(done, Block):
            for sub in done.get_all("modifier"):
                _merge_mod(mods, _mod_dict(sub, lvars, gvars))
            for sub in done.get_all("planet_modifier"):
                _merge_mod(pmods, _mod_dict(sub, lvars, gvars))
        # 本阶段 resources.produces（巨构各阶段为独立条目，如 dyson_sphere_2/3/4/5）
        stages: List[Dict[str, Any]] = []
        produces: Dict[str, Any] = {}
        res = blk.get_first("resources")
        if isinstance(res, Block):
            pr = E._res_block(res, lvars, gvars, ("produces",)).get("produces", {})
            if pr:
                stages.append({"stage": mid, "produces": pr})
                produces.update({k: v for k, v in pr.items() if isinstance(v, (int, float))})
        flags = _flag_values(done, "set_star") + _flag_values(done, "set_country") + _flag_values(done, "set_planet")
        flag_mods: Dict[str, Any] = {}
        for f in flags:
            found: Dict[str, Any] = {}
            for src in (static_by_id.get(f), planet_by_id.get(f)):
                if src:
                    _merge_mod(found, src)
            if found:
                flag_mods[f] = found
        item["modifiers"] = mods
        item["planet_modifiers"] = pmods
        item["produces"] = produces
        item["production_stages"] = stages
        item["build_complete_flags"] = flags
        item["flag_modifiers"] = flag_mods
        item["source"] = f"common/megastructures/{fname}"


def extract_all(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any], megastructures: List[Dict[str, Any]]) -> Dict[str, Any]:
    global _ACTIVE_GAME_DIR, _INLINE_CACHE
    _ACTIVE_GAME_DIR = game_dir
    _INLINE_CACHE.clear()
    static_modifiers, static_by_id = extract_static_modifiers(game_dir, loc, gvars)
    planet_modifiers = extract_planet_modifiers(game_dir, loc, gvars, static_by_id)
    planet_by_id = {x["id"]: x["modifiers"] for x in planet_modifiers}
    planet_by_id.update({x["modifier_ref"]: x["modifiers"] for x in planet_modifiers if x.get("modifier_ref")})
    augment_megastructures(megastructures, game_dir, gvars, static_by_id, planet_by_id)
    return {
        "starbase_buildings": extract_starbase_buildings(game_dir, loc, gvars),
        "starbase_modules": extract_starbase_modules(game_dir, loc, gvars),
        "districts": extract_districts(game_dir, loc, gvars),
        "leader_classes": extract_leader_classes(game_dir, loc, gvars),
        "leader_tiers": extract_leader_tiers(game_dir, loc, gvars),
        "pop_faction_types": extract_pop_faction_types(game_dir, loc, gvars),
        "planet_modifiers": planet_modifiers,
        "static_modifiers": static_modifiers,
        "war_goals": extract_war_goals(game_dir, loc, gvars),
        "terraform": extract_terraform(game_dir, loc, gvars),
        "relics": extract_relics(game_dir, loc, gvars),
    }
