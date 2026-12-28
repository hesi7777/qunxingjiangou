// v4.6.2 数据只由调用方传入。时间轴使用原生人口单位，岗位产量按每 100 人计。
const Timeline = (() => {
  "use strict";
  const tri = typeof module !== "undefined" && module.exports
    ? require("../conditions.js").evalConditionTri : evalConditionTri;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const factor = x => Math.max(0, 1 + (x || 0));
  const years = [2215, 2230, 2250, 2280];
  const resources = ["energy", "minerals", "food", "consumer_goods", "alloys", "trade"];
  const unique = ids => [...new Set(ids)];
  function add(target, values, scale = 1) {
    for (const k in values) if (Number.isFinite(values[k])) target[k] = (target[k] || 0) + values[k] * scale;
    return target;
  }

  function groupOf(s) {
    if (s.authority === "auth_machine_intelligence") return "machine";
    if (s.authority === "auth_hive_mind") return "hive";
    if (s.authority === "auth_corporate") return "corporate";
    return s.species === "MACHINE" || s.speciesClass === "MACHINE" ? "individual" : "organic";
  }

  // 方案比较用分段目标，非游戏常量。开局复盘期保留原三项标尺。
  const anchors = [
    // 年、合金、科研、凝聚力、有效战备、贸易
    [2203, 30, 60, 20, 15, 20], [2215, 40, 82, 30, 24, 30],
    [2230, 65, 125, 48, 42, 45], [2250, 115, 230, 85, 80, 80],
    [2280, 210, 420, 145, 150, 150], [2300, 310, 600, 210, 230, 210],
  ];
  function benchmarks(year) {
    const hi = anchors.findIndex(a => a[0] >= year);
    const i = hi < 0 ? anchors.length-1 : Math.max(1, hi);
    const a = anchors[i-1], b = anchors[i];
    const t = Math.max(0, (year-a[0])/(b[0]-a[0]));
    const value = k => a[k] + (b[k]-a[k])*t;
    return {alloys:value(1), science:value(2), unity:value(3), readiness:value(4), trade:value(5)};
  }

  function empireSize(rules, {pop = 0, colonies = 0, districts = 0, systems = 0, branches = 0}, m = {}) {
    const d = rules.empire_size.defines, e = rules.empire_size.edict_size_effect;
    const parts = {
      pops:pop*d.EMPIRE_SIZE_FROM_POPS*factor(m.species_empire_size_mult)*factor(m.empire_size_pops_mult),
      colonies:colonies*d.EMPIRE_SIZE_FROM_COLONIES*factor(m.empire_size_colonies_mult),
      districts:districts*d.EMPIRE_SIZE_FROM_DISTRICTS*factor(m.empire_size_districts_mult),
      systems:systems*d.EMPIRE_SIZE_FROM_SYSTEMS*factor(m.empire_size_systems_mult),
      branches:branches*d.EMPIRE_SIZE_FROM_BRANCH_OFFICES*factor(m.empire_size_branch_office_mult),
    };
    const size = Math.max(d.EMPIRE_SIZE_FLOOR, (parts.pops+parts.colonies+parts.systems+parts.districts+parts.branches)*factor(m.empire_size_mult));
    const excess = Math.max(0, size-d.EMPIRE_SIZE_BASE);
    const penalty = excess*factor(m.empire_size_penalty_mult);
    return {parts, size, excess, tech:1+penalty*d.EMPIRE_SIZE_TECH_COST_PENALTY,
      tradition:1+penalty*d.EMPIRE_SIZE_TRADITION_COST_PENALTY*factor(m.tradition_cost_empire_size_mult),
      agenda:1+penalty*d.EMPIRE_SIZE_COUNCIL_AGENDA_COST_PENALTY, edict:e.add+e.base*excess};
  }

  // 报价用相对基价的百分比偏移。每个交易批次线性移动偏移，跨零和上下限分段积分。
  // 回归以 C/(x-X0)+D 的反函数定位当前天数，按 defines 的满幅回归时长归一化。
  function marketModel(rules) {
    const d = rules.market.defines;
    const min = d.MARKET_MIN_FLUCTUATION_FROM_BASE_PRICE, max = d.MARKET_MAX_FLUCTUATION_FROM_BASE_PRICE;
    function recover(deviation, days, {internal = true} = {}) {
      if (!deviation || days <= 0) return deviation;
      const p = deviation > 0 ? "PRICE_CHANGE_EQ_POS_" : "PRICE_CHANGE_EQ_NEG_";
      const c = d[p+"C"], b = d[p+"D"], x0 = d[p+"X0"];
      const day = v => c/(v-b)+x0;
      const duration = d.MARKET_DAYS_TO_BASE_PRICE*(internal ? d.INTERNAL_MARKET_DAYS_TO_BASE_PRICE : 1);
      const x = day(deviation)+days*(day(0)-day(deviation > 0 ? max : min))/duration;
      if (x >= day(0)) return 0;
      const next = c/(x-x0)+b;
      return Math.abs(next) < d.MARKET_FLUCTUATION_EPSILON ? 0 : next;
    }
    function quote(id, quantity, deviation = 0, {internal = true, feeModifier = 0} = {}) {
      const r = rules.market.resources[id];
      if (!(r?.market_amount > 0 && r.market_price > 0) || !Number.isFinite(quantity) || !Number.isFinite(deviation))
        throw new RangeError("无效市场参数 " + id);
      const fee = Math.max(d.MARKET_TRADE_FEE_MIN, d.MARKET_TRADE_FEE_BASE+feeModifier);
      const sign = quantity < 0 || Object.is(quantity,-0) ? -1 : 1;
      const unit = r.market_price/r.market_amount*(1+sign*fee);
      const volume = Math.min(Math.abs(quantity), r.market_amount*d.MARKET_MAX_BASE_AMOUNTS);
      let left = volume, x = clamp(deviation, min, max), value = 0;
      for (let segment = 0; left > 0 && segment < 3; segment++) {
        const positive = x > 0 || (x === 0 && sign > 0);
        const slope = (positive ? d.MARKET_FLUCTUATION_ABOVE_BASE_PRICE : d.MARKET_FLUCTUATION_BELOW_BASE_PRICE)
          *(internal ? d.INTERNAL_MARKET_FLUCTUATION_MULT : 1)/r.market_amount;
        const edge = sign > 0 ? (positive ? max : 0) : (positive ? 0 : min);
        const limit = Math.abs(edge-x)/slope;
        const n = limit ? Math.min(left, limit) : left;
        const next = n >= limit ? edge : x+sign*n*slope;
        value += unit*n*(1+(next+x)/200);
        x = next;
        left -= n;
      }
      return {quantity:sign*volume, fee, deviation:x, value,
        average:volume ? value/volume : unit*(1+x/100), marginal:unit*(1+x/100)};
    }
    function lowSlippage(id, deviation = 0, opts = {}) {
      const sign = opts.sell ? -1 : 1;
      const initial = quote(id, sign*0, deviation, opts).average;
      let lo = 0, hi = rules.market.resources[id].market_amount*d.MARKET_MAX_BASE_AMOUNTS;
      for (let i = 0; i < 36; i++) {
        const mid = (lo+hi)/2, deal = quote(id, sign*mid, deviation, opts);
        const drift = sign*(recover(deal.deviation, 30, opts)-deviation);
        const slip = Math.abs(deal.average-initial)/Math.max(1e-9,Math.abs(initial));
        if (drift <= 1e-9 && slip <= (opts.slippage ?? 0.01)) lo = mid;
        else hi = mid;
      }
      return {...quote(id, sign*Math.floor(lo), deviation, opts), basis:"由源码连续价格曲线推导的月交易估计，非固定安全阈值"};
    }
    return {quote, recover, lowSlippage};
  }

  function profile(ctx) {
    const group = groupOf(ctx), machine = group === "machine", hive = group === "hive", civics = ctx.civics || [];
    const gestalt = machine || hive;
    const servitor = civics.includes("civic_machine_servitor");
    const assimilator = civics.includes("civic_machine_assimilator");
    return {group, machine, hive, gestalt, robotic:machine || ctx.species === "MACHINE",
      goods:!gestalt || servitor, bio:ctx.shipCategory === "bio_ship", servitor, assimilator,
      catalytic:civics.some(id => id.endsWith("catalytic_processing")), lithoid:ctx.species === "LITHOID"};
  }

  function shortageEffects(rules, ctx, resource, progress) {
    if (progress <= 0) return null;
    const stages = rules.shortages.resources[resource].stages;
    const stage = stages.find(s => progress < s.end) || stages.at(-1);
    const f = profile(ctx);
    const checks = {is_machine_empire:f.machine, is_hive_empire:f.hive, is_gestalt:f.gestalt,
      country_uses_bio_ships:f.bio, is_catalytic_empire:f.catalytic, is_lithoid_empire:f.lithoid,
      country_uses_consumer_goods:f.goods};
    const species = ctx.ownedSpecies || [ctx.species, ...(f.servitor || f.assimilator ? [ctx.secondary?.archetype || "BIOLOGICAL"] : [])];
    const test = ({k,v}) => {
      if (k === "owner") return v.every(test);
      if (k === "any_owned_species") return v.every(n => n.k === "is_archetype" && species.includes(n.v));
      if (k === "any_owned_planet") return v.every(n => n.k === "is_planet_class" && ctx.planetClasses?.includes(n.v));
      return Object.hasOwn(checks,k) && (v === "yes" || v === "no") && checks[k] === (v === "yes");
    };
    const modifiers = {...stage.modifiers};
    for (const r of stage.triggered_modifiers) if (r.potential?.every(test)) add(modifiers,r.modifiers);
    return {id:stage.id, progress, modifiers};
  }


  // opener 只购买采纳项，complete 在已有开门红上继续购买。重复声明不重复付费。
  const paths = {
    tradition_psionics_shroud:["ap_mind_over_matter","origin_shroudwalker_apprentice","origin_shroud_forged",
      "civic_chosen","civic_hive_chosen","civic_machine_chosen","civic_corporate_chosen"],
    tradition_psionics:["ap_mind_over_matter","origin_shroudwalker_apprentice"],
    tradition_cybernetics:["ap_the_flesh_is_weak","ap_organo_machine_interfacing","origin_cybernetic_creed","origin_unplugged","civic_augmentation_bazaars"],
    tradition_cybernetics_assimilator:["ap_organo_machine_interfacing_assimilator"],
    tradition_synthetics:["ap_synthetic_evolution","origin_synthetic_fertility"],
  };
  for (const key of ["tradition_cloning","tradition_purity","tradition_mutation","tradition_genetics"])
    paths[key] = ["ap_engineered_evolution","origin_evolutionary_predators","origin_clone_army"];
  for (const key of ["tradition_modularity","tradition_nanotech","tradition_virtuality"])
    paths[key] = ["ap_synthetic_age","ap_synthetic_evolution"];

  function fromState(state, stages = {}) {
    const ids = ["T0","T1","T2","T3"];
    const input = ids.map((id,i) => stages[id] ?? stages[i] ?? {});
    const manual = input.some(p => p.traditions);
    const plan = [[],[],[],[]];
    let normal = 0, earliest = 0;
    if (!manual) for (const id of state.traditions || []) {
      // 保留玩家选择顺序。缺飞升槽的路线由购买器暂跳过，先点可用树。
      earliest = Math.max(earliest,paths[id] ? 2 : normal < 2 ? 0 : normal === 2 ? 1 : normal < 5 ? 2 : 3);
      if (!paths[id]) normal++;
      plan[earliest].push({id,mode:"complete"});
    }
    let authority = state.authority, civics = (state.civics || []).slice(0,2);
    let policies = state.policies || {}, thirdSlot = false, perks = [], tenets = [], ascensionTheory = false;
    const explicitPerks = input.some(p => p.ascensionPerks);
    let previous = 2199;
    return input.map((p,i) => {
      const year = p.year ?? [2200,2220,2230,2280][i];
      if (!Number.isInteger(year) || year <= previous || (i === 0 && year !== 2200)) throw new RangeError("四阶段必须从 2200 起依次排程");
      previous = year;
      authority = p.authority ?? authority;
      thirdSlot = i > 0 && (p.thirdSlot ?? (thirdSlot || !!state.thirdSlot || p.civics?.length===3));
      ascensionTheory = p.ascensionTheory ?? (ascensionTheory || (i >= 2 && !!state.ascensionTheory));
      if (p.civics) civics = [...p.civics];
      else if (i === 1 && thirdSlot && state.civics?.[2]) civics = [...civics, state.civics[2]];
      policies = {...policies,...p.policies};
      tenets = p.tenets ?? (i === 1 && !input[0].tenets ? state.tenets || [] : tenets);
      perks = explicitPerks ? unique([...perks,...(p.ascensionPerks || [])]) : (state.ascensionPerks || []).slice(0,[2,3,5,8][i]);
      const traditions = (p.traditions ?? plan[i]).map(t => typeof t === "string" ? {id:t,mode:"complete"} : {...t});
      if (traditions.some(t => !["complete","opener"].includes(t.mode))) throw new RangeError("传统排程仅支持 opener / complete");
      return {id:ids[i],year,authority,civics:[...civics],thirdSlot,policies,tenets:[...tenets],
        traditions,ascensionPerks:[...perks],ascensionTheory};
    });
  }

  const normalized = s => ({species:"BIOLOGICAL",speciesClass:"HUM",traits:[],ethics:[],civics:[],
    traditions:[],ascensionPerks:[],tenets:[],policies:{},...s});
  function check(items,ctx) {
    const errors = [], unknowns = [];
    for (const ast of items) if (ast?.length) {
      const result = tri(ast,ctx);
      if (result.status === "false") errors.push(...(result.reasons.length ? result.reasons : ["前置未满足"]));
      if (result.status === "unknown") unknowns.push(...(result.unknowns.length ? result.unknowns : ["未建模条件"]));
    }
    return {errors,unknowns,ok:!errors.length,confirmed:!errors.length && !unknowns.length};
  }

  function catalog(db) {
    const maps = {};
    const get = (type,id) => {
      maps[type] ??= new Map((db[type] || []).map(item=>[item.id,item]));
      return maps[type].get(id);
    };
    function context(state) {
      const s = normalized(state);
      const sc = get("species_classes",s.speciesClass);
      if (!state.species && sc?.archetype) s.species = sc.archetype;
      const forced = [get("origins",s.origin),...s.civics.map(id => get("civics",id))].flatMap(item=>item?.forced_traits || []);
      return {...s,conditionTrees:db.traditions || [],forced,
        conditionTraits:unique([sc?.base_trait, s.habitability, ...forced, ...s.traits].filter(Boolean)),
        planetClass:get("species_traits",s.habitability)?.planet_class || s.planetClass || ""};
    }
    function inspect(state) {
      const ctx = context(state), errors = [], unknowns = [], confirmed = new Set(), mods = {};
      const apply = (type,id,c = ctx) => {
        if (!id) return;
        const row = get(type,id);
        if (!row) { errors.push("缺失条目 " + id); return; }
        const result = check([row.potential,row.possible],c);
        if (result.confirmed) { add(mods,row.modifiers); confirmed.add(id); }
        errors.push(...result.errors);
        unknowns.push(...result.unknowns);
      };
      apply("authorities",ctx.authority);
      apply("origins",ctx.origin);
      let spent = 0;
      const axes = new Set();
      for (const id of ctx.ethics) {
        const e = get("ethics",id);
        if (axes.has(e?.category)) errors.push("思潮互斥");
        axes.add(e?.category);
        spent += e?.cost || 0;
        apply("ethics",id);
      }
      if (spent > 3) errors.push("思潮超出预算");
      if (ctx.civics.length > (ctx.thirdSlot ? 3 : 2) || unique(ctx.civics).length !== ctx.civics.length) errors.push("理念槽冲突");
      for (const id of ctx.civics) apply("civics",id,{...ctx,civics:ctx.civics.filter(x=>x!==id)});
      const forced = [ctx.origin,...ctx.civics].filter(id=>confirmed.has(id))
        .flatMap(id=>get(id===ctx.origin ? "origins" : "civics",id)?.forced_traits || []);
      const sc = get("species_classes",ctx.speciesClass), arch = ctx.species;
      const machine = arch === "MACHINE";
      const maxPoints = (sc?.trait_points ?? (machine ? 1 : 2)) + (machine ?
        (mods.MACHINE_species_trait_points_add || 0)+(mods.ROBOT_species_trait_points_add || 0) :
        (mods.BIOLOGICAL_species_trait_points_add || 0)+(arch === "LITHOID" ? mods.LITHOID_species_trait_points_add || 0 : 0));
      const maxPicks = (sc?.max_traits ?? 5)+(machine ? (mods.MACHINE_species_trait_picks_add || 0)+(mods.ROBOT_species_trait_picks_add || 0)
        : mods.BIOLOGICAL_species_trait_picks_add || 0);
      let picks = 0, points = 0;
      if (unique(ctx.traits).length !== ctx.traits.length) errors.push("特质重复");
      const matches = (values,allowed) => !allowed?.length || allowed.some(x => values.includes(x));
      for (const id of ctx.conditionTraits) {
        const t = get("species_traits",id);
        if (!t) { errors.push("缺失特质 " + id); continue; }
        if (ctx.forced.includes(id) && !forced.includes(id)) continue;
        if (ctx.traits.includes(id) && !ctx.forced.includes(id) && !t.is_innate && !t.is_habitability) {
          const cost = t.cost - Number(id==="trait_auto_mod_robotic" && ctx.origin==="origin_mechanists");
          points += cost;
          if (cost) picks++;
          if (!t.selectable || (!ctx.showAdvTraits && !t.is_initial) ||
              !matches([arch],t.allowed_archetypes) || !matches([ctx.speciesClass],t.species_classes) ||
              !matches([ctx.planetClass],t.allowed_planet_classes) || !matches([ctx.origin],t.allowed_origins) ||
              !matches(ctx.civics,t.allowed_civics) || !matches(ctx.ethics,t.allowed_ethics) ||
              t.forbidden_origins?.includes(ctx.origin) || t.forbidden_civics?.some(x => ctx.civics.includes(x)) ||
              t.forbidden_ethics?.some(x => ctx.ethics.includes(x)) || (t.category === "overtuned" && ctx.origin !== "origin_overtuned")) {
            errors.push("特质前置未满足 " + id);
            continue;
          }
        }
        if (t.opposites?.some(other => ctx.conditionTraits.includes(other))) errors.push("特质互斥 " + id);
        add(mods,t.modifiers);
        confirmed.add(id);
      }
      if (points > maxPoints || picks > maxPicks) errors.push("特质超出预算");
      return {ctx,mods,confirmed,errors,unknowns,ok:!errors.length,budget:{points,picks,maxPoints,maxPicks}};
    }

    function prepare(state,opts = {}) {
      const opening = opts.stages?.T0 ?? opts.stages?.[0];
      if (opening) {
        state = {...state};
        for (const k of ["species","speciesClass","traits","ethics","origin","habitability","shipCategory"])
          if (opening[k] !== undefined) state[k] = opening[k];
      }
      const phases = fromState(state,opts.stages);
      const errors = [], unknowns = [], actions = [], planned = new Map(), events = [];
      let last = [];
      for (const p of phases) {
        const locked = last.filter(id => get("civics",id)?.removable === false && !p.civics.includes(id));
        const newLocked = p.civics.filter(id => !last.includes(id) && get("civics",id)?.removable === false);
        if (p.id !== "T0" && (locked.length || newLocked.length)) {
          errors.push("不可改革锁定理念 " + [...locked,...newLocked].join());
          p.civics = [...last];
        }
        last = p.civics;
        const info = inspect({...state,...p,traditions:[],ascensionPerks:[]});
        errors.push(...info.errors);
        unknowns.push(...info.unknowns);
        const {ctx,mods,confirmed} = info;
        ctx.civics = ctx.civics.filter(id => confirmed.has(id));
        if (!confirmed.has(ctx.origin)) ctx.origin = "";
        for (const [key,id] of Object.entries(p.policies)) {
          if (!id) continue;
          const cat = get("policies",key), policy = cat?.options.find(o=>o.id===id);
          if (!policy) { errors.push("缺失政策 " + id); continue; }
          const result = check([cat.potential,cat.allow,policy.potential,policy.valid],ctx);
          if (result.confirmed) { add(mods,policy.modifiers); confirmed.add(id); }
          else unknowns.push("政策待核实 " + id);
        }
        for (const id of p.tenets) {
          const t = get("tenets",id);
          if (!t) { errors.push("缺失信条 " + id); continue; }
          const rank = e => e.includes("_absolute_") ? 3 : e.includes("_fanatic_") ? 2 : 1;
          const axis = e => e.replace(/_(absolute|fanatic)_/,"_");
          if (t.ethics?.length && !t.ethics.some(e=>ctx.ethics.some(x=>axis(x)===axis(e)&&rank(x)>=rank(e)))) continue;
          if (!check([t.potential],ctx).confirmed || (t.source_civic && !confirmed.has(t.source_civic))) {
            unknowns.push("信条前置待核实 " + id);
            continue;
          }
          const tier = t.tiers[(ctx.tenetTier || 1)-1];
          for (const block of tier?.country || []) {
            if (block.dynamicMult || block.fixKey || !check([block.potential],ctx).confirmed) continue;
            add(mods,block.modifiers);
            confirmed.add(id);
          }
        }
        add(mods,opts.modifiers);
        for (const order of p.traditions) {
          const tree = get("traditions",order.id);
          if (!tree) { errors.push("缺失传统 " + order.id); continue; }
          if (planned.get(tree.id) === "complete" || planned.get(tree.id) === order.mode) continue;
          if (!planned.has(tree.id) && planned.size >= 7) { errors.push("传统超过七棵"); continue; }
          planned.set(tree.id,order.mode);
          actions.push({phase:p.id,tree,mode:order.mode});
        }
        const mechanics = opts.mechanics?.(ctx,confirmed) || [];
        events.push({p,ctx,mods,mechanics,facts:profile(ctx),budget:info.budget});
      }
      return {phases,events,actions,errors:unique(errors),unknowns:unique(unknowns),get};
    }
    return {get,inspect,prepare};
  }


  function progressModel(plan) {
    const {get,actions} = plan;
    const learned = {}, perks = [], completed = [], history = [], mods = {};
    const pending = new Set(actions), uncertain = new Set(), notes = new Set();
    let bought = 0, bank = 0, ascensionYear = null, ascensionConfirmed = null, next;
    function context(event) {
      return {...event.ctx,traditions:Object.keys(learned),traditionNodes:learned,ascensionPerks:perks};
    }
    function apply(node,event,confirmed) {
      if (!confirmed || !node) return;
      const f = event.facts;
      const swap = node.swaps?.find(s=>s.target === f.group) || (f.gestalt && node.swaps?.find(s=>s.target === "gestalt"));
      if (!swap || swap.inherit_effects) add(mods,node.modifiers);
      if (swap) add(mods,swap.modifiers);
    }
    function select(event,year) {
      const p = event.p, ctx = context(event);
      while (perks.length < completed.length+Number(p.ascensionTheory) && perks.length < p.ascensionPerks.length) {
        const id = p.ascensionPerks[perks.length], perk = get("ascension_perks",id);
        if (!perk || perks.includes(id)) { notes.add("飞升不存在或重复 " + id); break; }
        const required = id === "ap_arcology_project" && ctx.civics.some(k=>k.startsWith("civic_megacity_architects")) ? 1 : perk.required_prev_perks;
        if (perks.length < required && !perk.exempt_origins?.includes(ctx.origin)) break;
        const ok = check([perk.potential,perk.possible],ctx);
        if (!ok.ok) { notes.add("飞升前置未满足 " + id); break; }
        if (ok.confirmed) add(mods,perk.modifiers);
        else uncertain.add(id);
        perks.push(id);
        history.push({year,perk:id,confirmed:ok.confirmed});
      }
      next = null;
      for (const action of pending) {
        const {phase,tree} = action, id = tree.id;
        if (phase > p.id) break;
        const keys = paths[id];
        if (id === "tradition_cybernetics_assimilator" && !event.facts.assimilator) continue;
        if (id === "tradition_cybernetics" && event.facts.assimilator) continue;
        if (keys && !keys.some(k=>ctx.origin === k || perks.includes(k) || ctx.civics.includes(k))) continue;
        if (!learned[id]) {
          const result = check([tree.potential],ctx);
          if (!result.ok) continue;
          if (!result.confirmed || (keys && !keys.some(k=>ctx.origin===k || ctx.civics.includes(k) ||
            (perks.includes(k) && !uncertain.has(k))))) uncertain.add(id);
          next = {action,node:tree.adopt,confirmed:!uncertain.has(id)};
        } else {
          for (const node of tree.traditions) {
            if (learned[id].includes(node.id)) continue;
            const result = check([node.possible],ctx);
            if (!result.ok) continue;
            if (!result.confirmed) uncertain.add(node.id);
            next = {action,node,confirmed:!uncertain.has(id) && result.confirmed};
            break;
          }
        }
        if (next) break;
      }
    }
    function spend(unity,size,event,year) {
      bank += unity;
      let changed = false;
      while (next) {
        const cost = (300+(8*bought)**1.8)*size.tradition*factor((event.mods.tradition_cost_mult||0)+(mods.tradition_cost_mult||0));
        if (bank < cost) break;
        const {action,node,confirmed} = next, {tree,mode} = action, id = tree.id;
        bank -= cost;
        bought++;
        changed = true;
        apply(node,event,confirmed);
        history.push({year,tree:id,node:node.id,cost,confirmed});
        if (!learned[id]) learned[id] = [];
        else learned[id].push(node.id);
        if (mode === "opener") pending.delete(action);
        else if (learned[id].length === tree.traditions.length) {
          pending.delete(action);
          completed.push(id);
          const complete = confirmed && !learned[id].some(n=>uncertain.has(n));
          apply(tree.finish,event,complete);
          if (tree.is_ascension_tree && ascensionYear === null) {
            ascensionYear = year;
            ascensionConfirmed = complete;
          }
        }
        select(event,year);
      }
      return changed;
    }
    function snapshot() {
      return {bought,unityStock:bank,opened:Object.keys(learned),completed:[...completed],perks:[...perks],
        ascensionYear,ascensionConfirmed};
    }
    return {mods,select,spend,snapshot,history,uncertain,notes};
  }

  // 岗位分配、殖民节奏、技术扩散和维护压力均为可替换情景假设，不是游戏 defines。
  const jobs = [...resources,"science","unity"];
  const mixes = {
    mixed:   [11,17,19,12,12, 5,16, 8],
    basic:   [ 8,60,32, 0, 0, 0, 0, 0],
    forge:   [ 0, 0, 0, 0,100,0, 0, 0],
    research:[ 0, 0, 0, 0, 0, 0,100,0],
    unity:   [ 0, 0, 0, 0, 0, 0, 0,100],
    trade:   [ 0, 0, 0, 0, 0,100,0, 0],
    factory: [ 0, 0, 0,100,0, 0, 0, 0],
  };
  function portfolio(f,opts,scenario) {
    const support = f.goods && !f.gestalt ? "factory" : "basic";
    const types = ["mixed","basic","forge",support,"unity","research","basic",
      f.group === "corporate" ? "trade" : "basic","research","forge","basic","unity",support,"research","forge","basic"];
    const start = [2200,2205,2212,2215,2217,2221,2226,2232,2237,2243,2248,2253,2259,2265,2270,2276];
    const template = opts.portfolio || types.map((type,i)=>({type,year:start[i]}));
    const worlds = template.map((w,i)=>{
      const type = w.type || "mixed";
      if (!mixes[type] && !w.shares) throw new RangeError("未知功能星 " + type);
      const shares = w.shares ? jobs.map(k=>w.shares[k] || 0) : [...mixes[type]];
      if (!w.shares) {
        if (!f.goods) { shares[6] += shares[3]*0.6; shares[4] += shares[3]*0.4; shares[3] = 0; }
        if (f.gestalt) { shares[0] += shares[5]; shares[5] = 0; }
        if (f.robotic || f.lithoid) { shares[f.robotic ? 0 : 1] += shares[2]; shares[2] = 0; }
        if (f.catalytic || f.bio) {
          const x = shares[1]*(f.catalytic ? (f.hive ? 0.5 : 1) : 0.3);
          shares[1] -= x; shares[2] += x;
          if (f.catalytic && !f.robotic && type === "mixed") {
            shares[2] += shares[5]+shares[0]*0.6;
            shares[5] = 0; shares[0] *= 0.4;
          }
        }
      }
      const total = shares.reduce((a,b)=>a+b,0);
      if (!(total > 0) || shares.some(n=>n<0)) throw new RangeError("岗位比例必须非负且总和大于零");
      return {type,year:w.year ?? 2200,pop:w.pop ?? (i ? 400 : 3000),growth:w.growth ?? (f.robotic ? 3 : 4),
        habitability:w.habitability ?? (i ? 0.85 : 1),districts:w.districts || 0,cap:w.cap ?? 9000,
        shares:shares.map(v=>v/total)};
    }).sort((a,b)=>a.year-b.year);
    if (!worlds.length || worlds[0].year !== 2200) throw new RangeError("需要一颗开局星球");
    if (scenario.worlds < 0 && worlds.length > 1) worlds.splice(1,1);
    if (scenario.worlds > 0) worlds.push({...worlds[0],year:2210,pop:400,habitability:0.8,districts:1});
    return worlds;
  }

  // 先在各功能星分配岗位，再按产出与劳动力两个独立乘区核算。住房决定已建区划下限。
  function jobsOf(worlds,year,m) {
    const workers = Array(jobs.length).fill(0), planets = [];
    let pop = 0, districts = 0;
    for (const w of worlds) {
      if (w.year > year) continue;
      const habitability = clamp(w.habitability+(m.pop_environment_tolerance||0),0,1);
      w.districts = Math.max(w.districts, Math.ceil(w.pop*factor(m.pop_housing_usage_mult)/400));
      const count = w.pop*(0.5+0.5*habitability)/100;
      for (let i=0;i<workers.length;i++) workers[i] += w.shares[i]*count;
      pop += w.pop;
      districts += w.districts;
      planets.push(w);
    }
    return {workers,planets,pop,districts,colonies:planets.length};
  }


  function economy(event,worlds,year,m,tech,scenario,opts) {
    const f = event.facts, age = year-2200, v = k=>m[k] || 0;
    const assignment = jobsOf(worlds,year,m), {workers,colonies,pop,districts} = assignment;
    const systems = (opts.systems ?? 1)+Math.floor(age*(opts.expansion ?? 0.7));
    const branches = opts.branches ?? (f.group === "corporate" ? Math.floor(age/9) : 0);
    const infrastructure = {pop,colonies,districts,systems,branches};
    const happiness = f.gestalt ? 0 : v("pop_happiness")+v(f.lithoid ? "lithoid_pop_happiness" : "biological_pop_happiness");
    const additive = v("planet_jobs_produces_mult")+tech+0.4*happiness+0.006*v("planet_stability_add");
    const bonus = v("pop_bonus_workforce_mult");
    function output(i,base,category,work,extra = 0) {
      const specialist = i >= 3 && i !== 5;
      const strata = f.gestalt ? (specialist ? "complex_drone" : "simple_drone") : (specialist ? "specialist" : "worker");
      const production = additive+v("planet_jobs_"+strata+"_produces_mult")+v("planet_jobs_"+jobs[i]+"_produces_mult")
        +v("planet_"+category+"_produces_mult")+v("planet_"+category+"_"+jobs[i]+"_produces_mult")+(i===7 ? 0 : v("country_"+jobs[i]+"_produces_mult"));
      const labor = bonus+v("pop_cat_"+strata+"_bonus_workforce_mult")+work+
        v(specialist ? "specialist_and_complex_drone_cat_bonus_workforce_mult" : "worker_and_simple_drone_cat_bonus_workforce_mult");
      return workers[i]*(base+extra)*factor(production)*factor(labor);
    }
    const researchers = f.gestalt ? "pop_calculator_" : "pop_";
    const fieldWork = ["physicist","biologist","engineer"].reduce((n,k)=>n+v(researchers+k+"_bonus_workforce_mult")+v(k+"_jobs_bonus_workforce_mult"),0)/3;
    const fields = ["physics","society","engineering"];
    const researchSpeed = factor(v("research_speed_mult")+v("all_technology_research_speed")+
      fields.reduce((n,k)=>n+v("country_"+k+"_tech_research_speed")+v(k+"_research_speed_mult"),0)/3);
    const alloyJobs = f.gestalt ? "pop_fabricator" : "pop_foundry";
    const artisan = f.gestalt ? "pop_artisan_drone" : "pop_artisan";
    const production = {
      energy:output(0,6,"technician",v("technician_jobs_bonus_workforce_mult")),
      minerals:output(1,4,"miners",v("miner_jobs_bonus_workforce_mult"),v("planet_miners_minerals_produces_add")),
      food:output(2,6,"farmers",v("farmer_jobs_bonus_workforce_mult")),
      consumer_goods:output(3,f.catalytic ? 7.5 : 6,"artisans",v(artisan+"_bonus_workforce_mult")+v("artisan_jobs_bonus_workforce_mult")),
      alloys:output(4,(f.machine ? 4 : 3)*(f.catalytic ? 1.25 : 1),"metallurgists",
        v(alloyJobs+"_bonus_workforce_mult")+v("foundry_jobs_bonus_workforce_mult"),v("planet_metallurgists_alloys_produces_add")),
      trade:output(5,6,"traders",v("trader_jobs_bonus_workforce_mult"),v("planet_traders_trade_produces_add"))*factor(v("trade_value_mult")),
      science:output(6,3,"researchers",fieldWork+v("researcher_jobs_bonus_workforce_mult")),
      unity:output(7,4,"bureaucrats",v("bureaucrat_jobs_bonus_workforce_mult")+v("priest_jobs_bonus_workforce_mult"),v("planet_bureaucrats_unity_produces_add")),
    };
    const stations = factor(v("station_gatherers_produces_mult"));
    production.energy += (12+systems*1.5)*stations;
    production.minerals += (25+systems*2.4)*stations;
    production.science += (9+systems*0.6)*factor(v("station_researchers_produces_mult"));
    production.unity += 6;
    production.trade += branches*6*factor(v("branch_office_value_mult"));
    // 机制表仅补岗位、特殊供给与触发时点，通用静态修正已在上面计算。
    let growthBonus = 0, maxPop = 0, escort = 0, battle = 0, earlyFactions = false;
    for (const {effects:e} of event.mechanics) {
      const early = Math.max(0,1-age/30);
      production.unity += (e.unity || 0)+(e.earlyUnity || 0)*early;
      production.science += (e.science || 0)+(e.lab || 0)*workers[6];
      production.minerals += (e.minerals || 0)*Math.min(3,1+age/20);
      production.alloys += (e.alloys || 0);
      production.trade += (e.trade || 0)*colonies;
      if (e.mutualAid) {
        for (const k of ["energy","minerals","food"]) production[k] += production.trade*0.27;
        production.unity += production.trade*0.1;
        production.trade *= 0.25;
      }
      earlyFactions ||= e.earlyFactions;
      growthBonus += (e.growth || 0)+(e.earlyGrowth || 0)*early;
      maxPop += e.maxPop || 0;
      escort += e.escort || 0;
      battle += (e.earlyCombat || 0)*early+(e.combat || 0);
    }
    const factions = f.gestalt || (age<10 && !earlyFactions) ? 0 : pop/100*0.14;
    production.unity += factions*factor(v("pop_factions_produces_mult"))*factor(v("pop_government_ethic_attraction")*0.5);
    production.unity *= factor(v("country_unity_produces_mult"));
    production.science *= researchSpeed;
    const net = {...production};
    const consumers = pop/100, maintenance = scenario.pressure*(1+age/20);
    net.energy -= (districts*0.8+colonies*3+maintenance*4)*factor(v("ships_energy_upkeep_mult"));
    net[f.robotic ? "energy" : f.lithoid ? "minerals" : "food"] -= consumers*factor(v("pop_upkeep_mult"));
    const inputs = workers[4]*(f.machine ? 8 : 6)*factor(v(alloyJobs+"_bonus_workforce_mult"))
      +workers[3]*6*factor(v(artisan+"_bonus_workforce_mult"));
    net[f.catalytic ? "food" : "minerals"] -= inputs*(f.catalytic ? 1.5 : 1);
    if (f.goods) net.consumer_goods -= consumers*(f.servitor ? 0.12 : 0.22);
    if (f.gestalt) net[f.machine ? "energy" : "minerals"] -= (workers[6]+workers[7])*(f.machine ? 3 : 4);
    else net.consumer_goods -= (workers[6]*1.5+workers[7]*2*factor(v("planet_bureaucrats_upkeep_mult")))*factor(v("planet_jobs_consumer_goods_upkeep_mult"));
    net.alloys -= (maintenance*(f.bio ? 0.3 : 1.4)+colonies*0.5)*factor(v("ships_upkeep_mult"));
    if (f.bio) net.food -= maintenance*4;
    add(net,opts.flows);
    const naval = factor(v("ship_fire_rate_mult")+v("owned_ship_fire_rate_mult")+escort)*factor(v("ship_weapon_damage"))
      *factor(0.3*v("ship_speed_mult")+0.3*(v("ship_military_speed_mult")+escort))
      *factor(0.35*v("ship_armor_mult")+0.4*v("ship_hull_mult")+0.2*v("country_naval_cap_mult"))
      /Math.max(0.25,1+v("starbase_shipyard_build_cost_mult"))*factor(battle+tech*0.5);
    const growth = f.robotic ? factor(v("planet_pop_assembly_mult"))*factor(-v("planet_pop_assembly_reduction")) :
      factor(v("logistic_growth_mult")+v("bonus_pop_growth_mult")+v("founder_species_growth_mult")
        +v(f.lithoid ? "lithoid_logistic_growth_mult" : "biological_logistic_growth_mult"));
    return {infrastructure,production,net,naval,additive,growth,growthBonus,maxPop,planets:assignment.planets};
  }

  function advancePopulation(eco,months) {
    let available = eco.maxPop ? Math.max(0,eco.maxPop-eco.infrastructure.pop) : Number.MAX_SAFE_INTEGER;
    for (const w of eco.planets) {
      const growth = (w.growth*eco.growth+eco.growthBonus/eco.planets.length)*months*(0.5+0.5*w.habitability);
      const gain = clamp(growth,0,Math.max(0,Math.min(available,w.cap-w.pop)));
      w.pop += gain;
      available -= gain;
    }
  }

  function tradeOrders(orders,month,market,stock,prices,options,deals) {
    for (const o of orders) {
      const start = ((o.year ?? 2200)-2200)*12+(o.month ?? 1)-1;
      if (start !== month && !(o.monthly && start < month && (o.until ?? 9999) >= 2200+Math.floor(month/12))) continue;
      const k = o.resource;
      if (!resources.includes(k) || k === "trade") throw new RangeError("不支持的交易资产 " + k);
      const price = prices[k] || 0;
      let deal = market.quote(k,Math.max(-stock[k],o.quantity),price,options);
      if (deal.quantity > 0 && deal.value > stock.trade) {
        let lo = 0, hi = deal.quantity;
        for (let i=0;i<24;i++) {
          const n = (lo+hi)/2;
          if (market.quote(k,n,price,options).value > stock.trade) hi = n;
          else lo = n;
        }
        deal = market.quote(k,lo,price,options);
      }
      prices[k] = deal.deviation;
      stock[k] += deal.quantity;
      stock.trade -= Math.sign(deal.quantity)*deal.value;
      deals.push({month,resource:k,...deal});
    }
  }


  const normal = {worlds:0,delay:0,pressure:1};
  function run(plan,rules,market,opts,scenario = normal,sampling = false) {
    const worlds = portfolio(plan.events[0].facts,opts,scenario), progress = progressModel(plan);
    const stock = {energy:500,minerals:500,food:300,consumer_goods:300,alloys:100,trade:100,...opts.stock};
    for (const k of resources) stock[k] = Math.max(0,stock[k]);
    const prices = {...opts.prices}, active = {}, alerts = [], deals = [], snapshots = {}, stages = {};
    const shortages = Object.entries(rules.shortages.resources);
    const end = sampling ? 2280 : opts.endYear ?? Math.max(2300,plan.phases.at(-1).year);
    const checkpoints = new Set(sampling ? years : [2200,2205,2225,...years,...(opts.checkpoints || []),end]);
    let index = -1, event, techBank = 0, eco, size, mods, tech, deficitMonths = 0;
    function refresh(year) {
      mods = add({...event.mods},progress.mods);
      for (const k in active) add(mods,active[k].modifiers);
      eco = economy(event,worlds,year,mods,tech,scenario,opts);
      size = empireSize(rules,eco.infrastructure,mods);
    }
    for (let year=2200;year<=end;year++) {
      if (eco?.maxPop) {
        // 培养容量已满时，新殖民者从旧星迁出，不能借殖民突破克隆上限。
        const used = eco.planets.reduce((n,w)=>n+w.pop,0);
        const arrival = worlds.reduce((n,w)=>n+(w.year===year ? w.pop : 0),0);
        if (arrival && used+arrival > eco.maxPop) {
          const keep = Math.max(0,eco.maxPop-arrival)/used;
          for (const w of eco.planets) w.pop *= keep;
        }
      }
      let entered = false;
      while (index+1 < 4 && year >= plan.phases[index+1].year+(index === 0 || index === 1 ? scenario.delay : 0)) {
        event = plan.events[++index];
        progress.select(event,year);
        for (const k in active) active[k] = shortageEffects(rules,event.ctx,k,active[k].progress);
        entered = true;
      }
      // 有效科研的累计量代理技术扩散。延迟同时影响科技收益和改革/飞升窗口。
      tech = Math.log1p(techBank/6000)*0.23;
      refresh(year);
      if (progress.spend(0,size,event,year)) refresh(year);
      if (checkpoints.has(year) || (entered && !sampling)) {
        const {production,net,naval,infrastructure} = eco;
        const supply = Math.max(0,net.alloys)+Math.min(stock.alloys/120,production.alloys*0.7);
        const readiness = (event.facts.bio ? supply*0.55+Math.max(0,net.food)/4 : supply)*naval;
        const snapshot = {year,stage:event.p.id,...infrastructure,size,science:production.science,
          effectiveResearch:production.science/size.tech,alloys:production.alloys,unity:production.unity,
          trade:production.trade,readiness,naval,deficitMonths};
        if (!sampling) Object.assign(snapshot,{...progress.snapshot(),net,production,stock:{...stock},prices:{...prices},
          additive:eco.additive,shortages:Object.fromEntries(Object.entries(active).map(([k,v])=>[k,{...v}])),
          planets:eco.planets.map(({type,pop,districts})=>({type,pop,districts}))});
        snapshots[year] = snapshot;
        if (entered && !sampling) stages[event.p.id] = snapshot;
      }
      if (year === end) break;
      const marketOpts = {...opts.market};
      let elapsed = 0;
      for (let month = 0; month < 12; month++) {
        const time = (year-2200)*12+month;
        if (opts.orders?.length) {
          marketOpts.feeModifier = (opts.market?.feeModifier || 0)+(mods.country_trade_fee || 0);
          tradeOrders(opts.orders,time,market,stock,prices,marketOpts,deals);
        }
        for (const k in prices) prices[k] = market.recover(prices[k],30,marketOpts);
        for (const k of resources) stock[k] = Math.max(0,stock[k]+eco.net[k]);
        if (year >= 2200+scenario.delay) techBank += eco.production.science/size.tech;
        let changed = progress.spend(eco.production.unity,size,event,year);
        let deficit = false;
        for (const [k,r] of shortages) {
          const short = !stock[k] && eco.net[k] < 0, prev = active[k];
          if (!short && !prev) continue;
          deficit ||= short;
          // M1 只记录初值和分段。恢复需重新积累一个月用量，避免减产后立即解除又触发。
          const buffer = Math.max(1,eco.production[k]-eco.net[k]);
          const delta = short ? (opts.shortageRate ?? 5) : stock[k] >= buffer ? -(opts.recoveryRate ?? 5) : 0;
          const level = prev ? clamp(prev.progress+delta,0,r.stages.at(-1).end) : r.initial_progress;
          if (prev?.progress === level) continue;
          const effect = shortageEffects(rules,event.ctx,k,level);
          if (effect) active[k] = effect;
          else delete active[k];
          if (prev?.id === effect?.id) continue;
          changed = true;
          if (!sampling) alerts.push({year,month:month+1,resource:k,stage:effect?.id || null,progress:level,modifiers:effect?.modifiers || {}});
        }
        if (deficit) deficitMonths++;
        elapsed++;
        // 每月结算库存，岗位只在年度、阶段、节点或短缺档位变化时重算。
        if (changed || month === 11) {
          advancePopulation(eco,elapsed);
          elapsed = 0;
          if (changed && month !== 11) refresh(year);
        }
      }
    }
    if (sampling) return snapshots;
    const {ascensionYear,ascensionConfirmed} = progress.snapshot();
    return {snapshots,stages,phases:plan.phases,ascensionYear,ascensionConfirmed,
      group:plan.events[0].facts.group,budget:plan.events[0].budget,
      purchases:progress.history,alerts,deals,errors:plan.errors,unknowns:unique([...plan.unknowns,...progress.uncertain,...progress.notes]),
      mechanics:plan.events.map(e=>({stage:e.p.id,entries:e.mechanics})),
      assumptions:["岗位、星球增长、技术扩散、局势月变化和战备按情景估算，未知前置仅预留排程，不计未确认修正"]};
  }

  function generator(seed) {
    let x = seed >>> 0;
    return () => {
      x = (x+0x6D2B79F5) >>> 0;
      let t = Math.imul(x^(x>>>15),1|x);
      t ^= t+Math.imul(t^(t>>>7),61|t);
      return ((t^(t>>>14))>>>0)/4294967296;
    };
  }
  function sample(plan,rules,market,opts) {
    const samples = opts.samples ?? 36, seed = opts.seed ?? 462;
    if (!Number.isInteger(samples) || samples < 1) throw new RangeError("采样次数必须是正整数");
    const random = generator(seed), runs = [];
    for (let i=0;i<samples;i++) {
      const scenario = {worlds:Math.floor(random()*3)-1,delay:Math.floor(random()*6),pressure:0.7+random()*1.3};
      runs.push(run(plan,rules,market,opts,scenario,true));
    }
    const checkpoints = {};
    let sensitivity = 0;
    for (const year of years) {
      const row = checkpoints[year] = {};
      for (const field of ["effectiveResearch","readiness","alloys","unity","pop"]) {
        const values = runs.map(s=>s[year][field]).sort((a,b)=>a-b);
        const at = n=>values[Math.round(n*(samples-1))];
        const p = row[field] = {p10:at(0.1),p50:at(0.5),p90:at(0.9)};
        if (field === "effectiveResearch" || field === "readiness")
          sensitivity += (p.p90-p.p10)/Math.max(1,p.p50,p.p90*0.5)/8;
      }
    }
    return {samples,seed,checkpoints,sensitivity,level:sensitivity<0.23?"低":sensitivity<0.5?"中":"高"};
  }
  function createEngine(db,rules = db.gameplay_defines) {
    const data = catalog(db), market = marketModel(rules);
    return {...data,market,fromState,
      empireSize:(stats,m)=>empireSize(rules,stats,m),
      simulate:(state,opts={})=>run(data.prepare(state,opts),rules,market,opts),
      monteCarlo:(state,opts={})=>sample(data.prepare(state,opts),rules,market,opts),
      project(state,opts={}) {
        const plan = data.prepare(state,opts);
        return {timeline:run(plan,rules,market,opts),rng:sample(plan,rules,market,opts)};
      }};
  }
  return {createEngine,fromState,benchmarks,empireSize,marketModel,shortageEffects,groupOf,paths,add};
})();
if (typeof module !== "undefined" && module.exports) module.exports = Timeline;
