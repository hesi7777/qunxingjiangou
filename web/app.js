// 云群星构筑器 · 核心计算引擎与交互逻辑（基于本机提取的真实源码 JSON）

const DB = {
  meta: null,
  authorities: [],
  ethics: [],
  origins: [],
  civics: [],
  councilors: {},
  edicts: [],
  ascension_perks: [],
  traditions: [],
  tenets: [],
  technologies: [],
  buildings: [],
  species_classes: [],
  species_traits: [],
  ships: null,
  policies: [],
  resolutions: [],
  zones: [],
  megastructures: [],
  menace_perks: [],
  strategic_resources: [],
  pop_jobs: [],
  patrons: [],
  starbase_buildings: [],
  starbase_modules: [],
  districts: [],
  leader_classes: [],
  leader_tiers: [],
  pop_faction_types: [],
  planet_modifiers: [],
  static_modifiers: [],
  war_goals: [],
  terraform: [],
  relics: [],
  component_sets: [],
  planet_classes: [],
  star_classes: [],
  deposits: [],
  federation_types: [],
  federation_laws: [],
  galactic_focuses: [],
  section_templates: [],
  espionage_operations: [],
  armies: [],
  opinion_modifiers: [],
  situations: [],
  agreement_terms: [],
  economic_categories: [],
  ship_sizes: [],
  specimens: [],
  anomalies: [],
  decisions: [],
  colony_types: [],
  federation_perks: [],
  resolution_categories: [],
  espionage_assets: [],
  starbase_types: [],
  crisis_levels: [],
  game_concepts: [],
  archaeological_site_types: [],
  specialist_subject_perks: [],
  agreement_presets: [],
  astral_actions: [],
  artifact_actions: [],
  tradition_categories: [],
  federation_law_categories: [],
  system_types: [],
  megastructure_overclock_types: [],
  intel_categories: [],
  species_names: [],
  agreement_term_values: [],
  scripted_actions: [],
  colony_automation_categories: [],
  ascension_perk_categories: [],
  espionage_operation_categories: [],
  intel_levels: [],
  map_modes: [],
  megastructure_modules: [],
  notification_modifiers: [],
  policy_categories: [],
  precursor_civilizations: [],
  resolution_groups: [],
  sector_focuses: [],
  sector_types: [],
  ship_categories: [],
  specialist_subject_types: [],
  species_archetypes: [],
  storm_types: [],
  tradable_actions: [],
  country_types: [],
  diplomatic_actions: [],
  mutations: [],
  personalities: [],
  bypass: [],
  fallen_empires: [],
  game_rules: [],
  astral_rifts: [],
  agreement_resources: [],
  pop_categories: [],
  council_agendas: [],
};

const createDefaultState = () => ({
  authority: "",
  speciesClass: "HUM",
  species: "BIOLOGICAL",
  shipCategory: "default",
  yardCategory: "default",
  faunaSlotPlan: "balanced",
  habitability: "trait_pc_continental_preference",
  traits: [],
  showAdvTraits: false,
  onlyValidTraits: false,
  traitFilter: "all",
  secondary: {
    classId: "HUM",
    archetype: "BIOLOGICAL",
    habitability: "trait_pc_continental_preference",
    traits: [],
  },
  rulerTrait: "leader_trait_principled",
  citizenship: "citizenship_full",
  hullId: "corvette",
  weaponFamily: "能量",
  weaponId: "",
  shipTouched: false,
  shipCompSystem: "auto",
  shipCompCat: "all",
  shipCompExpanded: false,
  activeTemplateId: "",
  secondaryOpen: false,
  collapsedCards: {
    buildTemplates: false,
    rulerRights: true,
    resolutions: true,
    midStructs: true,
    weaponRank: true,
    shipComp: true,
    shipPresets: true,
    enemyRecs: true,
  },
  expandModSummary: false,
  expandSpecialEffects: false,
  customShipSections: {},
  enemyProfile: "balanced",
  ethics: [],
  origin: "",
  civics: [],
  resolutions: [], // 已选银河议会决议（带明确帝国数值修正的子集）
  midStructs: [], // 已选巨构/星基/遗物（带帝国全局数值修正的子集）
  policies: {}, // { 分类ID: 已选政策选项ID }，同一分类内单选互斥
  traditions: [],
  tenets: [],
  tenetTier: 3,
  onlyValidTenets: false,
  ascensionPerks: [],
  thirdSlot: false,
  showAbsolute: false,
  onlyValidCivics: false,
  onlyValidTrads: false,
  onlyValidPerks: false,
  ascensionTheory: false,
  councilorLevel: 10,
  env: {
    citadel: false,
    ringworld: false,
    saints: false,
    memorialLevel: 0,
  },
  activeView: "setup",
  activeStep: "species",
  lastSetupStep: "species",
  activePhase: "setup",
  codexCat: "civics",
  codexLimit: 60,
});
const STATE = createDefaultState();

const CODEX_CATEGORIES = [
  { id: "civics", label: "国民理念" },
  { id: "origins", label: "起源" },
  { id: "species_traits", label: "种族特质" },
  { id: "ships", label: "舰船与武器" },
  { id: "edicts", label: "法令" },
  { id: "ascension_perks", label: "飞升" },
  { id: "traditions", label: "传统" },
  { id: "tenets", label: "信条" },
  { id: "technologies", label: "科技" },
  { id: "buildings", label: "建筑" },
  { id: "councilors", label: "议会职位" },
  { id: "policies", label: "政策" },
  { id: "resolutions", label: "议会决议" },
  { id: "zones", label: "区划分工" },
  { id: "megastructures", label: "巨构" },
  { id: "menace_perks", label: "天灾特权" },
  { id: "strategic_resources", label: "战略资源" },
  { id: "pop_jobs", label: "岗位" },
  { id: "patrons", label: "虚境赞助者" },
  { id: "starbase_buildings", label: "星基建筑" },
  { id: "starbase_modules", label: "星基模块" },
  { id: "districts", label: "区划" },
  { id: "leader_classes", label: "领袖职业" },
  { id: "leader_tiers", label: "领袖阶位" },
  { id: "pop_faction_types", label: "派系" },
  { id: "planet_modifiers", label: "星球修正" },
  { id: "static_modifiers", label: "静态修正" },
  { id: "war_goals", label: "战争目标" },
  { id: "terraform", label: "地球化" },
  { id: "relics", label: "遗物" },
  { id: "component_sets", label: "舰船组件" },
  { id: "planet_classes", label: "星球类别" },
  { id: "star_classes", label: "恒星类别" },
  { id: "deposits", label: "星球矿藏" },
  { id: "federation_types", label: "联邦类型" },
  { id: "federation_laws", label: "联邦法律" },
  { id: "galactic_focuses", label: "银河焦点" },
  { id: "section_templates", label: "舰段模板" },
  { id: "espionage_operations", label: "间谍行动" },
  { id: "armies", label: "陆军" },
  { id: "opinion_modifiers", label: "好感修正" },
  { id: "situations", label: "局势" },
  { id: "agreement_terms", label: "协定条款" },
  { id: "economic_categories", label: "经济分类" },
  { id: "ship_sizes", label: "舰体尺寸" },
  { id: "specimens", label: "遗物样本" },
  { id: "anomalies", label: "异常" },
  { id: "decisions", label: "决策" },
  { id: "colony_types", label: "殖民地类型" },
  { id: "federation_perks", label: "联邦特长" },
  { id: "resolution_categories", label: "决议分类" },
  { id: "espionage_assets", label: "间谍资产" },
  { id: "starbase_types", label: "星基类型" },
  { id: "crisis_levels", label: "天灾等级" },
  { id: "game_concepts", label: "游戏术语" },
  { id: "archaeological_site_types", label: "考古遗址" },
  { id: "specialist_subject_perks", label: "附庸特长" },
  { id: "agreement_presets", label: "协定预设" },
  { id: "astral_actions", label: "星界行动" },
  { id: "artifact_actions", label: "文物行动" },
  { id: "tradition_categories", label: "传统分类" },
  { id: "federation_law_categories", label: "联邦法分类" },
  { id: "system_types", label: "星系类型" },
  { id: "megastructure_overclock_types", label: "巨构超频" },
  { id: "intel_categories", label: "情报分类" },
  { id: "species_names", label: "物种命名" },
  { id: "agreement_term_values", label: "协定条款取值" },
  { id: "scripted_actions", label: "脚本动作" },
  { id: "colony_automation_categories", label: "殖民地自动化" },
  { id: "ascension_perk_categories", label: "飞升分类" },
  { id: "espionage_operation_categories", label: "间谍行动分类" },
  { id: "intel_levels", label: "情报等级" },
  { id: "map_modes", label: "地图模式" },
  { id: "megastructure_modules", label: "巨构模块" },
  { id: "notification_modifiers", label: "通知修正" },
  { id: "policy_categories", label: "政策分类" },
  { id: "precursor_civilizations", label: "先驱文明" },
  { id: "resolution_groups", label: "决议分组" },
  { id: "sector_focuses", label: "星域重心" },
  { id: "sector_types", label: "星域类型" },
  { id: "ship_categories", label: "舰船类别" },
  { id: "specialist_subject_types", label: "附庸专精类型" },
  { id: "species_archetypes", label: "物种原型" },
  { id: "storm_types", label: "风暴类型" },
  { id: "tradable_actions", label: "可交易行动" },
  { id: "country_types", label: "国家类型" },
  { id: "diplomatic_actions", label: "外交行动" },
  { id: "mutations", label: "生物变异" },
  { id: "personalities", label: "帝国人格" },
  { id: "bypass", label: "跃迁通道" },
  { id: "fallen_empires", label: "失落帝国" },
  { id: "game_rules", label: "游戏规则" },
  { id: "astral_rifts", label: "星界裂隙" },
  { id: "agreement_resources", label: "协定资源" },
  { id: "pop_categories", label: "人口类别" },
  { id: "council_agendas", label: "议会议程" },
];

// 双物种起源 / 同化理念：从游戏脚本 has_secondary_species 块还原的捏人规则
const SECONDARY_SPECIES_RULES = [
  {
    id: "origin_syncretic_evolution",
    kind: "origin",
    label: "协同物种",
    forcedTraits: ["trait_syncretic_proles"],
    allowedArchetypes: ["BIOLOGICAL", "LITHOID"],
    note: "共同进化的劳作种族：自带【奴性】，无法产生领袖且不可从事精英/专家岗位，工人产出 +10%、幸福度 +10%。",
  },
  {
    id: "origin_necrophage",
    kind: "origin",
    label: "预尸化体物种",
    forcedTraits: [],
    allowedArchetypes: ["BIOLOGICAL", "LITHOID"],
    note: "噬尸起源的第二物种，作为潜在食物来源；其特质可自由捏选。",
  },
  {
    id: "civic_machine_servitor",
    kind: "civic",
    label: "活体陈设",
    forcedTraits: [],
    allowedArchetypes: ["BIOLOGICAL", "LITHOID"],
    note: "机械智能的活体陈设人口：享受高生活标准，不可选择机械原型。",
  },
  {
    id: "civic_machine_assimilator",
    kind: "civic",
    label: "义体物种",
    forcedTraits: ["trait_cybernetic"],
    allowedArchetypes: ["BIOLOGICAL", "LITHOID"],
    note: "被同化的有机种族：自带【义体人】，50% 食物维护费替换为能量币。",
  },
  {
    id: "origin_forever_cruise",
    kind: "origin",
    label: "旅客",
    forcedTraits: [],
    allowedArchetypes: ["BIOLOGICAL", "LITHOID"],
    note: "永无止境巡航的世代舰乘员：母星偏好仅影响登船前的短暂定居阶段。",
  },
];

// 进阶基因特质：受基因飞升子分支传统门控，并享受对应降价
const ADVANCED_TRAIT_IDS = [
  "trait_delicious",
  "trait_nerve_stapled",
  "trait_fertile",
  "trait_robust",
  "trait_erudite",
  "trait_vat_grown",
  "trait_felsic",
  "trait_ductile",
  "trait_natural_machinist",
];
const ADVANCED_GENE_TRADITIONS = [
  "tr_genetics_enhanced_expression",
  "tr_purity_exemplary_genetics",
  "tr_cloning_somatic_synthesization",
  "tr_mutation_unnatural_selection",
];

// 开局统治者特质（取 game 源码 councilor_modifier 数值）
const RULER_TRAIT_OPTIONS = [
  { id: "leader_trait_principled", name: "恪守底线", desc: "稳定度 +2（议席修正）", mods: { planet_stability_add: 2 } },
  { id: "trait_ruler_industrialist", name: "矿业狂潮", desc: "矿物岗位产出 +2.5%", mods: { planet_jobs_minerals_produces_mult: 0.025 } },
  { id: "trait_ruler_charismatic", name: "魅力非凡", desc: "法令花费 -7.5%，法令资金 +15", mods: { edicts_upkeep_mult: -0.075, country_edict_fund_add: 15 } },
  { id: "trait_ruler_feedback_loop", name: "回馈循环", desc: "稳定度 +1，舒适品无幸福惩罚 +100", mods: { planet_stability_add: 1, planet_amenities_no_happiness_add: 100 } },
  { id: "trait_ruler_logistic_understanding", name: "深通后勤", desc: "陆军维护 -10%，舰队驻扎维护 -5%", mods: { armies_upkeep_mult: -0.1, ship_orbit_upkeep_mult: -0.05 } },
  { id: "trait_ruler_eye_for_talent", name: "伯乐之眼", desc: "本物种领袖经验获取 +5%", mods: { species_leader_exp_gain: 0.05 } },
  { id: "leader_trait_spark_of_genius", name: "灵光一闪", desc: "全科技研究速度 +3%（1级议席修正）", mods: { all_technology_research_speed: 0.03 } },
];

// 创始物种权益（取 citizenship_types 源码数值）
const CITIZENSHIP_OPTIONS = [
  { id: "citizenship_full", name: "完整公民权", desc: "无额外修正", mods: {} },
  { id: "citizenship_full_machine", name: "机械融合", desc: "机械智能完整公民权", mods: {} },
  { id: "citizenship_limited", name: "居留权", desc: "幸福度 -10%，舒适品消耗 -25%，政治权力 -50%", mods: { pop_happiness: -0.1, pop_amenities_usage_mult: -0.25, pop_political_power: -0.5 } },
  { id: "citizenship_slavery", name: "奴隶", desc: "被奴役人口消费品维护 -50%", mods: { planet_pops_enslaved_consumer_goods_upkeep_mult: -0.5 } },
  { id: "citizenship_robot_servitude", name: "侍从", desc: "机器人仆从（无数值修正）", mods: {} },
  { id: "citizenship_purge", name: "不可接触者", desc: "净化路线（无数值修正）", mods: {} },
];

// 触发型修正的文案提示：数值已计入人口面板，条件效果在此结构化说明
const TRIGGERED_TRAIT_NOTES = [
  { traits: ["trait_aquatic", "trait_robot_aquatic"], text: "海洋/湿润星球：住房 -10%、低级岗位产出 +10%；其他星球：住房 +30%、宜居性 -20%。" },
  { traits: ["trait_necrophage"], text: "尸化体人口：有机维护费 -50%，人口增长 -50%，统治者/专家产出 +5%，工人产出 -10%。" },
  { traits: ["trait_cybernetic"], text: "义体人：50% 食物维护费转为能量币，岗位效率 +10%。" },
  { traits: ["trait_syncretic_proles"], text: "奴性人口：无领袖、无精英/专家岗位，工人产出 +10%、幸福度 +10%。" },
  { traits: ["trait_infernal"], text: "嗜热者：火山星球偏好，常规气候宜居性由母星替换规则决定。" },
];

// 模块分组（按游戏节奏）：开局前设定 / 游戏中期 / 游戏后期；舰船为独立模块
const VIEW_STEPS = {
  setup: ["species", "core", "origin", "civics", "tenets", "policies", "traditions", "perks"],
  mid: ["env"],
  late: ["summary"],
};
const STEP_VIEW = Object.fromEntries(
  Object.entries(VIEW_STEPS).flatMap(([view, steps]) => steps.map((step) => [step, view]))
);

const $ = (sel) => document.querySelector(sel);

function showToast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("show"), 2200);
}

function escapeHtml(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// 高频输入防抖：搜索框/滑块拖动时合并连续事件，避免每次击键都整页重建。
// 尾部调用保证最终状态一定渲染；cancel 供重置/重建时丢弃挂起任务，避免旧状态回写。
function debounce(fn, wait = 120) {
  const wrapped = (...args) => {
    clearTimeout(wrapped._t);
    wrapped._t = setTimeout(() => {
      wrapped._t = null;
      fn(...args);
    }, wait);
  };
  wrapped.cancel = () => {
    clearTimeout(wrapped._t);
    wrapped._t = null;
  };
  wrapped.pending = () => wrapped._t !== null && wrapped._t !== undefined;
  return wrapped;
}

// 格式化修正数值（自动识别 _mult / _perc 及游戏内小数百分比修正）
const EXACT_PCT_MODIFIERS = new Set([
  "district_automated_workforce",
  "experimental_testing_test_subjects_death",
]);
const PCT_MODIFIER_SUFFIXES = [
  "_mult",
  "_perc",
  "_attraction",
  "_happiness",
  "_habitability",
  "_tolerance",
  "_speed",
  "_exp_gain",
  "_political_power",
  "_damage",
  "_fire_rate",
  "_health",
  "_morale",
  "_efficiency",
  "_approval",
  "_fee",
  "_trust_growth",
  "_cooldown",
  "_cost",
  "_upkeep",
  "_field_modifier",
];

function formatModifierValue(key, val) {
  if (typeof val !== "number") return String(val);
  const isAddOrBound = key.endsWith("_add") || key.endsWith("_max") || key.endsWith("_min");
  const isPct =
    key.endsWith("_mult") ||
    key.endsWith("_perc") ||
    key.endsWith("_attraction") ||
    key.endsWith("_happiness") ||
    key.includes("_cost_mult") ||
    key.includes("_upkeep_mult") ||
    EXACT_PCT_MODIFIERS.has(key) ||
    (!isAddOrBound && PCT_MODIFIER_SUFFIXES.some((sfx) => key.endsWith(sfx)));
  const sign = val > 0 ? "+" : "";
  if (isPct) {
    const pct = Math.round(val * 10000) / 100;
    return `${sign}${pct}%`;
  }
  const num = Math.round(val * 1000) / 1000;
  return `${sign}${num}`;
}

function isGoodModifier(key, val) {
  if (typeof val !== "number") return true;
  // usage 类键表示"消耗量"，降低即利好；源码中 pop_amenities_usage_mult 的负值
  // 全部来自正面特质（幸存者/生物适应性等），不可按 upkeep/cost 语义判为坏。
  const lowerBetter =
    key.includes("upkeep") ||
    key.includes("cost") ||
    key.includes("crime") ||
    key.includes("empire_size") ||
    key.includes("sprawl") ||
    key.includes("cooldown") ||
    key.includes("_fee") ||
    key.includes("_death") ||
    key.endsWith("_usage_mult");
  return lowerBetter ? val < 0 : val > 0;
}

// 未翻译脚本词条清洗：游戏本地化里的概念引用、变量标记与颜色代码统一转为可读中文
const CONCEPT_TRANSLATIONS = {
  concept_generator_district: "发电区划",
  concept_mining_district: "采矿区划",
  concept_farming_district: "农业区划",
  concept_colonist: "殖民者",
  concept_planets: "星球",
  concept_planet: "星球",
  concept_ascension_perk: "飞升天赋",
  concept_decision: "决议",
  concept_first_contact: "第一次接触",
  concept_archaeology_site: "考古遗址",
  concept_guaranteed_colonies: "保障殖民地",
  concept_psionic_ascension: "灵能飞升",
  concept_synthetic_ascension: "合成飞升",
  concept_cybernetic_ascension: "义体飞升",
  concept_beastport: "兽坞",
  concept_dna: "DNA",
  concept_specimen: "标本",
  concept_species: "物种",
  concept_traits: "特质",
  concept_behavior: "行为",
  concept_wormhole: "虫洞",
  concept_natural_blockers: "天然障碍",
  concept_advanced_empires: "高级帝国",
  concept_preftl_civilizations: "前 FTL 文明",
  concept_robot_workers: "机器人劳工",
  concept_slavery: "奴隶制",
  concept_slave_army: "奴隶军队",
  concept_immigration_bureau: "移民局",
  concept_proxy_wars: "代理人战争",
  concept_ss_factions: "秘密结社",
  concept_wartime_modifiers: "战时修正",
  concept_military_strata: "军事阶层",
  concept_defect_filtering: "异见筛查",
  concept_hedonists: "享乐主义者",
  concept_decadent_lifestyle: "颓废生活标准",
  concept_sow_peace_action: "播种和平外交行动",
  concept_genocidal_civics: "灭绝理念",
  concept_militarist: "军国主义",
  concept_district_specializations: "区划专精",
  concept_adapted_habitability: "适应宜居性",
  concept_planet_researchers: "行星研究员",
  concept_automodding_traits: "自动改造特质",
  concept_automodding_biological: "生物自动改造",
  concept_volcanic_forge: "火山熔炉",
  concept_pc_volcanic: "火山星球",
  concept_pc_habitat: "居住站",
  concept_pc_molten: "熔岩星球",
  concept_colonization: "殖民",
  concept_starbase: "恒星基地",
  concept_ship: "舰船",
  concept_fleet: "舰队",
  concept_war: "战争",
  concept_government: "政府",
  concept_ethics: "思潮",
  concept_civic: "国民理念",
  concept_origin: "起源",
  concept_tradition: "传统",
  concept_technology: "科技",
  concept_edict: "法令",
  concept_leader_trait_psionic: "灵能领袖特质",
  concept_leader_trait_legendary_leader: "传奇领袖特质",
  concept_perfected_genes: "完美基因",
  concept_arkship_settling: "方舰定居",
  concept_deep_sleep_cryo_pods: "深度睡眠冷冻舱",
  concept_install_cryo_pods: "安装冷冻舱",
  concept_prepare_deep_sleep: "准备深度睡眠",
  concept_nomad_festival: "游牧节庆",
  concept_journey_tracker: "旅程日志",
  concept_sb_cycle: "星象周期",
  concept_housing: "住房",
  concept_amenities: "舒适度",
  concept_astral_rift: "星界裂隙",
  concept_seed_bombing: "种子轰炸",
  concept_tiyanki: "奇观生物",
};

const MOD_TOKEN_TRANSLATIONS = {
  country: "帝国", planet: "星球", pop: "人口", pops: "人口", leader: "领袖",
  army: "陆军", armies: "陆军", ship: "舰船", ships: "舰船", fleet: "舰队",
  all: "全部", technology: "科技", tech: "科技", research: "研究", speed: "速度",
  damage: "伤害", taken: "承受", health: "生命", morale: "士气", defense: "防御",
  attack: "攻击", upkeep: "维护", cost: "花费", produce: "产出", produces: "产出",
  production: "产出", habitability: "宜居性", growth: "增长", happiness: "幸福度",
  stability: "稳定度", amenities: "舒适度", influence: "影响力", unity: "凝聚力",
  energy: "能量币", minerals: "矿物", food: "食物", alloys: "合金",
  consumer: "消费", goods: "品", naval: "海军", cap: "容量", size: "规模",
  empire: "帝国", sprawl: "扩张", crime: "犯罪", attraction: "吸引力",
  experience: "经验", exp: "经验", skill: "技能", level: "等级",
  chance: "概率", amount: "数量", duration: "时长", time: "时间",
  resistance: "抗性", evasion: "闪避", accuracy: "命中", tracking: "追踪",
  fire: "开火", rate: "速率", weapon: "武器", armor: "装甲", shield: "护盾",
  hull: "舰体", colony: "殖民地", district: "区划", job: "岗位", jobs: "岗位",
  worker: "工人", specialist: "专家", ruler: "统治者", slave: "奴隶",
  bonus: "奖励", base: "基础", max: "最大", min: "最小", add: "增加",
  weekly: "每周", monthly: "每月", yearly: "每年", daily: "每日",
  ethics: "思潮", civic: "理念", origin: "起源", ascension: "飞升", perk: "天赋",
  tradition: "传统", species: "物种", trait: "特质", pop_group: "人口群体",
  miner: "矿工", farmer: "农夫", technician: "技工", bureaucrat: "官僚",
  priest: "祭司", politician: "政客", researcher: "研究员", metallurgist: "冶金师",
  artisan: "工匠", enforcer: "执法者", doctor: "医生", entertainer: "演艺人员",
};

function humanizeToken(token) {
  if (CONCEPT_TRANSLATIONS[token]) return CONCEPT_TRANSLATIONS[token];
  const techMatch = token.match(/^technology:(.+)$/);
  if (techMatch) return lookupName("tech", techMatch[1]);
  const prefixScopes = {
    edict: "edict", policy: "policy", starbase_building: "building",
    building: "building", tech: "tech", civic: "civics", ethic: "ethics",
    origin: "origin", tradition: "tradition", ap: "perk", trait: "trait",
  };
  for (const [prefix, scope] of Object.entries(prefixScopes)) {
    if (token.startsWith(`${prefix}:`)) return lookupName(scope, token.slice(prefix.length + 1));
  }
  if (token.startsWith("concept_")) {
    return humanizeModifierKey(token.slice(8));
  }
  return token;
}

// 将游戏本地化里的 ['key', 显示名]、$@var|0$、§0 颜色码等清洗为可读文本
function humanizeText(text) {
  if (typeof text !== "string") return text;
  // 快速路径：绝大多数文本不含本地化标记，跳过 4 次正则扫描（结果完全等价）
  if (!text.includes("[") && !text.includes("$") && !text.includes("§")) return text;
  let out = text;
  out = out.replace(/\[\s*'([^']+)'\s*,\s*([^\]]*)\]/g, (_, key, label) => (label.trim() || humanizeToken(key)));
  out = out.replace(/\[\s*'([^']+)'\s*,?\s*\]/g, (_, key) => humanizeToken(key));
  out = out.replace(/\$@?([a-zA-Z0-9_]+)\|[^$]*\$/g, (_, key) => CONCEPT_TRANSLATIONS[key] || key);
  out = out.replace(/\$@?([a-zA-Z0-9_]+)\$/g, (_, key) => CONCEPT_TRANSLATIONS[key] || key);
  out = out.replace(/§[A-Za-z0-9]!?/g, "");
  return out;
}

function humanizeModifierKey(key) {
  const parts = String(key).split("_");
  const tail = parts[parts.length - 1];
  const hasTail = ["mult", "add", "multiply"].includes(tail);
  const body = hasTail ? parts.slice(0, -1) : parts;
  return body.map((p) => MOD_TOKEN_TRANSLATIONS[p] || p).join("") + (hasTail ? (tail === "add" ? "加成" : "修正") : "");
}

function modLabel(key) {
  const raw = DB.meta?.modifier_names?.[key];
  return raw && !/^[a-z0-9_]+$/.test(raw) ? raw : humanizeModifierKey(key);
}

function normalizeDataset(data) {
  if (Array.isArray(data)) {
    for (let i = 0; i < data.length; i++) normalizeDataset(data[i]);
    return;
  }
  if (!data || typeof data !== "object") return;
  for (const key of Object.keys(data)) {
    if (key === "desc" || key === "effect_desc" || key === "name") {
      const v = data[key];
      if (typeof v === "string") data[key] = humanizeText(v);
    } else {
      normalizeDataset(data[key]);
    }
  }
}

function normalizeDBTexts() {
  getNameIndex();
  const values = Object.values(DB);
  for (let i = 0; i < values.length; i++) normalizeDataset(values[i]);
  getNameIndex(); // 清洗后刷新名称索引
}

// ================= Clausewitz 条件 AST 实时校验器 =================
// 对 civics / origins / authorities / traditions / ascension_perks 的 potential & possible 进行求值
const IGNORED_META_KEYS = new Set([
  "text",
  "fail_text",
  "show_if_met",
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
      const cat = DB.traditions.find((x) => x.id === cid);
      if (!cat) continue;
      if (cat.adopt?.id === trId || cat.finish?.id === trId) return true;
      if (cat.traditions?.some((s) => s.id === trId)) return true;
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
    const all = getAllSpeciesTraitIds(c);
    return [all.includes("trait_aquatic") || all.includes("trait_robot_aquatic"), "水生特质"];
  },
  is_infernal_empire: (_, c) => [c.speciesClass === "INF", "嗜热者种族"],
  is_plantoid: (_, c) => [c.speciesClass === "PLANT" || c.speciesClass === "FUN", "植物/真菌种族"],
};

function getSpeciesClassObj(ctx = STATE) {
  return DB.species_classes.find((x) => x.id === ctx.speciesClass) || null;
}

function getForcedTraits(ctx = STATE) {
  const out = [];
  const orig = DB.origins.find((x) => x.id === ctx.origin);
  if (orig?.forced_traits) out.push(...orig.forced_traits);
  for (const cid of ctx.civics || []) {
    const c = DB.civics.find((x) => x.id === cid);
    if (c?.forced_traits) out.push(...c.forced_traits);
  }
  return [...new Set(out)];
}

function getAllSpeciesTraitIds(ctx = STATE) {
  const sc = getSpeciesClassObj(ctx);
  const ids = [];
  if (sc?.base_trait) ids.push(sc.base_trait);
  if (ctx.habitability) ids.push(ctx.habitability);
  if (ctx._isSecondary) {
    const rule = getSecondaryRule(ctx);
    if (rule) ids.push(...rule.forcedTraits);
  } else {
    ids.push(...getForcedTraits(ctx));
  }
  ids.push(...(ctx.traits || []));
  return [...new Set(ids)];
}

function getCurrentPlanetClass(ctx = STATE) {
  const hab = DB.species_traits.find((x) => x.id === ctx.habitability);
  return hab?.planet_class || "";
}

function getSecondaryRule(ctx = STATE) {
  for (const rule of SECONDARY_SPECIES_RULES) {
    if (rule.kind === "origin" && ctx.origin === rule.id) return rule;
    if (rule.kind === "civic" && (ctx.civics || []).includes(rule.id)) return rule;
  }
  return null;
}

function getSecondaryClassObj(ctx = STATE) {
  return DB.species_classes.find((x) => x.id === ctx.secondary?.classId) || null;
}

// 副物种保留帝国政体/思潮/起源/理念/传统/飞升上下文，仅独立物种字段
function getSecondaryPseudoCtx(ctx = STATE) {
  return {
    ...ctx,
    speciesClass: ctx.secondary?.classId || "HUM",
    species: ctx.secondary?.archetype || "BIOLOGICAL",
    habitability: ctx.secondary?.habitability || "trait_pc_continental_preference",
    traits: ctx.secondary?.traits || [],
    _isSecondary: true,
  };
}

function getSecondaryTraitIds(ctx = STATE) {
  const rule = getSecondaryRule(ctx);
  const sc = getSecondaryClassObj(ctx);
  const ids = [];
  if (sc?.base_trait) ids.push(sc.base_trait);
  if (ctx.secondary?.habitability) ids.push(ctx.secondary.habitability);
  if (rule) ids.push(...rule.forcedTraits);
  ids.push(...(ctx.secondary?.traits || []));
  return [...new Set(ids)];
}

function hasAdvancedGeneTradition(ctx = STATE) {
  const helpers = buildEvalHelpers(ctx);
  return ADVANCED_GENE_TRADITIONS.some((id) => helpers.hasSubTradition(id));
}

function hasTransgenicTradition(ctx = STATE) {
  const helpers = buildEvalHelpers(ctx);
  return helpers.hasSubTradition("tr_genetics_finish") && helpers.hasSubTradition("tr_genetics_enhanced_expression");
}

// 特质动态费用：机械师起源 -1；纯净·典范基因学 -1；克隆·体细胞合成可免费获得缸养
function getTraitCost(traitOrId, ctx = STATE) {
  const tr = typeof traitOrId === "string" ? DB.species_traits.find((x) => x.id === traitOrId) : traitOrId;
  if (!tr) return { cost: 0, base: 0, notes: [] };
  const base = tr.cost || 0;
  let cost = base;
  const notes = [];
  if (tr.id === "trait_auto_mod_robotic" && ctx.origin === "origin_mechanists") {
    cost -= 1;
    notes.push("机械师起源 -1");
  }
  if (ADVANCED_TRAIT_IDS.includes(tr.id)) {
    const helpers = buildEvalHelpers(ctx);
    if (helpers.hasSubTradition("tr_purity_exemplary_genetics")) {
      cost -= 1;
      notes.push("纯净·典范基因学 -1");
    }
    if (tr.id === "trait_vat_grown" && helpers.hasSubTradition("tr_cloning_somatic_synthesization")) {
      cost = 0;
      notes.push("克隆·体细胞合成 免费");
    }
  }
  return { cost, base, notes };
}

function evalConditionTri(node, ctx, scope = null, helpers = null) {
  if (!Array.isArray(node)) return { status: "unknown", reasons: [], unknowns: [] };
  const h = helpers || buildEvalHelpers(ctx);
  const reasons = [];
  const unknowns = [];
  let hasFalse = false;
  let hasTrue = false;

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
        if (!hit) itemReasons = [`需要 ${lookupName(scope, v)}`];
      }
    } else if (k === "has_ethic" && typeof v === "string") {
      const hit = (ctx.ethics || []).includes(v);
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要 ${lookupName("ethics", v)}`];
    } else if ((k === "has_civic" || k === "has_valid_civic") && typeof v === "string") {
      const hit = (ctx.civics || []).includes(v);
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要 ${lookupName("civics", v)}`];
    } else if (k === "has_origin" && typeof v === "string") {
      const hit = ctx.origin === v;
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要 ${lookupName("origin", v)}`];
    } else if (k === "has_ascension_perk" && typeof v === "string") {
      const hit = (ctx.ascensionPerks || []).includes(v);
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要 ${lookupName("perk", v)}`];
    } else if (k === "has_tradition" && typeof v === "string") {
      const hit = h.hasSubTradition(v);
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要传统项 ${v}`];
    } else if (k === "is_species_class" && typeof v === "string") {
      const hit = ctx.speciesClass === v;
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要 ${lookupName("species_class", v)}`];
    } else if (k === "has_trait" && typeof v === "string") {
      const hit = getAllSpeciesTraitIds(ctx).includes(v);
      status = hit ? "true" : "false";
      if (!hit) itemReasons = [`需要特质【${lookupName("trait", v)}】`];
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
      status = v === "yes" ? "true" : "false";
      if (status === "false") itemReasons = ["仅限无对应 DLC 环境"];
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
      unknowns.push(...itemUnknowns);
    }
  }

  return {
    status: hasFalse ? "false" : hasTrue ? "true" : "unknown",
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
  if (scope === "traits") return getAllSpeciesTraitIds(ctx).includes(target);
  if (scope === "preferred_planet_class") return getCurrentPlanetClass(ctx) === target;
  if (scope === "graphical_culture") {
    if (target === "biogenesis_01" || target === "biogenesis_02") return ctx.shipCategory === "bio_ship";
    return null; // 未建模的图形文化：交给三态求值器判为 unknown
  }
  return null; // 未知作用域不默认放行，避免 value 触发器假阳性
}

// id→名称索引：校验器/文本归一化会对同一批 ID 反复查名，线性 find 是隐藏热点。
// 以 DB 数组引用作为缓存指纹，数据集替换或懒加载后立即自动重建，无需手动失效。
const NAME_SCOPES = {
  authority: "authorities", ethics: "ethics", origin: "origins", civics: "civics",
  perk: "ascension_perks", tradition: "traditions", tech: "technologies",
  edict: "edicts", building: "buildings", species_class: "species_classes",
  trait: "species_traits",
};
let nameIndex = null;
let nameIndexRefs = null;
function getNameIndex() {
  const keys = Object.keys(NAME_SCOPES);
  // 科技/建筑译名走 meta.lookup_names 轻量字典，全量 JSON 留在按需加载
  const dict = DB.meta?.lookup_names || null;
  const refs = keys.map((k) => (k === "tech" || k === "building") ? dict : DB[NAME_SCOPES[k]]);
  if (nameIndex && nameIndexRefs && keys.length === nameIndexRefs.length &&
      refs.every((r, i) => r === nameIndexRefs[i])) return nameIndex;
  nameIndex = {};
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const map = new Map();
    if ((k === "tech" || k === "building") && dict) {
      const sub = dict[k] || {};
      for (const id of Object.keys(sub)) map.set(id, sub[id]);
    } else if (Array.isArray(refs[i])) {
      const list = refs[i];
      for (let j = 0; j < list.length; j++) {
        const item = list[j];
        if (item && item.id !== undefined) map.set(item.id, item.name);
      }
    }
    nameIndex[k] = map;
  }
  nameIndexRefs = refs;
  return nameIndex;
}

function lookupName(scope, id) {
  if (scope === "policy" || scope === "starbase_building") {
    const parts = String(id).split(":");
    return parts[parts.length - 1].replace(/_/g, " ");
  }
  if (scope === "species_archetype") {
    return { MACHINE: "智械物种", BIOLOGICAL: "有机物种", LITHOID: "岩石物种" }[id] || id;
  }
  if (scope === "preferred_planet_class") {
    const pcName = (DB.planet_classes || []).find((p) => p.id === id)?.name;
    return pcName || ORIGIN_PREF_LABELS[id] || id;
  }
  return getNameIndex()[scope]?.get(id) || id;
}

function describeMismatch(scope, mode, subs, ctx = STATE, helpers = null) {
  const h = helpers || buildEvalHelpers(ctx);
  const vals = [];
  const collect = (list, sc) => {
    for (const x of list) {
      if (!x || !x.k) continue;
      if (x.k === "value") vals.push(lookupName(sc, x.v));
      else if (x.k === "has_ascension_perk") vals.push(lookupName("perk", x.v));
      else if (x.k === "has_civic" || x.k === "has_valid_civic") vals.push(lookupName("civics", x.v));
      else if (x.k === "has_origin") vals.push(lookupName("origin", x.v));
      else if (x.k === "has_ethic") vals.push(lookupName("ethics", x.v));
      else if (x.k === "has_tradition") vals.push(lookupName("tradition", x.v));
      else if (x.k === "is_species_class") vals.push(lookupName("species_class", x.v));
      else if (x.k === "has_trait") vals.push(lookupName("trait", x.v));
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

function checkItemValidity(item, ctx) {
  const p1 = evalConditionNode(item.potential, ctx);
  const p2 = evalConditionNode(item.possible, ctx);
  const reasons = [...new Set([...p1.reasons, ...p2.reasons])];
  const unknowns = [...new Set([...(p1.unknowns || []), ...(p2.unknowns || [])])];
  return { ok: reasons.length === 0, reasons, unknowns };
}

function checkTraditionValidity(tr, ctx) {
  const base = evalConditionNode(tr.potential, ctx);
  const reasons = [...base.reasons];
  const perks = ctx.ascensionPerks || [];
  const civics = ctx.civics || [];
  const origin = ctx.origin || "";
  const isAssimilator = civics.includes("civic_machine_assimilator");
  const isGestalt = ctx.authority === "auth_hive_mind" || ctx.authority === "auth_machine_intelligence";

  if (tr.is_ascension_tree) {
    if (tr.id === "tradition_psionics_shroud") {
      const ok =
        perks.includes("ap_mind_over_matter") ||
        origin === "origin_shroudwalker_apprentice" ||
        origin === "origin_shroud_forged" ||
        civics.some((c) => c.includes("chosen"));
      if (!ok) reasons.push("需先选【心胜于物】飞升或灵能起源/天选理念");
    } else if (tr.id === "tradition_cybernetics") {
      const ok =
        perks.includes("ap_the_flesh_is_weak") ||
        perks.includes("ap_organo_machine_interfacing") ||
        origin === "origin_cybernetic_creed" ||
        origin === "origin_unplugged" ||
        civics.includes("civic_augmentation_bazaars");
      if (isAssimilator) reasons.push("同化斗士请选【义体（同化斗士）】");
      if (!ok) reasons.push("需先选【血肉苦弱 / 有机机械交互】或义体起源/义体集市");
    } else if (tr.id === "tradition_cybernetics_assimilator") {
      if (!isAssimilator) reasons.push("需【铁心同化者】国民理念");
      if (!perks.includes("ap_organo_machine_interfacing_assimilator")) {
        reasons.push("需先选【有机机械交互（同化斗士）】飞升");
      }
    } else if (["tradition_purity", "tradition_cloning", "tradition_mutation"].includes(tr.id)) {
      const ok =
        perks.includes("ap_engineered_evolution") ||
        origin === "origin_clone_army" ||
        origin === "origin_evolutionary_predators";
      if (!ok) reasons.push("需先选【基因重塑】飞升或克隆军团/进化捕食者起源");
    } else if (tr.id === "tradition_synthetics") {
      const ok =
        (!isGestalt && perks.includes("ap_synthetic_evolution")) || origin === "origin_synthetic_fertility";
      if (!ok) reasons.push("需常规帝国已选【合成进化】或合成繁衍起源");
    } else if (["tradition_modularity", "tradition_nanotech", "tradition_virtuality"].includes(tr.id)) {
      const ok = perks.includes("ap_synthetic_age") || perks.includes("ap_synthetic_evolution");
      if (!ok) reasons.push("需先选【合成时代】飞升");
    }
  }
  return { ok: reasons.length === 0, reasons: [...new Set(reasons)], unknowns: base.unknowns || [] };
}

function checkPerkValidity(ap, ctx, slotIndex = null) {
  const allPerks = ctx.ascensionPerks || [];
  const ctxWithoutSelf = {
    ...ctx,
    ascensionPerks: allPerks.filter((x) => x !== ap.id),
    _perkSlotIndex: slotIndex !== null ? slotIndex : allPerks.filter((x) => x !== ap.id).length,
  };
  const p1 = evalConditionNode(ap.potential, ctxWithoutSelf);
  const p2 = evalConditionNode(ap.possible, ctxWithoutSelf);
  const reasons = [...new Set([...p1.reasons, ...p2.reasons])];
  const unknowns = [...new Set([...(p1.unknowns || []), ...(p2.unknowns || [])])];

  let reqPrev = ap.required_prev_perks || 0;
  if (ap.id === "ap_arcology_project") {
    const isMegacity = (ctx.civics || []).some((x) => x.startsWith("civic_megacity_architects"));
    reqPrev = isMegacity ? 1 : 2;
  }
  const exempt = (ap.exempt_origins || []).includes(ctx.origin);
  if (reqPrev > 0 && !exempt) {
    const prevCount = slotIndex !== null ? slotIndex : ctxWithoutSelf.ascensionPerks.length;
    if (prevCount < reqPrev) {
      reasons.push(
        slotIndex !== null
          ? `需至少前置 ${reqPrev} 个飞升（应置于第 ${reqPrev + 1} 槽及以后）`
          : `需先选 ${reqPrev} 个飞升`
      );
    }
  }
  return { ok: reasons.length === 0, reasons: [...new Set(reasons)], unknowns };
}

// ================= 意识形态信条（v4.6 意志之力） =================
const TENET_SCOPE_LABELS = {
  colony: "殖民地",
  system: "星系",
  pop_group: "人口群",
};

function checkTenetValidity(tn, ctx = STATE) {
  const reasons = [];
  const unknowns = [];
  const ethics = tn.ethics || [];
  if (ethics.length > 0) {
    // 按思潮轴与等级严格判定：普通=1，狂热=2，绝对=3，避免 2 点狂热误满足 3 点绝对要求
    const owned = ctx.ethics || [];
    const parseEthic = (e) => {
      if (e.startsWith("ethic_absolute_")) return { axis: e.slice(15), lvl: 3 };
      if (e.startsWith("ethic_fanatic_")) return { axis: e.slice(14), lvl: 2 };
      if (e.startsWith("ethic_")) return { axis: e.slice(6), lvl: 1 };
      return { axis: e, lvl: 1 };
    };
    const satisfies = (req) => {
      const r = parseEthic(req);
      return owned.some((id) => {
        if (id === req) return true;
        if (id === "ethic_gestalt_consciousness" || req === "ethic_gestalt_consciousness") return id === req;
        const o = parseEthic(id);
        return o.axis === r.axis && o.lvl >= r.lvl;
      });
    };
    const hasAny = ethics.some(satisfies);
    if (!hasAny) {
      const names = ethics.map((e) => lookupName("ethics", e)).join(" / ");
      reasons.push(`需意识形态包含：${names}`);
    }
  }
  if (tn.potential) {
    const pot = evalConditionTri(tn.potential, ctx);
    if (pot.status === "false") {
      reasons.push("不满足信条专属前置条件（见源码 potential）");
    } else if (pot.status === "unknown") {
      unknowns.push(...pot.unknowns);
    }
  }
  return { ok: reasons.length === 0, reasons: [...new Set(reasons)], unknowns: [...new Set(unknowns)] };
}

// 严格按 AST 作用域与 potential 三态取当前档位效果；动态倍率与内部 tenet_* 变量不并入帝国总修正
function getTenetEffective(tn, tier = STATE.tenetTier, ctx = STATE) {
  const idx = Math.min(3, Math.max(1, Number(tier) || 1)) - 1;
  const t = tn.tiers?.[idx] || {};
  const mods = {};
  const scopeEffects = [];
  const dynamicNotes = [];
  const unknowns = [];
  for (const [scope, blocks] of Object.entries(t)) {
    for (const blk of blocks || []) {
      // 源码无 potential 门控 = 无条件生效；有门控时严格保持三态，unknown 不并入静态数值
      const pot = blk.potential ? evalConditionTri(blk.potential, ctx) : { status: "true", unknowns: [] };
      if (pot.status === "false") continue;
      if (pot.status === "unknown") unknowns.push(...pot.unknowns);
      const entries = Object.entries(blk.modifiers || {}).filter(([k, v]) =>
        typeof v === "number" && Math.abs(v) > 1e-9 && !k.startsWith("tenet_")
      );
      if (pot.status !== "true") continue;
      if (blk.dynamicMult) {
        // 动态倍率块（如按已用海军容量/人口群数量缩放）不按静态数值并入总修正，避免高估
        const baseTxt = entries.map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`).join("，");
        const cond = blk.dynamicMult.replace(/^(trigger|value):/, "");
        dynamicNotes.push(`${baseTxt ? `${baseTxt}，` : ""}按 ${cond} 动态缩放${blk.fixKey ? `（${blk.fixKey}）` : ""}`);
        continue;
      }
      if (entries.length === 0) continue;
      if (scope === "country") {
        for (const [k, v] of entries) mods[k] = (mods[k] || 0) + v;
      } else {
        scopeEffects.push({
          scope: TENET_SCOPE_LABELS[scope] || scope,
          text: entries.map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`).join("，"),
        });
      }
    }
  }
  return { mods, scopeEffects, dynamicNotes: [...new Set(dynamicNotes)], unknowns: [...new Set(unknowns)] };
}

// ================= 种族特质点数预算与双向校验 =================
function computeEmpireTraitBonuses(ctx = STATE) {
  const mods = {};
  const add = (m) => {
    if (!m) return;
    for (const [k, v] of Object.entries(m)) {
      if (typeof v === "number") mods[k] = (mods[k] || 0) + v;
    }
  };
  const orig = DB.origins.find((x) => x.id === ctx.origin);
  if (orig) add(orig.modifiers);
  for (const cid of ctx.civics || []) {
    const c = DB.civics.find((x) => x.id === cid);
    if (c) add(c.modifiers);
  }
  for (const tid of ctx.traditions || []) {
    const tr = DB.traditions.find((x) => x.id === tid);
    if (tr) add(getTraditionEffectiveMods(tr, ctx));
  }
  for (const pid of ctx.ascensionPerks || []) {
    const ap = DB.ascension_perks.find((x) => x.id === pid);
    if (ap) add(ap.modifiers);
  }
  return mods;
}

function computeTraitBudget(ctx = STATE, empireMods = null) {
  const sc = getSpeciesClassObj(ctx);
  const arch = sc?.archetype || ctx.species || "BIOLOGICAL";
  const basePoints = sc?.trait_points ?? (arch === "MACHINE" ? 1 : 2);
  const basePicks = sc?.max_traits ?? 5;
  const mods = empireMods || computeEmpireTraitBonuses(ctx);

  let extraPoints = 0;
  let extraPicks = 0;
  if (arch === "MACHINE") {
    extraPoints = (mods.MACHINE_species_trait_points_add || 0) + (mods.ROBOT_species_trait_points_add || 0);
    extraPicks = (mods.MACHINE_species_trait_picks_add || 0) + (mods.ROBOT_species_trait_picks_add || 0);
  } else {
    extraPoints =
      (mods.BIOLOGICAL_species_trait_points_add || 0) +
      (arch === "LITHOID" ? mods.LITHOID_species_trait_points_add || 0 : 0);
    extraPicks = mods.BIOLOGICAL_species_trait_picks_add || 0;
  }

  const maxPoints = basePoints + extraPoints;
  const maxPicks = basePicks + extraPicks;

  const forced = getForcedTraits(ctx);
  const manual = (ctx.traits || []).filter((id) => !forced.includes(id));
  // 强制特质由起源/理念在开局脚本赋予（traits = { trait = X }），不占捏人点数与槽位；
  // 只有玩家手动选择的特质计入预算（forced_traits 不占槽位）。
  let spentPoints = 0;
  let usedPicks = 0;
  for (const tid of manual) {
    const tr = DB.species_traits.find((x) => x.id === tid);
    if (!tr || tr.is_innate || tr.is_habitability) continue;
    const { cost } = getTraitCost(tr, ctx);
    spentPoints += cost;
    if (cost !== 0) usedPicks += 1;
  }

  return {
    basePoints,
    extraPoints,
    maxPoints,
    spentPoints,
    remainingPoints: maxPoints - spentPoints,
    basePicks,
    extraPicks,
    maxPicks,
    usedPicks,
    forced,
    manual,
  };
}

function computeSecondaryBudget(ctx = STATE) {
  const rule = getSecondaryRule(ctx);
  const sc = getSecondaryClassObj(ctx);
  const arch = sc?.archetype || ctx.secondary?.archetype || "BIOLOGICAL";
  const basePoints = sc?.trait_points ?? 2;
  const basePicks = sc?.max_traits ?? 5;
  // 与主物种同口径：帝国/传统/飞升提供的物种点数与槽位加成对副物种同样生效（按副物种原型取键）
  const mods = computeEmpireTraitBonuses(ctx);
  let extraPoints = 0;
  let extraPicks = 0;
  if (arch === "MACHINE") {
    extraPoints = (mods.MACHINE_species_trait_points_add || 0) + (mods.ROBOT_species_trait_points_add || 0);
    extraPicks = (mods.MACHINE_species_trait_picks_add || 0) + (mods.ROBOT_species_trait_picks_add || 0);
  } else {
    extraPoints =
      (mods.BIOLOGICAL_species_trait_points_add || 0) +
      (arch === "LITHOID" ? mods.LITHOID_species_trait_points_add || 0 : 0);
    extraPicks = mods.BIOLOGICAL_species_trait_picks_add || 0;
  }
  const maxPoints = basePoints + extraPoints;
  const maxPicks = basePicks + extraPicks;
  const forced = rule ? [...rule.forcedTraits] : [];
  const manual = (ctx.secondary?.traits || []).filter((id) => !forced.includes(id));
  // 副物种强制特质（如协同进化的【奴性】）同样由起源/理念赋予，不占副物种点数与槽位
  const pseudoCtx = getSecondaryPseudoCtx(ctx);
  let spentPoints = 0;
  let usedPicks = 0;
  for (const tid of manual) {
    const tr = DB.species_traits.find((x) => x.id === tid);
    if (!tr || tr.is_innate || tr.is_habitability) continue;
    const { cost } = getTraitCost(tr, pseudoCtx);
    spentPoints += cost;
    if (cost !== 0) usedPicks += 1;
  }
  return {
    basePoints,
    extraPoints,
    maxPoints,
    spentPoints,
    remainingPoints: maxPoints - spentPoints,
    basePicks,
    extraPicks,
    maxPicks,
    usedPicks,
    forced,
    manual,
  };
}

function checkTraitValidity(trait, ctx = STATE) {
  const reasons = [];
  const arch = ctx.species || "BIOLOGICAL";
  const allowAdv = Boolean(ctx.showAdvTraits);

  // 原型匹配
  const allowedArchs = trait.allowed_archetypes || [];
  if (allowedArchs.length > 0 && !allowedArchs.includes(arch)) {
    const synthOk = allowAdv && arch !== "MACHINE" && allowedArchs.includes("ROBOT");
    if (!synthOk) {
      reasons.push(`不适用于 ${lookupName("species_archetype", arch)}`);
    }
  }

  // 种族表型限制（转基因需旧版基因传统完成 + 等位基因表达；4.6 启用生化 DLC 后该旧树已被替换，
  // 因此 UI 中仅能通过开启“飞升/进阶特质”预览模拟跨物种表型；分享链接若仍带旧树则照常放行）
  if (trait.species_classes && trait.species_classes.length > 0 && !trait.species_classes.includes(ctx.speciesClass)) {
    if (!allowAdv && !hasTransgenicTradition(ctx)) {
      const names = trait.species_classes.map((c) => lookupName("species_class", c)).slice(0, 3).join("/");
      reasons.push(`仅限 ${names} 种族（当前版本需开启“飞升/进阶特质”预览模拟转基因）`);
    }
  }

  // 过度调校限制
  if (trait.category === "overtuned" && ctx.origin !== "origin_overtuned" && !allowAdv) {
    reasons.push("需要【过度调校】起源");
  }

  // 进阶基因特质：需对应基因飞升子分支传统（或开启“飞升/进阶特质”预览开关）
  if (ADVANCED_TRAIT_IDS.includes(trait.id) && !allowAdv && !hasAdvancedGeneTradition(ctx)) {
    reasons.push("需基因飞升子分支传统（纯净/克隆/变异/基因增强表达）");
  }

  // 气候偏好限制
  const pc = getCurrentPlanetClass(ctx);
  if (trait.allowed_planet_classes && trait.allowed_planet_classes.length > 0 && pc && !allowAdv) {
    if (!trait.allowed_planet_classes.includes(pc)) {
      const pcLabelMap = { pc_ocean: "海洋", pc_volcanic: "火山", pc_desert: "沙漠", pc_arid: "干旱", pc_savannah: "草原", pc_tropical: "热带", pc_continental: "陆地", pc_arctic: "极地", pc_tundra: "苔原", pc_alpine: "高山" };
      const labels = trait.allowed_planet_classes.map((x) => pcLabelMap[x] || x).join("/");
      reasons.push(`需要 ${labels} 母星偏好`);
    }
  }

  // 互斥特质（双向检查）
  const others = getAllSpeciesTraitIds(ctx).filter((id) => id !== trait.id);
  for (const oid of others) {
    const oObj = DB.species_traits.find((x) => x.id === oid);
    if (trait.opposites?.includes(oid) || oObj?.opposites?.includes(trait.id)) {
      reasons.push(`与【${oObj?.name || oid}】互斥`);
      break;
    }
  }

  // 起源 / 理念 / 思潮约束
  if (trait.allowed_origins?.length && !trait.allowed_origins.includes(ctx.origin)) {
    reasons.push(`需要起源：${trait.allowed_origins.map((x) => lookupName("origin", x)).slice(0, 2).join("或")}`);
  }
  if (trait.forbidden_origins?.includes(ctx.origin)) {
    reasons.push(`不可与起源【${lookupName("origin", ctx.origin)}】共存`);
  }
  if (trait.allowed_civics?.length && !trait.allowed_civics.some((c) => (ctx.civics || []).includes(c))) {
    reasons.push(`需要理念：${trait.allowed_civics.map((x) => lookupName("civics", x)).slice(0, 2).join("或")}`);
  }
  if (trait.forbidden_civics?.some((c) => (ctx.civics || []).includes(c))) {
    const hit = trait.forbidden_civics.find((c) => (ctx.civics || []).includes(c));
    reasons.push(`不可与理念【${lookupName("civics", hit)}】共存`);
  }
  if (trait.allowed_ethics?.length && !trait.allowed_ethics.some((e) => (ctx.ethics || []).includes(e))) {
    reasons.push(`需要思潮：${trait.allowed_ethics.map((x) => lookupName("ethics", x)).slice(0, 2).join("或")}`);
  }
  if (trait.forbidden_ethics?.some((e) => (ctx.ethics || []).includes(e))) {
    const hit = trait.forbidden_ethics.find((e) => (ctx.ethics || []).includes(e));
    reasons.push(`不可与思潮【${lookupName("ethics", hit)}】共存`);
  }

  return { ok: reasons.length === 0, reasons: [...new Set(reasons)] };
}

// ================= 核心岗位联动模拟（v4.6.2 swap_type 还原） =================
function computeEthicWeight(baseName) {
  if (STATE.ethics.includes(`ethic_absolute_${baseName}`)) return 3;
  if (STATE.ethics.includes(`ethic_fanatic_${baseName}`)) return 2;
  if (STATE.ethics.includes(`ethic_${baseName}`)) return 1;
  return 0;
}

function hasCivic(id) {
  return STATE.civics.includes(id);
}

function simulateJobs(totalMods) {
  const isGestalt = STATE.authority === "auth_hive_mind" || STATE.authority === "auth_machine_intelligence";
  const isHive = STATE.authority === "auth_hive_mind";
  const isMachineEmp = STATE.authority === "auth_machine_intelligence";
  const isRobotEmp = isMachineEmp || STATE.species === "MACHINE";
  const isCatalytic =
    hasCivic("civic_catalytic_processing") ||
    hasCivic("civic_corporate_catalytic_processing") ||
    hasCivic("civic_hive_catalytic_processing") ||
    hasCivic("civic_machine_catalytic_processing");
  const isMemorialistGestalt = hasCivic("civic_hive_memorialist") || hasCivic("civic_machine_memorialist");

  // 通用：合金工业岗位（源自 v4.6.2 common/inline_scripts/output/foundry_output.txt）
  const buildAlloyCard = () => {
    const name = isMachineEmp
      ? (isCatalytic ? "催化子个体" : "制造者")
      : isHive
        ? (isCatalytic ? "催化子个体" : "铸造子个体")
        : (isCatalytic ? "催化技师" : "冶金师");
    const baseAlloy = (isRobotEmp ? 4 : 3) + (isCatalytic ? (isRobotEmp ? 1 : 0.75) : 0);
    const baseUpkRes = isCatalytic ? "食物" : "矿物";
    const baseUpk = isCatalytic ? (isRobotEmp ? 12 : 9) : (isRobotEmp ? 8 : 6);
    const alloyMult =
      (totalMods.planet_jobs_produces_mult || 0) +
      (!isGestalt ? (totalMods.planet_jobs_specialist_produces_mult || 0) : 0) +
      (totalMods.planet_jobs_alloys_produces_mult || 0) +
      (totalMods.country_alloys_produces_mult || 0) +
      (totalMods.planet_metallurgists_produces_mult || 0);
    const wfMult =
      (totalMods.pop_bonus_workforce_mult || 0) +
      (isGestalt ? (totalMods.pop_cat_complex_drone_bonus_workforce_mult || 0) : 0) +
      (totalMods.metallurgist_jobs_bonus_workforce_mult || 0);
    const upkMult = (totalMods.planet_metallurgists_upkeep_mult || 0) + (totalMods.planet_jobs_upkeep_mult || 0);
    const finalAlloy = baseAlloy * Math.max(0.1, 1 + alloyMult) * Math.max(0.1, 1 + wfMult);
    const finalUpk = Math.max(0.5, baseUpk * Math.max(0.1, 1 + upkMult));
    const metrics = [
      { label: "基础合金", value: `${baseAlloy.toFixed(2)}`, cls: "good" },
      { label: "加成后合金", value: `${finalAlloy.toFixed(2)} (${formatModifierValue("planet_metallurgists_produces_mult", alloyMult)})`, cls: "good" },
      { label: `${baseUpkRes}维护`, value: `${finalUpk.toFixed(1)}`, cls: "bad" },
    ];
    const mPhy = totalMods.planet_metallurgists_physics_research_produces_add || 0;
    const mSoc = totalMods.planet_metallurgists_society_research_produces_add || 0;
    const mEng = totalMods.planet_metallurgists_engineering_research_produces_add || 0;
    if (mPhy + mSoc + mEng > 0) {
      metrics.push({ label: "熔炉科研", value: `物${mPhy.toFixed(1)}/社${mSoc.toFixed(1)}/工${mEng.toFixed(1)}`, cls: "good" });
    }
    return { name, tag: `planet_metallurgists · 工业${isCatalytic ? "（催化）" : ""}`, metrics };
  };

  // 通用：三系科研岗位（源自 02_specialist_jobs.txt & 04_gestalt_jobs.txt，每系基础 3.0）
  const buildResearchCard = () => {
    const name = isMachineEmp ? "计算子个体" : isHive ? "脑波子个体" : "研究人员";
    const baseCommon =
      (totalMods.planet_jobs_produces_mult || 0) +
      (!isGestalt ? (totalMods.planet_jobs_specialist_produces_mult || 0) : 0);
    const baseWf =
      (totalMods.pop_bonus_workforce_mult || 0) +
      (isGestalt ? (totalMods.pop_cat_complex_drone_bonus_workforce_mult || 0) : 0) +
      (totalMods.researcher_jobs_bonus_workforce_mult || 0);
    const calcSci = (addKey1, addKey2, multKey1, multKey2, wfKey) => {
      const base = 3 + (totalMods[addKey1] || 0) + (totalMods[addKey2] || 0);
      const mult = baseCommon + (totalMods[multKey1] || 0) + (totalMods[multKey2] || 0);
      const wf = baseWf + (totalMods[wfKey] || 0);
      return base * Math.max(0.1, 1 + mult) * Math.max(0.1, 1 + wf);
    };
    const phy = calcSci("planet_physicists_physics_research_produces_add", "planet_researchers_physics_research_produces_add", "planet_jobs_physics_research_produces_mult", "planet_physicists_produces_mult", "physicist_jobs_bonus_workforce_mult");
    const soc = calcSci("planet_biologists_society_research_produces_add", "planet_researchers_society_research_produces_add", "planet_jobs_society_research_produces_mult", "planet_biologists_produces_mult", "biologist_jobs_bonus_workforce_mult");
    const eng = calcSci("planet_engineers_engineering_research_produces_add", "planet_researchers_engineering_research_produces_add", "planet_jobs_engineering_research_produces_mult", "planet_engineers_produces_mult", "engineer_jobs_bonus_workforce_mult");
    const upkTxt = isMachineEmp ? "能量 3.0" : isHive ? "矿物 4.0" : "消费品 1.5";
    return {
      name: `${name}（物/社/工）`,
      tag: "planet_researchers · 科研（基础各 3.0）",
      metrics: [
        { label: "物理产出", value: `${phy.toFixed(2)}`, cls: "good" },
        { label: "社会产出", value: `${soc.toFixed(2)}`, cls: "good" },
        { label: "工程产出", value: `${eng.toFixed(2)}`, cls: "good" },
        { label: "基础维护", value: upkTxt, cls: "bad" },
      ],
    };
  };

  // 通用：军事容量岗位（源自 soldier & warrior_drone，基础 +4 海军容量）
  const buildSoldierCard = () => {
    const baseCap = 4 + (totalMods.job_soldier_naval_cap_add || 0);
    const capMult = totalMods.country_naval_cap_mult || 0;
    const effCap = baseCap * Math.max(0.1, 1 + capMult);
    const sUnity = totalMods.planet_soldiers_unity_produces_add || 0;
    const metrics = [
      { label: "基础海军容量", value: `+${baseCap}`, cls: "good" },
      { label: "等效海军容量", value: `+${effCap.toFixed(2)}`, cls: "good" },
      { label: "稳定度", value: "+0.15", cls: "good" },
      { label: "合金维护", value: "1.0", cls: "bad" },
    ];
    if (sUnity > 0) metrics.push({ label: "附带凝聚力", value: `+${sUnity.toFixed(1)}`, cls: "good" });
    return {
      name: isGestalt ? "作战子个体" : "士兵",
      tag: "planet_soldiers · 军事容量",
      metrics,
    };
  };

  if (isGestalt) {
    const baseUnity = 3 + (isMemorialistGestalt ? 0.5 : 0);
    const unityMult = (totalMods.country_unity_produces_mult || 0) + (totalMods.planet_jobs_unity_produces_mult || 0);
    const wfMult = (totalMods.pop_bonus_workforce_mult || 0) + (totalMods.pop_cat_complex_drone_bonus_workforce_mult || 0);
    const finalUnity = baseUnity * Math.max(0.1, 1 + unityMult) * Math.max(0.1, 1 + wfMult);
    const upk = isMachineEmp
      ? "能量 4.0"
      : (STATE.species === "LITHOID" || STATE.speciesClass === "INF")
        ? "矿物 2.0 + 能量 2.0"
        : "食物 2.0 + 能量 2.0";
    return [
      {
        name: isHive ? (isMemorialistGestalt ? "编年子个体" : "突触雄蜂") : (isMemorialistGestalt ? "编年子个体" : "协调子个体"),
        tag: "格式塔凝聚力岗位（每 100 人口）",
        metrics: [
          { label: "基础凝聚力", value: `+${baseUnity.toFixed(1)}`, cls: "good" },
          { label: "加成后凝聚力", value: `${finalUnity.toFixed(2)}`, cls: "good" },
          { label: "基础维护", value: upk, cls: "bad" },
        ],
      },
      buildAlloyCard(),
      buildResearchCard(),
      buildSoldierCard(),
    ];
  }

  const isCorp = STATE.authority === "auth_corporate";
  const isSpiritualist = computeEthicWeight("spiritualist") > 0;
  const isMemorialist = hasCivic("civic_memorialist");
  const isDeathCult = hasCivic("civic_death_cult") || hasCivic("civic_death_cult_corporate");
  const isHighPriest = hasCivic("civic_exalted_priesthood") || STATE.env.citadel;
  const isTechnophant = STATE.origin === "origin_cybernetic_creed";
  const isNoble = hasCivic("civic_aristocratic_elite");
  const isMerchant = hasCivic("civic_merchant_guilds");

  // 1) 官僚系岗位（bureaucrat + swap_type 叠加）
  let bName = "行政官僚";
  const bTags = ["planet_bureaucrats"];
  if (isCorp) bName = "经理";
  if (isSpiritualist && !isCorp) {
    bName = "祭司";
    bTags.push("灵能光环");
  }
  if (isDeathCult) bName = isCorp ? "死亡经理" : "死亡祭司";
  if (isMemorialist) {
    bName = isSpiritualist ? "死亡书录官（叠加祭司）" : "死亡书录官";
  }

  let bUnity = 3;
  let bTrade = isCorp ? 2 : 0;
  let bSoc = 0;
  let bPhy = 0;
  let bEng = 0;
  let bStab = 0;
  let bAmen = 0;
  let bCgUpkeep = 2;

  if (isSpiritualist && !isCorp) bAmen += 200;
  if (isDeathCult) {
    bUnity -= 1;
    bSoc += 0.5;
  }

  // 来自国策与全局修正的 planet_bureaucrats_*_add
  bUnity += totalMods.planet_bureaucrats_unity_produces_add || 0;
  bStab += totalMods.planet_bureaucrats_stability_produces_add || 0;

  // 信念堡垒
  if (STATE.env.citadel && isSpiritualist) {
    bUnity += 1;
    if (STATE.env.ringworld) bUnity += 0.5;
    bCgUpkeep += 1;
  }

  // 记念主义思潮叠加（ethic_job_resources_memorialist + modifiers）
  let bNaval = 0;
  let bEdictFund = 0;
  if (isMemorialist) {
    bStab += 0.2;
    const wSp = computeEthicWeight("spiritualist");
    const wMa = computeEthicWeight("materialist");
    const wEg = computeEthicWeight("egalitarian");
    const wMi = computeEthicWeight("militarist");
    const wPa = computeEthicWeight("pacifist");
    const wAu = computeEthicWeight("authoritarian");
    if (wSp) bUnity += 0.25 * wSp;
    if (wMa) {
      bPhy += 0.1 * wMa;
      bSoc += 0.1 * wMa;
      bEng += 0.1 * wMa;
    }
    if (wEg) bTrade += 0.5 * wEg;
    if (wMi) bNaval += 0.125 * wMi;
    if (wPa) bAmen += 100 * wPa;
    if (wAu) bEdictFund += 1 * wAu;
  }

  // 维护费倍率与产出倍率汇总
  let upkeepMult = totalMods.planet_bureaucrats_upkeep_mult || 0;
  let unityMult = (totalMods.country_unity_produces_mult || 0) + (totalMods.planet_jobs_unity_produces_mult || 0);
  if (STATE.env.memorialLevel > 0 && isMemorialist) {
    upkeepMult -= 0.05 * STATE.env.memorialLevel;
    unityMult += 0.05 * STATE.env.memorialLevel;
  }
  // 仅使用游戏脚本中真实存在的岗位效率键（specialist/worker_jobs_bonus_workforce_mult 在 v4.6.2 不存在，已移除）
  const workforceMult =
    (totalMods.bureaucrat_jobs_bonus_workforce_mult || 0) +
    (totalMods.pop_bonus_workforce_mult || 0);

  const finalUpkeep = Math.max(0.2, bCgUpkeep * Math.max(0.1, 1 + upkeepMult));
  const finalUnity = bUnity * (1 + unityMult) * (1 + workforceMult);

  const bMetrics = [
    { label: "基础凝聚力", value: `${bUnity.toFixed(2)}`, cls: "good" },
    { label: "加成后凝聚力", value: `${finalUnity.toFixed(2)}`, cls: "good" },
    { label: "消费品维护", value: `${finalUpkeep.toFixed(2)} (${formatModifierValue("planet_bureaucrats_upkeep_mult", upkeepMult)})`, cls: upkeepMult < 0 ? "good" : "bad" },
  ];
  if (bStab > 0) bMetrics.push({ label: "稳定度", value: `+${bStab.toFixed(2)}`, cls: "good" });
  if (bAmen > 0) bMetrics.push({ label: "舒适度", value: `+${bAmen}`, cls: "good" });
  if (bTrade > 0) bMetrics.push({ label: "贸易额", value: `+${bTrade.toFixed(2)}`, cls: "good" });
  if (bPhy + bSoc + bEng > 0) bMetrics.push({ label: "科研", value: `物${bPhy.toFixed(1)}/社${bSoc.toFixed(1)}/工${bEng.toFixed(1)}`, cls: "good" });
  if (bEdictFund > 0) bMetrics.push({ label: "法令经费", value: `+${bEdictFund}`, cls: "good" });
  if (bNaval > 0) bMetrics.push({ label: "海军容量", value: `+${bNaval.toFixed(2)}`, cls: "good" });

  // 2) 统治者岗位（politician + swap_type）
  let pName = isCorp ? "企业高管" : "政客";
  let pUnity = 5;
  let pTrade = isCorp ? 4 : 0;
  let pEng = 0;
  let pStab = 0;
  let pAmen = 300;
  if (isTechnophant) {
    pName = "科技显圣师";
    pEng += 2;
    pAmen += 200;
  } else if (isHighPriest && isNoble) {
    pName = "神圣贵族";
    pUnity += 1;
    pStab += 0.5;
  } else if (isHighPriest) {
    pName = "大司祭";
    pUnity += 1;
  } else if (isNoble) {
    pName = "贵族";
    pStab += 0.5;
  } else if (isMerchant) {
    pName = "商人";
    pUnity -= 1.5;
    pTrade += 6;
  }

  const pMetrics = [
    { label: "基础凝聚力", value: `${pUnity.toFixed(1)}`, cls: "good" },
    { label: "舒适度", value: `+${pAmen}`, cls: "good" },
    { label: "消费品维护", value: "3.0", cls: "bad" },
  ];
  if (pStab > 0) pMetrics.push({ label: "稳定度", value: `+${pStab}`, cls: "good" });
  if (pTrade > 0) pMetrics.push({ label: "贸易额", value: `+${pTrade}`, cls: "good" });
  if (pEng > 0) pMetrics.push({ label: "工程研究", value: `+${pEng}`, cls: "good" });

  return [
    { name: bName, tag: bTags.join(" · "), metrics: bMetrics },
    { name: pName, tag: "planet_politicians · 统治者", metrics: pMetrics },
    buildAlloyCard(),
    buildResearchCard(),
    buildSoldierCard(),
  ];
}

// ================= 渲染构筑模拟器 =================
const HAB_OPTIONS_BIO = [
  { id: "trait_pc_desert_preference", label: "沙漠", pc: "pc_desert" },
  { id: "trait_pc_arid_preference", label: "干旱", pc: "pc_arid" },
  { id: "trait_pc_savannah_preference", label: "草原", pc: "pc_savannah" },
  { id: "trait_pc_tropical_preference", label: "热带", pc: "pc_tropical" },
  { id: "trait_pc_continental_preference", label: "陆地", pc: "pc_continental" },
  { id: "trait_pc_ocean_preference", label: "海洋", pc: "pc_ocean" },
  { id: "trait_pc_arctic_preference", label: "极地", pc: "pc_arctic" },
  { id: "trait_pc_tundra_preference", label: "苔原", pc: "pc_tundra" },
  { id: "trait_pc_alpine_preference", label: "高山", pc: "pc_alpine" },
  { id: "trait_pc_volcanic_preference", label: "火山", pc: "pc_volcanic" },
];

const HAB_OPTIONS_MACHINE = [
  { id: "trait_dry_planet_preference", label: "干燥", pc: "pc_arid" },
  { id: "trait_wet_planet_preference", label: "潮湿", pc: "pc_continental" },
  { id: "trait_cold_planet_preference", label: "寒冷", pc: "pc_arctic" },
  { id: "trait_volcanic_planet_preference", label: "火山", pc: "pc_volcanic" },
];

// 起源固定母星偏好（源码 00_origins.txt 的 habitability_preference）→ 各原型对应的宜居偏好特质
// 生物/岩石用 trait_pc_*_preference；机械用 trait_machine_pc_*_preference / trait_*_planet_preference。
// 机械没有海洋偏好特质，海洋机械起源（origin_ocean_machines）借用 pc_ocean 的偏好特质作 planet_class 标记。
const ORIGIN_PREF_TRAITS = {
  BIOLOGICAL: {
    pc_ocean: "trait_pc_ocean_preference",
    pc_volcanic: "trait_pc_volcanic_preference",
    pc_habitat: "trait_pc_habitat_preference",
    pc_shattered_ring_habitable: "trait_pc_shattered_ring_habitable_preference",
    pc_gaia: "trait_pc_gaia_preference",
  },
  MACHINE: {
    pc_ocean: "trait_pc_ocean_preference",
    pc_volcanic: "trait_volcanic_planet_preference",
    pc_habitat: "trait_machine_habitat_planet_preference",
    pc_shattered_ring_habitable: "trait_machine_pc_shattered_ring_habitable_preference",
    pc_gaia: "trait_machine_pc_gaia_preference",
  },
};
const ORIGIN_PREF_LABELS = {
  pc_ocean: "海洋",
  pc_volcanic: "火山",
  pc_habitat: "居住站",
  pc_shattered_ring_habitable: "破碎之环",
  pc_gaia: "盖亚",
};

function getOriginHabitabilityPref(ctx = STATE) {
  const orig = DB.origins.find((x) => x.id === ctx.origin);
  return orig?.habitability_preference || "";
}

function getOriginPrefHabOption(ctx = STATE) {
  const pc = getOriginHabitabilityPref(ctx);
  if (!pc) return null;
  const isMachine = (ctx.species || "") === "MACHINE" || ctx.speciesClass === "MACHINE";
  const table = isMachine ? ORIGIN_PREF_TRAITS.MACHINE : ORIGIN_PREF_TRAITS.BIOLOGICAL;
  const id = table[pc];
  if (!id || !DB.species_traits.some((t) => t.id === id)) return null;
  // 优先使用真实星球类别官方中文名（数据驱动），缺失时回退硬编码标签
  const planetName = (DB.planet_classes || []).find((p) => p.id === pc)?.name;
  return { id, label: planetName || ORIGIN_PREF_LABELS[pc] || pc, pc };
}

// 选中起源后把母星偏好切到起源固定值（海洋天堂→海洋、虚空居者→居住站、破碎之环→环形世界…）
function applyOriginHabitability(ctx = STATE) {
  const pref = getOriginPrefHabOption(ctx);
  if (pref) ctx.habitability = pref.id;
}

function getValidHabOptions(ctx = STATE) {
  const sc = getSpeciesClassObj(ctx);
  let opts;
  if (sc?.archetype === "MACHINE") {
    opts = [...HAB_OPTIONS_MACHINE];
  } else {
    const removed = new Set(sc?.removed_planet_types || []);
    const added = new Set(sc?.added_planet_types || []);
    opts = HAB_OPTIONS_BIO.filter((opt) => {
      if (removed.has(opt.pc)) return false;
      if (opt.pc === "pc_volcanic" && !added.has("pc_volcanic")) return false;
      return true;
    });
  }
  // 起源固定偏好不在标准列表时（居住站/破碎之环/盖亚/机械海洋）追加为可选项
  const pref = getOriginPrefHabOption(ctx);
  if (pref && !opts.some((o) => o.pc === pref.pc)) opts = [pref, ...opts];
  return opts;
}

// 详情与选择按钮并列。打开详情不会选择条目，筛选或重绘时按条目保留展开状态。
const expandedChoices = new Set();
function choiceDetails(group, item, check, mods = item.modifiers) {
  const key = escapeHtml(group + ":" + item.id);
  const values = Object.entries(mods || {})
    .filter(([, value]) => typeof value === "number")
    .map(([name, value]) => modLabel(name) + " " + formatModifierValue(name, value));
  const lines = [...new Set([item.effect_desc, item.desc, values.join(" · ")].filter(Boolean))];
  const reasons = check?.reasons?.join("；");
  return `<details class="choice-details" data-choice-key="${key}" ${expandedChoices.has(group + ":" + item.id) ? "open" : ""}>
    <summary aria-label="${escapeHtml(item.name)}详情">详情</summary>
    <div>${lines.map(line => `<p>${escapeHtml(line)}</p>`).join("")}
      ${reasons ? `<p class="choice-err">${escapeHtml(reasons)}</p>` : ""}
      <code>${escapeHtml(item.id)}</code>
    </div>
  </details>`;
}

// 用简化轮廓区分物种，中文名称始终可见。
const SPECIES_MARKS = {
  HUM: "M7 8a5 5 0 1 1 10 0A5 5 0 0 1 7 8Zm-4 13a9 6 0 0 1 18 0",
  MAM: "m3 3 6 4h6l6-4-2 13-7 5-7-5Zm4 8 2 1m8-1-2 1m-5 3h4l-2 2Z",
  REP: "M2 12Q12 0 22 12 12 24 2 12Zm10-6 2 6-2 6-2-6Z",
  AVI: "M2 4q10 0 12 6l3-3 5 3-4 1q-1 8-13 9l4-4Zm4 3 6 6",
  ART: "M8 10a4 4 0 1 1 8 0v5a4 5 0 1 1-8 0zm4 0v9M8 10h8M6 4l3 3m9-3-3 3M8 12H4l-2-2m14 2h4l2-2M8 15H5l-2 4m13-4h3l2 4",
  MOL: "M12 20a9 9 0 1 1 8-5q-3 6-10 2a5 5 0 1 1 6-5q-1 3-4 2t0-4",
  FUN: "M2 13C2 0 22 0 22 13H2Zm8 0-2 8h8l-2-8M7 10l1-1m5-2 1 1",
  PLANT: "M12 21V10m0 3Q3 13 3 4q9 0 9 9Zm0 4q0-9 9-9 0 9-9 9Z",
  LITHOID: "M12 2 3 8l3 10 6 4 6-4 3-10Zm0 0L8 9l4 13 4-13Zm-9 6 5 1h8l5-1",
  NECROID: "M3 11a9 8 0 0 1 18 0l-1 5-4 1-1 4H9l-1-4-4-1ZM7 11l3 2m7-2-3 2m-2 5v3",
  AQUATIC: "M2 12Q11 0 17 10l5-4v12l-5-4Q11 24 2 12Zm6 0h.5M12 7q3 5 0 10",
  TOX: "M9 3v6l-6 10q-1 2 2 2h14q3 0 2-2L15 9V3M7 3h10M7 14h10M10 17h.5",
  BIOGENESIS_01:"M6 2c0 10 12 10 12 20M18 2C18 12 6 12 6 22M7 5h10M9 9h6m-6 6h6m-8 4h10",
  MINDWARDEN: "m12 2 9 10-9 10-9-10ZM4 12h16m-8-6 3 6-3 6-3-6Z",
  INF: "M12 2q6 4 5 10l3-3q5 13-8 13Q0 21 5 10l3 4q-1-6 4-12Zm0 12q-6 7 0 8 6-1 0-8Z",
  MACHINE: "M5 6h14v13H5zM9 10h6v5H9zM9 3v3m6-3v3M2 10h3m-3 5h3m14-5h3m-3 5h3M9 19v3m6-3v3"
};

function renderSpeciesAndTraits() {
  const scGrid = $("#speciesClassGrid");
  if (!scGrid) return;
  const sc = getSpeciesClassObj();
  if ($("#selectedSpeciesBadge")) $("#selectedSpeciesBadge").textContent = sc ? sc.name : STATE.speciesClass;

  scGrid.innerHTML = DB.species_classes
    .map((c) => {
      return `
      <button type="button" class="choice-card ${c.id === STATE.speciesClass ? "selected" : ""}" data-sclass="${c.id}" aria-pressed="${c.id === STATE.speciesClass}" title="${escapeHtml(c.id)} · ${c.trait_points} 点 / ${c.max_traits} 槽">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SPECIES_MARKS[c.id] || SPECIES_MARKS.HUM}"/></svg>
        <span>${escapeHtml(c.name)}</span>
      </button>`;
    })
    .join("");

  // 气候偏好
  const habGrid = $("#habGrid");
  if (habGrid) {
    const opts = getValidHabOptions();
    const prefOpt = getOriginPrefHabOption();
    if (prefOpt) {
      // 起源固定母星偏好优先（海洋天堂/虚空居者/破碎之环/盖亚播种等），不允许被其它偏好覆盖
      STATE.habitability = prefOpt.id;
    } else if (!opts.some((o) => o.id === STATE.habitability) && opts.length > 0) {
      STATE.habitability = opts[0].id;
    }
    habGrid.innerHTML = opts
      .map(
        (o) =>
          `<button type="button" class="hab-btn ${STATE.habitability === o.id ? "active" : ""}" data-hab="${o.id}">${escapeHtml(o.label)}</button>`
      )
      .join("");
  }

  // 动态点数预算
  const budget = computeTraitBudget(STATE);
  const ptBadge = $("#traitPointsBadge");
  const pkBadge = $("#traitPicksBadge");
  if (ptBadge) {
    ptBadge.textContent = `剩余点数 ${budget.remainingPoints} / ${budget.maxPoints}`;
    ptBadge.className = `badge ${budget.remainingPoints >= 0 ? "badge-ok" : "badge-bad"}`;
  }
  if (pkBadge) {
    pkBadge.textContent = `槽位 ${budget.usedPicks} / ${budget.maxPicks}`;
    pkBadge.className = `badge ${budget.usedPicks <= budget.maxPicks ? "badge-ok" : "badge-bad"}`;
  }
  const subTrait = $("#subtabTraitInfo");
  if (subTrait) {
    subTrait.textContent = `${budget.remainingPoints}点`;
    subTrait.className = `subtab-pill ${budget.remainingPoints < 0 || budget.usedPicks > budget.maxPicks ? "bad" : ""}`;
  }

  // 固有与起源/理念强制附带特质展示
  const innateBar = $("#innateTraitsBar");
  if (innateBar) {
    const pills = [];
    if (sc?.base_trait) {
      pills.push(`<span class="innate-pill">固有 · ${escapeHtml(lookupName("trait", sc.base_trait))}</span>`);
    }
    for (const fid of budget.forced) {
      const fObj = DB.species_traits.find((x) => x.id === fid);
      pills.push(`<span class="innate-pill">附带 · ${escapeHtml(fObj?.name || fid)}（${fObj?.cost ?? 0}点）</span>`);
    }
    innateBar.innerHTML = pills.join("");
  }

  // 特质列表筛选与渲染
  const q = ($("#traitSearch")?.value || "").trim().toLowerCase();
  const listEl = $("#traitList");
  if (!listEl) return;

  const cards = DB.species_traits
    .filter((tr) => !tr.is_habitability && !tr.is_innate)
    .filter((tr) => !tr.hidden && tr.selectable !== false)
    .filter((tr) => STATE.showAdvTraits || tr.is_initial || STATE.traits.includes(tr.id) || budget.forced.includes(tr.id))
    .map((tr) => {
      const selected = STATE.traits.includes(tr.id);
      const isForced = budget.forced.includes(tr.id);
      const chk = checkTraitValidity(tr, STATE);
      const costInfo = getTraitCost(tr, STATE);
      return { tr, selected, isForced, chk, cost: costInfo.cost, costNotes: costInfo.notes };
    })
    .filter(({ tr, selected, isForced, chk, cost }) => {
      if (STATE.traitFilter === "pos" && cost <= 0) return false;
      if (STATE.traitFilter === "neg" && cost >= 0) return false;
      if (STATE.traitFilter === "zero" && cost !== 0) return false;
      if (q) {
        const modTxt = Object.keys(tr.modifiers || {}).map((k) => modLabel(k)).join(" ");
        const hay = `${tr.name} ${tr.id} ${tr.desc || ""} ${tr.effect_desc || ""} ${modTxt}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (STATE.onlyValidTraits && !chk.ok && !selected && !isForced) return false;
      return true;
    })
    .sort(
      (a, b) =>
        Number(b.selected || b.isForced) - Number(a.selected || a.isForced) ||
        Number(b.chk.ok) - Number(a.chk.ok) ||
        b.cost - a.cost
    );

  listEl.innerHTML = cards
    .map(({ tr, selected, isForced, chk, cost, costNotes }) => {
      const costCls = cost > 0 ? "trait-pos" : cost < 0 ? "trait-neg" : "trait-zero";
      const costText = cost > 0 ? `${cost}费` : cost < 0 ? `+${Math.abs(cost)}点` : "0费";
      const modPreview = Object.entries(tr.modifiers || {})
        .slice(0, 2)
        .map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`)
        .join(" · ");
      const subText = modPreview || tr.effect_desc || tr.desc || tr.id;
      const noteText = costNotes.length ? ` · ${costNotes.join(" / ")}` : "";
      return `
      <div class="choice-entry">
      <button type="button" class="choice-card ${selected || isForced ? "selected" : ""} ${chk.ok ? "" : "invalid"}" data-trait="${tr.id}" ${isForced ? "disabled" : ""}>
        <span class="choice-title">
          <span>${escapeHtml(tr.name)}${isForced ? "（附带）" : ""}</span>
          <span class="cost-dot ${costCls}">${costText}</span>
        </span>
        <span class="choice-sub">${escapeHtml(subText + noteText)}</span>
        ${!chk.ok ? `<span class="choice-err">${escapeHtml(chk.reasons[0])}</span>` : ""}
      </button>
      ${choiceDetails("trait", tr, chk)}
      </div>`;
    })
    .join("");
}

function renderSecondarySpecies() {
  const card = $("#secondaryCard");
  if (!card) return;
  const rule = getSecondaryRule();
  const badge = $("#secondaryBadge");
  const hint = $("#secondaryHint");
  const emptyGuide = $("#secondaryEmptyGuide");
  const body = $("#secondaryBody");
  const head = $("#secondaryCardHead");
  const ind = $("#secondaryCollapseInd");
  const isOpen = Boolean(STATE.secondaryOpen);

  card.classList.toggle("is-collapsed", !isOpen);
  if (head) head.setAttribute("aria-expanded", String(isOpen));
  if (ind) ind.textContent = isOpen ? "收起 ▴" : "展开 ▾";

  if (!rule) {
    card.classList.remove("has-rule");
    if (badge) {
      badge.textContent = "无需副物种";
      badge.className = "badge";
    }
    if (hint) {
      hint.textContent = "当前起源/理念不要求副物种；协同进化、噬尸、机仆、同化者与永无止境巡航可在此独立捏选第二物种。";
      hint.hidden = !isOpen;
    }
    if (emptyGuide) emptyGuide.hidden = !isOpen;
    if (body) body.hidden = true;
    return;
  }

  card.classList.add("has-rule");
  if (emptyGuide) emptyGuide.hidden = true;
  const classes = DB.species_classes.filter((c) => rule.allowedArchetypes.includes(c.archetype));
  if (!classes.some((c) => c.id === STATE.secondary.classId) && classes.length > 0) {
    STATE.secondary.classId = classes[0].id;
    STATE.secondary.archetype = classes[0].archetype;
  }
  const sc = getSecondaryClassObj();
  const budget = computeSecondaryBudget();
  const pseudoCtx = getSecondaryPseudoCtx();
  let secConflicts = 0;
  for (const tid of STATE.secondary.traits) {
    const tr = DB.species_traits.find((x) => x.id === tid);
    if (tr && !checkTraitValidity(tr, pseudoCtx).ok) secConflicts += 1;
  }
  const hasIssue = budget.remainingPoints < 0 || budget.usedPicks > budget.maxPicks || secConflicts > 0;
  if (badge) {
    badge.textContent = `${rule.label} · ${sc?.name || ""} · 点数 ${budget.spentPoints}/${budget.maxPoints} · 槽位 ${budget.usedPicks}/${budget.maxPicks}${secConflicts ? ` · ${secConflicts}冲突` : ""}`;
    badge.className = `badge ${hasIssue ? "badge-bad" : "badge-ok"}`;
  }
  if (hint) {
    hint.textContent = rule.note;
    hint.hidden = !isOpen;
  }
  if (body) body.hidden = !isOpen;
  if (!isOpen) return;

  const scGrid = $("#secondaryClassGrid");
  if (scGrid) {
    scGrid.innerHTML = classes
      .map(
        (c) => `
        <button type="button" class="choice-card ${c.id === STATE.secondary.classId ? "selected" : ""}" data-sclass2="${c.id}">
          <span class="choice-title"><span>${escapeHtml(c.name)}</span></span>
          <span class="choice-sub">${escapeHtml(c.id)} · ${c.trait_points}点/${c.max_traits}槽</span>
        </button>`
      )
      .join("");
  }

  const pseudo = getSecondaryPseudoCtx();
  const opts = getValidHabOptions(pseudo);
  if (!opts.some((o) => o.id === STATE.secondary.habitability) && opts.length > 0) {
    STATE.secondary.habitability = opts[0].id;
  }
  const habGrid = $("#secondaryHabGrid");
  if (habGrid) {
    habGrid.innerHTML = opts
      .map(
        (o) =>
          `<button type="button" class="hab-btn ${STATE.secondary.habitability === o.id ? "active" : ""}" data-hab2="${o.id}">${escapeHtml(o.label)}</button>`
      )
      .join("");
  }

  const ptBadge = $("#secondaryPointsBadge");
  const pkBadge = $("#secondaryPicksBadge");
  if (ptBadge) {
    ptBadge.textContent = `点数 ${budget.spentPoints} / ${budget.maxPoints}`;
    ptBadge.className = `badge ${budget.remainingPoints >= 0 ? "badge-ok" : "badge-bad"}`;
  }
  if (pkBadge) {
    pkBadge.textContent = `槽位 ${budget.usedPicks} / ${budget.maxPicks}`;
    pkBadge.className = `badge ${budget.usedPicks <= budget.maxPicks ? "badge-ok" : "badge-bad"}`;
  }

  const innateBar = $("#secondaryInnateBar");
  if (innateBar) {
    const pills = [];
    if (sc?.base_trait) pills.push(`<span class="innate-pill">固有 · ${escapeHtml(lookupName("trait", sc.base_trait))}</span>`);
    for (const fid of budget.forced) {
      const fObj = DB.species_traits.find((x) => x.id === fid);
      pills.push(`<span class="innate-pill">附带 · ${escapeHtml(fObj?.name || fid)}（${fObj?.cost ?? 0}点）</span>`);
    }
    innateBar.innerHTML = pills.join("");
  }

  const q = ($("#secondaryTraitSearch")?.value || "").trim().toLowerCase();
  const listEl = $("#secondaryTraitList");
  if (!listEl) return;
  const cards = DB.species_traits
    .filter((tr) => !tr.is_habitability && !tr.is_innate)
    .filter((tr) => !tr.hidden && tr.selectable !== false)
    .filter((tr) => STATE.showAdvTraits || tr.is_initial || STATE.secondary.traits.includes(tr.id) || budget.forced.includes(tr.id))
    .map((tr) => {
      const selected = STATE.secondary.traits.includes(tr.id);
      const isForced = budget.forced.includes(tr.id);
      const chk = checkTraitValidity(tr, pseudoCtx);
      const costInfo = getTraitCost(tr, pseudoCtx);
      return { tr, selected, isForced, chk, cost: costInfo.cost, costNotes: costInfo.notes };
    })
    .filter(({ tr, selected, isForced, chk, cost }) => {
      // 与主物种一致应用 正面/负面/0费 筛选（此前副物种列表不响应筛选按钮）
      if (STATE.traitFilter === "pos" && cost <= 0) return false;
      if (STATE.traitFilter === "neg" && cost >= 0) return false;
      if (STATE.traitFilter === "zero" && cost !== 0) return false;
      if (STATE.onlyValidTraits && !chk.ok && !selected && !isForced) return false;
      if (q) {
        const hay = `${tr.name} ${tr.id} ${tr.desc || ""} ${tr.effect_desc || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort(
      (a, b) =>
        Number(b.selected || b.isForced) - Number(a.selected || a.isForced) ||
        Number(b.chk.ok) - Number(a.chk.ok) ||
        b.cost - a.cost
    );

  listEl.innerHTML = cards
    .map(({ tr, selected, isForced, chk, cost, costNotes }) => {
      const costCls = cost > 0 ? "trait-pos" : cost < 0 ? "trait-neg" : "trait-zero";
      const costText = cost > 0 ? `${cost}费` : cost < 0 ? `+${Math.abs(cost)}点` : "0费";
      const noteText = costNotes.length ? ` · ${costNotes.join(" / ")}` : "";
      return `
      <div class="choice-entry">
      <button type="button" class="choice-card ${selected || isForced ? "selected" : ""} ${chk.ok ? "" : "invalid"}" data-trait2="${tr.id}" ${isForced ? "disabled" : ""}>
        <span class="choice-title">
          <span>${escapeHtml(tr.name)}${isForced ? "（附带）" : ""}</span>
          <span class="cost-dot ${costCls}">${costText}</span>
        </span>
        <span class="choice-sub">${escapeHtml(tr.effect_desc || tr.desc || tr.id)}${escapeHtml(noteText)}</span>
        ${!chk.ok ? `<span class="choice-err">${escapeHtml(chk.reasons[0])}</span>` : ""}
      </button>
      ${choiceDetails("trait2", tr, chk)}
      </div>`;
    })
    .join("");
}

function checkCitizenshipValidity(citId, ctx = STATE) {
  if (!ctx.authority) return { ok: true, reasons: [] };
  const isMachineEmp = ctx.authority === "auth_machine_intelligence";
  if (isMachineEmp) {
    if (citId !== "citizenship_full_machine") {
      return { ok: false, reasons: ["机械智能政体创始物种仅限【机械融合】"] };
    }
    return { ok: true, reasons: [] };
  }
  if (citId === "citizenship_full_machine") {
    return { ok: false, reasons: ["仅限机械智能政体"] };
  }
  if (["citizenship_limited", "citizenship_slavery", "citizenship_robot_servitude", "citizenship_purge"].includes(citId)) {
    return { ok: false, reasons: ["源码限制：创始主物种不可限制/奴役/净化自身（仅对异族/副物种生效）"] };
  }
  return { ok: true, reasons: [] };
}

function renderRulerAndRights() {
  const rulerObj = RULER_TRAIT_OPTIONS.find((r) => r.id === STATE.rulerTrait);
  const rightsObj = CITIZENSHIP_OPTIONS.find((r) => r.id === STATE.citizenship);
  const badge = $("#rulerRightsBadge");
  if (badge) badge.textContent = `${rulerObj?.name || "未选"} · ${rightsObj?.name || "未选"}`;
  const rulerGrid = $("#rulerTraitGrid");
  if (rulerGrid) {
    rulerGrid.innerHTML = RULER_TRAIT_OPTIONS.map(
      (r) => `
      <button type="button" class="choice-card ${STATE.rulerTrait === r.id ? "selected" : ""}" data-ruler="${r.id}">
        <span class="choice-title"><span>${escapeHtml(r.name)}</span></span>
        <span class="choice-sub">${escapeHtml(r.desc)}</span>
      </button>`
    ).join("");
  }
  const rightsGrid = $("#citizenshipGrid");
  if (rightsGrid) {
    rightsGrid.innerHTML = CITIZENSHIP_OPTIONS.map((r) => {
      const chk = checkCitizenshipValidity(r.id, STATE);
      return `
      <button type="button" class="choice-card ${STATE.citizenship === r.id ? "selected" : ""} ${chk.ok ? "" : "invalid"}" data-citizenship="${r.id}">
        <span class="choice-title"><span>${escapeHtml(r.name)}</span></span>
        <span class="choice-sub">${escapeHtml(r.desc)}</span>
        ${!chk.ok ? `<span class="choice-err">${escapeHtml(chk.reasons[0])}</span>` : ""}
      </button>`;
    }).join("");
  }
}

function collectSpeciesMods(traitIds) {
  const mods = {};
  for (const tid of traitIds) {
    const tr = DB.species_traits.find((x) => x.id === tid);
    if (!tr || tr.is_habitability) continue;
    for (const [k, v] of Object.entries(tr.modifiers || {})) {
      if (typeof v === "number") mods[k] = (mods[k] || 0) + v;
    }
  }
  return mods;
}

function renderSpeciesEconomy(founderPreview = null) {
  const host = $("#speciesEconomyOutput");
  if (!host) return;
  const cards = [];
  // 仅保留游戏脚本真实存在的修正键（旧键 pop_*_upkeep_mult 在 v4.6.2 中不存在，已移除）
  const upkeepKeys = {
    food: ["planet_pops_organics_food_upkeep_mult"],
    minerals: ["planet_pops_organics_minerals_upkeep_mult"],
    energy: ["planet_pops_organics_energy_upkeep_mult"],
    alloys: ["planet_pops_organics_alloys_upkeep_mult"],
  };
  const baseUpkeep = {
    BIOLOGICAL: { food: 1 },
    LITHOID: { minerals: 1 },
    MACHINE: { energy: 0.5 },
  };
  const addUpkeepCard = (name, tag, archetype, traitIds) => {
    const mods = collectSpeciesMods(traitIds);
    const general = 1 + (mods.pop_upkeep_mult || 0) + (mods.planet_pops_upkeep_mult || 0);
    const base = baseUpkeep[archetype] || baseUpkeep.BIOLOGICAL;
    const metrics = [];
    for (const [res, keys] of Object.entries(upkeepKeys)) {
      if (!base[res]) continue;
      const mult = Math.max(0, general + keys.reduce((acc, k) => acc + (mods[k] || 0), 0));
      metrics.push({ label: `${res === "food" ? "食物" : res === "minerals" ? "矿物" : res === "energy" ? "能量币" : "合金"}维护`, value: (100 * base[res] * mult).toFixed(1), cls: "bad" });
    }
    if (!metrics.length) metrics.push({ label: "维护", value: "0.0", cls: "good" });
    cards.push({ name, tag, metrics });
  };

  addUpkeepCard("创始物种", "每 100 人口单位", STATE.species || "BIOLOGICAL", getAllSpeciesTraitIds());
  const rule = getSecondaryRule();
  if (rule) {
    addUpkeepCard(rule.label, "副物种 · 每 100 人口单位", STATE.secondary.archetype || "BIOLOGICAL", getSecondaryTraitIds());
  }

  const primaryMods = collectSpeciesMods(getAllSpeciesTraitIds());
  const growthSource = founderPreview || primaryMods;
  const growthKeys = ["logistic_growth_mult", "bonus_pop_growth_mult", "pop_growth_mult"];
  const growth = growthKeys.reduce((acc, k) => acc + (growthSource[k] || 0), 0);
  const pc = getCurrentPlanetClass();
  // 宜居偏好特质本身属于可宜居特质，collectSpeciesMods 会跳过它，这里单独读取
  const habTrait = DB.species_traits.find((x) => x.id === STATE.habitability);
  const habit = pc ? habTrait?.modifiers?.[`${pc}_habitability`] || 0 : 0;
  const tolerance = primaryMods.pop_environment_tolerance || 0;
  const allHabOpts = [...HAB_OPTIONS_BIO, ...HAB_OPTIONS_MACHINE, ...Object.values(ORIGIN_PREF_LABELS).map((label, i) => ({ label, pc: Object.keys(ORIGIN_PREF_LABELS)[i] }))];
  const pcLabel = allHabOpts.find((o) => o.pc === pc)?.label || pc;
  const isMachineSpecies = STATE.species === "MACHINE" || STATE.speciesClass === "MACHINE";
  const growthMetric = isMachineSpecies
    ? {
        // 机械物种靠组装而非自然增长：显示每月机械人口组装
        label: "每月机械人口组装",
        value: formatModifierValue("planet_pop_assembly_add", growthSource.planet_pop_assembly_add || 0),
        cls: (growthSource.planet_pop_assembly_add || 0) >= 0 ? "good" : "bad",
      }
    : { label: "增长修正合计", value: formatModifierValue("pop_growth_mult", growth), cls: growth >= 0 ? "good" : "bad" };
  cards.push({
    name: isMachineSpecies ? "人口组装与宜居" : "人口增长与宜居",
    tag: pc ? `${pcLabel}（${pc}）` : "未设置母星偏好",
    metrics: [
      growthMetric,
      { label: "母星宜居性加成", value: `${habit > 0 ? "+" : ""}${Math.round(habit * 100)}%`, cls: habit >= 0 ? "good" : "bad" },
      { label: "环境容忍", value: `${tolerance > 0 ? "+" : ""}${Math.round(tolerance * 100)}%`, cls: tolerance >= 0 ? "good" : "bad" },
    ],
  });

  const allTraits = rule ? [...new Set([...getAllSpeciesTraitIds(), ...getSecondaryTraitIds()])] : getAllSpeciesTraitIds();
  const notes = TRIGGERED_TRAIT_NOTES.filter((n) => n.traits.some((t) => allTraits.includes(t))).map((n) => n.text);
  host.innerHTML = cards
    .map(
      (j) => `
      <div class="job-card">
        <div class="job-card-head">
          <span class="job-name">${escapeHtml(j.name)}</span>
          <span class="job-tag">${escapeHtml(j.tag)}</span>
        </div>
        <div class="job-metrics">
          ${j.metrics.map((m) => `<div class="metric-pill ${m.cls}"><span>${escapeHtml(m.label)}</span><strong>${escapeHtml(m.value)}</strong></div>`).join("")}
        </div>
      </div>`
    )
    .join("") +
    (notes.length
      ? `<div class="job-card triggered-notes"><div class="job-card-head"><span class="job-name">触发型修正提示</span></div><div class="note-list">${notes.map((n) => `<div class="note-item">${escapeHtml(n)}</div>`).join("")}</div></div>`
      : "");
}

const HULL_WEAPON_SIZES = {
  corvette: ["small", "point_defence"],
  frigate: ["small", "torpedo"],
  destroyer: ["small", "medium", "large", "point_defence"],
  cruiser: ["small", "medium", "large", "torpedo", "point_defence"],
  battleship: ["small", "medium", "large", "point_defence", "extra_large"],
  titan: ["large", "titanic"],
  mauler_stage_1: ["small", "torpedo", "point_defence"],
  weaver_stage_1: ["medium", "point_defence"],
  harbinger_stage_1: ["torpedo", "point_defence"],
  stinger_stage_1: ["medium", "large", "extra_large"],
  bio_titan: ["large", "titanic"],
};
const HULL_SECTION_LABELS = { bow: "前段", mid: "中段", stern: "后段" };
const WEAPON_SIZE_LABELS = {
  small: "小型(S)",
  medium: "中型(M)",
  large: "大型(L)",
  torpedo: "鱼雷(G)",
  point_defence: "点防(P)",
  extra_large: "脊峰(X)",
  titanic: "泰坦(T)",
};
const FAUNA_SPECIES_LABELS = {
  space_amoeba: "变形虫",
  tiyanki: "提扬基巨鲸",
  crystalline_entity: "晶簇实体",
  cutholoid: "岩居兽",
  voidworm: "虚空虫",
};
const MUTATION_SIZE_LABELS = {
  small: "小型变异(S)",
  medium: "中型变异(M)",
  large: "大型变异(L)",
  extra_large: "超大型变异(X)",
};
const FAUNA_SLOT_PLANS = {
  balanced: { id: "balanced", label: "均衡 3攻·2防·1特", off: 3, def: 2, uniq: 1 },
  offense: { id: "offense", label: "强攻 4攻·1防·1特", off: 4, def: 1, uniq: 1 },
  tank: { id: "tank", label: "重装 2攻·3防·1特", off: 2, def: 3, uniq: 1 },
};
const FAUNA_RES_LABELS = {
  food: "食物",
  minerals: "矿物",
  rare_crystals: "稀有水晶",
  alloys: "合金",
};

function formatFaunaCost(costObj) {
  const parts = Object.entries(costObj || {})
    .filter(([, v]) => Number(v) > 0)
    .map(([k, v]) => `${FAUNA_RES_LABELS[k] || k} ${Math.round(Number(v))}`);
  return parts.length ? parts.join(" · ") : "—";
}

function getAvailableHulls() {
  const all = DB.ships?.hulls || [];
  const cat = STATE.yardCategory || STATE.shipCategory || "default";
  const filtered = all.filter((h) => !h.shipCategory || h.shipCategory === cat);
  return filtered.length ? filtered : all;
}

function getCurrentHull() {
  const avail = getAvailableHulls();
  let hull = avail.find((h) => h.id === STATE.hullId);
  if (!hull && avail.length > 0) {
    hull = avail[0];
    STATE.hullId = hull.id;
  }
  return hull || null;
}

function getAllowedWeaponSizes(hull = getCurrentHull()) {
  if (hull?.shipCategory === "space_fauna") {
    return [hull.mutationSize || "small"];
  }
  if (Array.isArray(hull?.weaponSizes) && hull.weaponSizes.length > 0) return hull.weaponSizes;
  return HULL_WEAPON_SIZES[hull?.id] || ["small", "medium", "large"];
}

function getWeaponPool(hull = getCurrentHull(), category = hull?.shipCategory || STATE.yardCategory || STATE.shipCategory) {
  const sizes = getAllowedWeaponSizes(hull);
  return (DB.ships?.weapons || []).filter((w) => {
    if (!sizes.includes(w.size)) return false;
    if (category === "space_fauna") {
      return Boolean(w.requiresSpaceFauna);
    }
    if (w.requiresSpaceFauna) return false;
    if (category === "bio_ship") {
      if (w.requiresDefaultShips) return false;
      if (w.bioHullPrefix && hull && !hull.id.startsWith(w.bioHullPrefix)) return false;
      if (Array.isArray(w.excludedBioHulls) && hull && w.excludedBioHulls.some((p) => hull.id.startsWith(p))) return false;
      return true;
    }
    return !w.requiresBioShips;
  });
}

function getCurrentWeapon() {
  const pool = getWeaponPool();
  let w = pool.find((x) => x.id === STATE.weaponId);
  if (!w) {
    w = pool.find((x) => x.family === STATE.weaponFamily) || pool[0];
    if (w) STATE.weaponId = w.id;
  }
  return w || null;
}

function getWeaponCycleDays(w) {
  if (!w || !w.cooldown) return 0;
  const avgWindup = ((w.windupMin || 0) + (w.windupMax || 0)) / 2;
  return (avgWindup + w.cooldown) / 10;
}

function getWeaponDps(w) {
  const cycle = getWeaponCycleDays(w);
  if (!w || cycle <= 0) return 0;
  const avgDmg = ((w.damageMin || 0) + (w.damageMax || 0)) / 2;
  const acc = typeof w.accuracy === "number" ? w.accuracy : 1;
  return (avgDmg * acc) / cycle;
}

function renderFleetPreview() {
  const host = $("#fleetOutput");
  if (!host) return;
  const hull = getCurrentHull();
  const weapon = getCurrentWeapon();
  const entry = $("#shipEntryBadge");
  if (entry) entry.textContent = hull ? `${hull.name} · ${weapon?.name || "未选武器"}` : "未选舰体";
  const cards = [];
  if (hull) {
    const isFaunaHull = hull.shipCategory === "space_fauna";
    const metrics = [
      { label: "舰体值", value: String(hull.hp), cls: "good" },
      ...(isFaunaHull && hull.armor ? [{ label: "天生装甲", value: String(hull.armor), cls: "good" }] : []),
      { label: "速度", value: String(hull.speed), cls: "good" },
      { label: "闪避", value: `${hull.evasion}%`, cls: "good" },
      { label: "舰队占用", value: `${hull.slotSize}`, cls: "bad" },
    ];
    if (isFaunaHull) {
      metrics.push({ label: "变异槽", value: `${hull.mutationSlots || 6} × ${MUTATION_SIZE_LABELS[hull.mutationSize] || hull.mutationSize}`, cls: "good" });
      metrics.push({ label: "克隆造价", value: formatFaunaCost(hull.cloneCost), cls: "bad" });
    }
    cards.push({
      name: hull.name,
      tag: isFaunaHull
        ? `太空兽群 · ${FAUNA_SPECIES_LABELS[hull.faunaSpecies] || "星兽"}`
        : `舰体 · ${(hull.sections || []).map((s) => HULL_SECTION_LABELS[s] || s).join("/") || "标准槽位"}`,
      metrics,
    });
  }
  if (weapon) {
    const isFaunaW = Boolean(weapon.requiresSpaceFauna);
    cards.push({
      name: weapon.name,
      tag: `${weapon.family} · ${(isFaunaW ? MUTATION_SIZE_LABELS[weapon.size] : WEAPON_SIZE_LABELS[weapon.size]) || weapon.size}${isFaunaW ? " · 变异" : ""}`,
      metrics: [
        { label: "日均 DPS", value: getWeaponDps(weapon).toFixed(2), cls: "good" },
        { label: "伤害/周期", value: `${weapon.damageMin}-${weapon.damageMax} / ${getWeaponCycleDays(weapon).toFixed(2)}天`, cls: "good" },
        { label: "射程 · 命中/追踪", value: `${weapon.range} · ${Math.round(weapon.accuracy * 100)}%/${Math.round(weapon.tracking * 100)}%`, cls: "good" },
        { label: isFaunaW ? "能量/克隆成本" : "能量/合金", value: `${weapon.power} / ${Math.round(weapon.cost || 0)}`, cls: "bad" },
      ],
    });
  }
  const prereqs = [...new Set([...(hull?.prerequisites || []), ...(weapon?.prerequisites || [])])];
  if (prereqs.length) {
    cards.push({
      name: "前置科技",
      tag: "控制台可一键解锁",
      metrics: prereqs.map((tid) => ({ label: lookupName("tech", tid), value: tid, cls: "good" })),
    });
  }
  host.innerHTML = cards
    .map(
      (j) => `
      <div class="job-card">
        <div class="job-card-head"><span class="job-name">${escapeHtml(j.name)}</span><span class="job-tag">${escapeHtml(j.tag)}</span></div>
        <div class="job-metrics">${j.metrics.map((m) => `<div class="metric-pill ${m.cls}"><span>${escapeHtml(m.label)}</span><strong>${escapeHtml(m.value)}</strong></div>`).join("")}</div>
      </div>`
    )
    .join("");
}

// ================= 舰船强度模块 =================
// 有效伤害分口径（针对不同敌人目标）：
//   有效伤害分 = 基础DPS（不含命中） × 命中率 × 穿透后防御倍率 × 射程系数
//   命中率 = accuracy − max(0, 目标闪避 − 追踪)，钳制 [0,1]
//   穿透后倍率 = 盾×(1−盾穿透)×对盾倍率 + (甲×(1−甲穿透)+盾×盾穿透)×对甲倍率 + (体+甲×甲穿透)×对体倍率
//   射程系数 = 0.80~1.15（对数插值：射程 10→0.80，250→1.15），只表达先手/开火机会，非战斗模拟
// 性价比 = 有效伤害分 ÷ 合金成本（成本为 0 的特殊组件不计性价比）
//
// 目标敌人档案：防御轮廓来自 v4.6.2 common/global_ship_designs 各敌人舰船设计的防御组件
// （护盾/装甲/船体值归一），闪避来自 common/ship_sizes 的 ship_evasion_add。
const ENEMY_PROFILES = [
  { id: "balanced", name: "均衡（默认）", note: "通用参照：盾/甲/体均衡、闪避 25%", wShield: 1 / 3, wArmor: 1 / 3, wHull: 1 / 3, evasion: 25 },
  // —— 天灾 ——
  { id: "unbidden", name: "异次元天灾", note: "纯护盾、无装甲", wShield: 0.75, wArmor: 0, wHull: 0.25, evasion: 15 },
  { id: "swarm", name: "虫群天灾", note: "无盾无甲纯船体；小虫闪避 65% / 大虫 5%", wShield: 0, wArmor: 0, wHull: 1, evasion: 25 },
  { id: "contingency", name: "机械天灾", note: "盾甲均衡（约 45/45/10），核心为高船体；小机闪避 25% / 大机 10%", wShield: 0.42, wArmor: 0.42, wHull: 0.16, evasion: 15 },
  { id: "ember_crisis", name: "炽焰天灾", note: "盾甲均衡、高船体", wShield: 0.2, wArmor: 0.3, wHull: 0.5, evasion: 0 },
  // —— 帝国舰队 ——
  { id: "fallen_empire", name: "堕落帝国", note: "护盾+重甲，带护盾硬化", wShield: 0.35, wArmor: 0.3, wHull: 0.35, evasion: 10 },
  { id: "marauder", name: "掠夺者舰队", note: "重甲轻盾", wShield: 0.25, wArmor: 0.42, wHull: 0.33, evasion: 25 },
  { id: "pirate", name: "海盗舰队", note: "轻盾重甲；小海盗船闪避 60% / 巡洋 10%", wShield: 0.15, wArmor: 0.35, wHull: 0.5, evasion: 25 },
  // —— 生物 / 野怪 ——
  { id: "leviathan", name: "利维坦巨兽", note: "几乎纯船体", wShield: 0, wArmor: 0.07, wHull: 0.93, evasion: 25 },
  { id: "crystal", name: "水晶怪", note: "无盾无甲（水晶镀层加船体值）", wShield: 0, wArmor: 0, wHull: 1, evasion: 0 },
  { id: "space_monster", name: "太空生物", note: "无盾无甲；小云/变形虫闪避 65% / 大生物 15%", wShield: 0, wArmor: 0, wHull: 1, evasion: 40 },
  { id: "whale", name: "提扬基太空鲸", note: "轻护盾、无装甲", wShield: 0.24, wArmor: 0, wHull: 0.76, evasion: 12 },
  { id: "mining_drone", name: "采矿无人机", note: "纯装甲 + 高闪避 55%", wShield: 0, wArmor: 0.8, wHull: 0.2, evasion: 55 },
];

function getEnemyProfile(id = STATE.enemyProfile) {
  return ENEMY_PROFILES.find((p) => p.id === id) || ENEMY_PROFILES[0];
}

function getEnemyCounterTip(p) {
  const tips = [];
  if (p.wShield >= 0.5) tips.push("高护盾 → 优先对盾加成 / 护盾穿透");
  if (p.wArmor >= 0.4) tips.push("高装甲 → 优先对甲加成 / 装甲穿透");
  if (p.wHull >= 0.7) tips.push("船体为主 → 高 DPS / 命中优先");
  if ((p.evasion || 0) >= 40) tips.push("高闪避 → 优先高追踪武器");
  return tips.length ? tips.join(" · ") : "均衡目标 → 按有效伤害综合选择";
}

function getWeaponStrength(w, profile) {
  const p = profile && typeof profile === "object" ? profile : getEnemyProfile(profile);
  const cycle = getWeaponCycleDays(w);
  const avgDmg = ((w.damageMin || 0) + (w.damageMax || 0)) / 2;
  const rawDps = cycle > 0 ? avgDmg / cycle : 0;
  const acc = typeof w.accuracy === "number" ? w.accuracy : 1;
  const tracking = typeof w.tracking === "number" ? w.tracking : 0;
  const evasion = (p.evasion || 0) / 100;
  const hit = Math.max(0, Math.min(1, acc - Math.max(0, evasion - tracking)));
  const shPen = w.shieldPenetration || 0;
  const arPen = w.armorPenetration || 0;
  const sM = typeof w.shieldDamage === "number" ? w.shieldDamage : 1;
  const aM = typeof w.armorDamage === "number" ? w.armorDamage : 1;
  const hM = typeof w.hullDamage === "number" ? w.hullDamage : 1;
  const shieldPart = p.wShield * (1 - shPen);
  const armorPart = p.wArmor * (1 - arPen) + p.wShield * shPen;
  const hullPart = p.wHull + p.wArmor * arPen;
  const mult = shieldPart * sM + armorPart * aM + hullPart * hM;
  const range = Number(w.range) || 0;
  const rangeFactor = Math.min(1.15, 0.8 + (0.35 * Math.log10(Math.max(range, 10) / 10)) / Math.log10(25));
  const score = rawDps * hit * mult * rangeFactor;
  const cost = Number(w.cost) || 0;
  const perCost = cost > 0 ? score / cost : null;
  return { dps: getWeaponDps(w), rawDps, hit, mult, rangeFactor, score, cost, perCost, profile: p };
}

// 按槽位顺序输出「当前舰体对某敌人」的完整配装建议：每个可用槽位类别取该尺寸下有效分最高的武器
const WEAPON_SLOT_ORDER = ["titanic", "extra_large", "large", "medium", "small", "torpedo", "point_defence"];

// 全站统一的武器排序口径：有效伤害分降序，同分优先低合金成本
function rankWeaponsForProfile(pool, profile) {
  return pool
    .map((w) => ({ w, s: getWeaponStrength(w, profile) }))
    .sort((a, b) => b.s.score - a.s.score || a.s.cost - b.s.cost);
}

function getHullSlotLoadout(hull, profile) {
  const pool = getShipyardPoolForHull(hull);
  const rows = [];
  for (const size of WEAPON_SLOT_ORDER) {
    const list = pool.filter((w) => w.size === size);
    if (!list.length) continue;
    // 与排行/预设/针对配船同一口径：取该敌人下有效分最高的武器
    const best = rankWeaponsForProfile(list, profile).find((x) => x.s.score > 0);
    if (best) rows.push({ size, w: best.w, s: best.s });
  }
  return rows;
}

function getShipyardPoolForHull(hull) {
  return getWeaponPool(hull, hull?.shipCategory || STATE.yardCategory || "default");
}

function applyShipSelection(hullId, weaponId, notify = true) {
  const hull = (DB.ships?.hulls || []).find((h) => h.id === hullId);
  if (!hull) return;
  const weapon = (DB.ships?.weapons || []).find((w) => w.id === weaponId);
  const cat = hull.shipCategory || "default";
  STATE.yardCategory = cat;
  // 太空兽群可由任意帝国驯养克隆，不篡改开局 country_uses_bio_ships（常规/生物）
  if (cat === "default" || cat === "bio_ship") {
    STATE.shipCategory = cat;
  }
  STATE.hullId = hull.id;
  STATE.shipTouched = true;
  if (weapon && getShipyardPoolForHull(hull).some((w) => w.id === weapon.id)) {
    STATE.weaponFamily = weapon.family;
    STATE.weaponId = weapon.id;
  } else {
    STATE.weaponId = "";
  }
  syncSpeciesShipInputs();
  renderSimulator();
  renderShipyard();
  if (notify) showToast(`已应用：${hull.name}${weapon ? ` · ${weapon.name}` : ""}`);
}

function renderShipyard() {
  const hullGrid = $("#shipyardHullGrid");
  if (!hullGrid) return;

  // 舰船模组切换状态（独立于开局 shipCategory，支持常规 / 生物 / 太空兽群）
  document.querySelectorAll("#shipyardCategory .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.shipcat === STATE.yardCategory);
  });

  // 目标敌人切换（决定盾/甲/体权重与闪避）
  const enemyHost = $("#shipyardEnemyTabs");
  if (enemyHost) {
    enemyHost.innerHTML = ENEMY_PROFILES.map(
      (p) =>
        `<button type="button" class="seg-btn ${p.id === STATE.enemyProfile ? "active" : ""}" data-enemy="${p.id}" title="${escapeHtml(p.note)}">${escapeHtml(p.name)}</button>`
    ).join("");
  }
  const enemyProfile = getEnemyProfile();

  const hulls = getAvailableHulls();
  const hull = getCurrentHull();
  const weapon = getCurrentWeapon();
  const isFaunaYard = STATE.yardCategory === "space_fauna" || hull?.shipCategory === "space_fauna";

  hullGrid.classList.toggle("fauna-hull-grid", isFaunaYard);
  hullGrid.innerHTML = hulls
    .map((h) => {
      const isF = h.shipCategory === "space_fauna";
      const subText = isF
        ? `${FAUNA_SPECIES_LABELS[h.faunaSpecies] || "星兽"} · 舰体 ${h.hp}${h.armor ? ` · 甲 ${h.armor}` : ""} · 闪避 ${h.evasion}% · 缩放 ${String(h.mutationSize || "small").toUpperCase().replace("EXTRA_LARGE", "X").charAt(0)}`
        : `${h.id} · 舰体 ${h.hp} · 闪避 ${h.evasion}%`;
      return `
      <button type="button" class="choice-card ${hull && h.id === hull.id ? "selected" : ""}" data-yard-hull="${h.id}">
        <span class="choice-title"><span>${escapeHtml(h.name)}</span><span class="cost-dot trait-zero">${h.slotSize}格</span></span>
        <span class="choice-sub">${escapeHtml(subText)}</span>
      </button>`;
    })
    .join("");

  const badge = $("#shipyardBadge");
  if (badge) badge.textContent = `${hull?.name || "舰体"} · ${weapon?.name || "未选武器"}`;

  const stats = $("#shipyardHullStats");
  if (stats) {
    if (hull?.shipCategory === "space_fauna") {
      stats.innerHTML = [
        { label: "物种", value: FAUNA_SPECIES_LABELS[hull.faunaSpecies] || hull.faunaSpecies || "太空兽群" },
        { label: "舰体值", value: String(hull.hp) },
        { label: "天生装甲", value: String(hull.armor || 0) },
        { label: "闪避", value: `${hull.evasion}%` },
        { label: "速度", value: String(hull.speed) },
        { label: "舰队占用", value: `${hull.slotSize} 格` },
        { label: "变异槽缩放", value: `${hull.mutationSlots || 6}槽 × ${MUTATION_SIZE_LABELS[hull.mutationSize] || hull.mutationSize}` },
        { label: "克隆造价", value: formatFaunaCost(hull.cloneCost) },
      ]
        .map((m) => `<div class="metric-pill good"><span>${escapeHtml(m.label)}</span><strong>${escapeHtml(m.value)}</strong></div>`)
        .join("");
    } else {
      const sizes = (hull ? getAllowedWeaponSizes(hull) : []).map((s) => WEAPON_SIZE_LABELS[s] || s).join("/");
      const sections = (hull?.sections || []).map((s) => HULL_SECTION_LABELS[s] || s).join("/");
      stats.innerHTML = hull
        ? [
            { label: "舰体值", value: String(hull.hp) },
            { label: "闪避", value: `${hull.evasion}%` },
            { label: "速度", value: String(hull.speed) },
            { label: "舰队占用", value: `${hull.slotSize} 格` },
            { label: "可用槽位", value: sizes || "—" },
            { label: "舰段", value: sections || "—" },
          ]
            .map(
              (m) =>
                `<div class="metric-pill good"><span>${escapeHtml(m.label)}</span><strong>${escapeHtml(m.value)}</strong></div>`
            )
            .join("")
        : `<div class="hint">请选择舰体。</div>`;
    }
  }

  const pool = getShipyardPoolForHull(hull);
  const ranked = rankWeaponsForProfile(pool, enemyProfile);
  const bestValue = ranked.filter((x) => x.s.perCost !== null).sort((a, b) => b.s.perCost - a.s.perCost)[0];
  const topRow = ranked[0];
  const RANK_LIMIT = 12;
  const shown = ranked.slice(0, RANK_LIMIT);
  const costWord = isFaunaYard ? "克隆成本" : "合金";

  const rankHint = $("#shipyardRankHint");
  if (rankHint) {
    rankHint.textContent = `目标 ${enemyProfile.name}（盾 ${Math.round(enemyProfile.wShield * 100)}% · 甲 ${Math.round(enemyProfile.wArmor * 100)}% · 体 ${Math.round(enemyProfile.wHull * 100)}% · 闪避 ${enemyProfile.evasion}%）· 共 ${pool.length} 件 · 按有效伤害分排序`;
  }
  const rankBadge = $("#shipyardRankBadge");
  if (rankBadge) {
    rankBadge.textContent = topRow ? `榜首：${topRow.w.name} (${topRow.s.score.toFixed(1)}) · ${pool.length}件` : `${pool.length}件`;
  }

  const rankHost = $("#shipyardWeaponRank");
  if (rankHost) {
    rankHost.innerHTML = shown.length
      ? shown
          .map(({ w, s }, idx) => {
            const isTop = topRow && w.id === topRow.w.id;
            const isValue = bestValue && w.id === bestValue.w.id;
            const tags = [];
            if (isTop) tags.push(`<span class="badge badge-ok">推荐</span>`);
            if (isValue && !isTop) tags.push(`<span class="badge badge-ok">性价比</span>`);
            if (isValue && isTop) tags.push(`<span class="badge badge-ok">推荐·性价比</span>`);
            if (w.disablesEngulf) tags.push(`<span class="badge">禁用吞噬槽</span>`);
            const prereq = (w.prerequisites || []).map((tid) => lookupName("tech", tid)).join("、");
            const shPen = Math.round((w.shieldPenetration || 0) * 100);
            const arPen = Math.round((w.armorPenetration || 0) * 100);
            const szLabel = isFaunaYard ? (MUTATION_SIZE_LABELS[w.size] || w.size) : (WEAPON_SIZE_LABELS[w.size] || w.size);
            return `
        <button type="button" class="yard-row ${weapon && w.id === weapon.id ? "selected" : ""}" data-yard-weapon="${escapeHtml(w.id)}">
          <span class="yard-rank">#${idx + 1}</span>
          <span class="yard-main">
            <span class="yard-name">${escapeHtml(w.name)} ${tags.join("")}</span>
            <span class="yard-sub">${escapeHtml(szLabel)} · ${escapeHtml(w.family)} · 日均DPS ${s.dps.toFixed(2)} · 射程 ${w.range} · 穿透 ${shPen}/${arPen}% · 追踪 ${Math.round((w.tracking || 0) * 100)}% · ${costWord} ${Math.round(s.cost)}${prereq ? ` · 前置：${escapeHtml(prereq)}` : ""}</span>
          </span>
          <span class="yard-scores">
            <span class="yard-score ${isTop ? "good" : ""}"><strong>${s.score.toFixed(1)}</strong><small>有效分</small></span>
            <span class="yard-score"><strong>${Math.round(s.hit * 100)}%</strong><small>命中</small></span>
            <span class="yard-score"><strong>${s.perCost !== null ? s.perCost.toFixed(2) : "—"}</strong><small>性价比</small></span>
          </span>
        </button>`;
          })
          .join("")
      : `<div class="hint">当前舰体没有可装配武器。</div>`;
  }

  // 强度预设：当前模组下每个舰体取「强度首选」与「性价比首选」（同一武器不重复），按当前目标敌人计算
  const presetHost = $("#shipyardPresets");
  if (presetHost) {
    const presets = [];
    for (const h of hulls) {
      const hp = getShipyardPoolForHull(h);
      const rk = rankWeaponsForProfile(hp, enemyProfile);
      if (!rk.length) continue;
      presets.push({ hull: h, weapon: rk[0].w, s: rk[0].s, kind: "强度首选" });
      const val = rk
        .filter((x) => x.s.perCost !== null)
        .sort((a, b) => b.s.perCost - a.s.perCost)[0];
      if (val && val.w.id !== rk[0].w.id) {
        presets.push({ hull: h, weapon: val.w, s: val.s, kind: "性价比首选" });
      }
    }
    presetHost.innerHTML = presets.length
      ? presets
          .map((p) => {
            const active = hull && weapon && p.hull.id === hull.id && p.weapon.id === weapon.id;
            const pIsFauna = p.hull.shipCategory === "space_fauna";
            const szLbl = pIsFauna ? (MUTATION_SIZE_LABELS[p.weapon.size] || p.weapon.size) : (WEAPON_SIZE_LABELS[p.weapon.size] || p.weapon.size);
            return `
        <button type="button" class="choice-card ${active ? "selected" : ""}" data-yard-preset-hull="${escapeHtml(p.hull.id)}" data-yard-preset-weapon="${escapeHtml(p.weapon.id)}">
          <span class="choice-title"><span>${escapeHtml(p.hull.name)} · ${escapeHtml(p.weapon.name)}</span><span class="cost-dot trait-pos">${p.s.score.toFixed(1)}</span></span>
          <span class="choice-sub">${p.kind} · 针对 ${escapeHtml(enemyProfile.name)} · ${escapeHtml(szLbl)} · ${escapeHtml(p.weapon.family)}</span>
          <span class="choice-sub">有效分 ${p.s.score.toFixed(1)} · 命中 ${Math.round(p.s.hit * 100)}% · ${pIsFauna ? "克隆成本" : "合金"} ${Math.round(p.s.cost)} · 性价比 ${p.s.perCost !== null ? p.s.perCost.toFixed(2) : "—"}</span>
        </button>`;
          })
          .join("")
      : `<div class="hint">当前模组暂无可生成的预设。</div>`;
    const presetBadge = $("#shipyardPresetBadge");
    if (presetBadge) presetBadge.textContent = `${presets.length} 套`;
  }

  // 事件敌人 · 针对配船速查：每个敌人轮廓自动求解最优「舰体 + 武器」
  const recHost = $("#shipyardEnemyRecs");
  if (recHost) {
    const recPool = getShipyardPoolForHull(hull);
    const recHullName = hull?.name || "当前舰体";
    const rows = ENEMY_PROFILES.filter((p) => p.id !== "balanced").map((p) => {
      // 与排行/预设/槽位配装同一口径：取该敌人下有效分最高的武器
      const best = rankWeaponsForProfile(recPool, p).find((x) => x.s.score > 0) || null;
      return { p, best };
    });
    recHost.innerHTML = rows.length
      ? rows
          .filter((r) => r.best)
          .map(({ p, best }) => {
            const active = STATE.enemyProfile === p.id;
            const base = getWeaponStrength(best.w, "balanced").score;
            const rel = base > 0 ? best.s.score / base : 1;
            let loadoutText = "";
            if (hull?.shipCategory === "space_fauna") {
              const innateWeapons = [...new Set((hull.innateComponents || []).filter((c) => c.kind !== "utility").map((c) => c.name))];
              loadoutText = `固有(${innateWeapons.join("/") || "无"}) + 变异(${MUTATION_SIZE_LABELS[hull.mutationSize] || hull.mutationSize}) ${best.w.name}`;
            } else {
              const loadout = getHullSlotLoadout(hull, p);
              loadoutText = loadout.map((l) => `${WEAPON_SIZE_LABELS[l.size] || l.size} ${l.w.name}`).join(" · ");
            }
            return `
        <button type="button" class="choice-card ${active ? "selected" : ""}" data-yard-enemy="${p.id}">
          <span class="choice-title"><span>${escapeHtml(p.name)}</span><span class="cost-dot trait-pos">${best.s.score.toFixed(1)}</span></span>
          <span class="choice-sub">盾 ${Math.round(p.wShield * 100)}% · 甲 ${Math.round(p.wArmor * 100)}% · 体 ${Math.round(p.wHull * 100)}% · 闪避 ${p.evasion}%</span>
          <span class="choice-sub">推荐（${escapeHtml(recHullName)}）：${escapeHtml(best.w.name)}（有效分 ${best.s.score.toFixed(1)} · 命中 ${Math.round(best.s.hit * 100)}% · 倍率 ×${best.s.mult.toFixed(2)} · 相对均衡 ×${rel.toFixed(2)}）</span>
          <span class="choice-sub">槽位配装：${escapeHtml(loadoutText || "—")}</span>
          <span class="choice-sub">${escapeHtml(getEnemyCounterTip(p))}</span>
        </button>`;
          })
          .join("")
      : `<div class="hint">当前模组暂无可生成的推荐。</div>`;
  }
  renderShipDesigner(hull, enemyProfile, pool);
  renderShipComponentGuide();
}

// ================= 仿《群星》游戏内舰船设计器蓝图 =================
const SD_PART_LABELS = { bow: "舰艏", mid: "核心", stern: "舰艉" };
const SD_SLOT_TO_WEAPON_SIZE = {
  S: "small", M: "medium", L: "large", X: "extra_large",
  T: "titanic", G: "torpedo", P: "point_defence",
};
const SD_UTIL_SIZE_KEY = { S: "small", M: "medium", L: "large" };
// 源码 common/component_templates/00_strike_craft.txt & 00_weapons_critters_swarm.txt 真实战斗参数
const SD_STRIKE_CRAFT_STATS = {
  default: { id: "STRIKE_CRAFT_HANGAR_3", name: "先进型舰载机", count: 8, dmgMin: 6, dmgMax: 17, cooldown: 2.3, acc: 1.0, tracking: 1.0, shPen: 1.0, arPen: 0, sM: 1, aM: 1.5, hM: 1, range: 125, cost: 220, power: 59 },
  bio_ship: { id: "BIO_STRIKE_CRAFT_HANGAR_3", name: "先进型战斗机中队", count: 8, dmgMin: 6, dmgMax: 17, cooldown: 2.3, acc: 1.0, tracking: 1.0, shPen: 1.0, arPen: 0, sM: 1, aM: 1.5, hM: 1, range: 125, cost: 220, power: 59 },
  swarm: { id: "SWARM_STRIKE_CRAFT_1", name: "虫群舰载机", count: 10, dmgMin: 8, dmgMax: 12, cooldown: 2.0, acc: 1.0, tracking: 0.8, shPen: 1.0, arPen: 0.66, sM: 1, aM: 1, hM: 1, range: 125, cost: 100, power: 80 },
};

function getStrikeCraftStrength(sc, profile) {
  const rawDps = (sc.count * ((sc.dmgMin + sc.dmgMax) / 2)) / sc.cooldown;
  const evasion = (profile.evasion || 0) / 100;
  const hit = Math.max(0, Math.min(1, sc.acc - Math.max(0, evasion - sc.tracking)));
  const shieldPart = profile.wShield * (1 - sc.shPen);
  const armorPart = profile.wArmor * (1 - sc.arPen) + profile.wShield * sc.shPen;
  const hullPart = profile.wHull + profile.wArmor * sc.arPen;
  const mult = shieldPart * sc.sM + armorPart * sc.aM + hullPart * sc.hM;
  const rangeFactor = Math.min(1.15, 0.8 + (0.35 * Math.log10(Math.max(sc.range, 10) / 10)) / Math.log10(25));
  return {
    dps: rawDps * sc.acc,
    hit,
    mult,
    score: rawDps * hit * mult * rangeFactor,
    cost: sc.cost,
    power: sc.power,
  };
}

function pickBestForSlotCode(code, pool, profile, isBio) {
  if (code === "H") {
    const base = isBio ? SD_STRIKE_CRAFT_STATS.bio_ship : SD_STRIKE_CRAFT_STATS.default;
    const alt = !isBio ? SD_STRIKE_CRAFT_STATS.swarm : null;
    const bScore = getStrikeCraftStrength(base, profile);
    if (alt) {
      const aScore = getStrikeCraftStrength(alt, profile);
      if (aScore.score > bScore.score) return { code, isWeapon: false, name: alt.name, id: alt.id, s: aScore, tag: "舰载机" };
    }
    return { code, isWeapon: false, name: base.name, id: base.id, s: bScore, tag: "舰载机" };
  }
  const sz = SD_SLOT_TO_WEAPON_SIZE[code];
  if (!sz) return null;
  const best = rankWeaponsForProfile(pool.filter((w) => w.size === sz), profile).find((x) => x.s.score > 0);
  if (!best) return null;
  return { code, isWeapon: true, name: best.w.name, id: best.w.id, w: best.w, s: best.s };
}

// 源码 common/scripted_variables/02_scripted_variables_component_cost.txt 中 inline_script 展开的 BIO_ARMOR_5 真实数值
const SD_BIO_ARMOR_5_FALLBACK = {
  small: { modifiers: { ship_armor_add: 208, ship_hull_add: 21 }, cost: { alloys: 27 } },
  medium: { modifiers: { ship_armor_add: 624, ship_hull_add: 63 }, cost: { alloys: 68 } },
  large: { modifiers: { ship_armor_add: 1872, ship_hull_add: 189 }, cost: { alloys: 170 } },
};

function getCompVariantBySize(compId, size) {
  const c = (DB.component_sets || []).find((x) => x.id === compId);
  if (!c) return null;
  const vs = c.variants || [];
  const v = vs.find((x) => String(x.size || "").toLowerCase() === size) || vs[0] || null;
  if (!v) return null;
  if (compId === "BIO_ARMOR_5" && !v.modifiers && SD_BIO_ARMOR_5_FALLBACK[size]) {
    return { name: c.name, id: c.id, v: { ...v, ...SD_BIO_ARMOR_5_FALLBACK[size] } };
  }
  return { name: c.name, id: c.id, v };
}

function getDefenseStrategy(profile) {
  if (profile.id === "unbidden") return { key: "shield", label: "全护盾（反异次元能量武器）", pattern: ["shield"] };
  if (["swarm", "leviathan", "space_monster"].includes(profile.id)) return { key: "armor", label: "全装甲（反穿盾生物/导弹威胁）", pattern: ["armor"] };
  if (["fallen_empire", "contingency"].includes(profile.id)) return { key: "mixed_hull", label: "盾/甲/水晶镀层（抗高穿透综合火力）", pattern: ["shield", "armor", "shield", "armor", "hull"] };
  return { key: "balanced", label: "盾甲均衡（通用 1:1 防御配比）", pattern: ["shield", "armor"] };
}

function pickCombatComputer(hull, allSlotCodes, isBio) {
  const counts = {};
  for (const c of allSlotCodes) counts[c] = (counts[c] || 0) + 1;
  const isSmall = ["corvette", "frigate", "mauler_stage_1"].includes(hull.id);
  const prefix = isBio ? "神经芯片" : "作战电脑";
  if ((counts.H || 0) >= 1) return { name: `${prefix} · 航母`, sub: "交战距离 150 · 优先放飞舰载机" };
  if ((counts.T || 0) >= 1 || (counts.X || 0) >= 1 || (counts.L || 0) >= 2) return { name: `${prefix} · 炮击`, sub: "交战距离 80 · 射程与武器伤害加成" };
  if ((counts.G || 0) >= 1 && isSmall) return { name: `${prefix} · 鱼雷`, sub: "近身突入 · 对大舰鱼雷增伤" };
  if ((counts.P || 0) >= 2 && isSmall) return { name: `${prefix} · 哨戒`, sub: "交战距离 30 · 追踪与命中加成" };
  if (isSmall && (counts.S || 0) >= 2) return { name: `${prefix} · 蜂群`, sub: "贴身缠斗 · 闪避与射速加成" };
  return { name: `${prefix} · 线列`, sub: "交战距离 50 · 命中与射速均衡" };
}

function getFaunaSlotBadge(comp) {
  if (comp.isEngulf || String(comp.slot || "").toUpperCase() === "ENGULF") return "吞";
  if (comp.kind === "strike_craft") return "H";
  const s = String(comp.slot || "").toUpperCase();
  if (s.startsWith("LARGE")) return "L";
  if (s.startsWith("MEDIUM")) return "M";
  if (s.startsWith("SMALL")) return "S";
  if (s.startsWith("AUX")) return "A";
  return "固";
}

function renderFaunaShipDesigner(hull, enemyProfile, pool) {
  const mount = $("#shipDesignerMount");
  if (!mount) return;
  const badge = $("#shipDesignerBadge");
  const resetBtn = $("#btnResetShipSections");
  const hint = $("#shipDesignerHint");
  if (badge) badge.textContent = `${hull.name} · 生物设计器 · ${enemyProfile.name}`;
  if (resetBtn) resetBtn.hidden = true;

  const mutSize = hull.mutationSize || "small";
  const mutShort = mutSize === "extra_large" ? "X" : mutSize.charAt(0).toUpperCase();
  const plan = FAUNA_SLOT_PLANS[STATE.faunaSlotPlan] || FAUNA_SLOT_PLANS.balanced;
  const defStrategy = getDefenseStrategy(enemyProfile);

  if (hint) {
    hint.textContent = `太空兽群采用「天生固有器官（不可拆改）+ 6 个全自由变异槽（按体型自动缩放为 ${MUTATION_SIZE_LABELS[mutSize] || mutSize}）」。防御策略：${defStrategy.label}。`;
  }

  // 1) 评估天生固有器官（含吞噬槽基线分）
  const innates = hull.innateComponents || [];
  let engulfBaseScore = 0;
  for (const c of innates) {
    if (c.kind === "weapon" && c.isEngulf) {
      engulfBaseScore += getWeaponStrength(c, enemyProfile).score;
    }
  }

  // 2) 选择进攻变异槽最优项（严格遵守 is_unique 每船限装 1 个，兼容变异鞭毛舰载机）
  const rankedWeapons = rankWeaponsForProfile(pool, enemyProfile);
  const nonUniqueWeapons = rankedWeapons.filter((x) => x.s.score > 0 && !x.w.isUniqueMutation);
  let bestOff = nonUniqueWeapons[0]
    ? { isWeapon: true, id: nonUniqueWeapons[0].w.id, name: nonUniqueWeapons[0].w.name, w: nonUniqueWeapons[0].w, s: nonUniqueWeapons[0].s, disablesEngulf: false, tag: mutShort }
    : null;

  const mutScPool = (DB.ships?.mutationStrikeCrafts || []).filter((sc) => sc.size === mutSize && !sc.isUnique);
  for (const sc of mutScPool) {
    const s = getStrikeCraftStrength(
      {
        ...sc,
        dmgMin: sc.damageMin,
        dmgMax: sc.damageMax,
        sM: sc.shieldDamage ?? 1,
        aM: sc.armorDamage ?? 1,
        hM: sc.hullDamage ?? 1,
        shPen: sc.shieldPenetration ?? 0,
        arPen: sc.armorPenetration ?? 0,
        acc: sc.accuracy ?? 1,
      },
      enemyProfile
    );
    if (!bestOff || s.score > bestOff.s.score) {
      bestOff = { isWeapon: false, id: sc.id, name: sc.name, s, disablesEngulf: false, tag: "H" };
    }
  }

  // 若存在独特武器变异（如胃袋喷泉），最多占 1 槽且对有吞噬槽的岩居兽仅当净收益为正才提示禁用
  const engulfDisabled = false;

  // 渲染天生固有器官舱
  let innateScore = 0;
  let innateDps = 0;
  let innateHullBonus = 0;
  const innateHtml = innates.length
    ? innates
        .map((c) => {
          const bdg = getFaunaSlotBadge(c);
          if (c.kind === "weapon") {
            const st = getWeaponStrength(c, enemyProfile);
            const isDis = Boolean(c.isEngulf && engulfDisabled);
            if (!isDis) {
              innateScore += st.score;
              innateDps += st.dps;
            }
            return `<div class="sd-slot is-innate ${isDis ? "is-disabled" : ""}" title="${escapeHtml(c.id)}">
              <span class="sd-slot-top"><span class="sd-slot-badge">${bdg}</span><span class="sd-slot-name">${escapeHtml(c.name)}</span></span>
              <span class="sd-slot-sub">${isDis ? "已被变异槽禁用" : (c.isEngulf && st.dps === 0 ? "吞噬秒杀机制" : `有效 ${st.score.toFixed(1)} · DPS ${st.dps.toFixed(1)}`)}</span>
            </div>`;
          }
          if (c.kind === "strike_craft") {
            const st = getStrikeCraftStrength(
              {
                ...c,
                dmgMin: c.damageMin,
                dmgMax: c.damageMax,
                sM: c.shieldDamage ?? 1,
                aM: c.armorDamage ?? 1,
                hM: c.hullDamage ?? 1,
                shPen: c.shieldPenetration ?? 0,
                arPen: c.armorPenetration ?? 0,
                acc: c.accuracy ?? 1,
              },
              enemyProfile
            );
            innateScore += st.score;
            innateDps += st.dps;
            return `<div class="sd-slot is-innate" title="${escapeHtml(c.id)}">
              <span class="sd-slot-top"><span class="sd-slot-badge">H</span><span class="sd-slot-name">${escapeHtml(c.name)}</span></span>
              <span class="sd-slot-sub">有效 ${st.score.toFixed(1)} · DPS ${st.dps.toFixed(1)}</span>
            </div>`;
          }
          const hAdd = Number(c.hullAdd || 0);
          innateHullBonus += hAdd;
          const uSub = hAdd > 0 ? `舰体 +${hAdd}` : c.id === "BIO_AUTO_REPAIR" ? "船体/装甲自动再生" : "固有器官";
          return `<div class="sd-slot is-innate" title="${escapeHtml(c.id)}">
            <span class="sd-slot-top"><span class="sd-slot-badge">${bdg}</span><span class="sd-slot-name">${escapeHtml(c.name)}</span></span>
            <span class="sd-slot-sub">${escapeHtml(uSub)}</span>
          </div>`;
        })
        .join("")
    : `<div class="hint">无天生固有组件</div>`;

  // 3) 构建 6 个自由变异槽
  let mutScore = 0;
  let mutDps = 0;
  let mutCost = 0;
  const mutSlotsHtml = [];

  for (let i = 0; i < plan.off; i++) {
    if (!bestOff) break;
    mutScore += bestOff.s.score;
    mutDps += bestOff.s.dps;
    mutCost += Number(bestOff.s.cost || 0);
    const sub = `有效 ${bestOff.s.score.toFixed(1)} · DPS ${bestOff.s.dps.toFixed(1)}`;
    if (bestOff.isWeapon) {
      const isSel = STATE.weaponId === bestOff.id;
      mutSlotsHtml.push(`<button type="button" class="sd-slot size-${mutShort} ${isSel ? "selected" : ""}" data-sd-weapon="${escapeHtml(bestOff.id)}" title="点击选中变异武器：${escapeHtml(bestOff.name)}">
        <span class="sd-slot-top"><span class="sd-slot-badge">${mutShort}</span><span class="sd-slot-name">${escapeHtml(bestOff.name)}</span></span>
        <span class="sd-slot-sub">${escapeHtml(sub)}</span>
      </button>`);
    } else {
      mutSlotsHtml.push(`<div class="sd-slot size-H" title="${escapeHtml(bestOff.name)}">
        <span class="sd-slot-top"><span class="sd-slot-badge">H</span><span class="sd-slot-name">${escapeHtml(bestOff.name)}</span></span>
        <span class="sd-slot-sub">${escapeHtml(sub)}</span>
      </div>`);
    }
  }

  let defShield = 0;
  let defArmor = 0;
  let defHull = 0;
  for (let i = 0; i < plan.def; i++) {
    const kind = defStrategy.pattern[i % defStrategy.pattern.length];
    const compId = kind === "shield"
      ? "DARK_MATTER_ENERGY_EPIDERMIS"
      : kind === "armor"
        ? "DRACONIC_CARAPACE"
        : "CRYSTAL_FORGED_INNARDS";
    let pick = getCompVariantBySize(compId, mutSize);
    if (!pick) {
      pick = getCompVariantBySize(kind === "shield" ? "HYPER_ENERGY_SKIN" : "NEUTRONIUM_CARAPACE", mutSize);
    }
    const mods = pick?.v?.modifiers || {};
    const sh = Number(mods.ship_shield_add || 0);
    const ar = Number(mods.ship_armor_add || 0);
    const hl = Number(mods.ship_hull_add || 0);
    defShield += sh;
    defArmor += ar;
    defHull += hl;
    const lbl = kind === "shield" ? "护盾" : kind === "armor" ? "装甲" : "舰体";
    const val = sh || ar || hl;
    mutSlotsHtml.push(`<div class="sd-slot util-${kind}">
      <span class="sd-slot-top"><span class="sd-slot-badge">${mutShort}</span><span class="sd-slot-name">${escapeHtml(pick?.name || lbl)}</span></span>
      <span class="sd-slot-sub">${escapeHtml(`${lbl} +${val}`)}</span>
    </div>`);
  }

  // 独特器官变异（每船限装 1 个）
  let elasticMult = 0;
  let uniqueCard = { name: "弹性组织", sub: "船体/装甲/护盾 +35%" };
  if (hull.slotSize >= 4 || STATE.faunaSlotPlan === "tank") {
    elasticMult = 0.35;
    uniqueCard = { name: "弹性组织", sub: "船体/装甲/护盾 +35%" };
  } else if (STATE.faunaSlotPlan === "offense") {
    uniqueCard = { name: "战斗突触", sub: "进攻向独特器官（射速/追踪）" };
  } else {
    uniqueCard = { name: "分裂核心", sub: "小型海推荐：阵亡分裂幼体" };
  }
  mutSlotsHtml.push(`<div class="sd-slot util-unique" title="独特器官变异（每船限 1）">
    <span class="sd-slot-top"><span class="sd-slot-badge">特</span><span class="sd-slot-name">${escapeHtml(uniqueCard.name)}</span></span>
    <span class="sd-slot-sub">${escapeHtml(uniqueCard.sub)}</span>
  </div>`);

  const planTabsHtml = Object.values(FAUNA_SLOT_PLANS)
    .map((p) => `<button type="button" class="sd-sec-tab ${p.id === plan.id ? "active" : ""}" data-fauna-plan="${p.id}">${p.id === "balanced" ? "★ " : ""}${escapeHtml(p.label)}</button>`)
    .join("");

  // 4) 右侧生物核心器官（源码 4 项 required_component_set + 培育配套）
  const hasCarrier = Boolean(bestOff && !bestOff.isWeapon) || innates.some((c) => c.kind === "strike_craft");
  const maxRange = Math.max(
    bestOff?.w?.range || 0,
    ...innates.filter((c) => c.kind === "weapon" && !(c.isEngulf && engulfDisabled)).map((c) => Number(c.range || 0))
  );
  const chipRole = hasCarrier
    ? { name: "神经芯片 · 航母", sub: "交战距离 150 · 优先放飞鞭毛/舰载机" }
    : maxRange >= 80 || hull.slotSize >= 8
      ? { name: "神经芯片 · 炮击", sub: "交战距离 80 · 远程输出加成" }
      : hull.slotSize <= 1
        ? { name: "神经芯片 · 蜂拥", sub: "贴身缠斗 · 闪避与射速加成" }
        : { name: "神经芯片 · 线列", sub: "交战距离 50 · 命中与射速均衡" };
  const prereqText = (hull.prerequisites || []).map((tid) => lookupName("tech", tid)).join(" / ") || "开局可克隆";
  const coreSlots = [
    { kind: "超光速器官", name: "生物跃迁引擎", sub: "跨星系瞬时跃迁" },
    { kind: "推进器官", name: "生物推进器", sub: "航速与闪避加成" },
    { kind: "感官器官", name: "生物传感器", sub: "侦测范围最大化" },
    { kind: "作战角色", name: chipRole.name, sub: chipRole.sub },
    { kind: "培育配套", name: "驯化传统 + 兽港/孵化场", sub: `阶段解锁：${prereqText}`, special: true },
  ];
  const coreHtml = coreSlots
    .map(
      (cs) => `<div class="sd-core-slot ${cs.special ? "is-special" : ""}">
        <span class="sd-core-kind">${escapeHtml(cs.kind)}</span>
        <span class="sd-core-name">${escapeHtml(cs.name)}</span>
        <span class="sd-core-sub">${escapeHtml(cs.sub)}</span>
      </div>`
    )
    .join("");

  const finalHull = Math.round(((hull.hp || 0) + innateHullBonus + defHull) * (1 + elasticMult));
  const finalArmor = Math.round(((hull.armor || 0) + defArmor) * (1 + elasticMult));
  const finalShield = Math.round(defShield * (1 + elasticMult));
  const totalScore = innateScore + mutScore;
  const totalDps = innateDps + mutDps;

  mount.innerHTML = `
    <div class="sd-workbench">
      <div class="sd-sections">
        <div class="sd-section">
          <div class="sd-sec-head">
            <div class="sd-sec-title-row">
              <span class="sd-sec-title"><span class="sd-part-badge">固有</span>天生器官（${innates.length}）</span>
              <span class="sd-sec-score">有效分 ${innateScore.toFixed(1)}</span>
            </div>
          </div>
          <div class="sd-zone-label">物种固定武器 / 器官（不可拆改）</div>
          <div class="sd-slot-grid">${innateHtml}</div>
        </div>
        <div class="sd-section">
          <div class="sd-sec-head">
            <div class="sd-sec-title-row">
              <span class="sd-sec-title"><span class="sd-part-badge">变异</span>自由变异舱（6 × ${mutShort}）</span>
              <span class="sd-sec-score">有效分 ${mutScore.toFixed(1)}</span>
            </div>
            <div class="sd-sec-tabs">${planTabsHtml}</div>
          </div>
          <div class="sd-zone-label">攻 ${plan.off} / 防 ${plan.def} / 独特 ${plan.uniq} · 按 ${escapeHtml(MUTATION_SIZE_LABELS[mutSize] || mutSize)} 自动缩放</div>
          <div class="sd-slot-grid">${mutSlotsHtml.join("")}</div>
        </div>
      </div>
      <div class="sd-core-rail">
        <div class="sd-core-title">生物核心器官（${coreSlots.length}）</div>
        <div class="sd-core-list">${coreHtml}</div>
      </div>
    </div>
    <div class="sd-fauna-tip">帝国构筑联动：起源可选 <strong>野性呼唤</strong> 或理念选 <strong>万兽之王</strong>（蜂群：荒野蜂群 / 智械：生态无人机 / 巨企：太空牧场），传统必点 <strong>驯化</strong>，政策开启 <strong>太空兽群繁育</strong>。任意常规/生物帝国均可建造孵化场克隆兽群。</div>
    <div class="sd-footer">
      <div class="metric-pill good"><span>整船有效分</span><strong>${totalScore.toFixed(1)}</strong></div>
      <div class="metric-pill good"><span>整船日均 DPS</span><strong>${totalDps.toFixed(1)}</strong></div>
      <div class="metric-pill good"><span>船体值</span><strong>${finalHull}${elasticMult ? " (含+35%)" : ""}</strong></div>
      <div class="metric-pill good"><span>护盾 / 装甲</span><strong>${finalShield} / ${finalArmor}</strong></div>
      <div class="metric-pill good"><span>闪避 / 航速</span><strong>${hull.evasion}% / ${hull.speed}</strong></div>
      <div class="metric-pill"><span>变异缩放</span><strong>6×${mutShort}槽</strong></div>
      <div class="metric-pill bad"><span>本体克隆造价</span><strong>${escapeHtml(formatFaunaCost(hull.cloneCost))}</strong></div>
      ${mutCost > 0 ? `<div class="metric-pill bad"><span>进攻变异附加（食物/矿物）</span><strong>${Math.round(mutCost)}</strong></div>` : ""}
    </div>
  `;
}

function renderShipDesigner(hull, enemyProfile, pool) {
  const mount = $("#shipDesignerMount");
  if (!mount) return;
  const badge = $("#shipDesignerBadge");
  const resetBtn = $("#btnResetShipSections");
  const hint = $("#shipDesignerHint");
  if (!hull) {
    mount.innerHTML = `<div class="hint">请先选择舰体。</div>`;
    return;
  }
  if (hull.shipCategory === "space_fauna") {
    if (!isDataReady("component_sets")) {
      mount.innerHTML = `<div class="hint">正在加载变异组件数据…</div>`;
      return;
    }
    renderFaunaShipDesigner(hull, enemyProfile, pool);
    return;
  }
  if (badge) badge.textContent = `${hull.name} · ${enemyProfile.name}`;
  if (!isDataReady("section_templates") || !isDataReady("component_sets")) {
    mount.innerHTML = `<div class="hint">正在加载舰段模板与组件数据…</div>`;
    return;
  }

  const isBio = hull.shipCategory === "bio_ship";
  const allSections = (DB.section_templates || []).filter((s) => s.ship_size === hull.id);
  if (!allSections.length) {
    mount.innerHTML = `<div class="hint">暂无该舰体的源码舰段模板。</div>`;
    return;
  }

  // 分组确定每个部位候选舰段
  const partsOrder = Array.isArray(hull.sections) && hull.sections.length ? hull.sections : ["mid"];
  const partCandidates = new Map();
  for (const part of partsOrder) {
    const list = allSections.filter((s) => {
      if (s.fits_on_slot) return s.fits_on_slot === part;
      const u = String(s.id || "").toUpperCase();
      if (part === "bow") return u.includes("_BOW_");
      if (part === "stern") return u.includes("_STERN_");
      return !u.includes("_BOW_") && !u.includes("_STERN_");
    });
    partCandidates.set(part, list);
  }

  // 对每个部位计算各舰段在当前敌人下的武器总有效分，选出推荐项
  const customMap = STATE.customShipSections[hull.id] || {};
  let hasCustom = false;
  const activeSections = [];
  const allSlotCodes = [];
  let totalScore = 0;
  let totalDps = 0;
  let totalCost = 0;
  let totalPowerUsed = 0;

  for (const part of partsOrder) {
    const cands = partCandidates.get(part) || [];
    if (!cands.length) continue;
    const scoredCands = cands.map((sec) => {
      const filled = (sec.component_slots || []).map((code) => pickBestForSlotCode(code, pool, enemyProfile, isBio)).filter(Boolean);
      const scoreSum = filled.reduce((a, b) => a + (b.s?.score || 0), 0);
      return { sec, filled, scoreSum };
    });
    scoredCands.sort((a, b) => b.scoreSum - a.scoreSum);
    const rec = scoredCands[0];
    const customId = customMap[part];
    const chosen = (customId && scoredCands.find((x) => x.sec.id === customId)) || rec;
    if (customId && chosen.sec.id !== rec.sec.id) hasCustom = true;
    activeSections.push({ part, chosen, rec, all: scoredCands });
    for (const f of chosen.filled) {
      allSlotCodes.push(f.code);
      totalScore += f.s?.score || 0;
      totalDps += f.s?.dps || 0;
      totalCost += f.s?.cost || 0;
      totalPowerUsed += f.s?.power || 0;
    }
    const secCost = chosen.sec.cost || {};
    totalCost += Number(secCost.alloys || secCost.food || 0);
  }

  if (resetBtn) resetBtn.hidden = !hasCustom;

  // 防御与辅助槽策略
  const defStrategy = getDefenseStrategy(enemyProfile);
  if (hint) {
    hint.textContent = `防御策略：${defStrategy.label} · 针对 ${enemyProfile.name} 自动填入顶级组件，点击任意舱段按钮可切换源码舰段，点击武器槽可同步选中。`;
  }

  let totalShield = 0;
  let totalArmor = 0;
  let totalHullBonus = 0;
  let utilCursor = 0;
  const isSmallHull = ["corvette", "frigate", "mauler_stage_1"].includes(hull.id);
  const shieldId = isBio ? "BIO_SHIELD_5" : "SHIELD_5";
  const armorId = isBio ? "BIO_ARMOR_5" : "ARMOR_5";
  const hullId = isBio ? "CRYSTAL_ARMOR_2_BIO" : "CRYSTAL_ARMOR_2";
  const autoRepairId = isBio ? "BIO_AUTO_REPAIR" : "AUTO_REPAIR";

  const sectionsHtml = activeSections
    .map(({ part, chosen, rec, all }) => {
      const sec = chosen.sec;
      const tabsHtml = all
        .map(({ sec: cand }) => {
          const isAct = cand.id === sec.id;
          const isRec = cand.id === rec.sec.id;
          const codeTxt = (cand.component_slots || []).join("");
          return `<button type="button" class="sd-sec-tab ${isAct ? "active" : ""}" data-sd-part="${part}" data-sd-sec="${escapeHtml(cand.id)}" title="${escapeHtml(cand.id)} (${escapeHtml(codeTxt)})">${isRec ? "★ " : ""}${escapeHtml(cand.name)}</button>`;
        })
        .join("");

      const weaponSlotsHtml = chosen.filled.length
        ? chosen.filled
            .map((f) => {
              const isSel = f.isWeapon && STATE.weaponId === f.id;
              const sub = `有效 ${f.s.score.toFixed(1)} · DPS ${f.s.dps.toFixed(1)}`;
              if (f.isWeapon) {
                return `<button type="button" class="sd-slot size-${f.code} ${isSel ? "selected" : ""}" data-sd-weapon="${escapeHtml(f.id)}" title="点击选中武器：${escapeHtml(f.name)}">
                  <span class="sd-slot-top"><span class="sd-slot-badge">${f.code}</span><span class="sd-slot-name">${escapeHtml(f.name)}</span></span>
                  <span class="sd-slot-sub">${escapeHtml(sub)}</span>
                </button>`;
              }
              return `<div class="sd-slot size-${f.code}" title="${escapeHtml(f.name)}">
                <span class="sd-slot-top"><span class="sd-slot-badge">${f.code}</span><span class="sd-slot-name">${escapeHtml(f.name)}</span></span>
                <span class="sd-slot-sub">${escapeHtml(sub)}</span>
              </div>`;
            })
            .join("")
        : `<div class="hint">无武器槽</div>`;

      // 防御槽 S/M/L 与辅助槽 A
      const utilSlots = [];
      for (const szCode of ["L", "M", "S"]) {
        const cnt = Number(sec[`${SD_UTIL_SIZE_KEY[szCode]}_utility_slots`] || 0);
        for (let i = 0; i < cnt; i++) {
          const kind = defStrategy.pattern[utilCursor % defStrategy.pattern.length];
          utilCursor += 1;
          const compId = kind === "shield" ? shieldId : kind === "armor" ? armorId : hullId;
          const pick = getCompVariantBySize(compId, SD_UTIL_SIZE_KEY[szCode]);
          const mods = pick?.v?.modifiers || {};
          const sh = Number(mods.ship_shield_add || 0);
          const ar = Number(mods.ship_armor_add || 0);
          const hl = Number(mods.ship_hull_add || 0);
          totalShield += sh;
          totalArmor += ar;
          totalHullBonus += hl;
          const val = sh || ar || hl;
          const lbl = kind === "shield" ? "护盾" : kind === "armor" ? "装甲" : "舰体";
          const subTxt = kind === "armor" && hl > 0 ? `装甲 +${ar} · 舰体 +${hl}` : `${lbl} +${val}`;
          const cObj = pick?.v?.cost || {};
          totalCost += Number(cObj.alloys || cObj.food || 0);
          totalPowerUsed += Math.max(0, -Number(pick?.v?.power || 0));
          utilSlots.push(`<div class="sd-slot util-${kind}">
            <span class="sd-slot-top"><span class="sd-slot-badge">${szCode}</span><span class="sd-slot-name">${escapeHtml(pick?.name || lbl)}</span></span>
            <span class="sd-slot-sub">${escapeHtml(subTxt)}</span>
          </div>`);
        }
      }
      const auxCnt = Number(sec.aux_utility_slots || 0);
      for (let i = 0; i < auxCnt; i++) {
        let auxId = "AFTERBURNER_2";
        let auxSub = "航速 +20% · 闪避 +10%";
        if (i === 0 && ((enemyProfile.evasion || 0) >= 35 || allSlotCodes.some((c) => ["X", "T", "L"].includes(c)))) {
          auxId = "FIRE_CONTROL_1";
          auxSub = "命中 +5%";
        } else if (i >= 1 && !isSmallHull) {
          auxId = autoRepairId;
          auxSub = "舰体/装甲再生";
        }
        const pick = getCompVariantBySize(auxId, "aux");
        const cObj = pick?.v?.cost || {};
        totalCost += Number(cObj.alloys || cObj.food || 0);
        totalPowerUsed += Math.max(0, -Number(pick?.v?.power || 0));
        utilSlots.push(`<div class="sd-slot util-aux">
          <span class="sd-slot-top"><span class="sd-slot-badge">A</span><span class="sd-slot-name">${escapeHtml(pick?.name || auxId)}</span></span>
          <span class="sd-slot-sub">${escapeHtml(auxSub)}</span>
        </div>`);
      }

      return `<div class="sd-section">
        <div class="sd-sec-head">
          <div class="sd-sec-title-row">
            <span class="sd-sec-title"><span class="sd-part-badge">${SD_PART_LABELS[part] || part}</span>${escapeHtml(sec.name)}</span>
            <span class="sd-sec-score">有效分 ${chosen.scoreSum.toFixed(1)}</span>
          </div>
          ${all.length > 1 ? `<div class="sd-sec-tabs">${tabsHtml}</div>` : ""}
        </div>
        <div class="sd-zone-label">武器与舰载机槽（${chosen.filled.length}）</div>
        <div class="sd-slot-grid">${weaponSlotsHtml}</div>
        ${utilSlots.length ? `<div class="sd-zone-label">防御与辅助槽（${utilSlots.length}）</div><div class="sd-slot-grid">${utilSlots.join("")}</div>` : ""}
      </div>`;
    })
    .join("");

  // 右侧核心必装系统栏
  const comp = pickCombatComputer(hull, allSlotCodes, isBio);
  const coreSlots = [
    { kind: "反应堆", name: isBio ? "生物能源核心" : "零点反应堆", sub: "顶级舰船供能" },
    { kind: "超光速引擎", name: isBio ? "生物跃迁引擎" : "跃迁引擎", sub: "跨星系瞬时跃迁" },
    { kind: "推进器", name: isBio ? "生物推进器" : "暗物质推进器", sub: "航速与闪避加成" },
    { kind: "传感器", name: isBio ? "生物传感器" : "快子传感器", sub: "侦测范围最大化" },
    { kind: "作战电脑", name: comp.name, sub: comp.sub },
  ];
  if (hull.id === "titan" || hull.id === "bio_titan") {
    coreSlots.push({ kind: "泰坦光环", name: "量子动荡器", sub: "敌方舰队射速 -10%", special: true });
  } else if (isBio) {
    coreSlots.push({ kind: "附加器官", name: "敏捷肌体器官", sub: "生物舰船航速/闪避专有槽", special: true });
  }

  const coreHtml = coreSlots
    .map(
      (cs) => `<div class="sd-core-slot ${cs.special ? "is-special" : ""}">
        <span class="sd-core-kind">${escapeHtml(cs.kind)}</span>
        <span class="sd-core-name">${escapeHtml(cs.name)}</span>
        <span class="sd-core-sub">${escapeHtml(cs.sub)}</span>
      </div>`
    )
    .join("");

  const slotSummaryMap = {};
  for (const c of allSlotCodes) slotSummaryMap[c] = (slotSummaryMap[c] || 0) + 1;
  const slotSummary = Object.entries(slotSummaryMap).map(([k, v]) => `${k}×${v}`).join(" ");
  const costLabel = isBio ? "预估食物" : "预估合金";

  mount.innerHTML = `
    <div class="sd-workbench">
      <div class="sd-sections">${sectionsHtml}</div>
      <div class="sd-core-rail">
        <div class="sd-core-title">核心必装系统（${coreSlots.length}）</div>
        <div class="sd-core-list">${coreHtml}</div>
      </div>
    </div>
    <div class="sd-footer">
      <div class="metric-pill good"><span>整船有效分</span><strong>${totalScore.toFixed(1)}</strong></div>
      <div class="metric-pill good"><span>整船日均 DPS</span><strong>${totalDps.toFixed(1)}</strong></div>
      <div class="metric-pill good"><span>船体值</span><strong>${(hull.hp || 0) + totalHullBonus}</strong></div>
      <div class="metric-pill good"><span>护盾 / 装甲</span><strong>${totalShield} / ${totalArmor}</strong></div>
      <div class="metric-pill good"><span>闪避 / 航速</span><strong>${hull.evasion}% / ${hull.speed}</strong></div>
      <div class="metric-pill"><span>武器槽</span><strong>${escapeHtml(slotSummary || "—")}</strong></div>
      <div class="metric-pill bad"><span>${costLabel}</span><strong>${Math.round(totalCost)}</strong></div>
      ${totalPowerUsed > 0 ? `<div class="metric-pill"><span>能耗估算</span><strong>${Math.round(totalPowerUsed)}</strong></div>` : ""}
    </div>
  `;
}

// 舰船组件速查：基于源码 source / variants.size / variants.modifiers / icon 的双层筛选与数值卡片
const SHIP_COMP_CATS = [
  { id: "all", label: "全部" },
  { id: "sections", label: "当前舰段" },
  { id: "shield", label: "护盾" },
  { id: "armor", label: "装甲与船体" },
  { id: "core", label: "核心必装" },
  { id: "aux_cloak", label: "辅助与隐身(A)" },
  { id: "strike_craft", label: "舰载机(H)" },
  { id: "weapon", label: "舰炮武器" },
  { id: "missile", label: "导弹与鱼雷(G)" },
  { id: "point_special", label: "点防与特殊(P/W)" },
];
const SHIP_COMP_SYS_LABELS = { default: "常规", bio_ship: "生物", fauna: "兽群" };
const SHIP_COMP_SLOT_LABELS = {
  LARGE: "H", small: "S", medium: "M", large: "L",
  extra_large: "X", extra_Large: "X", titanic: "T",
  torpedo: "G", point_defence: "P", aux: "A",
  planet_killer: "W", engulf: "吞噬",
};
const SHIP_COMP_SLOT_ORDER = ["S", "M", "L", "X", "T", "G", "P", "H", "A", "W", "吞噬"];
const SHIP_COMP_MUTATION_ORGANS = new Set([
  "VIRULENT_CYSTS", "VAMPIRIC_FLAGELLA", "HERDSONG_CHORDS", "GASTRIC_FOUNTAIN",
  "FISSILE_CORES", "STARBORNE_BIOLOGY", "RESTORATIVE_ENZYMES", "COMBAT_SYNAPSES",
  "BERSERKER_GLANDS", "CATALYTIC_BLADDER", "ENIGMATIC_DECODER_CHIP", "ENIGMATIC_ENCODER_CHIP",
]);
const SHIP_COMP_MOD_LABELS = {
  ship_shield_add: "护盾",
  ship_shield_mult: "护盾",
  ship_shield_regen_add_static: "护盾再生",
  ship_armor_add: "装甲",
  ship_armor_mult: "装甲",
  ship_armor_regen_add_perc: "装甲再生",
  ship_hull_add: "舰体",
  ship_hull_mult: "舰体",
  ship_hull_regen_add_perc: "舰体再生",
  ship_evasion_add: "闪避",
  ship_evasion_mult: "闪避",
  ship_speed_mult: "亚光速航速",
  ship_base_speed_mult: "基础航速",
  ship_cloaking_strength_add: "隐形强度",
  ship_reactor_power_mult: "反应堆输出",
  ship_capture_chance_add: "捕获概率",
  space_fauna_experience_gain_mult: "兽群经验",
};
const SHIP_COMP_PCT_MODS = new Set([
  "ship_shield_mult", "ship_armor_mult", "ship_hull_mult",
  "ship_armor_regen_add_perc", "ship_hull_regen_add_perc",
  "ship_evasion_mult", "ship_speed_mult", "ship_base_speed_mult",
  "ship_reactor_power_mult", "ship_capture_chance_add", "space_fauna_experience_gain_mult",
]);
const SHIP_COMP_RES_LABELS = {
  alloys: "合金", food: "食物", minerals: "矿物", energy: "能量",
  exotic_gases: "天然气", rare_crystals: "水晶", volatile_motes: "微粒",
  sr_dark_matter: "暗物质", sr_zro: "泽珞", sr_living_metal: "活体金属",
  nanites: "纳米", minor_artifacts: "文物",
};
const SHIP_COMP_FALLBACK_STATS = {
  core: "舰船核心必装部件（能源/跃迁/推进/侦查/电脑）",
  aux_cloak: "辅助槽/特殊器官组件",
  strike_craft: "舰载机/生物舰队中队",
  missile: "导弹/鱼雷武器组件",
  point_special: "点防御 / 巨像灭星 / 特殊支援武器",
  weapon: "舰炮武器组件",
  shield: "护盾防御组件",
  armor: "装甲/船体防御组件",
};

function getShipCompSystem(c) {
  const src = c.source || "";
  const cid = c.id || "";
  if (src.includes("01_mutations_components")) return "fauna";
  if (
    src.includes("02_biogenesis_components") ||
    cid === "neurochips" ||
    cid.startsWith("BIO_") ||
    cid.endsWith("_BIO") ||
    cid.endsWith("_bio")
  ) return "bio_ship";
  return "default";
}

function classifyShipComp(c) {
  const cid = c.id || "";
  const cidU = cid.toUpperCase();
  const src = c.source || "";
  const icon = (c.icon || "").toLowerCase();
  const vs = c.variants || [];
  const rawSizes = new Set(vs.map((v) => String(v.size || "")));
  const sizes = new Set([...rawSizes].map((s) => s.toLowerCase()));
  const mods = new Set(vs.flatMap((v) => Object.keys(v.modifiers || {})));

  if (
    src.includes("utilities_shields") ||
    (mods.has("ship_shield_add") && !mods.has("ship_armor_add")) ||
    cidU.includes("SHIELD_HARDENER") ||
    cidU.includes("ENERGY_FIELD_HARDENER") ||
    (icon.includes("shield") && !src.includes("weapon") && !cidU.includes("BREAKER"))
  ) return "shield";
  if (
    mods.has("ship_armor_add") || mods.has("ship_hull_add") ||
    mods.has("ship_armor_mult") || mods.has("ship_hull_mult") ||
    cidU.includes("ARMOR_HARDENER") || cidU.includes("REACTIVE_SCALES") ||
    icon.includes("armor") || icon.includes("carapace")
  ) return "armor";
  if (
    src.includes("strike_craft") || rawSizes.has("LARGE") || cid === "LEECHCRAFT" ||
    ["strike_craft", "bomber", "sapper", "amoeba", "flagella", "swarm_strike", "fighter", "scout_wing"].some((k) => icon.includes(k)) ||
    (cidU.includes("STRIKE_CRAFT") && cid !== "VAMPIRIC_FLAGELLA")
  ) return "strike_craft";
  if (
    mods.has("ship_cloaking_strength_add") || icon.includes("cloak") ||
    cidU.includes("CLOAK") || cid.startsWith("CAMOUFLAGE_") ||
    sizes.has("aux") || src.includes("utilities_aux") ||
    src.includes("utilities_afterburners") || src.includes("utilities_grand_archive") ||
    src.includes("utilities_distant_stars") || cidU.includes("BLESSING") ||
    cidU.includes("TENTACLES") || cidU.includes("FIRE_CONTROL") ||
    cidU.includes("ORBITAL_SHED_DISPERSER") || SHIP_COMP_MUTATION_ORGANS.has(cid) ||
    cid === "bio_ship_unique_components" || cid === "ENIGMATIC_DISRUPTION_FIELD"
  ) return "aux_cloak";
  if (
    src.includes("required_sets") || src.includes("utilities_reactors") ||
    ["reactor", "power_core", "hyperdrive", "jump_drive", "thruster", "sensor", "computer", "aura"].some((k) => icon.includes(k)) ||
    ["REACTOR", "POWER_CORE", "THRUSTER", "HYPERDRIVE", "JUMP_DRIVE", "SENSOR", "COMBAT_COMPUTER", "NEUROCHIP", "AURA", "FTL_"].some((k) => cidU.includes(k))
  ) return "core";
  if (
    src.includes("planet_killer") || sizes.has("planet_killer") || sizes.has("point_defence") ||
    src.includes("pointdefence") || cidU.includes("SPITTER_GUN") || cidU.includes("BARB_") ||
    ["BIO_HEALING_GUN_", "BIO_CONFUSER_GUN_", "BIO_ANTI_", "BIO_EVASION_GUN_", "BIO_FIRE_RATE_GUN_"].some((p) => cid.startsWith(p))
  ) return "point_special";
  if (
    sizes.has("torpedo") || src.includes("missiles") ||
    ["TORPEDO", "MISSILE", "MIASMA_LAUNCHER", "SPORE_LAUNCHER", "PSIONIC_BIO_LAUNCHER"].some((k) => cidU.includes(k))
  ) return "missile";
  return "weapon";
}

function formatShipCompNum(n, isPct = false) {
  if (isPct) return `${n > 0 ? "+" : ""}${Math.round(n * 1000) / 10}%`;
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function formatShipCompSeries(vals, isPct = false, withPlus = false) {
  const uniq = [...new Set(vals.filter((v) => typeof v === "number" && Number.isFinite(v)))].sort((a, b) => a - b);
  if (!uniq.length) return "";
  const fmt = (v) => (withPlus && !isPct && v > 0 ? "+" : "") + formatShipCompNum(v, isPct);
  if (uniq.length === 1) return fmt(uniq[0]);
  if (uniq.length <= 3) return uniq.map(fmt).join("/");
  return `${fmt(uniq[0])}~${fmt(uniq[uniq.length - 1])}`;
}

let shipCompCache = null;
function getParsedShipComponents() {
  const refs = [DB.component_sets, DB.ships];
  if (shipCompCache && refs[0] === shipCompCache.refs[0] && refs[1] === shipCompCache.refs[1]) {
    return shipCompCache.items;
  }
  const weaponsByName = new Map();
  for (const w of DB.ships?.weapons || []) {
    if (!w.name) continue;
    if (!weaponsByName.has(w.name)) weaponsByName.set(w.name, []);
    weaponsByName.get(w.name).push(w);
  }
  const items = (DB.component_sets || []).map((c) => {
    const sys = getShipCompSystem(c);
    const cat = classifyShipComp(c);
    const vs = c.variants || [];
    const slotSet = new Set();
    for (const v of vs) {
      const lbl = SHIP_COMP_SLOT_LABELS[v.size] || SHIP_COMP_SLOT_LABELS[String(v.size || "").toLowerCase()];
      if (lbl) slotSet.add(lbl);
    }
    const slots = [...slotSet].sort((a, b) => {
      const ia = SHIP_COMP_SLOT_ORDER.indexOf(a);
      const ib = SHIP_COMP_SLOT_ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });

    // 属性摘要：优先取 variants.modifiers，否则尝试匹配 ships.json 同名武器数据
    const modBuckets = new Map();
    for (const v of vs) {
      for (const [mk, mv] of Object.entries(v.modifiers || {})) {
        if (typeof mv !== "number") continue;
        if (!modBuckets.has(mk)) modBuckets.set(mk, []);
        modBuckets.get(mk).push(mv);
      }
    }
    const statParts = [];
    if (modBuckets.size) {
      for (const [mk, vals] of modBuckets) {
        const lbl = SHIP_COMP_MOD_LABELS[mk] || modLabel(mk);
        const isPct = SHIP_COMP_PCT_MODS.has(mk);
        statParts.push(`${lbl} ${formatShipCompSeries(vals, isPct, true)}`);
        if (statParts.length >= 3) break;
      }
    } else if (["weapon", "missile", "point_special", "strike_craft"].includes(cat)) {
      const matched = weaponsByName.get(c.name) || [];
      if (matched.length) {
        const dpsVals = matched.map((w) => getWeaponDps(w)).filter((v) => v > 0);
        const rangeVals = matched.map((w) => Number(w.range) || 0).filter((v) => v > 0);
        if (dpsVals.length) statParts.push(`日均DPS ${formatShipCompSeries(dpsVals, false, false)}`);
        if (rangeVals.length) statParts.push(`射程 ${formatShipCompSeries(rangeVals, false, false)}`);
        const shPen = Math.max(...matched.map((w) => w.shieldPenetration || 0));
        const arPen = Math.max(...matched.map((w) => w.armorPenetration || 0));
        if (shPen > 0 || arPen > 0) statParts.push(`穿透 ${Math.round(shPen * 100)}/${Math.round(arPen * 100)}%`);
      }
    }
    const statsText = statParts.length ? statParts.join(" · ") : (SHIP_COMP_FALLBACK_STATS[cat] || "");

    // 元信息：能耗/供能、主要花费、前置科技
    const metaParts = [];
    const negPow = vs.map((v) => -v.power).filter((n) => n > 0);
    const posPow = vs.map((v) => v.power).filter((n) => n > 0);
    if (negPow.length) metaParts.push(`能耗 ${formatShipCompSeries(negPow, false, false)}`);
    else if (posPow.length) metaParts.push(`供能 +${formatShipCompSeries(posPow, false, false)}`);

    const costBuckets = new Map();
    for (const v of vs) {
      for (const [rk, rv] of Object.entries(v.cost || {})) {
        if (typeof rv !== "number" || rv <= 0) continue;
        if (!costBuckets.has(rk)) costBuckets.set(rk, []);
        costBuckets.get(rk).push(rv);
      }
    }
    const costKeys = ["alloys", "food", "exotic_gases", "rare_crystals", "volatile_motes", "sr_dark_matter", "sr_zro", "sr_living_metal", "minor_artifacts"];
    let costAdded = 0;
    for (const rk of costKeys) {
      if (!costBuckets.has(rk)) continue;
      metaParts.push(`${SHIP_COMP_RES_LABELS[rk] || rk} ${formatShipCompSeries(costBuckets.get(rk), false, false)}`);
      if (++costAdded >= 2) break;
    }

    const prereqIds = [...new Set(vs.flatMap((v) => v.prerequisites || []))];
    const prereqNames = prereqIds.map((tid) => lookupName("tech", tid));
    if (prereqNames.length) metaParts.push(`前置 ${prereqNames[0]}${prereqNames.length > 1 ? ` 等${prereqNames.length}项` : ""}`);

    const richness = modBuckets.size * 100 + vs.length * 10 + costBuckets.size + prereqIds.length;
    const searchHay = `${c.name} ${c.id} ${statsText} ${prereqNames.join(" ")} ${prereqIds.join(" ")}`.toLowerCase();
    return {
      id: c.id,
      name: c.name,
      sys,
      cat,
      slots,
      statsText,
      metaText: metaParts.join(" · "),
      richness,
      searchHay,
    };
  });
  shipCompCache = { refs, items };
  return items;
}

function getSectionPartLabel(id) {
  const u = String(id || "").toUpperCase();
  if (u.includes("_BOW_")) return "舰艏";
  if (u.includes("_MID_")) return "舰舯";
  if (u.includes("_STERN_")) return "舰艉";
  if (u.includes("_CORE_")) return "核心";
  return "";
}

function renderShipComponentGuide() {
  const host = $("#shipCompGroups");
  if (!host) return;
  const sysTabs = $("#shipCompSystemTabs");
  const catTabs = $("#shipCompCatTabs");
  const countBadge = $("#shipCompCountBadge");
  const moreWrap = $("#shipCompMoreWrap");
  const moreBtn = $("#shipCompMore");

  const activeSys = STATE.shipCompSystem || "auto";
  const effectiveSys = activeSys === "auto"
    ? (STATE.yardCategory === "space_fauna" ? "fauna" : (STATE.shipCategory || "default"))
    : activeSys;
  if (sysTabs) {
    const autoLabel = STATE.yardCategory === "space_fauna"
      ? "当前模组（兽群）"
      : (STATE.shipCategory === "bio_ship" ? "当前模组（生物）" : "当前模组（常规）");
    sysTabs.querySelectorAll(".seg-btn").forEach((b) => {
      const k = b.dataset.compsys;
      b.classList.toggle("active", k === activeSys);
      if (k === "auto") b.textContent = autoLabel;
    });
  }

  if (!isDataReady("component_sets")) {
    if (countBadge) countBadge.textContent = "加载中";
    if (moreWrap) moreWrap.hidden = true;
    host.innerHTML = `<div class="hint">正在加载舰船组件数据…</div>`;
    return;
  }

  const q = ($("#shipCompSearch")?.value || "").trim().toLowerCase();
  const hull = getCurrentHull();

  // 当前舰体可用舰段卡片
  const sectionCards = (hull ? (DB.section_templates || []).filter((s) => s.ship_size === hull.id) : [])
    .map((s) => {
      const part = getSectionPartLabel(s.id);
      const tags = part ? [`${hull.name}·${part}`] : [hull.name];
      const statParts = [];
      if (s.component_slots?.length) statParts.push(`武器槽 ${s.component_slots.join("/")}`);
      const utilParts = [];
      if (s.large_utility_slots) utilParts.push(`L×${s.large_utility_slots}`);
      if (s.medium_utility_slots) utilParts.push(`M×${s.medium_utility_slots}`);
      if (s.small_utility_slots) utilParts.push(`S×${s.small_utility_slots}`);
      if (s.aux_utility_slots) utilParts.push(`A×${s.aux_utility_slots}`);
      if (utilParts.length) statParts.push(`防御/辅助 ${utilParts.join(" ")}`);
      const costParts = Object.entries(s.cost || {})
        .filter(([, v]) => typeof v === "number" && v > 0)
        .map(([rk, rv]) => `${SHIP_COMP_RES_LABELS[rk] || rk} ${rv}`);
      const metaText = [...costParts, s.id].filter(Boolean).join(" · ");
      return {
        isSection: true,
        id: s.id,
        name: s.name,
        cat: "sections",
        tags,
        systems: [hull.shipCategory === "bio_ship" ? "bio_ship" : "default"],
        statsText: statParts.join(" · ") || "舰体标准舰段",
        metaText,
        searchHay: `${s.name} ${s.id} ${part} ${hull.name}`.toLowerCase(),
      };
    })
    .filter((sc) => !q || sc.searchHay.includes(q));

  // 过滤体系 + 跨体系同名合并去重
  const allParsed = getParsedShipComponents();
  const bySys = allParsed.filter((it) => {
    if (effectiveSys !== "all" && it.sys !== effectiveSys) return false;
    if (q && !it.searchHay.includes(q)) return false;
    return true;
  });

  const mergedMap = new Map();
  for (const it of bySys) {
    const key = `${it.cat}|${it.name}`;
    if (!mergedMap.has(key)) {
      mergedMap.set(key, {
        ...it,
        systems: [it.sys],
        slots: [...it.slots],
        mergedCount: 1,
      });
    } else {
      const prev = mergedMap.get(key);
      if (!prev.systems.includes(it.sys)) prev.systems.push(it.sys);
      for (const sl of it.slots) {
        if (!prev.slots.includes(sl)) prev.slots.push(sl);
      }
      prev.mergedCount += 1;
      if (it.richness > prev.richness) {
        prev.statsText = it.statsText;
        prev.metaText = it.metaText;
        prev.id = it.id;
        prev.richness = it.richness;
      }
    }
  }
  const merged = [...mergedMap.values()].sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));

  // 各分类实时计数
  const catCounts = new Map([["all", merged.length + sectionCards.length], ["sections", sectionCards.length]]);
  for (const c of SHIP_COMP_CATS) {
    if (c.id !== "all" && c.id !== "sections") catCounts.set(c.id, 0);
  }
  for (const it of merged) catCounts.set(it.cat, (catCounts.get(it.cat) || 0) + 1);

  if (catTabs) {
    catTabs.innerHTML = SHIP_COMP_CATS.map((c) => {
      const cnt = catCounts.get(c.id) || 0;
      const active = STATE.shipCompCat === c.id;
      return `<button type="button" class="btn btn-sm ${active ? "btn-primary" : ""}" data-compcat="${c.id}" ${cnt === 0 && c.id !== "all" && !active ? "disabled" : ""}>${c.label} (${cnt})</button>`;
    }).join("");
  }

  const activeCat = STATE.shipCompCat || "all";
  let shownPool;
  if (activeCat === "sections") shownPool = sectionCards;
  else if (activeCat === "all") shownPool = [...sectionCards, ...merged];
  else shownPool = merged.filter((it) => it.cat === activeCat);

  if (countBadge) countBadge.textContent = `${shownPool.length} 项`;
  if (!shownPool.length) {
    if (moreWrap) moreWrap.hidden = true;
    host.innerHTML = `<div class="hint">当前筛选下没有匹配的组件。</div>`;
    return;
  }

  const LIMIT = 24;
  const isExpanded = Boolean(STATE.shipCompExpanded);
  const visible = isExpanded ? shownPool : shownPool.slice(0, LIMIT);
  if (moreWrap && moreBtn) {
    if (shownPool.length > LIMIT) {
      moreWrap.hidden = false;
      moreBtn.textContent = isExpanded ? "收起列表" : `展开剩余 ${shownPool.length - LIMIT} 项（共 ${shownPool.length} 项）`;
    } else {
      moreWrap.hidden = true;
    }
  }

  host.innerHTML = visible
    .map((it) => {
      if (it.isSection) {
        return `<div class="comp-card comp-card-section">
          <div class="comp-head">
            <span class="comp-title">${escapeHtml(it.name)}</span>
            <span class="comp-tags">${it.tags.map((t) => `<span class="comp-tag slot-tag">${escapeHtml(t)}</span>`).join("")}</span>
          </div>
          <div class="comp-stats">${escapeHtml(it.statsText)}</div>
          <div class="comp-meta">${escapeHtml(it.metaText)}</div>
        </div>`;
      }
      const sysTags = effectiveSys === "all" || it.systems.length > 1
        ? it.systems.map((s) => `<span class="comp-tag ${s === "bio_ship" ? "sys-bio" : s === "fauna" ? "sys-fauna" : ""}">${SHIP_COMP_SYS_LABELS[s] || s}</span>`).join("")
        : "";
      const slotText = it.slots.length ? it.slots.join("/") : "";
      const slotTag = slotText ? `<span class="comp-tag slot-tag">${escapeHtml(slotText)}</span>` : "";
      const metaTail = it.mergedCount > 1 ? `${it.id} ×${it.mergedCount}` : it.id;
      const metaFull = it.metaText ? `${it.metaText} · ${metaTail}` : metaTail;
      return `<div class="comp-card">
        <div class="comp-head">
          <span class="comp-title">${escapeHtml(it.name)}</span>
          <span class="comp-tags">${slotTag}${sysTags}</span>
        </div>
        <div class="comp-stats">${escapeHtml(it.statsText)}</div>
        <div class="comp-meta">${escapeHtml(metaFull)}</div>
      </div>`;
    })
    .join("");
}

// ================= 流派强度四维诊断 =================
function sumMods(totalMods, keys) {
  return keys.reduce((acc, key) => acc + (totalMods[key] || 0), 0);
}

function strengthRating(score, good, mid) {
  return score >= good ? "强" : score >= mid ? "中" : "弱";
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
function getEmpireGroup() {
  const a = STATE.authority || "";
  // 仅「机械智能」格式塔政体归入智械档位表；个体智械（民主/寡头 + 机械物种）使用常规理念，单列一组用常规档位表
  if (a === "auth_machine_intelligence") return "智械";
  if (a === "auth_hive_mind" || STATE.speciesClass === "HIVE") return "蜂群";
  if (STATE.species === "MACHINE" || STATE.speciesClass === "MACHINE") return "个体智械";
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

function evaluateBuildStrength(totalMods, warnings) {
  const trads = STATE.traditions || [];
  const perks = STATE.ascensionPerks || [];
  const civics = STATE.civics || [];
  const traits = STATE.traits || [];
  const ethics = STATE.ethics || [];
  const origin = STATE.origin || "";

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
    } else if (name === "经济滚雪球") {
      score += traits.length * 0.03;
    } else if (name === "舰队征服") {
      if (getCurrentWeapon()) score += 0.15;
      if (ethics.some((e) => e.includes("militarist"))) score += 0.1;
    }
    focusScores[name] = score;
  }

  const ranked = Object.entries(focusScores).sort((a, b) => b[1] - a[1]);
  const focusName = ranked[0][0];
  const focusScore = ranked[0][1];
  const topKeys = focusKeys[focusName];
  const multCount = topKeys.filter((k) => (totalMods[k] || 0) > 0).length;
  const group = getEmpireGroup();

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

  // ④ 可替换性/锁定与规模代价（社区 4.6 明确"不可移除"降档；规模惩罚是硬性成本）
  // 锁定扣分只对有机体适用：失控机仆/同化者等是格式塔核心玩法，不该用有机体尺子扣
  const lockedCount = group === "有机体" ? civics.filter((id) => LOCKED_CIVICS_46.has(id)).length : 0;
  const negativeTraits = traits.filter((id) => {
    const tr = DB.species_traits.find((x) => x.id === id);
    return tr && (tr.cost || 0) < 0;
  }).length;
  const penalty = lockedCount * 0.5 + warnings.length * 0.6 + negativeTraits * 0.2;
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
  return {
    rows,
    overall: tier46Overall(Math.max(0, raw)),
    focus: focusName,
    group,
    detail: { core: coreReason, econ: econReason, mil: milReason, form: flexReason },
    raw,
  };
}

function renderStrengthDiagnosis(totalMods, warnings) {
  const host = $("#strengthDiagnosis");
  if (!host) return;
  const d = evaluateBuildStrength(totalMods, warnings);
  const tierCls = (v) => (v === "S" || v === "A" ? "good" : v === "B" ? "warn" : "bad");
  const detail = d.detail || {};
  const detailKey = { 核心机制: "core", 有效产出: "econ", 军事效能: "mil", "成型/门槛": "form" };
  host.innerHTML = `
    <div class="diagnosis-overall"><span>4.6 社区口径</span><strong>${escapeHtml(d.overall)}</strong><span>${escapeHtml(d.group)} · 主攻 ${escapeHtml(d.focus)}</span></div>
    ${d.rows
      .map(
        (r) => `
        <div class="diagnosis-row">
          <span class="diag-name">${escapeHtml(r.name)}</span>
          <span class="diag-score ${tierCls(r.rating)}">${escapeHtml(r.rating)}</span>
          <span class="diag-reason">${escapeHtml(detail[detailKey[r.name]] || r.reason || "")}</span>
        </div>`
      )
      .join("")}
    <div class="diag-formula">S/A/B/C/D：核心机制与成型/门槛按 4.6 社区定性口径（S/A 档组件、锁定与规模代价）；有效产出与军事效能按社区量化指标折算（经济/科研修正、射速/容量/指挥/武器）。社区无公开加权算式，分档为辅助判断，非实战评级。</div>
  `;
}

function getUsedEthicPoints() {
  return STATE.ethics.reduce((acc, eid) => {
    const e = DB.ethics.find((x) => x.id === eid);
    return acc + (e ? e.cost : 0);
  }, 0);
}

// ================= 推荐流派模板（v4.6.2 源码校验 0 冲突 · S 级精选） =================
const BUILD_TEMPLATES = [
  {
    id: "clone_catalytic_rush",
    name: "【早战霸主 · 首推】克隆水生 · 催化熔炉",
    tag: "T0 军国早战",
    featured: true,
    summary: "克隆大军 15 年满人口 + 催化技师 3.75 基础合金 + 备战/熔炉/指挥三信条（爆船不断科研，射速 +73% / 容量 +70%），配旋风导弹巡洋舰。",
    state: {
      speciesClass: "HUM", species: "BIOLOGICAL", shipCategory: "default", yardCategory: "default",
      habitability: "trait_pc_ocean_preference",
      traits: ["trait_aquatic", "trait_intelligent", "trait_natural_engineers", "trait_solitary", "trait_unruly"],
      rulerTrait: "leader_trait_spark_of_genius", citizenship: "citizenship_full",
      authority: "auth_oligarchic",
      ethics: ["ethic_fanatic_militarist", "ethic_materialist"],
      origin: "origin_clone_army",
      thirdSlot: true,
      civics: ["civic_catalytic_processing", "civic_distinguished_admiralty", "civic_meritocracy"],
      tenets: ["tenet_readiness", "tenet_crucible_principle", "tenet_chain_of_command"],
      tenetTier: 3,
      policies: { economic_policy: "economic_policy_military", diplomatic_stance: "diplo_stance_supremacist", war_doctrine: "no_retreat_doctrine" },
      traditions: ["tradition_supremacy", "tradition_prosperity", "tradition_cloning", "tradition_enmity", "tradition_statecraft"],
      ascensionPerks: ["ap_technological_ascendancy", "ap_imperial_prerogative", "ap_engineered_evolution", "ap_galactic_force_projection"],
      hullId: "cruiser", weaponId: "SWARMER_MISSILE_2", weaponFamily: "导弹",
    },
  },
  {
    id: "devouring_bio_swarm",
    name: "【总体战早战】噬杀蜂群 · 生物舰海",
    tag: "无外交平推",
    featured: false,
    summary: "始祖蜂巢 + 噬杀蜂群（造舰费 -25% / 船体 +25% / 容量 +33%）+ 有机再加工，配生物旋风导弹先驱舰。",
    state: {
      speciesClass: "ART", species: "BIOLOGICAL", shipCategory: "bio_ship", yardCategory: "bio_ship",
      habitability: "trait_pc_continental_preference",
      traits: ["trait_rapid_breeders", "trait_very_strong", "trait_unruly", "trait_solitary"],
      rulerTrait: "trait_ruler_feedback_loop", citizenship: "citizenship_full",
      authority: "auth_hive_mind", ethics: ["ethic_gestalt_consciousness"],
      origin: "origin_progenitor_hive",
      thirdSlot: true,
      civics: ["civic_hive_devouring_swarm", "civic_hive_catalytic_processing", "civic_hive_subsumed_will"],
      tenets: [], policies: { war_doctrine: "no_retreat_doctrine" },
      traditions: ["tradition_supremacy", "tradition_unyielding", "tradition_prosperity", "tradition_purity", "tradition_synchronicity"],
      ascensionPerks: ["ap_one_vision", "ap_imperial_prerogative", "ap_engineered_evolution", "ap_galactic_force_projection"],
      hullId: "harbinger_stage_1", weaponId: "TORPEDO_BIO_SWARMER_MISSILE_2", weaponFamily: "导弹",
    },
  },
  {
    id: "arc_machine_modularity",
    name: "【科研工业】电弧智械 · 模块合成",
    tag: "种田科研",
    featured: false,
    summary: "电弧焊机开局保底熔炉巨构 + 智械制造者 4.0 基础合金 + 模块化合成飞升，中后期聚能电弧战列海。",
    state: {
      speciesClass: "MACHINE", species: "MACHINE", shipCategory: "default", yardCategory: "default",
      habitability: "trait_wet_planet_preference",
      traits: ["trait_robot_logic_engines", "trait_robot_mass_produced", "trait_robot_high_bandwidth", "trait_robot_luxurious"],
      rulerTrait: "leader_trait_spark_of_genius", citizenship: "citizenship_full_machine",
      authority: "auth_machine_intelligence", ethics: ["ethic_gestalt_consciousness"],
      origin: "origin_arc_welders",
      thirdSlot: true,
      civics: ["civic_machine_maintenance_protocols", "civic_machine_replication", "civic_machine_ota_updates"],
      tenets: [], policies: {},
      traditions: ["tradition_statecraft", "tradition_prosperity", "tradition_modularity", "tradition_supremacy", "tradition_synchronicity"],
      ascensionPerks: ["ap_technological_ascendancy", "ap_imperial_prerogative", "ap_synthetic_age", "ap_galactic_wonders_utopia_and_megacorp"],
      hullId: "battleship", weaponId: "ARC_EMITTER_2", weaponFamily: "能量",
    },
  },
  {
    id: "memorial_psionic_unity",
    name: "【凝聚力飞升】记念祭司 · 虚境灵能",
    tag: "高凝速飞升",
    featured: false,
    summary: "虚空居者 + 记念主义 + 尊崇祭司团 + 星海纪念堂，海量凝聚力极速点满传统与虚境灵能飞升。",
    state: {
      speciesClass: "HUM", species: "BIOLOGICAL", shipCategory: "default", yardCategory: "default",
      habitability: "trait_pc_habitat_preference",
      traits: ["trait_traditional", "trait_intelligent", "trait_rapid_breeders", "trait_unruly", "trait_deviants"],
      rulerTrait: "trait_ruler_charismatic", citizenship: "citizenship_full",
      authority: "auth_oligarchic", ethics: ["ethic_fanatic_spiritualist", "ethic_egalitarian"],
      origin: "origin_void_dwellers",
      thirdSlot: true,
      civics: ["civic_memorialist", "civic_exalted_priesthood", "civic_meritocracy"],
      tenets: [], policies: { economic_policy: "economic_policy_civilian" },
      traditions: ["tradition_harmony", "tradition_prosperity", "tradition_psionics_shroud", "tradition_statecraft", "tradition_supremacy"],
      ascensionPerks: ["ap_one_vision", "ap_imperial_prerogative", "ap_mind_over_matter", "ap_technological_ascendancy"],
      env: { citadel: true, ringworld: false, saints: true, memorialLevel: 3 },
      hullId: "battleship", weaponId: "ARC_EMITTER_2", weaponFamily: "能量",
    },
  },
  {
    id: "primal_beastmasters_fauna",
    name: "【博物驯兽】野性万兽 · 太空兽群",
    tag: "太空兽群",
    featured: false,
    summary: "野性呼唤 + 万兽之王 + 驯化/博物双传统 + 巨兽之怒飞升，联动生物设计器 16 格虚空三头虫。",
    state: {
      speciesClass: "PLANT", species: "BIOLOGICAL", shipCategory: "bio_ship", yardCategory: "space_fauna",
      habitability: "trait_pc_tropical_preference",
      traits: ["trait_agrarian", "trait_intelligent", "trait_natural_sociologists", "trait_unruly", "trait_solitary"],
      rulerTrait: "trait_ruler_eye_for_talent", citizenship: "citizenship_full",
      authority: "auth_democratic", ethics: ["ethic_fanatic_militarist", "ethic_materialist"],
      origin: "origin_primal_calling",
      thirdSlot: true,
      civics: ["civic_beastmasters", "civic_catalytic_processing", "civic_distinguished_admiralty"],
      tenets: ["tenet_readiness", "tenet_chain_of_command", "tenet_war_bonds"],
      tenetTier: 3,
      policies: { space_fauna_growth: "excessive_space_fauna_growth" },
      traditions: ["tradition_domestication", "tradition_archivism", "tradition_mutation", "tradition_supremacy", "tradition_prosperity"],
      ascensionPerks: ["ap_one_vision", "ap_imperial_prerogative", "ap_engineered_evolution", "ap_behemoths"],
      hullId: "voidworms_titan", weaponId: "", faunaSlotPlan: "balanced",
    },
  },
];

// 只在模板选择变化时更新侧栏，普通编辑保留展开状态和焦点。
const TEMPLATE_SIGNS = {
  clone_catalytic_rush: "M3 19 12 3l9 16-9-5-9 5Zm9-10v5M8 20l4-2 4 2",
  devouring_bio_swarm: "M3 4q0 8 9 16Q21 12 21 4l-6 6-3-6-3 6-6-6Zm6 6 3 5 3-5",
  arc_machine_modularity: "m12 2 9 5v10l-9 5-9-5V7zm0 0v6l4 2v5l-4 2-4-2v-5l4-2M3 17l5-2m8 0 5 2",
  memorial_psionic_unity: "M2 12q10-14 20 0Q12 26 2 12ZM12 8a4 4 0 1 0 .01 0ZM12 2v2m0 16v2",
  primal_beastmasters_fauna: "m12 21-5-6L3 4l7 6 2-6 2 6 7-6-4 11Zm-4-9 4 4 4-4",
};

function renderBuildTemplates() {
  const grid = $("#buildTemplatesGrid");
  if (!grid) return;
  const badge = $("#activeTemplateBadge");
  const cur = BUILD_TEMPLATES.find((t) => t.id === STATE.activeTemplateId);
  if (badge) badge.textContent = cur ? `当前：${cur.tag}` : `${BUILD_TEMPLATES.length} 套 v4.6.2 精选`;
  if (grid.dataset.templateId === STATE.activeTemplateId && grid.childElementCount) return;
  const expanded = new Set(Array.from(grid.querySelectorAll("details[open]"), el => el.dataset.template));
  const firstRender = !grid.childElementCount;
  grid.dataset.templateId = STATE.activeTemplateId;
  grid.innerHTML = BUILD_TEMPLATES.map((tpl) => {
    const active = STATE.activeTemplateId === tpl.id;
    const shipJump = tpl.state.yardCategory === "space_fauna" ? "ships" : "";
    const open = expanded.has(tpl.id) || (firstRender && tpl.featured);
    return `<details class="tpl-card ${active ? "selected" : ""}" data-template="${tpl.id}" ${open ? "open" : ""}>
      <summary class="tpl-head">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TEMPLATE_SIGNS[tpl.id]}"/></svg>
        <span class="tpl-title">${escapeHtml(tpl.name.replace(/^【.*?】/, ""))}<small>${active ? "已套用 · " : ""}${escapeHtml(tpl.tag)}</small></span>
      </summary>
      <div class="tpl-summary">${escapeHtml(tpl.summary)}</div>
      <div class="tpl-actions">
        <button type="button" class="btn btn-sm ${active || tpl.featured ? "btn-primary" : ""}" data-apply-tpl="${tpl.id}">${active ? "已套用" : "一键套用"}</button>
        <button type="button" class="btn btn-sm" data-apply-tpl="${tpl.id}" data-tpl-jump="late">套用并查看强度</button>
        ${shipJump ? `<button type="button" class="btn btn-sm" data-apply-tpl="${tpl.id}" data-tpl-jump="ships">套用并查看配装</button>` : ""}
      </div>
    </details>`;
  }).join("");
}

function applyBuildTemplate(tplId, jumpView = "") {
  const tpl = BUILD_TEMPLATES.find((t) => t.id === tplId);
  if (!tpl) return;
  const s = tpl.state;
  // 切换模板时清掉旧构筑的副物种、舰段、议员等级等，保留导航和折叠偏好。
  const { activeView, activePhase, activeStep, lastSetupStep, collapsedCards } = STATE;
  Object.assign(STATE, createDefaultState(), JSON.parse(JSON.stringify(s)), {
    activeView, activePhase, activeStep, lastSetupStep, collapsedCards,
    activeTemplateId: tpl.id, shipTouched: true,
  });
  if (!s.habitability) applyOriginHabitability(STATE);
  syncEnvInputs();
  renderSimulator();
  if (jumpView === "late") {
    activateView("late");
    window.scrollTo({ top: 0, behavior: "instant" });
  } else if (jumpView === "ships") {
    activateView("ships");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  showToast(`已套用模板：${tpl.name}`);
}

// 按当前可见视图/步骤只重建对应区块：隐藏步骤在 switchStep 切到时按最新 STATE 重建，
// 跨步骤校验依然准确，但避免每次点击把 8 个步骤 + 中期列表全量重建（418KB HTML）。
function renderStepBlocks(step) {
  if (step === "species") {
    renderSpeciesAndTraits();
    renderSecondarySpecies();
    renderRulerAndRights();
    return;
  }
  if (step === "core") {
    const authObj = DB.authorities.find((a) => a.id === STATE.authority);
    $("#selectedAuthBadge").textContent = authObj ? authObj.name : "未选择";

    // 1) 政体
    $("#authorityGrid").innerHTML = DB.authorities
      .map(
        (a) => `
      <button type="button" class="choice-card ${a.id === STATE.authority ? "selected" : ""}" data-auth="${a.id}">
        <span class="choice-title">${escapeHtml(a.name)}</span>
        <span class="choice-sub">${escapeHtml(a.id)}</span>
      </button>`
      )
      .join("");

    // 2) 思潮
    const usedPoints = getUsedEthicPoints();
    const pb = $("#ethicPointsBadge");
    pb.textContent = `点数 ${usedPoints} / 3`;
    pb.className = `badge ${usedPoints === 3 ? "badge-ok" : "badge-bad"}`;

    const visibleEthics = DB.ethics.filter((e) => STATE.showAbsolute || !e.is_absolute || STATE.ethics.includes(e.id));
    $("#ethicGrid").innerHTML = visibleEthics
      .map(
        (e) => `
      <button type="button" class="choice-card ${STATE.ethics.includes(e.id) ? "selected" : ""}" data-ethic="${e.id}">
        <span class="choice-title">
          <span>${escapeHtml(e.name)}</span>
          <span class="cost-dot ${e.is_gestalt ? "gestalt" : e.is_fanatic || e.is_absolute ? "fanatic" : ""}">${e.cost}点</span>
        </span>
        <span class="choice-sub">${escapeHtml(e.id.replace("ethic_", ""))}</span>
      </button>`
      )
      .join("");
    return;
  }
  if (step === "origin") { renderOriginList(); return; }
  if (step === "civics") { renderCivicList(); return; }
  if (step === "tenets") { renderTenetList(); renderSelectedTenetDetails(); return; }
  if (step === "policies") { renderPolicyList(); return; }
  if (step === "traditions") { renderTraditions(); return; }
  if (step === "perks") { renderAscensionPerks(); return; }
  if (step === "env" || step === "mid") { renderResolutionList(); renderMidStructList(); }
}

// 同步刷新顶部分步子标签上的 6 个计数徽章，避免增量渲染或重置后滞后
function updateSubtabPills() {
  const budget = computeTraitBudget(STATE);
  const subTrait = $("#subtabTraitInfo");
  if (subTrait) {
    subTrait.textContent = `${budget.remainingPoints}点`;
    subTrait.className = `subtab-pill ${budget.remainingPoints < 0 || budget.usedPicks > budget.maxPicks ? "bad" : ""}`;
  }
  const maxCivics = STATE.thirdSlot ? 3 : 2;
  const subCivic = $("#subtabCivicCount");
  if (subCivic) subCivic.textContent = `${STATE.civics.length}/${maxCivics}`;
  const subTenet = $("#subtabTenetCount");
  if (subTenet) subTenet.textContent = `${STATE.tenets.length}/3`;
  const subPolicy = $("#subtabPolicyCount");
  if (subPolicy) subPolicy.textContent = String(Object.keys(STATE.policies).filter((k) => STATE.policies[k]).length);
  const subTrad = $("#subtabTradCount");
  if (subTrad) subTrad.textContent = `${STATE.traditions.length}/7`;
  const subPerk = $("#subtabPerkCount");
  if (subPerk) subPerk.textContent = `${STATE.ascensionPerks.length}/8`;
}

// 全局区块每次必刷，满足红线 5：改开关同步刷新已选速览、舰队预览与右侧结算。
function renderSimulator() {
  const view = STATE.activeView || "setup";
  const step = view === "setup" ? STATE.activeStep : view;
  renderStepBlocks(step);
  renderBuildTemplates();
  updateSubtabPills();
  renderFleetPreview();
  renderSelectedChips();
  renderSummary(STATE.thirdSlot ? 3 : 2, getUsedEthicPoints());
}

// 搜索框专用：只重建对应列表，不触碰政体/思潮/舰船/结算等无关区块。
// 校验逻辑与 renderSimulator 内联版本完全一致，避免两处口径漂移。
function renderOriginList() {
  const oQuery = ($("#originSearch").value || "").trim().toLowerCase();
  const filteredOrigins = DB.origins.filter(
    (o) => !oQuery || o.name.toLowerCase().includes(oQuery) || o.id.toLowerCase().includes(oQuery)
  );
  $("#originList").innerHTML = filteredOrigins
    .map((o) => {
      const chk = checkItemValidity(o, STATE);
      return `
      <div class="choice-entry">
      <button type="button" class="choice-card ${o.id === STATE.origin ? "selected" : ""} ${chk.ok ? "" : "invalid"}" data-origin="${o.id}">
        <span class="choice-title">${escapeHtml(o.name)}</span>
        <span class="choice-sub">${escapeHtml(o.id)}</span>
        ${!chk.ok ? `<span class="choice-err">${escapeHtml(chk.reasons[0])}</span>` : ""}
      </button>
      ${choiceDetails("origin", o, chk)}
      </div>`;
    })
    .join("");
}

function renderCivicList() {
  const maxCivics = STATE.thirdSlot ? 3 : 2;
  const cQuery = ($("#civicSearch").value || "").trim().toLowerCase();
  const cb = $("#civicCountBadge");
  cb.textContent = `${STATE.civics.length} / ${maxCivics}`;
  cb.className = `badge ${STATE.civics.length <= maxCivics ? "badge-ok" : "badge-bad"}`;
  const subCivic = $("#subtabCivicCount");
  if (subCivic) subCivic.textContent = `${STATE.civics.length}/${maxCivics}`;

  const civicCards = DB.civics
    .map((c) => {
      const selected = STATE.civics.includes(c.id);
      const ctxWithoutSelf = { ...STATE, civics: STATE.civics.filter((x) => x !== c.id) };
      const chk = checkItemValidity(c, ctxWithoutSelf);
      return { c, selected, chk };
    })
    .filter(({ c, selected, chk }) => {
      if (cQuery && !c.name.toLowerCase().includes(cQuery) && !c.id.toLowerCase().includes(cQuery)) return false;
      if (STATE.onlyValidCivics && !chk.ok && !selected) return false;
      return true;
    })
    .sort((a, b) => Number(b.selected) - Number(a.selected) || Number(b.chk.ok) - Number(a.chk.ok));

  $("#civicList").innerHTML = civicCards
    .map(
      ({ c, selected, chk }) => `
      <div class="choice-entry">
      <button type="button" class="choice-card ${selected ? "selected" : ""} ${chk.ok ? "" : "invalid"}" data-civic="${c.id}">
        <span class="choice-title">
          <span>${escapeHtml(c.name)}</span>
          ${!c.removable ? `<span class="cost-dot">锁槽</span>` : ""}
        </span>
        <span class="choice-sub">${escapeHtml(c.id)}</span>
        ${!chk.ok ? `<span class="choice-err">${escapeHtml(chk.reasons[0])}</span>` : ""}
      </button>
      ${choiceDetails("civic", c, chk)}
      </div>`
    )
    .join("");
}

function renderTenetList() {
  const listEl = $("#tenetList");
  if (!listEl) return;
  const q = ($("#tenetSearch")?.value || "").trim().toLowerCase();
  const cb = $("#tenetCountBadge");
  if (cb) {
    cb.textContent = `${STATE.tenets.length} / 3`;
    cb.className = `badge ${STATE.tenets.length <= 3 ? "badge-ok" : "badge-bad"}`;
  }
  const sub = $("#subtabTenetCount");
  if (sub) sub.textContent = `${STATE.tenets.length}/3`;

  const cards = DB.tenets
    .map((tn) => {
      const selected = STATE.tenets.includes(tn.id);
      const chk = checkTenetValidity(tn, STATE);
      return { tn, selected, chk };
    })
    .filter(({ tn, selected, chk }) => {
      if (q && !tn.name.toLowerCase().includes(q) && !tn.id.toLowerCase().includes(q) && !(tn.effect_desc || "").toLowerCase().includes(q)) return false;
      if (STATE.onlyValidTenets && !chk.ok && !selected) return false;
      return true;
    })
    .sort((a, b) => Number(b.selected) - Number(a.selected) || Number(b.chk.ok) - Number(a.chk.ok) || a.tn.name.localeCompare(b.tn.name, "zh-CN"));

  listEl.innerHTML = cards
    .map(({ tn, selected, chk }) => {
      const eff = getTenetEffective(tn, STATE.tenetTier, STATE);
      const modSummary = Object.entries(eff.mods)
        .slice(0, 3)
        .map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`)
        .join("，");
      const ethicsTxt = (tn.ethics || []).map((e) => lookupName("ethics", e)).join(" / ");
      const hasTiers = (tn.tiers || []).length > 0;
      return `
      <div class="choice-entry">
      <button type="button" class="choice-card ${selected ? "selected" : ""} ${chk.ok ? "" : "invalid"}" data-tenet="${tn.id}">
        <span class="choice-title">
          <span>${escapeHtml(tn.name)}</span>
          ${hasTiers ? `<span class="cost-dot">T${STATE.tenetTier}</span>` : `<span class="cost-dot">特殊</span>`}
        </span>
        <span class="choice-sub">${escapeHtml(ethicsTxt || "通用信条")} · ${escapeHtml(tn.id)}</span>
        ${modSummary ? `<span class="choice-sub">${escapeHtml(modSummary)}</span>` : ""}
        ${!chk.ok ? `<span class="choice-err">${escapeHtml(chk.reasons[0])}</span>` : ""}
        ${chk.ok && chk.unknowns.length ? `<span class="choice-sub">含未校验条件（需游戏内确认）</span>` : ""}
      </button>
      ${choiceDetails("tenet", tn, chk, eff.mods)}
      </div>`;
    })
    .join("");
}

// ===== 帝国政策（每个分类单选互斥，国家全局修正并入结算）=====
function checkPolicyValidity(opt, cat, ctx = STATE) {
  const p1 = evalConditionNode(cat.potential, ctx);
  const p2 = evalConditionNode(opt.potential, ctx);
  const p3 = evalConditionNode(opt.valid, ctx);
  const reasons = [...new Set([...p1.reasons, ...p2.reasons, ...p3.reasons])];
  const unknowns = [...new Set([...(p1.unknowns || []), ...(p2.unknowns || []), ...(p3.unknowns || [])])];
  return { ok: reasons.length === 0, reasons, unknowns };
}

function renderPolicyList() {
  const listEl = $("#policyList");
  if (!listEl) return;
  const q = ($("#policySearch")?.value || "").trim().toLowerCase();
  const chosenCount = Object.keys(STATE.policies).filter((k) => STATE.policies[k]).length;
  const cb = $("#policyCountBadge");
  if (cb) cb.textContent = `${chosenCount} 项`;
  const sub = $("#subtabPolicyCount");
  if (sub) sub.textContent = String(chosenCount);

  const cards = [];
  for (const cat of DB.policies || []) {
    for (const opt of cat.options || []) {
      const selected = STATE.policies[cat.id] === opt.id;
      const chk = checkPolicyValidity(opt, cat, STATE);
      const hay = `${opt.name} ${opt.id} ${opt.desc || ""} ${cat.name}`.toLowerCase();
      if (q && !hay.includes(q)) continue;
      cards.push({ cat, opt, selected, chk });
    }
  }
  cards.sort((a, b) => Number(b.selected) - Number(a.selected) || Number(b.chk.ok) - Number(a.chk.ok) || a.cat.name.localeCompare(b.cat.name, "zh-CN"));

  listEl.innerHTML = cards.length
    ? cards
        .map(({ cat, opt, selected, chk }) => {
          const modSummary = Object.entries(opt.modifiers || {})
            .slice(0, 3)
            .map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`)
            .join("，");
          return `
      <div class="choice-entry">
      <button type="button" class="choice-card ${selected ? "selected" : ""} ${chk.ok ? "" : "invalid"}" data-policy-cat="${escapeHtml(cat.id)}" data-policy-opt="${escapeHtml(opt.id)}">
        <span class="choice-title">
          <span>${escapeHtml(opt.name)}</span>
          <span class="cost-dot">${escapeHtml(cat.name)}</span>
        </span>
        <span class="choice-sub">${escapeHtml(opt.id)}</span>
        ${modSummary ? `<span class="choice-sub">${escapeHtml(modSummary)}</span>` : ""}
        ${!chk.ok ? `<span class="choice-err">${escapeHtml(chk.reasons[0])}</span>` : ""}
        ${chk.ok && chk.unknowns.length ? `<span class="choice-sub">含未校验条件（需游戏内确认）</span>` : ""}
      </button>
      ${choiceDetails("policy-cat", opt, chk)}
      </div>`;
        })
        .join("")
    : `<div class="hint">没有匹配的政策。</div>`;
}

// ===== 银河议会决议（游戏中期，带真实帝国数值修正的子集）=====
function getRealResolutionMods(res) {
  const out = {};
  for (const [k, v] of Object.entries(res?.modifiers || {})) {
    if (k.startsWith("resolution_") || typeof v !== "number") continue;
    out[k] = v;
  }
  return out;
}

let selectableResolutionsCache = null;
function getSelectableResolutions() {
  const ref = DB.resolutions;
  if (selectableResolutionsCache?.ref !== ref) {
    selectableResolutionsCache = {
      ref,
      data: (ref || []).filter((r) => Object.keys(getRealResolutionMods(r)).length > 0),
    };
  }
  return selectableResolutionsCache.data;
}

function renderResolutionList() {
  const listEl = $("#resolutionList");
  if (!listEl) return;
  const q = ($("#resolutionSearch")?.value || "").trim().toLowerCase();
  const cb = $("#resolutionCountBadge");
  if (cb) cb.textContent = `${STATE.resolutions.length} 项`;

  const pool = getSelectableResolutions();
  const cards = pool
    .map((res) => ({ res, selected: STATE.resolutions.includes(res.id), mods: getRealResolutionMods(res), chk: checkItemValidity(res, STATE) }))
    .filter(({ res, selected }) => {
      if (!q) return true;
      return selected || `${res.name} ${res.id} ${res.desc || ""}`.toLowerCase().includes(q);
    })
    .sort((a, b) => Number(b.selected) - Number(a.selected) || a.res.name.localeCompare(b.res.name, "zh-CN"));

  listEl.innerHTML = cards.length
    ? cards
        .map(({ res, selected, mods, chk }) => {
          const modSummary = Object.entries(mods)
            .slice(0, 3)
            .map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`)
            .join("，");
          return `
      <div class="choice-entry">
      <button type="button" class="choice-card ${selected ? "selected" : ""} ${chk.ok ? "" : "invalid"}" data-resolution="${escapeHtml(res.id)}">
        <span class="choice-title">
          <span>${escapeHtml(res.name)}</span>
          <span class="cost-dot">${Object.keys(mods).length} 项修正</span>
        </span>
        <span class="choice-sub">${escapeHtml(res.id)}</span>
        ${modSummary ? `<span class="choice-sub">${escapeHtml(modSummary)}</span>` : ""}
        ${!chk.ok ? `<span class="choice-err">${escapeHtml(chk.reasons[0])}</span>` : ""}
      </button>
      ${choiceDetails("resolution", res, chk, mods)}
      </div>`;
        })
        .join("")
    : `<div class="hint">没有匹配的决议。</div>`;
}

// ===== 巨构 / 星基 / 遗物加成（游戏中后期，帝国全局数值并入结算）=====
let midStructPoolCache = null;
function getMidStructPool() {
  const refs = [DB.megastructures, DB.starbase_buildings, DB.starbase_modules, DB.relics];
  if (midStructPoolCache && refs.every((r, i) => r === midStructPoolCache.refs[i])) {
    return midStructPoolCache.data;
  }
  const pool = [];
  const indexByKey = new Map();
  const push = (dataset, kind, modsField) => {
    for (const it of DB[dataset] || []) {
      const rawMods = it[modsField] || {};
      const numEntries = Object.entries(rawMods).filter(([, v]) => typeof v === "number");
      if (!numEntries.length) continue;
      const mods = Object.fromEntries(numEntries);
      // 巨构按中文名去重，优先保留数值形态更高的最终阶段；同分保留先出现的正式阶段（如 think_tank_3）
      const key = dataset === "megastructures" ? `${kind}:${it.name}` : `${kind}:${it.id}`;
      const score = numEntries.length * 1000 + numEntries.reduce((s, [, v]) => s + Math.abs(v), 0);
      const entry = { id: `${kind}:${it.id}`, kind, name: it.name, desc: it.desc || "", mods, source: it.source, _score: score };
      if (indexByKey.has(key)) {
        const prevIdx = indexByKey.get(key);
        if (score > pool[prevIdx]._score) pool[prevIdx] = entry;
        continue;
      }
      indexByKey.set(key, pool.length);
      pool.push(entry);
    }
  };
  push("megastructures", "巨构", "country_modifiers");
  push("starbase_buildings", "星基建筑", "country_modifiers");
  push("starbase_modules", "星基模块", "country_modifiers");
  push("relics", "遗物", "triggered_country_modifiers");
  const clean = pool.map(({ _score, ...rest }) => rest);
  midStructPoolCache = { refs, data: clean };
  return clean;
}

function renderMidStructList() {
  const listEl = $("#midStructList");
  if (!listEl) return;
  const q = ($("#midStructSearch")?.value || "").trim().toLowerCase();
  const cb = $("#midStructCountBadge");
  if (cb) cb.textContent = `${STATE.midStructs.length} 项`;

  const cards = getMidStructPool()
    .map((it) => ({ it, selected: STATE.midStructs.includes(it.id) }))
    .filter(({ it, selected }) => !q || selected || `${it.name} ${it.kind} ${it.id}`.toLowerCase().includes(q))
    .sort((a, b) => Number(b.selected) - Number(a.selected) || a.it.kind.localeCompare(b.it.kind, "zh-CN") || a.it.name.localeCompare(b.it.name, "zh-CN"));

  listEl.innerHTML = cards.length
    ? cards
        .map(({ it, selected }) => {
          const modSummary = Object.entries(it.mods)
            .slice(0, 3)
            .map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`)
            .join("，");
          return `
      <div class="choice-entry">
      <button type="button" class="choice-card ${selected ? "selected" : ""}" data-midstruct="${escapeHtml(it.id)}">
        <span class="choice-title">
          <span>${escapeHtml(it.name)}</span>
          <span class="cost-dot">${escapeHtml(it.kind)}</span>
        </span>
        ${modSummary ? `<span class="choice-sub">${escapeHtml(modSummary)}</span>` : ""}
        ${it.kind === "遗物" ? `<span class="choice-sub">持有被动生效</span>` : ""}
      </button>
      ${choiceDetails("midstruct", it, null, it.mods)}
      </div>`;
        })
        .join("")
    : `<div class="hint">没有匹配的条目。</div>`;
}

function renderSelectedTenetDetails() {
  const el = $("#selectedTenetDetails");
  if (!el) return;
  if (!STATE.tenets.length) {
    el.innerHTML = `<div class="hint">尚未选择信条。最多选择 3 个，档位可按意识形态力量等级切换；已选信条的国家全局修正将并入结算。</div>`;
    return;
  }
  el.innerHTML = STATE.tenets
    .map((tid) => {
      const tn = DB.tenets.find((x) => x.id === tid);
      if (!tn) return "";
      const eff = getTenetEffective(tn, STATE.tenetTier, STATE);
      const modRows = Object.entries(eff.mods)
        .map(([k, v]) => `<div class="mod-row"><span>${escapeHtml(modLabel(k))}</span><span class="mod-val ${isGoodModifier(k, v) ? "pos" : "neg"}">${escapeHtml(formatModifierValue(k, v))}</span></div>`)
        .join("");
      const scopeRows = eff.scopeEffects
        .map((s) => `<div class="effect-box"><strong>${escapeHtml(s.scope)}作用域（未并入帝国总修正）</strong>${escapeHtml(s.text)}</div>`)
        .join("");
      const dynTxt = eff.dynamicNotes.length ? `<div class="effect-box"><strong>动态条件效果</strong>${escapeHtml(eff.dynamicNotes.join("；"))}</div>` : "";
      const ttTxt = tn.effect_desc ? `<div class="effect-box">${escapeHtml(tn.effect_desc)}</div>` : "";
      return `
        <div class="sub-section">
          <div class="sub-head"><h3>${escapeHtml(tn.name)} · 第 ${STATE.tenetTier} 档</h3><span class="badge">${escapeHtml(tn.id)}</span></div>
          ${modRows ? `<div class="mod-list">${modRows}</div>` : `<div class="hint">该档位无静态国家全局数值修正。</div>`}
          ${scopeRows}${dynTxt}${ttTxt}
        </div>`;
    })
    .join("");
}

function resolveTraditionPartMods(part, ctx = STATE) {
  if (!part) return {};
  const auth = ctx.authority;
  const target = auth === "auth_hive_mind" ? "hive" : auth === "auth_machine_intelligence" ? "machine" : null;
  let mods = part.modifiers || {};
  if (target && Array.isArray(part.swaps)) {
    const sw = part.swaps.find((s) => s.target === target) || part.swaps.find((s) => s.target === "gestalt");
    // inherit_effects = no 时用 swap 结果整体替换基础修正（swap 为空即该形态无此效果，不能保留 base）
    if (sw && !sw.inherit_effects) {
      mods = sw.modifiers || {};
    }
  }
  return mods;
}

function getTraditionEffectiveMods(tr, ctx = STATE) {
  const out = {};
  const parts = [tr.adopt, ...(tr.traditions || []), tr.finish].filter(Boolean);
  for (const part of parts) {
    const mods = resolveTraditionPartMods(part, ctx);
    for (const [k, v] of Object.entries(mods)) {
      if (k === "ascension_perks_add" || typeof v !== "number") continue;
      out[k] = (out[k] || 0) + v;
    }
  }
  return out;
}

function renderTraditions() {
  const listEl = $("#tradList");
  if (!listEl) return;
  const q = ($("#tradSearch")?.value || "").trim().toLowerCase();
  const maxTrads = 7;

  const tb = $("#tradCountBadge");
  if (tb) {
    tb.textContent = `${STATE.traditions.length} / ${maxTrads}`;
    tb.className = `badge ${STATE.traditions.length <= maxTrads ? "badge-ok" : "badge-bad"}`;
  }
  const subTrad = $("#subtabTradCount");
  if (subTrad) subTrad.textContent = `${STATE.traditions.length}/${maxTrads}`;

  const cards = DB.traditions
    .filter((tr) => !tr.legacy_no_dlc)
    .map((tr) => {
      const selected = STATE.traditions.includes(tr.id);
      const ctxWithoutSelf = { ...STATE, traditions: STATE.traditions.filter((x) => x !== tr.id) };
      const chk = checkTraditionValidity(tr, ctxWithoutSelf);
      return { tr, selected, chk };
    })
    .filter(({ tr, selected, chk }) => {
      if (q) {
        const hay = `${tr.name} ${tr.id} ${tr.desc || ""} ${(tr.traditions || []).map((s) => `${s.name} ${s.desc} ${s.effect_desc}`).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (STATE.onlyValidTrads && !chk.ok && !selected) return false;
      return true;
    })
    .sort(
      (a, b) =>
        Number(b.selected) - Number(a.selected) ||
        Number(b.chk.ok) - Number(a.chk.ok) ||
        Number(a.tr.is_ascension_tree) - Number(b.tr.is_ascension_tree)
    );

  listEl.innerHTML = cards
    .map(
      ({ tr, selected, chk }) => `
      <div class="choice-entry">
      <button type="button" class="choice-card ${selected ? "selected" : ""} ${chk.ok ? "" : "invalid"}" data-trad="${tr.id}">
        <span class="choice-title">
          <span>${escapeHtml(tr.name)}</span>
          ${tr.is_ascension_tree ? `<span class="cost-dot tag-asc-tree">飞升</span>` : ""}
        </span>
        <span class="choice-sub">${escapeHtml(tr.desc || tr.id)}</span>
        ${!chk.ok ? `<span class="choice-err">${escapeHtml(chk.reasons[0])}</span>` : ""}
      </button>
      ${choiceDetails("trad", tr, chk, getTraditionEffectiveMods(tr, STATE))}
      </div>`
    )
    .join("");

  // 已选传统明细折叠卡片
  const detailBox = $("#selectedTradDetails");
  if (!detailBox) return;
  if (STATE.traditions.length === 0) {
    detailBox.innerHTML = "";
    return;
  }
  const expanded = new Set(Array.from(detailBox.querySelectorAll("details[open]"), el => el.dataset.tradId));
  detailBox.innerHTML = STATE.traditions
    .map((tid) => {
      const tr = DB.traditions.find((x) => x.id === tid);
      if (!tr) return "";
      const parts = [
        tr.adopt ? { tag: "采纳", item: tr.adopt } : null,
        ...(tr.traditions || []).map((s) => ({ tag: "子项", item: s })),
        tr.finish ? { tag: "完成", item: tr.finish } : null,
      ].filter(Boolean);
      const body = parts
        .map(({ tag, item }) => {
          const mTxt = Object.entries(resolveTraditionPartMods(item, STATE))
            .filter(([k]) => k !== "ascension_perks_add")
            .map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`)
            .join("、");
          const desc = item.effect_desc || item.desc || "";
          return `<div class="trad-sub-item"><strong>[${tag}] ${escapeHtml(item.name)}</strong>：${mTxt ? `<span class="trad-sub-mod">${escapeHtml(mTxt)}</span>` : ""}${desc ? `<div>${escapeHtml(desc)}</div>` : ""}</div>`;
        })
        .join("");
      return `<details class="trad-detail" data-trad-id="${escapeHtml(tid)}" ${expanded.has(tid) ? "open" : ""}><summary>${escapeHtml(tr.name)}（点击查看采纳 / 5 子项 / 完成明细）</summary><div class="trad-detail-body">${body}</div></details>`;
    })
    .join("");
}

function renderAscensionPerks() {
  const listEl = $("#perkList");
  if (!listEl) return;
  const q = ($("#perkSearch")?.value || "").trim().toLowerCase();
  const maxPerks = 8;
  const unlockedSlots = Math.min(maxPerks, STATE.traditions.length + (STATE.ascensionTheory ? 1 : 0));

  const pb = $("#perkCountBadge");
  if (pb) {
    pb.textContent = `${STATE.ascensionPerks.length} / ${maxPerks}`;
    pb.className = `badge ${STATE.ascensionPerks.length <= maxPerks ? "badge-ok" : "badge-bad"}`;
  }
  const subPerk = $("#subtabPerkCount");
  if (subPerk) subPerk.textContent = `${STATE.ascensionPerks.length}/${maxPerks}`;

  // 渲染 1~8 号有序飞升槽位条
  const bar = $("#perkSlotsBar");
  if (bar) {
    const slotTip =
      STATE.ascensionPerks.length > unlockedSlots
        ? `⚠️ 当前传统+飞升理论共解锁 ${unlockedSlots} 槽（已选 ${STATE.ascensionPerks.length} 个）`
        : `当前已解锁槽位：${unlockedSlots} / 8（传统 ${STATE.traditions.length}${STATE.ascensionTheory ? " + 飞升理论 1" : ""}）`;
    const slotCells = [];
    for (let i = 0; i < maxPerks; i++) {
      const pid = STATE.ascensionPerks[i];
      if (pid) {
        const ap = DB.ascension_perks.find((x) => x.id === pid);
        const chk = ap ? checkPerkValidity(ap, STATE, i) : { ok: true, reasons: [] };
        slotCells.push(
          `<button type="button" class="perk-slot filled ${chk.ok ? "" : "invalid"}" data-remove-perk="${pid}" title="${escapeHtml(chk.ok ? "点击移除" : chk.reasons.join("；"))}">
            <span class="perk-slot-num">#${i + 1}</span>
            <span class="perk-slot-name">${escapeHtml(ap?.name || pid)}</span>
          </button>`
        );
      } else {
        const isUnlocked = i < unlockedSlots;
        slotCells.push(
          `<div class="perk-slot ${isUnlocked ? "unlocked" : ""}">
            <span class="perk-slot-num">#${i + 1}</span>
            <span class="perk-slot-name">${isUnlocked ? "空闲" : "待解锁"}</span>
          </div>`
        );
      }
    }
    bar.innerHTML = `<div class="perk-slots-meta"><span>${escapeHtml(slotTip)}</span><span>点击已填槽位可移除</span></div><div class="perk-slots-grid">${slotCells.join("")}</div>`;
  }

  const cards = DB.ascension_perks
    .map((ap) => {
      const idx = STATE.ascensionPerks.indexOf(ap.id);
      const selected = idx >= 0;
      const chk = checkPerkValidity(ap, STATE, selected ? idx : null);
      return { ap, selected, idx, chk };
    })
    .filter(({ ap, selected, chk }) => {
      if (q) {
        const hay = `${ap.name} ${ap.id} ${ap.desc || ""} ${ap.effect_desc || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (STATE.onlyValidPerks && !chk.ok && !selected) return false;
      return true;
    })
    .sort(
      (a, b) =>
        Number(b.selected) - Number(a.selected) ||
        (a.selected && b.selected ? a.idx - b.idx : 0) ||
        Number(b.chk.ok) - Number(a.chk.ok) ||
        Number(b.ap.is_path) - Number(a.ap.is_path)
    );

  listEl.innerHTML = cards
    .map(({ ap, selected, idx, chk }) => {
      const tag = ap.is_path
        ? `<span class="cost-dot tag-path">路径</span>`
        : ap.is_crisis
          ? `<span class="cost-dot tag-crisis">天灾</span>`
          : selected
            ? `<span class="cost-dot">#${idx + 1}</span>`
            : ap.required_prev_perks > 0
              ? `<span class="cost-dot">≥${ap.required_prev_perks + 1}槽</span>`
              : "";
      return `
      <div class="choice-entry">
      <button type="button" class="choice-card ${selected ? "selected" : ""} ${chk.ok ? "" : "invalid"}" data-perk="${ap.id}">
        <span class="choice-title">
          <span>${escapeHtml(ap.name)}</span>
          ${tag}
        </span>
        <span class="choice-sub">${escapeHtml(ap.effect_desc || ap.id)}</span>
        ${!chk.ok ? `<span class="choice-err">${escapeHtml(chk.reasons[0])}</span>` : ""}
      </button>
      ${choiceDetails("perk", ap, chk)}
      </div>`;
    })
    .join("");
}

function renderSelectedChips() {
  const wrap = $("#selectedChips");
  if (!wrap) return;
  const chips = [];
  const scObj = getSpeciesClassObj();
  if (scObj) {
    chips.push(`<span class="sel-chip"><span class="chip-tag">种族</span>${escapeHtml(scObj.name)}</span>`);
  }
  if (STATE.shipCategory === "bio_ship") {
    chips.push(`<span class="sel-chip"><span class="chip-tag">舰船</span>生物舰船</span>`);
  }
  for (const tid of STATE.traits) {
    const tr = DB.species_traits.find((x) => x.id === tid);
    if (tr) chips.push(`<span class="sel-chip"><span class="chip-tag">特质</span>${escapeHtml(tr.name)}</span>`);
  }
  const secondaryRule = getSecondaryRule();
  if (secondaryRule) {
    const sc2 = getSecondaryClassObj();
    chips.push(`<span class="sel-chip"><span class="chip-tag">副物种</span>${escapeHtml(secondaryRule.label)} · ${escapeHtml(sc2?.name || STATE.secondary.classId)}</span>`);
    for (const tid of STATE.secondary.traits) {
      const tr = DB.species_traits.find((x) => x.id === tid);
      if (tr) chips.push(`<span class="sel-chip"><span class="chip-tag">副特质</span>${escapeHtml(tr.name)}</span>`);
    }
  }
  const ruler = RULER_TRAIT_OPTIONS.find((r) => r.id === STATE.rulerTrait);
  if (ruler) chips.push(`<span class="sel-chip"><span class="chip-tag">统治者</span>${escapeHtml(ruler.name)}</span>`);
  const rights = CITIZENSHIP_OPTIONS.find((r) => r.id === STATE.citizenship);
  if (rights && STATE.citizenship !== "citizenship_full") {
    chips.push(`<span class="sel-chip"><span class="chip-tag">权益</span>${escapeHtml(rights.name)}</span>`);
  }
  const hull = getCurrentHull();
  const weapon = getCurrentWeapon();
  if (hull) chips.push(`<span class="sel-chip"><span class="chip-tag">舰体</span>${escapeHtml(hull.name)}</span>`);
  if (weapon) chips.push(`<span class="sel-chip"><span class="chip-tag">武器</span>${escapeHtml(weapon.name)}</span>`);
  const authObj = DB.authorities.find((a) => a.id === STATE.authority);
  if (authObj) chips.push(`<span class="sel-chip"><span class="chip-tag">政体</span>${escapeHtml(authObj.name)}</span>`);
  for (const eid of STATE.ethics) {
    const e = DB.ethics.find((x) => x.id === eid);
    if (e) chips.push(`<span class="sel-chip"><span class="chip-tag">思潮</span>${escapeHtml(e.name)}</span>`);
  }
  const originObj = DB.origins.find((o) => o.id === STATE.origin);
  if (originObj) chips.push(`<span class="sel-chip"><span class="chip-tag">起源</span>${escapeHtml(originObj.name)}</span>`);
  for (const cid of STATE.civics) {
    const c = DB.civics.find((x) => x.id === cid);
    if (c) chips.push(`<span class="sel-chip"><span class="chip-tag">理念</span>${escapeHtml(c.name)}</span>`);
  }
  for (const tid of STATE.tenets) {
    const tn = DB.tenets.find((x) => x.id === tid);
    if (tn) chips.push(`<span class="sel-chip"><span class="chip-tag">信条 T${STATE.tenetTier}</span>${escapeHtml(tn.name)}</span>`);
  }
  for (const [catId, optId] of Object.entries(STATE.policies || {})) {
    if (!optId) continue;
    const cat = (DB.policies || []).find((x) => x.id === catId);
    const opt = cat?.options?.find((x) => x.id === optId);
    if (opt) chips.push(`<span class="sel-chip"><span class="chip-tag">政策</span>${escapeHtml(cat.name)}：${escapeHtml(opt.name)}</span>`);
  }
  for (const rid of STATE.resolutions || []) {
    const res = (DB.resolutions || []).find((x) => x.id === rid);
    if (res) chips.push(`<span class="sel-chip"><span class="chip-tag">决议</span>${escapeHtml(res.name)}</span>`);
  }
  for (const sid of STATE.midStructs || []) {
    const it = getMidStructPool().find((x) => x.id === sid);
    if (it) chips.push(`<span class="sel-chip"><span class="chip-tag">${escapeHtml(it.kind)}</span>${escapeHtml(it.name)}</span>`);
  }
  for (const tid of STATE.traditions) {
    const tr = DB.traditions.find((x) => x.id === tid);
    if (tr) chips.push(`<span class="sel-chip"><span class="chip-tag">传统</span>${escapeHtml(tr.name)}</span>`);
  }
  STATE.ascensionPerks.forEach((pid, idx) => {
    const ap = DB.ascension_perks.find((x) => x.id === pid);
    if (ap) chips.push(`<span class="sel-chip"><span class="chip-tag">飞升#${idx + 1}</span>${escapeHtml(ap.name)}</span>`);
  });
  $("#toggleChips").hidden = chips.length <= 4;
  wrap.innerHTML = chips.length
    ? chips.join("")
    : `<span class="sel-chip-empty">尚未选择任何构筑项，请从下方自由搭配政体、思潮、起源、国民理念、信条、传统与飞升</span>`;
}

function renderSummary(maxCivics, usedPoints) {
  const hasEmpireCore =
    Boolean(STATE.authority) ||
    STATE.ethics.length > 0 ||
    Boolean(STATE.origin) ||
    STATE.civics.length > 0 ||
    STATE.tenets.length > 0 ||
    Object.keys(STATE.policies || {}).some((k) => STATE.policies[k]) ||
    (STATE.resolutions || []).length > 0 ||
    (STATE.midStructs || []).length > 0 ||
    STATE.traditions.length > 0 ||
    STATE.ascensionPerks.length > 0;
  const speciesTouched =
    STATE.speciesClass !== "HUM" ||
    STATE.habitability !== "trait_pc_continental_preference" ||
    STATE.traits.length > 0 ||
    STATE.shipCategory !== "default" ||
    Boolean(getSecondaryRule()) ||
    STATE.rulerTrait !== "leader_trait_principled" ||
    STATE.citizenship !== "citizenship_full" ||
    STATE.shipTouched;
  const isEmpty = !hasEmpireCore && !speciesTouched;
  const sb = $("#buildStatusBadge");

  if (isEmpty) {
    sb.textContent = "待配置";
    sb.className = "badge";
    $("#buildWarnings").innerHTML = "";
    $("#jobSimOutput").innerHTML = `<div class="empty-state"><strong>开始你的构筑测试</strong>在上方标签依次选择政体、思潮、起源、国民理念、信条、传统与飞升，这里将实时检测前置冲突并计算岗位产出与帝国修正。</div>`;
    renderSpeciesEconomy();
    if ($("#strengthDiagnosis")) $("#strengthDiagnosis").innerHTML = "";
    $("#councilorOutput").innerHTML = `<div class="hint">选择国民理念后自动列出对应议会职位。</div>`;
    $("#modifierSummary").innerHTML = `<div class="hint">选择构筑后自动汇总所有数值修正。</div>`;
    $("#specialEffects").innerHTML = `<div class="hint">暂无特殊效果。</div>`;
    return;
  }

  const warnings = [];
  if (hasEmpireCore) {
    if (!STATE.authority) warnings.push("尚未选择权力制度（政体）。");
    if (usedPoints !== 3) warnings.push(`思潮点数当前为 ${usedPoints}（标准开局需刚好为 3 点）。`);
  }
  if (STATE.civics.length > maxCivics) warnings.push(`国民理念数量 ${STATE.civics.length} 超出当前槽位上限 ${maxCivics}。`);
  if (STATE.tenets.length > 3) warnings.push(`活动信条数量 ${STATE.tenets.length} 超出上限 3 个。`);
  if (STATE.traditions.length > 7) warnings.push(`传统树数量 ${STATE.traditions.length} 超出上限 7 棵。`);
  if (STATE.ascensionPerks.length > 8) warnings.push(`飞升天赋数量 ${STATE.ascensionPerks.length} 超出上限 8 个。`);
  const unlockedPerkSlots = Math.min(8, STATE.traditions.length + (STATE.ascensionTheory ? 1 : 0));
  // 不设 traditions.length > 0 前置：0 传统时选任何飞升同样应告警（此前会漏报）
  if (STATE.ascensionPerks.length > unlockedPerkSlots) {
    warnings.push(`飞升天赋数量 ${STATE.ascensionPerks.length} 超过当前传统+飞升理论解锁槽位（${unlockedPerkSlots} 槽）。`);
  }

  // 创始物种权益合法性
  const citChk = checkCitizenshipValidity(STATE.citizenship, STATE);
  if (!citChk.ok) {
    const rightsObj = CITIZENSHIP_OPTIONS.find((r) => r.id === STATE.citizenship);
    warnings.push(`物种权益【${rightsObj?.name || STATE.citizenship}】：${citChk.reasons.join("；")}`);
  }

  // 种族类别与政体冲突 + 动态特质点数/槽位校验
  if (STATE.authority === "auth_machine_intelligence" && STATE.species !== "MACHINE") {
    warnings.push("【机械智能】政体必须选择【机械】种族。");
  }
  if (STATE.authority === "auth_hive_mind" && STATE.species === "MACHINE") {
    warnings.push("【蜂巢思维】政体不能选择【机械】种族。");
  }
  const traitBudget = computeTraitBudget(STATE);
  if (traitBudget.remainingPoints < 0) {
    warnings.push(`种族特质点数超支（剩余 ${traitBudget.remainingPoints} / ${traitBudget.maxPoints} 点）。`);
  }
  if (traitBudget.usedPicks > traitBudget.maxPicks) {
    warnings.push(`种族特质槽位超出上限（${traitBudget.usedPicks} / ${traitBudget.maxPicks}）。`);
  }
  for (const tid of STATE.traits) {
    const tr = DB.species_traits.find((x) => x.id === tid);
    if (!tr) continue;
    const chk = checkTraitValidity(tr, STATE);
    if (!chk.ok) warnings.push(`特质【${tr.name}】：${chk.reasons.join("；")}`);
  }

  // 舰船与武器兼容性
  const activeHull = getCurrentHull();
  const activeWeapon = getCurrentWeapon();
  if (!activeWeapon) {
    warnings.push("当前舰体没有可用的武器组件。");
  } else if (activeHull?.shipCategory === "space_fauna" && !activeWeapon.requiresSpaceFauna) {
    warnings.push(`武器【${activeWeapon.name}】不是太空兽群变异武器。`);
  } else if (activeHull?.shipCategory !== "space_fauna" && STATE.shipCategory === "bio_ship" && activeWeapon.requiresDefaultShips) {
    warnings.push(`武器【${activeWeapon.name}】不适用于生物舰船。`);
  }

  // 副物种预算与合法性
  const secondaryRule = getSecondaryRule();
  if (secondaryRule) {
    const sc2 = getSecondaryClassObj();
    if (!sc2 || !secondaryRule.allowedArchetypes.includes(sc2.archetype)) {
      warnings.push(`副物种【${secondaryRule.label}】原型不合法，仅允许生物/岩石原型。`);
    }
    const budget2 = computeSecondaryBudget();
    if (budget2.remainingPoints < 0) warnings.push(`副物种特质点数超支（剩余 ${budget2.remainingPoints} / ${budget2.maxPoints} 点）。`);
    if (budget2.usedPicks > budget2.maxPicks) warnings.push(`副物种特质槽位超出上限（${budget2.usedPicks} / ${budget2.maxPicks}）。`);
    const pseudo2 = getSecondaryPseudoCtx();
    for (const tid of STATE.secondary.traits) {
      const tr = DB.species_traits.find((x) => x.id === tid);
      if (!tr) continue;
      const chk = checkTraitValidity(tr, pseudo2);
      if (!chk.ok) warnings.push(`副物种特质【${tr.name}】：${chk.reasons.join("；")}`);
    }
  }

  // 未建模触发器汇总：不影响合法性判定，但单列提示"需游戏内确认"，避免把 unknown 静默当合法
  const unknownMap = new Map();
  const addUnknowns = (itemName, chk) => {
    for (const k of chk?.unknowns || []) {
      const label = UNKNOWN_TRIGGER_LABELS[k] || k;
      if (!unknownMap.has(label)) unknownMap.set(label, new Set());
      unknownMap.get(label).add(itemName);
    }
  };

  const authObj = DB.authorities.find((a) => a.id === STATE.authority);
  if (authObj) {
    const aChk = checkItemValidity(authObj, STATE);
    if (!aChk.ok) warnings.push(`政体【${authObj.name}】：${aChk.reasons.join("；")}`);
    addUnknowns(authObj.name, aChk);
  }
  const originObj = DB.origins.find((o) => o.id === STATE.origin);
  if (originObj) {
    const oChk = checkItemValidity(originObj, STATE);
    if (!oChk.ok) warnings.push(`起源【${originObj.name}】：${oChk.reasons.join("；")}`);
    addUnknowns(originObj.name, oChk);
  }
  for (const cid of STATE.civics) {
    const c = DB.civics.find((x) => x.id === cid);
    if (!c) continue;
    const ctxWithoutSelf = { ...STATE, civics: STATE.civics.filter((x) => x !== cid) };
    const chk = checkItemValidity(c, ctxWithoutSelf);
    if (!chk.ok) warnings.push(`理念【${c.name}】：${chk.reasons.join("；")}`);
    addUnknowns(c.name, chk);
  }
  for (const tid of STATE.tenets) {
    const tn = DB.tenets.find((x) => x.id === tid);
    if (!tn) continue;
    const chk = checkTenetValidity(tn, STATE);
    if (!chk.ok) warnings.push(`信条【${tn.name}】：${chk.reasons.join("；")}`);
    addUnknowns(tn.name, chk);
    const eff = getTenetEffective(tn, STATE.tenetTier, STATE);
    if (eff.unknowns.length) addUnknowns(`${tn.name}（效果）`, { unknowns: eff.unknowns });
  }
  for (const [catId, optId] of Object.entries(STATE.policies || {})) {
    if (!optId) continue;
    const cat = (DB.policies || []).find((x) => x.id === catId);
    const opt = cat?.options?.find((x) => x.id === optId);
    if (!cat || !opt) continue;
    const chk = checkPolicyValidity(opt, cat, STATE);
    if (!chk.ok) warnings.push(`政策【${cat.name}·${opt.name}】：${chk.reasons.join("；")}`);
    addUnknowns(`政策【${opt.name}】`, chk);
  }
  for (const rid of STATE.resolutions || []) {
    const res = (DB.resolutions || []).find((x) => x.id === rid);
    if (!res) continue;
    const chk = checkItemValidity(res, STATE);
    if (!chk.ok) warnings.push(`决议【${res.name}】：${chk.reasons.join("；")}`);
    addUnknowns(`决议【${res.name}】`, chk);
  }
  for (const tid of STATE.traditions) {
    const tr = DB.traditions.find((x) => x.id === tid);
    if (!tr) continue;
    const ctxWithoutSelf = { ...STATE, traditions: STATE.traditions.filter((x) => x !== tid) };
    const chk = checkTraditionValidity(tr, ctxWithoutSelf);
    if (!chk.ok) warnings.push(`传统【${tr.name}】：${chk.reasons.join("；")}`);
    addUnknowns(tr.name, chk);
  }
  STATE.ascensionPerks.forEach((pid, idx) => {
    const ap = DB.ascension_perks.find((x) => x.id === pid);
    if (!ap) return;
    const chk = checkPerkValidity(ap, STATE, idx);
    if (!chk.ok) warnings.push(`飞升 #${idx + 1}【${ap.name}】：${chk.reasons.join("；")}`);
    addUnknowns(ap.name, chk);
  });

  const sb2 = $("#buildStatusBadge");
  sb2.textContent = warnings.length === 0 ? "构筑合法" : `${warnings.length} 项冲突`;
  sb2.className = `badge ${warnings.length === 0 ? "badge-ok" : "badge-bad"}`;
  const unknownLines = [...unknownMap.entries()].map(([label, names]) => {
    const arr = [...names];
    const shown = arr.slice(0, 4).join("、") + (arr.length > 4 ? ` 等 ${arr.length} 项` : "");
    return `${label}（${shown}）`;
  });
  $("#buildWarnings").innerHTML =
    warnings.map((w) => `<div class="warn-item">${escapeHtml(w)}</div>`).join("") +
    (unknownLines.length
      ? `<div class="warn-note"><strong>未校验条件（需游戏内确认，不计入冲突数）：</strong>${escapeHtml(unknownLines.join("；"))}</div>`
      : "");

  // 合并总修正
  const totalMods = {};
  const addMods = (mods, mult = 1) => {
    if (!mods) return;
    for (const [k, v] of Object.entries(mods)) {
      if (typeof v !== "number") continue;
      totalMods[k] = (totalMods[k] || 0) + v * mult;
    }
  };

  if (authObj) addMods(authObj.modifiers);
  for (const eid of STATE.ethics) {
    const e = DB.ethics.find((x) => x.id === eid);
    if (e) addMods(e.modifiers);
  }
  if (originObj) addMods(originObj.modifiers);

  const councilorsHtml = [];
  const effectsHtml = [];
  const founderMods = collectSpeciesMods(getAllSpeciesTraitIds(STATE));
  const founderText = Object.entries(founderMods)
    .filter(([, value]) => Math.abs(value) > 1e-6)
    .map(([key, value]) => `${modLabel(key)} ${formatModifierValue(key, value)}`).join("，");
  if (founderText) {
    effectsHtml.push(`<div class="effect-box"><strong>创始物种（独立物种修正）</strong>${escapeHtml(founderText)}</div>`);
  }

  // 副物种特质修正仅作用于副物种自身，不污染主物种/帝国全局 totalMods
  if (secondaryRule) {
    const secMods = collectSpeciesMods(getSecondaryTraitIds());
    const secModTxt = Object.entries(secMods)
      .filter(([, v]) => Math.abs(v) > 1e-6)
      .map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`)
      .join("，");
    effectsHtml.push(
      `<div class="effect-box"><strong>副物种 · ${escapeHtml(secondaryRule.label)}（独立物种修正）</strong>${escapeHtml(secondaryRule.note)}${secModTxt ? `\n副物种特质修正：${escapeHtml(secModTxt)}` : ""}</div>`
    );
  }
  const ruler = RULER_TRAIT_OPTIONS.find((r) => r.id === STATE.rulerTrait);
  if (ruler) {
    addMods(ruler.mods);
    effectsHtml.push(`<div class="effect-box"><strong>开局统治者 · ${escapeHtml(ruler.name)}</strong>${escapeHtml(ruler.desc)}</div>`);
  }
  const rights = CITIZENSHIP_OPTIONS.find((r) => r.id === STATE.citizenship);
  if (rights && Object.keys(rights.mods).length) {
    addMods(rights.mods);
    effectsHtml.push(`<div class="effect-box"><strong>物种权益 · ${escapeHtml(rights.name)}</strong>${escapeHtml(rights.desc)}</div>`);
  }

  if (originObj?.effect_desc) {
    effectsHtml.push(`<div class="effect-box"><strong>起源 · ${escapeHtml(originObj.name)}</strong>${escapeHtml(originObj.effect_desc)}</div>`);
  }

  for (const cid of STATE.civics) {
    const c = DB.civics.find((x) => x.id === cid);
    if (!c) continue;
    addMods(c.modifiers);
    if (c.effect_desc) {
      effectsHtml.push(`<div class="effect-box"><strong>理念 · ${escapeHtml(c.name)}</strong>${escapeHtml(c.effect_desc)}</div>`);
    }
    if (c.councilor_id && DB.councilors[c.councilor_id]) {
      const co = DB.councilors[c.councilor_id];
      addMods(co.modifiers_per_level, STATE.councilorLevel);
      const modsTxt = Object.entries(co.modifiers_per_level || {})
        .map(([mk, mv]) => `${modLabel(mk)} ${formatModifierValue(mk, mv * STATE.councilorLevel)}`)
        .join("，");
      councilorsHtml.push(
        `<div class="mod-row"><span><strong>${escapeHtml(co.name)}</strong>（${escapeHtml(c.name)}）</span><span class="mod-val pos">${escapeHtml(modsTxt || "无数值修正")}</span></div>`
      );
    }
  }

  // 合并已选信条当前档位的国家全局修正（殖民地/星系/人口群作用域仅展示，不并入）
  for (const tid of STATE.tenets) {
    const tn = DB.tenets.find((x) => x.id === tid);
    if (!tn) continue;
    const eff = getTenetEffective(tn, STATE.tenetTier, STATE);
    addMods(eff.mods);
    const scopeTxt = eff.scopeEffects.map((s) => `${s.scope}：${s.text}`).join("；");
    const dynTxt = eff.dynamicNotes.length ? `动态条件：${eff.dynamicNotes.join("；")}` : "";
    const detail = [scopeTxt, dynTxt].filter(Boolean).join("；");
    effectsHtml.push(
      `<div class="effect-box"><strong>信条 · ${escapeHtml(tn.name)}（第 ${STATE.tenetTier} 档）</strong>${escapeHtml(tn.desc || "")}${detail ? `\n${escapeHtml(detail)}` : ""}${tn.effect_desc ? `\n${escapeHtml(tn.effect_desc)}` : ""}</div>`
    );
  }

  // 合并已选帝国政策修正（每分类单选，国家全局修正）
  for (const [catId, optId] of Object.entries(STATE.policies || {})) {
    if (!optId) continue;
    const cat = (DB.policies || []).find((x) => x.id === catId);
    const opt = cat?.options?.find((x) => x.id === optId);
    if (!opt) continue;
    addMods(opt.modifiers);
    const txt = Object.entries(opt.modifiers || {})
      .map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`)
      .join("，");
    effectsHtml.push(`<div class="effect-box"><strong>政策 · ${escapeHtml(cat.name)}：${escapeHtml(opt.name)}</strong>${escapeHtml(opt.desc || "")}${txt ? `\n${escapeHtml(txt)}` : ""}</div>`);
  }

  // 合并已选银河议会决议修正（仅真实帝国数值键，内部 resolution_* 标记键不计入）
  for (const rid of STATE.resolutions || []) {
    const res = (DB.resolutions || []).find((x) => x.id === rid);
    if (!res) continue;
    const mods = getRealResolutionMods(res);
    addMods(mods);
    const txt = Object.entries(mods)
      .map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`)
      .join("，");
    effectsHtml.push(`<div class="effect-box"><strong>决议 · ${escapeHtml(res.name)}</strong>${escapeHtml(res.desc || "")}${txt ? `\n${escapeHtml(txt)}` : ""}</div>`);
  }

  // 合并已选巨构/星基/遗物修正（遗物 triggered_country_modifiers 为持有被动效果）
  const midPool = getMidStructPool();
  for (const sid of STATE.midStructs || []) {
    const it = midPool.find((x) => x.id === sid);
    if (!it) continue;
    addMods(it.mods);
    const txt = Object.entries(it.mods)
      .map(([k, v]) => `${modLabel(k)} ${formatModifierValue(k, v)}`)
      .join("，");
    effectsHtml.push(`<div class="effect-box"><strong>${escapeHtml(it.kind)} · ${escapeHtml(it.name)}</strong>${it.kind === "遗物" ? "（持有被动）" : ""}${txt ? `\n${escapeHtml(txt)}` : ""}</div>`);
  }

  // 合并已选传统树修正与特殊完成效果
  for (const tid of STATE.traditions) {
    const tr = DB.traditions.find((x) => x.id === tid);
    if (!tr) continue;
    addMods(getTraditionEffectiveMods(tr));
    if (tr.finish?.effect_desc) {
      effectsHtml.push(`<div class="effect-box"><strong>传统完成 · ${escapeHtml(tr.name)}</strong>${escapeHtml(tr.finish.effect_desc)}</div>`);
    }
  }

  // 合并已选飞升修正与特殊效果
  STATE.ascensionPerks.forEach((pid, idx) => {
    const ap = DB.ascension_perks.find((x) => x.id === pid);
    if (!ap) return;
    addMods(ap.modifiers);
    if (ap.effect_desc) {
      effectsHtml.push(`<div class="effect-box"><strong>飞升 #${idx + 1} · ${escapeHtml(ap.name)}</strong>${escapeHtml(ap.effect_desc)}</div>`);
    }
  });

  // 记念主义纪念堂随飞升槽数产出的基础凝聚力提示
  if (STATE.env.memorialLevel > 0 && hasCivic("civic_memorialist")) {
    const memUnity = STATE.env.memorialLevel * STATE.ascensionPerks.length;
    const memNames = ["", "长眠庇护所", "静谧之柱", "星海纪念堂"];
    effectsHtml.push(
      `<div class="effect-box"><strong>建筑联动 · ${memNames[STATE.env.memorialLevel]}</strong>基础凝聚力产出：${STATE.env.memorialLevel} × 已选飞升(${STATE.ascensionPerks.length}) = +${memUnity} / 球</div>`
    );
  }

  // 环境法令叠加：敬奉圣人（统一使用 bureaucrat_jobs_bonus_workforce_mult，避免与 simulateJobs 重复计算）
  if (STATE.env.saints && computeEthicWeight("spiritualist") > 0) {
    addMods({ pop_ethic_spiritualist_attraction_mult: 0.25, bureaucrat_jobs_bonus_workforce_mult: 0.05 });
  }

  // 岗位、增长和强度按创始物种估算，帝国汇总不含物种特质。
  const founderPreview = { ...totalMods };
  for (const [key, value] of Object.entries(founderMods)) {
    founderPreview[key] = (founderPreview[key] || 0) + value;
  }
  const jobs = simulateJobs(founderPreview);
  $("#jobSimOutput").innerHTML = jobs
    .map(
      (j) => `
      <div class="job-card">
        <div class="job-card-head">
          <span class="job-name">${escapeHtml(j.name)}</span>
          <span class="job-tag">${escapeHtml(j.tag)}</span>
        </div>
        <div class="job-metrics">
          ${j.metrics.map((m) => `<div class="metric-pill ${m.cls}"><span>${escapeHtml(m.label)}</span><strong>${escapeHtml(m.value)}</strong></div>`).join("")}
        </div>
      </div>`
    )
    .join("");

  renderSpeciesEconomy(founderPreview);

  $("#councilorOutput").innerHTML = councilorsHtml.length
    ? councilorsHtml.join("")
    : `<div class="hint">当前所选理念无专属议会职位。</div>`;

  const modRows = Object.entries(totalMods)
    .filter(([, v]) => Math.abs(v) > 1e-6)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, v]) => {
      const good = isGoodModifier(k, v);
      return `<div class="mod-row"><span>${escapeHtml(modLabel(k))}</span><span class="mod-val ${good ? "pos" : "neg"}">${escapeHtml(formatModifierValue(k, v))}</span></div>`;
    });
  const modLimit = 8;
  const shownMods = STATE.expandModSummary ? modRows : modRows.slice(0, modLimit);
  const modMoreBtn = modRows.length > modLimit
    ? `<button type="button" class="btn btn-ghost btn-xs list-more-btn" data-toggle-summary-list="mods">${STATE.expandModSummary ? "收起修正列表 ▴" : `展开全部 ${modRows.length} 项修正 ▾`}</button>`
    : "";
  $("#modifierSummary").innerHTML = modRows.length ? shownMods.join("") + modMoreBtn : `<div class="hint">暂无数值修正。</div>`;

  const effLimit = 3;
  const shownEffs = STATE.expandSpecialEffects ? effectsHtml : effectsHtml.slice(0, effLimit);
  const effMoreBtn = effectsHtml.length > effLimit
    ? `<button type="button" class="btn btn-ghost btn-xs list-more-btn" data-toggle-summary-list="effects">${STATE.expandSpecialEffects ? "收起特殊效果 ▴" : `展开全部 ${effectsHtml.length} 条效果 ▾`}</button>`
    : "";
  $("#specialEffects").innerHTML = effectsHtml.length ? shownEffs.join("") + effMoreBtn : `<div class="hint">暂无额外脚本描述。</div>`;

  renderStrengthDiagnosis(founderPreview, warnings);
}

// ================= 百科视图 =================
const codexDerivedCache = new Map();
function getCodexDataset(cat) {
  if (cat === "councilors") {
    const ref = DB.councilors;
    if (codexDerivedCache.get("councilors")?.ref !== ref) {
      codexDerivedCache.set("councilors", { ref, data: Object.values(ref || {}) });
    }
    return codexDerivedCache.get("councilors").data;
  }
  if (cat === "ships") return DB.ships?.weapons || [];
  // 政策按分类分组，百科中展平为每个可选项，并带上所属分类
  if (cat === "policies") {
    const ref = DB.policies;
    if (codexDerivedCache.get("policies")?.ref !== ref) {
      codexDerivedCache.set("policies", {
        ref,
        data: (ref || []).flatMap((c) =>
          (c.options || []).map((o) => ({ ...o, source: c.source, category_name: c.name, category_id: c.id }))
        ),
      });
    }
    return codexDerivedCache.get("policies").data;
  }
  return DB[cat] || [];
}

let codexCatsSig = null;
function filterCodexCategories() {
  const query = $("#categorySearch").value.trim().toLowerCase();
  let matches = 0;
  for (const button of $("#codexCats").querySelectorAll("[data-cat]")) {
    button.hidden = !button.textContent.toLowerCase().includes(query) && !button.dataset.cat.includes(query);
    if (!button.hidden) matches++;
  }
  $("#categoryEmpty").hidden = matches !== 0;
}

function renderCodexCats() {
  const count = id => isDataReady(id) ? getCodexDataset(id).length : (DB.meta.counts[id] ?? "…");
  const sig = STATE.codexCat + "|" + CODEX_CATEGORIES.map(c => count(c.id)).join(",");
  if (sig === codexCatsSig) return;
  codexCatsSig = sig;
  $("#codexCats").innerHTML = CODEX_CATEGORIES.map((c) => {
    const cnt = count(c.id);
    return `<button type="button" class="btn btn-sm ${STATE.codexCat === c.id ? "btn-primary" : ""}" data-cat="${c.id}">${c.label} (${cnt})</button>`;
  }).join("");
  filterCodexCategories();
}

function renderCodex() {
  if (!isDataReady(STATE.codexCat)) {
    if (!$("#codexLoadError").hidden) return;
    const label = CODEX_CATEGORIES.find((c) => c.id === STATE.codexCat)?.label || STATE.codexCat;
    $("#codexCount").textContent = "加载中";
    $("#codexGrid").innerHTML = `<div class="hint">正在加载「${escapeHtml(label)}」数据…</div>`;
    $("#codexLoadMore").hidden = true;
    return;
  }
  const list = getCodexDataset(STATE.codexCat);
  const q = ($("#codexSearch").value || "").trim().toLowerCase();
  const filtered = list.filter((it) => {
    if (!q) return true;
    const hay = `${it.name || ""} ${it.id || ""} ${it.desc || ""} ${it.effect_desc || ""} ${it.category_name || ""}`.toLowerCase();
    return hay.includes(q);
  });
  $("#codexCount").textContent = `${filtered.length} 条`;

  const opened = new Set(Array.from($("#codexGrid").querySelectorAll("details[open]"), el => el.dataset.entry));
  const slice = filtered.slice(0, STATE.codexLimit);
  $("#codexGrid").innerHTML = slice
    .map((it) => {
      let mods = it.modifiers || it.modifier || it.modifiers_per_level || it.planet_modifiers || it.produces || {};
      const extraMeta = [];
      if (STATE.codexCat === "policies") {
        extraMeta.push(it.category_name || it.category_id || "政策");
        if (Object.keys(it.policy_flags || []).length) extraMeta.push("带政策旗标");
      }
      if (STATE.codexCat === "resolutions") {
        if (Object.keys(it.triggered_modifiers || {}).length) extraMeta.push("条件修正");
        if (it.target) extraMeta.push(it.target);
      }
      if (STATE.codexCat === "zones") {
        mods = { ...(it.planet_modifiers || {}), ...(it.triggered_planet_modifiers || {}) };
        if (it.max_buildings) extraMeta.push(`建筑位 +${it.max_buildings}`);
      }
      if (STATE.codexCat === "buildings") {
        mods = { ...(it.country_modifiers || {}), ...(it.planet_modifiers || {}), ...(it.modifiers || {}) };
      }
      if (STATE.codexCat === "megastructures") {
        mods = { ...(it.country_modifiers || {}), ...(it.modifiers || {}), ...(it.planet_modifiers || {}) };
        if ((it.prerequisites || []).length) extraMeta.push(`前置 ${it.prerequisites.length} 项`);
      }
      if (STATE.codexCat === "starbase_buildings" || STATE.codexCat === "starbase_modules") {
        mods = {
          ...(it.country_modifiers || {}),
          ...(it.station_modifiers || {}),
          ...(it.ship_modifiers || {}),
          ...(it.orbit_modifiers || {}),
          ...(it.planet_modifiers || {}),
          ...(it.system_modifiers || {}),
        };
      }
      let conversion = "";
      if (STATE.codexCat === "districts") {
        const targets = Array.isArray(it.convert_to) ? it.convert_to : [];
        const names = targets.map(id => DB.districts.find(d => d.id === id)?.name).filter(Boolean);
        if (names.length) conversion = "可转换为：" + names.join("、");
        mods = { ...(it.planet_modifiers || {}), ...(it.triggered_planet_modifiers || {}) };
      }
      if (STATE.codexCat === "relics") {
        mods = it.triggered_country_modifiers || {};
      }
      if (STATE.codexCat === "federation_perks") {
        mods = it.members_modifier || it.modifiers || {};
        if (Object.keys(it.members_modifier || {}).length) extraMeta.push("成员增益");
      }
      if (STATE.codexCat === "traditions") {
        mods = it.total_modifiers || it.modifiers || {};
      }
      if (STATE.codexCat === "menace_perks" && it.effect_desc) {
        extraMeta.push("特殊效果");
      }
      if (STATE.codexCat === "strategic_resources") {
        extraMeta.push(it.category_name || it.category || "");
        if (it.tradable) extraMeta.push(`市场价 ${it.market_price}`);
      }
      if (STATE.codexCat === "pop_jobs") {
        extraMeta.push(it.category || "岗位");
        if (Object.keys(it.upkeep || {}).length) {
          const up = Object.entries(it.upkeep).map(([k, v]) => `${modLabel(k)} ${v}`).join("，");
          extraMeta.push(`维护 ${up}`);
        }
      }
      if (STATE.codexCat === "planet_classes") {
        extraMeta.push(it.colonizable ? "可殖民" : "不可殖民");
        if (it.district_set_name) extraMeta.push(it.district_set_name);
      }
      if (STATE.codexCat === "star_classes") {
        if (it.class) extraMeta.push(`光谱 ${it.class}`);
        if (it.num_planets != null) {
          const np = typeof it.num_planets === "object"
            ? (it.num_planets.min === it.num_planets.max ? `${it.num_planets.min}` : `${it.num_planets.min}-${it.num_planets.max}`)
            : String(it.num_planets);
          extraMeta.push(`行星 ${np}`);
        }
      }
      if (STATE.codexCat === "deposits") {
        if (Object.keys(it.produces || {}).length) {
          const pr = Object.entries(it.produces).map(([k, v]) => `${modLabel(k)} ${v}`).join("，");
          extraMeta.push(`产出 ${pr}`);
        }
      }
      if (STATE.codexCat === "federation_laws" && it.cohesion_growth) extraMeta.push(`凝聚力增长 ${it.cohesion_growth}`);
      if (STATE.codexCat === "section_templates") {
        if (it.ship_size) extraMeta.push(it.ship_size);
        if ((it.component_slots || []).length) extraMeta.push(`槽位 ${it.component_slots.join("/")}`);
      }
      if (STATE.codexCat === "opinion_modifiers") {
        extraMeta.push(`好感 ${it.opinion > 0 ? "+" : ""}${it.opinion}`);
      }
      if (STATE.codexCat === "armies") {
        extraMeta.push(`伤害 ${it.damage} · 生命 ${it.health} · 士气 ${it.morale}`);
      }
      if (STATE.codexCat === "espionage_operations") {
        if (it.spy_power_cost) extraMeta.push(`间谍力 ${it.spy_power_cost}`);
        if (it.stage) extraMeta.push(`阶段 ${it.stage}`);
      }
      if (STATE.codexCat === "situations" && it.monthly_progress) extraMeta.push(`月进度 ${it.monthly_progress}`);
      if (STATE.codexCat === "agreement_terms" && it.term_type) extraMeta.push(it.term_type);
      if (STATE.codexCat === "ship_sizes") {
        if (it.class) extraMeta.push(it.class);
        if (it.base_buildtime) extraMeta.push(`建造 ${it.base_buildtime}`);
      }
      if (STATE.codexCat === "specimens" && Object.keys(it.modifiers || {}).length) extraMeta.push(`${Object.keys(it.modifiers).length} 项修正`);
      if (STATE.codexCat === "anomalies" && it.level) extraMeta.push(`等级 ${it.level}`);
      if (STATE.codexCat === "crisis_levels" && it.required_crisis_currency) extraMeta.push(`需要 ${it.required_crisis_currency}`);
      if (STATE.codexCat === "federation_perks" && Object.keys(it.members_modifier || {}).length) extraMeta.push("成员增益");
      if (STATE.codexCat === "resolution_categories" && it.group) extraMeta.push(it.group);
      if (STATE.codexCat === "archaeological_site_types" && it.level) extraMeta.push(`等级 ${it.level}`);
      if (STATE.codexCat === "specialist_subject_perks") {
        if (it.main_perk) extraMeta.push("主要特长");
        if (Object.keys(it.modifiers || {}).length) extraMeta.push(`${Object.keys(it.modifiers).length} 项修正`);
      }
      if (STATE.codexCat === "agreement_presets" && (it.overlord_weight != null || it.subject_weight != null)) {
        extraMeta.push(`宗主权重 ${it.overlord_weight ?? "—"} / 属国权重 ${it.subject_weight ?? "—"}`);
      }
      if (STATE.codexCat === "astral_actions") {
        if (it.cooldown) extraMeta.push(`冷却 ${it.cooldown}`);
        if (it.unlock_threshold) extraMeta.push(`解锁阈值 ${it.unlock_threshold}`);
      }
      if (STATE.codexCat === "tradition_categories" && (it.traditions || []).length) extraMeta.push(`${it.traditions.length} 项传统`);
      if (STATE.codexCat === "federation_law_categories" && (it.laws || []).length) extraMeta.push(`${it.laws.length} 项法律`);
      if (STATE.codexCat === "intel_categories" && it.intel_level) extraMeta.push(`情报等级 ${it.intel_level}`);
      if (STATE.codexCat === "agreement_term_values" && it.term) extraMeta.push(it.term);
      if (STATE.codexCat === "tenets") {
        const topCountry = (it.tiers?.[2]?.country || []).filter((b) => !b.potential && !b.dynamicMult);
        mods = Object.assign({}, ...topCountry.map((b) => b.modifiers || {}));
        for (const [k, v] of Object.entries(mods)) {
          if (k.startsWith("tenet_") || typeof v !== "number") delete mods[k];
        }
        extraMeta.push((it.ethics || []).map((e) => lookupName("ethics", e)).join("/") || "通用");
        if (it.tiers?.length) extraMeta.push("3档满级");
      }
      if (typeof mods.multiplier === "string") extraMeta.push("动态倍率");
      const modRows = Object.entries(mods)
        .filter(([k, v]) => k !== "multiplier" && typeof v === "number")
        .map(([k, v]) => `<div class="mod-row"><span>${escapeHtml(modLabel(k))}</span><span class="mod-val ${isGoodModifier(k, v) ? "pos" : "neg"}">${escapeHtml(formatModifierValue(k, v))}</span></div>`);
      const modsKey = "mods:" + it.id;
      const extraMods = modRows.length > 3
        ? `<details class="codex-mods" data-entry="${escapeHtml(modsKey)}" ${opened.has(modsKey) ? "open" : ""}>
            <summary>其余 ${modRows.length - 3} 项修正</summary>
            <div class="mod-list">${modRows.slice(3).join("")}</div>
          </details>` : "";
      if (it.tier !== undefined && STATE.codexCat === "technologies") {
        extraMeta.push(it.cost != null ? `T${it.tier} · 花费 ${it.cost}` : `T${it.tier} · 特殊解锁`);
      }
      if (STATE.codexCat === "ships") {
        extraMeta.push(it.family, WEAPON_SIZE_LABELS[it.size] || it.size || "未知槽位");
        if (it.damageMax) extraMeta.push(`伤害 ${it.damageMin}-${it.damageMax}`);
      }
      if (it.area) extraMeta.push(it.area);
      if (it.is_rare) extraMeta.push("稀有");
      if (it.is_dangerous) extraMeta.push("危险");
      return `
      <article class="codex-card">
        <div class="codex-card-head">
          <div>
            <h3 class="codex-title">${escapeHtml(it.name)}</h3>
            <div class="codex-id">${escapeHtml(it.id)}</div>
          </div>
          ${extraMeta.length ? `<span class="badge">${escapeHtml(extraMeta.join(" · "))}</span>` : ""}
        </div>
        ${conversion ? `<p class="codex-desc">${escapeHtml(conversion)}</p>` : ""}
        ${it.effect_desc ? `<div class="effect-box">${escapeHtml(it.effect_desc)}</div>` : ""}
        ${modRows.length ? `<div class="mod-list">${modRows.slice(0, 3).join("")}</div>` : ""}
        ${extraMods}
        ${it.desc?.length > 180
          ? `<details class="codex-full" data-entry="${escapeHtml(it.id)}" ${opened.has(it.id) ? "open" : ""}><summary><span class="excerpt">${escapeHtml(it.desc.slice(0, 120))}… </span><span class="more-text">展开全文</span></summary><p class="codex-desc">${escapeHtml(it.desc)}</p></details>`
          : it.desc ? `<p class="codex-desc">${escapeHtml(it.desc)}</p>` : ""}
        <div class="codex-source">${escapeHtml(it.source || "")}</div>
      </article>`;
    })
    .join("");

  const moreBtn = $("#codexLoadMore");
  moreBtn.hidden = filtered.length <= STATE.codexLimit;
}

// ================= 交互绑定与导出 =================
function buildConsoleScript() {
  const lines = [];
  if (STATE.authority) lines.push(`effect change_government = { authority = ${STATE.authority} cooldown = no }`);
  lines.push(...STATE.ethics.map((e) => `effect shift_ethic = ${e}`));
  lines.push(...STATE.civics.map((c) => `effect force_add_civic = ${c}`));
  for (const tid of STATE.tenets) {
    const tn = DB.tenets.find((x) => x.id === tid);
    if (tn) lines.push(`# 信条：${tn.name}（第 ${STATE.tenetTier} 档）— 随意识形态力量升级选择，源码无可核验的控制台指令`);
  }
  if (STATE.authority || STATE.civics.length > 0) lines.push(`effect set_government_cooldown = no`);
  for (const [catId, optId] of Object.entries(STATE.policies || {})) {
    if (optId) lines.push(`effect set_policy = { policy = ${catId} option = ${optId} cooldown = no }`);
  }
  if ((STATE.resolutions || []).length) {
    lines.push(`# 银河议会决议（${STATE.resolutions.length} 项，随议会投票/权衡解锁，源码无可核验的控制台指令）：`);
    for (const rid of STATE.resolutions) {
      const res = (DB.resolutions || []).find((x) => x.id === rid);
      if (res) lines.push(`#   ${res.name} (${rid})`);
    }
  }
  if ((STATE.midStructs || []).length) {
    lines.push(`# 巨构/星基/遗物（${STATE.midStructs.length} 项，随游戏进程建造/激活，源码无可核验的控制台指令）：`);
    for (const sid of STATE.midStructs) {
      const it = getMidStructPool().find((x) => x.id === sid);
      if (it) lines.push(`#   ${it.kind} · ${it.name} (${sid})`);
    }
  }
  for (const pid of STATE.ascensionPerks) {
    lines.push(`effect add_ascension_perk = ${pid}`);
  }
  for (const tid of STATE.traditions) {
    const tr = DB.traditions.find((x) => x.id === tid);
    if (!tr) continue;
    if (tr.adopt?.id) lines.push(`effect add_tradition = ${tr.adopt.id}`);
    for (const sub of tr.traditions || []) {
      if (sub?.id) lines.push(`effect add_tradition = ${sub.id}`);
    }
    if (tr.finish?.id) lines.push(`effect add_tradition = ${tr.finish.id}`);
  }
  for (const tid of STATE.traits) {
    lines.push(`effect every_owned_species = { limit = { is_same_value = root.owner_species } modify_species = { species = this add_trait = ${tid} } }`);
  }
  const secondaryRule = getSecondaryRule();
  if (secondaryRule) {
    lines.push(`# 副物种：${secondaryRule.label}（${getSecondaryClassObj()?.name || STATE.secondary.classId}）`);
    for (const tid of STATE.secondary.traits) {
      if (secondaryRule.forcedTraits.includes(tid)) continue;
      lines.push(`effect every_owned_species = { limit = { NOT = { is_same_value = root.owner_species } } modify_species = { species = this add_trait = ${tid} } }`);
    }
  }
  const ruler = RULER_TRAIT_OPTIONS.find((r) => r.id === STATE.rulerTrait);
  if (ruler) lines.push(`# 开局统治者特质：${ruler.name}`);
  lines.push(`effect owner_species = { set_citizenship_type = { country = root type = ${STATE.citizenship} } }`);
  const hull = getCurrentHull();
  const weapon = getCurrentWeapon();
  if (hull || weapon) {
    lines.push(`# 舰船配置：${hull?.name || "舰体"} / ${weapon?.name || "未选武器"}`);
    for (const tid of [...new Set([...(hull?.prerequisites || []), ...(weapon?.prerequisites || [])])]) {
      lines.push(`effect add_tech = ${tid}`);
    }
  }
  return lines.join("\n");
}

function encodeShareHash() {
  const payload = {
    a: STATE.authority,
    sc: STATE.speciesClass,
    sp: STATE.species,
    hb: STATE.habitability,
    st: STATE.traits,
    adv: STATE.showAdvTraits ? 1 : 0,
    s2: getSecondaryRule()
      ? {
          c: STATE.secondary.classId,
          h: STATE.secondary.habitability,
          t: STATE.secondary.traits,
        }
      : undefined,
    ru: STATE.rulerTrait,
    ci: STATE.citizenship,
    hl: STATE.hullId,
    wf: STATE.weaponFamily,
    wp: STATE.weaponId,
    sh: STATE.shipCategory,
    yc: STATE.yardCategory,
    fp: STATE.faunaSlotPlan,
    e: STATE.ethics,
    o: STATE.origin,
    c: STATE.civics,
    tn: STATE.tenets,
    tt: STATE.tenetTier,
    pc: STATE.policies,
    rs: STATE.resolutions,
    ms: STATE.midStructs,
    t: STATE.thirdSlot ? 1 : 0,
    tr: STATE.traditions,
    ap: STATE.ascensionPerks,
    at: STATE.ascensionTheory ? 1 : 0,
    cl: STATE.councilorLevel,
    env: { ...STATE.env },
    ep: STATE.enemyProfile,
  };
  // UTF-8 安全 Base64：武器类型等中文值也能写入分享链接
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return "#build=" + encodeURIComponent(btoa(binary));
}

function decodeShareHash(raw) {
  const binary = atob(raw);
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function tryLoadFromHash() {
  if (!location.hash.startsWith("#build=")) return;
  try {
    const p = decodeShareHash(decodeURIComponent(location.hash.slice(7)));
    if (p.a) STATE.authority = p.a;
    if (p.sc) {
      STATE.speciesClass = p.sc;
    } else if (p.sp === "MACHINE") {
      STATE.speciesClass = "MACHINE";
    } else if (p.sp === "LITHOID") {
      STATE.speciesClass = "LITHOID";
    }
    if (p.sp) STATE.species = p.sp;
    if (p.hb) STATE.habitability = p.hb;
    if (Array.isArray(p.st)) STATE.traits = p.st;
    if (p.adv !== undefined) STATE.showAdvTraits = Boolean(p.adv);
    if (p.s2 && typeof p.s2 === "object") {
      if (p.s2.c) STATE.secondary.classId = p.s2.c;
      if (p.s2.h) STATE.secondary.habitability = p.s2.h;
      if (Array.isArray(p.s2.t)) STATE.secondary.traits = p.s2.t;
    }
    if (p.ru) STATE.rulerTrait = p.ru;
    if (p.ci) STATE.citizenship = p.ci;
    if (p.hl) STATE.hullId = p.hl;
    if (p.wf) STATE.weaponFamily = p.wf;
    if (p.wp) STATE.weaponId = p.wp;
    if (p.sh) STATE.shipCategory = p.sh;
    if (p.yc) {
      STATE.yardCategory = p.yc;
    } else if (p.sh === "bio_ship" || p.sh === "default") {
      STATE.yardCategory = p.sh;
    }
    if (p.fp && FAUNA_SLOT_PLANS[p.fp]) STATE.faunaSlotPlan = p.fp;
    if (p.hl || p.wf || p.wp || p.sh || p.yc) STATE.shipTouched = true;
    if (Array.isArray(p.e)) STATE.ethics = p.e;
    if (p.o) STATE.origin = p.o;
    if (Array.isArray(p.c)) STATE.civics = p.c;
    if (Array.isArray(p.tn)) STATE.tenets = p.tn;
    if (Number.isFinite(p.tt)) STATE.tenetTier = Math.min(3, Math.max(1, Number(p.tt)));
    if (p.pc && typeof p.pc === "object") STATE.policies = p.pc;
    if (Array.isArray(p.rs)) STATE.resolutions = p.rs;
    if (Array.isArray(p.ms)) STATE.midStructs = p.ms;
    if (p.t !== undefined) STATE.thirdSlot = Boolean(p.t);
    if (Array.isArray(p.tr)) STATE.traditions = p.tr;
    if (Array.isArray(p.ap)) STATE.ascensionPerks = p.ap;
    if (p.at !== undefined) STATE.ascensionTheory = Boolean(p.at);
    if (Number.isFinite(p.cl)) STATE.councilorLevel = Math.min(10, Math.max(1, Number(p.cl)));
    if (p.env && typeof p.env === "object") {
      STATE.env = {
        citadel: Boolean(p.env.citadel),
        ringworld: Boolean(p.env.ringworld),
        saints: Boolean(p.env.saints),
        memorialLevel: Math.min(3, Math.max(0, Number(p.env.memorialLevel) || 0)),
      };
    }
    if (p.ep && ENEMY_PROFILES.some((x) => x.id === p.ep)) STATE.enemyProfile = p.ep;
  } catch {
    // 忽略无效分享链接
  }
}

// 只让当前请求更新可见界面，切换分类后旧请求仍可填充缓存。
let viewRequest = 0;
async function loadViewData(view, files, render) {
  const request = ++viewRequest;
  const notice = $(view === "ships" ? "#shipLoadError" : "#codexLoadError");
  notice.hidden = true;
  render();
  if (files.every(isDataReady)) return;
  try {
    await ensureData(files);
  } catch (err) {
    if (request !== viewRequest || STATE.activeView !== view) return;
    notice.hidden = false;
    notice.querySelector("span").textContent = err.message;
    notice.querySelector("button").onclick = () => loadViewData(view, files, render);
    if (view === "codex") {
      $("#codexCount").textContent = "加载失败";
      $("#codexGrid").innerHTML = "";
    }
    return;
  }
  if (request === viewRequest && STATE.activeView === view) render();
}

function openCodexCategory() {
  renderCodexCats();
  loadViewData("codex", [STATE.codexCat], renderCodex);
}

function openShipyard() {
  loadViewData("ships", SHIP_FILES, renderShipyard);
}

function activateView(view) {
  document.querySelectorAll(".nav-tab").forEach((b) => {
    const on = b.dataset.view === view;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", String(on));
  });
  document.querySelectorAll(".view").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `view-${view}`);
  });
  const subtabs = $("#simSubTabs");
  if (subtabs) subtabs.classList.toggle("hidden", view !== "setup");
  const selBar = $("#selectedBar");
  if (selBar) selBar.hidden = view === "codex";
  if (view !== STATE.activeView) window.scrollTo({ top: 0, behavior: "instant" });
  STATE.activeView = view;
  if (view === "codex") {
    openCodexCategory();
  }
  if (view === "ships") {
    openShipyard();
  }
}

function switchStep(step) {
  const view = STEP_VIEW[step] || "setup";
  STATE.activeStep = step;
  STATE.activePhase = view;
  if (view === "setup") {
    STATE.lastSetupStep = step;
    const names = ["种族与特质", "政体与思潮", "起源", "国民理念", "意识形态信条", "帝国政策", "传统树", "飞升天赋"];
    const index = VIEW_STEPS.setup.indexOf(step);
    $("#stepCaption").textContent = `${index + 1} / ${names.length} · ${names[index]}`;
    document.querySelectorAll(".step-pane").forEach((pane) => {
      pane.classList.toggle("active", pane.dataset.stepPane === step);
    });
    document.querySelectorAll("#simSubTabs .subtab").forEach((b) => {
      const on = b.dataset.step === step;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });
    $("#simSubTabs").classList.remove("hidden");
    const activeTab = document.querySelector(`#simSubTabs .subtab[data-step="${step}"]`);
    if (activeTab?.scrollIntoView) activeTab.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }
  activateView(view);
  renderSimulator(); // 重建刚切入的步骤/视图，保证跨步骤校验反映最新 STATE
  window.scrollTo({ top: 0, behavior: "instant" });
}

function updateThemeIcon() {
  const btn = $("#themeToggle");
  if (!btn) return;
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${isLight
    ? '<path d="M21 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/>'
    : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'}</svg>`;
}

function syncCollapsibleCards() {
  for (const [key, isCollapsed] of Object.entries(STATE.collapsedCards || {})) {
    const card = document.querySelector(`[data-collapse-card="${key}"]`);
    if (!card) continue;
    card.classList.toggle("is-collapsed", Boolean(isCollapsed));
    const trigger = card.querySelector(`[data-collapse-trigger="${key}"]`);
    if (trigger) trigger.setAttribute("aria-expanded", String(!isCollapsed));
    const ind = card.querySelector(".collapse-indicator");
    if (ind) ind.textContent = isCollapsed ? "展开 ▾" : "收起 ▴";
    const body = card.querySelector(".card-collapse-body");
    if (body) body.hidden = Boolean(isCollapsed);
  }
}

function bindEvents() {
  document.addEventListener("toggle", (event) => {
    const panel = event.target;
    const key = panel.dataset?.choiceKey;
    if (!key || !panel.isConnected) return;
    if (panel.open) expandedChoices.add(key);
    else expandedChoices.delete(key);
  }, true);
  $("#toggleChips").addEventListener("click", () => {
    const el = $("#toggleChips");
    const open = el.getAttribute("aria-expanded") !== "true";
    el.setAttribute("aria-expanded", String(open));
    el.textContent = open ? "收起" : "全部";
    $("#selectedChips").classList.toggle("show-all", open);
  });
  $("#jumpTemplates").addEventListener("click", () => {
    const head = $('[data-collapse-trigger="buildTemplates"]');
    if (STATE.collapsedCards.buildTemplates) head.click();
    head.focus({ preventScroll: true });
    head.scrollIntoView({ block: "start" });
  });

  // 高频交互防抖实例：搜索只刷对应列表，滑块/环境只刷结算面板。
  // 放在 bindEvents 作用域内，doReset 可直接 cancel，避免重置后挂起任务回写旧状态。
  const debouncedOriginList = debounce(renderOriginList, 120);
  const debouncedCivicList = debounce(renderCivicList, 120);
  const debouncedTenetList = debounce(renderTenetList, 120);
  const debouncedPolicyList = debounce(renderPolicyList, 120);
  const debouncedResolutionList = debounce(renderResolutionList, 120);
  const debouncedMidStructList = debounce(renderMidStructList, 120);
  const debouncedTraitList = debounce(renderSpeciesAndTraits, 120);
  const debouncedSecondaryTraitList = debounce(renderSecondarySpecies, 120);
  const debouncedTradList = debounce(renderTraditions, 120);
  const debouncedPerkList = debounce(renderAscensionPerks, 120);
  const debouncedShipComp = debounce(() => {
    STATE.shipCompExpanded = false;
    renderShipComponentGuide();
  }, 120);
  const debouncedCodex = debounce(() => {
    STATE.codexLimit = 60;
    renderCodex();
  }, 120);
  const allDebounced = [
    debouncedOriginList, debouncedCivicList, debouncedTenetList, debouncedPolicyList,
    debouncedResolutionList, debouncedMidStructList, debouncedTraitList,
    debouncedSecondaryTraitList, debouncedTradList, debouncedPerkList, debouncedShipComp, debouncedCodex,
  ];
  const refreshSummaryOnly = () => {
    const maxCivics = STATE.thirdSlot ? 3 : 2;
    const usedPoints = STATE.ethics.reduce((acc, eid) => {
      const e = DB.ethics.find((x) => x.id === eid);
      return acc + (e ? e.cost : 0);
    }, 0);
    renderSummary(maxCivics, usedPoints);
  };
  const debouncedSummary = debounce(refreshSummaryOnly, 100);

  // 顶部导航：开局前设定 / 游戏中期 / 游戏后期 / 舰船 / 源码百科
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const v = btn.dataset.view;
      if (v === "setup") {
        switchStep(STATE.lastSetupStep || "species");
      } else if (v === "mid") {
        switchStep("env");
      } else if (v === "late") {
        switchStep("summary");
      } else {
        activateView(v);
      }
      // 手机端顶栏可横向滚动：把激活的模块标签卷入可视区
      if (btn.parentElement && btn.parentElement.scrollWidth > btn.parentElement.clientWidth) {
        btn.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      }
    });
  });

  // 原生按钮统一处理鼠标、触屏和键盘，避免 Enter/空格重复切换。
  document.addEventListener("click", (ev) => {
    const head = ev.target.closest("[data-collapse-trigger]");
    if (!head) return;
    const key = head.dataset.collapseTrigger;
    if (key === "secondary") {
      STATE.secondaryOpen = !STATE.secondaryOpen;
      renderSecondarySpecies();
      return;
    }
    if (!Object.hasOwn(STATE.collapsedCards, key)) return;
    STATE.collapsedCards[key] = !STATE.collapsedCards[key];
    syncCollapsibleCards();
    if (!STATE.collapsedCards[key]) {
      if (key === "rulerRights") renderRulerAndRights();
      if (key === "resolutions") renderResolutionList();
      if (key === "midStructs") renderMidStructList();
      if (key === "shipComp") renderShipComponentGuide();
    }
  });

  // 舰船设计器交互：切换源码舰段 / 恢复推荐舰段 / 切换兽群配比 / 点击武器槽选中
  $("#shipDesignerMount")?.addEventListener("click", (ev) => {
    const planBtn = ev.target.closest("[data-fauna-plan]");
    if (planBtn) {
      STATE.faunaSlotPlan = planBtn.dataset.faunaPlan;
      renderShipyard();
      return;
    }
    const secBtn = ev.target.closest("[data-sd-sec]");
    if (secBtn) {
      const hull = getCurrentHull();
      if (!hull) return;
      if (!STATE.customShipSections[hull.id]) STATE.customShipSections[hull.id] = {};
      STATE.customShipSections[hull.id][secBtn.dataset.sdPart] = secBtn.dataset.sdSec;
      renderShipyard();
      return;
    }
    const wBtn = ev.target.closest("[data-sd-weapon]");
    if (wBtn) {
      const hull = getCurrentHull();
      if (hull) applyShipSelection(hull.id, wBtn.dataset.sdWeapon);
    }
  });
  $("#btnResetShipSections")?.addEventListener("click", () => {
    const hull = getCurrentHull();
    if (hull) delete STATE.customShipSections[hull.id];
    renderShipyard();
  });

  // 后期面板超长列表展开/收起
  $("#modifierSummary")?.addEventListener("click", (ev) => {
    if (!ev.target.closest('[data-toggle-summary-list="mods"]')) return;
    STATE.expandModSummary = !STATE.expandModSummary;
    refreshSummaryOnly();
  });
  $("#specialEffects")?.addEventListener("click", (ev) => {
    if (!ev.target.closest('[data-toggle-summary-list="effects"]')) return;
    STATE.expandSpecialEffects = !STATE.expandSpecialEffects;
    refreshSummaryOnly();
  });

  // 推荐流派模板一键套用
  $("#buildTemplatesGrid")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-apply-tpl]");
    if (!btn) return;
    applyBuildTemplate(btn.dataset.applyTpl, btn.dataset.tplJump || "");
  });

  // 舰船入口（开局前设定 → 舰船模块）
  $("#btnOpenShipyard")?.addEventListener("click", () => {
    activateView("ships");
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  $("#btnOpenFaunaYard")?.addEventListener("click", () => {
    STATE.yardCategory = "space_fauna";
    STATE.shipTouched = true;
    const avail = getAvailableHulls();
    if (!avail.some((h) => h.id === STATE.hullId)) {
      STATE.hullId = avail.find((h) => h.id === "voidworms_titan")?.id || avail[0]?.id || "";
    }
    STATE.weaponId = "";
    renderSimulator();
    activateView("ships");
    window.scrollTo({ top: 0, behavior: "instant" });
  });

  // 分步导航与底部翻页
  $("#simSubTabs")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-step]");
    if (!btn) return;
    switchStep(btn.dataset.step);
  });
  document.querySelectorAll("[data-goto-step]").forEach((btn) => {
    btn.addEventListener("click", () => switchStep(btn.dataset.gotoStep));
  });

  // 主题切换
  $("#themeToggle").addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", cur);
    try {
      localStorage.setItem("stellaris_codex_theme", cur);
    } catch {
      showToast("主题已切换，浏览器未允许保存偏好");
    }
    updateThemeIcon();
  });

  // 种族类别、气候偏好、舰船模组、种族特质点击
  $("#speciesClassGrid")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-sclass]");
    if (!btn) return;
    STATE.speciesClass = btn.dataset.sclass;
    const sc = getSpeciesClassObj();
    if (sc) STATE.species = sc.archetype;
    const validHabs = getValidHabOptions();
    if (!validHabs.some((o) => o.id === STATE.habitability) && validHabs.length > 0) {
      STATE.habitability = validHabs[0].id;
    }
    renderSimulator();
  });
  $("#habGrid")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-hab]");
    if (!btn) return;
    if (getOriginPrefHabOption()) {
      showToast("当前起源已固定母星偏好（由起源决定）");
      return;
    }
    STATE.habitability = btn.dataset.hab;
    renderSimulator();
  });
  $("#shipGroup")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-ship]");
    if (!btn) return;
    STATE.shipCategory = btn.dataset.ship;
    STATE.yardCategory = btn.dataset.ship;
    STATE.shipTouched = true;
    STATE.weaponId = "";
    const avail = getAvailableHulls();
    if (!avail.some((h) => h.id === STATE.hullId)) STATE.hullId = avail[0]?.id || "";
    syncSpeciesShipInputs();
    renderSimulator();
  });

  // 舰船模块事件：模组切换 / 舰体 / 强度榜选武器 / 预设应用
  $("#shipyardCategory")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-shipcat]");
    if (!btn) return;
    const cat = btn.dataset.shipcat;
    STATE.yardCategory = cat;
    if (cat !== "space_fauna") STATE.shipCategory = cat;
    STATE.shipTouched = true;
    STATE.weaponId = "";
    const avail = getAvailableHulls();
    if (!avail.some((h) => h.id === STATE.hullId)) STATE.hullId = avail[0]?.id || "";
    syncSpeciesShipInputs();
    renderSimulator();
    renderShipyard();
  });
  $("#shipyardHullGrid")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-yard-hull]");
    if (!btn) return;
    STATE.hullId = btn.dataset.yardHull;
    STATE.shipTouched = true;
    STATE.weaponId = "";
    renderSimulator();
    renderShipyard();
  });
  $("#shipyardWeaponRank")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-yard-weapon]");
    if (!btn) return;
    const w = (DB.ships?.weapons || []).find((x) => x.id === btn.dataset.yardWeapon);
    if (!w) return;
    STATE.weaponId = w.id;
    STATE.weaponFamily = w.family;
    STATE.shipTouched = true;
    renderSimulator();
    renderShipyard();
  });
  $("#shipyardPresets")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-yard-preset-hull]");
    if (!btn) return;
    applyShipSelection(btn.dataset.yardPresetHull, btn.dataset.yardPresetWeapon);
  });
  $("#shipyardEnemyTabs")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-enemy]");
    if (!btn) return;
    STATE.enemyProfile = btn.dataset.enemy;
    renderShipyard();
    // 手机端目标条可横向滚动：点击的芯片滚到可视区中间
    document
      .querySelector("#shipyardEnemyTabs .seg-btn.active")
      ?.scrollIntoView?.({ inline: "center", block: "nearest", behavior: "smooth" });
  });
  $("#shipyardEnemyRecs")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-yard-enemy]");
    if (!btn) return;
    STATE.enemyProfile = btn.dataset.yardEnemy;
    renderShipyard();
  });
  $("#traitFilterGroup")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-tfilter]");
    if (!btn) return;
    STATE.traitFilter = btn.dataset.tfilter;
    document.querySelectorAll("#traitFilterGroup .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tfilter === STATE.traitFilter);
    });
    renderSpeciesAndTraits();
    renderSecondarySpecies();
  });
  $("#traitList")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-trait]");
    if (!btn || btn.disabled) return;
    const tid = btn.dataset.trait;
    if (STATE.traits.includes(tid)) {
      STATE.traits = STATE.traits.filter((x) => x !== tid);
    } else {
      STATE.traits.push(tid);
    }
    renderSimulator();
  });
  $("#traitSearch")?.addEventListener("input", debouncedTraitList);
  $("#optAdvTraits")?.addEventListener("change", (e) => {
    STATE.showAdvTraits = e.target.checked;
    renderSimulator();
  });
  $("#optOnlyValidTraits")?.addEventListener("change", (e) => {
    STATE.onlyValidTraits = e.target.checked;
    renderSimulator();
  });

  // 副物种：类别、气候偏好、特质与搜索
  $("#secondaryClassGrid")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-sclass2]");
    if (!btn) return;
    const sc = DB.species_classes.find((x) => x.id === btn.dataset.sclass2);
    if (!sc) return;
    STATE.secondary.classId = sc.id;
    STATE.secondary.archetype = sc.archetype;
    const opts = getValidHabOptions(getSecondaryPseudoCtx());
    if (!opts.some((o) => o.id === STATE.secondary.habitability) && opts.length > 0) {
      STATE.secondary.habitability = opts[0].id;
    }
    renderSimulator();
  });
  $("#secondaryHabGrid")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-hab2]");
    if (!btn) return;
    STATE.secondary.habitability = btn.dataset.hab2;
    renderSimulator();
  });
  $("#secondaryTraitList")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-trait2]");
    if (!btn || btn.disabled) return;
    const tid = btn.dataset.trait2;
    if (STATE.secondary.traits.includes(tid)) {
      STATE.secondary.traits = STATE.secondary.traits.filter((x) => x !== tid);
    } else {
      STATE.secondary.traits.push(tid);
    }
    renderSimulator();
  });
  $("#secondaryTraitSearch")?.addEventListener("input", debouncedSecondaryTraitList);

  // 创始统治者与物种权益
  $("#rulerTraitGrid")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-ruler]");
    if (!btn) return;
    STATE.rulerTrait = btn.dataset.ruler;
    renderSimulator();
  });
  $("#citizenshipGrid")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-citizenship]");
    if (!btn) return;
    const cid = btn.dataset.citizenship;
    const chk = checkCitizenshipValidity(cid, STATE);
    if (!chk.ok) {
      // 创始物种不可选限制/奴役/净化等权益：直接拦截，避免选中后仍计入修正
      showToast(chk.reasons[0] || "该权益不适用于创始物种");
      return;
    }
    STATE.citizenship = cid;
    renderSimulator();
  });

  // 政体点击
  $("#authorityGrid").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-auth]");
    if (!btn) return;
    STATE.authority = btn.dataset.auth;
    if (STATE.authority === "auth_machine_intelligence") {
      STATE.speciesClass = "MACHINE";
      STATE.species = "MACHINE";
      STATE.ethics = ["ethic_gestalt_consciousness"];
      STATE.citizenship = "citizenship_full_machine";
    } else if (STATE.authority === "auth_hive_mind") {
      if (STATE.species === "MACHINE") {
        STATE.speciesClass = "HUM";
        STATE.species = "BIOLOGICAL";
      }
      STATE.ethics = ["ethic_gestalt_consciousness"];
      if (STATE.citizenship === "citizenship_full_machine") STATE.citizenship = "citizenship_full";
    } else {
      if (STATE.ethics.includes("ethic_gestalt_consciousness")) STATE.ethics = [];
      if (STATE.citizenship === "citizenship_full_machine") STATE.citizenship = "citizenship_full";
    }
    syncSpeciesShipInputs();
    renderSimulator();
  });

  // 思潮点击（自动处理对立轴互斥与点数）
  $("#ethicGrid").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-ethic]");
    if (!btn) return;
    const eid = btn.dataset.ethic;
    const obj = DB.ethics.find((x) => x.id === eid);
    if (!obj) return;
    if (STATE.ethics.includes(eid)) {
      STATE.ethics = STATE.ethics.filter((x) => x !== eid);
    } else {
      if (obj.is_gestalt) {
        STATE.ethics = [eid];
      } else {
        // 移除格式塔及同轴思潮
        STATE.ethics = STATE.ethics.filter((x) => {
          const ex = DB.ethics.find((y) => y.id === x);
          return ex && !ex.is_gestalt && ex.category !== obj.category;
        });
        STATE.ethics.push(eid);
      }
    }
    renderSimulator();
  });

  // 起源点击
  $("#originList").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-origin]");
    if (!btn) return;
    STATE.origin = btn.dataset.origin;
    applyOriginHabitability(STATE);
    renderSimulator();
  });

  // 理念点击
  $("#civicList").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-civic]");
    if (!btn) return;
    const cid = btn.dataset.civic;
    const maxCivics = STATE.thirdSlot ? 3 : 2;
    if (STATE.civics.includes(cid)) {
      STATE.civics = STATE.civics.filter((x) => x !== cid);
    } else {
      if (STATE.civics.length >= maxCivics) {
        showToast(`当前最多选择 ${maxCivics} 个国民理念（可勾选“银河行政管理”开 3 槽）`);
        return;
      }
      STATE.civics.push(cid);
    }
    renderSimulator();
  });

  // 信条点击（最多 3 个活动信条）
  $("#tenetList")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-tenet]");
    if (!btn) return;
    const tid = btn.dataset.tenet;
    if (STATE.tenets.includes(tid)) {
      STATE.tenets = STATE.tenets.filter((x) => x !== tid);
    } else {
      if (STATE.tenets.length >= 3) {
        showToast("最多只能激活 3 个信条（对应意识形态力量等级）");
        return;
      }
      STATE.tenets.push(tid);
    }
    renderSimulator();
  });

  // 银河议会决议：多选切换
  $("#resolutionList")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-resolution]");
    if (!btn) return;
    const rid = btn.dataset.resolution;
    STATE.resolutions = STATE.resolutions.includes(rid)
      ? STATE.resolutions.filter((x) => x !== rid)
      : [...STATE.resolutions, rid];
    renderSimulator();
  });

  // 巨构/星基/遗物：多选切换
  $("#midStructList")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-midstruct]");
    if (!btn) return;
    const sid = btn.dataset.midstruct;
    STATE.midStructs = STATE.midStructs.includes(sid)
      ? STATE.midStructs.filter((x) => x !== sid)
      : [...STATE.midStructs, sid];
    renderSimulator();
  });

  // 政策选择：同一分类单选互斥，再点当前项取消
  $("#policyList")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-policy-opt]");
    if (!btn) return;
    const catId = btn.dataset.policyCat;
    const optId = btn.dataset.policyOpt;
    if (STATE.policies[catId] === optId) {
      delete STATE.policies[catId];
    } else {
      STATE.policies[catId] = optId;
    }
    renderSimulator();
  });

  // 信条档位切换：按意识形态力量等级同步刷新列表、详情、已选速览与结算
  $("#tenetTierGroup")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-ttenet]");
    if (!btn) return;
    STATE.tenetTier = Math.min(3, Math.max(1, Number(btn.dataset.ttenet) || 3));
    document.querySelectorAll("#tenetTierGroup .seg-btn").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.ttenet) === STATE.tenetTier);
    });
    renderTenetList();
    renderSelectedTenetDetails();
    renderSelectedChips();
    refreshSummaryOnly();
  });

  // 传统树点击
  $("#tradList")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-trad]");
    if (!btn) return;
    const tid = btn.dataset.trad;
    if (STATE.traditions.includes(tid)) {
      STATE.traditions = STATE.traditions.filter((x) => x !== tid);
    } else {
      if (STATE.traditions.length >= 7) {
        showToast("最多只能选择 7 棵传统树");
        return;
      }
      STATE.traditions.push(tid);
    }
    renderSimulator();
  });

  // 飞升天赋点击
  $("#perkList")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-perk]");
    if (!btn) return;
    const pid = btn.dataset.perk;
    if (STATE.ascensionPerks.includes(pid)) {
      STATE.ascensionPerks = STATE.ascensionPerks.filter((x) => x !== pid);
    } else {
      if (STATE.ascensionPerks.length >= 8) {
        showToast("最多只能选择 8 个飞升天赋");
        return;
      }
      STATE.ascensionPerks.push(pid);
    }
    renderSimulator();
  });

  // 点击飞升槽位条中的已填槽位快速移除
  $("#perkSlotsBar")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-remove-perk]");
    if (!btn) return;
    const pid = btn.dataset.removePerk;
    STATE.ascensionPerks = STATE.ascensionPerks.filter((x) => x !== pid);
    renderSimulator();
  });

  // 搜索与开关
  $("#originSearch").addEventListener("input", debouncedOriginList);
  $("#civicSearch").addEventListener("input", debouncedCivicList);
  $("#tenetSearch")?.addEventListener("input", debouncedTenetList);
  $("#policySearch")?.addEventListener("input", debouncedPolicyList);
  $("#resolutionSearch")?.addEventListener("input", debouncedResolutionList);
  $("#midStructSearch")?.addEventListener("input", debouncedMidStructList);
  $("#shipCompSearch")?.addEventListener("input", debouncedShipComp);
  $("#shipCompSystemTabs")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-compsys]");
    if (!btn) return;
    STATE.shipCompSystem = btn.dataset.compsys;
    STATE.shipCompExpanded = false;
    renderShipComponentGuide();
  });
  $("#shipCompCatTabs")?.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-compcat]");
    if (!btn || btn.disabled) return;
    STATE.shipCompCat = btn.dataset.compcat;
    STATE.shipCompExpanded = false;
    renderShipComponentGuide();
  });
  $("#shipCompMore")?.addEventListener("click", () => {
    STATE.shipCompExpanded = !STATE.shipCompExpanded;
    renderShipComponentGuide();
  });
  $("#optOnlyValidTenets")?.addEventListener("change", (e) => {
    STATE.onlyValidTenets = e.target.checked;
    renderTenetList();
  });
  $("#tradSearch")?.addEventListener("input", debouncedTradList);
  $("#perkSearch")?.addEventListener("input", debouncedPerkList);
  $("#optThirdSlot").addEventListener("change", (e) => {
    STATE.thirdSlot = e.target.checked;
    renderSimulator();
  });
  $("#optShowAbsolute").addEventListener("change", (e) => {
    STATE.showAbsolute = e.target.checked;
    renderSimulator();
  });
  $("#optOnlyValidCivics").addEventListener("change", (e) => {
    STATE.onlyValidCivics = e.target.checked;
    renderSimulator();
  });
  $("#optOnlyValidTrads")?.addEventListener("change", (e) => {
    STATE.onlyValidTrads = e.target.checked;
    renderSimulator();
  });
  $("#optOnlyValidPerks")?.addEventListener("change", (e) => {
    STATE.onlyValidPerks = e.target.checked;
    renderSimulator();
  });
  $("#optAscensionTheory")?.addEventListener("change", (e) => {
    STATE.ascensionTheory = e.target.checked;
    renderSimulator();
  });
  $("#councilorLevel").addEventListener("input", (e) => {
    STATE.councilorLevel = Number(e.target.value);
    $("#councilorLevelVal").textContent = STATE.councilorLevel;
    debouncedSummary();
  });

  // 环境叠加
  $("#envCitadel").addEventListener("change", (e) => {
    STATE.env.citadel = e.target.checked;
    refreshSummaryOnly();
  });
  $("#envRingworld").addEventListener("change", (e) => {
    STATE.env.ringworld = e.target.checked;
    refreshSummaryOnly();
  });
  $("#envSaints").addEventListener("change", (e) => {
    STATE.env.saints = e.target.checked;
    refreshSummaryOnly();
  });
  $("#envMemorialLevel").addEventListener("change", (e) => {
    STATE.env.memorialLevel = Number(e.target.value);
    refreshSummaryOnly();
  });

  // 重置与复制（桌面顶栏 + 移动端导出页共用）
  const doReset = () => {
    expandedChoices.clear();
    $("#buildTemplatesGrid").replaceChildren?.();
    $("#selectedChips").classList.remove("show-all");
    $("#toggleChips").setAttribute("aria-expanded", "false");
    $("#toggleChips").textContent = "全部";
    // 丢弃挂起的防抖任务，避免重置后旧定时器触发多余渲染
    allDebounced.forEach((fn) => fn.cancel());
    debouncedSummary.cancel();
    // 保留当前导航位置，业务状态与首次启动共用同一份默认值。
    const { activeView, activePhase, activeStep } = STATE;
    Object.assign(STATE, createDefaultState(), { activeView, activePhase, activeStep });
    ["#traitSearch", "#secondaryTraitSearch", "#originSearch", "#civicSearch", "#tenetSearch", "#policySearch", "#resolutionSearch", "#midStructSearch", "#shipCompSearch", "#tradSearch", "#perkSearch", "#categorySearch", "#codexSearch"].forEach((sel) => {
      const el = $(sel);
      if (el) el.value = "";
    });
    if (location.hash.startsWith("#build=")) {
      history.replaceState(null, "", location.pathname + (location.search || ""));
    }
    syncEnvInputs();
    if (STATE.activeView === "setup" && STATE.activeStep !== "species") {
      switchStep("species");
    } else {
      renderSimulator(); // 只重建当前可见区块 + 全局结算
    }
    // 非当前视图延后到激活时渲染，避免重置时全站重建
    codexCatsSig = null;
    if (STATE.activeView === "codex") openCodexCategory();
    if (STATE.activeView === "ships") openShipyard();
    showToast("已重置构筑");
  };
  const doCopyConsole = async () => {
    try {
      await navigator.clipboard.writeText(buildConsoleScript());
      showToast("已复制控制台测试指令！可直接粘贴到游戏控制台");
    } catch {
      showToast("复制失败，请检查浏览器剪贴板权限");
    }
  };
  const doShareUrl = async () => {
    const hash = encodeShareHash();
    const url = location.origin + location.pathname + hash;
    history.replaceState(null, "", hash);
    try {
      await navigator.clipboard.writeText(url);
      showToast("已复制当前构筑分享链接");
    } catch {
      showToast("链接已更新到地址栏");
    }
  };

  // 原位二次确认，失焦、Esc 或超时均取消，避免原生弹窗阻塞操作。
  for (const btn of [$("#presetReset"), $("#btnResetTop")]) {
    if (!btn) continue;
    const label = btn.textContent;
    let timer = null;
    const cancel = () => {
      clearTimeout(timer);
      timer = null;
      btn.textContent = label;
    };
    btn.addEventListener("blur", cancel);
    btn.addEventListener("keydown", (ev) => { if (ev.key === "Escape") cancel(); });
    btn.addEventListener("click", () => {
      if (timer !== null) {
        cancel();
        doReset();
        return;
      }
      btn.focus({ preventScroll: true });
      btn.textContent = "确认重置";
      timer = setTimeout(cancel, 5000);
    });
  }
  $("#btnCopyConsoleTop")?.addEventListener("click", doCopyConsole);
  $("#btnCopyConsole")?.addEventListener("click", doCopyConsole);
  $("#btnShareUrl")?.addEventListener("click", doShareUrl);
  $("#btnShareUrlTop")?.addEventListener("click", doShareUrl);

  // 百科事件
  $("#codexCats").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-cat]");
    if (!btn) return;
    STATE.codexCat = btn.dataset.cat;
    STATE.codexLimit = 60;
    openCodexCategory();
  });
  $("#categorySearch").addEventListener("input", filterCodexCategories);
  $("#codexSearch").addEventListener("input", debouncedCodex);
  $("#codexLoadMore").addEventListener("click", () => {
    STATE.codexLimit += 60;
    renderCodex();
  });
}

function syncSpeciesShipInputs() {
  document.querySelectorAll("#shipGroup .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.ship === STATE.shipCategory);
  });
  if ($("#optAdvTraits")) $("#optAdvTraits").checked = STATE.showAdvTraits;
  if ($("#optOnlyValidTraits")) $("#optOnlyValidTraits").checked = STATE.onlyValidTraits;
  document.querySelectorAll("#traitFilterGroup .seg-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tfilter === STATE.traitFilter);
  });
}

function syncEnvInputs() {
  syncSpeciesShipInputs();
  syncCollapsibleCards();
  $("#optThirdSlot").checked = STATE.thirdSlot;
  if ($("#optShowAbsolute")) $("#optShowAbsolute").checked = STATE.showAbsolute;
  if ($("#optOnlyValidCivics")) $("#optOnlyValidCivics").checked = STATE.onlyValidCivics;
  if ($("#optOnlyValidTenets")) $("#optOnlyValidTenets").checked = STATE.onlyValidTenets;
  document.querySelectorAll("#tenetTierGroup .seg-btn").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.ttenet) === STATE.tenetTier);
  });
  if ($("#optOnlyValidTrads")) $("#optOnlyValidTrads").checked = STATE.onlyValidTrads;
  if ($("#optOnlyValidPerks")) $("#optOnlyValidPerks").checked = STATE.onlyValidPerks;
  if ($("#optAscensionTheory")) $("#optAscensionTheory").checked = STATE.ascensionTheory;
  if ($("#councilorLevel")) $("#councilorLevel").value = String(STATE.councilorLevel);
  if ($("#councilorLevelVal")) $("#councilorLevelVal").textContent = String(STATE.councilorLevel);
  $("#envCitadel").checked = STATE.env.citadel;
  $("#envRingworld").checked = STATE.env.ringworld;
  $("#envSaints").checked = STATE.env.saints;
  $("#envMemorialLevel").value = String(STATE.env.memorialLevel);
}

// 分级加载：首屏仅等待构筑器与校验器必需的数据集，其余按视图/分类懒加载 + 空闲预取。
// 全部 JSON 仍由 extract_stellaris.py 生成，此处只调整加载时机，不改数据事实源。
const CORE_FILES = [
  "meta", "authorities", "ethics", "origins", "civics", "councilors", "edicts",
  "ascension_perks", "traditions", "tenets",
  "species_classes", "species_traits", "ships", "policies", "resolutions",
  "megastructures", "starbase_buildings", "starbase_modules", "relics",
  "planet_classes",
];
const SHIP_FILES = ["component_sets", "section_templates"];
const CODEX_ONLY_FILES = [
  "technologies", "buildings",
  "zones", "menace_perks", "strategic_resources", "pop_jobs", "patrons",
  "districts", "leader_classes", "leader_tiers", "pop_faction_types",
  "planet_modifiers", "static_modifiers", "war_goals", "terraform",
  "star_classes", "deposits", "federation_types", "federation_laws",
  "galactic_focuses", "espionage_operations", "armies", "opinion_modifiers",
  "situations", "agreement_terms", "economic_categories", "ship_sizes",
  "specimens", "anomalies", "decisions", "colony_types", "federation_perks",
  "resolution_categories", "espionage_assets", "starbase_types",
  "crisis_levels", "game_concepts", "archaeological_site_types",
  "specialist_subject_perks", "agreement_presets",
  "astral_actions",
  "artifact_actions",
  "tradition_categories",
  "federation_law_categories",
  "system_types",
  "megastructure_overclock_types",
  "intel_categories",
  "species_names",
  "agreement_term_values",
  "scripted_actions",
  "colony_automation_categories",
  "ascension_perk_categories",
  "espionage_operation_categories",
  "intel_levels",
  "map_modes",
  "megastructure_modules",
  "notification_modifiers",
  "policy_categories",
  "precursor_civilizations",
  "resolution_groups",
  "sector_focuses",
  "sector_types",
  "ship_categories",
  "specialist_subject_types",
  "species_archetypes",
  "storm_types",
  "tradable_actions",
  "country_types",
  "diplomatic_actions",
  "mutations",
  "personalities",
  "bypass",
  "fallen_empires",
  "game_rules",
  "astral_rifts",
  "agreement_resources",
  "pop_categories",
  "council_agendas",
];
const ALL_DATA_FILES = [...CORE_FILES, ...SHIP_FILES, ...CODEX_ONLY_FILES];
const loadedFiles = new Set();
const pendingFiles = new Map();
let prefetchScheduled = false;
let coreReadyPromise = null;

const ASSET_VER = window.__assetVer || "20261226c";

// 兼容仍在缓存中的旧版页面。
const fetchDataset = window.__fetchDataset || (async (file) => {
  const response = await fetch(`./data/${file}.json?v=${ASSET_VER}`);
  if (!response.ok) throw new Error(`${file}.json 加载失败（HTTP ${response.status}）`);
  return response.json();
});

async function ensureData(files) {
  // 懒加载的文本清洗依赖 CORE 中的名称索引，必须先等首屏数据就绪
  if (coreReadyPromise) await coreReadyPromise;
  const todo = files.filter((f) => !loadedFiles.has(f) && ALL_DATA_FILES.includes(f));
  if (!todo.length) return false;
  await Promise.all(todo.map(async (f) => {
    if (!pendingFiles.has(f)) {
      pendingFiles.set(f, fetchDataset(f)
        .then((json) => {
          DB[f] = json;
          normalizeDataset(json);
          loadedFiles.add(f);
          getNameIndex();
        })
        .finally(() => pendingFiles.delete(f)));
    }
    return pendingFiles.get(f);
  }));
  return true;
}

function isDataReady(cat) {
  return loadedFiles.has(cat) || (!CODEX_ONLY_FILES.includes(cat) && !SHIP_FILES.includes(cat));
}

// 空闲时分批预取剩余数据集：每批之后让出主线程，避免影响构筑交互的 INP
function scheduleBackgroundPrefetch() {
  const connection = navigator.connection;
  if (prefetchScheduled || connection?.saveData || ["slow-2g", "2g"].includes(connection?.effectiveType)) return;
  prefetchScheduled = true;
  const queue = [...SHIP_FILES, ...CODEX_ONLY_FILES];
  const run = async () => {
    const BATCH = 3;
    for (let i = 0; i < queue.length; i += BATCH) {
      try {
        await ensureData(queue.slice(i, i + BATCH));
      } catch (err) {
        console.warn(err);
      }
      // 可见页已订阅对应请求，无关批次无需重绘。
      await new Promise((r) => setTimeout(r, 0));
    }
  };
  const idle = typeof requestIdleCallback === "function" ? requestIdleCallback : (cb) => setTimeout(cb, 250);
  idle(() => run(), { timeout: 2000 });
}

async function loadAllData() {
  // 复用 index.html <head> 预取的 Promise；列表不一致或缺失时回退普通加载
  const inlineFiles = window.__coreFiles;
  const inlineOk = Array.isArray(inlineFiles) && inlineFiles.length === CORE_FILES.length &&
    inlineFiles.every((f, i) => f === CORE_FILES[i]);
  const results = inlineOk && window.__coreDataPromise
    ? await window.__coreDataPromise
    : await Promise.all(CORE_FILES.map(fetchDataset));
  CORE_FILES.forEach((f, idx) => {
    DB[f] = results[idx];
    loadedFiles.add(f);
  });
  normalizeDBTexts();
  // 从分享链接还原 speciesClass 时同步修正 prototype archetype
  const sc = getSpeciesClassObj();
  if (sc) STATE.species = sc.archetype;
  const sc2 = getSecondaryClassObj();
  if (sc2) STATE.secondary.archetype = sc2.archetype;
  $("#versionBadge").textContent = `数据源：${DB.meta.version} · 提取于 ${DB.meta.extractedAt}`;
  // 基准声明的版本号跟随真实数据，避免游戏更新后声明与数据漂移（纯展示，不参与评分）
  const bv = $("#baselineVersion");
  if (bv) bv.textContent = DB.meta.version;
}

async function init() {
  try {
    const theme = localStorage.getItem("stellaris_codex_theme");
    if (theme === "light" || theme === "dark") document.documentElement.setAttribute("data-theme", theme);
  } catch {
    // 隐私模式下仍可使用默认主题。
  }
  updateThemeIcon();
  tryLoadFromHash();
  coreReadyPromise = loadAllData();
  await coreReadyPromise;
  bindEvents();
  syncEnvInputs();
  renderSimulator();
  scheduleBackgroundPrefetch();
}

init().catch((err) => {
  console.error(err);
  const notice = document.createElement("div");
  notice.className = "card";
  notice.setAttribute("role", "alert");
  if (location.protocol === "file:") {
    notice.textContent = "请在项目根目录运行 python -m http.server 8765 --directory web，然后打开 http://localhost:8765/";
  } else {
    notice.textContent = "构筑器启动失败：" + err.message + " ";
    const retry = document.createElement("button");
    retry.className = "btn btn-sm";
    retry.type = "button";
    retry.textContent = "重新加载";
    retry.onclick = () => location.reload();
    notice.append(retry);
  }
  document.querySelector(".topbar").after(notice);
  $("#versionBadge").textContent = "启动失败";
});
