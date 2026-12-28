"""从本机脚本提取科技抽取规则、市场、舰队、规模与短缺的原始参数。"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from clausewitz import Block, extract_modifiers, parse_script, resolve_number


def read_script(path: Path) -> tuple[Block, dict]:
    return parse_script(path.read_text(encoding="utf-8-sig"))


def read_weapon_script(path: Path, gvars: dict) -> tuple[Block, dict]:
    text = path.read_text(encoding="utf-8-sig")
    root, local = parse_script(text)
    if "@[" not in text:
        return root, local

    # 灵能舰载机数量与再生用 @[ count * 2 ]。只计算这个简单的数值语法。
    def multiply(match):
        value = resolve_number("@" + match[1], local, gvars)
        return str(value * float(match[2])) if isinstance(value, (int, float)) else match[0]

    return parse_script(re.sub(r"@\[\s*(\w+)\s*\*\s*(\d+(?:\.\d+)?)\s*\]", multiply, text))


def inline_name(call: Any) -> str:
    return call.get_first("script", "") if isinstance(call, Block) else call


def expand_inline(game_dir: Path, call: Any) -> Block:
    """仅由下方各类提取器为已核对过的模板调用。先替换参数，保留重复键与顺序。"""
    path = game_dir / "common" / "inline_scripts" / (inline_name(call) + ".txt")
    text = path.read_text(encoding="utf-8-sig")
    if isinstance(call, Block):
        args = {k: v for k, _, v in call.pairs() if isinstance(v, str)}
        text = re.sub(r"\$(\w+)\$", lambda m: args[m[1]], text)
    return parse_script(text)[0]


def condition(block: Any, local: dict, gvars: dict) -> list | None:
    """沿用 Clausewitz 条件树。保留作用域、比较符与重复条件，不推断条件真假。"""
    if not isinstance(block, Block):
        return None

    def resolve(value):
        if isinstance(value, list):
            return [resolve(v) for v in value]
        if isinstance(value, dict):
            # 紧贴作用域的 ?= 会被通用分词器拆成 key? 和 =。
            if value.get("op") == "=" and value["k"].endswith("?"):
                value["k"], value["op"] = value["k"][:-1], "?="
            value["v"] = resolve(value["v"])
        elif isinstance(value, str) and value.startswith(("@", "-@")):
            return resolve_number(value, local, gvars)
        return value

    return resolve(block.to_plain())


def tech_weight_values(game_dir: Path, gvars: dict) -> dict:
    """仅静态展开只含 base 的脚本值。依赖议员等级等运行时数据的倍率保留表达式。"""
    path = game_dir / "common/script_values/00_script_values.txt"
    if not path.exists():
        return {}
    root, local = read_script(path)
    value = root.get_first("tech_weight_likelihood")
    if isinstance(value, Block) and len(value.items) == 1 and value.get_first("base") is not None:
        return {"value:tech_weight_likelihood": resolve_number(value.get_first("base"), local, gvars)}
    return {}


def technology_draw(game_dir: Path, tech: Block, local: dict, gvars: dict, values: dict) -> dict:
    rules = []

    def append_rules(block: Block, source: str = ""):
        for kind, op, value in block.pairs():
            if kind == "inline_script" and inline_name(value) in {
                "technologies/rare_technologies_weight_modifiers",
                "technologies/cosmic_storms_technologies_weight_modifiers",
                "technology/archaeotech_weight",
            }:
                append_rules(expand_inline(game_dir, value), f"inline_scripts/{inline_name(value)}.txt")
                continue
            if kind == "modifier" and isinstance(value, Block):
                entries = value.items
            else:
                entries = [(kind, op, value)]
            rule = {"kind": kind}
            conditions = []
            for item in entries:
                if len(item) != 3 or item[0] not in ("factor", "add", "mult"):
                    conditions.append(item)
                    continue
                key, _, expr = item
                number = resolve_number(expr, local, gvars)
                number = values.get(number, number)
                rule[key] = number if isinstance(number, (float, int)) else None
                if rule[key] is None or str(expr).startswith("value:"):
                    rule[key + "_expression"] = expr
            rule["conditions"] = condition(Block(conditions), local, gvars)
            if source:
                rule["source"] = source
            rules.append(rule)

    for block in tech.get_all("weight_modifier"):
        append_rules(block)
    weights = [resolve_number(w, local, gvars) for w in tech.get_all("weight")]
    # 未声明基础权重的开局科技与明确写 weight = 0 的科技含义不同。
    data = {
        "weight": weights[-1] if weights else None,
        "start_tech": tech.get_first("start_tech") == "yes",
        "weight_modifiers": rules,
        "potential": condition(tech.get_first("potential"), local, gvars),
        "feature_flags": [v for flags in tech.get_all("feature_flags") for v in flags.values()],
    }
    if len(weights) > 1:
        data["weight_declarations"] = weights
    prereqs = tech.get_first("prerequisites")
    if isinstance(prereqs, Block) and not prereqs.is_list():
        # 旧 prerequisites 仅含无条件前置。混合的 AND/OR 另存完整原树。
        data["prerequisite_logic"] = prereqs.to_plain()
    if tech.get_first("starting_potential"):
        data["starting_potential"] = condition(tech.get_first("starting_potential"), local, gvars)
    if tech.get_first("weight_groups"):
        data["weight_groups"] = tech.get_first("weight_groups").values()
        data["mod_weight_if_group_picked"] = extract_modifiers(tech.get_first("mod_weight_if_group_picked"), local, gvars)
    if tech.get_first("levels"):
        data["levels"] = resolve_number(tech.get_first("levels"), local, gvars)
    return data


def triggered_modifiers(block: Block, key: str, local: dict, gvars: dict) -> list:
    # 脚本既有直接位于 triggered_modifier 下的修正，也有包在 modifier 中的写法。
    return [{
        "potential": condition(trigger.get_first("potential"), local, gvars),
        "modifiers": extract_modifiers(trigger.get_first("modifier", trigger), local, gvars),
    } for trigger in block.get_all(key) if isinstance(trigger, Block)]


def hull_parameters(game_dir: Path, hull: Block, local: dict, gvars: dict) -> dict:
    mods = extract_modifiers(hull.get_first("modifier"), local, gvars)
    params = {key: resolve_number(hull.get_first(key), local, gvars)
              for key in ("size_multiplier", "base_buildtime", "combat_disengage_chance")}
    params.update({
        "hull": resolve_number(hull.get_first("max_hitpoints"), local, gvars),
        "armor": mods.get("ship_armor_add", 0),
        "shield": mods.get("ship_shield_add", 0),
        "default_behavior": hull.get_first("default_behavior"),
        "upkeep": {},
    })
    resources = hull.get_first("resources")
    if not isinstance(resources, Block):
        return params
    cost = resources.get_first("cost")
    if isinstance(cost, Block):
        params["cost"] = extract_modifiers(cost, local, gvars)
        mult = resolve_number(cost.get_first("mult", 1), local, gvars)
        params["cost_multiplier"] = mult
        if isinstance(mult, (int, float)):
            params["base_build_cost"] = {k: v * mult for k, v in params["cost"].items()}
    if resources.get_first("logistics"):
        params["logistics"] = extract_modifiers(resources.get_first("logistics"), local, gvars)
    upkeep = resources.get_all("upkeep")
    for call in resources.get_all("inline_script"):
        if inline_name(call) == "grand_archive/space_fauna_upkeep":
            upkeep.extend(expand_inline(game_dir, call).get_all("upkeep"))
    for item in upkeep:
        amounts = extract_modifiers(item, local, gvars)
        if item.get_first("trigger"):
            params.setdefault("conditional_upkeep", []).append({
                "trigger": condition(item.get_first("trigger"), local, gvars), "resources": amounts,
            })
        else:
            params["upkeep"].update(amounts)
    return params


def add_section_costs(hulls: list, sections: list) -> None:
    """常规舰体仅在每槽各可选舰段同价时给出空舰总价，不包含装备。"""
    for hull in hulls:
        if "cost" in hull or not hull["sections"]:
            continue
        costs = {}
        for slot in hull["sections"]:
            choices = [s["cost"] for s in sections if s["ship_size"] == hull["id"] and s["fits_on_slot"] == slot]
            if not choices or not choices[0] or any(c != choices[0] for c in choices):
                break
            for resource, amount in choices[0].items():
                costs[resource] = costs.get(resource, 0) + amount
        else:
            hull["base_build_cost"] = costs
            hull["base_build_cost_source"] = "section_templates"


def _shortage(situation_id: str, situation: Block, local: dict, gvars: dict) -> dict:
    return {
        "id": situation_id,
        "initial_progress": resolve_number(situation.get_first("initial_progress"), local, gvars),
        "stages": [{
            "id": stage_id,
            "end": resolve_number(stage.get_first("end"), local, gvars),
            "modifiers": extract_modifiers(stage.get_first("modifier"), local, gvars),
            "triggered_modifiers": triggered_modifiers(stage, "triggered_modifier", local, gvars),
        } for stage_id, _, stage in situation.get_first("stages").pairs()],
    }


def _scalars(block: Block, local: dict, gvars: dict, prefixes: tuple = ("",)) -> dict:
    result = {}
    for key, _, value in block.pairs():
        if not key.startswith(prefixes):
            continue
        if isinstance(value, Block):
            if value.is_list():
                result[key] = [resolve_number(v, local, gvars) for v in value.values()]
        else:
            result[key] = resolve_number(value, local, gvars)
    return result


def extract_ship_behaviors(game_dir: Path, gvars: dict) -> dict:
    behaviors, sources = {}, []
    for path in sorted((game_dir / "common/ship_behaviors").glob("*.txt")):
        scripts, behavior_vars = read_script(path)
        for behavior in scripts.get_all("ship_behavior"):
            source = path.relative_to(game_dir).as_posix()
            if source not in sources:
                sources.append(source)
            params = _scalars(behavior, behavior_vars, gvars)
            name = params.pop("name")
            params.pop("desc", None)
            behaviors[name] = params
    return {"sources": sources, "behaviors": behaviors}


def extract_gameplay_defines(game_dir: Path, gvars: dict) -> dict:
    defines_file = "common/defines/00_defines.txt"
    values_file = "common/script_values/00_script_values.txt"
    resource_file = "common/strategic_resources/00_strategic_resources.txt"
    deficit_file = "common/situations/02_deficit_situations.txt"
    root, local = read_script(game_dir / defines_file)
    market = _scalars(root.get_first("NEconomy"), local, gvars, (
        "MARKET_", "INTERNAL_MARKET_", "PRICE_CHANGE_EQ_", "TRADE_AMOUNT_MULTIPLIER",
    ))
    # defines 记录相对基准价的百分比偏移，换算后的倍率与原值分开存放。
    limits = {key.lower(): (100 + market[f"MARKET_{key}_FLUCTUATION_FROM_BASE_PRICE"]) / 100
              for key in ("MIN", "MAX") if f"MARKET_{key}_FLUCTUATION_FROM_BASE_PRICE" in market}
    combat = _scalars(root.get_first("NCombat"), local, gvars)
    combat.update(_scalars(root.get_first("NShip"), local, gvars, (
        "SHIP_SPEED_SCALE", "SHIP_MAX_EVASION", "MAX_DAMAGE_SCALING", "STRIKE_CRAFT_COMBAT_REGEN",
        "SHIELD_RECHARGE_TICKS", "OUT_OF_COMBAT_", "SHIP_DAMAGE_FIRE_RATE_", "SHIP_DISENGAGE_",
        "SHIP_ARMOR_HARDENING", "SHIP_SHIELD_HARDENING",
    )))
    empire = _scalars(root.get_first("NGameplay"), local, gvars, ("EMPIRE_SIZE_",))
    values, value_vars = read_script(game_dir / values_file)
    edict_effect = values.get_first("edict_size_effect")
    resources, resource_vars = read_script(game_dir / resource_file)
    situations, situation_vars = read_script(game_dir / deficit_file)
    priced, shortages = {}, {}
    for rid, _, resource in resources.pairs():
        if not isinstance(resource, Block):
            continue
        if resource.get_first("market_amount") or resource.get_first("market_price"):
            price = _scalars(resource, resource_vars, gvars, ("market_", "tradable", "deficit_trade_conversion_mult"))
            if resource.get_first("tradable_in_market"):
                price["tradable_in_market"] = condition(resource.get_first("tradable_in_market"), resource_vars, gvars)
            if price.get("market_amount") and "market_price" in price:
                price["base_unit_price"] = price["market_price"] / price["market_amount"]
            priced[rid] = price
        if rid in {"energy", "minerals", "food", "consumer_goods", "alloys"}:
            sid = resource.get_first("deficit_situation")
            situation = situations.get_first(sid)
            if isinstance(situation, Block):
                shortages[rid] = _shortage(sid, situation, situation_vars, gvars)

    return {
        "market": {
            "sources": [defines_file, resource_file], "defines": market, "resources": priced,
            "price_multipliers": limits, "monthly_no_price_change_threshold": None,
        },
        "combat": {"sources": [defines_file], "defines": combat},
        "empire_size": {
            "sources": [defines_file, values_file], "defines": empire,
            "edict_size_effect": _scalars(edict_effect, value_vars, gvars) if edict_effect else None,
        },
        "shortages": {"sources": [resource_file, deficit_file], "resources": shortages},
        "ship_behaviors": extract_ship_behaviors(game_dir, gvars),
    }
