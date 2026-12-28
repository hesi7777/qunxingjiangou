"use strict";
// 在项目根目录运行 node tests/regression.cjs。只读真实 JSON，不依赖浏览器或第三方包。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const web = path.join(__dirname, "../web");
const read = file => fs.readFileSync(path.join(web, file), "utf8");
const files = fs.readdirSync(path.join(web, "data")).filter(f => f.endsWith(".json"));
// 规则与指纹单独核验并参与资源版本计算。规则由强度模块按需请求。
const runtimeFiles = files.filter(f => !["gameplay_defines.json", "source_manifest.json"].includes(f));
const logicOnly = process.argv.includes("--logic");
const refreshAssets = process.argv.includes("--refresh-assets");
assert.ok(!(refreshAssets && logicOnly),"刷新资源版本前必须执行完整回归");
const digest = data => require("node:crypto").createHash("sha256").update(data).digest("hex").slice(0,16);
const fingerprints = new Map();

function verifyTexts(data, file) {
  if (!data || typeof data !== "object") return;
  for (const key of Object.keys(data)) {
    const value = data[key];
    if (typeof value === "object") verifyTexts(value,file);
    else if (typeof value === "string" && (key==="name" || key==="desc" || key==="effect_desc")) {
      assert.doesNotMatch(value,/\$[^$\s]+\$|§\w|object at 0x/,file+" "+(data.id||"")+"."+key);
    }
  }
}

function readDataset(file) {
  const raw = read(file);
  const data = JSON.parse(raw);
  if (!logicOnly) verifyTexts(data,file);
  if (refreshAssets) fingerprints.set(path.basename(file),digest(raw));
  return data;
}

const nodes = new Map();
function get(selector) {
  if (!nodes.has(selector)) {
    const handlers = {};
    nodes.set(selector, {
      hidden: false, value: "", textContent: "", innerHTML: "", dataset: {},
      classList: { toggle() {}, add() {}, remove() {} },
      addEventListener(type, handler) { handlers[type] = handler; },
      insertAdjacentHTML(where, html) {
        assert.equal(where, "beforeend");
        this.innerHTML += html;
      },
      emit(type, options = {}) { return handlers[type]({target: this, ...options}); },
      focus() {}, setAttribute() {}, getAttribute() {}, querySelectorAll: () => [],
      querySelector: sub => get(selector + " " + sub)
    });
  }
  return nodes.get(selector);
}
const document = get("document");
document.querySelector = get;
document.documentElement = get("html");
const requests = {};
const fail = new Set();
const context = vm.createContext({
  document, location: {hash: ""}, history: {replaceState() {}}, navigator: {connection: {saveData: false}},
  logicOnly,
  runtimeFiles,
  checkM1: db => require("./m1.cjs")(db, readDataset("data/gameplay_defines.json"), readDataset("data/source_manifest.json")),
  checkM2: (db,templates,bridge) => require("./m2.cjs")(db,readDataset("data/gameplay_defines.json"),templates,bridge),
  console, assert, files, fail, requests, TextEncoder, TextDecoder, btoa, atob, Blob,
  setTimeout: (fn, ms) => ms === 500 || ms === 0 ? setTimeout(fn, 0) : setTimeout(fn, ms).unref(),
  clearTimeout, scrollTo() {},
  async fetch(url) {
    const file = url.split("?")[0];
    requests[file] = (requests[file] || 0) + 1;
    if (fail.has(file)) return {ok:false,status:404};
    if (file === "./data/meta.json" && requests[file] === 1) return {ok:false,status:503};
    return {ok:true,json: () => readDataset(file)};
  }
});
context.window = context;
const html = read("index.html");
vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], context);
const scripts = [...html.matchAll(/<script src="\.\/((?:engine\/)?[\w-]+\.js)\?v=[\w.-]+" defer><\/script>/g)].map(m=>m[1]);
assert.deepEqual(scripts, ["conditions.js","engine/timeline.js","engine/scoring.js","strength.js","campaign.js","campaign-ui.js","app.js"]);
for (const filename of scripts) {
  const source = read(filename);
  const code = filename === "app.js" ? source.split("\ninit().catch(")[0] : source;
  vm.runInContext(code, context, {filename});
}
async function verify() {
  const idle = [];
  window.requestIdleCallback = fn => idle.push(fn);
  await init();
  for (const task of idle) await task();
  assert.equal(requests["./data/meta.json"], 2);
  assert.equal(Object.keys(requests).length, CORE_FILES.length);
  assert.deepEqual(CORE_FILES, window.__coreFiles);
  assert.equal([...ALL_DATA_FILES].sort().join(), runtimeFiles.map(f=>f.slice(0,-5)).sort().join());
  const initial = JSON.stringify(STATE);
  // 索引按数组失效，重复 ID 和旧版 find 一样取第一条。
  const first = {id:"same",name:"first"};
  const replacement = {id:"same",name:"second"};
  assert.equal(findById([first,replacement],first.id),first);
  assert.equal(findById([replacement],first.id),replacement);
  const oldValidity = checkItemValidity;
  let evaluated = 0;
  checkItemValidity = (...args) => { evaluated++; return oldValidity(...args); };
  $("#civicSearch").value = "no_such_civic_for_test";
  renderCivicList();
  assert.equal(evaluated,0);
  checkItemValidity = oldValidity;
  $("#civicSearch").value = "";
  // 传入与全局构筑不同的只读上下文，验证三态逻辑和未知条件的去向。
  const ctx = Object.freeze({...STATE, origin:"test_origin", authority:"auth_hive_mind"});
  const yes = {k:"has_origin",v:ctx.origin};
  const no = {k:"is_hive_empire",v:"no"};
  const unknown = {k:"unmodeled_test",v:"yes"};
  const check = (...items) => evalConditionTri(items, ctx);
  for (const k of Object.keys(BOOL_TRIGGERS)) {
    for (const build of [ctx, STATE]) {
      const results = ["yes","no"].map(v => evalConditionTri([{k,v}],build).status);
      assert.deepEqual(results.sort(),["false","true"],k);
    }
  }
  assert.equal(check(yes).status,"true");
  assert.equal(check(no).status,"false");
  assert.equal(check(yes,unknown).status,"unknown");
  assert.equal(check(unknown,no).status,"false");
  assert.equal(check({k:"AND",v:[unknown,yes]}).status,"unknown");
  assert.equal(check({k:"OR",v:[unknown,yes]}).status,"true");
  assert.equal(check({k:"OR",v:[unknown,no]}).status,"unknown");
  assert.equal(check({k:"has_technology",v:"tech_corvettes"}).status,"unknown");
  const warContext=Object.freeze({...ctx,knownTech:new Set(["tech_corvettes"]),atWar:true,disabledDlc:["has_nemesis"]});
  assert.equal(evalConditionTri([{k:"has_technology",v:"tech_cruisers"}],warContext).status,"false");
  assert.equal(evalConditionTri([{k:"has_technology",v:"tech_corvettes"},{k:"is_at_war",v:"yes"}],warContext).status,"true");
  assert.equal(evalConditionTri([{k:"has_nemesis",v:"yes"}],warContext).status,"false");
  for (const k of ["NOR","NOT"]) {
    assert.equal(check({k,v:[unknown]}).status,"unknown");
    assert.equal(check({k,v:[yes]}).status,"false");
    assert.equal(check({k,v:[no]}).status,"true");
  }
  assert.equal(evalConditionNode([yes,unknown],ctx).ok,true);
  const gated = getTenetEffective({tiers:[{country:[
    {potential:[yes,unknown],modifiers:{test:5}},
    {potential:[yes],modifiers:{test:1}}
  ]}]},1,ctx);
  assert.equal(gated.mods.test,1);
  assert.deepEqual(gated.unknowns,[unknown.k]);
  assert.equal(JSON.stringify(STATE),initial);

  // 锁定 v4.6.2 的分档、评分系数与政体分组，避免拆分后重复计分。
  for (const [i,cut] of [0.8,2,3.5,5].entries()) {
    assert.equal(tier46Overall(cut-0.001),"DCBA"[i]);
    assert.equal(tier46Overall(cut),"CBAS"[i]);
  }
  const scoreFor = (mods,ctx={},warnings=[]) => scoreBuild(mods,warnings,{
    ctx, speciesTraits:DB.species_traits, hasWeapon:false, formatModifierValue,
  });
  const close = (value,target) => assert.ok(Math.abs(value-target)<1e-9, value+" != "+target);
  close(sumMods({country_naval_cap_add:5,ship_fire_rate_mult:.1},["country_naval_cap_add","ship_fire_rate_mult"]),.2);
  close(scoreFor({planet_jobs_produces_mult:0.1}).raw,0.1);
  close(scoreFor({all_technology_research_speed:0.1}).raw,0.072);
  close(scoreFor({ship_weapon_damage:0.1}).raw,0.144);
  close(scoreFor({empire_size_pops_mult:-0.1}).raw,0.2);
  close(scoreFor({}, {}, ["冲突"]).raw,-0.6);
  const servitor = {civics:["civic_machine_servitor"]};
  close(scoreFor({}, {...servitor,authority:"auth_machine_intelligence"}).raw,1);
  close(scoreFor({}, {...servitor,species:"MACHINE"}).raw,0);

  // 对全部动态信条倍率单独打开门控，确保只显示说明，不计入静态加成。
  let dynamicTenets=0;
  for (const tn of DB.tenets) for (const tier of tn.tiers) {
    for (const [scope,blocks] of Object.entries(tier)) for (const block of blocks) {
      if (!block.dynamicMult) continue;
      const sample = {tiers:[{[scope]:[{...block,potential:null}]}]};
      const result = getTenetEffective(sample,1,ctx);
      assert.deepEqual(result.mods,{});
      assert.equal(result.scopeEffects.length,0);
      assert.equal(result.dynamicNotes.length,1);
      dynamicTenets++;
    }
  }
  assert.equal(dynamicTenets,82);
  if (logicOnly) {
    assert.equal(Object.keys(requests).length,CORE_FILES.length);
    console.log("PASS 布尔触发器",Object.keys(BOOL_TRIGGERS).length,"个，三态、评分、信条倍率",dynamicTenets,"项，仅读取核心数据",CORE_FILES.length,"组");
    return;
  }

  const cat = "districts";
  STATE.activeView = "codex";
  STATE.codexCat = cat;
  fail.add("./data/districts.json");
  await loadViewData("codex", [cat], renderCodex);
  assert.equal($("#codexLoadError").hidden,false);
  assert.equal(requests["./data/districts.json"],1);
  fail.clear();
  await $("#codexLoadError button").onclick();
  assert.ok($("#codexLoadError").hidden);
  assert.match($("#codexGrid").innerHTML,/可转换为/);
  // 只按需请求。并发打开同一数据时共用请求，切换到其他分类后不允许旧响应覆盖。
  assert.equal(loadedFiles.size,CORE_FILES.length+1);
  STATE.codexCat = "technologies";
  let staleRenders = 0;
  const old = loadViewData("codex",["technologies"],()=>{ staleRenders++; renderCodex(); });
  STATE.codexCat = "civics";
  await loadViewData("codex",["civics"],renderCodex);
  const current = $("#codexGrid").innerHTML;
  await Promise.all([old,ensureData(["technologies"]),ensureData(SHIP_FILES),ensureData(SHIP_FILES)]);
  assert.equal(staleRenders,1); // 只显示加载提示，不能在切换后再次渲染
  assert.equal($("#codexGrid").innerHTML,current);
  for (const f of [...SHIP_FILES,"technologies"]) assert.equal(requests["./data/"+f+".json"],1);
  assert.equal(loadedFiles.size,CORE_FILES.length+SHIP_FILES.length+2);
  assert.equal(isDataReady("static_modifiers"),false);
  // 仅完整回归显式加载剩余数据，检查全部数据和百科分类。
  await ensureData(CODEX_ONLY_FILES);
  assert.equal(loadedFiles.size,runtimeFiles.length);
  checkM1(DB);
  checkM2(DB,BUILD_TEMPLATES,(ctx,rules)=>scoreBuild({},[],{
    ctx,rules,db:DB,speciesTraits:DB.species_traits,hasWeapon:false,formatModifierValue,samples:3,
  }));
  const realScore = () => scoreBuild({},[],{ctx:BUILD_TEMPLATES[0].state,speciesTraits:DB.species_traits,
    hasWeapon:false,formatModifierValue,samples:2});
  const oneReport=realScore(), twoReport=realScore();
  await Promise.all([oneReport.ready,twoReport.ready]);
  assert.equal(requests["./data/gameplay_defines.json"],1);
  assert.equal(oneReport.rng.samples,2);
  assert.ok(oneReport.tracks.rush.score>oneReport.tracks.crisis25x.score);
  STATE.codexCat = "static_modifiers";
  renderCodex();
  const grid = $("#codexGrid");
  const firstPage = grid.innerHTML;
  const count = () => (grid.innerHTML.match(/class="codex-card"/g)||[]).length;
  assert.equal(count(),CODEX_PAGE_SIZE);
  $("#codexLoadMore").emit("click");
  assert.ok(grid.innerHTML.startsWith(firstPage));
  assert.equal(count(),CODEX_PAGE_SIZE*2);
  const search = $("#codexSearch");
  search.value = "missing_codex_fixture_123";
  renderCodex();
  assert.match(grid.innerHTML,/没有匹配条目/);
  assert.equal($("#codexLoadMore").hidden,true);
  search.value = DB.static_modifiers[0].id.toUpperCase();
  renderCodex();
  assert.ok(grid.innerHTML.includes(DB.static_modifiers[0].id));
  search.value = "";
  STATE.codexLimit = CODEX_PAGE_SIZE;
  const expected = ALL_DATA_FILES.filter(f=>f!=="ships" && f!=="meta").concat("ships_hulls","ships_weapons");
  assert.deepEqual(Object.keys(DB.meta.counts).sort(),expected.sort());
  const untranslated = Object.keys(DB.meta.modifier_names).filter(k=>DB.meta.modifier_names[k]===k);
  assert.equal(untranslated.sort().join(),[...DB.meta.unlocalized].sort().join());
  for (const [key,count] of Object.entries(DB.meta.counts)) {
    const data = key.startsWith("ships_") ? DB.ships[key.slice(6)] : DB[key];
    assert.equal(Object.keys(data).length,count,key);
    for (const row of Object.values(data)) {
      assert.ok(row.name && row.name !== row.id && row.name.length <= 40, key + "/" + row.id);
      assert.doesNotMatch(row.name, /[$§。]|^[a-z]+_[a-z_0-9]+$/);
    }
  }
  // v4.6.2 源码中的字符串倍率。资源倍率和信条倍率分开核验。
  for (const [rows,key,expected] of [
    [DB.edicts,"cost",167], [DB.edicts,"upkeep",165], [DB.pop_jobs,"produces",1],
    [DB.relics,"cost",1], [DB.decisions,"cost",2], [DB.megastructure_modules,"modifiers",2],
  ]) {
    const values=rows.map(row=>(row[key] ?? row.resources?.[key])?.multiplier);
    const dynamic=values.filter(v=>typeof v==="string");
    assert.equal(dynamic.length,expected,key);
    for (const v of dynamic) assert.match(v,/^(?:cybrex_count$|(?:\w+\.)?value:\w+)/);
  }
  for (const row of DB.districts) {
    assert.ok(Array.isArray(row.convert_to));
    assert.equal(new Set(row.convert_to).size,row.convert_to.length);
  }
  for (const {id} of CODEX_CATEGORIES) {
    STATE.codexCat = id;
    renderCodex();
    assert.doesNotMatch($("#codexGrid").innerHTML,/object at 0x|\[object Object\]|undefined|NaN/,id);
  }
  Object.assign(STATE,JSON.parse(initial));
  STATE.traits=["trait_rapid_breeders"];
  renderSimulator();
  assert.match($("#speciesEconomyOutput").innerHTML,/10%/);
  assert.doesNotMatch($("#modifierSummary").innerHTML,/10%/);
  assert.match($("#specialEffects").innerHTML,/创始物种/);
  STATE.origin="origin_syncretic_evolution";
  STATE.secondary.traits=["trait_intelligent"];
  renderSimulator();
  assert.match($("#specialEffects").innerHTML,/副物种/);
  const secondary = getSecondaryPseudoCtx();
  const budget = computeSecondaryBudget();
  const input = $("#secondaryTraitSearch");
  input.value = "TRAIT_INTELLIGENT";
  renderTraitList(secondary,budget,input,$("#secondaryTraitList"));
  assert.match($("#secondaryTraitList").innerHTML,/data-trait2="trait_intelligent"/);
  assert.equal(($("#secondaryTraitList").innerHTML.match(/data-trait2=/g)||[]).length,1);
  input.value = "";
  assert.equal(choiceDescription({desc:"固定"},{}),"<p>固定</p>");
  const testItem = {modifiers:{test:1}};
  assert.notEqual(choiceDescription(testItem,testItem.modifiers),choiceDescription(testItem,{test:2}));
  assert.doesNotMatch($("#modifierSummary").innerHTML,/10%/);
  Object.assign(STATE,JSON.parse(initial));
  STATE.shipTouched=true;
  renderSimulator();
  assert.ok($("#fleetOutput").innerHTML.length);
  assert.ok($("#strengthDiagnosis").innerHTML.length);
  // 以分开的产出、岗位效率乘区检查合金结算，避免两个乘区被直接相加。
  Object.assign(STATE,JSON.parse(initial));
  const jobs=simulateJobs({planet_jobs_produces_mult:0.2,metallurgist_jobs_bonus_workforce_mult:0.1});
  const alloy=jobs.flatMap(job=>job.metrics).find(m=>m.label==="加成后合金");
  assert.equal(parseFloat(alloy.value),3.96);
  for (const weapon of DB.ships.weapons) {
    const cycle = ((weapon.windupMin || 0) + (weapon.windupMax || 0)) / 20 + weapon.cooldown / 10;
    if (!(cycle>0) || !weapon.cooldown) continue;
    const expected = (weapon.damageMin+weapon.damageMax)*(weapon.accuracy ?? 1)/(2*cycle);
    assert.ok(Math.abs(getWeaponDps(weapon)-expected)<1e-7,weapon.id);
  }
  const fauna = DB.ships.hulls.filter(h => h.shipCategory === "space_fauna");
  assert.ok(fauna.length);
  for (const hull of fauna) {
    STATE.yardCategory="space_fauna";
    STATE.hullId=hull.id;
    renderShipyard();
    assert.equal(STATE.hullId,hull.id);
    assert.ok($("#shipDesignerMount").innerHTML.length);
    assert.doesNotMatch($("#shipDesignerMount").innerHTML,/undefined|NaN/);
  }
  // Cross-check the campaign against known hull values, queue boundaries and unlock dates.
  const base=createDefaultState();
  const campaign={...Campaign.defaults(base),a:20000,initial:0,year:2201,travel:0,cap:200};
  const before=JSON.stringify([base,campaign]);
  const single=Campaign.run(base,campaign);
  assert.equal(single.delivered,6);
  assert.equal(single.cap,30);
  assert.equal(single.fleet.days,60);
  assert.equal(single.fleet.cost.a,105);
  assert.equal(single.fleet.choices.length,3);
  assert.equal(Campaign.run(base,{...campaign,yards:2}).delivered,12);
  assert.equal(Campaign.run(base,{...campaign,cap:12}).delivered,2);
  assert.equal(Campaign.run(base,{...campaign,yards:0}).delivered,0);
  assert.equal(Campaign.run(base,{...campaign,budget:0}).delivered,0);
  assert.equal(Campaign.run(base,{...campaign,maxSpend:210}).delivered,2);
  assert.equal(Campaign.run(base,{...campaign,travel:30}).arrived,5);
  assert.equal(Campaign.run(base,{...campaign,year:2200}).delivered,0);
  assert.equal(Campaign.run(base,{...campaign,target:4,travel:30}).first,270);
  assert.equal(Campaign.run(base,{...campaign,year:2200,e:0,eRate:-5}).runway,0);
  assert.equal(Campaign.run(base,{...campaign,a:0,aRate:0,foundry:0}).delivered,0);
  assert.equal(Campaign.run(base,{...campaign,powerReserve:500}).delivered,0);
  assert.equal(Campaign.run(base,{...campaign,weights:[0,0,0,0,0,0]}).score,null);
  const mixed=Campaign.run(base,{...campaign,other:"destroyer",mix:50,tech:{tech_destroyers:2200}});
  assert.deepEqual(mixed.groups.map(g=>g.ship.id).sort(),["corvette","destroyer"]);
  assert.equal(mixed.cap,mixed.groups.reduce((a,g)=>a+g.ship.cap*g.n,0));
  assert.equal(Campaign.run(base,{...campaign,fleet:"cruiser",tech:{tech_cruisers:2200}}).fleet.id,"corvette");
  const unlocked=Campaign.run(base,{...campaign,fleet:"cruiser",tech:{tech_destroyers:2200,tech_cruisers:2201}});
  assert.equal(unlocked.fleet.id,"cruiser");
  assert.equal(unlocked.groups[0].ship.id,"corvette");
  assert.equal(unlocked.fleet.cap,20);
  assert.equal(Campaign.run(base,{...campaign,tech:{tech_fusion_power:2200}}).fleet.supply,100);
  const market=Campaign.run(base,{...campaign,market:1});
  close(market.stock.t,single.stock.t-12*campaign.price);
  assert.equal(market.stock.e,single.stock.e);
  const start={...campaign,year:2200,month:1,war:2201,travel:30,target:4};
  assert.equal(Campaign.run(base,start).muster.latest,90);
  assert.equal(Campaign.run(base,{...start,yards:2}).muster.latest,210);
  assert.equal(Campaign.run(base,{...start,yards:0}).muster.latest,null);
  const ordered={...start,shipMode:1,actions:[{year:2200,month:1,type:"ships",qty:4}]};
  const paid=Campaign.run(base,ordered);
  assert.deepEqual(paid.queue.map(x=>x.finish),[60,120,180,240]);
  assert.equal(paid.spent,420);
  assert.equal(paid.muster.paid,4);
  assert.equal(paid.delivered,0);
  assert.deepEqual(Campaign.run(base,{...ordered,yards:2}).queue.map(x=>x.finish),[60,60,120,120]);
  const partial=Campaign.run(base,{...ordered,a:310});
  assert.ok(partial.log[0].failed&&partial.spent===210&&partial.stock.a===100);
  const emptyBank=Campaign.run(base,{...start,t:0,actions:[{year:2200,month:1,type:"buyF",qty:500,price:1.3}]});
  assert.ok(emptyBank.log[0].failed&&emptyBank.stock.f===start.f&&emptyBank.stock.t===0);
  const overflow={...start,month:2,shipMode:1,m:15000,mRate:10,lab:0,foundry:0,unityJobs:0,t:0,a:0,sell:1};
  close(Campaign.run(base,overflow).sold,7);
  close(Campaign.run(base,{...overflow,tradeRoom:3}).sold,3);
  close(Campaign.run(base,{...overflow,t:49998}).sold,2);
  close(Campaign.run(base,{...overflow,t:14998,tradeStore:15000}).sold,2);
  close(Campaign.run(base,{...overflow,mRate:0,e:24000,eRate:0}).stock.e,24000);
  close(Campaign.run(base,{...overflow,influence:999,infRate:15}).influence,1000);
  close(Campaign.run(base,{...overflow,sell:0}).sold,0);
  const delayed={...ordered,year:2201,war:2200,warMonth:3,travel:1};
  const late=Campaign.run(base,delayed);
  assert.equal(late.opening.battle.ships,0);
  assert.ok(late.battle.ships===4&&late.stats[0]===0&&late.stats[2]===0);
  const timely=Campaign.run(base,{...delayed,travel:0,influence:25,infRate:0,infSpend:0,claimCost:100});
  assert.equal(timely.opening.battle.ships,1);
  close(timely.stats[2],6.25);
  close(timely.opening.trade,2);
  close(Campaign.run(base,{...delayed,warZone:1}).opening.trade,.5);
  close(Campaign.run(base,{...delayed,warZone:0}).opening.trade,0);
  const tight=Campaign.run(base,{...campaign,cap:5,over:1});
  assert.ok(tight.cap>tight.capacity && tight.fees.a>single.fees.a);
  assert.ok(Campaign.run(base,{...campaign,foundry:9000}).eco.scale<1);
  assert.equal(Campaign.run(base,{...campaign,year:2201,colonyYear:2200,colonies:2}).colonies,2);
  assert.equal(JSON.stringify([base,campaign]),before);

  // 4.6.2 的 32 棵树都有树内前置，所有引用均须指向本树节点或采纳奖励。
  const refs=items=>(items||[]).flatMap(({k,v})=>k==="has_tradition"?[v]:Array.isArray(v)?refs(v):[]);
  let edges=0;
  assert.equal(DB.traditions.length,32);
  for(const tree of DB.traditions){
    const ids=new Set([tree.adopt?.id,...tree.traditions.map(n=>n.id)]);
    const needs=tree.traditions.flatMap(n=>refs(n.possible));
    assert.ok(needs.length>0,tree.id);
    for(const id of needs)assert.ok(ids.has(id),tree.id+" / "+id);
    edges+=needs.length;
  }
  assert.equal(edges,109);
  const buy=(tree,...ids)=>Campaign.run({...base,traditions:[tree]},{
    ...campaign,year:2200,seedUnity:10000,
    actions:[tree,...ids].map(id=>({year:2200,month:1,type:"tradition",id}))
  });
  for(const [tree,id,...needs] of [
    ["tradition_supremacy","tr_supremacy_war_games","tr_supremacy_master_shipwrights","tr_supremacy_fleet_logistical_corps"],
    ["tradition_supremacy","tr_supremacy_great_game","tr_supremacy_overwhelming_force"],
    ["tradition_prosperity","tr_prosperity_pursuit_of_profit","tr_prosperity_administrative_operations"],
    ["tradition_discovery","tr_discovery_faith_in_science","tr_discovery_science_division","tr_discovery_polytechnic_education"],
    ["tradition_domination","tr_domination_grand_council","tr_domination_colonial_viceroys","tr_domination_imperious_architecture"],
  ]){
    const partial=needs.slice(0,-1), denied=buy(tree,...partial,id);
    assert.equal(denied.log.at(-1).detail,"未满足树内前置",id);
    assert.equal(denied.unityStock,buy(tree,...partial).unityStock,id);
    assert.ok(!denied.st.ctx.traditionNodes[tree].includes(id));
    const success=buy(tree,...needs,id);
    assert.equal(success.bought,needs.length+2,id);
    assert.ok(success.st.ctx.traditionNodes[tree].includes(id),id);
    const dated={...campaign,unlock:{[tree]:2200,[id]:2200,...Object.fromEntries(needs.map(k=>[k,2201]))}};
    const empire={...base,traditions:[tree]};
    assert.deepEqual(Campaign.stage(empire,dated,2200).ctx.traditionNodes[tree],[]);
    assert.ok(Campaign.stage(empire,dated,2201).ctx.traditionNodes[tree].includes(id));
  }
  // 用独立的模拟树覆盖 OR、未知分支以及与节点排列顺序无关的求值。
  const fixture={id:"test_tree",name:"测试",traditions:[
    {id:"end",name:"末端",possible:[{k:"has_tradition",v:"middle"}]},
    {id:"middle",name:"中间",modifiers:{test_bonus:1},possible:[{k:"OR",v:[
      {k:"has_tradition",v:"first"},{k:"has_tradition",v:"second"}]}]},
    {id:"first",name:"甲"},{id:"second",name:"乙"}
  ]};
  const originalTrees=DB.traditions;
  DB.traditions=[...originalTrees,fixture];
  try{
    assert.equal(buy(fixture.id,"middle").bought,1);
    for(const firstId of ["first","second"]){
      const result=buy(fixture.id,firstId,"middle","end");
      assert.equal(result.bought,4);
      assert.equal(result.st.mods.test_bonus,1);
    }
    fixture.traditions[1].possible[0].v.push({k:"unknown_test",v:"yes"});
    const pending=buy(fixture.id,"middle","end");
    assert.equal(pending.bought,3);
    assert.equal(pending.st.mods.test_bonus,undefined);
    assert.deepEqual(pending.st.ctx.traditionNodes[fixture.id],[]);
    assert.ok(pending.st.unknown.some(x=>x.includes("前置待核对")));
    assert.equal(buy(fixture.id,"first","middle").st.mods.test_bonus,1);
  }finally{DB.traditions=originalTrees;}
  let score;
  const evaluate=evaluateBuildStrength;
  evaluateBuildStrength=(mods,warnings)=>{ score=evaluate(mods,warnings); return score; };
  for (const tpl of BUILD_TEMPLATES) {
    STATE.secondary.traits=["trait_intelligent"];
    STATE.customShipSections={test:"old"};
    STATE.councilorLevel=2;
    applyBuildTemplate(tpl.id);
    assert.equal(STATE.secondary.traits.length,0);
    assert.equal(Object.keys(STATE.customShipSections).length,0);
    assert.equal(STATE.councilorLevel,0);
    const plan=Campaign.defaults(STATE);
    const frame=Campaign.run(STATE,plan);
    assert.ok(Number.isFinite(frame.score)&&frame.score>=0&&frame.score<=100,tpl.id);
    assert.ok(Object.values(frame.stock).every(x=>x>=0&&Number.isFinite(x)));
    assert.equal(frame.st.ctx.ascensionPerks.length,0);
    assert.ok(frame.st.ctx.civics.length<=2);
    if(tpl.id==="clone_catalytic_rush"){
      assert.equal(frame.fleet.id,"corvette");
      assert.ok(!frame.st.mods.ship_starting_experience_add);
      const measured=Campaign.cloneOpening(STATE);
      const settled=Campaign.run(STATE,measured);
      assert.deepEqual([settled.delivered,settled.cap,settled.capacity],[4,20,58]);
      assert.deepEqual([settled.fleet.cost.a,settled.fleet.defense,settled.fleet.shield,settled.fleet.days],[110,200,100,60]);
      close(settled.eco.input,14.85);
      close(settled.eco.artisanInput,34.65);
      close(settled.fees.a,1.62);
      assert.ok(Math.abs(settled.eco.research-47.36021)<.001);
      assert.ok(Math.abs(settled.net.a-7.88551)<.001 && Math.abs(settled.net.f+22.02216)<.001);
      const shipwright=Campaign.run(STATE,{...measured,year:2204,unlock:{tradition_supremacy:2202,tr_supremacy_master_shipwrights:2204}});
      assert.deepEqual([shipwright.capacity,shipwright.fleet.days,shipwright.fleet.cost.a],[78,48,110]);
      const replay=Campaign.cloneReplay(STATE),originalPlan=JSON.stringify(replay);
      const at=(year,month=1,patch={})=>Campaign.run(STATE,{...replay,year,month,...patch});
      const rush=at(2201,7),second=at(2202),third=at(2203),front=at(2203,9);
      const in2235=at(2235);
      for (const [i,key] of [[1,"alloys"],[4,"science"],[5,"unity"]]) {
        close(third.stats[i],Math.min(100,third.eco[key]/Timeline.benchmarks(2203)[key]*100));
        close(in2235.stats[i],Math.min(100,in2235.eco[key]/Timeline.benchmarks(2235)[key]*100));
      }
      assert.ok([1,4,5].some(i=>in2235.stats[i]<100));
      console.log("水生克隆 2235 方案分",in2235.stats.map(v=>v.toFixed(2)).join("/"));
      assert.deepEqual(rush.queue.map(x=>x.finish),[622,682]);
      assert.equal(rush.delivered,4);
      assert.equal(rush.capacity,78);
      assert.equal(at(2202,3).eco.farmers,0);
      assert.equal(at(2202,4).eco.farmers,200);
      assert.equal(at(2202,4,{farmPool:0}).eco.farmers,0);
      for(const [x,alloys,food] of [[second,57.23101,370.91136],[third,142.06619,250.59278],[front,89.60262,200.87877]]){
        assert.ok(Math.abs(x.stock.a-alloys)<2&&Math.abs(x.stock.f-food)<1);
        assert.equal(x.delivered,6);
        assert.equal(x.short.f,undefined);
      }
      assert.ok(Math.abs(second.stock.t-228.78814)<2&&Math.abs(second.stock.m-369.69474)<.1);
      assert.equal(at(2203,9,{actions:replay.actions.filter(a=>a.type!=="buyF")}).short.f,570);
      assert.equal(at(2203,9,{actions:replay.actions.filter(a=>a.type!=="farm")}).short.f,1230);
      assert.equal(at(2203,8).fleet.days,60);
      assert.equal(at(2203,8).fees.t,0);
      assert.deepEqual([front.bought,front.queue.length,front.queue[0].ship.days,front.fees.t],[2,1,48,12]);
      assert.equal(front.battle.alloys,660);
      assert.ok(front.groups[0].n===3&&front.groups[0].ship.choices.every(w=>w.id==="SMALL_RED_LASER"));
      assert.ok(front.groups.slice(1).every(g=>g.ship.choices.length===3&&g.ship.choices.every(w=>w.id==="SMALL_MASS_DRIVER_1")));
      assert.ok(front.unityStock>0&&front.unityStock<21);
      const denied=at(2201,7,{seedUnity:0,unityJobs:0,uRate:0,unlock:{tradition_supremacy:2200}});
      assert.ok(denied.capacity===58&&denied.log.some(l=>l.failed));
      const noPrereq=at(2200,1,{seedUnity:1000,actions:["tradition_supremacy","tr_supremacy_war_games"].map(id=>({year:2200,month:1,type:"tradition",id}))});
      assert.ok(noPrereq.bought===1&&noPrereq.log[1].failed);
      assert.ok(Math.abs(second.eco.raw.engineering-18.16967)<.001);
      assert.ok(Math.abs(second.eco.raw.physics-14.59527)<.001);
      assert.ok(Math.abs(second.projects[0].progress-399.76779)<1);
      const station=at(2202,1,{actions:[...replay.actions,{type:"fieldIncome",year:2201,month:1,area:"physics",qty:3}]});
      close(station.projects[0].progress-second.projects[0].progress,12*3*1.14);
      close(station.projects[1].progress,second.projects[1].progress);
      close(station.projects[2].progress,second.projects[2].progress);
      assert.equal(at(2206).pop,5000);
      assert.ok(at(2206,1,{popCeiling:0}).pop>5000);
      assert.ok(front.projects.every(x=>x.done===null&&x.cost===1625));
      assert.ok(!at(2206,7).st.ctx.knownTech.has("tech_ship_armor_2"));
      assert.ok(at(2206,8).st.ctx.knownTech.has("tech_ship_armor_2"));
      assert.equal(at(2208,3).capacity,103);
      const large=at(2208,3,{empireSize:200});
      assert.equal(large.capacity,58);
      assert.ok(large.bought===0&&large.projects[1].cost===1950&&large.projects[1].done===null);
      assert.equal(at(2208,3,{empireSize:200,seedUnity:500}).capacity,78);
      const blocked=at(2208,3,{projects:["tech_cruisers","tech_ship_armor_2"]});
      assert.ok(blocked.projects.every(t=>t.wait&&t.progress===0));
      assert.equal(JSON.stringify(replay),originalPlan);
      plan.council.civic_distinguished_admiralty=3;
      plan.unlock.seat_civic_distinguished_admiralty=2201;
      plan.unlock.tradition_supremacy=2201;
      plan.unlock.tr_supremacy_fleet_logistical_corps=2202;
      plan.unlock.economic_policy_military=2202;
      const earlier=Campaign.stage(STATE,plan,2201),later=Campaign.stage(STATE,plan,2202);
      assert.equal(earlier.mods.ship_starting_experience_add,150);
      assert.equal(earlier.mods.country_naval_cap_add,20);
      assert.equal(earlier.mods.ships_upkeep_mult,undefined);
      close(later.mods.ships_upkeep_mult,-.1);
      assert.ok(!buildEvalHelpers(earlier.ctx).hasSubTradition("tr_supremacy_finish"));
      assert.ok(buildEvalHelpers(later.ctx).hasSubTradition("tr_supremacy_fleet_logistical_corps"));
      assert.ok(!earlier.ctx.policies.economic_policy);
      assert.equal(later.ctx.policies.economic_policy,"economic_policy_military");
      const accounting=Campaign.economy({...plan,goods:100},later,4000,0,false);
      assert.ok(accounting.catalytic&&accounting.alloys>frame.eco.alloys);
      const stages=Campaign.alternatives(STATE,Campaign.defaults(STATE));
      assert.ok(stages.find(x=>x.label.includes("转铸造")).result.first<frame.first);
      assert.ok(stages.find(x=>x.label.includes("转铸造")).result.eco.science<frame.eco.science);
      const oldBuild=JSON.stringify(STATE);
      assert.ok(Campaign.civicOptions(STATE,plan,0).length>0);
      assert.equal(JSON.stringify(STATE),oldBuild);
    }
    if(tpl.id==="warmonger"){
      plan.warTier=3;
      assert.equal(Campaign.stage(STATE,plan,2214).mods.starbase_shipyard_build_speed_mult,undefined);
      close(Campaign.stage(STATE,plan,2215).mods.starbase_shipyard_build_speed_mult,.35);
      assert.equal(Campaign.stage(STATE,plan,2225).mods.starbase_shipyard_build_speed_mult,undefined);
      plan.disabled=["willpower"];
      assert.equal(Campaign.stage(STATE,plan,2215).mods.starbase_shipyard_build_speed_mult,undefined);
    }
    assert.equal($("#buildStatusBadge").textContent,"构筑合法",tpl.id+" "+$("#buildWarnings").innerHTML);
    console.log(tpl.id,$("#buildStatusBadge").textContent);
    const result = $("#strengthDiagnosis").innerHTML;
    assert.ok(result.includes(score.overall));
    assert.ok(Number.isFinite(score.raw));
    assert.equal(score.rows.length,4);
    assert.equal(result.match(/class="diagnosis-row"/g)?.length,4);
    assert.doesNotMatch(result,/undefined|NaN/);
    location.hash=encodeShareHash();
    Object.assign(STATE,JSON.parse(initial));
    tryLoadFromHash();
    assert.equal(encodeShareHash(),location.hash,tpl.id);
  }
  evaluateBuildStrength=evaluate;
  location.hash="";
  assert.equal(new Set(BUILD_TEMPLATES.map(t=>TEMPLATE_SIGNS[t.id])).size,BUILD_TEMPLATES.length);
  for(const t of BUILD_TEMPLATES)assert.ok(TEMPLATE_SIGNS[t.id],t.id);

  // 经由实际按钮和文件事件验证，包含自动档、手动档和同场对比。
  const storage=new Map(), prefix="stellaris_campaign_462_", panel=$("#campaignPanel");
  window.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
  const cmd=cp=>panel.emit("click",{target:{closest:()=>({dataset:{cp}})}});
  const editYear=(key,value)=>panel.emit("change",{target:{dataset:{key},value,type:"number",min:"2200",max:"2350"}});
  applyBuildTemplate("clone_catalytic_rush");
  STATE.campaign=Campaign.cloneReplay(STATE);
  Object.assign(STATE.campaign,{disabled:["megacorp"],tech:{tech_destroyers:2202},unlock:{third:2220},council:{test:4}});
  cmd("page:4");
  panel.emit("input",{target:{id:"cpName",value:"测试复盘"}});
  cmd("save:1");
  const saved=storage.get(prefix+"1"), hash=encodeShareHash();
  let blob,download;
  window.URL={createObjectURL:b=>{blob=b;return "blob:test";},revokeObjectURL(){}};
  document.createElement=tag=>({click(){assert.equal(tag,"a");download=this.download;}});
  cmd("export");
  assert.match(download,/\.json$/);
  assert.equal(await blob.text(),saved);
  const legacy=JSON.parse(saved);
  legacy.state.campaign={fieldIncome:{physics:6},weights:[45],war:2220,end:2218,actions:null,council:null};
  delete legacy.state.traditions;
  storage.set(prefix+"auto",JSON.stringify(legacy));
  storage.set(prefix+"2",JSON.stringify(legacy));
  CampaignUI.restoreAuto();
  const restored=STATE.campaign;
  assert.deepEqual(restored.fieldIncome,{physics:6,society:0,engineering:0});
  assert.deepEqual(restored.weights,[45,...Campaign.presets.rush.slice(1)]);
  for(const k of ["actions","projects","disabled"])assert.deepEqual(restored[k],[]);
  for(const k of ["tech","unlock","council"])assert.deepEqual(restored[k],{});
  assert.deepEqual(STATE.traditions,[]);
  const run=Campaign.run;
  let compared;
  Campaign.run=(s,p)=>{if(s!==STATE&&p.fieldIncome.physics===6)compared=p;return run(s,p);};
  CampaignUI.render();
  Campaign.run=run;
  assert.deepEqual(compared.fieldIncome,restored.fieldIncome);
  assert.notEqual(compared.weights,restored.weights);
  editYear("war",2224);
  assert.equal(restored.end,2225);
  restored.end=restored.war;
  editYear("war",2230);
  assert.equal(restored.end,2231);
  editYear("end",2240);
  editYear("war",2241);
  assert.equal(restored.end,2251);
  editYear("end",2200);
  assert.equal(restored.end,2242);
  editYear("war",2350);
  assert.deepEqual([restored.war,restored.end],[2349,2350]);
  const importFile=raw=>panel.emit("change",{target:{id:"cpFile",files:[{text:async()=>raw}]}});
  await importFile(await blob.text());
  assert.deepEqual(STATE.campaign,JSON.parse(saved).state.campaign);
  assert.equal(encodeShareHash(),hash);
  assert.match(panel.innerHTML,/测试复盘/);
  for(const k of ["tech","unlock","council","fieldIncome"])STATE.campaign[k].test=999;
  STATE.campaign.actions[0].qty=99;
  for(const k of ["projects","weights","disabled"])STATE.campaign[k].pop();
  cmd("load:1");
  assert.deepEqual(STATE.campaign,JSON.parse(saved).state.campaign);
  const unchanged=JSON.stringify(STATE);
  for(const bad of ["{",'{"version":2}',"null",...[
    s=>delete s.campaign,s=>s.traits=[null],s=>s.civics="x",s=>s.campaign.actions=[{}],
    s=>s.campaign.projects=[1],s=>s.campaign.weights=[1],s=>s.campaign.disabled={},
    s=>s.campaign.fieldIncome=null,s=>s.campaign.year=9999,s=>s.campaign.tech={test:"x"},
    s=>s.campaign.war="2222",s=>s.campaign.actions[0].qty=1e9,s=>s.campaign.travel=-10,
    s=>s.campaign.council={test:11},s=>s.campaign.unlock={third:2020},
  ].map(change=>{const obj=JSON.parse(saved);change(obj.state);return JSON.stringify(obj);})]){
    $("#toast").textContent="";
    await importFile(bad);
    assert.match($("#toast").textContent,/导入失败/);
    assert.equal(JSON.stringify(STATE),unchanged);
    assert.equal(storage.get(prefix+"1"),saved);
  }
  for(const tpl of BUILD_TEMPLATES){
    applyBuildTemplate(tpl.id);
    STATE.campaign=Campaign.defaults(STATE);
    cmd("export");
    STATE.activeTemplateId="";
    await importFile(await blob.text());
    assert.equal(STATE.activeTemplateId,tpl.id,tpl.id+" 文件往返");
  }
  Object.assign(STATE,JSON.parse(initial));
  for(const key of Object.keys(STATE)) if(typeof STATE[key]==="boolean") STATE[key]=true;
  STATE.councilorLevel=2;
  STATE.env={citadel:true,ringworld:true,saints:true,memorialLevel:3};
  for(const step of ["species","core","origin","civics","tenets","policies","traditions","perks","env","summary"]) {
    STATE.activeStep=step;
    renderSimulator();
  }
  syncEnvInputs();
  $("#traitSearch").value="test";
  const btn=$("#btnResetTop");
  btn.emit("click");
  btn.emit("keydown",{key:"Escape"});
  assert.equal($("#traitSearch").value,"test");
  btn.emit("click");
  btn.emit("click");
  assert.equal($("#traitSearch").value,"");
  assert.equal($("#councilorLevel").value,"0");
  assert.equal(JSON.stringify(STATE),initial);
  console.log("PASS", files.length, "个数据集", BUILD_TEMPLATES.length,"个模板");
}
// 仅更新数据或发布时显式启用。用已通过校验的内容生成可复现的缓存版本。
function refreshAssetVersions() {
  assert.equal(fingerprints.size,files.length);
  const version = digest(JSON.stringify([...files].sort().map(file=>[file,fingerprints.get(file)])));
  assert.match(html,/window\.__assetVer = "[^"]+"/);
  let next = html.replace(/window\.__assetVer = "[^"]+"/,'window.__assetVer = "'+version+'"');
  for (const file of ["style.css",...scripts]) {
    const prefix = "./"+file+"?v=";
    const start = next.indexOf(prefix);
    assert.ok(start>=0,"缺少版本参数 "+file);
    const end = next.indexOf('"',start);
    assert.ok(end>start);
    next = next.slice(0,start)+prefix+digest(read(file))+next.slice(end);
  }
  if (next!==html) {
    assert.ok(read("index.html")===html,"回归期间入口文件有改动，请重新验证");
    fs.writeFileSync(path.join(web,"index.html"),next,"utf8");
  }
  console.log("资源版本",version,next===html?"已是最新":"已更新");
}
vm.runInContext("("+verify.toString()+")()",context)
  .then(()=>{ if (refreshAssets) refreshAssetVersions(); })
  .catch(e=>{console.error(e);process.exitCode=1;});
