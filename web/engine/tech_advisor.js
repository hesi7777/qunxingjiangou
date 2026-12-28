// 浏览器调用 StellarisTechAdvisor.createTechAdvisor(DB.technologies)，Node 直接提供相同查询。
// ctx 为只读帝国快照。集合字段如 ethics、researched、scientistTraits、ascensionPerks 省略按空集。
// 内部用 null 表示未知，公开 status 和 evaluateCondition 与 conditions.js 的三态字符串一致。
// 外部情报可用 triggers 与 expressions 注入已确认的标量。
(function (root) {
  "use strict";
  const areas = {engineering:"工程", physics:"物理", society:"社会"};
  const stations = {starbase_starport:"星港", starbase_starhold:"星垒", starbase_starfortress:"星堡",
    starbase_citadel:"擎天堡", starbase_waystation_2:"二级驿站", starbase_waystation_3:"三级驿站"};
  const traits = {curator:"策展人", maniacal:"狂热", spark_of_genius:"天才火花", expertise_voidcraft:"宇航技术（虚空工艺）专长",
    expertise_psionics:"灵能专长", psionic:"灵能", chosen:"天选之人", shroudwalker:"虚境行者", fotd_scientist:"黑暗之惧科学家"};
  const ethicNames = {militarist:"军国", pacifist:"和平", spiritualist:"唯心", materialist:"唯物", egalitarian:"平等",
    authoritarian:"威权", xenophile:"亲外", xenophobe:"排外", gestalt_consciousness:"格式塔意识"};
  const traitName = id => {
    const key = id.replace(/^leader_trait_/, "").replace(/_[23]$/, "");
    return traits[key] || id;
  };
  const ethicName = id => id.replace(/^ethic_/, "").replace(/^fanatic_/, "狂热").replace(/^absolute_/, "绝对")
    .replace(/[a-z_]+$/, k => ethicNames[k] || k);
  const all = values => values.includes(false) ? false : values.includes(null) ? null : true;
  const any = values => values.includes(true) ? true : values.includes(null) ? null : false;
  const not = x => x === null ? null : !x;
  const statusOf = x => x === null ? "unknown" : String(x);
  const field = (nodes, key) => nodes.find(n => n.k === key)?.v;
  const list = x => x == null ? [] : typeof x === "string" ? [x] : Array.from(x);
  function compare(x, op, y) {
    if (x == null || y == null) return null;
    if (y === "yes" || y === "no") y = y === "yes";
    if (typeof x === "number") {
      y = Number(y);
      if (!Number.isFinite(y)) return null;
    }
    switch (op) {
      case "=": case "?=": case "==": return x === y;
      case "!=": return x !== y;
      case ">": return x > y;
      case "<": return x < y;
      case ">=": return x >= y;
      case "<=": return x <= y;
      default: return null;
    }
  }
  function groups(t) {
    const logic = t.prerequisite_logic || [];
    const required = new Set([...(t.prerequisites || []), ...logic.filter(n => !n.k).map(n => n.v)]);
    return [...Array.from(required, id => [id]), ...logic.filter(n => n.k === "OR").map(n => n.v)];
  }
  function context(c) {
    const sets = {
      has_technology:new Set(c.researched ?? c.researchedTechs ?? c.technologies ?? []),
      has_ethic:new Set(c.ethics), has_civic:new Set(c.civics), has_ascension_perk:new Set(c.ascensionPerks ?? c.perks),
      has_tradition:new Set([...list(c.traditions), ...Object.values(c.traditionNodes || {}).flat()]),
      has_councilor:new Set(c.councilors), has_relic:new Set(c.relics)
    };
    sets.has_valid_civic = sets.has_civic;
    for (const [key, items] of Object.entries({has_country_flag:c.countryFlags, has_global_flag:c.globalFlags,
      is_active_resolution:c.resolutions, has_modifier:c.modifiers, has_policy_flag:c.policyFlags, host_has_dlc:c.dlcs,
      has_megastructure:c.megastructures, has_crisis_level:c.crisisLevels})) {
      if (items != null) sets[key] = new Set(items);
    }
    const council = new Set([...list(c.councilTraits), ...list(c.scientistTraits),
      ...list(c.council).flatMap(leader => list(leader.traits))]);
    const hive = c.authority === "auth_hive_mind", machine = c.authority === "auth_machine_intelligence";
    const gestalt = c.gestalt ?? (hive || machine || sets.has_ethic.has("ethic_gestalt_consciousness"));
    if (gestalt) sets.has_ethic.add("ethic_gestalt_consciousness");
    const years = c.yearsPassed ?? (c.year == null ? null : c.year - (c.startYear ?? 2200));
    const values = {
      always:true, years_passed:years, days_passed:c.daysPassed, mid_game_years_passed:c.midGameYearsPassed,
      is_gestalt:gestalt, is_regular_empire:!gestalt, is_hive_empire:hive, is_machine_empire:machine,
      is_megacorp:c.authority === "auth_corporate", is_individual_machine:!gestalt && c.species === "MACHINE",
      is_hive_empire_with_machines:hive ? c.hasMachines : false,
      is_nomadic:c.nomadic ?? false, is_wilderness_empire:c.origin === "origin_wilderness",
      country_uses_bio_ships:c.bioShips ?? (c.shipCategory === "bio_ship"),
      is_country_type:c.countryType || "default", has_origin:c.origin || "", has_authority:c.authority || "",
      is_ai:c.isAI, has_federation:c.hasFederation ?? (c.federation == null ? null : !!c.federation),
      num_owned_planets:c.numOwnedPlanets ?? c.planets?.length, num_communications:c.communications,
      num_ascension_perk_slots:c.ascensionPerkSlots, has_shroud_dlc:c.hasShroudDlc, has_paragon_dlc:c.hasParagonDlc,
      has_any_megastructure_in_empire:c.hasMegastructure ?? (c.megastructures ? c.megastructures.length > 0 : null),
      is_galactic_community_member:c.communityMember, has_psionic_ascension:c.psionicAscension ??
        (sets.has_ascension_perk.has("ap_mind_over_matter") || sets.has_tradition.has("tradition_psionics"))
    };
    for (const base of Object.keys(ethicNames)) {
      values["is_" + base] = ["", "fanatic_", "absolute_"].some(level => sets.has_ethic.has("ethic_" + level + base));
      values["is_fanatic_" + base] = sets.has_ethic.has("ethic_fanatic_" + base);
    }
    const starbases = c.starbaseCounts ?? c.starbases;
    function stationCount(key) {
      if (Array.isArray(starbases)) return starbases.filter(s => (s.size || s) === key).length;
      if (starbases) return starbases[key] ?? 0;
      return null;
    }
    function check({k, op = "=", v}, scope) {
      const children = () => v.map(n => check(n, scope));
      switch (k) {
        case "AND": return all(children());
        case "OR": return any(children());
        case "NOT": return not(all(children()));
        case "NOR": return not(any(children()));
        case "NAND": return not(all(children()));
        case "calc_true_if": {
          const term = v.find(n => n.k === "amount");
          if (!term || ![">=", ">", "<", "<="].includes(term.op)) return null;
          const matches = v.filter(n => n !== term).map(n => check(n, scope));
          const min = compare(matches.filter(x => x === true).length, term.op, term.v);
          const max = compare(matches.filter(x => x !== false).length, term.op, term.v);
          return min === max ? min : null;
        }
      }
      // 作用域内只查询对应实体，禁止把本国科技误认成邻居或联邦成员的科技。
      if (scope) {
        if (k === "any_member") return some(scope.members, v);
        const fields = {has_technology:scope.researched, has_trait:scope.traits, has_deposit:scope.deposits,
          has_federation_perk:scope.perks, has_federation_law:scope.laws};
        if (fields[k] != null) return list(fields[k]).includes(v);
        const attrs = {is_planet_class:scope.planetClass, is_councilor:scope.isCouncilor, is_ruler:scope.isRuler,
          is_councilor_type:scope.councilorType, has_base_skill:scope.level, has_origin:scope.origin,
          is_psionic_species:scope.psionic, is_latent_psionic_species:scope.latentPsionic,
          has_psionic_species_trait:scope.hasPsionicTrait ?? (scope.psionic || scope.latentPsionic)};
        return compare(scope[k] ?? attrs[k], op, v);
      }
      if (k === "has_trait_in_council" || k === "has_tier1or2or3_in_council") {
        const id = field(v, "TRAIT");
        return council.has(id) || (k !== "has_trait_in_council" && (council.has(id + "_2") || council.has(id + "_3")));
      }
      if (k === "has_councilor") return sets.has_councilor.has(field(v, "COUNCILOR"));
      if (k === "count_starbase_sizes") {
        const n = v.find(x => x.k === "count");
        return n ? compare(stationCount(field(v, "starbase_size")), n.op, n.v) : null;
      }
      if (k === "any_neighbor_country" && c.neighborTechs != null) return some([{researched:c.neighborTechs}], v);
      if (k === "any_owned_pop_group" && !c.popGroups && v.length === 1) {
        const attr = {is_psionic_species:!!c.psionicPops, is_latent_psionic_species:!!c.latentPsionicPops,
          has_psionic_species_trait:!!(c.psionicPops || c.latentPsionicPops)}[v[0].k];
        return compare(attr, v[0].op, v[0].v);
      }
      if (k === "federation") return c.federation ? all(v.map(n => check(n, c.federation))) : null;
      if (k.startsWith("any_")) return some({any_owned_planet:c.planets, any_neighbor_country:c.neighbors,
        any_owned_leader:c.leaders, any_owned_pop_group:c.popGroups, any_country:c.countries,
        any_owned_species:c.speciesList, any_owned_nonprimary_starbase:c.nonprimaryStarbases}[k], v);
      if (sets[k]) return sets[k].has(v);
      if (Array.isArray(v)) return null;
      return compare(c.triggers?.[k] ?? c[k] ?? values[k], op, v);
    }
    function some(items, nodes) {
      return items == null ? null : any(items.map(item => all(nodes.map(n => check(n, item)))));
    }
    return {known:sets.has_technology, evaluate:nodes => all((nodes || []).map(n => check(n)))};
  }

  function createTechAdvisor(input) {
    const techs = input.technologies || input, index = new Map(techs.map(t => [t.id, t]));
    const name = id => index.get(id)?.name || id;
    const edges = new Map(techs.map(t => [t.id, groups(t)]));
    const children = new Map();
    for (const [id, groups] of edges) for (const parent of groups.flat()) {
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(id);
    }

    function snapshot(c) {
      const state = context(c), {known, evaluate} = state;
      if (c.includeStartTechs !== false) for (const t of techs) {
        if (t.start_tech && evaluate(t.potential) === true) known.add(t.id);
      }
      const counts = {};
      for (const id of known) {
        const t = index.get(id);
        if (!t) continue;
        const area = counts[t.area] ||= [0, 0, 0, 0, 0, 0];
        area[t.tier]++;
      }
      // 4.6.2 common/technology/tier/00_tier.txt。学科门槛与低阶回补权重分开。
      function inspect(t) {
        const area = counts[t.area] || [];
        const required = t.tier > 1 ? (c.tierThreshold ?? 6) : 0;
        const owned = area[t.tier - 1] || 0;
        const missing = edges.get(t.id).filter(group => !group.some(id => known.has(id)));
        const visible = evaluate(t.potential);
        const unknownRules = [], appliedRules = [], pendingRules = [];
        if (visible === null) unknownRules.push({kind:"potential", conditions:t.potential});
        let weight = t.weight ?? 0;
        for (const rule of t.weight_modifiers || []) {
          const status = evaluate(rule.conditions);
          const factor = rule.factor ?? rule.mult ?? c.expressions?.[rule.factor_expression];
          if (status !== true) {
            if (status === null) unknownRules.push(rule);
            if (factor > 1) pendingRules.push({...rule, factor, status:statusOf(status)});
            continue;
          }
          if (Number.isFinite(rule.add)) weight += rule.add;
          else if (Number.isFinite(factor)) weight *= factor;
          else { unknownRules.push(rule); continue; }
          appliedRules.push(rule);
        }
        const higher = t.tier >= 1 && t.tier <= 3 ? area[t.tier + 2] :
          t.tier === 4 ? c.repeatableCount : 0;
        const tierFactor = 1 + 0.2 * (higher || 0);
        weight = Math.max(0, weight * tierFactor);
        const researched = known.has(t.id);
        const drawable = !researched && !t.start_tech && visible !== false && !missing.length && owned >= required && weight > 0;
        const uncertain = visible === null || unknownRules.some(r => r.factor === 0 || r.factor === null);
        return {id:t.id, name:t.name, area:t.area, tier:t.tier, featureFlags:t.feature_flags || [], visible, researched, missing,
          tierGate:{required, owned, shortfall:Math.max(0, required - owned)}, tierFactor,
          baseWeight:t.weight, weight, effectiveWeight:drawable ? weight : 0, probability:0,
          drawable, status:statusOf(drawable && uncertain ? null : drawable), unknownRules, appliedRules, pendingRules};
      }
      return {known, inspect};
    }

    // weight 为假定已进池时的条件权重。effectiveWeight 与概率另扣除前置、可见性和阶级门槛。
    function computeTechDrawWeights(ctx = {}) {
      const {inspect} = snapshot(ctx);
      const rows = techs.map(inspect), pool = rows.filter(t => t.drawable);
      const totals = {engineering:0, physics:0, society:0}, byArea = {engineering:[], physics:[], society:[]};
      const unknownRules = [];
      for (const row of rows) {
        if (row.unknownRules.length) unknownRules.push({id:row.id, rules:row.unknownRules});
        if (!row.drawable) continue;
        totals[row.area] += row.effectiveWeight;
        byArea[row.area].push(row);
      }
      for (const row of pool) row.probability = row.effectiveWeight / totals[row.area];
      return {rows, pool, byArea, byId:Object.fromEntries(rows.map(row => [row.id, row])), totals, unknownRules};
    }
    const getDrawablePool = (ctx = {}) => computeTechDrawWeights(ctx).pool;

    function explain(node) {
      const {k, v, op} = node;
      switch (k) {
        case "OR": return "（" + describe(v, "或") + "）";
        case "AND": return "（" + describe(v) + "）";
        case "NOR": return "均未满足（" + describe(v, "、") + "）";
        case "NOT": return "尚未满足（" + describe(v) + "）";
        case "years_passed": return "开局年数 " + op + " " + v;
        case "has_technology": return "研究" + name(v);
        case "has_ethic": return "采用" + ethicName(v) + "思潮";
        case "has_trait_in_council":
        case "has_tier1or2or3_in_council": return "任命具备" + traitName(field(v, "TRAIT")) + "特质的理事";
        case "has_trait": return "具备" + traitName(v) + "特质";
        case "has_councilor": return "任命" + (field(v, "COUNCILOR") === "councilor_shroudwalker_teacher" ? "虚境行者导师" : field(v, "COUNCILOR"));
        case "count_starbase_sizes": {
          const size = field(v, "starbase_size"), count = v.find(n => n.k === "count");
          return "建成" + (count.op === ">=" ? "至少" : count.op) + count.v + "座" + (stations[size] || size) + "（" + size + "）";
        }
        case "any_neighbor_country": return "相邻帝国已" + describe(v);
        case "has_federation": return "加入联邦";
        case "federation": return "联邦" + describe(v);
        case "has_federation_perk": return "解锁" + (v === "rare_tech_boost" ? "稀有科技加成" : v);
        case "any_member": return "至少一名成员已" + describe(v);
        case "has_origin": return "采用" + (v === "origin_shattered_ring" ? "破碎之环" : v) + "起源";
        case "has_tradition": return "采纳" + (v === "tr_supremacy_adopt" ? "至高传统" : v);
        case "has_ascension_perk": return "选择飞升 " + (v === "ap_mind_over_matter" ? "心胜于物" : v);
        case "has_valid_civic": case "has_civic": return "启用国民理念 " + v;
        case "has_any_megastructure_in_empire": return "在境内拥有巨型结构";
        case "any_owned_planet": return "拥有行星满足" + describe(v);
        case "is_planet_class": return v === "pc_habitat" ? "轨道居住站" : v;
        case "num_owned_planets": return "殖民地数量 " + op + " " + v;
        case "any_owned_pop_group": return "拥有" + describe(v) + "人口";
        case "is_psionic_species": return "灵能";
        case "is_latent_psionic_species": return "潜在灵能";
        case "has_psionic_species_trait": return "含灵能特质的";
        case "any_owned_leader": return "招募领袖满足" + describe(v);
        case "is_nomadic": return v === "yes" ? "采用游牧模式" : "非游牧";
        case "country_uses_bio_ships": return v === "yes" ? "使用生物舰船" : "使用常规舰船";
        case "is_gestalt": return v === "yes" ? "格式塔帝国" : "非格式塔帝国";
        case "has_country_flag": return "获得国家标记 " + v;
        case "has_relic": return "获得遗珍 " + v;
        default:
          if (k.startsWith("is_") && ethicNames[k.slice(3)]) return (v === "no" ? "非" : "") + ethicNames[k.slice(3)] + "思潮";
          return Array.isArray(v) ? "满足 " + k + "（" + describe(v) + "）" : "满足 " + k + " " + op + " " + v;
      }
    }
    function describe(nodes, joiner = "且") {
      return [...new Set(nodes.map(explain))].join(joiner);
    }

    // 枚举 OR 的完整依赖闭包，再合并重复前置，避免逐个取最短分支导致共享前置计费两次。
    function paths(ids, byId) {
      const memo = new Map(), branches = [], visiting = new Set();
      function join(left, right) {
        const unique = new Map();
        for (const a of left) for (const b of right) {
          const sequence = [...new Set([...a, ...b])];
          unique.set(sequence.slice().sort().join("|"), sequence);
        }
        return [...unique.values()];
      }
      function walk(id) {
        if (!byId[id]) throw new RangeError("未知科技 " + id);
        if (byId[id].researched) return [[]];
        if (memo.has(id)) return memo.get(id);
        if (visiting.has(id)) throw new RangeError("科技前置形成循环 " + id);
        visiting.add(id);
        let plans = [[]];
        for (const group of edges.get(id)) {
          const alternatives = group.map(option => ({id:option, paths:walk(option)}));
          if (group.length > 1) branches.push({forTech:id, options:group.slice(), alternatives});
          plans = join(plans, alternatives.flatMap(alt => alt.paths));
        }
        visiting.delete(id);
        const result = plans.map(p => [...p, id]);
        memo.set(id, result);
        return result;
      }
      const plans = ids.reduce((a, id) => join(a, walk(id)), [[]]);
      const impossible = path => path.filter(id => byId[id].visible === false).length;
      plans.sort((a,b) => impossible(a) - impossible(b) || a.length - b.length);
      const path = plans[0];
      return {path, prerequisiteChain:path.filter(id => !ids.includes(id)), orBranches:branches,
        blockedPath:path.filter(id => byId[id].visible === false),
        tierGaps:path.filter(id => byId[id].tierGate.shortfall).map(id => ({id, area:byId[id].area, tier:byId[id].tier - 1,
          ...byId[id].tierGate}))};
    }

    // 只把会引入同学科非目标分支的可抽科技视为风险。区分立即净增和有待跨阶的后续风险。
    function pollution(ctx, result, path, targets) {
      const protectedIds = new Set([...targets, ...path, ...list(ctx.priorityTechs)]);
      const relevant = new Set([...protectedIds].map(id => result.byId[id]?.area));
      const warnings = [], known = result.rows.filter(r => r.researched).map(r => r.id);
      for (const row of result.pool) {
        if (!relevant.has(row.area) || protectedIds.has(row.id) || !children.has(row.id)) continue;
        const after = snapshot({...ctx, researched:[...known, row.id]});
        const next = children.get(row.id).filter(id => !protectedIds.has(id) && result.byId[id].area === row.area &&
            !result.byId[id].drawable && !result.byId[id].researched)
          .map(id => after.inspect(index.get(id)))
          .filter(r => r.visible !== false && r.weight > 0 && !r.missing.length && !index.get(r.id).start_tech);
        const added = next.filter(r => r.drawable);
        const delta = added.reduce((sum, t) => sum + t.weight, 0) - row.weight;
        const future = next.reduce((sum, t) => sum + t.weight, 0) - row.weight;
        if (delta <= 0 && (next.length < 2 || future <= 0)) continue;
        const immediate = delta > 0, risks = immediate ? added : next;
        const when = immediate ? "当前" : "跨阶后可能";
        const netWeight = immediate ? delta : future;
        warnings.push({id:row.id, area:row.area, immediate, netWeight, unlocks:risks.map(r => r.id),
          message:"建议暂缓研发" + row.name + "，" + when + "引入" + risks.map(r => r.name).join("、") +
            "，按已知规则估计" + areas[row.area] + "卡池权重净增 " + Number(netWeight.toFixed(2))});
      }
      return warnings.sort((a,b) => Number(b.immediate) - Number(a.immediate) || b.netWeight - a.netWeight);
    }

    function analyzeTechTarget(target, ctx = {}) {
      const ids = typeof target === "string" ? [target] : list(target);
      if (!ids.length) throw new RangeError("请指定目标科技");
      const result = computeTechDrawWeights(ctx), {byId} = result;
      const route = paths(ids, byId);
      const diagnostics = [], boostActions = [];
      for (const id of ids) {
        const t = index.get(id), row = byId[id], prefix = t.name + "　";
        if (row.researched) { diagnostics.push(prefix + "已研究"); continue; }
        if (row.visible === false) diagnostics.push(prefix + "不可见，需要" + describe(t.potential));
        if (row.visible === null) diagnostics.push(prefix + "可见性待确认，暂不拦截");
        if (row.missing.length) diagnostics.push(prefix + "缺少前置 " +
          row.missing.map(g => g.map(name).join(" 或 ")).join("、"));
        if (row.tierGate.shortfall) diagnostics.push(prefix + areas[t.area] + "学科还需研究 " + row.tierGate.shortfall +
          " 项 " + (t.tier - 1) + " 阶科技");
        for (const rule of row.appliedRules) {
          const factor = rule.factor ?? rule.mult ?? ctx.expressions?.[rule.factor_expression];
          if (!(factor < 1)) continue;
          const years = rule.conditions.find(n => n.k === "NOT" && n.v.length === 1 && n.v[0].k === "years_passed")?.v[0];
          if (years) diagnostics.push(prefix + "年份惩罚 ×" + factor + "，解除条件为" + explain(years));
          else diagnostics.push(prefix + (factor === 0 ? "权重归零" : "权重 ×" + factor) +
            (rule.conditions.length ? "，触发条件为" + describe(rule.conditions) : "（基础倍率）"));
        }
        if (!row.weight && !row.appliedRules.some(r => r.factor === 0)) diagnostics.push(prefix + "当前无常规抽取权重");
        for (const rule of row.pendingRules) {
          boostActions.push(prefix + (rule.status === "unknown" ? "待核实，" : "") + describe(rule.conditions) + "时权重 ×" + rule.factor);
        }
      }
      for (const id of route.blockedPath) if (!ids.includes(id)) diagnostics.push("前置科技" + name(id) + "在当前帝国不可见");
      return {...byId[ids.at(-1)], ...route, targets:ids.map(id => byId[id]), diagnostics, boostActions,
        pollutionWarnings:pollution(ctx, result, route.path, ids)};
    }
    function evaluateCondition(node, ctx = {}) {
      return statusOf(context(ctx).evaluate(Array.isArray(node) ? node : [node]));
    }
    return {getDrawablePool, computeTechDrawWeights, analyzeTechTarget, evaluateCondition};
  }

  const api = {createTechAdvisor};
  if (typeof module === "object" && module.exports) {
    module.exports = {...api, ...createTechAdvisor(require("../data/technologies.json"))};
  } else root.StellarisTechAdvisor = api;
})(globalThis);
