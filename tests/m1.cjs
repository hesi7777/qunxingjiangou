"use strict";
// 由完整回归传入已加载的数据。固定值来自 Corona Borealis v4.6.2 (9281)。
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");

function finite(values, label) {
  for (const [key, value] of Object.entries(values)) {
    assert.ok(Number.isFinite(value), label + "." + key + " = " + value);
  }
}

function checkTech(rows) {
  const tech = Object.fromEntries(rows.map(t => [t.id, t]));
  assert.equal(rows.length, 682);
  assert.equal(rows.filter(t => Number.isFinite(t.weight)).length, 644);
  assert.equal(rows.filter(t => t.start_tech).length, 42);
  assert.equal(rows.filter(t => t.weight_modifiers.length).length, 488);
  assert.equal(rows.filter(t => t.potential?.length).length, 380);
  assert.equal(rows.filter(t => t.feature_flags.length).length, 37);
  assert.equal(rows.filter(t => t.prerequisite_logic).length, 19);
  for (const t of rows) {
    assert.equal(typeof t.start_tech, "boolean", t.id);
    assert.ok((t.start_tech && t.weight === null) || (Number.isFinite(t.weight) && t.weight >= 0), t.id);
    assert.ok(Array.isArray(t.weight_modifiers) && Array.isArray(t.feature_flags), t.id);
    assert.ok(t.feature_flags.every(f => typeof f === "string" && f), t.id);
    assert.ok(t.potential === null || Array.isArray(t.potential), t.id);
    for (const rule of t.weight_modifiers) {
      assert.ok(["modifier", "factor"].includes(rule.kind) && Array.isArray(rule.conditions), t.id);
      if (rule.factor === null) assert.match(rule.factor_expression, /^(value|trigger):\w+$/);
      else assert.ok(Number.isFinite(rule.factor ?? rule.add ?? rule.mult), t.id);
      assert.doesNotMatch(JSON.stringify(rule), /\$TECHNOLOGY\$|@\[|object at 0x/);
    }
  }
  const rules = rows.flatMap(t => t.weight_modifiers);
  assert.equal(rules.length, 1933);
  assert.equal(rules.filter(r => r.factor === null).length, 11);
  for (const [id, weight] of Object.entries({
    tech_cruisers: 65, tech_battleships: 45, tech_mega_engineering: 20, tech_psionic_theory: 65,
  })) {
    assert.equal(tech[id].weight, weight);
    assert.ok(tech[id].weight_modifiers.length, id);
  }
  const cruiser = tech.tech_cruisers.weight_modifiers[0];
  assert.equal(cruiser.factor, 0.1);
  assert.deepEqual(cruiser.conditions, [{k:"NOT", op:"=", v:[{k:"years_passed", op:">", v:"20"}]}]);
  const mega = tech.tech_mega_engineering;
  assert.equal(mega.weight_modifiers[0].factor, 0.25);
  assert.ok(mega.weight_modifiers.some(r => r.factor === 2 && r.source && JSON.stringify(r).includes(mega.id)));
  assert.ok(mega.weight_modifiers.some(r => r.conditions.some(c => c.k === "count_starbase_sizes")));
  assert.deepEqual(mega.prerequisite_logic.filter(c => c.k === "OR").map(c => c.v),
    [["tech_starbase_5", "tech_arkship_tier_3"], ["tech_battleships", "tech_stingers"]]);
  assert.ok(tech.tech_psionic_theory.weight_modifiers.some(r => r.factor === 0 &&
    JSON.stringify(r.conditions).includes("leader_trait_expertise_psionics")));
  assert.equal(tech.tech_psionic_theory.weight_modifiers.at(-1).factor, 10);
  assert.equal(tech.tech_corvettes.weight, null);
  assert.equal(tech.tech_subspace_drive.weight, 0);
}

function checkShips({hulls, weapons, strikeCrafts, mutationStrikeCrafts}, sets, behaviors) {
  assert.deepEqual([hulls.length, weapons.length, strikeCrafts.length, mutationStrikeCrafts.length], [27, 458, 23, 38]);
  for (const h of hulls) {
    finite({size:h.size_multiplier, days:h.base_buildtime, hull:h.hull, armor:h.armor, shield:h.shield}, h.id);
    assert.ok(h.hull === h.hp && h.size_multiplier > 0 && h.base_buildtime > 0, h.id);
    assert.ok(Object.keys(h.base_build_cost).length, h.id);
    finite(h.base_build_cost, h.id);
    if (h.shipCategory === "space_fauna") {
      assert.equal(h.combat_disengage_chance, null);
      assert.ok(h.conditional_upkeep.length && !Object.keys(h.upkeep).length, h.id);
      for (const item of h.conditional_upkeep) {
        assert.ok(item.trigger.length);
        finite(item.resources, h.id);
      }
    } else {
      assert.ok(Number.isFinite(h.combat_disengage_chance) && Object.keys(h.upkeep).length, h.id);
      finite(h.upkeep, h.id);
    }
  }
  const cruiser = hulls.find(h => h.id === "cruiser");
  assert.deepEqual([cruiser.size_multiplier, cruiser.base_buildtime, cruiser.combat_disengage_chance,
    cruiser.hull, cruiser.upkeep.energy, cruiser.base_build_cost.alloys], [20, 240, 1.5, 2400, 4, 720]);
  const craft = [...strikeCrafts, ...mutationStrikeCrafts];
  for (const w of [...weapons, ...craft]) {
    for (const key of ["min_range", "range", "size_damage_factor", "shield_penetration", "armor_penetration",
      "shield_damage", "armor_damage", "hull_damage", "accuracy", "tracking", "damage_min", "damage_max",
      "windup_min", "windup_max", "cooldown"]) {
      assert.ok(Number.isFinite(w[key]) && w[key] >= 0, w.id + "." + key);
      const legacy = key.replace(/_(\w)/g, (_, c) => c.toUpperCase());
      if (legacy in w) assert.equal(w[key], w[legacy], w.id);
    }
    assert.ok(w.cooldown > 0 && w.damage_max >= w.damage_min && w.windup_max >= w.windup_min && w.tags.length, w.id);
    if (w.type === "missile") assert.ok(w.missile_speed > 0 && w.missile_health > 0, w.id);
    if (w.type === "point_defence") assert.ok(w.tags.includes("weapon_type_point_defense") && w.point_defence_targets.length);
    if (w.type === "strike_craft") {
      assert.ok(behaviors[w.ship_behavior] && w.tags.includes("weapon_type_strike_craft"), w.id);
      finite({count:w.count, regen:w.regeneration_per_day, speed:w.speed, range:w.weapon_range}, w.id);
    }
  }
  const weapon = Object.fromEntries(weapons.map(w => [w.id, w]));
  assert.equal(weapon.ENERGY_TORPEDO_1.min_range, 45);
  assert.equal(weapon.TORPEDO_1.size_damage_factor, 0.2);
  assert.ok(weapon.TORPEDO_1.tags.includes("weapon_type_explosive"));
  assert.deepEqual(weapon.POINT_DEFENCE_1.point_defence_targets, ["missile", "strike_craft"]);
  assert.equal(craft.find(c => c.id === "BIO_PSIONIC_STRIKE_CRAFT").count, 16);
  const variants = sets.flatMap(c => c.variants || []);
  const byType = type => variants.filter(v => v.types?.includes(type));
  assert.deepEqual(["combat_computer", "thruster", "hardening"].map(t => byType(t).length), [143, 91, 138]);
  for (const v of byType("combat_computer")) {
    assert.equal(v.preferred_attack_range, behaviors[v.ship_behavior].preferred_attack_range, v.key);
  }
  for (const v of variants.filter(v => v.types)) {
    finite(v.modifiers || {}, v.key);
    finite(v.ship_modifiers || {}, v.key);
  }
  const part = Object.fromEntries(variants.map(v => [v.key, v]));
  assert.equal(part.COMBAT_COMPUTER_ARTILLERY_ADVANCED.ship_modifiers.ship_weapon_range_mult, 0.1);
  assert.equal(part.COMBAT_COMPUTER_PICKET_ADVANCED.ship_modifiers.ship_tracking_add, 20);
  assert.equal(part.SHIELD_HARDENER_1.ship_modifiers.ship_shield_hardening_add, 0.15);
  assert.equal(part.ARMOR_HARDENER_1.ship_modifiers.ship_armor_hardening_add, 0.15);
  assert.equal(part.SHIP_THRUSTER_2.modifiers.ship_base_speed_mult, 0.25);
  assert.equal(part.BIO_PROPULSION_5_TITAN.modifiers.ship_evasion_add, 4);
  assert.equal(part.SMALL_BIO_ARMOR_5.modifiers.ship_armor_add, 208);
  assert.equal(part.SMALL_BIO_ARMOR_5.modifiers.ship_hull_add, 21);
  assert.equal(part.SMALL_SHIELD_1.modifiers.ship_shield_add, 100);
}

function checkRules(rules) {
  for (const group of Object.values(rules)) {
    assert.ok(group.sources.length && group.sources.every(s => /^common\/[\w/]+\.txt$/.test(s)));
  }
  const {market, combat, empire_size: size, shortages, ship_behaviors} = rules;
  finite(combat.defines, "combat");
  finite(size.defines, "empire_size");
  const c = combat.defines, m = market.defines, s = size.defines;
  assert.deepEqual([c.SHIP_DISENGAGE_BASE_CHANCE, c.SHIP_DISENGAGE_MAX_CHANCE, c.SHIP_DISENGAGE_HEALTH_THRESHOLD,
    c.COMBAT_BASE_DAYS_UNTIL_EMERGENCY_FTL, c.MAX_DAMAGE_SCALING], [0.75, 0.5, 0.5, 14, 100]);
  assert.equal(Object.keys(ship_behaviors.behaviors).length, 14);
  assert.equal(ship_behaviors.behaviors.torpedo.preferred_attack_range, 10);
  assert.equal(ship_behaviors.behaviors.artillery.preferred_attack_range, "max");
  assert.deepEqual([m.MARKET_TRADE_FEE_BASE, m.MARKET_TRADE_FEE_MIN, m.MARKET_FLUCTUATION_EPSILON,
    m.INTERNAL_MARKET_FLUCTUATION_MULT, m.MARKET_RESOURCE], [0.3, 0.05, 0.3, 2, "trade"]);
  assert.deepEqual(market.price_multipliers, {min:0.2, max:5});
  assert.equal(market.monthly_no_price_change_threshold, null);
  assert.equal(Object.keys(market.resources).length, 11);
  for (const item of Object.values(market.resources)) {
    assert.ok(item.market_amount > 0 && item.market_price > 0);
    assert.equal(item.base_unit_price, item.market_price / item.market_amount);
  }
  assert.equal(market.resources.alloys.market_amount, 25);
  assert.deepEqual([s.EMPIRE_SIZE_BASE, s.EMPIRE_SIZE_FROM_POPS, s.EMPIRE_SIZE_FROM_SYSTEMS, s.EMPIRE_SIZE_FROM_COLONIES,
    s.EMPIRE_SIZE_FROM_DISTRICTS, s.EMPIRE_SIZE_TECH_COST_PENALTY, s.EMPIRE_SIZE_TRADITION_COST_PENALTY,
    s.EMPIRE_SIZE_COUNCIL_AGENDA_COST_PENALTY], [100, 0.005, 1, 20, 0.5, 0.002, 0.002, 0.001]);
  assert.deepEqual(size.edict_size_effect, {base:0.01, mult:"trigger:empire_sprawl_over_cap", add:1});
  const deficits = shortages.resources;
  let conditional = 0;
  for (const id of ["energy", "minerals", "food", "consumer_goods", "alloys"]) {
    const {initial_progress, stages} = deficits[id];
    assert.equal(initial_progress, 15);
    assert.deepEqual(stages.map(stage => stage.end), [25, 50, 75, 100]);
    for (const stage of stages) {
      finite(stage.modifiers, id);
      for (const rule of stage.triggered_modifiers) {
        assert.ok(rule.potential.length && Object.keys(rule.modifiers).length);
        finite(rule.modifiers, id);
        conditional++;
      }
    }
  }
  assert.equal(conditional, 76);
  assert.equal(deficits.alloys.stages.at(-1).modifiers.ship_fire_rate_mult, -0.99);
  assert.equal(deficits.energy.stages[0].modifiers.ship_weapon_damage, undefined);
  assert.ok(deficits.energy.stages[0].triggered_modifiers.some(r => r.modifiers.ship_weapon_damage === -0.2));
}

function checkManifest(db, rules, manifest) {
  assert.equal(manifest.version, db.meta.version);
  assert.equal(manifest.rawVersion, "v4.6.2");
  assert.equal(manifest.extractedAt, db.meta.extractedAt);
  assert.ok(Number.isFinite(Date.parse(manifest.extractedAt)));
  assert.equal(manifest.algorithm, "sha256");
  assert.equal(manifest.schemaVersion, 1);
  const ids = {};
  for (const name of ["origins", "civics", "traditions", "ascension_perks", "species_traits",
    "technologies", "component_sets", "section_templates"]) ids[name] = db[name].map(row => row.id);
  ids.ships = Object.values(db.ships).filter(Array.isArray).flat().map(row => row.id);
  ids.gameplay_defines = ["empire_size.edict_size_effect"];
  for (const [section, group] of Object.entries(rules)) {
    for (const field of ["defines", "behaviors", "resources"]) {
      for (const [key, item] of Object.entries(group[field] || {})) {
        ids.gameplay_defines.push(section + "." + (item.id || key));
      }
    }
  }
  assert.deepEqual(Object.keys(manifest.domains).sort(), Object.keys(ids).sort());
  for (const [name, expected] of Object.entries(ids)) {
    const {count, fingerprints} = manifest.domains[name];
    assert.equal(count, expected.length, name);
    assert.deepEqual(Object.keys(fingerprints), expected.sort(), name);
    for (const hash of Object.values(fingerprints)) assert.match(hash, /^[a-f0-9]{64}$/);
  }
  assert.equal(manifest.domains.gameplay_defines.fingerprints["market.MARKET_TRADE_FEE_BASE"],
    createHash("sha256").update(JSON.stringify(rules.market.defines.MARKET_TRADE_FEE_BASE)).digest("hex"));
}

module.exports = (db, rules, manifest) => {
  checkTech(db.technologies);
  checkShips(db.ships, db.component_sets, rules.ship_behaviors.behaviors);
  checkRules(rules);
  checkManifest(db, rules, manifest);
  console.log("PASS M1 科技、舰船、游戏规则与逐条指纹");
};
