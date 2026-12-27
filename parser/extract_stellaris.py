# -*- coding: utf-8 -*-
r"""
《群星》本机源码只读数据提取器
默认只读扫描 D:\Steam\steamapps\common\Stellaris，不修改任何游戏原始文件。
导出结构化 JSON 至 ../web/data/ 供“云群星构筑器”前端使用。
"""

from __future__ import annotations
import json
import os
import re
import sys
import time
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from clausewitz import Block, extract_modifiers, parse_script, resolve_number

DEFAULT_GAME_DIR = Path(r"D:\Steam\steamapps\common\Stellaris")
PROJECT_DIR = Path(__file__).resolve().parent.parent
OUT_DIR = PROJECT_DIR / "web" / "data"

# 匹配本地化行： key:0 "text" 或 key: "text"
_LOC_LINE_RE = re.compile(r'^\s*([A-Za-z0-9_.\-]+)\s*:\d*\s*"(.*)"\s*(?:#.*)?$')
_VAR_REF_RE = re.compile(r'\$([A-Za-z0-9_.\-]+)(?:\|[^$]+)?\$')
_COLOR_TAG_RE = re.compile(r'§[A-Za-z0-9!]')
_ICON_TAG_RE = re.compile(r'£([A-Za-z0-9_]+)£')
_BRACKET_FUNC_RE = re.compile(r'\[[A-Za-z0-9_.:]+\]')
_BRACKET_LINK_RE = re.compile(r"\['([A-Za-z0-9_]+):([A-Za-z0-9_]+)'\]")
# ['concept_x', 显示名] / ['technology:tech_x', 显示名] 与 ['concept_x']（简中本地化里的概念引用）
_BRACKET_REF_LABEL_RE = re.compile(r"\[\s*'([A-Za-z0-9_:.\-]+)'\s*,\s*([^\]]*)\]")
_BRACKET_REF_RE = re.compile(r"\[\s*'([A-Za-z0-9_:.\-]+)'\s*\]")
# 脚本变量引用 $@var|fmt$ 或 $@var$（@ 开头为 scripted_variables）
_SCRIPT_VAR_REF_RE = re.compile(r"\$@([A-Za-z0-9_.\-]+)(?:\|([^$]*))?\$")

# 由 main() 注入：全局脚本变量（scripted_variables）与英文本地化回退表
_GVARS: Dict[str, Any] = {}
_EN_LOC: Dict[str, str] = {}
# 动态文本占位 [This.GetXColor] → 简中赞助者名（避免清洗后变成"增加与的调和度"）
_DYNAMIC_BRACKET_MAP = {
    "[This.GetEaterColor]": "世界之喰煞",
    "[This.GetCradleColor]": "魂灵之月窠",
    "[This.GetComposerColor]": "生命之织缕",
    "[This.GetInstrumentColor]": "渴求之器具",
    "[This.GetWhisperersColor]": "虚空之低语",
    # 文化特使船名称按思潮动态变化，静态数据取默认名称
    "[GetCulturalEnvoyNamePlural]": "文化特使船",
}


def _format_script_var(val: Any, fmt: str) -> str:
    """按 Clausewitz 本地化格式串（|%0 / |0 / |0% / |0=+ / |3 等）格式化脚本变量。"""
    if not isinstance(val, (int, float)):
        return str(val)
    fmt = fmt or ""
    is_pct = "%" in fmt
    v = val * 100 if is_pct else val
    m = re.search(r"(\d+)", fmt)
    dec = min(int(m.group(1)), 4) if m else 0
    out = f"{v:.{dec}f}"
    if "+" in fmt and v > 0:
        out = "+" + out
    if is_pct:
        out += "%"
    return out


def load_localisation(game_dir: Path, lang: str = "simp_chinese") -> Dict[str, str]:
    loc_dir = game_dir / "localisation" / lang
    loc: Dict[str, str] = {}
    if not loc_dir.exists():
        print(f"[警告] 未找到本地化目录: {loc_dir}")
        return loc
    for yml_path in sorted(loc_dir.rglob("*.yml")):
        try:
            text = yml_path.read_text(encoding="utf-8-sig", errors="replace")
        except Exception:
            continue
        for line in text.splitlines():
            m = _LOC_LINE_RE.match(line)
            if m:
                loc[m.group(1)] = m.group(2)
    return loc


def clean_loc_text(text: str, loc: Dict[str, str], depth: int = 0) -> str:
    if not text:
        return ""
    # 递归展开 $key$ 引用
    if depth < 5 and "$" in text:
        def _repl(m: re.Match) -> str:
            k = m.group(1)
            if k in loc:
                return clean_loc_text(loc[k], loc, depth + 1)
            return m.group(0)
        text = _VAR_REF_RE.sub(_repl, text)
        # 脚本变量 $@var|fmt$ → 实际数值（_GVARS 键带 @ 前缀；其次当作 loc 键尝试）
        def _var_repl(m: re.Match) -> str:
            k, fmt = m.group(1), m.group(2)
            raw = _GVARS.get("@" + k, _GVARS.get(k))
            if raw is not None:
                return _format_script_var(raw, fmt or "")
            if k in loc:
                return clean_loc_text(loc[k], loc, depth + 1)
            return ""
        text = _SCRIPT_VAR_REF_RE.sub(_var_repl, text)
    text = text.replace("\\n", "\n")
    text = _COLOR_TAG_RE.sub("", text)
    text = _ICON_TAG_RE.sub("", text)
    if "['" in text:
        def _link_repl(m: re.Match) -> str:
            target_id = m.group(2)
            return clean_loc_text(loc[target_id], loc, depth + 1) if target_id in loc else target_id
        text = _BRACKET_LINK_RE.sub(_link_repl, text)
        # ['concept_x', 显示名] → 显示名（为空则取词条）
        def _ref_label_repl(m: re.Match) -> str:
            key, label = m.group(1), m.group(2).strip()
            if label:
                return label
            return clean_loc_text(loc[key], loc, depth + 1) if key in loc else key
        text = _BRACKET_REF_LABEL_RE.sub(_ref_label_repl, text)
        # ['concept_x'] → 官方词条（缺词条则退回 concept 键的短名）
        def _ref_repl(m: re.Match) -> str:
            key = m.group(1)
            if key in loc:
                return clean_loc_text(loc[key], loc, depth + 1)
            return key[8:] if key.startswith("concept_") else key
        text = _BRACKET_REF_RE.sub(_ref_repl, text)
    for dyn, zh in _DYNAMIC_BRACKET_MAP.items():
        if dyn in text:
            text = text.replace(dyn, zh)
    text = _BRACKET_FUNC_RE.sub("", text)
    # 清理多余空白
    text = re.sub(r'[ \t]{2,}', ' ', text)
    return text.strip()


def _has_always_no(block: Any) -> bool:
    if not isinstance(block, Block):
        return False
    for k, op, v in block.pairs():
        if k == "always" and op == "=" and v == "no":
            return True
    return False


def _collect_custom_tooltips(block: Any, loc: Dict[str, str], in_on_enabled: bool = False) -> List[str]:
    """提取字符串型 custom_tooltip，跳过块状 fail_text；on_enabled 中若 if 已产出则跳过后续 else_if/else。"""
    if not isinstance(block, Block):
        return []
    result: List[str] = []
    if_emitted = False
    for k, op, v in block.pairs():
        if k == "custom_tooltip" and isinstance(v, str):
            txt = t(v, loc, "")
            if txt:
                result.append(txt)
        elif k in ("modifier", "triggered_modifier") and isinstance(v, Block):
            result.extend(_collect_custom_tooltips(v, loc, False))
        elif k == "on_enabled" and isinstance(v, Block):
            result.extend(_collect_custom_tooltips(v, loc, True))
        elif in_on_enabled and isinstance(v, Block):
            if k == "if":
                sub = _collect_custom_tooltips(v, loc, True)
                if sub:
                    result.extend(sub)
                    if_emitted = True
                else:
                    if_emitted = False
            elif k in ("else_if", "else"):
                if not if_emitted:
                    sub = _collect_custom_tooltips(v, loc, True)
                    if sub:
                        result.extend(sub)
                        if_emitted = True
    return list(dict.fromkeys(result))


def _extract_perk_slot_req(possible_block: Any, lvars: Dict[str, Any], gvars: Dict[str, Any]) -> Tuple[int, List[str]]:
    """递归扫描飞升 possible 中的 num_ascension_perks > N 及豁免起源。"""
    reqs: List[int] = []
    exempt_origins: List[str] = []

    def _scan_or_origins(blk: Block) -> None:
        has_num = False
        origs: List[str] = []
        for k, op, v in blk.pairs():
            if k == "num_ascension_perks" and op == ">":
                has_num = True
            elif k == "has_origin" and op == "=" and isinstance(v, str):
                origs.append(v)
        if has_num and origs:
            exempt_origins.extend(origs)

    def _walk(blk: Any, parent_key: str = "") -> None:
        if not isinstance(blk, Block):
            return
        if parent_key == "OR":
            _scan_or_origins(blk)
        if parent_key == "if":
            lim = blk.get_first("limit")
            if isinstance(lim, Block):
                nor_b = lim.get_first("NOR")
                if isinstance(nor_b, Block):
                    for k, op, v in nor_b.pairs():
                        if k == "has_origin" and op == "=" and isinstance(v, str):
                            # 仅在同级 if 体包含 num_ascension_perks 时视作豁免起源
                            has_req_in_body = False
                            for bk, _, bv in blk.pairs():
                                if bk != "limit" and _block_has_num_perks(bv):
                                    has_req_in_body = True
                                    break
                            if has_req_in_body:
                                exempt_origins.append(v)
        for k, op, v in blk.pairs():
            if k == "num_ascension_perks" and op == ">":
                num = resolve_number(v, lvars, gvars)
                if isinstance(num, (int, float)):
                    reqs.append(int(num) + 1)
            elif k == "limit":
                continue
            elif isinstance(v, Block):
                _walk(v, k)

    def _block_has_num_perks(blk: Any) -> bool:
        if not isinstance(blk, Block):
            return False
        for k, op, v in blk.pairs():
            if k == "num_ascension_perks" and op == ">":
                return True
            if isinstance(v, Block) and _block_has_num_perks(v):
                return True
        return False

    _walk(possible_block)
    req_prev = min(reqs) if reqs else 0
    return req_prev, list(dict.fromkeys(exempt_origins))


def t(key: str, loc: Dict[str, str], fallback: Optional[str] = None) -> str:
    if key in loc:
        txt = clean_loc_text(loc[key], loc)
        # 名称类调用（未传 fallback）遇到空串或动态文本（如 [GetCulturalEnvoyNamePlural]）时：
        # 先尝试英文本地化，再退回 key，避免标题空白。
        if fallback is None and (not txt or txt.startswith("[")):
            en_raw = _EN_LOC.get(key)
            if en_raw is not None:
                en_txt = clean_loc_text(en_raw, _EN_LOC)
                if en_txt and not en_txt.startswith("["):
                    return en_txt
            return txt if txt and not txt.startswith("[") else key
        return txt
    if fallback is None and key in _EN_LOC:
        en_txt = clean_loc_text(_EN_LOC[key], _EN_LOC)
        if en_txt and not en_txt.startswith("["):
            return en_txt
    return fallback if fallback is not None else key


def load_global_variables(game_dir: Path) -> Dict[str, Any]:
    var_dir = game_dir / "common" / "scripted_variables"
    raw_vars: Dict[str, Any] = {}
    if not var_dir.exists():
        return raw_vars
    for txt in sorted(var_dir.glob("*.txt")):
        text = txt.read_text(encoding="utf-8-sig", errors="replace")
        _, local_vars = parse_script(text)
        raw_vars.update(local_vars)
    resolved: Dict[str, Any] = {}
    for k, v in raw_vars.items():
        resolved[k] = resolve_number(v, raw_vars, raw_vars)
    return resolved


def load_version(game_dir: Path) -> Dict[str, str]:
    settings_path = game_dir / "launcher-settings.json"
    if settings_path.exists():
        try:
            data = json.loads(settings_path.read_text(encoding="utf-8-sig"))
            return {
                "version": data.get("version", "unknown"),
                "rawVersion": data.get("rawVersion", "unknown"),
            }
        except Exception:
            pass
    return {"version": "unknown", "rawVersion": "unknown"}


def extract_authorities(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    auth_dir = game_dir / "common" / "governments" / "authorities"
    out: List[Dict[str, Any]] = []
    if not auth_dir.exists():
        return out
    for path in sorted(auth_dir.glob("*.txt")):
        if "README" in path.name.upper():
            continue
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for aid, op, block in root.pairs():
            if not isinstance(block, Block) or not aid.startswith("auth_"):
                continue
            playable = block.get_first("playable")
            # 跳过不可玩/古国政体
            if aid in ("auth_ancient_machine_intelligence",):
                continue
            mods = extract_modifiers(block.get_first("country_modifier"), lvars, gvars)
            # 合并 modifier
            mods.update(extract_modifiers(block.get_first("modifier"), lvars, gvars))
            possible = block.get_first("possible")
            out.append({
                "id": aid,
                "name": t(aid, loc),
                "desc": t(f"{aid}_desc", loc, ""),
                "election_type": block.get_first("election_type", "none"),
                "election_term_years": resolve_number(block.get_first("election_term_years", 0), lvars, gvars),
                "is_gestalt": aid in ("auth_hive_mind", "auth_machine_intelligence"),
                "is_corporate": aid == "auth_corporate",
                "modifiers": mods,
                "possible": possible.to_plain() if isinstance(possible, Block) else None,
                "source": f"common/governments/authorities/{path.name}",
            })
    return out


def extract_ethics(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    path = game_dir / "common" / "ethics" / "00_ethics.txt"
    out: List[Dict[str, Any]] = []
    if not path.exists():
        return out
    root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
    for eid, op, block in root.pairs():
        if not isinstance(block, Block) or not eid.startswith("ethic_"):
            continue
        cost = resolve_number(block.get_first("cost", 1), lvars, gvars)
        if not isinstance(cost, (int, float)):
            cost = 1
        cat = block.get_first("category", "")
        cat_val = resolve_number(block.get_first("category_value", 0), lvars, gvars)
        mods = extract_modifiers(block.get_first("country_modifier"), lvars, gvars)
        tags_block = block.get_first("tags")
        tags = [t(x, loc) for x in tags_block.values()] if isinstance(tags_block, Block) else []
        out.append({
            "id": eid,
            "name": t(eid, loc),
            "desc": t(f"{eid}_desc", loc, ""),
            "cost": cost,
            "category": cat,
            "category_value": cat_val,
            "is_absolute": eid.startswith("ethic_absolute_"),
            "is_fanatic": eid.startswith("ethic_fanatic_"),
            "is_gestalt": eid == "ethic_gestalt_consciousness",
            "modifiers": mods,
            "tags": tags,
            "source": "common/ethics/00_ethics.txt",
        })
    return out


def extract_councilors(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> Dict[str, Dict[str, Any]]:
    c_dir = game_dir / "common" / "governments" / "councilors"
    out: Dict[str, Dict[str, Any]] = {}
    if not c_dir.exists():
        return out
    for path in sorted(c_dir.glob("*.txt")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for cid, op, block in root.pairs():
            if not isinstance(block, Block) or not cid.startswith("councilor_"):
                continue
            civic_id = block.get_first("civic")
            lc = block.get_first("leader_class")
            leader_classes = lc.values() if isinstance(lc, Block) else ([lc] if isinstance(lc, str) else [])
            mods = extract_modifiers(block.get_first("modifier"), lvars, gvars)
            name = t(cid, loc)
            # 4 个典范DLC议席在简中/英文词条里本身就是空串：回退为所属理念名，避免面板标题空白
            if not name or name == cid:
                civic_name = t(civic_id, loc) if isinstance(civic_id, str) else ""
                if civic_name and civic_name != civic_id:
                    name = civic_name
            item = {
                "id": cid,
                "name": name,
                "desc": t(f"{cid}_desc", loc, "").replace("$TITLE$", "该职位"),
                "civic": civic_id,
                "leader_class": leader_classes,
                "modifiers_per_level": mods,
                "source": f"common/governments/councilors/{path.name}",
            }
            out[cid] = item
    return out


def extract_civics_and_origins(
    game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any], councilors: Dict[str, Dict[str, Any]]
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    civic_dir = game_dir / "common" / "governments" / "civics"
    civic_to_councilor = {c["civic"]: c["id"] for c in councilors.values() if c.get("civic")}

    civics: List[Dict[str, Any]] = []
    origins: List[Dict[str, Any]] = []

    civic_files = [
        ("00_civics.txt", "regular"),
        ("02_gestalt_civics.txt", "gestalt"),
        ("03_corporate_civics.txt", "corporate"),
    ]
    for fname, group in civic_files:
        path = civic_dir / fname
        if not path.exists():
            continue
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for cid, op, block in root.pairs():
            if not isinstance(block, Block) or not cid.startswith("civic_"):
                continue
            mods = extract_modifiers(block.get_first("modifier"), lvars, gvars)
            desc_key = block.get_first("description")
            effect_desc = t(desc_key, loc, "") if isinstance(desc_key, str) else ""
            potential = block.get_first("potential")
            possible = block.get_first("possible")
            modification = block.get_first("modification", "yes")
            traits_block = block.get_first("traits")
            forced_traits = [v for k, op, v in traits_block.pairs() if k == "trait" and isinstance(v, str)] if isinstance(traits_block, Block) else []
            # 判断细分归属（蜂群 vs 机械）
            sub_group = group
            if group == "gestalt":
                if cid.startswith("civic_hive_"):
                    sub_group = "hive"
                elif cid.startswith("civic_machine_"):
                    sub_group = "machine"
            civics.append({
                "id": cid,
                "name": t(cid, loc),
                "desc": t(f"{cid}_desc", loc, ""),
                "effect_desc": effect_desc,
                "group": sub_group,
                "removable": modification != "no",
                "hide_modifiers": block.get_first("hide_modifiers") == "yes",
                "forced_traits": forced_traits,
                "modifiers": mods,
                "councilor_id": civic_to_councilor.get(cid),
                "potential": potential.to_plain() if isinstance(potential, Block) else None,
                "possible": possible.to_plain() if isinstance(possible, Block) else None,
                "source": f"common/governments/civics/{fname}",
            })

    origin_path = civic_dir / "00_origins.txt"
    if origin_path.exists():
        root, lvars = parse_script(origin_path.read_text(encoding="utf-8-sig", errors="replace"))
        for oid, op, block in root.pairs():
            if not isinstance(block, Block) or not oid.startswith("origin_"):
                continue
            if block.get_first("is_origin") != "yes":
                continue
            mods = extract_modifiers(block.get_first("modifier"), lvars, gvars)
            desc_key = block.get_first("description")
            effect_desc = t(desc_key, loc, "") if isinstance(desc_key, str) else ""
            potential = block.get_first("potential")
            possible = block.get_first("possible")
            traits_block = block.get_first("traits")
            forced_traits = [v for k, op, v in traits_block.pairs() if k == "trait" and isinstance(v, str)] if isinstance(traits_block, Block) else []
            hab_pref = block.get_first("habitability_preference", "")
            origins.append({
                "id": oid,
                "name": t(oid, loc),
                "desc": t(f"{oid}_desc", loc, ""),
                "effect_desc": effect_desc,
                "forced_traits": forced_traits,
                "habitability_preference": hab_pref if isinstance(hab_pref, str) else "",
                "modifiers": mods,
                "potential": potential.to_plain() if isinstance(potential, Block) else None,
                "possible": possible.to_plain() if isinstance(possible, Block) else None,
                "source": "common/governments/civics/00_origins.txt",
            })

    return civics, origins


def extract_edicts(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    edir = game_dir / "common" / "edicts"
    out: List[Dict[str, Any]] = []
    if not edir.exists():
        return out
    for path in sorted(edir.glob("*.txt")):
        if "README" in path.name.upper():
            continue
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for eid, op, block in root.pairs():
            if not isinstance(block, Block) or eid == "inline_script":
                continue
            mods = extract_modifiers(block.get_first("modifier"), lvars, gvars)
            res_block = block.get_first("resources")
            upkeep: Dict[str, Any] = {}
            cost: Dict[str, Any] = {}
            if isinstance(res_block, Block):
                for ub in res_block.get_all("upkeep"):
                    upkeep.update(extract_modifiers(ub, lvars, gvars))
                for cb in res_block.get_all("cost"):
                    cost.update(extract_modifiers(cb, lvars, gvars))
            length = resolve_number(block.get_first("length", -1), lvars, gvars)
            out.append({
                "id": eid,
                "name": t(f"edict_{eid}", loc, t(eid, loc)),
                "desc": t(f"edict_{eid}_desc", loc, ""),
                "length": length,
                "cost": cost,
                "upkeep": upkeep,
                "modifiers": mods,
                "source": f"common/edicts/{path.name}",
            })
    return out


def extract_ascension_perks(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    adir = game_dir / "common" / "ascension_perks"
    out: List[Dict[str, Any]] = []
    if not adir.exists():
        return out
    crisis_ids = {"ap_become_the_crisis", "ap_cosmogenesis", "ap_behemoths", "ap_galactic_hyperthermia"}
    name_suffixes = {
        "ap_defender_of_the_galaxy_nomads": "（游牧危机路线）",
        "ap_eternal_vigilance_nomads": "（游牧）",
        "ap_organo_machine_interfacing_assimilator": "（同化斗士）",
    }
    for path in sorted(adir.glob("*.txt")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for apid, op, block in root.pairs():
            if not isinstance(block, Block) or not apid.startswith("ap_"):
                continue
            potential = block.get_first("potential")
            if _has_always_no(potential):
                continue
            possible = block.get_first("possible")
            mods = extract_modifiers(block.get_first("modifier"), lvars, gvars)
            custom_tt = _collect_custom_tooltips(block, loc)
            base_name = t(apid, loc)
            full_name = f"{base_name}{name_suffixes.get(apid, '')}"
            req_prev, exempt_origins = _extract_perk_slot_req(possible, lvars, gvars)
            out.append({
                "id": apid,
                "name": full_name,
                "desc": t(f"{apid}_desc", loc, ""),
                "effect_desc": "\n".join(custom_tt),
                "is_path": path.name == "00_ascension_paths.txt",
                "is_crisis": apid in crisis_ids,
                "required_prev_perks": req_prev,
                "exempt_origins": exempt_origins,
                "modifiers": mods,
                "potential": potential.to_plain() if isinstance(potential, Block) else None,
                "possible": possible.to_plain() if isinstance(possible, Block) else None,
                "source": f"common/ascension_perks/{path.name}",
            })
    return out


def _detect_swap_target(trigger_block: Any) -> Optional[str]:
    if not isinstance(trigger_block, Block):
        return None
    for k, op, v in trigger_block.pairs():
        if op == "=" and v == "yes":
            if k == "is_hive_empire":
                return "hive"
            if k == "is_machine_empire":
                return "machine"
            if k == "is_gestalt":
                return "gestalt"
    return None


def extract_traditions(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    tdir = game_dir / "common" / "traditions"
    cdir = game_dir / "common" / "tradition_categories"
    trad_map: Dict[str, Dict[str, Any]] = {}
    node_conditions = {}
    if tdir.exists():
        for path in sorted(tdir.glob("*.txt")):
            if "README" in path.name.upper():
                continue
            root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
            for tid, op, block in root.pairs():
                if not isinstance(block, Block) or not tid.startswith("tr_"):
                    continue
                mods = extract_modifiers(block.get_first("modifier"), lvars, gvars)
                custom_tt = _collect_custom_tooltips(block, loc)
                swaps: List[Dict[str, Any]] = []
                for swap_block in block.get_all("tradition_swap"):
                    if not isinstance(swap_block, Block):
                        continue
                    target = _detect_swap_target(swap_block.get_first("trigger"))
                    if not target:
                        continue
                    sname = swap_block.get_first("name")
                    sname_str = sname if isinstance(sname, str) else ""
                    swaps.append({
                        "name": sname_str,
                        "target": target,
                        "inherit_effects": swap_block.get_first("inherit_effects") == "yes",
                        "modifiers": extract_modifiers(swap_block.get_first("modifier"), lvars, gvars),
                        "desc": t(f"{sname_str}_desc", loc, "") if sname_str else "",
                    })
                trad_map[tid] = {
                    "id": tid,
                    "name": t(tid, loc),
                    "desc": t(f"{tid}_desc", loc, ""),
                    "effect_desc": "\n".join(custom_tt),
                    "modifiers": mods,
                    "swaps": swaps,
                    "source": f"common/traditions/{path.name}",
                }
                # 沿用条件树结构，保留重复的 has_tradition、分支和未建模的触发器。
                possible = _cond(block.get_first("possible"))
                if possible:
                    node_conditions[tid] = possible

    out: List[Dict[str, Any]] = []
    name_overrides = {
        "tradition_psionics": "灵能（无虚境DLC旧版）",
        "tradition_genetics": "基因（无生化DLC旧版）",
        "tradition_cybernetics_assimilator": "义体（同化斗士）",
    }
    legacy_ids = {"tradition_psionics", "tradition_genetics"}
    if cdir.exists():
        for path in sorted(cdir.glob("*.txt")):
            if "README" in path.name.upper() or "dummy" in path.name.lower():
                continue
            root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
            for cid, op, block in root.pairs():
                if not isinstance(block, Block) or not cid.startswith("tradition_"):
                    continue
                potential = block.get_first("potential")
                if _has_always_no(potential):
                    continue
                adopt_id = block.get_first("adoption_bonus")
                finish_id = block.get_first("finish_bonus")
                trads_block = block.get_first("traditions")
                trads_ids = trads_block.values() if isinstance(trads_block, Block) else []
                adopt_obj = trad_map.get(adopt_id) if isinstance(adopt_id, str) else None
                finish_obj = trad_map.get(finish_id) if isinstance(finish_id, str) else None
                sub_objs = [trad_map[x] for x in trads_ids if x in trad_map]
                for node in sub_objs:
                    if node["id"] in node_conditions:
                        node["possible"] = node_conditions[node["id"]]

                desc_val = block.get_first("desc")
                if isinstance(desc_val, Block):
                    first_txt = desc_val.get_first("text")
                    desc_str = t(first_txt, loc, "") if isinstance(first_txt, str) else ""
                else:
                    desc_str = t(f"{cid}_desc", loc, "")

                total_mods: Dict[str, Any] = {}
                for part in [adopt_obj, *sub_objs, finish_obj]:
                    if not part:
                        continue
                    for mk, mv in part.get("modifiers", {}).items():
                        if mk == "ascension_perks_add" or not isinstance(mv, (int, float)):
                            continue
                        total_mods[mk] = round(total_mods.get(mk, 0) + mv, 6)

                out.append({
                    "id": cid,
                    "name": name_overrides.get(cid, t(cid, loc)),
                    "desc": desc_str,
                    "is_ascension_tree": path.name.startswith("01_"),
                    "legacy_no_dlc": cid in legacy_ids,
                    "potential": potential.to_plain() if isinstance(potential, Block) else None,
                    "total_modifiers": total_mods,
                    "adopt": adopt_obj,
                    "finish": finish_obj,
                    "traditions": sub_objs,
                    "source": f"common/tradition_categories/{path.name}",
                })
    return out


_TENET_MOD_SCOPES = (
    ("triggered_country_modifier", "country"),
    ("triggered_colony_modifier", "colony"),
    ("triggered_system_modifier", "system"),
    ("triggered_pop_group_modifier", "pop_group"),
)
_TENET_NON_MOD_KEYS = {"fix_key", "should_mult_desc", "trigger_true_key_override", "potential", "mult"}


def _extract_tenet_tier(tier_block: Any, loc: Dict[str, str], lvars: Dict[str, Any], gvars: Dict[str, Any]) -> Dict[str, List[Dict[str, Any]]]:
    """按 AST 逐块提取信条 tier 的四个作用域修正，保留每块 potential 与动态 mult 标记。"""
    out: Dict[str, List[Dict[str, Any]]] = {scope: [] for _, scope in _TENET_MOD_SCOPES}
    if not isinstance(tier_block, Block):
        return out
    for script_key, scope in _TENET_MOD_SCOPES:
        for blk in tier_block.get_all(script_key):
            if not isinstance(blk, Block):
                continue
            potential = blk.get_first("potential")
            mods = {
                k: v for k, v in extract_modifiers(blk, lvars, gvars).items()
                if isinstance(v, (int, float)) and k not in _TENET_NON_MOD_KEYS
            }
            mult = blk.get_first("mult")
            dynamic_mult = str(mult) if isinstance(mult, str) and ":" in mult else ""
            fix_key = blk.get_first("fix_key")
            out[scope].append({
                "potential": potential.to_plain() if isinstance(potential, Block) else None,
                "modifiers": mods,
                "dynamicMult": dynamic_mult,
                "fixKey": str(fix_key) if isinstance(fix_key, str) else "",
                "tooltips": _collect_custom_tooltips(blk, loc),
            })
    return out


def extract_tenets(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取 v4.6「意志之力」意识形态信条（含 3 档 tier 与严格作用域分离）。"""
    path = game_dir / "common" / "ideologies" / "tenets" / "00_tenets.txt"
    out: List[Dict[str, Any]] = []
    if not path.exists():
        return out
    root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
    for tid, op, block in root.pairs():
        if op != "=" or not isinstance(block, Block) or not tid.startswith("tenet_"):
            continue
        potential = block.get_first("potential")
        if _has_always_no(potential):
            continue
        name = t(tid, loc)
        # 简中无官方译名（如 tenet_expanding_the_dialectic）时跳过，禁止暴露英文 key
        if not _is_acceptable_loc_name(name):
            continue
        ethics_blk = block.get_first("ethics")
        ethics = [str(v) for v in ethics_blk.values()] if isinstance(ethics_blk, Block) else []
        tiers = [_extract_tenet_tier(tb, loc, lvars, gvars) for tb in block.get_all("tier")]

        tooltips = _collect_custom_tooltips(block.get_first("on_unlock"), loc)
        for tb in tiers:
            for scope_blocks in tb.values():
                for sb in scope_blocks:
                    for tip in sb["tooltips"]:
                        if tip not in tooltips:
                            tooltips.append(tip)
        override = block.get_first("trigger_true_key_override")
        if isinstance(override, str) and override != "EMPTY_STRING":
            ov_txt = t(override, loc, "")
            if ov_txt and ov_txt not in tooltips:
                tooltips.append(ov_txt)

        swaps: List[Dict[str, Any]] = []
        swappable = block.get_first("swappable_data")
        if isinstance(swappable, Block):
            for st in swappable.get_all("swap_type"):
                if not isinstance(st, Block):
                    continue
                trig = st.get_first("trigger")
                swaps.append({
                    "trigger": trig.to_plain() if isinstance(trig, Block) else None,
                    "name": t(st.get_first("name"), loc, "") if isinstance(st.get_first("name"), str) else "",
                    "desc": t(st.get_first("desc"), loc, "") if isinstance(st.get_first("desc"), str) else "",
                })

        out.append({
            "id": tid,
            "name": name,
            "desc": t(f"{tid}_desc", loc, ""),
            "effect_desc": "\n".join(tooltips),
            "ethics": ethics,
            "priority": str(block.get_first("priority", "default")),
            "first_tier": resolve_number(block.get_first("first_tier", 1), lvars, gvars),
            "source_civic": str(block.get_first("source_civic", "")),
            "potential": potential.to_plain() if isinstance(potential, Block) else None,
            "swappable_data": swaps,
            "tiers": tiers,
            "source": f"common/ideologies/tenets/{path.name}",
        })
    return out


def extract_technologies(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    tdir = game_dir / "common" / "technology"
    out: List[Dict[str, Any]] = []
    if not tdir.exists():
        return out
    for path in sorted(tdir.glob("*.txt")):
        if "README" in path.name.upper():
            continue
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for tid, op, block in root.pairs():
            if not isinstance(block, Block) or not tid.startswith("tech_"):
                continue
            cost = resolve_number(block.get_first("cost", 0), lvars, gvars)
            tier = resolve_number(block.get_first("tier", 0), lvars, gvars)
            area = block.get_first("area", "")
            cat_block = block.get_first("category")
            cat = cat_block.values()[0] if isinstance(cat_block, Block) and cat_block.values() else ""
            prereq_block = block.get_first("prerequisites")
            prereqs = prereq_block.values() if isinstance(prereq_block, Block) else []
            mods = extract_modifiers(block.get_first("modifier"), lvars, gvars)
            out.append({
                "id": tid,
                "name": t(tid, loc),
                "desc": t(f"{tid}_desc", loc, ""),
                "area": area,
                "category": cat,
                "category_name": t(cat, loc) if cat else "",
                "tier": tier,
                "cost": cost,
                "is_rare": block.get_first("is_rare") == "yes",
                "is_dangerous": block.get_first("is_dangerous") == "yes",
                "prerequisites": prereqs,
                "modifiers": mods,
                "source": f"common/technology/{path.name}",
            })
    return out


def extract_buildings(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    bdir = game_dir / "common" / "buildings"
    out: List[Dict[str, Any]] = []
    if not bdir.exists():
        return out
    for path in sorted(bdir.glob("*.txt")):
        if "README" in path.name.upper():
            continue
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for bid, op, block in root.pairs():
            if not isinstance(block, Block) or not bid.startswith("building_"):
                continue
            mods = extract_modifiers(block.get_first("planet_modifier"), lvars, gvars)
            cmods = extract_modifiers(block.get_first("country_modifier"), lvars, gvars)
            prereq_block = block.get_first("prerequisites")
            prereqs = prereq_block.values() if isinstance(prereq_block, Block) else []
            out.append({
                "id": bid,
                "name": t(bid, loc),
                "desc": t(f"{bid}_desc", loc, ""),
                "category": block.get_first("category", ""),
                "planet_limit": resolve_number(block.get_first("planet_limit", 0), lvars, gvars),
                "buildtime": resolve_number(block.get_first("base_buildtime", 0), lvars, gvars),
                "prerequisites": prereqs,
                "planet_modifiers": mods,
                "country_modifiers": cmods,
                "source": f"common/buildings/{path.name}",
            })
    return out


def _block_values(blk: Any) -> List[str]:
    if not isinstance(blk, Block):
        return []
    return [v for v in blk.values() if isinstance(v, str)]


def extract_species_classes(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    arch_path = game_dir / "common" / "species_archetypes" / "00_species_archetypes.txt"
    arch_info: Dict[str, Dict[str, int]] = {
        "BIOLOGICAL": {"trait_points": 2, "max_traits": 5},
        "LITHOID": {"trait_points": 2, "max_traits": 5},
        "MACHINE": {"trait_points": 1, "max_traits": 5},
    }
    if arch_path.exists():
        root, lvars = parse_script(arch_path.read_text(encoding="utf-8-sig", errors="replace"))
        inherit_map: Dict[str, str] = {}
        for aid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            inh = block.get_first("inherit_trait_points_from")
            if isinstance(inh, str):
                inherit_map[aid] = inh
            tp = resolve_number(block.get_first("species_trait_points"), lvars, gvars)
            mt = resolve_number(block.get_first("species_max_traits"), lvars, gvars)
            if isinstance(tp, (int, float)) or isinstance(mt, (int, float)):
                arch_info[aid] = {
                    "trait_points": int(tp) if isinstance(tp, (int, float)) else 2,
                    "max_traits": int(mt) if isinstance(mt, (int, float)) else 5,
                }
        for aid, src in inherit_map.items():
            if src in arch_info:
                arch_info[aid] = dict(arch_info[src])

    playable_order = [
        "HUM", "MAM", "REP", "AVI", "ART", "MOL", "FUN", "PLANT",
        "LITHOID", "NECROID", "AQUATIC", "TOX", "BIOGENESIS_01", "MINDWARDEN", "INF", "MACHINE",
    ]
    found: Dict[str, Dict[str, Any]] = {}
    sc_dir = game_dir / "common" / "species_classes"
    for fname in ("00_species_classes.txt", "01_base_species_classes.txt"):
        path = sc_dir / fname
        if not path.exists():
            continue
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for cid, op, block in root.pairs():
            if not isinstance(block, Block) or cid not in playable_order:
                continue
            arch = block.get_first("archetype", "BIOLOGICAL")
            ai = arch_info.get(arch, {"trait_points": 2, "max_traits": 5})
            found[cid] = {
                "id": cid,
                "name": t(cid, loc),
                "archetype": arch,
                "base_trait": block.get_first("trait", ""),
                "trait_points": ai["trait_points"],
                "max_traits": ai["max_traits"],
                "use_climate_preference": block.get_first("use_climate_preference", "yes") != "no",
                "removed_planet_types": _block_values(block.get_first("removed_planet_types")),
                "added_planet_types": _block_values(block.get_first("added_planet_types")),
                "source": f"common/species_classes/{fname}",
            }
    return [found[c] for c in playable_order if c in found]


def extract_species_traits(
    game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any], forced_ids: Optional[set] = None
) -> List[Dict[str, Any]]:
    tdir = game_dir / "common" / "traits"
    out: List[Dict[str, Any]] = []
    if not tdir.exists():
        return out
    forced_ids = forced_ids or set()
    skip_tokens = (
        "documentation", "leader", "admiral", "general", "governor",
        "scientist", "ruler", "ambassador", "delegate", "subclasses",
    )
    innate_ids = {
        "trait_organic", "trait_lithoid", "trait_machine_unit",
        "trait_mechanical", "trait_hive_mind", "trait_infernal",
    }
    machine_hab_map = {
        "trait_dry_planet_preference": "pc_arid",
        "trait_wet_planet_preference": "pc_continental",
        "trait_cold_planet_preference": "pc_arctic",
        "trait_volcanic_planet_preference": "pc_volcanic",
        "trait_machine_habitat_planet_preference": "pc_habitat",
    }
    valid_archs = {"BIOLOGICAL", "LITHOID", "MACHINE", "ROBOT"}
    pc_pref_re = re.compile(r"^trait_(?:machine_)?(pc_[a-z0-9_]+)_preference$")

    for path in sorted(tdir.glob("*.txt")):
        lower_name = path.name.lower()
        if any(tok in lower_name for tok in skip_tokens):
            continue
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        is_hab_file = path.name == "01_species_traits_habitability.txt"
        for tid, op, block in root.pairs():
            if not isinstance(block, Block) or not tid.startswith("trait_"):
                continue
            if block.get_first("leader_trait") not in (None, "no"):
                continue
            is_forced = tid in forced_ids
            is_hidden = block.get_first("hidden") == "yes"
            if is_hidden and not is_forced:
                continue
            archs = _block_values(block.get_first("allowed_archetypes"))
            # 起源/理念强制附带的特质即使 hidden 或无 allowed_archetypes 也必须保留（否则 UI 露原始 ID）
            if (not archs or not any(a in valid_archs for a in archs)) and not is_forced:
                continue

            cost_raw = block.get_first("cost", 0)
            if isinstance(cost_raw, Block):
                cost_val = resolve_number(cost_raw.get_first("base", 0), lvars, gvars)
            else:
                cost_val = resolve_number(cost_raw, lvars, gvars)
            cost_num = int(cost_val) if isinstance(cost_val, (int, float)) else 0

            cat = block.get_first("category", "normal")
            if not isinstance(cat, str):
                cat = "normal"
            raw_initial = block.get_first("initial", "yes") != "no"
            is_innate = tid in innate_ids
            spa = block.get_first("species_possible_add")
            not_selectable = is_hidden or _has_always_no(spa)
            is_initial = (
                (not is_hab_file)
                and (not is_innate)
                and raw_initial
                and (not not_selectable)
                and cat in ("normal", "robotic", "overtuned")
                and path.name not in ("09_ascension_traits.txt", "10_species_traits_cyborg.txt", "17_shroud_species_traits.txt")
            )

            planet_class = ""
            if is_hab_file:
                if tid in machine_hab_map:
                    planet_class = machine_hab_map[tid]
                else:
                    m = pc_pref_re.match(tid)
                    if m:
                        planet_class = m.group(1)

            mods = extract_modifiers(block.get_first("modifier"), lvars, gvars)
            custom_tt = _collect_custom_tooltips(block, loc)
            ctwm = block.get_first("custom_tooltip_with_modifiers")
            if isinstance(ctwm, str):
                txt = t(ctwm, loc, "")
                if txt and txt not in custom_tt:
                    custom_tt.append(txt)

            out.append({
                "id": tid,
                "name": t(tid, loc),
                "desc": t(f"{tid}_desc", loc, ""),
                "effect_desc": "\n".join(custom_tt),
                "cost": cost_num,
                "category": cat,
                "is_habitability": is_hab_file,
                "planet_class": planet_class,
                "is_initial": is_initial,
                "is_innate": is_innate,
                "hidden": is_hidden,
                "selectable": not not_selectable,
                "allowed_archetypes": archs,
                "species_classes": _block_values(block.get_first("species_class")),
                "opposites": _block_values(block.get_first("opposites")),
                "allowed_origins": _block_values(block.get_first("allowed_origins")),
                "forbidden_origins": _block_values(block.get_first("forbidden_origins")),
                "allowed_civics": _block_values(block.get_first("allowed_civics")),
                "forbidden_civics": _block_values(block.get_first("forbidden_civics")),
                "allowed_ethics": _block_values(block.get_first("allowed_ethics")),
                "forbidden_ethics": _block_values(block.get_first("forbidden_ethics")),
                "allowed_planet_classes": _block_values(block.get_first("allowed_planet_classes")),
                "modifiers": mods,
                "source": f"common/traits/{path.name}",
            })
    return out


# 修正本地化作用域前缀：群星 4.x 的修正译名键多为 MOD_<scope><KEY> 全大写形式，
# 例：MOD_ARMY_DAMAGE_MULT、MOD_COUNTRY_ASCENSION_PERKS_ADD、MOD_FEDERATION_COHESION_ADD。
_MOD_NAME_SCOPES = (
    "", "COUNTRY_", "FEDERATION_", "PLANET_", "LEADER_", "SHIP_", "POP_",
    "ARMY_", "SECTOR_", "SPECIES_", "BIOLOGICAL_", "MACHINE_", "ROBOT_",
    "GALCOM_",
)
_UNLOCALIZED_MODIFIER_RE = re.compile(r'^[A-Za-z0-9_ .()\-]+$')


def _is_acceptable_loc_name(text: str) -> bool:
    """校验清洗后的译名是否为真实可用的中文文本，拒绝占位符/纯英文/异常长/*_DESC。"""
    if not text or len(text) > 30:
        return False
    if "$" in text or text.upper().endswith("_DESC"):
        return False
    # 纯 ASCII（英文 key 回退或残留英文）不算有效译名
    if _UNLOCALIZED_MODIFIER_RE.fullmatch(text):
        return False
    return True


def build_modifier_name_map(loc: Dict[str, str], all_mod_keys: set) -> Dict[str, str]:
    """为所有实际用到的 modifier key 构建中文译名映射表。

    数据源唯一：只从游戏简中本地化提取，找不到就保留 key 本身（前端 humanize 兜底），
    绝不臆造译名。大小写不敏感索引覆盖 4.x 的 MOD_<scope><KEY> 命名惯例。
    """
    # 大小写不敏感索引：大写键 -> 原始键（同首字母重复取第一个）
    loc_upper: Dict[str, str] = {}
    for key in loc:
        loc_upper.setdefault(key.upper(), key)

    def _clean(raw_key: str) -> str:
        if raw_key in loc:
            return clean_loc_text(loc[raw_key], loc)
        up = loc_upper.get(raw_key.upper())
        return clean_loc_text(loc[up], loc) if up is not None else ""

    m: Dict[str, str] = {}
    unlocalized: List[str] = []
    for k in sorted(all_mod_keys):
        uk = k.upper()
        name = ""
        # 1) 原有惯例：mod_<key> / <key> / 大写 key
        for cand in (f"mod_{k}", k, uk):
            cleaned = _clean(cand)
            if _is_acceptable_loc_name(cleaned):
                name = cleaned
                break
        # 2) 4.x MOD_<scope><KEY> 精确候选（大小写不敏感，用子串会误配，故只做完整键匹配）
        if not name:
            for scope in _MOD_NAME_SCOPES:
                cleaned = _clean(f"MOD_{scope}{uk}")
                if _is_acceptable_loc_name(cleaned):
                    name = cleaned
                    break
        # 3) 少量 key 与本地化键差一个 _ADD 后缀（如 country_community_gdf_naval_capacity → ..._CAPACITY_ADD）
        if not name:
            for scope in _MOD_NAME_SCOPES:
                cleaned = _clean(f"MOD_{scope}{uk}_ADD")
                if _is_acceptable_loc_name(cleaned):
                    name = cleaned
                    break
        if name:
            m[k] = name
        else:
            m[k] = k
            unlocalized.append(k)

    print(f"      修正译名: {len(m)} 条 | 游戏内无官方中文译名(保留 key): {len(unlocalized)} 条")
    return m


def _map_slot_template_to_weapon_size(tmpl: str) -> Optional[str]:
    tl = tmpl.lower()
    if "strike_craft" in tl or "planet_killer" in tl:
        return None
    if "titanic" in tl:
        return "titanic"
    if "extra_large" in tl:
        return "extra_large"
    if "missile" in tl or "torpedo" in tl:
        return "torpedo"
    if "point_defence" in tl:
        return "point_defence"
    if "large_turret" in tl or "invisible_large" in tl:
        return "large"
    if "medium_turret" in tl or "invisible_medium" in tl:
        return "medium"
    if "small_turret" in tl or "invisible_small" in tl:
        return "small"
    return None


def _load_section_weapon_sizes(game_dir: Path) -> Dict[str, List[str]]:
    sec_dir = game_dir / "common" / "section_templates"
    target_files = [
        "corvette.txt",
        "destroyer.txt",
        "cruiser.txt",
        "battleship.txt",
        "titan.txt",
        "bio_titan.txt",
        "biogenesis_mauler.txt",
        "biogenesis_weaver.txt",
        "biogenesis_harbinger.txt",
        "biogenesis_stinger.txt",
    ]
    out: Dict[str, set] = {}
    for fname in target_files:
        p = sec_dir / fname
        if not p.exists():
            continue
        txt = p.read_text(encoding="utf-8", errors="replace")
        for chunk in txt.split("ship_section_template")[1:]:
            clean = "\n".join(line for line in chunk.splitlines() if not line.lstrip().startswith("#"))
            ss_list = re.findall(r"\bship_size\s*=\s*([A-Za-z0-9_]+)", clean)
            tmpls = re.findall(r'\btemplate\s*=\s*"?([A-Za-z0-9_]+)"?', clean)
            if not ss_list:
                continue
            sizes = {s for tm in tmpls if (s := _map_slot_template_to_weapon_size(tm))}
            for ss in ss_list:
                out.setdefault(ss, set()).update(sizes)
    order = ["small", "medium", "large", "torpedo", "point_defence", "extra_large", "titanic"]
    return {k: [x for x in order if x in v] for k, v in out.items()}


def _load_weapon_csv(game_dir: Path, filename: str = "weapon_components.csv") -> Dict[str, Dict[str, float]]:
    csv_path = game_dir / "common" / "component_templates" / filename
    stats: Dict[str, Dict[str, float]] = {}
    if not csv_path.exists():
        return stats
    lines = csv_path.read_text(encoding="utf-8-sig", errors="replace").splitlines()
    header: Optional[List[str]] = None
    for line in lines:
        s = line.strip()
        if not s or s.startswith("#"):
            continue
        parts = [p.strip() for p in s.split(";")]
        if header is None and parts[0] == "key":
            header = parts
            continue
        if header is None or not parts[0]:
            continue
        row: Dict[str, float] = {}
        for idx, col in enumerate(header[1:], start=1):
            if not col or col == "end" or idx >= len(parts):
                continue
            try:
                row[col] = float(parts[idx])
            except ValueError:
                pass
        stats[parts[0]] = row
    return stats


def _extract_inline_dynamic_cost(blk: Block, lvars: Dict[str, Any], gvars: Dict[str, Any], fauna_scale: float = 0.9) -> float:
    """从 component_dynamic_cost inline_script 提取 COST 参数并乘以兽群克隆缩放。"""
    res_blk = blk.get_first("resources")
    if not isinstance(res_blk, Block):
        return 0.0
    for is_blk in res_blk.get_all("inline_script"):
        if isinstance(is_blk, Block) and str(is_blk.get_first("script", "")) == "grand_archive/mutations/component_dynamic_cost":
            raw_cost = is_blk.get_first("COST")
            val = resolve_number(raw_cost, lvars, gvars)
            if isinstance(val, (int, float)):
                return round(float(val) * fauna_scale)
    return 0.0


def _load_critter_strike_crafts(
    game_dir: Path,
    loc: Dict[str, str],
    gvars: Dict[str, Any],
) -> tuple[Dict[str, Dict[str, Any]], List[Dict[str, Any]]]:
    """提取变形虫天生舰载机与变异鞭毛/虫群舰载机参数。"""
    fauna_scale = float(resolve_number("@fauna_cost_scaling", {}, gvars) or 0.9)
    if fauna_scale <= 0 or fauna_scale > 2:
        fauna_scale = 0.9
    comp_dir = game_dir / "common" / "component_templates"
    sc_map: Dict[str, Dict[str, Any]] = {}
    mut_scs: List[Dict[str, Any]] = []
    target_files = [
        ("00_weapons_critters_amoeba.txt", False),
        ("01_mutation_strike_craft_components.txt", True),
        ("01_mutation_unique_components.txt", True),
    ]
    for fname, is_mut in target_files:
        fpath = comp_dir / fname
        if not fpath.exists():
            continue
        root, lvars = parse_script(fpath.read_text(encoding="utf-8-sig", errors="replace"))
        for k, op, blk in root.pairs():
            if k != "strike_craft_component_template" or not isinstance(blk, Block):
                continue
            sid = str(blk.get_first("key") or "")
            if not sid:
                continue
            dmg_blk = blk.get_first("damage")
            dmg_min = float(resolve_number(dmg_blk.get_first("min", 0), lvars, gvars) or 0) if isinstance(dmg_blk, Block) else 0.0
            dmg_max = float(resolve_number(dmg_blk.get_first("max", 0), lvars, gvars) or 0) if isinstance(dmg_blk, Block) else 0.0
            cd = float(resolve_number(blk.get_first("cooldown", 0), lvars, gvars) or 0)
            cnt = int(resolve_number(blk.get_first("count", 1), lvars, gvars) or 1)
            eng_range = float(resolve_number(blk.get_first("engagement_range", blk.get_first("range", 100)), lvars, gvars) or 100)
            acc = float(resolve_number(blk.get_first("accuracy", 1.0), lvars, gvars) or 1.0)
            trk = float(resolve_number(blk.get_first("tracking", 0.0), lvars, gvars) or 0.0)
            sh_pen = float(resolve_number(blk.get_first("shield_penetration", 0.0), lvars, gvars) or 0.0)
            ar_pen = float(resolve_number(blk.get_first("armor_penetration", 0.0), lvars, gvars) or 0.0)
            sh_dmg = float(resolve_number(blk.get_first("shield_damage", 1.0), lvars, gvars) or 1.0)
            ar_dmg = float(resolve_number(blk.get_first("armor_damage", 1.0), lvars, gvars) or 1.0)
            hl_dmg = float(resolve_number(blk.get_first("hull_damage", 1.0), lvars, gvars) or 1.0)
            comp_set = str(blk.get_first("component_set") or "")
            prereq_blk = blk.get_first("prerequisites")
            prereqs = [str(v) for v in prereq_blk.values()] if isinstance(prereq_blk, Block) else []
            cost = _extract_inline_dynamic_cost(blk, lvars, gvars, fauna_scale)
            entry: Dict[str, Any] = {
                "id": sid,
                "name": _lookup_weapon_name(sid, comp_set, loc),
                "size": str(blk.get_first("size") or "small"),
                "count": cnt,
                "damageMin": dmg_min,
                "damageMax": dmg_max,
                "cooldown": cd,
                "range": eng_range,
                "accuracy": acc,
                "tracking": trk,
                "shieldPenetration": sh_pen,
                "armorPenetration": ar_pen,
                "shieldDamage": sh_dmg,
                "armorDamage": ar_dmg,
                "hullDamage": hl_dmg,
                "cost": cost,
                "power": 0,
                "prerequisites": prereqs,
                "isUnique": fname == "01_mutation_unique_components.txt",
                "source": f"common/component_templates/{fname}",
            }
            sc_map[sid] = entry
            if is_mut and cd > 0 and dmg_max > 0:
                mut_scs.append(entry)
    return sc_map, mut_scs


def _load_fauna_innate_designs(
    game_dir: Path,
    loc: Dict[str, str],
    gvars: Dict[str, Any],
    fauna_ids: List[str],
    weapon_csv: Dict[str, Dict[str, float]],
    sc_map: Dict[str, Dict[str, Any]],
) -> Dict[str, List[Dict[str, Any]]]:
    """扫描 global_ship_designs 提取可驯养太空兽群的天生固有器官/武器列表。"""
    fauna_set = set(fauna_ids)
    # 预先读取 SMALL_CRYSTAL_ARMOR_1_BIO 等实用部件的真实船体加成
    util_hull_map: Dict[str, int] = {}
    util_p = game_dir / "common" / "component_templates" / "00_utilities.txt"
    if util_p.exists():
        rt_u, lv_u = parse_script(util_p.read_text(encoding="utf-8-sig", errors="replace"))
        for k, _, blk in rt_u.pairs():
            if isinstance(blk, Block):
                key = str(blk.get_first("key") or "")
                if key == "SMALL_CRYSTAL_ARMOR_1_BIO":
                    mods = extract_modifiers(blk.get_first("modifier"), lv_u, gvars)
                    util_hull_map[key] = int(mods.get("ship_hull_add", 0) or 0)

    out: Dict[str, List[Dict[str, Any]]] = {}
    design_dir = game_dir / "common" / "global_ship_designs"
    if not design_dir.exists():
        return out
    for path in sorted(design_dir.glob("*.txt")):
        txt = path.read_text(encoding="utf-8-sig", errors="replace")
        if not any(fid in txt for fid in fauna_set):
            continue
        root, _ = parse_script(txt)
        for _k, _op, db in root.pairs():
            if not isinstance(db, Block):
                continue
            ss = str(db.get_first("ship_size") or "")
            if ss not in fauna_set or ss in out:
                continue
            sec = db.get_first("section")
            if not isinstance(sec, Block):
                continue
            items: List[Dict[str, Any]] = []
            for cb in sec.get_all("component"):
                if not isinstance(cb, Block):
                    continue
                slot = str(cb.get_first("slot") or "")
                tpl = str(cb.get_first("template") or "")
                if not tpl:
                    continue
                if tpl in weapon_csv:
                    st = weapon_csv[tpl]
                    items.append({
                        "slot": slot,
                        "id": tpl,
                        "name": _lookup_weapon_name(tpl, tpl, loc),
                        "kind": "weapon",
                        "isEngulf": slot.upper() == "ENGULF",
                        "damageMin": float(st.get("min_damage", 0)),
                        "damageMax": float(st.get("max_damage", 0)),
                        "windupMin": float(st.get("min_windup", 0)),
                        "windupMax": float(st.get("max_windup", 0)),
                        "cooldown": float(st.get("cooldown", 0)),
                        "range": float(st.get("range", 0)),
                        "accuracy": float(st.get("accuracy", 1.0)),
                        "tracking": float(st.get("tracking", 0.0)),
                        "shieldDamage": float(st.get("shield_damage", 1.0)),
                        "armorDamage": float(st.get("armor_damage", 1.0)),
                        "hullDamage": float(st.get("hull_damage", 1.0)),
                        "shieldPenetration": float(st.get("shield_penetration", 0.0)),
                        "armorPenetration": float(st.get("armor_penetration", 0.0)),
                    })
                elif tpl in sc_map:
                    sc = sc_map[tpl]
                    items.append({
                        "slot": slot,
                        "id": tpl,
                        "name": sc["name"],
                        "kind": "strike_craft",
                        "count": sc["count"],
                        "damageMin": sc["damageMin"],
                        "damageMax": sc["damageMax"],
                        "cooldown": sc["cooldown"],
                        "range": sc["range"],
                        "accuracy": sc["accuracy"],
                        "tracking": sc["tracking"],
                        "shieldDamage": sc["shieldDamage"],
                        "armorDamage": sc["armorDamage"],
                        "hullDamage": sc["hullDamage"],
                        "shieldPenetration": sc["shieldPenetration"],
                        "armorPenetration": sc["armorPenetration"],
                    })
                else:
                    items.append({
                        "slot": slot,
                        "id": tpl,
                        "name": _lookup_weapon_name(tpl, tpl, loc),
                        "kind": "utility",
                        "hullAdd": util_hull_map.get(tpl, 0),
                    })
            out[ss] = items
    return out


def _extract_block_text_flags(block: Any, key_name: str, expected: str) -> bool:
    if not isinstance(block, Block):
        return False
    for k, op, v in block.pairs():
        if k == key_name and op == "=" and isinstance(v, str) and v == expected:
            return True
        if isinstance(v, Block):
            if _extract_block_text_flags(v, key_name, expected):
                return True
    return False


def _collect_bio_hull_flags(block: Any, allowed: set, excluded: set) -> None:
    if not isinstance(block, Block):
        return
    for prefix in ("mauler", "weaver", "harbinger", "stinger"):
        flag_key = f"ship_uses_{prefix}_components"
        for k, op, v in block.pairs():
            if k == flag_key and op == "=" and isinstance(v, str):
                if v == "yes":
                    allowed.add(prefix)
                elif v == "no":
                    excluded.add(prefix)
            elif isinstance(v, Block):
                _collect_bio_hull_flags(v, allowed, excluded)


def _lookup_weapon_name(key: str, comp_set: str, loc: Dict[str, str]) -> str:
    candidates = [key, comp_set, key.removeprefix("BIO_")]
    for cand in candidates:
        if not cand or cand.upper().endswith("_DESC"):
            continue
        val = loc.get(cand)
        if val:
            cleaned = clean_loc_text(val, loc)
            # 部分武器引用的大小写与简中键不一致（如太虚虹吸 XL）。
            ref = _VAR_REF_RE.fullmatch(cleaned)
            if ref and not ref.group(1).upper().endswith("_DESC"):
                cleaned = clean_loc_text(loc.get(ref.group(1).upper(), ""), loc)
            if cleaned and "$" not in cleaned and "。" not in cleaned and len(cleaned) <= 32:
                return cleaned
    raise ValueError(f"未找到武器译名：{key} / {comp_set}")


def extract_ships(game_dir: Path, loc: Dict[str, str], gvars: Dict[str, Any]) -> Dict[str, Any]:
    """提取常规/生物主力舰体与玩家可用武器组件（含真实 windup/cooldown 周期与槽位约束）。"""
    sec_weapon_sizes = _load_section_weapon_sizes(game_dir)
    hulls: List[Dict[str, Any]] = []
    hull_specs = [
        ("00_ship_sizes.txt", "default", ["corvette", "frigate", "destroyer", "cruiser", "battleship", "titan"]),
        ("00_biogenesis.txt", "bio_ship", ["mauler_stage_1", "weaver_stage_1", "harbinger_stage_1", "stinger_stage_1", "bio_titan"]),
    ]
    for fname, ship_cat, target_ids in hull_specs:
        fpath = game_dir / "common" / "ship_sizes" / fname
        if not fpath.exists():
            continue
        root, lvars = parse_script(fpath.read_text(encoding="utf-8-sig", errors="replace"))
        for hid in target_ids:
            blk = root.get_first(hid)
            if not isinstance(blk, Block):
                continue
            slot_size = resolve_number(blk.get_first("fleet_slot_size", 1), lvars, gvars) or 1
            hp = resolve_number(blk.get_first("max_hitpoints", 0), lvars, gvars) or 0
            speed = resolve_number(blk.get_first("max_speed", 0), lvars, gvars) or 0
            mod_blk = blk.get_first("modifier")
            ev_raw = resolve_number(mod_blk.get_first("ship_evasion_add", 0), lvars, gvars) if isinstance(mod_blk, Block) else 0
            ev_val = float(ev_raw) if isinstance(ev_raw, (int, float)) else 0.0
            evasion = round(ev_val * 100, 1) if 0 < ev_val <= 1.0 else round(ev_val, 1)
            sec_blk = blk.get_first("section_slots")
            sections = [k for k, _, _ in sec_blk.pairs()] if isinstance(sec_blk, Block) else []
            prereq_blk = blk.get_first("prerequisites")
            prereqs = [str(v) for v in prereq_blk.values()] if isinstance(prereq_blk, Block) else []
            family_key = blk.get_first("ship_family_name")
            name = ""
            if isinstance(family_key, str) and family_key in loc:
                name = clean_loc_text(loc[family_key], loc)
            if not name:
                name = clean_loc_text(loc.get(hid, hid), loc)
            hulls.append({
                "id": hid,
                "name": name,
                "shipCategory": ship_cat,
                "slotSize": int(slot_size) if float(slot_size).is_integer() else slot_size,
                "hp": int(hp) if float(hp).is_integer() else hp,
                "speed": int(speed) if float(speed).is_integer() else speed,
                "evasion": int(evasion) if float(evasion).is_integer() else evasion,
                "sections": sections,
                "weaponSizes": sec_weapon_sizes.get(hid, ["small", "medium", "large"]),
                "prerequisites": prereqs,
                "source": f"common/ship_sizes/{fname}",
            })

    csv_stats = _load_weapon_csv(game_dir, "weapon_components.csv")
    mut_csv_stats = _load_weapon_csv(game_dir, "mutation_weapon_components.csv")
    sc_map, mut_strike_crafts = _load_critter_strike_crafts(game_dir, loc, gvars)
    fauna_scale = float(resolve_number("@fauna_cost_scaling", {}, gvars) or 0.9)
    if fauna_scale <= 0 or fauna_scale > 2:
        fauna_scale = 0.9

    fauna_specs = [
        ("07_space_monsters.txt", ["space_amoeba", "space_amoeba_mother"]),
        ("07_space_monsters.txt", ["space_whale_3", "space_whale_4", "space_whale_1", "space_whale_5"]),
        ("06_crystal_entities.txt", ["crystal_ship_small_blue", "crystal_ship_medium_blue", "crystal_ship_large_blue"]),
        ("26_grand_archive.txt", ["cutholoids_hatchling", "cutholoids_juvenile", "cutholoids", "voidworms_small", "voidworms_medium", "voidworms_large", "voidworms_titan"]),
    ]
    all_fauna_ids = [hid for _, ids in fauna_specs for hid in ids]
    fauna_innates = _load_fauna_innate_designs(game_dir, loc, gvars, all_fauna_ids, csv_stats, sc_map)

    for fname, target_ids in fauna_specs:
        fpath = game_dir / "common" / "ship_sizes" / fname
        if not fpath.exists():
            continue
        root, lvars = parse_script(fpath.read_text(encoding="utf-8-sig", errors="replace"))
        for hid in target_ids:
            blk = root.get_first(hid)
            if not isinstance(blk, Block):
                continue
            if blk.get_first("is_space_fauna_ship") != "yes" or blk.get_first("is_designable") == "no":
                continue
            slot_size = resolve_number(blk.get_first("fleet_slot_size", 1), lvars, gvars) or 1
            hp = resolve_number(blk.get_first("max_hitpoints", 0), lvars, gvars) or 0
            speed = resolve_number(blk.get_first("max_speed", 0), lvars, gvars) or 0
            mod_blk = blk.get_first("modifier")
            ev_mult = float(resolve_number(mod_blk.get_first("ship_evasion_mult", 0), lvars, gvars) or 0) if isinstance(mod_blk, Block) else 0.0
            ev_raw = resolve_number(mod_blk.get_first("ship_evasion_add", 0), lvars, gvars) if isinstance(mod_blk, Block) else 0
            ev_val = float(ev_raw) if isinstance(ev_raw, (int, float)) else 0.0
            if ev_mult <= -1.0:
                evasion = 0
            else:
                evasion = round(ev_val * 100, 1) if 0 < ev_val <= 1.0 else round(ev_val, 1)
            armor_raw = resolve_number(mod_blk.get_first("ship_armor_add", 0), lvars, gvars) if isinstance(mod_blk, Block) else 0
            armor = int(armor_raw) if isinstance(armor_raw, (int, float)) else 0
            mut_size = str(blk.get_first("mutation_components_size") or "small")
            fauna_species = str(blk.get_first("ship_category") or "")
            res_blk = blk.get_first("resources")
            clone_cost: Dict[str, int] = {}
            if isinstance(res_blk, Block):
                cost_blk = res_blk.get_first("cost")
                if isinstance(cost_blk, Block):
                    mult_raw = resolve_number(cost_blk.get_first("mult", fauna_scale), lvars, gvars)
                    c_mult = float(mult_raw) if isinstance(mult_raw, (int, float)) and mult_raw > 0 else fauna_scale
                    for rk, _, rv in cost_blk.pairs():
                        if rk in ("mult", "trigger"):
                            continue
                        num = resolve_number(rv, lvars, gvars)
                        if isinstance(num, (int, float)) and num > 0:
                            clone_cost[rk] = int(round(float(num) * c_mult))
            prereq_blk = blk.get_first("prerequisites")
            prereqs = [str(v) for v in prereq_blk.values()] if isinstance(prereq_blk, Block) else []
            name = clean_loc_text(loc.get(hid, hid), loc)
            hulls.append({
                "id": hid,
                "name": name,
                "shipCategory": "space_fauna",
                "faunaSpecies": fauna_species,
                "mutationSize": mut_size,
                "mutationSlots": 6,
                "slotSize": int(slot_size) if float(slot_size).is_integer() else slot_size,
                "hp": int(hp) if float(hp).is_integer() else hp,
                "armor": armor,
                "speed": int(speed) if float(speed).is_integer() else speed,
                "evasion": int(evasion) if float(evasion).is_integer() else evasion,
                "cloneCost": clone_cost,
                "sections": ["mid", "mutations"],
                "weaponSizes": [mut_size],
                "innateComponents": fauna_innates.get(hid, []),
                "prerequisites": prereqs,
                "source": f"common/ship_sizes/{fname}",
            })

    comp_dir = game_dir / "common" / "component_templates"
    skip_files = {
        "00_leviathans_weapons.txt",
        "00_weapons_planet_killer.txt",
        "00_biogenesis_crisis_components.txt",
    }
    weapons: List[Dict[str, Any]] = []
    seen_ids = set()

    for fpath in sorted(comp_dir.glob("*.txt")):
        if fpath.name in skip_files:
            continue
        is_critter_file = "critters" in fpath.name
        is_bio_file = fpath.name == "00_biogenesis_weapons.txt"
        is_mutation_file = fpath.name in ("01_mutation_weapon_components.txt", "01_mutation_unique_components.txt")
        try:
            root, file_lvars = parse_script(fpath.read_text(encoding="utf-8-sig", errors="replace"))
        except Exception:
            continue
        for k, op, blk in root.pairs():
            if k != "weapon_component_template" or not isinstance(blk, Block):
                continue
            wid = blk.get_first("key")
            if not isinstance(wid, str) or wid in seen_ids:
                continue
            if blk.get_first("hidden") == "yes":
                continue
            wsize = str(blk.get_first("size") or "")
            if not wsize or wsize == "planet_killer":
                continue
            prereq_blk = blk.get_first("prerequisites")
            prereqs = [str(v) for v in prereq_blk.values()] if isinstance(prereq_blk, Block) else []
            # 过滤野生星兽/怪物自用器官：仅保留玩家可研发解锁的异兽科技武器
            if is_critter_file and not prereqs:
                continue
            stat = mut_csv_stats.get(wid) if is_mutation_file else csv_stats.get(wid)
            if not stat:
                continue
            cd = float(stat.get("cooldown", 0))
            dmg_max = float(stat.get("max_damage", 0))
            if cd <= 0 or dmg_max <= 0:
                continue

            tags_blk = blk.get_first("tags")
            tags = [str(v) for v in tags_blk.values()] if isinstance(tags_blk, Block) else []
            wtype = str(blk.get_first("type") or "instant")
            if "weapon_type_psionic" in tags:
                family = "灵能"
            elif "weapon_type_space_fauna" in tags or is_critter_file:
                family = "异兽"
            elif wtype == "missile" or "weapon_type_explosive" in tags:
                family = "导弹"
            elif "weapon_type_kinetic" in tags:
                family = "动能"
            else:
                family = "能量"

            pot_blk = blk.get_first("potential")
            show_blk = blk.get_first("show_tech_unlock_if")
            if is_mutation_file:
                req_default = False
                req_bio = False
                bio_prefix = ""
                excluded_bio = set()
                w_cost = _extract_inline_dynamic_cost(blk, file_lvars, gvars, fauna_scale)
                if w_cost <= 0:
                    w_cost = round(float(stat.get("cost", 0)) * 4.0 * fauna_scale)
            else:
                req_default = _extract_block_text_flags(pot_blk, "country_uses_bio_ships", "no") or _extract_block_text_flags(show_blk, "country_uses_bio_ships", "no")
                allowed_bio: set = set()
                excluded_bio = set()
                _collect_bio_hull_flags(pot_blk, allowed_bio, excluded_bio)
                req_bio = (
                    is_bio_file
                    or _extract_block_text_flags(pot_blk, "country_uses_bio_ships", "yes")
                    or _extract_block_text_flags(show_blk, "country_uses_bio_ships", "yes")
                    or bool(allowed_bio)
                )
                # 若同时标记默认与生物（如极少数通用科技武器），视为双方均可使用
                if req_default and req_bio:
                    req_default = False
                    req_bio = False
                bio_prefix = next(iter(sorted(allowed_bio))) if len(allowed_bio) == 1 else ""
                w_cost = float(stat.get("cost", 0))
            comp_set = str(blk.get_first("component_set") or "")
            seen_ids.add(wid)
            w_entry: Dict[str, Any] = {
                "id": wid,
                "name": _lookup_weapon_name(wid, comp_set, loc),
                "family": family,
                "size": wsize,
                "type": wtype,
                "cost": w_cost,
                "power": float(stat.get("power", 0)),
                "damageMin": float(stat.get("min_damage", 0)),
                "damageMax": dmg_max,
                "windupMin": float(stat.get("min_windup", 0)),
                "windupMax": float(stat.get("max_windup", 0)),
                "cooldown": cd,
                "range": float(stat.get("range", 0)),
                "accuracy": float(stat.get("accuracy", 1.0)),
                "tracking": float(stat.get("tracking", 0.0)),
                "shieldDamage": float(stat.get("shield_damage", 1.0)),
                "armorDamage": float(stat.get("armor_damage", 1.0)),
                "hullDamage": float(stat.get("hull_damage", 1.0)),
                "shieldPenetration": float(stat.get("shield_penetration", 0.0)),
                "armorPenetration": float(stat.get("armor_penetration", 0.0)),
                "prerequisites": prereqs,
                "requiresDefaultShips": bool(req_default),
                "requiresBioShips": bool(req_bio),
                "requiresSpaceFauna": bool(is_mutation_file),
                "bioHullPrefix": bio_prefix,
                "excludedBioHulls": sorted(excluded_bio),
                "source": f"common/component_templates/{fpath.name}",
            }
            if is_mutation_file and wid.startswith("GASTRIC_FOUNTAIN"):
                w_entry["isUniqueMutation"] = True
                w_entry["disablesEngulf"] = True
            weapons.append(w_entry)

    return {
        "hulls": hulls,
        "weapons": weapons,
        "mutationStrikeCrafts": mut_strike_crafts,
        "source": "游戏安装目录只读提取（版本见 meta.version）",
    }


def _common_dir(game_dir: Path, rel: str) -> Path:
    return game_dir / "common" / rel


def _txts(folder: Path) -> List[Path]:
    if not folder.exists():
        return []
    return sorted(p for p in folder.glob("*.txt") if "README" not in p.name.upper() and "HOW_TO" not in p.name.upper() and "DOCUMENTATION" not in p.name.upper() and "EXAMPLE" not in p.name.upper())


def _cond(block: Any) -> Any:
    return block.to_plain() if isinstance(block, Block) else None


def _safe_desc(key: str, loc: Dict[str, Any]) -> str:
    """描述文本：清洗后移除无法解析的 $变量$ 残留，避免占位符污染。"""
    raw = t(key, loc, "")
    return _VAR_REF_RE.sub("", raw).strip()


def _unresolved_var_refs(text: str) -> bool:
    return "$" in text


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


def extract_policies(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取帝国政策：按分类分组，每个类别内的 option 互斥（单选）。"""
    out: List[Dict[str, Any]] = []
    for path in _txts(_common_dir(game_dir, "policies")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for cat_id, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            cat = block.get_first("category")
            cat_key = str(cat) if isinstance(cat, str) else ""
            options: List[Dict[str, Any]] = []
            for ob in block.get_all("option"):
                if not isinstance(ob, Block):
                    continue
                oid = str(ob.get_first("name", ""))
                if not oid:
                    continue
                name = t(oid, loc)
                if not _is_acceptable_loc_name(name):
                    continue
                options.append({
                    "id": oid,
                    "name": name,
                    "desc": _safe_desc(f"{oid}_desc", loc),
                    "potential": _cond(ob.get_first("potential")),
                    "valid": _cond(ob.get_first("valid")),
                    "modifiers": extract_modifiers(ob.get_first("modifier"), lvars, gvars),
                    "policy_flags": [str(v) for v in ob.get_first("policy_flags").values()] if isinstance(ob.get_first("policy_flags"), Block) else [],
                })
            if options:
                # 政策分类官方本地化键为 policy_<分类ID>，其次 category 字符串（外交/研究等）
                cat_name = t(f"policy_{cat_id}", loc)
                if not _is_acceptable_loc_name(cat_name):
                    cat_name = t(cat_key, loc) if cat_key else ""
                if not _is_acceptable_loc_name(cat_name):
                    cat_name = cat_id
                out.append({
                    "id": cat_id,
                    "name": cat_name,
                    "category": cat_key,
                    "potential": _cond(block.get_first("potential")),
                    "allow": _cond(block.get_first("allow")),
                    "options": options,
                    "source": f"common/policies/{path.name}",
                })
    return out


def extract_resolutions(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取银河议会决议（含 modifier / triggered_modifier / 成本）。"""
    out: List[Dict[str, Any]] = []
    for path in _txts(_common_dir(game_dir, "resolutions")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for rid, op, block in root.pairs():
            if not isinstance(block, Block) or not rid.startswith("resolution_"):
                continue
            name = t(rid, loc)
            if not _is_acceptable_loc_name(name):
                continue
            mods = extract_modifiers(block.get_first("modifier"), lvars, gvars)
            trig = extract_modifiers(block.get_first("triggered_modifier"), lvars, gvars)
            out.append({
                "id": rid,
                "name": name,
                "desc": _safe_desc(f"{rid}_desc", loc),
                "target": str(block.get_first("target", "")),
                "resources": _res_block(block.get_first("resources"), lvars, gvars),
                "potential": _cond(block.get_first("potential")),
                "modifiers": mods,
                "triggered_modifiers": trig,
                "source": f"common/resolutions/{path.name}",
            })
    return out


def extract_zones(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取区划分工（含 planet_modifier / 星球产出资源）。"""
    out: List[Dict[str, Any]] = []
    for path in _txts(_common_dir(game_dir, "zones")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for zid, op, block in root.pairs():
            if not isinstance(block, Block) or not zid.startswith("zone_"):
                continue
            name = t(zid, loc)
            if not _is_acceptable_loc_name(name):
                continue
            pm = extract_modifiers(block.get_first("planet_modifier"), lvars, gvars)
            tdpm = extract_modifiers(block.get_first("triggered_district_planet_modifier"), lvars, gvars)
            out.append({
                "id": zid,
                "name": name,
                "desc": _safe_desc(f"{zid}_desc", loc),
                "potential": _cond(block.get_first("potential")),
                "unlock": _cond(block.get_first("unlock")),
                "resources": _res_block(block.get_first("resources"), lvars, gvars),
                "planet_modifiers": pm,
                "triggered_planet_modifiers": tdpm,
                "max_buildings": resolve_number(block.get_first("max_buildings", 0), lvars, gvars),
                "source": f"common/zones/{path.name}",
            })
    return out


def extract_megastructures(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取巨构（含前置科技、成本与建成效果修正）。"""
    out: List[Dict[str, Any]] = []
    for path in _txts(_common_dir(game_dir, "megastructures")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for mid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = t(mid, loc)
            if not _is_acceptable_loc_name(name):
                continue
            # 建成效果里的 modifier / planet_modifier
            mods: Dict[str, Any] = {}
            pmods: Dict[str, Any] = {}
            done = block.get_first("on_build_complete")
            if isinstance(done, Block):
                for sub in done.get_all("modifier"):
                    mods.update(extract_modifiers(sub, lvars, gvars))
                for sub in done.get_all("planet_modifier"):
                    pmods.update(extract_modifiers(sub, lvars, gvars))
            prereq = block.get_first("prerequisites")
            prereqs = [str(v) for v in prereq.values()] if isinstance(prereq, Block) else []
            out.append({
                "id": mid,
                "name": name,
                "desc": _safe_desc(f"{mid}_desc", loc),
                "prerequisites": prereqs,
                "possible": _cond(block.get_first("possible")),
                "resources": _res_block(block.get_first("resources"), lvars, gvars),
                "modifiers": mods,
                "planet_modifiers": pmods,
                "source": f"common/megastructures/{path.name}",
            })
    return out


def extract_menace_perks(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取天灾飞升特权（menace perks）。"""
    path = _common_dir(game_dir, "menace_perks") / "00_menace_perks.txt"
    out: List[Dict[str, Any]] = []
    if not path.exists():
        return out
    root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
    for pid, op, block in root.pairs():
        if not isinstance(block, Block):
            continue
        name = t(pid, loc)
        if not _is_acceptable_loc_name(name):
            continue
        on_unlock = block.get_first("on_unlock")
        mods: Dict[str, Any] = {}
        if isinstance(on_unlock, Block):
            for sub in on_unlock.get_all("modifier"):
                mods.update(extract_modifiers(sub, lvars, gvars))
        tips = _collect_custom_tooltips(on_unlock, loc)
        out.append({
            "id": pid,
            "name": name,
            "desc": _safe_desc(f"{pid}_desc", loc),
            "effect_desc": "\n".join(tips),
            "modifiers": mods,
            "on_unlock": _cond(on_unlock),
            "source": f"common/menace_perks/{path.name}",
        })
    return out


def extract_strategic_resources(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取战略/经济资源定义（市场价、可交易性、分类）。"""
    path = _common_dir(game_dir, "strategic_resources") / "00_strategic_resources.txt"
    out: List[Dict[str, Any]] = []
    if not path.exists():
        return out
    root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
    for rid, op, block in root.pairs():
        if not isinstance(block, Block):
            continue
        name = t(rid, loc)
        if not _is_acceptable_loc_name(name):
            continue
        cat = block.get_first("category")
        cat_key = str(cat) if isinstance(cat, str) else ""
        out.append({
            "id": rid,
            "name": name,
            "desc": _safe_desc(f"{rid}_desc", loc),
            "category": cat_key,
            "category_name": (t(cat_key, loc) if cat_key and _is_acceptable_loc_name(t(cat_key, loc)) else ""),
            "tradable": block.get_first("tradable") == "yes",
            "market_price": resolve_number(block.get_first("market_price", 0), lvars, gvars),
            "max": resolve_number(block.get_first("max", 0), lvars, gvars),
            "source": f"common/strategic_resources/{path.name}",
        })
    return out


def extract_pop_jobs(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取岗位定义（基础产出、维护、类别）。"""
    out: List[Dict[str, Any]] = []
    for path in _txts(_common_dir(game_dir, "pop_jobs")):
        root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
        for jid, op, block in root.pairs():
            if not isinstance(block, Block):
                continue
            name = t(f"job_{jid}", loc)
            if not _is_acceptable_loc_name(name):
                continue
            res = block.get_first("resources")
            produces: Dict[str, Any] = {}
            upkeep: Dict[str, Any] = {}
            if isinstance(res, Block):
                for pb in res.get_all("produces"):
                    produces.update(extract_modifiers(pb, lvars, gvars))
                for ub in res.get_all("upkeep"):
                    upkeep.update(extract_modifiers(ub, lvars, gvars))
            cat = block.get_first("category")
            cat_key = str(cat) if isinstance(cat, str) else ""
            out.append({
                "id": jid,
                "name": name,
                "desc": _safe_desc(f"job_{jid}_desc", loc),
                "category": cat_key,
                "produces": produces,
                "upkeep": upkeep,
                "source": f"common/pop_jobs/{path.name}",
            })
    return out


def extract_patrons(game_dir: Path, loc: Dict[str, Any], gvars: Dict[str, Any]) -> List[Dict[str, Any]]:
    """提取虚境赞助者（契约、呼召、增益）。"""
    path = _common_dir(game_dir, "patrons") / "patron_types.txt"
    out: List[Dict[str, Any]] = []
    if not path.exists():
        return out
    root, lvars = parse_script(path.read_text(encoding="utf-8-sig", errors="replace"))
    for pid, op, block in root.pairs():
        if not isinstance(block, Block):
            continue
        name = t(pid, loc)
        if not _is_acceptable_loc_name(name):
            continue
        cat = block.get_first("category")
        cat_key = str(cat) if isinstance(cat, str) else ""
        out.append({
            "id": pid,
            "name": name,
            "desc": _safe_desc(f"{pid}_desc", loc),
            "category": cat_key,
            "active_accord": _cond(block.get_first("active_accord")),
            "passive_accord": _cond(block.get_first("passive_accord")),
            "covenant": _cond(block.get_first("covenant")),
            "source": f"common/patrons/{path.name}",
        })
    return out


def collect_mod_keys(items: List[Dict[str, Any]], fields: Tuple[str, ...]) -> set:
    keys = set()
    for it in items:
        for f in fields:
            d = it.get(f)
            if isinstance(d, dict):
                keys.update(d.keys())
    return keys


def main() -> None:
    _t0 = time.time()
    game_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_GAME_DIR
    if not game_dir.exists():
        print(f"[错误] 游戏目录不存在: {game_dir}")
        sys.exit(1)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"[1/15] 读取版本与本地化: {game_dir}")
    ver = load_version(game_dir)
    loc = load_localisation(game_dir)
    gvars = load_global_variables(game_dir)
    # 注入脚本变量（供 $@var|fmt$ 展开）与英文回退表（简中缺失词条时用于名称兜底）
    _GVARS.clear()
    _GVARS.update(gvars)
    _EN_LOC.clear()
    _EN_LOC.update(load_localisation(game_dir, "english"))
    print(f"      版本: {ver['version']} | 简中词条: {len(loc)} | 英文词条: {len(_EN_LOC)} | 全局变量: {len(gvars)}")

    print("[2/15] 提取政体、思潮、议会职位...")
    authorities = extract_authorities(game_dir, loc, gvars)
    ethics = extract_ethics(game_dir, loc, gvars)
    councilors = extract_councilors(game_dir, loc, gvars)

    print("[3/15] 提取国民理念与起源...")
    civics, origins = extract_civics_and_origins(game_dir, loc, gvars, councilors)

    print("[4/15] 提取法令、飞升、传统与意识形态信条...")
    edicts = extract_edicts(game_dir, loc, gvars)
    ascension_perks = extract_ascension_perks(game_dir, loc, gvars)
    traditions = extract_traditions(game_dir, loc, gvars)
    tenets = extract_tenets(game_dir, loc, gvars)

    print("[5/15] 提取科技、建筑、种族类别、特质与舰船武器...")
    technologies = extract_technologies(game_dir, loc, gvars)
    buildings = extract_buildings(game_dir, loc, gvars)
    species_classes = extract_species_classes(game_dir, loc, gvars)
    forced_trait_ids = set()
    for o in origins:
        forced_trait_ids.update(o.get("forced_traits") or [])
    for c in civics:
        forced_trait_ids.update(c.get("forced_traits") or [])
    species_traits = extract_species_traits(game_dir, loc, gvars, forced_trait_ids)
    ships = extract_ships(game_dir, loc, gvars)

    print("[6/15] 提取政策、决议、区划分工、巨构、岗位与扩展系统...")
    policies = extract_policies(game_dir, loc, gvars)
    resolutions = extract_resolutions(game_dir, loc, gvars)
    zones = extract_zones(game_dir, loc, gvars)
    megastructures = extract_megastructures(game_dir, loc, gvars)
    menace_perks = extract_menace_perks(game_dir, loc, gvars)
    strategic_resources = extract_strategic_resources(game_dir, loc, gvars)
    pop_jobs = extract_pop_jobs(game_dir, loc, gvars)
    patrons = extract_patrons(game_dir, loc, gvars)

    print("[7/15] 提取星基/区划/领袖/派系/修正/战争目标/地球化/遗物并补全巨构...")
    import extract_batch2
    batch2 = extract_batch2.extract_all(game_dir, loc, gvars, megastructures)

    print("[8/15] 提取舰船组件集、星球/恒星类别、矿藏、联邦与银河焦点...")
    import extract_batch3
    batch3 = extract_batch3.extract_all(game_dir, loc, gvars)

    print("[9/15] 提取间谍行动/陆军/好感/局势/协定/经济分类...")
    import extract_batch4
    batch4 = extract_batch4.extract_all(game_dir, loc, gvars)

    print("[10/15] 提取舰体尺寸/样本/异常/决策/殖民地/联邦特长/决议分类/间谍资产/星基类型/天灾等级...")
    import extract_batch5
    batch5 = extract_batch5.extract_all(game_dir, loc, gvars)

    print("[11/15] 提取游戏概念/考古遗址/附庸特长/协定预设...")
    import extract_batch6
    batch6 = extract_batch6.extract_all(game_dir, loc, gvars)

    print("[12/15] 提取星界行动/文物行动/传统分类/联邦法分类/星系类型等...")
    import extract_batch7
    batch7 = extract_batch7.extract_all(game_dir, loc, gvars)

    print("[13/15] 提取物种原型/巨构模块/情报等级/宇宙风暴/间谍分类/先驱等...")
    import extract_batch8
    batch8 = extract_batch8.extract_all(game_dir, loc, gvars)

    print("[14/15] 提取国家类型/外交行动/变异/性格/超空间通道等小系统...")
    import extract_batch9
    batch9 = extract_batch9.extract_all(game_dir, loc, gvars)

    print("[15/15] 构建修正译名表并写出 JSON...")
    mod_keys = set()
    for tn in tenets:
        for tier in tn.get("tiers", []):
            for scope_blocks in tier.values():
                for sb in scope_blocks:
                    mod_keys.update(sb.get("modifiers", {}).keys())
    mod_keys |= collect_mod_keys(authorities, ("modifiers",))
    mod_keys |= collect_mod_keys(ethics, ("modifiers",))
    mod_keys |= collect_mod_keys(list(councilors.values()), ("modifiers_per_level",))
    mod_keys |= collect_mod_keys(civics, ("modifiers",))
    mod_keys |= collect_mod_keys(origins, ("modifiers",))
    mod_keys |= collect_mod_keys(edicts, ("modifiers", "cost", "upkeep"))
    mod_keys |= collect_mod_keys(ascension_perks, ("modifiers",))
    mod_keys |= collect_mod_keys(technologies, ("modifiers",))
    mod_keys |= collect_mod_keys(buildings, ("planet_modifiers", "country_modifiers"))
    mod_keys |= collect_mod_keys(species_traits, ("modifiers",))
    for tr in traditions:
        mod_keys.update(tr.get("total_modifiers", {}).keys())
        for part in [tr.get("adopt"), tr.get("finish"), *tr.get("traditions", [])]:
            if not part:
                continue
            mod_keys.update(part.get("modifiers", {}).keys())
            for sw in part.get("swaps", []):
                mod_keys.update(sw.get("modifiers", {}).keys())
    for cat in policies:
        for opt in cat.get("options", []):
            mod_keys.update(opt.get("modifiers", {}).keys())
    mod_keys |= collect_mod_keys(resolutions, ("modifiers", "triggered_modifiers"))
    mod_keys |= collect_mod_keys(zones, ("planet_modifiers", "triggered_planet_modifiers"))
    mod_keys |= collect_mod_keys(megastructures, ("modifiers", "planet_modifiers"))
    mod_keys |= collect_mod_keys(menace_perks, ("modifiers",))
    mod_keys |= collect_mod_keys(pop_jobs, ("produces", "upkeep"))
    for ds_name, ds_items in batch2.items():
        for it in ds_items:
            for fk, fv in it.items():
                if fk.endswith("modifiers") and isinstance(fv, dict):
                    mod_keys.update(fv.keys())
    mod_keys |= collect_mod_keys(batch3["deposits"], ("produces",))
    mod_keys |= collect_mod_keys(batch3["federation_laws"], ("modifiers",))
    mod_keys |= collect_mod_keys(batch8["megastructure_modules"], ("modifiers",))
    for it in megastructures:
        for fk, fv in it.items():
            if fk.endswith("modifiers") and isinstance(fv, dict):
                if fk == "flag_modifiers":
                    for sub in fv.values():
                        if isinstance(sub, dict):
                            mod_keys.update(sub.keys())
                else:
                    mod_keys.update(fv.keys())

    # 对 batch4~batch8 做通用收集：覆盖 *modifier(s)* 字段与 resources 的 cost/upkeep 资源键
    def _collect_batch_keys(value):
        if isinstance(value, list):
            for v in value:
                _collect_batch_keys(v)
        elif isinstance(value, dict):
            for fk, fv in value.items():
                if fk.endswith("modifier") or fk.endswith("modifiers"):
                    if isinstance(fv, dict):
                        mod_keys.update(fv.keys())
                elif fk in ("cost", "upkeep", "produces", "members_modifier"):
                    if isinstance(fv, dict):
                        mod_keys.update(fv.keys())
                elif isinstance(fv, (dict, list)):
                    _collect_batch_keys(fv)

    for _batch in (batch4, batch5, batch6, batch7, batch8, batch9):
        _collect_batch_keys(_batch)
    for _it in batch3["component_sets"]:
        for _v in _it.get("variants", []):
            mod_keys.update(_v.get("modifiers", {}).keys())
            mod_keys.update(_v.get("cost", {}).keys())
            mod_keys.update(_v.get("upkeep", {}).keys())

    modifier_names = build_modifier_name_map(loc, mod_keys)
    # 轻量 id→译名字典：首屏仅需按 ID 查科技/建筑译名，避免把全量 technologies/buildings 拉进 CORE
    lookup_names = {
        "tech": {it["id"]: it["name"] for it in technologies if it.get("id") and it.get("name")},
        "building": {it["id"]: it["name"] for it in buildings if it.get("id") and it.get("name")},
    }

    meta = {
        "version": ver["version"],
        "rawVersion": ver["rawVersion"],
        "schemaVersion": 1,
        "extractedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "counts": {
            "authorities": len(authorities),
            "ethics": len(ethics),
            "origins": len(origins),
            "civics": len(civics),
            "councilors": len(councilors),
            "edicts": len(edicts),
            "ascension_perks": len(ascension_perks),
            "traditions": len(traditions),
            "tenets": len(tenets),
            "technologies": len(technologies),
            "buildings": len(buildings),
            "species_classes": len(species_classes),
            "species_traits": len(species_traits),
            "ships_hulls": len(ships["hulls"]),
            "ships_weapons": len(ships["weapons"]),
            "policies": len(policies),
            "resolutions": len(resolutions),
            "zones": len(zones),
            "megastructures": len(megastructures),
            "menace_perks": len(menace_perks),
            "strategic_resources": len(strategic_resources),
            "pop_jobs": len(pop_jobs),
            "patrons": len(patrons),
            "starbase_buildings": len(batch2["starbase_buildings"]),
            "starbase_modules": len(batch2["starbase_modules"]),
            "districts": len(batch2["districts"]),
            "leader_classes": len(batch2["leader_classes"]),
            "leader_tiers": len(batch2["leader_tiers"]),
            "pop_faction_types": len(batch2["pop_faction_types"]),
            "planet_modifiers": len(batch2["planet_modifiers"]),
            "static_modifiers": len(batch2["static_modifiers"]),
            "war_goals": len(batch2["war_goals"]),
            "terraform": len(batch2["terraform"]),
            "relics": len(batch2["relics"]),
            "component_sets": len(batch3["component_sets"]),
            "planet_classes": len(batch3["planet_classes"]),
            "star_classes": len(batch3["star_classes"]),
            "deposits": len(batch3["deposits"]),
            "federation_types": len(batch3["federation_types"]),
            "federation_laws": len(batch3["federation_laws"]),
            "galactic_focuses": len(batch3["galactic_focuses"]),
            "section_templates": len(batch3["section_templates"]),
            "espionage_operations": len(batch4["espionage_operations"]),
            "armies": len(batch4["armies"]),
            "opinion_modifiers": len(batch4["opinion_modifiers"]),
            "situations": len(batch4["situations"]),
            "agreement_terms": len(batch4["agreement_terms"]),
            "economic_categories": len(batch4["economic_categories"]),
            "ship_sizes": len(batch5["ship_sizes"]),
            "specimens": len(batch5["specimens"]),
            "anomalies": len(batch5["anomalies"]),
            "decisions": len(batch5["decisions"]),
            "colony_types": len(batch5["colony_types"]),
            "federation_perks": len(batch5["federation_perks"]),
            "resolution_categories": len(batch5["resolution_categories"]),
            "espionage_assets": len(batch5["espionage_assets"]),
            "starbase_types": len(batch5["starbase_types"]),
            "crisis_levels": len(batch5["crisis_levels"]),
            "game_concepts": len(batch6["game_concepts"]),
            "archaeological_site_types": len(batch6["archaeological_site_types"]),
            "specialist_subject_perks": len(batch6["specialist_subject_perks"]),
            "agreement_presets": len(batch6["agreement_presets"]),
            "astral_actions": len(batch7["astral_actions"]),
            "artifact_actions": len(batch7["artifact_actions"]),
            "tradition_categories": len(batch7["tradition_categories"]),
            "federation_law_categories": len(batch7["federation_law_categories"]),
            "system_types": len(batch7["system_types"]),
            "megastructure_overclock_types": len(batch7["megastructure_overclock_types"]),
            "intel_categories": len(batch7["intel_categories"]),
            "species_names": len(batch7["species_names"]),
            "agreement_term_values": len(batch7["agreement_term_values"]),
            "scripted_actions": len(batch7["scripted_actions"]),
            "colony_automation_categories": len(batch7["colony_automation_categories"]),
            "species_archetypes": len(batch8["species_archetypes"]),
            "megastructure_modules": len(batch8["megastructure_modules"]),
            "intel_levels": len(batch8["intel_levels"]),
            "storm_types": len(batch8["storm_types"]),
            "espionage_operation_categories": len(batch8["espionage_operation_categories"]),
            "precursor_civilizations": len(batch8["precursor_civilizations"]),
            "map_modes": len(batch8["map_modes"]),
            "tradable_actions": len(batch8["tradable_actions"]),
            "resolution_groups": len(batch8["resolution_groups"]),
            "ship_categories": len(batch8["ship_categories"]),
            "notification_modifiers": len(batch8["notification_modifiers"]),
            "sector_focuses": len(batch8["sector_focuses"]),
            "specialist_subject_types": len(batch8["specialist_subject_types"]),
            "policy_categories": len(batch8["policy_categories"]),
            "sector_types": len(batch8["sector_types"]),
            "ascension_perk_categories": len(batch8["ascension_perk_categories"]),
            "country_types": len(batch9["country_types"]),
            "diplomatic_actions": len(batch9["diplomatic_actions"]),
            "mutations": len(batch9["mutations"]),
            "personalities": len(batch9["personalities"]),
            "bypass": len(batch9["bypass"]),
            "fallen_empires": len(batch9["fallen_empires"]),
            "game_rules": len(batch9["game_rules"]),
            "astral_rifts": len(batch9["astral_rifts"]),
            "agreement_resources": len(batch9["agreement_resources"]),
            "pop_categories": len(batch9["pop_categories"]),
            "council_agendas": len(batch9["council_agendas"]),
        },
        "modifier_names": modifier_names,
        "unlocalized": sorted(k for k, v in modifier_names.items() if v == k),
        "lookup_names": lookup_names,
        "extractSeconds": round(time.time() - _t0, 1),
    }

    datasets = {
        "meta.json": meta,
        "authorities.json": authorities,
        "ethics.json": ethics,
        "origins.json": origins,
        "civics.json": civics,
        "councilors.json": councilors,
        "edicts.json": edicts,
        "ascension_perks.json": ascension_perks,
        "traditions.json": traditions,
        "tenets.json": tenets,
        "technologies.json": technologies,
        "buildings.json": buildings,
        "species_classes.json": species_classes,
        "species_traits.json": species_traits,
        "ships.json": ships,
        "policies.json": policies,
        "resolutions.json": resolutions,
        "zones.json": zones,
        "megastructures.json": megastructures,
        "menace_perks.json": menace_perks,
        "strategic_resources.json": strategic_resources,
        "pop_jobs.json": pop_jobs,
        "patrons.json": patrons,
        "starbase_buildings.json": batch2["starbase_buildings"],
        "starbase_modules.json": batch2["starbase_modules"],
        "districts.json": batch2["districts"],
        "leader_classes.json": batch2["leader_classes"],
        "leader_tiers.json": batch2["leader_tiers"],
        "pop_faction_types.json": batch2["pop_faction_types"],
        "planet_modifiers.json": batch2["planet_modifiers"],
        "static_modifiers.json": batch2["static_modifiers"],
        "war_goals.json": batch2["war_goals"],
        "terraform.json": batch2["terraform"],
        "relics.json": batch2["relics"],
        "component_sets.json": batch3["component_sets"],
        "planet_classes.json": batch3["planet_classes"],
        "star_classes.json": batch3["star_classes"],
        "deposits.json": batch3["deposits"],
        "federation_types.json": batch3["federation_types"],
        "federation_laws.json": batch3["federation_laws"],
        "galactic_focuses.json": batch3["galactic_focuses"],
        "section_templates.json": batch3["section_templates"],
        "espionage_operations.json": batch4["espionage_operations"],
        "armies.json": batch4["armies"],
        "opinion_modifiers.json": batch4["opinion_modifiers"],
        "situations.json": batch4["situations"],
        "agreement_terms.json": batch4["agreement_terms"],
        "economic_categories.json": batch4["economic_categories"],
        "ship_sizes.json": batch5["ship_sizes"],
        "specimens.json": batch5["specimens"],
        "anomalies.json": batch5["anomalies"],
        "decisions.json": batch5["decisions"],
        "colony_types.json": batch5["colony_types"],
        "federation_perks.json": batch5["federation_perks"],
        "resolution_categories.json": batch5["resolution_categories"],
        "espionage_assets.json": batch5["espionage_assets"],
        "starbase_types.json": batch5["starbase_types"],
        "crisis_levels.json": batch5["crisis_levels"],
        "game_concepts.json": batch6["game_concepts"],
        "archaeological_site_types.json": batch6["archaeological_site_types"],
        "specialist_subject_perks.json": batch6["specialist_subject_perks"],
        "agreement_presets.json": batch6["agreement_presets"],
        "astral_actions.json": batch7["astral_actions"],
        "artifact_actions.json": batch7["artifact_actions"],
        "tradition_categories.json": batch7["tradition_categories"],
        "federation_law_categories.json": batch7["federation_law_categories"],
        "system_types.json": batch7["system_types"],
        "megastructure_overclock_types.json": batch7["megastructure_overclock_types"],
        "intel_categories.json": batch7["intel_categories"],
        "species_names.json": batch7["species_names"],
        "agreement_term_values.json": batch7["agreement_term_values"],
        "scripted_actions.json": batch7["scripted_actions"],
        "colony_automation_categories.json": batch7["colony_automation_categories"],
        "species_archetypes.json": batch8["species_archetypes"],
        "megastructure_modules.json": batch8["megastructure_modules"],
        "intel_levels.json": batch8["intel_levels"],
        "storm_types.json": batch8["storm_types"],
        "espionage_operation_categories.json": batch8["espionage_operation_categories"],
        "precursor_civilizations.json": batch8["precursor_civilizations"],
        "map_modes.json": batch8["map_modes"],
        "tradable_actions.json": batch8["tradable_actions"],
        "resolution_groups.json": batch8["resolution_groups"],
        "ship_categories.json": batch8["ship_categories"],
        "notification_modifiers.json": batch8["notification_modifiers"],
        "sector_focuses.json": batch8["sector_focuses"],
        "specialist_subject_types.json": batch8["specialist_subject_types"],
        "policy_categories.json": batch8["policy_categories"],
        "sector_types.json": batch8["sector_types"],
        "ascension_perk_categories.json": batch8["ascension_perk_categories"],
        "country_types.json": batch9["country_types"],
        "diplomatic_actions.json": batch9["diplomatic_actions"],
        "mutations.json": batch9["mutations"],
        "personalities.json": batch9["personalities"],
        "bypass.json": batch9["bypass"],
        "fallen_empires.json": batch9["fallen_empires"],
        "game_rules.json": batch9["game_rules"],
        "astral_rifts.json": batch9["astral_rifts"],
        "agreement_resources.json": batch9["agreement_resources"],
        "pop_categories.json": batch9["pop_categories"],
        "council_agendas.json": batch9["council_agendas"],
    }
    # 精简 source 字段：去掉统一的 "common/" 前缀，保留 目录/文件名（省体积且仍可溯源）
    def _strip_common_prefix(value):
        if isinstance(value, list):
            for v in value:
                _strip_common_prefix(v)
        elif isinstance(value, dict):
            for k, v in value.items():
                if k == "source" and isinstance(v, str) and v.startswith("common/"):
                    value[k] = v[len("common/"):]
                elif isinstance(v, (dict, list)):
                    _strip_common_prefix(v)

    for fname, data in datasets.items():
        # 这些类别的官方短标题有时以句号收尾，正文及脚本原文保持不变。
        if fname in {"decisions.json", "opinion_modifiers.json", "static_modifiers.json"}:
            for item in data:
                item["name"] = item["name"].removesuffix("。")
        _strip_common_prefix(data)
        (OUT_DIR / fname).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    print(f"完成！已输出至 {OUT_DIR}")
    print(json.dumps(meta["counts"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    # 批次模块会反向导入主模块，必须共享已加载的变量和本地化字典。
    sys.modules["extract_stellaris"] = sys.modules[__name__]
    main()
