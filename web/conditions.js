// ================= Clausewitz 条件 AST 实时校验器 =================
// 对 civics / origins / authorities / traditions / ascension_perks 的 potential & possible 进行求值
const IGNORED_META_KEYS = new Set([
  "text",
  "fail_text",
  "show_if_met",
  "show_at_empire_creation",
  "show_if_trigger_false",
  "show_trigger_if_true",
  "country_trigger",
]);

// 未建模触发器 → 面向玩家的可读说明（用于结算面板「未校验条件」提示，不影响合法性判定）
const UNKNOWN_TRIGGER_LABELS = {
  value: "作用域取值",
  preferred_planet_class: "母星偏好类型",
  has_technology: "科技前置",
  has_country_flag: "事件/进度旗标",
  num_ascension_perks: "已选飞升数量",
  num_tradition_categories: "空闲传统树数量",
  if: "条件分支(if)",
  limit: "条件分支(limit)",
  else: "条件分支(else)",
  else_if: "条件分支(else_if)",
  always: "恒定条件",
  is_country_type: "国家类型",
  has_active_tenet: "联邦信条",
  owner_species: "所属物种特质",
  country_has_situation: "进行中的局势",
  any_situation: "局势条件",
  is_situation_type: "局势类型",
  is_cyborg_empire: "义体帝国判定",
  is_synthetic_empire: "合成帝国判定",
  is_galvanic_empire: "雷电帝国判定",
  is_void_dweller_empire: "虚空居者判定",
  is_environmental_architects_empire: "环境建筑师判定",
  is_lithoid_devouring_swarm: "石质噬杀蜂群判定",
  is_criminal_syndicate: "犯罪集团判定",
  is_ideology_custodian: "意识形态监管人判定",
  has_galactic_emperor: "星海皇帝判定",
  is_fanatic: "狂热思潮判定",
  ideology: "意识形态",
  exists: "存在性检查",
  is_same_species: "同物种判定",
  is_unfriendly: "敌对关系判定",
  any_relation: "外交关系条件",
  has_communications: "通讯条件",
  any_owned_pop_group: "人口群体条件",
  has_infernals: "炼狱物种 DLC 判定",
  has_aquatics: "水生种族 DLC 判定",
  has_necroids: "死灵种族 DLC 判定",
};

// 独立引擎通过 ctx 提供已解析的物种、母星和传统。网页继续使用原有查询函数。
function conditionTraits(ctx) {
  return ctx.conditionTraits ?? (typeof getAllSpeciesTraitIds === "function" ? getAllSpeciesTraitIds(ctx) : ctx.traits || []);
}
function conditionLabel(scope, id) {
  return typeof lookupName === "function" ? lookupName(scope, id) : id;
}

function buildEvalHelpers(ctx) {
  const civics = ctx.civics || [];
  const ethics = ctx.ethics || [];
  const perks = ctx.ascensionPerks || [];
  const trads = ctx.traditions || [];
  const origin = ctx.origin || "";
  const auth = ctx.authority || "";

  const isGestalt = auth === "auth_hive_mind" || auth === "auth_machine_intelligence";
  const isHive = auth === "auth_hive_mind";
  const isMachine = auth === "auth_machine_intelligence";
  const isCorp = auth === "auth_corporate";
  const isHomicidal = civics.some((c) =>
    ["civic_fanatic_purifiers", "civic_hive_devouring_swarm", "civic_machine_terminator"].includes(c)
  );
  const hasEthicBase = (base) =>
    ethics.some((e) => e === `ethic_${base}` || e === `ethic_fanatic_${base}` || e === `ethic_absolute_${base}`);
  const hasPsionic =
    perks.includes("ap_mind_over_matter") ||
    trads.includes("tradition_psionics_shroud") ||
    trads.includes("tradition_psionics") ||
    ["origin_shroudwalker_apprentice", "origin_shroud_forged"].includes(origin);
  const hasCybernetic =
    perks.some((p) =>
      ["ap_the_flesh_is_weak", "ap_organo_machine_interfacing", "ap_organo_machine_interfacing_assimilator"].includes(p)
    ) ||
    trads.some((t) => t.startsWith("tradition_cybernetics")) ||
    ["origin_cybernetic_creed", "origin_unplugged"].includes(origin) ||
    civics.includes("civic_augmentation_bazaars");
  const hasGenetic =
    perks.includes("ap_engineered_evolution") ||
    trads.some((t) => ["tradition_genetics", "tradition_purity", "tradition_cloning", "tradition_mutation"].includes(t));
  const hasSynthetic =
    perks.some((p) => ["ap_synthetic_evolution", "ap_synthetic_age"].includes(p)) ||
    trads.some((t) =>
      ["tradition_synthetics", "tradition_modularity", "tradition_nanotech", "tradition_virtuality"].includes(t)
    );
  const isPlayerCrisis = perks.some((p) =>
    ["ap_become_the_crisis", "ap_cosmogenesis", "ap_behemoths", "ap_galactic_hyperthermia"].includes(p)
  );
  const hasDefender = perks.some((p) => p.startsWith("ap_defender_of_the_galaxy"));

  const hasSubTradition = (trId) => {
    for (const cid of trads) {
      const cat = (ctx.conditionTrees ?? (typeof DB === "undefined" ? [] : DB.traditions)).find((x) => x.id === cid);
      if (!cat) continue;
      if (cat.adopt?.id === trId) return true;
      const learned = ctx.traditionNodes?.[cid];
      const has = s => !learned || learned.includes(s.id);
      if (cat.finish?.id === trId && cat.traditions?.every(has)) return true;
      if (cat.traditions?.some((s) => s.id === trId && has(s))) return true;
    }
    return false;
  };

  return {
    isGestalt,
    isHive,
    isMachine,
    isCorp,
    isHomicidal,
    hasEthicBase,
    hasPsionic,
    hasCybernetic,
    hasGenetic,
    hasSynthetic,
    isPlayerCrisis,
    hasDefender,
    hasSubTradition,
  };
}

const BOOL_TRIGGERS = {
  is_gestalt: (h) => [h.isGestalt, "格式塔意识"],
  is_hive_empire: (h) => [h.isHive, "蜂巢思维"],
  is_machine_empire: (h) => [h.isMachine, "机械智能"],
  is_worker_coop_empire: (_, c) => [c.civics?.includes("civic_worker_coop") || false, "工人合作社"],
  is_warmongers_empire: (_, c) => [c.civics?.some(id=>id==="civic_warmongers" || id==="civic_warmongers_corporate") || false, "战争贩子或战争董事会"],
  is_regular_empire: (h) => [!h.isGestalt, "常规帝国（非格式塔）"],
  is_megacorp: (h) => [h.isCorp, "企业政府"],
  is_homicidal: (h) => [h.isHomicidal, "灭绝型帝国"],
  is_natural_design_empire: (_, c) => [(c.civics || []).includes("civic_natural_design"), "自然设计"],
  is_chosen_empire: (_, c) => [(c.civics || []).some((x) => x.includes("chosen")), "天选理念"],
  is_entropy_drinkers_empire: (_, c) => [(c.civics || []).some((x) => x.includes("entropy_drinkers")), "熵能吞噬者"],
  is_spiritualist: (h) => [h.hasEthicBase("spiritualist"), "唯心主义"],
  is_materialist: (h) => [h.hasEthicBase("materialist"), "唯物主义"],
  is_authoritarian: (h) => [h.hasEthicBase("authoritarian"), "威权主义"],
  is_egalitarian: (h) => [h.hasEthicBase("egalitarian"), "平等主义"],
  is_militarist: (h) => [h.hasEthicBase("militarist"), "军国主义"],
  is_pacifist: (h) => [h.hasEthicBase("pacifist"), "和平主义"],
  is_xenophobe: (h) => [h.hasEthicBase("xenophobe"), "排外主义"],
  is_xenophile: (h) => [h.hasEthicBase("xenophile"), "亲外主义"],
  is_fanatic_xenophobe: (_, c) => [
    (c.ethics || []).some((e) => e === "ethic_fanatic_xenophobe" || e === "ethic_absolute_xenophobe"),
    "极端排外主义",
  ],
  has_psionic_ascension: (h) => [h.hasPsionic, "灵能飞升"],
  has_cybernetic_ascension: (h) => [h.hasCybernetic, "义体飞升"],
  has_genetic_ascension: (h) => [h.hasGenetic, "基因飞升"],
  has_synthetic_ascension: (h) => [h.hasSynthetic, "合成飞升"],
  has_purity_ascension: (_, c) => [(c.traditions || []).includes("tradition_purity"), "纯净传统"],
  has_cloning_ascension: (_, c) => [(c.traditions || []).includes("tradition_cloning"), "克隆传统"],
  has_mutation_ascension: (_, c) => [(c.traditions || []).includes("tradition_mutation"), "变异传统"],
  is_player_crisis: (h) => [h.isPlayerCrisis, "天灾路线"],
  has_defender_of_the_galaxy_ap: (h) => [h.hasDefender, "星河卫士"],
  is_individual_machine: (h, c) => [!h.isGestalt && c.species === "MACHINE", "个体智械"],
  is_mechanical_empire: (h, c) => [(!h.isGestalt && c.species === "MACHINE") || h.hasSynthetic, "机械/合成帝国"],
  is_lithoid: (_, c) => [c.species === "LITHOID", "岩石物种"],
  is_lithoid_empire: (_, c) => [c.species === "LITHOID", "岩石物种"],
  country_uses_bio_ships: (_, c) => [c.shipCategory === "bio_ship", "生物舰船模组"],
  has_ambition: (_, c) => [
    (c.ascensionPerks || []).some((p) =>
      [
        "ap_defender_of_the_galaxy_nomads",
        "ap_become_the_crisis",
        "ap_cosmogenesis",
        "ap_behemoths",
        "ap_galactic_hyperthermia",
        "ap_force_of_will",
      ].includes(p)
    ),
    "野心/天灾飞升",
  ],
  is_megacity_architects_empire: (_, c) => [
    (c.civics || []).some((x) => x.startsWith("civic_megacity_architects")),
    "巨型城市建筑师",
  ],
  is_nomadic: (_, c) => [["origin_default_nomads", "origin_forever_cruise"].includes(c.origin), "游牧帝国"],
  is_wilderness_empire: (_, c) => [c.origin === "origin_wilderness", "荒野起源"],
  is_subject: () => [false, "附庸国"],
  is_galactic_custodian: () => [false, "星海监管人"],
  is_galactic_emperor: () => [false, "星海皇帝"],
  has_aquatic_trait: (_, c) => {
    const all = conditionTraits(c);
    return [all.includes("trait_aquatic") || all.includes("trait_robot_aquatic"), "水生特质"];
  },
  is_infernal_empire: (_, c) => [c.speciesClass === "INF", "嗜热者种族"],
  is_plantoid: (_, c) => [c.speciesClass === "PLANT" || c.speciesClass === "FUN", "植物/真菌种族"],
};

function evalConditionTri(node, ctx, scope = null, helpers = null) {
  if (!Array.isArray(node)) return { status: "unknown", reasons: [], unknowns: [] };
  const h = helpers || buildEvalHelpers(ctx);
  const reasons = [];
  const unknowns = [];
  let hasFalse = false;
  let hasTrue = false;
  let hasUnknown = false;

  for (const item of node) {
    if (!item || !item.k || IGNORED_META_KEYS.has(item.k)) continue;
    const k = item.k;
    const v = item.v;
    let status = "unknown";
    let itemReasons = [];
    let itemUnknowns = [];

    if (
      k === "authority" ||
      k === "ethics" ||
      k === "ethic" ||
      k === "origin" ||
      k === "civics" ||
      k === "species_archetype" ||
      k === "species_class" ||
      k === "traits" ||
      k === "graphical_culture" ||
      k === "preferred_planet_class"
    ) {
      const sub = evalConditionTri(v, ctx, k === "ethic" ? "ethics" : k, h);
      status = sub.status;
      itemReasons = sub.reasons;
      itemUnknowns = sub.unknowns;
    } else if (k === "custom_tooltip" && Array.isArray(v)) {
      const sub = evalConditionTri(v, ctx, scope, h);
      status = sub.status;
      itemReasons = sub.reasons;
      itemUnknowns = sub.unknowns;
    } else if (k === "OR") {
      const subs = Array.isArray(v) ? v.filter((x) => x && x.k && !IGNORED_META_KEYS.has(x.k)) : [];
      if (subs.length === 0) continue;
      const results = subs.map((x) => evalConditionTri([x], ctx, scope, h));
      if (results.some((r) => r.status === "true")) {
        status = "true";
      } else if (results.some((r) => r.status === "unknown")) {
        status = "unknown";
        itemUnknowns = results.filter((r) => r.status === "unknown").flatMap((r) => r.unknowns);
      } else {
        status = "false";
        itemReasons = [describeMismatch(scope, "OR", subs, ctx, h)];
      }
    } else if (k === "NOR" || k === "NOT") {
      const subs = Array.isArray(v) ? v.filter((x) => x && x.k && !IGNORED_META_KEYS.has(x.k)) : [];
      if (subs.length === 0) continue;
      const results = subs.map((x) => evalConditionTri([x], ctx, scope, h));
      const trueSubs = subs.filter((_, i) => results[i].status === "true");
      if (trueSubs.length > 0) {
        status = "false";
        // 只列真正命中（为 true）的子项，避免"选 1 个却列出全部互斥项"
        itemReasons = [describeMismatch(scope, "NOT", trueSubs, ctx, h)];
      } else if (results.some((r) => r.status === "unknown")) {
        status = "unknown";
        itemUnknowns = results.filter((r) => r.status === "unknown").flatMap((r) => r.unknowns);
      } else {
        status = "true";
      }
    } else if (k === "AND") {
      const sub = evalConditionTri(v, ctx, scope, h);
      status = sub.status;
      itemReasons = sub.reasons;
      itemUnknowns = sub.unknowns;
    } else if (k === "value") {
      const hit = matchScopeValue(scope, v, ctx);
      // 未知作用域不判真也不判假：保持 unknown，避免假阳性/假阴性拦截
      if (hit === null) {
        status = "unknown";
        itemUnknowns = ["value"];
      } else {
        status = hit ? "true" : "false";
        if (!hit) itemReasons = [`需要 ${conditionLabel(scope, v)}`];
      }
    } else if (k === "has_ethic" && typeof v === "string") {
      const hit = (ctx.ethics || []).includes(v);
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要 ${conditionLabel("ethics", v)}`];
    } else if ((k === "has_civic" || k === "has_valid_civic") && typeof v === "string") {
      const hit = (ctx.civics || []).includes(v);
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要 ${conditionLabel("civics", v)}`];
    } else if (k === "has_origin" && typeof v === "string") {
      const hit = ctx.origin === v;
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要 ${conditionLabel("origin", v)}`];
    } else if (k === "always" && (v === "yes" || v === "no")) {
      status = v === "yes" ? "true" : "false";
      if (status === "false") itemReasons = ["条件恒为否"];
    } else if (k === "has_technology" && typeof v === "string" && ctx.knownTech) {
      status = ctx.knownTech.has(v) ? "true" : "false";
      if (status === "false") itemReasons = ["需要科技 " + conditionLabel("tech", v)];
    } else if (k === "is_at_war" && typeof ctx.atWar === "boolean" && (v === "yes" || v === "no")) {
      status = ctx.atWar === (v === "yes") ? "true" : "false";
      if (status === "false") itemReasons = [ctx.atWar ? "需要和平" : "需要交战"];
    } else if (k === "has_ascension_perk" && typeof v === "string") {
      const hit = (ctx.ascensionPerks || []).includes(v);
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要 ${conditionLabel("perk", v)}`];
    } else if (k === "has_tradition" && typeof v === "string") {
      const hit = h.hasSubTradition(v);
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要传统项 ${v}`];
    } else if (k === "is_species_class" && typeof v === "string") {
      const hit = ctx.speciesClass === v;
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要 ${conditionLabel("species_class", v)}`];
    } else if (k === "has_trait" && typeof v === "string") {
      const hit = conditionTraits(ctx).includes(v);
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要特质【${conditionLabel("trait", v)}】`];
    } else if (k === "is_country_type" && typeof v === "string") {
      if (v === "default") status = "true";
      else if (v === "awakened_fallen_empire" || v === "fallen_empire") {
        status = "false";
        itemReasons = ["仅限堕落/觉醒帝国"];
      } else {
        status = "unknown";
        itemUnknowns = [k];
      }
    } else if (k === "num_ascension_perks") {
      const curPerks = typeof ctx._perkSlotIndex === "number" ? ctx._perkSlotIndex : (ctx.ascensionPerks || []).length;
      const targetNum = Number(v);
      if (Number.isFinite(targetNum)) {
        const op = item.op || "=";
        const hit = op === ">" ? curPerks > targetNum
          : op === ">=" ? curPerks >= targetNum
          : op === "<" ? curPerks < targetNum
          : op === "<=" ? curPerks <= targetNum
          : curPerks === targetNum;
        status = hit ? "true" : "false";
        if (!hit) itemReasons = [`当前前置飞升数 ${curPerks} 不满足 ${op} ${targetNum}`];
      } else {
        status = "unknown";
        itemUnknowns = [k];
      }
    } else if (k === "num_tradition_categories") {
      if (item.op === "<" && String(v).includes("max_tradition_trees")) {
        status = "true";
      } else {
        status = "unknown";
        itemUnknowns = [k];
      }
    } else if (k in BOOL_TRIGGERS && (v === "yes" || v === "no")) {
      const [actual, label] = BOOL_TRIGGERS[k](h, ctx);
      const expected = v === "yes";
      status = actual === expected ? "true" : "false";
      if (status === "false") {
        itemReasons = [expected ? `需要 ${label}` : `不可为 ${label}`];
      }
    } else if ((k.endsWith("_dlc") || k === "host_has_dlc" || k === "has_nemesis") && (v === "yes" || v === "no")) {
      // 默认按全 DLC 静态构筑环境评估
      const owned = !ctx.disabledDlc?.includes(k);
      status = (v === "yes") === owned ? "true" : "false";
      if (status === "false") itemReasons = [owned ? "仅限无对应 DLC 环境" : "未启用 " + k];
    } else {
      status = "unknown";
      itemUnknowns = [k];
    }

    if (status === "false") {
      hasFalse = true;
      reasons.push(...itemReasons);
    } else if (status === "true") {
      hasTrue = true;
    } else {
      hasUnknown = true;
      unknowns.push(...itemUnknowns);
    }
  }

  return {
    status: hasFalse ? "false" : hasTrue && !hasUnknown ? "true" : "unknown",
    reasons: [...new Set(reasons)],
    unknowns: [...new Set(unknowns)],
  };
}

function evalConditionNode(node, ctx, scope = null, helpers = null) {
  const res = evalConditionTri(node, ctx, scope, helpers);
  return { ok: res.status !== "false", reasons: res.reasons, unknowns: res.unknowns };
}

function matchScopeValue(scope, target, ctx) {
  if (scope === "authority") return ctx.authority === target;
  if (scope === "origin") return ctx.origin === target;
  if (scope === "ethics") return ctx.ethics.includes(target);
  if (scope === "civics") return ctx.civics.includes(target);
  if (scope === "species_archetype") {
    if (target === "MACHINE") return ctx.species === "MACHINE" || ctx.authority === "auth_machine_intelligence";
    return ctx.species === target;
  }
  if (scope === "species_class") return ctx.speciesClass === target;
  if (scope === "traits") return conditionTraits(ctx).includes(target);
  if (scope === "preferred_planet_class") return (ctx.planetClass ?? (typeof getCurrentPlanetClass === "function" ? getCurrentPlanetClass(ctx) : "")) === target;
  if (scope === "graphical_culture") {
    if (target === "biogenesis_01" || target === "biogenesis_02") return ctx.shipCategory === "bio_ship";
    return null; // 未建模的图形文化：交给三态求值器判为 unknown
  }
  return null; // 未知作用域不默认放行，避免 value 触发器假阳性
}

function describeMismatch(scope, mode, subs, ctx, helpers = null) {
  const h = helpers || buildEvalHelpers(ctx);
  const vals = [];
  const collect = (list, sc) => {
    for (const x of list) {
      if (!x || !x.k) continue;
      if (x.k === "value") vals.push(conditionLabel(sc, x.v));
      else if (x.k === "has_ascension_perk") vals.push(conditionLabel("perk", x.v));
      else if (x.k === "has_civic" || x.k === "has_valid_civic") vals.push(conditionLabel("civics", x.v));
      else if (x.k === "has_origin") vals.push(conditionLabel("origin", x.v));
      else if (x.k === "has_ethic") vals.push(conditionLabel("ethics", x.v));
      else if (x.k === "has_tradition") vals.push(conditionLabel("tradition", x.v));
      else if (x.k === "is_species_class") vals.push(conditionLabel("species_class", x.v));
      else if (x.k === "has_trait") vals.push(conditionLabel("trait", x.v));
      else if (x.k === "species_archetype" || x.k === "origin" || x.k === "ethics" || x.k === "civics" || x.k === "authority") {
        if (Array.isArray(x.v)) collect(x.v, x.k === "ethic" ? "ethics" : x.k);
      } else if ((x.k === "OR" || x.k === "AND" || x.k === "NOT" || x.k === "NOR") && Array.isArray(x.v)) {
        collect(x.v, sc);
      } else if (x.k in BOOL_TRIGGERS) vals.push(BOOL_TRIGGERS[x.k](h, ctx)[1]);
    }
  };
  collect(subs, scope);
  const uniq = [...new Set(vals.filter(Boolean))];
  if (!uniq.length) return mode === "NOT" ? "与当前构筑冲突" : "不满足前置条件";
  if (mode === "NOT") return `冲突：不可与 ${uniq.slice(0, 3).join(" / ")} 共存`;
  return `需要：${uniq.slice(0, 3).join(" 或 ")}`;
}

if (typeof module !== "undefined" && module.exports) module.exports = {evalConditionTri};
