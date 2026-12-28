"use strict";
// 引擎直接运行于 Node，无需 DOM。回归只传入已加载的数据和模板，另测浏览器桥接。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const T = require("../web/engine/timeline.js");
const S = require("../web/engine/scoring.js");
const close = (a,b,epsilon = 1e-8)=>assert.ok(Math.abs(a-b)<epsilon,a+" != "+b);
function finite(value) {
  if (typeof value === "number") assert.ok(Number.isFinite(value));
  else if (value && typeof value === "object") Object.values(value).forEach(finite);
}

module.exports = function checkM2(db,rules,templates,bridge) {
  const engine = S.createEngine(db,rules), sim = engine.simulation;
  const ids = new Set();
  for (const k of ["origins","civics","traditions","ascension_perks","species_traits","tenets","technologies"]) {
    for (const x of db[k]) ids.add(x.id);
  }
  for (const file of ["web/engine/timeline.js","web/engine/scoring.js","web/strength.js","tests/m2.cjs"]) {
    const text = fs.readFileSync(path.join(__dirname,"..",file),"utf8");
    for (const [,id] of text.matchAll(/["']((?:origin|civic|tradition|ap|trait|tenet|tech)_[a-z0-9_]+)["']/gi)) {
      assert.ok(ids.has(id),file+" 未找到 "+id);
    }
  }
  for (const entry of S.registry) {
    const source = entry.domain === "policies" ? db.policies.flatMap(p=>p.options) : db[entry.domain];
    assert.ok(source.some(x=>x.id===entry.id),entry.id);
    assert.ok(entry.reason && entry.basis && entry.groups.length);
    for (const id of entry.requires) assert.ok(ids.has(id),id);
  }
  for (const t of templates) {
    const s = t.state;
    for (const id of [s.origin,s.habitability,...s.civics,...s.traits,...s.traditions,...s.ascensionPerks,...s.tenets].filter(Boolean))
      assert.ok(ids.has(id),t.id+" 未找到 "+id);
  }
  const template = id=>templates.find(t=>t.id===id).state;
  const clone = template("clone_catalytic_rush"), hive = template("devouring_bio_swarm");
  const arc = template("arc_machine_modularity"), priests = template("memorial_psionic_unity");
  const weak = {species:"BIOLOGICAL",speciesClass:"HUM",origin:"origin_default",authority:"auth_democratic",
    ethics:["ethic_egalitarian","ethic_materialist","ethic_militarist"],civics:["civic_functional_architecture","civic_efficient_bureaucracy"],traits:[]};
  const parliament = {...weak,origin:"origin_shroudwalker_apprentice",civics:["civic_parliamentary_system","civic_beacon_of_liberty"],
    ethics:["ethic_spiritualist","ethic_egalitarian","ethic_pacifist"],traditions:["tradition_discovery","tradition_psionics_shroud"],ascensionPerks:["ap_one_vision"]};
  const stages = {
    T0:{traditions:[{id:"tradition_discovery",mode:"opener"}],policies:{economic_policy:"economic_policy_balanced"}},
    T1:{year:2218,authority:"auth_oligarchic",thirdSlot:true,civics:["civic_exalted_priesthood","civic_meritocracy","civic_memorialist"],
      tenets:["tenet_unism"],traditions:[{id:"tradition_discovery",mode:"complete"}],policies:{economic_policy:"economic_policy_military"}},
    T2:{year:2235,traditions:["tradition_psionics_shroud"]},T3:{year:2285},
  };
  const coop = {...weak,authority:"auth_corporate",civics:["civic_worker_coop","civic_free_traders"],
    ethics:["ethic_fanatic_egalitarian","ethic_materialist"],policies:{trade_policy:"trade_policy_mutual_aid"}};
  const robot = {...weak,civics:["civic_individual_machine_replication","civic_individual_machine_predictive_analysis"],speciesClass:"MACHINE",species:"MACHINE"};
  const servitor = {...arc,civics:["civic_machine_servitor","civic_machine_replication"]};
  const examples = {水生克隆:clone,毒圣:{...weak,origin:"origin_toxic_knights"},议会转祭司:parliament,灵能纪念:priests,
    工人合作社:coop,个体智械:robot,电弧智械:arc,失控机仆:servitor,噬杀生物舰:hive};
  const results = {};
  const started = performance.now();
  for (const [name,state] of Object.entries(examples)) {
    const before = JSON.stringify(state);
    const r = results[name] = engine.evaluate(state,state === parliament ? {stages} : {});
    assert.equal(JSON.stringify(state),before);
    assert.deepEqual(r.timeline.errors,[],name);
    assert.ok(r.mechanics[0].entries.length,name);
    assert.equal(r.rng.samples,36);
    assert.deepEqual(Object.keys(r.timeline.stages),["T0","T1","T2","T3"]);
    for (const year of [2215,2230,2250,2280]) {
      for (const {p10,p50,p90} of Object.values(r.rng.checkpoints[year])) assert.ok(p10<=p50 && p50<=p90);
      assert.ok(Object.values(r.timeline.snapshots[year].stock).every(n=>n>=0));
    }
    for (const id of ["rush","mp30","crisis25x","beginner"]) {
      const track = r.tracks[id];
      assert.ok(track.score>0 && track.score<100 && /^[SABCD]$/.test(track.grade));
      close(track.metrics.reduce((acc,m)=>acc+m.weight,0),100);
    }
    assert.ok(["低","中","高"].includes(r.apm.level) && r.apm.reasons.length);
    assert.ok(["低","中","高"].includes(r.rng.level));
    finite(r);
    console.log(name,...S.trackIds.map(k=>r.tracks[k].score.toFixed(2)+r.tracks[k].grade),
      "飞升",r.timeline.ascensionYear || "未完成",r.timeline.ascensionConfirmed===false ? "前置待确认" : "",
      "操作",r.apm.level,"离散度",r.rng.sensitivity.toFixed(3));
  }
  console.log("九组 × 36 轮及特质归因",Math.round(performance.now()-started),"ms");
  assert.equal(new Set(Object.values(results).map(r=>r.group)).size,5);
  assert.ok(results.工人合作社.mechanics[0].entries.some(x=>x.effects.mutualAid));
  const reform = results.议会转祭司.timeline;
  assert.equal(reform.stages.T1.year,2218);
  assert.equal(reform.stages.T3.year,2285);
  assert.equal(reform.phases[0].civics.length,2);
  assert.equal(reform.phases[1].civics.length,3);
  assert.equal(reform.phases[1].authority,"auth_oligarchic");
  assert.equal(reform.phases[1].policies.economic_policy,"economic_policy_military");
  assert.ok(reform.mechanics[1].entries.some(x=>x.id==="tenet_unism"));
  assert.equal(reform.snapshots[2215].bought,1);
  assert.equal(reform.snapshots[2230].bought,6);
  assert.equal(reform.ascensionYear,2235);
  assert.equal(reform.ascensionConfirmed,false);
  assert.equal(reform.snapshots[2230].ascensionConfirmed,null);
  assert.ok(reform.purchases.some(p=>p.tree==="tradition_psionics_shroud" && !p.confirmed));
  assert.ok(!reform.snapshots[2230].completed.includes("tradition_psionics_shroud"));
  const slow = sim.simulate(parliament,{stages,modifiers:{country_unity_produces_mult:-0.94}});
  assert.ok(slow.ascensionYear === null || slow.ascensionYear > reform.ascensionYear);
  const locked = sim.simulate(hive,{stages:{T1:{civics:["civic_hive_one_mind"]}}});
  assert.ok(locked.errors.some(s=>s.includes("锁定")));
  assert.ok(locked.phases[1].civics.includes("civic_hive_devouring_swarm"));
  assert.ok(results.噬杀生物舰.diagnostics.bottlenecks.some(x=>x.id==="locked"));


  const improved = {...weak,traits:["trait_unruly","trait_solitary","trait_intelligent","trait_rapid_breeders"]};
  const base = engine.evaluate(weak), best = engine.evaluate(improved);
  assert.ok(engine.inspect(improved).ok);
  assert.ok(!engine.inspect({...weak,traits:["trait_intelligent","trait_rapid_breeders"]}).ok);
  assert.ok(best.traitEfficiency.net>0 && best.traitEfficiency.cost>0);
  close(best.traitEfficiency.net,best.traitEfficiency.positive-best.traitEfficiency.cost);
  assert.ok(best.tracks.mp30.score > base.tracks.mp30.score);
  const explicit = engine.evaluate(weak,{samples:1,stages:[{traits:improved.traits},{},{},{year:2301}]});
  assert.equal(explicit.timeline.stages.T3.year,2301);
  assert.ok(explicit.traitEfficiency.net>0 && explicit.traitEfficiency.budget.points===1);
  for (const id of ["trait_unruly","trait_solitary","trait_deviants"]) {
    const eff = engine.evaluate({...weak,traits:[id]},{samples:2}).traitEfficiency;
    assert.ok(eff.cost>0 && eff.cost<2,id);
  }
  const raw = modifiers=>sim.simulate(weak,{modifiers,endYear:2200}).snapshots[2200].alloys;
  const current = raw({planet_jobs_produces_mult:2});
  const moreJobs = raw({planet_jobs_produces_mult:2,pop_bonus_workforce_mult:0.1})-current;
  const moreAdd = raw({planet_jobs_produces_mult:2.1})-current;
  assert.ok(moreJobs>2.5*moreAdd);
  assert.ok(Math.min(S.weights.alloys,S.weights.science,S.weights.unity)>S.weights.trade &&
    S.weights.trade===S.weights.consumer_goods && S.weights.trade>Math.max(S.weights.food,S.weights.minerals,S.weights.energy));
  const early = results.水生克隆, late = results.灵能纪念;
  assert.ok(early.timeline.ascensionYear && early.timeline.snapshots[2280].pop<=10000.001);
  assert.equal(early.timeline.purchases.filter(x=>x.tree==="tradition_cloning").length,6);
  assert.ok(early.timeline.purchases.some(x=>x.perk==="ap_engineered_evolution" && !x.confirmed));
  assert.ok(!early.timeline.purchases.some(x=>x.tree==="tradition_enmity" && x.year<early.timeline.ascensionYear));
  assert.ok(early.tracks.rush.score>late.tracks.rush.score+8);
  assert.ok(late.tracks.crisis25x.score>early.tracks.crisis25x.score+8);
  const fronts = S.pareto([early,late]);
  assert.ok(fronts.rush.includes(0) && fronts.crisis25x.includes(1));
  assert.deepEqual(sim.monteCarlo(weak),base.rng);
  assert.notDeepEqual(sim.monteCarlo(weak,{seed:463}).checkpoints,base.rng.checkpoints);
  const median = base.timeline.snapshots[2230].effectiveResearch;
  const ref = engine.evaluate(weak,{samples:2,benchmarks:{2230:{effectiveResearch:{p10:1,p50:median,p90:median*2}}}});
  close(ref.tracks.mp30.metrics[0].points,50);
  console.log("特质净收益 %",best.traitEfficiency.net.toFixed(3),"联机",base.tracks.mp30.score.toFixed(2),"→",
    best.tracks.mp30.score.toFixed(2),"独立/加算增量比",(moreJobs/moreAdd).toFixed(3));

  const unknown = {...db,civics:db.civics.map(c=>c.id==="civic_functional_architecture" ?
    {...c,possible:[{k:"unmodelled_trigger",op:"=",v:"yes"}],modifiers:{planet_jobs_produces_mult:1000}} : c)};
  const pending = T.createEngine(unknown,rules).inspect(weak);
  assert.ok(pending.ok && pending.unknowns.length && !pending.mods.planet_jobs_produces_mult);
  const size = sim.empireSize({pop:10000,colonies:4,districts:40,systems:25,branches:5});
  close(size.size,200); close(size.tech,1.2); close(size.tradition,1.2); close(size.edict,2); close(size.agenda,1.1);
  const a = base.timeline.snapshots[2200], b = base.timeline.snapshots[2280];
  assert.equal(a.size.size,50);
  assert.ok(b.pop>a.pop && b.colonies>a.colonies && b.size.size>a.size.size && b.size.tech>a.size.tech && b.size.tradition>a.size.tradition);
  close(b.effectiveResearch,b.science/b.size.tech);
  const one = type=>sim.simulate(weak,{portfolio:[{type,pop:3000,districts:10}],endYear:2200}).snapshots[2200];
  assert.ok(one("research").science>one("forge").science && one("forge").alloys>one("basic").alloys);
  assert.ok(one("trade").trade>one("unity").trade && one("unity").unity>one("trade").unity);
  console.log("规模",a.size.size,"→",b.size.size.toFixed(2),"科研与传统倍率",b.size.tech.toFixed(3));

  const normal = sim.simulate(weak,{endYear:2203}).snapshots[2203];
  const empty = (k,state=weak)=>sim.simulate(state,{endYear:2203,stock:{[k]:0},flows:{[k]:-1000}});
  for (const k of ["energy","minerals","food","consumer_goods","alloys"]) {
    const crisis = empty(k), end = crisis.snapshots[2203];
    assert.deepEqual(crisis.alerts.filter(x=>x.resource===k).map(x=>x.progress),[15,25,50,75]);
    assert.equal(end.shortages[k].progress,100);
    assert.equal(end.stock[k],0);
    if (k==="food") assert.ok(end.pop<normal.pop && end.unity<normal.unity);
    if (k==="minerals") assert.ok(end.alloys<normal.alloys);
    if (k==="consumer_goods") assert.ok(end.effectiveResearch<normal.effectiveResearch && end.unity<normal.unity);
    if (k==="alloys" || k==="energy") assert.ok(end.naval<normal.naval && end.readiness<normal.readiness);
  }
  const deficit = (state,k)=>T.shortageEffects(rules,state,k,25).modifiers;
  assert.equal(deficit(hive,"food").ship_weapon_damage,-0.4);
  assert.equal(deficit(hive,"energy").ship_weapon_damage,undefined);
  assert.equal(deficit(hive,"minerals").pop_calculator_physicist_bonus_workforce_mult,-0.5);
  assert.equal(deficit(arc,"energy").pop_calculator_physicist_bonus_workforce_mult,-0.5);
  assert.equal(deficit(clone,"food").pop_foundry_bonus_workforce_mult,-0.5);
  assert.equal(deficit(clone,"minerals").pop_foundry_bonus_workforce_mult,undefined);
  assert.ok(engine.evaluate({...clone,traits:[]},{samples:2,stock:{food:0},flows:{food:-2000}}).diagnostics.bottlenecks.some(x=>x.id==="food"));
  const recovery = sim.simulate(weak,{endYear:2206,stock:{food:0,trade:100000},flows:{food:-50},
    orders:[{year:2202,resource:"food",quantity:140,monthly:true}]});
  assert.equal(recovery.alerts.at(-1).stage,null);
  assert.ok(recovery.snapshots[2206].stock.food>0 && !recovery.snapshots[2206].shortages.food);
  console.log("赤字对照 2203",["food","consumer_goods","alloys"].map((k,i)=>{
    const field = ["pop","effectiveResearch","readiness"][i];
    return k+" "+normal[field].toFixed(2)+"→"+empty(k).snapshots[2203][field].toFixed(2);
  }).join(" "));

  const market = sim.market;
  const first = market.quote("food",500), second = market.quote("food",500,first.deviation);
  close(first.fee,0.3); close(first.deviation,10); close(first.average,1.365);
  close(market.quote("food",10,0,{feeModifier:-1}).fee,0.05);
  assert.ok(second.average>first.average);
  const receding = market.recover(second.deviation,30);
  assert.ok(receding>0 && receding<second.deviation);
  close(market.recover(receding,30),market.recover(second.deviation,60));
  close(market.recover(400,5400),0); close(market.recover(-80,5400),0);
  assert.ok(market.recover(-30,30)<0 && market.recover(-30,30)>-30);
  assert.ok(market.recover(50,30,{internal:false})<market.recover(50,30));
  const gentle = market.lowSlippage("food");
  assert.ok(gentle.quantity>0 && gentle.basis.includes("推导"));
  close(market.recover(gentle.deviation,30),0);
  assert.ok(market.lowSlippage("food",0,{sell:true}).quantity<0);
  assert.ok(market.lowSlippage("alloys").quantity<gentle.quantity);
  const orders = sim.simulate(weak,{endYear:2202,checkpoints:[2201],stock:{trade:20000},orders:[
    {resource:"food",quantity:500},{resource:"food",quantity:500,month:2}]});
  assert.ok(orders.deals[1].average>orders.deals[0].average);
  assert.ok(orders.snapshots[2202].prices.food<orders.snapshots[2201].prices.food);
  const reduced = sim.simulate({...weak,traditions:["tradition_mercantile"]},{endYear:2226,
    orders:[{resource:"food",quantity:1},{year:2225,resource:"food",quantity:1}]});
  close(reduced.deals[0].fee,0.3); close(reduced.deals[1].fee,0.2);
  const insolvent = sim.simulate(weak,{endYear:2201,stock:{trade:1},orders:[{resource:"alloys",quantity:500}]});
  assert.ok(insolvent.deals[0].value<=1 && insolvent.deals[0].quantity<1);
  console.log("食物均价",first.average,second.average,"偏移",second.deviation,"→",receding.toFixed(3),"月参考",gentle.quantity);


  const options = {track:"mp30",samples:8,modifiers:{planet_jobs_produces_mult:1.4,empire_size_mult:1.5,country_unity_produces_mult:-0.85}};
  const advice = engine.diagnoseBuild(weak,options);
  for (const code of ["size","unity","dilution"]) assert.ok(advice.bottlenecks.some(x=>x.id===code));
  assert.equal(advice.suggestions.length,3);
  assert.equal(new Set(advice.suggestions.map(x=>x.to)).size,3);
  for (const rec of advice.suggestions) {
    const trial = {...weak,[rec.key]:weak[rec.key].map(x=>x===rec.from ? rec.to : x)};
    const checked = engine.inspect(trial);
    assert.ok(checked.ok && checked.confirmed.has(rec.to) && !checked.unknowns.length);
    assert.ok(rec.delta.score>0 || rec.delta.yearsEarlier>0);
    const actual = engine.evaluate(trial,options);
    close(actual.tracks.mp30.score,rec.after.score);
    close(actual.timeline.snapshots[2230].effectiveResearch,rec.after.effectiveResearch2230);
    close(actual.timeline.snapshots[2230].alloys,rec.after.alloys2230);
    console.log("建议",rec.from,"→",rec.to,rec.before.score.toFixed(3),"→",rec.after.score.toFixed(3));
  }
  const legacy = bridge(weak,rules);
  assert.equal(legacy.engineVersion,S.engineVersion);
  assert.equal(legacy.rows.length,4);
  for (const key of ["overall","focus","group","detail","raw","timeline","rng","apm","diagnostics"]) assert.ok(legacy[key]!==undefined,key);
  close(legacy.tracks.mp30.score,engine.evaluate(weak,{samples:3}).tracks.mp30.score);
  close(bridge(improved,rules).raw,legacy.raw);
  assert.ok(bridge(improved,rules).traitEfficiency.net>0);
  console.log("PASS M2 五组政体、时间轴、规模、市场、短缺、确定性分位、赛道、建议复算及强度桥接");
};
