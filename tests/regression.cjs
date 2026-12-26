"use strict";
// 在项目根目录运行 node tests/regression.cjs。只读真实 JSON，不依赖浏览器或第三方包。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const web = path.join(__dirname, "../web");
const read = file => fs.readFileSync(path.join(web, file), "utf8");
const files = fs.readdirSync(path.join(web, "data")).filter(f => f.endsWith(".json"));
const nodes = new Map();
function get(selector) {
  if (!nodes.has(selector)) {
    const handlers = {};
    nodes.set(selector, {
      hidden: false, value: "", textContent: "", innerHTML: "", dataset: {},
      classList: { toggle() {}, add() {}, remove() {} },
      addEventListener(type, handler) { handlers[type] = handler; },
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
  document, location: {hash: ""}, history: {replaceState() {}}, navigator: {connection: {saveData: true}},
  console, assert, files, fail, requests, TextEncoder, TextDecoder, btoa, atob,
  setTimeout: (fn, ms) => ms === 500 || ms === 0 ? setTimeout(fn, 0) : setTimeout(fn, ms).unref(),
  clearTimeout, scrollTo() {},
  async fetch(url) {
    const file = url.split("?")[0];
    requests[file] = (requests[file] || 0) + 1;
    if (fail.has(file)) return {ok:false,status:404};
    if (file === "./data/meta.json" && requests[file] === 1) return {ok:false,status:503};
    return {ok:true,json: () => JSON.parse(read(file))};
  }
});
context.window = context;
vm.runInContext(read("index.html").match(/<script>([\s\S]*?)<\/script>/)[1], context);
const src = read("app.js").split("\ninit().catch(")[0];
vm.runInContext(src, context, {filename:"app.js"});
async function verify() {
  await init();
  assert.equal(requests["./data/meta.json"], 2);
  assert.equal(Object.keys(requests).length, CORE_FILES.length);
  assert.deepEqual(CORE_FILES, window.__coreFiles);
  assert.equal([...ALL_DATA_FILES].sort().join(), files.map(f=>f.slice(0,-5)).sort().join());
  const initial = JSON.stringify(STATE);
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
  // 模拟空闲预取与用户主动加载同时发生。无关数据不得重绘当前百科。
  let idle, redraws=0;
  window.requestIdleCallback = fn => { idle=fn; };
  navigator.connection.saveData=false;
  const realCodex=renderCodex;
  renderCodex=()=>{ redraws++; realCodex(); };
  scheduleBackgroundPrefetch();
  await Promise.all([idle(),ensureData(SHIP_FILES)]);
  renderCodex=realCodex;
  assert.equal(redraws,0);
  assert.equal(loadedFiles.size,files.length);
  for (const f of SHIP_FILES) assert.equal(requests["./data/"+f+".json"],1);
  for (const [key,count] of Object.entries(DB.meta.counts)) {
    const data = key.startsWith("ships_") ? DB.ships[key.slice(6)] : DB[key];
    assert.equal(Object.keys(data).length,count,key);
    for (const row of Object.values(data)) {
      assert.ok(row.name && row.name !== row.id && row.name.length <= 40, key + "/" + row.id);
      assert.doesNotMatch(row.name, /[$§。]|^[a-z]+_[a-z_0-9]+$/);
    }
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
  for (const k of ["NOR","NOT"]) {
    assert.equal(evalConditionTri([{k,v:[{k:"unmodeled_test",v:"yes"}]}],STATE).status,"unknown");
  }
  STATE.traits=["trait_rapid_breeders"];
  renderSimulator();
  assert.match($("#speciesEconomyOutput").innerHTML,/10%/);
  assert.doesNotMatch($("#modifierSummary").innerHTML,/10%/);
  assert.match($("#specialEffects").innerHTML,/创始物种/);
  STATE.origin="origin_syncretic_evolution";
  STATE.secondary.traits=["trait_intelligent"];
  renderSimulator();
  assert.match($("#specialEffects").innerHTML,/副物种/);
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
    assert.equal(STATE.councilorLevel,10);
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
  assert.equal($("#councilorLevel").value,"10");
  assert.equal(JSON.stringify(STATE),initial);
  console.log("PASS", files.length, "个数据集", BUILD_TEMPLATES.length,"个模板");
}
vm.runInContext("("+verify.toString()+")()",context).catch(e=>{console.error(e);process.exitCode=1;});
