"use strict";
// 单独运行 node tests/m3.cjs。所有场景使用同一版 M1 输出，不读游戏目录。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const C = require("../web/engine/combat.js");
const A = require("../web/engine/tech_advisor.js");
const data = {
  ships:require("../web/data/ships.json"), component_sets:require("../web/data/component_sets.json"),
  section_templates:require("../web/data/section_templates.json"), gameplay_defines:require("../web/data/gameplay_defines.json"),
  technologies:require("../web/data/technologies.json")
};
const {buildShipDesign:build, simulateBattle:battle, runMonteCarloCombat:mc,
  evaluateWeaponLoadout:evaluate, evaluateHit:hit, TARGET_PROFILES:profiles} = C;
const {computeTechDrawWeights:weights, analyzeTechTarget:analyze} = A;
const repeat = (id, n) => Array(n).fill(id);
const close = (x, y, eps = 1e-8) => assert.ok(Math.abs(x - y) < eps, x + " ≠ " + y);
const percent = x => (100 * x).toFixed(1) + "%";
const log = (...args) => console.log("PASS", ...args);
const seed = 462;
function finite(value, label = "result") {
  if (typeof value === "number") assert.ok(Number.isFinite(value), label + " = " + value);
  else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) finite(v, label + "." + key);
  }
}

function dataContracts() {
  const browser = vm.createContext({});
  for (const key of ["combat", "tech_advisor"]) {
    vm.runInContext(fs.readFileSync(require.resolve("../web/engine/" + key + ".js"), "utf8"), browser);
  }
  const cloned = browser.StellarisCombat.createCombatEngine(data);
  assert.equal(cloned.buildShipDesign({hull:"cruiser"}).hull, 2400);
  assert.equal(browser.StellarisTechAdvisor.createTechAdvisor(data).getDrawablePool({}).length, A.getDrawablePool({}).length);
  const {hulls, weapons, strikeCrafts, mutationStrikeCrafts} = data.ships;
  const weaponsById = new Map([...weapons, ...strikeCrafts, ...mutationStrikeCrafts].map(w => [w.id, w]));
  const parts = new Map(data.component_sets.flatMap(s => s.variants || []).map(p => [p.key, p]));
  const behaviors = data.gameplay_defines.ship_behaviors.behaviors;
  const keys = ["ai_early_corvettes", "mid_cruiser_mix", "great_khan", "gray_tempest", "fallen_empire_hardened",
    "crisis_prethoryn", "crisis_unbidden", "crisis_contingency", "crisis_cetana"];
  assert.deepEqual(Object.keys(profiles).sort(), keys.sort());
  for (const id of keys) {
    for (const spec of profiles[id].fleet) {
      assert.ok(hulls.some(h => h.id === spec.hull));
      assert.ok(spec.weapons.every(w => weaponsById.has(w) && parts.has(w)));
      assert.ok(spec.sections.every(key => data.section_templates.some(b => b.id === key && b.ship_size === spec.hull)));
      assert.ok(parts.get(spec.computer).types.includes("combat_computer"));
      assert.ok(parts.get(spec.thruster).types.includes("thruster"));
      assert.ok(spec.defenses.every(k => parts.has(k)));
      const d = build(spec);
      finite(d);
      assert.equal(d.behavior, behaviors[parts.get(spec.computer).ship_behavior]);
      if (id === "crisis_prethoryn") assert.equal(d.shield, 0);
      if (id === "crisis_unbidden") assert.equal(d.armor, 0);
    }
    finite(battle("ai_early_corvettes", id, {maxDays:45, seed}));
  }
  for (const behavior of Object.keys(behaviors)) assert.equal(build({hull:"corvette", behavior}).behaviorId, behavior);
  for (const id of weaponsById.keys()) finite(build({hull:"cruiser", weapons:[id]}));
  assert.throws(() => build({hull:"cruiser", weapons:["unknown_weapon"]}), RangeError);
  assert.throws(() => build({hull:"corvette", sections:["CORVETTE_MID_S3"], weapons:["ARC_EMITTER_2"]}), RangeError);
  assert.throws(() => battle("mid_cruiser_mix", "gray_tempest", {dt:0}), RangeError);

  const bio = build({hull:"mauler_stage_1", sections:["MAULER_STAGE_1_swarm"], defenses:repeat("SMALL_BIO_ARMOR_5", 2),
    weapons:["MANDIBLE_1", "SMALL_BIO_PLASMA_1"], computer:"BIO_COMBAT_COMPUTER_TORPEDO_BASIC", thruster:"BIO_SHIP_THRUSTER_2"});
  assert.deepEqual([bio.hull, bio.armor, bio.cost.food, bio.cost.alloys], [342, 416, 51, 135]);
  assert.deepEqual(bio.armorRepairs, [{below:0.5, repair:0.26}, {below:0.5, repair:0.26}]);
  assert.deepEqual(bio.range, {min:10, max:20, median:15});
  const test = build({hull:"cruiser", sections:profiles.mid_cruiser_mix.fleet[0].sections,
    weapons:["MEDIUM_DISRUPTOR_3"], defenses:["MEDIUM_SHIELD_5", "MEDIUM_ARMOR_5", "MEDIUM_CRYSTAL_ARMOR_2"],
    auxiliaries:["SHIELD_HARDENER_2", "ARMOR_HARDENER_1"], computer:"COMBAT_COMPUTER_ARTILLERY_ADVANCED",
    thruster:"CRUISER_SHIP_THRUSTER_5", empireModifiers:{ship_shield_mult:0.5, ship_evasion_add:100},
    admiralModifiers:{ship_armor_mult:0.25, ship_fire_rate_mult:0.1}});
  assert.deepEqual([test.hull, test.shield, test.armor, test.evasion], [2700, 1170, 975, 0.9]);
  close(test.speed, 120 * 2.25 * 0.045);
  close(test.weapons[0].cycle, 3.4 / 1.2);
  close(test.shieldHardening, 0.29);
  close(test.armorHardening, 0.19);
  close(test.range.max, 44);
  assert.equal(test.cost.alloys, 720 + 88 + 45 + 68 + 30 + 10 + 10 + 48);
  const clamped = build({hull:"cruiser", modifiers:{ship_shield_hardening_add:2, ship_armor_hardening_add:-1}});
  assert.deepEqual([clamped.shieldHardening, clamped.armorHardening], [1, 0]);
  log("9 组标靶、14 套行为、" + weaponsById.size + " 个武器与舰载机、浏览器注入与生物舰结算");
}

function damageAndInterception() {
  const gun = id => build({hull:"battleship", weapons:[id]}).weapons[0];
  const layers = {hull:"cruiser", modifiers:{ship_shield_add:100, ship_armor_add:100}};
  const arc = hit(gun("ARC_EMITTER_2"), layers, 100);
  assert.deepEqual([arc.shield, arc.armor, arc.hull], [0, 0, 100]);
  const missile = hit(gun("MISSILE_5"), layers, 150);
  assert.deepEqual([missile.shield, missile.armor, missile.hull], [0, 100, 50]);
  const partial = hit(gun("SMALL_DISRUPTOR_3"), layers, 100);
  close(partial.shield, 37.5);
  close(partial.armor, 21);
  close(partial.hull, 49);
  const over = hit(gun("SMALL_GAMMA_LASER"), layers, 300);
  close(over.shield, 100);
  close(over.armor, 100);
  close(over.hull, (300 - 100 / 0.5 - 100 / 1.5) * 1.25);
  close(hit(gun("MEDIUM_GAMMA_LASER"), {hull:"corvette"}).hitChance, 0.6);

  for (const id of ["TORPEDO_3", "ENERGY_TORPEDO_2"]) {
    const w = gun(id);
    const small = hit(w, {hull:"corvette"}, 20), large = hit(w, {hull:"titan"}, 20);
    assert.ok(large.hull > small.hull * 5);
    assert.equal(large.scale, 1 + w.sizeDamageFactor * 80);
    assert.equal(hit({...w, sizeDamageFactor:5}, {hull:"titan"}, 1).scale, 100);
  }
  const neutron = {hull:"cruiser", weapons:["ENERGY_TORPEDO_2"], behavior:"platform"};
  assert.equal(battle(neutron, layers, {initialDistance:20, maxDays:30}).ours.damage, 0);
  assert.ok(battle(neutron, layers, {initialDistance:100, maxDays:30}).ours.damage > 0);

  const defender = {hull:"destroyer", sections:["DESTROYER_BOW_S3", "DESTROYER_STERN_PD2"],
    behavior:"platform", defenses:repeat("SMALL_SHIELD_3", 6)};
  const craft = data.ships.strikeCrafts.find(w => w.id === "STRIKE_CRAFT_HANGAR_3");
  assert.deepEqual(evaluate(craft, defender), evaluate(craft.id, defender));
  assert.equal(Object.keys(evaluate(craft, defender).slots).length, 1);
  for (const id of ["MISSILE_5", "STRIKE_CRAFT_HANGAR_3"]) {
    const attacker = {hull:"cruiser", weapons:repeat(id, 2), behavior:"artillery"};
    const opts = {runs:24, maxDays:60, initialDistance:90, seed};
    const bare = mc(attacker, defender, opts);
    const screen = mc(attacker, {...defender, weapons:repeat(id === "MISSILE_5" ? "POINT_DEFENCE_3" : "FLAK_BATTERY_3", 3)}, opts);
    assert.ok(screen.enemy.interceptions > 0 && bare.enemy.interceptions === 0);
    if (id === "MISSILE_5") assert.ok(screen.ours.damage < bare.ours.damage * 0.25);
    else assert.ok(screen.days > bare.days);
    finite(screen);
  }
  log("命中、逐层溢出、部分穿透、鱼雷体型倍伤、最小射程与实时点防");
}

function fleetCombat() {
  // X 槽同级实测。使用相同额外盾甲，避免高阶防御件自带的硬化干扰零硬化基线。
  const duel = (weapon, hard = 0) => ({hull:"battleship",
    sections:["BATTLESHIP_BOW_M2S4", "BATTLESHIP_MID_L3", "BATTLESHIP_STERN_L1"], weapons:[weapon],
    modifiers:{ship_shield_add:12000, ship_armor_add:12000, ship_shield_hardening_add:hard, ship_armor_hardening_add:hard}});
  const arc = duel("ARC_EMITTER_2"), driver = duel("MASS_ACCELERATOR_2"), lance = duel("ENERGY_LANCE_2");
  const hardened = duel("MASS_ACCELERATOR_2", 0.82);
  const opts = {seed, maxDays:750};
  const normal = mc(arc, driver, opts), hard = mc(arc, hardened, opts), kinetic = mc(driver, hardened, opts);
  assert.equal(normal.runs, 100);
  assert.ok(normal.winRate > 0.9 && hard.winRate < 0.15 && kinetic.winRate > hard.winRate + 0.3);
  assert.ok(hard.alloyLossRatio < kinetic.alloyLossRatio * 0.2 && hard.diagnostics.some(t => t.includes("硬化")));
  assert.equal(normal.alloyLossRatio, null);
  assert.equal(normal.ours.alloysLost, 0);
  close(kinetic.ours.alloysLost, kinetic.ours.destroyed * build(driver).cost.alloys);
  const quick = evaluate(arc, driver, opts);
  assert.ok(quick.ttk > 0 && quick.ttk * 3 < evaluate(driver, driver, opts).ttk && quick.ttk * 3 < evaluate(lance, driver, opts).ttk);
  assert.ok(evaluate(arc, hardened, opts).ttk > evaluate(driver, hardened, opts).ttk);
  const first = Object.values(quick.slots)[0];
  close(first.contribution, 1);
  close(first.effectiveTTK, quick.ttk);
  finite([normal, hard, kinetic, quick]);
  log("聚能电弧对等盾甲胜率", percent(normal.winRate), "加 82% 双硬化后", percent(hard.winRate), "同槽动能", percent(kinetic.winRate));

  const short = {hull:"corvette", sections:["CORVETTE_MID_S3"], weapons:repeat("SMALL_AUTOCANNON_3", 3),
    defenses:repeat("SMALL_ARMOR_4", 3), computer:"COMBAT_COMPUTER_SWARM_ADVANCED", thruster:"SHIP_THRUSTER_2"};
  const missiles = {...profiles.mid_cruiser_mix.fleet[0], weapons:repeat("SWARMER_MISSILE_2", 6),
    thruster:"CRUISER_SHIP_THRUSTER_5", computer:"COMBAT_COMPUTER_ARTILLERY_ADVANCED"};
  const pack = {design:short, count:10};
  const kited = mc(missiles, pack, {runs:48, seed});
  const line = mc({...missiles, computer:"COMBAT_COMPUTER_LINE_ADVANCED"}, pack, {runs:48, seed});
  const slow = mc({...missiles, thruster:"CRUISER_SHIP_THRUSTER_1"}, pack, {runs:12, seed});
  assert.ok(kited.enemy.inRangeFraction < 0.05 && line.enemy.inRangeFraction > 0.5 && slow.enemy.inRangeFraction > 0.25);
  assert.ok(kited.ours.alloysLost < line.ours.alloysLost * 0.2 && kited.enemy.damage < line.enemy.damage * 0.1);
  assert.ok(kited.diagnostics.some(t => t.includes("成功风筝")));
  assert.deepEqual(mc(missiles, pack, {runs:3, seed}), mc(missiles, pack, {runs:3, seed}));
  log("高速炮击与线列接战，敌在射程内舰时占比", percent(kited.enemy.inRangeFraction), percent(line.enemy.inRangeFraction),
    "我方平均损失合金", kited.ours.alloysLost, line.ours.alloysLost.toFixed(1));

  // 将裂解器期望日伤校准为与电弧相同，保留源码单发区间，目标无盾甲且无闪避。
  const dps = w => (w.damageMin + w.damageMax) / 2 / w.cycle;
  const fast = {hull:"corvette", weapons:["SMALL_DISRUPTOR_3"]};
  const rawDps = dps(build(arc).weapons[0]);
  fast.modifiers = {ship_fire_rate_mult:rawDps / dps(build(fast).weapons[0]) - 1};
  close(dps(build(fast).weapons[0]), rawDps);
  const victim = {hull:"corvette", modifiers:{ship_evasion_add:-60}};
  const trial = {dt:0.1, runs:300, initialDistance:20, seed};
  const alpha = mc(arc, victim, trial), frequent = mc(fast, victim, trial);
  assert.ok(alpha.killConfirmationRate > frequent.killConfirmationRate + 0.15);
  assert.ok(alpha.escapeRate < frequent.escapeRate / 3 && frequent.enemy.disengageRolls > 5);
  assert.equal(mc(fast, victim, {...trial, disengagement:false}).escapeRate, 0);
  assert.ok(mc(fast, victim, {...trial, friendlyTerritory:"enemy"}).escapeRate > frequent.escapeRate);
  close(frequent.killConfirmationRate + frequent.escapeRate, 1);
  log("同日伤电弧与裂解器击毁确认率", percent(alpha.killConfirmationRate), percent(frequent.killConfirmationRate));

  const six = {design:short, count:6}, twelve = {design:short, count:12};
  const even = mc(six, six, {runs:64, seed}), more = mc(twelve, six, {runs:64, seed});
  const attrition = r => r.ours.destroyed / r.ours.initial;
  assert.ok(more.winRate > 0.95 && attrition(more) < attrition(even) / 3);
  close(more.ours.active + more.ours.escaped + more.ours.destroyed, 12);
  assert.ok(more.enemy.damage < even.enemy.damage / 2);
  log("6 对 6 与 12 对 6 单舰损失率", percent(attrition(even)), percent(attrition(more)));
}

function counters() {
  const swarm = C.recommendCounterDesign("crisis_prethoryn", {seed});
  const unbidden = C.recommendCounterDesign("crisis_unbidden", {seed});
  const a = swarm.design.weapons[0], b = unbidden.design.weapons[0];
  assert.notEqual(a.id, b.id);
  assert.ok(a.armorDamage > a.shieldDamage || a.armorPenetration > 0);
  assert.ok(b.shieldPenetration > 0 || b.shieldDamage > b.armorDamage);
  for (const result of [swarm, unbidden]) {
    finite(result);
    assert.ok(result.winRate > 0.75 && result.candidates.length >= 6);
    for (const r of result.candidates) {
      assert.ok(r.score <= result.score && r.design.weapons.length === 6);
      assert.deepEqual(build(r.spec), r.design);
    }
  }
  const limited = C.recommendCounterDesign("ai_early_corvettes", {
    unlockedWeapons:["MANDIBLE_1", "MEDIUM_MASS_DRIVER_2", "MEDIUM_GAMMA_LASER"],
    unlockedDefenses:["MEDIUM_SHIELD_1", "MEDIUM_ARMOR_5"],
    researched:["tech_cruisers", "tech_shields_1", "tech_mass_drivers_2", "tech_maulers"],
    seed, runs:2, count:2
  });
  assert.equal(limited.weapon, "MEDIUM_MASS_DRIVER_2");
  assert.deepEqual(limited.design.components, repeat("MEDIUM_SHIELD_1", 8));
  assert.equal(limited.design.computer, null);
  const torp = C.recommendCounterDesign("crisis_prethoryn", {unlockedWeapons:["TORPEDO_3"], runs:2});
  assert.equal(torp.design.weapons.length, 3);
  assert.ok(torp.design.sections.includes("CRUISER_MID_M2S2"));
  const hardened = C.recommendCounterDesign("gray_tempest", {unlockedWeapons:["MEDIUM_GAMMA_LASER"],
    unlockedDefenses:["MEDIUM_SHIELD_5", "SHIELD_HARDENER_2"], runs:2});
  assert.ok(hardened.candidates.some(x => x.design.shieldHardening > 0.8));
  assert.throws(() => C.recommendCounterDesign("gray_tempest", {
    unlockedWeapons:["BIO_STRIKE_CRAFT_HANGAR_3", "FLAGELLA_MARSUPIUM_SMALL"]
  }), RangeError);
  log("同槽反制推荐，虫群", swarm.weapon, percent(swarm.winRate), "高维", unbidden.weapon, percent(unbidden.winRate));
}

function advisor() {
  const unknownCondition = {k:"missing_trigger", op:"=", v:"yes"};
  const gestalt = {k:"is_gestalt", op:"=", v:"yes"};
  assert.equal(A.evaluateCondition({k:"NOT", v:[unknownCondition]}), "unknown");
  assert.equal(A.evaluateCondition({k:"NOR", v:[gestalt, unknownCondition]}), "unknown");
  assert.equal(A.evaluateCondition({k:"NOR", v:[gestalt, unknownCondition]}, {gestalt:true}), "false");
  assert.equal(A.evaluateCondition({k:"NOR", v:[gestalt]}), "true");
  const tier2 = ["tech_destroyers", "tech_ship_armor_3", "tech_thrusters_2", "tech_starbase_3", "tech_mining_2", "tech_engineering_2"];
  const ctx = Object.freeze({year:2210, researched:Object.freeze(tier2)});
  const first = analyze("tech_cruisers", ctx);
  const later = analyze("tech_cruisers", {...ctx, year:2225});
  assert.equal(first.effectiveWeight, 6.5);
  assert.equal(later.effectiveWeight, 65);
  assert.equal(analyze("tech_cruisers", {...ctx, year:2220}).weight, 6.5);
  assert.ok(first.probability < later.probability && first.diagnostics.some(m => m.includes("年份惩罚 ×0.1")));
  assert.ok(!later.diagnostics.some(m => m.includes("年份惩罚")));
  const insufficient = analyze("tech_cruisers", {researched:[...tier2.slice(0, 5), "tech_cold_fusion_power"], year:2225});
  assert.equal(insufficient.tierGate.shortfall, 1);
  assert.equal(insufficient.effectiveWeight, 0);
  assert.equal(insufficient.probability, 0);
  const withNeighbor = analyze("tech_cruisers", {...ctx, neighbors:[{researched:["tech_cruisers"]}], traditions:["tr_supremacy_adopt"]});
  close(withNeighbor.effectiveWeight, first.effectiveWeight * 10 * 1.25);
  assert.equal(analyze("tech_cruisers", {...ctx, shipCategory:"bio_ship"}).visible, false);

  const results = weights(ctx);
  assert.equal(results.rows.length, 682);
  assert.equal(results.byId.tech_corvettes.researched, true);
  assert.equal(results.byId.tech_corvettes.drawable, false);
  assert.equal(results.byId.tech_maulers.researched, false);
  assert.deepEqual(A.getDrawablePool(ctx), results.pool);
  for (const area of ["engineering", "physics", "society"]) {
    assert.ok(results.byArea[area].length > 0);
    close(results.byArea[area].reduce((s, r) => s + r.probability, 0), 1);
    for (const row of results.byArea[area]) close(row.probability, row.effectiveWeight / results.totals[area]);
  }
  assert.equal(weights({authority:"auth_hive_mind"}).byId.tech_galactic_markets.visible, false);
  assert.equal(weights({authority:"auth_machine_intelligence"}).byId.tech_genome_mapping.visible, false);
  assert.equal(weights({authority:"auth_machine_intelligence", civics:["civic_machine_assimilator"]}).byId.tech_genome_mapping.visible, true);
  const unknown = results.byId.tech_galactic_archivism;
  assert.ok(unknown.visible === null && unknown.unknownRules.some(r => r.factor_expression === "trigger:acquired_specimen_count"));
  assert.equal(unknown.weight, unknown.baseWeight);
  const resolved = weights({expressions:{"trigger:acquired_specimen_count":3}}).byId.tech_galactic_archivism;
  assert.equal(resolved.weight, resolved.baseWeight * 3);
  finite(results);
  log("科技池 682 项，巡洋舰 2210 与 2225 年权重", first.weight, later.weight, "单槽概率", percent(first.probability), percent(later.probability));

  const mega = analyze("tech_mega_engineering");
  assert.equal(mega.weight, 5);
  assert.deepEqual(mega.orBranches.filter(b => b.forTech === mega.id).map(b => b.options),
    [["tech_starbase_5", "tech_arkship_tier_3"], ["tech_battleships", "tech_stingers"]]);
  for (const id of ["tech_zero_point_power", "tech_starbase_5", "tech_battleships", "tech_cruisers", "tech_destroyers"]) {
    assert.ok(mega.prerequisiteChain.includes(id));
  }
  assert.ok(mega.boostActions.some(s => s.includes("3座星垒") && s.includes("×1.5")));
  assert.ok(mega.boostActions.some(s => s.includes("擎天堡")) && mega.boostActions.some(s => s.includes("策展人")));
  assert.ok(!mega.boostActions.some(s => s.includes("虚空工艺")));
  const facilities = analyze("tech_mega_engineering", {starbaseCounts:{starbase_starhold:3}, councilTraits:["leader_trait_curator"]});
  close(facilities.weight, 5 * 1.5 ** 4);
  assert.ok(!facilities.boostActions.some(s => s.includes("3座星垒") || s.includes("策展人")));
  assert.equal(analyze("tech_mega_engineering", {origin:"origin_shattered_ring"}).weight, 100);
  assert.equal(analyze("tech_mega_engineering", {federation:{perks:["rare_tech_boost"], members:[{researched:["tech_mega_engineering"]}]}}).weight, 10);
  const bio = analyze("tech_mega_engineering", {shipCategory:"bio_ship"});
  assert.ok(bio.path.includes("tech_stingers") && !bio.path.includes("tech_battleships"));
  const mobile = analyze("tech_mega_engineering", {nomadic:true});
  assert.ok(mobile.path.includes("tech_arkship_tier_3") && !mobile.path.includes("tech_starbase_5"));
  const ready = analyze("tech_mega_engineering", {researched:["tech_arkship_tier_3", "tech_zero_point_power", "tech_stingers"]});
  assert.deepEqual(ready.missing, []);
  assert.deepEqual(ready.path, ["tech_mega_engineering"]);
  const line = analyze(["tech_cruisers", "tech_battleships"]);
  assert.deepEqual(line.path, ["tech_destroyers", "tech_cruisers", "tech_battleships"]);
  const starting = weights({}).byId;
  for (const t of data.technologies.filter(t => t.prerequisite_logic)) {
    const a = analyze(t.id);
    assert.equal(a.path.at(-1), t.id);
    assert.equal(new Set(a.path).size, a.path.length);
    for (const n of t.prerequisite_logic.filter(n => n.k === "OR")) {
      assert.ok(a.orBranches.some(b => b.forTech === t.id && b.options.join() === n.v.join()));
      assert.ok(n.v.some(id => a.path.includes(id) || starting[id].researched));
    }
  }
  log("复合前置 19 项、常规与生物及游牧路线、星垒和理事会提权");

  const psi = (ethic, extra = {}) => analyze("tech_psionic_theory", {ethics:["ethic_" + ethic], ...extra});
  const spiritualist = psi("spiritualist"), materialist = psi("materialist");
  const expert = psi("materialist", {scientistTraits:["leader_trait_expertise_psionics_2"]});
  assert.deepEqual([spiritualist.weight, materialist.weight, expert.weight], [32.5, 0, 16.25]);
  assert.equal(psi("fanatic_spiritualist").weight, 65);
  assert.equal(psi("materialist", {psionicPops:true}).weight, 32.5);
  assert.equal(psi("spiritualist", {ascensionPerks:["ap_mind_over_matter"]}).weight, 325);
  assert.ok(materialist.diagnostics.some(m => m.includes("权重归零") && m.includes("灵能专长")));
  assert.equal(analyze("tech_modular_engineering", {scientistTraits:["leader_trait_expertise_voidcraft"]}).weight,
    analyze("tech_modular_engineering").weight * 2);
  log("灵能理论唯心、唯物、唯物加灵能专长权重", spiritualist.weight, materialist.weight, expert.weight);

  for (const [id, empire, expected] of [
    ["tech_cruisers", {ethics:["ethic_materialist"]}, "tech_powered_exoskeletons"],
    ["tech_mega_engineering", {authority:"auth_machine_intelligence"}, "tech_administrative_ai"],
    ["tech_psionic_theory", {ethics:["ethic_spiritualist"]}, "tech_planetary_unification"]
  ]) {
    const options = {...empire, year:2200};
    const route = analyze(id, options);
    const warning = route.pollutionWarnings.find(w => w.id === expected);
    assert.ok(warning && warning.unlocks.length && warning.netWeight > 0 && warning.message.includes("建议暂缓研发"), id);
    assert.ok(A.getDrawablePool(options).some(r => r.id === expected));
    assert.ok(!route.path.includes(expected));
    assert.ok(!analyze(id, {...options, priorityTechs:[expected]}).pollutionWarnings.some(w => w.id === expected));
  }
  log("唯物、机械智能、唯心开局污染预警与优先科技排除");
}

dataContracts();
damageAndInterception();
fleetCombat();
counters();
advisor();
log("M3 专项回归");
