// ================= 流派强度四维诊断 =================
function sumMods(totalMods, keys) {
  // 将固定舰容换算为相对 50 点基准的比例，避免固定点数压倒百分比。
  return keys.reduce((acc, key) => acc + (totalMods[key] || 0) / (key === "country_naval_cap_add" ? 50 : 1), 0);
}

// ===== 4.6「北冕座」社区定性评级口径 =====
// 截至 4.6，社区（Gamer Of Passion / EarlyGuides / Tierversus / NTGame）全部采用 S/A/B/C/D
// 定性分档，不公开加权算式；B站 2.2 的分期权重公式已过时（55 年银河市场节点在 4.x 不存在）。
// 沿用 2.7 榜至今成立的方法论约束：蜂群/智械/巨企/有机体必须分政体比较，不跨组评级。
// 判据来自公开 4.6 榜单：能否独立撑起玩法 / 是否可替换 / 锁定条件 / DLC 门槛。
const CIVIC_TIER_46 = {
  S: ["civic_catalytic_processing", "civic_merchant_guilds", "civic_memorialist"],
  A: ["civic_technocracy", "civic_meritocracy", "civic_exalted_priesthood", "civic_death_cult",
      "civic_functional_architecture", "civic_byzantine_bureaucracy", "civic_beastmasters", "civic_parliamentary_system"],
};
const ORIGIN_TIER_46 = {
  S: ["origin_toxic_knights", "origin_void_dwellers", "origin_necrophage"],
  A: ["origin_default", "origin_clone_army", "origin_shattered_ring"],
};
const PERK_TIER_46 = {
  S: ["ap_mind_over_matter", "ap_engineered_evolution", "ap_the_flesh_is_weak", "ap_synthetic_age"],
};
// 格式塔专用档位（2.7 榜分政体约束至今成立）：用各自的尺子，避免有机体尺子误判
const GESTALT_TIER_46 = {
  智械: {
    S: ["civic_machine_servitor", "civic_machine_assimilator", "civic_machine_maintenance_protocols"],
    A: ["civic_machine_builder", "civic_machine_ota_updates", "civic_machine_replication", "civic_machine_rockbreakers", "civic_machine_introspective"],
  },
  蜂群: {
    S: ["civic_hive_devouring_swarm", "civic_hive_ascetic", "civic_hive_subsumed_will"],
    A: ["civic_hive_one_mind", "civic_hive_divided_attention", "civic_hive_strength_of_legions", "civic_hive_catalytic_processing"],
  },
};
// 锁定/刚性理念（4.6 榜明确扣分：不可移除、绑定特定政体或思潮）
const LOCKED_CIVICS_46 = new Set([
  "civic_beastmasters", "civic_fanatic_purifiers", "civic_scorched_earth", "civic_machine_terminator",
  "civic_machine_servitor", "civic_machine_assimilator", "civic_pyrolatry", "civic_ascensionists",
]);
function getEmpireGroup(ctx) {
  const a = ctx.authority || "";
  // 仅「机械智能」格式塔政体归入智械档位表；个体智械（民主/寡头 + 机械物种）使用常规理念，单列一组用常规档位表
  if (a === "auth_machine_intelligence") return "智械";
  if (a === "auth_hive_mind" || ctx.speciesClass === "HIVE") return "蜂群";
  if (ctx.species === "MACHINE" || ctx.speciesClass === "MACHINE") return "个体智械";
  if (a === "auth_corporate") return "巨企";
  return "有机体";
}
function tier46(score) {
  if (score >= 4) return "S";
  if (score >= 3) return "A";
  if (score >= 2) return "B";
  if (score >= 1) return "C";
  return "D";
}
// 综合分档阈值：原始分 = 定性（核心机制+成型门槛）+ 量化（产出/科技/军事折算）
function tier46Overall(score) {
  if (score >= 5.0) return "S";
  if (score >= 3.5) return "A";
  if (score >= 2.0) return "B";
  if (score >= 0.8) return "C";
  return "D";
}

// ===== 社区量化指标（辅助评估）：把 4.6 社区榜单背后的量化口径折算成可比较的分值 =====
// 口径来自社区公开方法：经济实力按资源权重（合金/消费品 > 基础资源）、
// 有效产出 = 基础值 × 修正 × 岗位效率；科技看研究速度/科研产出/稀有科技；
// 军事看舰队有效输出（射速/伤害/容量/指挥上限）与造船速度。
function communityEconRaw(totalMods) {
  const q = (k) => totalMods[k] || 0;
  let s = 0;
  s += q("planet_jobs_produces_mult") * 10;
  s += q("country_unity_produces_mult") * 2 + q("planet_jobs_unity_produces_mult") * 2;
  s += q("planet_jobs_trade_produces_mult") * 2 + q("country_trade_produces_mult") * 2;
  s += q("bonus_pop_growth_mult") * 3 + q("logistic_growth_mult") + q("founder_species_growth_mult");
  for (const [k, v] of Object.entries(totalMods)) {
    if (k.endsWith("_bonus_workforce_mult") && !k.includes("research") && v > 0) s += v * 4;
    if (k.endsWith("_upkeep_mult")) s += -v * 2; // 维护/消耗减免记为收益，增加记为代价
    if (
      k.endsWith("_produces_mult") &&
      k !== "planet_jobs_produces_mult" && // 已在首行按 ×10 计入，避免重复计分（此前实际 ×14）
      !k.includes("research") && !k.includes("unity") && !k.includes("trade") && !k.includes("workforce")
    ) {
      s += v * 4;
    }
  }
  return s;
}

function communityTechRaw(totalMods) {
  let s = 0;
  for (const [k, v] of Object.entries(totalMods)) {
    if (k.includes("research_speed")) s += v * 6;
    else if (k.endsWith("_research_produces_mult")) s += v * 4;
    else if (k.endsWith("_research_produces_add")) s += v * 0.3;
  }
  s += (totalMods.researcher_jobs_bonus_workforce_mult || 0) * 4;
  s += (totalMods.rare_tech_draw_chance_mult || 0) * 3;
  s += (totalMods.num_tech_alternatives_add || 0) * 0.5;
  return s;
}

function communityMilRaw(totalMods) {
  const q = (k) => totalMods[k] || 0;
  let s = 0;
  s += q("ship_weapon_damage") * 8 + q("ship_fire_rate_mult") * 5;
  s += q("country_naval_cap_mult") * 4 + q("country_naval_cap_add") * 0.012;
  s += q("command_limit_mult") * 3 + q("army_damage_mult") * 1.5;
  s += q("starbase_shipyard_build_speed_mult") * 2;
  s += -q("starbase_shipyard_build_cost_mult") * 4;
  s += -q("ships_upkeep_mult") * 2;
  s += q("ship_speed_mult");
  return s;
}

// 帝国规模：各分项正值=扩大规模（扣分），负值=规模减免（加分）。社区把规模惩罚视为硬性成本。
function communityScaleImpact(totalMods) {
  let scale = 0;
  for (const [k, v] of Object.entries(totalMods)) {
    if (k.startsWith("empire_size_") && k !== "empire_size_branch_office_mult") scale += v;
  }
  return -scale * 2;
}

// 首屏仍只请求原有核心文件。构筑齐备后共享一次规则请求，额外指标在首次读取时才采样。
let strengthRules, pendingStrengthRules;
function attachProjection(report, totalMods, opts) {
  const {ctx, db = typeof DB === "undefined" ? null : DB} = opts;
  if (!db || !ctx.origin || !ctx.authority || typeof Scoring === "undefined") return report;
  const rules = opts.rules || db.gameplay_defines || strengthRules;
  if (!rules && typeof window !== "undefined" && window.__fetchDataset) {
    pendingStrengthRules ??= window.__fetchDataset("gameplay_defines").then(data=>strengthRules=data)
      .catch(()=>{ pendingStrengthRules = null; return null; });
    report.ready = pendingStrengthRules;
  }
  const state = structuredStrengthState(ctx);
  let projection;
  function read(key) {
    const data = rules || strengthRules;
    if (!data) return undefined;
    if (!projection) {
      const engine = Scoring.createEngine(db,data);
      // 预览已含创始种族、传统和飞升，不能把终局总表再次叠到开局。
      const plan = engine.simulation.prepare(state,{});
      const scheduled = new Set(plan.events.flatMap(e=>Object.keys(e.mods)));
      const mark = mods=>Object.keys(mods || {}).forEach(k=>scheduled.add(k));
      for (const {tree} of plan.actions) {
        mark(tree.total_modifiers);
        for (const node of [tree.adopt,...tree.traditions,tree.finish])
          for (const swap of node?.swaps || []) mark(swap.modifiers);
      }
      for (const id of state.ascensionPerks || []) mark(engine.simulation.get("ascension_perks",id)?.modifiers);
      const extra = Object.fromEntries(Object.entries(totalMods).filter(([k])=>!scheduled.has(k)));
      projection = engine.evaluate(state,{...opts,modifiers:{...extra,...opts.modifiers}});
    }
    return projection[key];
  }
  for (const key of ["tracks","timeline","apm","rng","diagnostics","traitEfficiency","mechanics"])
    Object.defineProperty(report,key,{enumerable:true,get:()=>read(key)});
  report.engineVersion = Scoring.engineVersion;
  return report;
}

function structuredStrengthState(ctx) {
  // STATE 在下一次点击时会原地变更。只保存引擎输入，避免拷贝推演历史和舰船缓存。
  const state = {...ctx,policies:{...ctx.policies},secondary:{...ctx.secondary}};
  for (const key of ["traits","civics","ethics","traditions","ascensionPerks","tenets","disabledDlc"])
    state[key] = [...(ctx[key] || [])];
  return state;
}

function scoreBuild(totalMods, warnings, opts) {
  const { ctx, speciesTraits, hasWeapon, formatModifierValue } = opts;
  const trads = ctx.traditions || [];
  const perks = ctx.ascensionPerks || [];
  const civics = ctx.civics || [];
  const traits = ctx.traits || [];
  const ethics = ctx.ethics || [];
  const origin = ctx.origin || "";

  const focusKeys = {
    "科研飞升": [
      "all_technology_research_speed",
      "country_physics_tech_research_speed",
      "country_society_tech_research_speed",
      "country_engineering_tech_research_speed",
      "planet_jobs_physics_research_produces_mult",
      "planet_jobs_engineering_research_produces_mult",
      "category_voidcraft_research_speed_mult",
      "researcher_jobs_bonus_workforce_mult",
      "physicist_jobs_bonus_workforce_mult",
      "engineer_jobs_bonus_workforce_mult",
      "biologist_jobs_bonus_workforce_mult",
      "country_scientist_cap_add",
      "num_tech_alternatives_add",
      "rare_tech_draw_chance_mult",
    ],
    "凝聚力飞升": [
      "country_unity_produces_mult",
      "planet_jobs_unity_produces_mult",
      "planet_bureaucrats_unity_produces_add",
      "planet_civilians_unity_produces_add",
    ],
    "经济滚雪球": [
      "planet_jobs_produces_mult",
      "pop_bonus_workforce_mult",
      "country_alloys_produces_mult",
      "country_minerals_produces_mult",
      "country_energy_produces_mult",
      "bonus_pop_growth_mult",
    ],
    "舰队征服": [
      "ship_weapon_damage",
      "ship_fire_rate_mult",
      "starbase_shipyard_build_speed_mult",
      "country_naval_cap_mult",
      "country_naval_cap_add",
      "ship_speed_mult",
    ],
  };

  const focusScores = {};
  for (const [name, keys] of Object.entries(focusKeys)) {
    let score = sumMods(totalMods, keys);
    if (name === "科研飞升") {
      if (perks.includes("ap_engineered_evolution") || perks.includes("ap_mind_over_matter")) score += 0.2;
      if (trads.some((t) => t.startsWith("tradition_psionics") || t.startsWith("tradition_genetics"))) score += 0.15;
    } else if (name === "凝聚力飞升") {
      score += trads.length * 0.04 + perks.length * 0.05;
    } else if (name === "舰队征服") {
      if (hasWeapon) score += 0.15;
      if (ethics.some((e) => e.includes("militarist"))) score += 0.1;
    }
    focusScores[name] = score;
  }

  const ranked = Object.entries(focusScores).sort((a, b) => b[1] - a[1]);
  const focusName = ranked[0][0];
  const topKeys = focusKeys[focusName];
  const multCount = topKeys.filter((k) => (totalMods[k] || 0) > 0).length;
  const group = getEmpireGroup(ctx);

  // ===== 4.6 社区定性判据（无公开算式，按公开榜单的判定逻辑做辅助评估）=====
  // ① 核心机制：按政体选档位表（格式塔用专用尺子），命中社区 S/A 档组件
  const civicTier = GESTALT_TIER_46[group] || CIVIC_TIER_46;
  const sCivics = civics.filter((id) => civicTier.S.includes(id));
  const aCivics = civics.filter((id) => civicTier.A.includes(id));
  const sOrigin = ORIGIN_TIER_46.S.includes(origin);
  const aOrigin = ORIGIN_TIER_46.A.includes(origin);
  const sPerks = perks.filter((id) => PERK_TIER_46.S.includes(id));
  const coreScore =
    sCivics.length * 1.0 + aCivics.length * 0.5 +
    (sOrigin ? 1.0 : aOrigin ? 0.5 : 0) + Math.min(sPerks.length, 2) * 0.5 +
    (multCount >= 3 ? 0.5 : 0);
  const coreReason = `${group}组 · S档理念 ${sCivics.length} / A档理念 ${aCivics.length} · 起源${sOrigin ? "S" : aOrigin ? "A" : "常规"} · S档飞升 ${sPerks.length}`;

  // ② 成型度：传统与飞升的投入（社区"能否撑起玩法"的落地条件）
  const formationScore = Math.min(trads.length, 7) / 7 * 1.2 + Math.min(perks.length, 8) / 8 * 1.3;

  // ③ 社区量化指标：有效产出（经济 + 科技）与军事效能
  const econRaw = communityEconRaw(totalMods);
  const techRaw = communityTechRaw(totalMods);
  const milRaw = communityMilRaw(totalMods);
  const scaleImpact = communityScaleImpact(totalMods);
  const econReason = `经济修正折算 ${econRaw.toFixed(1)} · 科技修正折算 ${techRaw.toFixed(1)}（产出/岗位效率 + 研究速度与科研产出）`;
  const milReason = `军事修正折算 ${milRaw.toFixed(1)}（射速 ${formatModifierValue("ship_fire_rate_mult", totalMods.ship_fire_rate_mult || 0)} · 武器伤害 ${formatModifierValue("ship_weapon_damage", totalMods.ship_weapon_damage || 0)} · 容量 ${formatModifierValue("country_naval_cap_mult", totalMods.country_naval_cap_mult || 0)} · 指挥 ${formatModifierValue("command_limit_mult", totalMods.command_limit_mult || 0)}）`;

  // 锁定与负面特质仅作提示，改革约束和实际经济代价由时间轴处理。
  const lockedCount = group === "有机体" ? civics.filter((id) => LOCKED_CIVICS_46.has(id)).length : 0;
  const negativeTraits = traits.filter((id) => {
    const tr = speciesTraits.find((x) => x.id === id);
    return tr && (tr.cost || 0) < 0;
  }).length;
  const penalty = warnings.length * 0.6;
  const flexRaw = Math.max(0, formationScore + scaleImpact - penalty);
  const flexReason = `传统 ${trads.length}/7 · 飞升 ${perks.length}/8 · 锁定理念 ${lockedCount} · 冲突 ${warnings.length} · 负面特质 ${negativeTraits}${scaleImpact ? ` · 规模 ${scaleImpact > 0 ? "+" : ""}${scaleImpact.toFixed(1)}` : ""}`;

  // 综合：社区定性（核心机制 + 成型门槛）叠加社区量化指标（产出/科技/军事折算）→ S/A/B/C/D
  const raw = coreScore + formationScore - penalty + scaleImpact + econRaw * 0.1 + techRaw * 0.12 + milRaw * 0.18;
  const rows = [
    { name: "核心机制", rating: tier46(coreScore), reason: coreReason },
    { name: "有效产出", rating: tier46((econRaw + techRaw) / 3), reason: econReason },
    { name: "军事效能", rating: tier46(milRaw / 2.2), reason: milReason },
    { name: "成型/门槛", rating: tier46(flexRaw * 2), reason: flexReason },
  ];
  return attachProjection({
    rows,
    overall: tier46Overall(Math.max(0, raw)),
    focus: focusName,
    group,
    detail: { core: coreReason, econ: econReason, mil: milReason, form: flexReason },
    raw,
  },totalMods,opts);
}
