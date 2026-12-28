// 4.6.2 战斗推演。浏览器调用 StellarisCombat.createCombatEngine(DB)，Node 可直接调用同名接口。
// 舰队可传标靶 ID、单舰配置、已结算设计或 [{design, count}]。距离为游戏单位，时间为天。
(function (root) {
  "use strict";
  const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
  const ratio = (n, d) => d > 0 ? n / d : null;
  const sum = (a, fn) => a.reduce((n, x) => n + fn(x), 0);
  const repeat = (id, count) => Array(count).fill(id);
  const index = (rows, key = "id") => new Map(rows.map(row => [row[key], row]));
  const asList = x => x == null ? [] : Array.isArray(x) ? x : [x];
  function lookup(map, id) {
    if (!map.has(id)) throw new RangeError("未知舰体、舰段或组件 " + id);
    return map.get(id);
  }
  function expand(items) {
    // M1 舰载机的 count 指每个机库的编队规模，仅在发射阶段使用。
    return asList(items).flatMap(x => typeof x === "string" ? x :
      repeat(x.id || x.key, x.type === "strike_craft" ? 1 : x.count ?? 1));
  }
  function add(to, values) {
    for (const [k, v] of Object.entries(values || {})) {
      if (Number.isFinite(v)) to[k] = (to[k] || 0) + v;
    }
    return to;
  }
  function random(seed) {
    let x = seed >>> 0;
    return () => {
      x = (x + 0x6D2B79F5) >>> 0;
      let n = Math.imul(x ^ (x >>> 15), x | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }

  // M1 仅含玩家船体。以下为可复算的威胁近似，舰数、倍率、专属防护是场景参数。
  // 每个舰段只计一次成本。天灾以双倍基础耐久和伤害为样本，不能视作 NPC 原始设计。
  const cruiser = ["CRUISER_BOW_M2", "CRUISER_MID_M3", "CRUISER_STERN_M1"];
  const battleship = ["BATTLESHIP_BOW_L2", "BATTLESHIP_MID_L3", "BATTLESHIP_STERN_L1"];
  const carrier = ["BATTLESHIP_BOW_M1S2SHB", "BATTLESHIP_MID_S4LHB", "BATTLESHIP_STERN_M2"];
  const balanced = (size, tier, n) => [...repeat(size + "_SHIELD_" + tier, n), ...repeat(size + "_ARMOR_" + tier, n)];
  const crisis = {ship_hull_mult:1, ship_armor_mult:1, ship_shield_mult:1, ship_weapon_damage:1};
  const heavy = {hull:"battleship", sections:battleship, computer:"COMBAT_COMPUTER_ARTILLERY_ADVANCED",
    thruster:"BATTLESHIP_SHIP_THRUSTER_4", defenses:balanced("LARGE", 5, 3)};
  const escort = {hull:"corvette", sections:["CORVETTE_MID_S3"], computer:"COMBAT_COMPUTER_SWARM_BASIC",
    thruster:"SHIP_THRUSTER_2", defenses:["SMALL_SHIELD_1", "SMALL_ARMOR_1", "SMALL_ARMOR_1"]};
  const medium = {hull:"cruiser", sections:cruiser, computer:"COMBAT_COMPUTER_LINE_ADVANCED",
    thruster:"CRUISER_SHIP_THRUSTER_3", defenses:balanced("MEDIUM", 3, 4)};
  const TARGET_PROFILES = {
    ai_early_corvettes: {name:"2215 AI 护卫舰群", fleet:[
      {...escort, count:6, weapons:["SMALL_BLUE_LASER", "SMALL_MASS_DRIVER_2", "MISSILE_2"]},
      {...escort, count:3, sections:["CORVETTE_MID_S2PD1"], weapons:["POINT_DEFENCE_1", "SMALL_BLUE_LASER", "SMALL_MASS_DRIVER_2"]}
    ]},
    mid_cruiser_mix: {name:"2240 巡洋舰混编", fleet:[
      {...medium, count:2, weapons:[...repeat("MEDIUM_UV_LASER", 3), ...repeat("MEDIUM_MASS_DRIVER_3", 3)]},
      {...escort, count:4, weapons:repeat("SMALL_AUTOCANNON_1", 3)}
    ]},
    great_khan: {name:"大可汗舰队", fleet:[
      {...heavy, weapons:[...repeat("KINETIC_ARTILLERY_1", 3), ...repeat("LARGE_PLASMA_2", 3)]},
      {...medium, count:2, weapons:repeat("MEDIUM_AUTOCANNON_2", 6)}
    ]},
    gray_tempest: {name:"灰蛊风暴纳米舰队", fleet:[
      {...heavy, sections:carrier, computer:"COMBAT_COMPUTER_CARRIER_ADVANCED",
        weapons:[...repeat("STRIKE_CRAFT_HANGAR_3", 3), ...repeat("MEDIUM_DISRUPTOR_3", 3), ...repeat("POINT_DEFENCE_3", 4)]},
      {...medium, weapons:repeat("MEDIUM_DISRUPTOR_3", 6)}
    ]},
    fallen_empire_hardened: {name:"堕落帝国高硬化舰", fleet:[
      {...heavy, auxiliaries:["SHIELD_HARDENER_2", "ARMOR_HARDENER_2"],
        modifiers:{ship_shield_hardening_add:0.45, ship_armor_hardening_add:0.45},
        weapons:[...repeat("LARGE_GAMMA_LASER", 3), ...repeat("KINETIC_ARTILLERY_2", 3)]}
    ]},
    crisis_prethoryn: {name:"虫群·纯甲蜂群", fleet:[
      {...heavy, sections:carrier, computer:"COMBAT_COMPUTER_CARRIER_ADVANCED", modifiers:crisis,
        defenses:repeat("LARGE_ARMOR_5", 6), weapons:repeat("SWARM_STRIKE_CRAFT", 3)},
      {...medium, sections:["CRUISER_BOW_M1S2", "CRUISER_MID_M2S2", "CRUISER_STERN_S2"],
        modifiers:crisis, defenses:repeat("MEDIUM_ARMOR_5", 8), weapons:repeat("LARGE_SCOURGE_MISSILE_1", 3)}
    ]},
    crisis_unbidden: {name:"高维恶魔·纯盾穿透型", fleet:[
      {...heavy, defenses:repeat("LARGE_SHIELD_5", 6), modifiers:crisis,
        weapons:[...repeat("LARGE_ED_WEAPON", 4), ...repeat("SPACE_CLOUD_LIGHTNING", 2)]}
    ]},
    crisis_contingency: {name:"肃正协议·均衡高能舰", fleet:[
      {...heavy, sections:["BATTLESHIP_BOW_M2S4", ...battleship.slice(1)], modifiers:crisis,
        weapons:["ENERGY_LANCE_2", ...repeat("LARGE_GAMMA_LASER", 2), ...repeat("LARGE_PLASMA_3", 2)]}
    ]},
    crisis_cetana: {name:"希塔娜·高再生防护舰", fleet:[
      {...heavy, sections:carrier, computer:"COMBAT_COMPUTER_CARRIER_ADVANCED", auxiliaries:["SHIELD_HARDENER_2", "ARMOR_HARDENER_2"],
        modifiers:{...crisis, ship_hull_regen_add_static:50, ship_armor_regen_add_static:80},
        weapons:[...repeat("STRIKE_CRAFT_CETANA", 3), ...repeat("MEDIUM_PLASMA_3", 3), ...repeat("FLAK_BATTERY_3", 4)]}
    ]}
  };
  const metadata = {
    profiles:"M1 玩家舰体与真实组件构成的威胁代理，舰数、倍率和专属修正为场景假设。成本只含舰体及所列组件。",
    movement:"一维追击，双方独立移动。发射物按速度飞行，舰载机逐架结算。普通武器每 10 tick 为一天，舰载机冷却为天。",
    disengagement:"每次非致命低血船体伤害按损失占最大船体比例乘基础概率、舰体与领地系数，再应用上限。",
    hullFirePenalty:"可选的受损降射速机制近似，系数默认 0，非 4.6.2 defines 提取值。",
    counterSearch:"默认以八艘六中槽巡洋舰比较同槽位方案。传入 unlockedWeapons / unlockedDefenses 可跨槽位搜索，结果仅在枚举的候选内最优。",
    alloyLossRatio:"敌方被毁合金 / 我方被毁合金。我方零损失返回 null。脱离不算损失，食物单列。",
    effectiveTTK:"槽位的交战天数除以累计削减的完整船体数，按同设计同序号合并，无船体伤害时为 null。"
  };
  const sockets = {small:"S", medium:"M", large:"L", extra_large:"X", titanic:"T", torpedo:"G", point_defence:"P"};
  const socket = w => w.type === "strike_craft" ? "H" : sockets[w.size.toLowerCase()];
  function fits(w, h) {
    if (w.type === "strike_craft") {
      if (w.source?.includes("mutation_")) return h.shipCategory === "space_fauna";
      if (/^BIO_|_BIO$/.test(w.id)) return h.shipCategory === "bio_ship";
      if (h.shipCategory === "bio_ship" && /^(STRIKE_CRAFT_|LARGE_SCOUT_|ARCHAEO_|PSIONIC_)/.test(w.id)) return false;
    }
    if (w.requiresSpaceFauna && h.shipCategory !== "space_fauna") return false;
    if (w.requiresDefaultShips && h.shipCategory !== "default") return false;
    if (w.requiresBioShips && h.shipCategory !== "bio_ship") return false;
    if (w.bioHullPrefix && !h.id.startsWith(w.bioHullPrefix)) return false;
    return !w.excludedBioHulls?.some(prefix => h.id.startsWith(prefix));
  }

  function createCombatEngine(data) {
    const {ships} = data;
    const rules = data.gameplay_defines || data.gameplayDefines;
    const D = rules.combat.defines, behaviors = rules.ship_behaviors.behaviors;
    const hulls = index(ships.hulls), weapons = index([...ships.weapons, ...ships.strikeCrafts, ...ships.mutationStrikeCrafts]);
    const sections = index(data.section_templates || data.sectionTemplates);
    const parts = index((data.component_sets || data.componentSets).flatMap(s => s.variants || []), "key");

    // 未指定舰段时允许单武器台架试算。指定后逐一消耗对应槽位，允许留空。
    function buildShipDesign(spec) {
      if (spec.kind === "combatDesign") return spec;
      const h = lookup(hulls, spec.hull || spec.hullId);
      const blocks = expand(spec.sections).map(id => lookup(sections, id));
      const slots = blocks.flatMap(s => s.component_slots);
      if (blocks.length && (blocks.length !== h.sections.length || blocks.some(s => s.ship_size !== h.id) ||
          h.sections.some(key => blocks.filter(s => s.fits_on_slot === key).length !== 1))) {
        throw new RangeError("舰段与舰体不匹配 " + h.id);
      }
      const used = {}, m = {}, cost = {alloys:0, food:0}, armorRepairs = [];
      if (blocks.length) blocks.forEach(b => add(cost, b.cost));
      else add(cost, h.base_build_cost);
      const utilities = [...expand(spec.defenses), ...expand(spec.auxiliaries), ...expand(spec.components)];
      let behaviorId = spec.behavior || h.default_behavior || "default";
      for (const id of [...utilities, spec.computer, spec.thruster].filter(Boolean)) {
        const v = lookup(parts, id);
        if (id === spec.computer && !v.types?.includes("combat_computer")) throw new RangeError("无效作战电脑 " + id);
        if (id === spec.thruster && !v.types?.includes("thruster")) throw new RangeError("无效推进器 " + id);
        if (v.ship_behavior) behaviorId = v.ship_behavior;
        if (blocks.length && !v.types?.some(k => k === "combat_computer" || k === "thruster")) {
          used[v.size] = (used[v.size] || 0) + 1;
          if (used[v.size] > sum(blocks, b => b[v.size + "_utility_slots"] || 0)) throw new RangeError("防御或辅助槽不足 " + id);
        }
        add(m, v.modifiers);
        add(m, v.ship_modifiers);
        for (const effect of v.triggered_ship_modifiers || []) {
          const test = effect.potential[0], repair = effect.modifiers.ship_armor_regen_add_static;
          if (effect.potential.length === 1 && test.k === "has_armor_percentage" && test.op === "<" && repair > 0) {
            armorRepairs.push({below:test.v, repair});
          }
        }
        add(cost, v.cost);
      }
      for (const group of [spec.empireModifiers, spec.admiralModifiers, spec.modifiers]) {
        for (const values of asList(group)) add(m, values);
      }
      const mod = k => m[k] || 0;
      const behavior = behaviors[behaviorId];
      if (!behavior) throw new RangeError("未知战斗行为 " + behaviorId);
      const fitted = expand(spec.weapons).map((id, i) => {
        const w = lookup(weapons, id);
        const ix = slots.indexOf(socket(w));
        if (blocks.length && (ix < 0 || !fits(w, h))) throw new RangeError("武器与舰体或槽位不匹配 " + id);
        if (blocks.length) slots.splice(ix, 1);
        add(cost, parts.get(id)?.cost);
        const tagged = suffix => sum(w.tags, tag => mod(tag + "_weapon_" + suffix + "_mult"));
        const damage = Math.max(0, 1 + mod("ship_weapon_damage") + mod("ship_weapon_damage_mult") + tagged("damage"));
        const rate = Math.max(0.01, 1 + mod("ship_fire_rate_mult") + tagged("fire_rate"));
        const ticks = w.type === "strike_craft" ? 1 : 10;
        const cycle = (w.cooldown + (w.windup_min + w.windup_max) / 2) / (ticks * rate);
        return {id, slot:i, type:w.type, cycle, windupMin:w.windup_min / (ticks * rate), windupMax:w.windup_max / (ticks * rate),
          damageMin:w.damage_min * damage, damageMax:w.damage_max * damage,
          accuracy:clamp(w.accuracy + mod("ship_accuracy_add") / 100), tracking:clamp(w.tracking + mod("ship_tracking_add") / 100),
          minRange:w.min_range, range:Math.max(0, w.range * (1 + mod("ship_weapon_range_mult") + tagged("range"))),
          shieldPenetration:clamp(w.shield_penetration + mod("ship_shield_penetration_add")),
          armorPenetration:clamp(w.armor_penetration + mod("ship_armor_penetration_add")),
          shieldDamage:w.shield_damage * Math.max(0, 1 + mod("ship_shield_damage_mult")),
          armorDamage:w.armor_damage * Math.max(0, 1 + mod("ship_armor_damage_mult")),
          hullDamage:w.hull_damage * Math.max(0, 1 + mod("ship_hull_damage_mult")),
          sizeDamageFactor:w.size_damage_factor, pointDefenceTargets:w.point_defence_targets};
      });
      const ranges = fitted.map(w => w.range).sort((a, b) => a - b);
      const n = ranges.length;
      const range = {min:ranges[0] || 0, max:ranges[n - 1] || 0,
        median:n ? (ranges[Math.floor((n - 1) / 2)] + ranges[Math.floor(n / 2)]) / 2 : 0};
      const preferred = behavior.preferred_attack_range;
      const design = {kind:"combatDesign", name:spec.name || h.name, hullId:h.id, sections:blocks.map(b => b.id),
        computer:spec.computer || null, thruster:spec.thruster || null, components:utilities, cost, weapons:fitted,
        sizeMultiplier:h.size_multiplier, behaviorId, behavior, range,
        desiredRange:typeof preferred === "number" ? preferred : range[preferred] * D.COMBAT_DESIRED_RANGE_MULT,
        evasion:clamp((h.evasion + mod("ship_evasion_add")) * (1 + mod("ship_evasion_mult")) / 100, 0, D.SHIP_MAX_EVASION),
        speed:Math.max(0, h.speed * (1 + mod("ship_base_speed_mult")) * (1 + mod("ship_speed_mult")) * D.SHIP_SPEED_SCALE),
        disengage:behavior.allow_disengage === "no" ? 0 : Math.max(0, (h.combat_disengage_chance ?? 1) * (1 + mod("ship_disengage_chance_mult"))),
        shieldHardening:clamp(mod("ship_shield_hardening_add")), armorHardening:clamp(mod("ship_armor_hardening_add")), regen:{}, armorRepairs};
      for (const key of ["hull", "armor", "shield"]) {
        const prefix = "ship_" + key;
        design[key] = Math.max(0, (h[key] + mod(prefix + "_add")) * (1 + mod(prefix + "_mult")));
        design.regen[key] = mod(prefix + "_regen_add_static") + design[key] * mod(prefix + "_regen_add_perc") / 100;
      }
      if (!(design.hull > 0)) throw new RangeError("船体值必须大于零");
      return design;
    }

    // 各层只消耗拦下的原始伤害，溢出按下一层的倍率重算。防空与对舰共用。
    function applyDamage(t, w, amount) {
      const d = t.design;
      const scale = Math.min(D.MAX_DAMAGE_SCALING, 1 + w.sizeDamageFactor * d.sizeMultiplier);
      let raw = amount * scale;
      const sp = clamp(w.shieldPenetration - d.shieldHardening);
      const ap = clamp(w.armorPenetration - d.armorHardening);
      const hardened = (t.shield > 0 && sp < w.shieldPenetration) || (t.armor > 0 && ap < w.armorPenetration);
      function absorb(key, pen, mult) {
        if (t[key] <= 0) return 0;
        const blocked = raw * (1 - pen);
        const loss = Math.min(t[key], blocked * mult);
        t[key] -= loss;
        raw = Math.max(0, raw - (mult > 0 ? loss / mult : blocked));
        return loss;
      }
      const shield = absorb("shield", sp, w.shieldDamage);
      const armor = absorb("armor", ap, w.armorDamage);
      const hull = Math.min(t.hull, Math.max(0, raw * w.hullDamage));
      t.hull -= hull;
      return {shield, armor, hull, hardened, scale};
    }
    const hitChance = (w, d) => clamp(w.accuracy - Math.max(0, d.evasion - w.tracking));
    function evaluateHit(w, target, amount = (w.damageMin + w.damageMax) / 2) {
      const d = buildShipDesign(target);
      return {...applyDamage({design:d, hull:d.hull, armor:d.armor, shield:d.shield}, w, amount), hitChance:hitChance(w, d)};
    }
    function fleet(input) {
      if (typeof input === "string") {
        if (!Object.hasOwn(TARGET_PROFILES, input)) throw new RangeError("未知标靶 " + input);
        input = TARGET_PROFILES[input];
      }
      const rows = asList(input.fleet || input).map(row => {
        const count = row.count ?? 1;
        if (!Number.isInteger(count) || count < 1) throw new RangeError("舰数应为正整数");
        return {count, design:buildShipDesign(row.design || row)};
      });
      if (!rows.length) throw new RangeError("舰队不能为空");
      return rows;
    }

    function direction(ship, enemy, dt) {
      const d = ship.design, pattern = d.behavior.attack_move_pattern;
      if (pattern === "stationary" || pattern === "none" || !d.range.max) return 0;
      const dx = enemy.x - ship.x, gap = Math.abs(dx) - d.desiredRange;
      const forwards = Math.sign(dx) || (ship.side ? -1 : 1);
      if (pattern === "flee") return -forwards * d.speed * dt;
      return forwards * clamp(gap, pattern === "maintain_distance" ? -d.speed * dt : 0, d.speed * dt);
    }
    function nearest(ship, list, weapon) {
      let best, bestDist = Number.MAX_VALUE;
      for (const other of list) {
        if (other.out) continue;
        const dist = Math.abs(ship.x - other.x);
        if (dist >= bestDist || (weapon && (dist < weapon.minRange || dist > weapon.range))) continue;
        best = other;
        bestDist = dist;
      }
      return best;
    }
    function sideStats() {
      return {initial:0, active:0, destroyed:0, escaped:0, alloys:0, food:0, alloysLost:0, foodLost:0,
        damage:0, hullDamage:0, hardenedHits:0, interceptions:0, activeDays:0, inRangeDays:0, kiteDays:0,
        disengageRolls:0, slots:{}};
    }
    function makeShip(design, group, side, totals, x) {
      const ship = {design, side, x, hull:design.hull, shield:design.shield, armor:design.armor, out:false};
      totals.initial++;
      totals.active++;
      totals.alloys += design.cost.alloys;
      totals.food += design.cost.food;
      ship.guns = design.weapons.map(w => {
        const key = group + "/" + w.slot + "/" + w.id;
        const stats = totals.slots[key] ||= {id:w.id, slot:w.slot, group, shots:0, hits:0, shield:0, armor:0, hull:0,
          hullFractions:0, kills:0, escapes:0, intercepted:0, interceptions:0};
        return {w, stats, owner:ship, next:null, launched:0, replacements:0, src:lookup(weapons, w.id)};
      });
      return ship;
    }
    const inRange = (w, dist) => dist >= w.minRange && dist <= w.range;
    const emptyDefense = {sizeMultiplier:0, shieldHardening:0, armorHardening:0};
    function launch(gun, target, time) {
      const {src, owner} = gun, craft = src.type === "strike_craft";
      return {gun, target, x:owner.x, craft, side:owner.side, next:time,
        speed:(craft ? src.speed : src.missile_speed) * D.SHIP_SPEED_SCALE,
        hull:craft ? src.health : src.missile_health, shield:craft ? src.shield : src.missile_shield,
        armor:craft ? src.armor : src.missile_armor, design:{...emptyDefense, evasion:craft ? src.evasion : src.missile_evasion}};
    }
    function fight(left, right, opts, rng, benchmark = false) {
      const dt = opts.dt ?? 0.5, limit = opts.maxDays ?? 365;
      const start = opts.initialDistance ?? 150, penalty = clamp(opts.hullFirePenalty ?? 0);
      if (!(dt >= 0.05 && dt <= 2 && limit > 0 && limit <= 3650 && Number.isFinite(start) && start >= 0)) {
        throw new RangeError("时间步应为 0.05 至 2 天，交战上限为 3650 天，初始距离非负");
      }
      const stats = [sideStats(), sideStats()];
      const teams = [left, right].map((groups, side) => groups.flatMap(({count, design}, g) =>
        Array.from({length:count}, () => makeShip(design, g, side, stats[side], side * start))));
      const actors = teams.flat();
      let time = 0, projectiles = [], minDistance = start;
      function strike(gun, target, antiAir = false) {
        const {w, owner, stats:slot} = gun, side = stats[owner.side];
        const chance = hitChance(w, target.design);
        slot.shots++;
        if (!benchmark && rng() >= chance) return;
        slot.hits += benchmark ? chance : 1;
        const raw = benchmark ? (w.damageMin + w.damageMax) * chance / 2 : w.damageMin + rng() * (w.damageMax - w.damageMin);
        const loss = applyDamage(target, w, raw);
        if (antiAir) {
          if (target.hull <= 0) {
            target.out = true;
            target.gun.stats.intercepted++;
            if (target.craft) target.gun.launched--;
            side.interceptions++;
            slot.interceptions++;
          }
          return;
        }
        const d = target.design, enemy = stats[target.side];
        side.damage += loss.shield + loss.armor + loss.hull;
        side.hullDamage += loss.hull;
        side.hardenedHits += +loss.hardened;
        slot.shield += loss.shield;
        slot.armor += loss.armor;
        slot.hull += loss.hull;
        slot.hullFractions += loss.hull / d.hull;
        if (target.hull <= 0) {
          enemy.destroyed++;
          enemy.alloysLost += d.cost.alloys;
          enemy.foodLost += d.cost.food;
          slot.kills++;
        } else {
          if (benchmark || opts.disengagement === false || d.disengage === 0 || !loss.hull ||
              target.hull >= d.hull * D.SHIP_DISENGAGE_HEALTH_THRESHOLD) return;
          const home = opts.friendlyTerritory === (target.side ? "enemy" : "ours");
          const p = D.SHIP_DISENGAGE_BASE_CHANCE * d.disengage * loss.hull / d.hull *
            (home ? D.SHIP_DISENGAGE_FRIENDLY_TERRITORY_MULT : 1);
          enemy.disengageRolls++;
          if (rng() >= Math.min(p, D.SHIP_DISENGAGE_MAX_CHANCE)) return;
          enemy.escaped++;
          slot.escapes++;
        }
        target.out = true;
        enemy.active--;
      }
      function shoot(gun, antiAir) {
        const {w, owner, src} = gun, opponents = teams[1 - owner.side];
        if (gun.next != null && gun.next > time + 1e-8) return;
        const delay = () => gun.w.windupMin + (benchmark ? 0.5 : rng()) * (w.windupMax - w.windupMin);
        const rate = Math.max(0.01, 1 - penalty * (1 - owner.hull / owner.design.hull));
        if (w.type === "strike_craft") {
          const target = nearest(owner, opponents, w);
          if (!target) return;
          if (gun.next == null) {
            gun.next = time + src.launch_time;
            gun.replacements = src.count;
          }
          if (time >= gun.next) {
            while (gun.launched < src.count && gun.replacements >= 1) {
              projectiles.push(launch(gun, target, time));
              gun.launched++;
              gun.replacements--;
            }
            gun.replacements = Math.min(src.count - gun.launched,
              gun.replacements + dt * src.regeneration_per_day * D.STRIKE_CRAFT_COMBAT_REGEN);
          }
          return;
        }
        do {
          const target = antiAir ? projectiles.find(p => !p.out && p.side !== owner.side &&
            w.pointDefenceTargets.includes(p.gun.w.type) && inRange(w, Math.abs(owner.x - p.x))) : nearest(owner, opponents, w);
          if (!target) {
            if (!antiAir) gun.next = null;
            return;
          }
          if (gun.next == null) gun.next = time + delay() / rate;
          if (gun.next > time + 1e-8) return;
          if (w.type === "missile") projectiles.push(launch(gun, target, time));
          else strike(gun, target, antiAir);
          gun.next = Math.max(time - dt, gun.next) + (w.cycle - (w.windupMin + w.windupMax) / 2 + delay()) / rate;
        } while (gun.next <= time + 1e-8 && stats[1 - owner.side].active);
      }
      function fly() {
        for (const p of projectiles) {
          const src = p.gun.src;
          if (p.gun.owner.out) { p.out = true; continue; }
          if (p.target.out) {
            const next = nearest(p, teams[1 - p.side]);
            if (!next || (!p.craft && Math.abs(next.x - p.x) > src.missile_retarget_range)) {
              p.out = true;
              continue;
            }
            p.target = next;
          }
          p.x += clamp(p.target.x - p.x, -p.speed * dt, p.speed * dt);
        }
        // 点防优先在自身实际射程内开火，截击与对舰消耗同一冷却。
        if (projectiles.length) for (const a of actors) {
          if (!a.out) for (const g of a.guns) if (g.w.type === "point_defence") shoot(g, true);
        }
        for (const p of projectiles) {
          if (p.out || p.target.out || p.gun.owner.out || time < p.next) continue;
          if (Math.abs(p.target.x - p.x) > (p.craft ? p.gun.src.weapon_range : 0) + 1e-8) continue;
          strike(p.gun, p.target);
          if (p.craft) p.next = (p.fired ? Math.max(time - dt, p.next) : time) + p.gun.w.cycle;
          else p.out = true;
          p.fired = true;
        }
        projectiles = projectiles.filter(p => !p.out);
      }
      while (time < limit && stats[0].active && stats[1].active) {
        const step = Math.min(dt, limit - time);
        if (!benchmark) for (let i = actors.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          [actors[i], actors[j]] = [actors[j], actors[i]];
        }
        for (const a of actors) {
          if (a.out) continue;
          const d = a.design;
          for (const layer of ["hull", "armor", "shield"]) {
            if (d.regen[layer]) a[layer] = Math.min(d[layer], a[layer] + d.regen[layer] * step);
          }
          if (d.armorRepairs.length) {
            const repair = sum(d.armorRepairs, r => a.armor < d.armor * r.below ? r.repair : 0);
            a.armor = Math.min(d.armor, a.armor + repair * step);
          }
          const nearestEnemy = nearest(a, teams[1 - a.side]);
          a.move = direction(a, nearestEnemy, step);
          const dist = Math.abs(a.x - nearestEnemy.x);
          minDistance = Math.min(minDistance, dist);
          const totals = stats[a.side];
          totals.activeDays += step;
          if (a.guns.some(g => inRange(g.w, dist) || (dist < g.w.minRange && nearest(a, teams[1 - a.side], g.w)))) {
            totals.inRangeDays += step;
            if (d.behavior.attack_move_pattern === "maintain_distance" && nearestEnemy.guns.length &&
                dist > nearestEnemy.design.range.max) totals.kiteDays += step;
          }
        }
        if (projectiles.length) fly();
        for (const a of actors) {
          if (a.out || (benchmark && a.side)) continue;
          for (const g of a.guns) {
            if (!stats[1 - a.side].active) break;
            shoot(g, false);
          }
        }
        for (const a of actors) if (!a.out) a.x += a.move;
        time += step;
      }
      return {days:time, minDistance, ours:stats[0], enemy:stats[1],
        winner:!stats[1].active ? "ours" : !stats[0].active ? "enemy" : "draw"};
    }

    function describe(r) {
      for (const side of [r.ours, r.enemy]) {
        side.inRangeFraction = side.inRangeDays / (side.activeDays || 1);
        side.kiteFraction = side.kiteDays / (side.activeDays || 1);
        for (const slot of Object.values(side.slots)) {
          slot.damage = slot.shield + slot.armor + slot.hull;
          slot.contribution = slot.damage / (side.damage || 1);
          slot.effectiveTTK = ratio(r.days, slot.hullFractions);
        }
      }
      r.alloyLossRatio = ratio(r.enemy.alloysLost, r.ours.alloysLost);
      r.killConfirmationRate = r.enemy.destroyed / r.enemy.initial;
      r.escapeRate = r.enemy.escaped / r.enemy.initial;
      r.diagnostics = [];
      if (r.ours.hardenedHits) r.diagnostics.push("敌方硬化降低了部分命中的穿透率");
      if (r.ours.kiteFraction > 0.25) r.diagnostics.push("我方成功风筝，超过四分之一的在场舰时处于敌方射程外并可开火");
      if (r.enemy.kiteFraction > 0.25) r.diagnostics.push("我方受到远程风筝压制");
      if (r.enemy.interceptions) r.diagnostics.push("敌方点防拦截了导弹或舰载机");
      if (r.escapeRate > 0.1) r.diagnostics.push("敌方多舰脱离，可尝试提高单发伤害");
      if (r.winner === "draw" || r.drawRate) r.diagnostics.push("达到交战天数上限，请检查射程盲区、航速或再生");
      return r;
    }
    function simulateBattle(ours, enemy, opts = {}) {
      return describe(fight(fleet(ours), fleet(enemy), opts, random(opts.seed ?? 462)));
    }
    function runMonteCarloCombat(ours, enemy, opts = {}) {
      const runs = opts.runs ?? 100, seed = opts.seed ?? 462;
      if (!Number.isInteger(runs) || runs < 1) throw new RangeError("模拟轮数应为正整数");
      const left = fleet(ours), right = fleet(enemy);
      const r = {runs, seed, days:0, minDistance:0, winRate:0, drawRate:0, ours:sideStats(), enemy:sideStats()};
      for (let i = 0; i < runs; i++) {
        const b = fight(left, right, opts, random(seed + i));
        r.days += b.days;
        r.minDistance += b.minDistance;
        r.winRate += +(b.winner === "ours");
        r.drawRate += +(b.winner === "draw");
        for (const k of ["ours", "enemy"]) {
          add(r[k], b[k]);
          for (const [key, slot] of Object.entries(b[k].slots)) {
            add(r[k].slots[key] ||= {id:slot.id}, slot);
          }
        }
      }
      for (const k of ["days", "minDistance", "winRate", "drawRate"]) r[k] /= runs;
      for (const side of [r.ours, r.enemy]) {
        for (const obj of [side, ...Object.values(side.slots)]) {
          for (const key of Object.keys(obj)) if (typeof obj[key] === "number") obj[key] /= runs;
        }
      }
      return describe({...r, averageDays:r.days});
    }

    // 快评关闭目标对舰火力与脱离，保留其移动、硬化、再生和点防，使用命中期望。
    function evaluateWeaponLoadout(input, target, opts = {}) {
      const loadout = typeof input === "string" || Array.isArray(input) || weapons.has(input.id);
      const spec = loadout ? {hull:"cruiser", ...opts.ship, weapons:asList(input)} : input;
      const r = describe(fight(fleet(spec), fleet(target), opts, null, true));
      const ttk = r.winner === "ours" ? r.days : null;
      const progress = sum(Object.values(r.ours.slots), s => s.hullFractions) / r.enemy.initial;
      const kiting = r.ours.kiteFraction;
      return {ttk, score:(ttk ? 1 : clamp(progress) * 0.5) * (1 + kiting) * 100 / r.days,
        kiting, effectiveDPS:r.ours.damage / r.days, slots:r.ours.slots, diagnostics:r.diagnostics};
    }

    // 在指定舰体上枚举同型主武器、纯防与混防方案。未传科技表时，传入池即视作已解锁。
    function recommendCounterDesign(target, opts = {}) {
      const h = lookup(hulls, opts.hull || "cruiser"), count = opts.count ?? 8;
      const known = opts.researched ? new Set(opts.researched) : null;
      const unlocked = row => !known || (row.prerequisites || []).every(id => known.has(id));
      if (!unlocked(h)) throw new RangeError("尚未解锁舰体 " + h.id);
      // 不同尺寸的槽位数与成本不同，默认对齐 M 槽比较。显式传入池时可跨舰段比较。
      const best = (...ids) => ids.find(id => unlocked(lookup(parts, id)));
      const tier = (prefix, top) => best(...Array.from({length:top}, (_, i) => prefix + (top - i)));
      const pool = opts.unlockedWeapons || [tier("MEDIUM_PLASMA_", 3),
        best(...["GAMMA", "XRAY", "UV", "BLUE", "RED"].map(x => "MEDIUM_" + x + "_LASER")),
        tier("MEDIUM_MASS_DRIVER_", 5), tier("MEDIUM_AUTOCANNON_", 3), tier("MEDIUM_DISRUPTOR_", 3),
        tier("SWARMER_MISSILE_", 2)].filter(Boolean);
      const defenses = (opts.unlockedDefenses || [tier("MEDIUM_ARMOR_", 5), tier("MEDIUM_SHIELD_", 5)].filter(Boolean))
        .map(id => lookup(parts, id)).filter(v => unlocked(v) && v.types?.some(k => ["armor", "shield", "hull", "hardening"].includes(k)) &&
          (v.size === "aux" || (v.key.includes("BIO_") || v.key.endsWith("_BIO")) === (h.shipCategory === "bio_ship")));
      const candidates = [];
      for (const id of pool) {
        const w = lookup(weapons, id);
        if (!fits(w, h) || w.hidden || w.isUnique || !parts.has(id) || !unlocked(w) || !unlocked(parts.get(id))) continue;
        const mounts = block => block.component_slots.filter(s => s === socket(w)).length;
        const blocks = opts.sections ? opts.sections.map(key => lookup(sections, key)) :
          h.sections.map(slot => [...sections.values()].filter(b => b.ship_size === h.id && b.fits_on_slot === slot)
            .sort((a,b) => mounts(b) - mounts(a))[0]);
        if (blocks.some(b => !b) || !sum(blocks, mounts)) continue;
        const capacity = v => sum(blocks, b => b[v.size + "_utility_slots"] || 0);
        const valid = defenses.filter(v => capacity(v));
        if (!valid.length && opts.unlockedDefenses?.length) continue;
        function layouts(items) {
          const rows = items.map(v => repeat(v.key, capacity(v)));
          if (items.length > 1) rows.push(Array.from({length:capacity(items[0])}, (_, i) => items[i % items.length].key));
          return rows;
        }
        const protection = layouts(valid.filter(v => v.size !== "aux"));
        const aux = [[], ...layouts(valid.filter(v => v.size === "aux"))];
        if (!protection.length) protection.push([]);
        const role = w.type === "strike_craft" ? "CARRIER" : w.range >= 100 ? "ARTILLERY" : w.size === "torpedo" ? "TORPEDO" : "LINE";
        const computer = opts.computer ?? (h.id === "cruiser" ?
          best("COMBAT_COMPUTER_" + role + "_ADVANCED", "COMBAT_COMPUTER_" + role + "_BASIC") : null);
        const thruster = opts.thruster ?? (h.id === "cruiser" ? tier("CRUISER_SHIP_THRUSTER_", 5) : null);
        for (const layout of protection) for (const auxiliaries of aux) {
          const spec = {hull:h.id, sections:blocks.map(b => b.id), weapons:repeat(id, sum(blocks, mounts)), defenses:layout,
            auxiliaries,
            computer:computer && unlocked(lookup(parts, computer)) ? computer : null,
            thruster:thruster && unlocked(lookup(parts, thruster)) ? thruster : null,
            empireModifiers:opts.empireModifiers, admiralModifiers:opts.admiralModifiers};
          const design = buildShipDesign(spec);
          const result = runMonteCarloCombat({design, count}, target, {...opts, runs:opts.runs ?? 12});
          const {ours, enemy, winRate, alloyLossRatio, days, killConfirmationRate} = result;
          // 显式分列食物与合金。仅筛选时允许调用方设置折算率，战报不折算。
          const price = opts.foodValue ?? 1;
          const budget = ours.alloys + ours.food * price, lost = ours.alloysLost + ours.foodLost * price;
          const progress = clamp(sum(Object.values(ours.slots), s => s.hullFractions) / enemy.initial);
          const score = (2 * winRate + killConfirmationRate + progress) * 1e6 / (Math.max(1, budget + lost) * (10 + days));
          candidates.push({weapon:id, spec, design, score, count, winRate, days, alloyLossRatio, killConfirmationRate, lost});
        }
      }
      candidates.sort((a,b) => b.score - a.score);
      if (!candidates.length) throw new RangeError("没有可用于该舰体的已解锁配装");
      return {...candidates[0], candidates};
    }
    return {buildShipDesign, evaluateHit, simulateBattle, runMonteCarloCombat, evaluateWeaponLoadout, recommendCounterDesign,
      TARGET_PROFILES, metadata};
  }

  const api = {createCombatEngine, TARGET_PROFILES, metadata};
  if (typeof module === "object" && module.exports) {
    module.exports = {...api, ...createCombatEngine({
      ships:require("../data/ships.json"), component_sets:require("../data/component_sets.json"),
      section_templates:require("../data/section_templates.json"), gameplay_defines:require("../data/gameplay_defines.json")
    })};
  } else root.StellarisCombat = api;
})(globalThis);
