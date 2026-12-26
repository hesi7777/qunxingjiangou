// 专用于构筑器的无界面逻辑。浏览器、Node 测试共用。
(function(root) {
"use strict";
const copy = value => JSON.parse(JSON.stringify(value));
const stable = value => JSON.stringify(value, (_, v) =>
  v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
const keys = ("authority speciesClass species shipCategory yardCategory faunaSlotPlan habitability traits " +
  "showAdvTraits secondary rulerTrait citizenship hullId weaponFamily weaponId shipTouched customShipSections " +
  "enemyProfile ethics origin civics resolutions midStructs policies traditions tenets tenetTier ascensionPerks " +
  "thirdSlot showAbsolute ascensionTheory councilorLevel env activeTemplateId").split(" ");
function project(state) {
  return copy(Object.fromEntries(keys.filter(k => Object.hasOwn(state,k)).map(k => [k,state[k]])));
}
class History {
  constructor(state, limit = 60) {
    this.limit = limit;
    this.entries = [copy(state)];
    this.index = 0;
  }
  push(state) {
    if (stable(this.entries[this.index]) === stable(state)) return false;
    this.entries.splice(this.index+1);
    this.entries.push(copy(state));
    if (this.entries.length > this.limit) this.entries.shift();
    this.index = this.entries.length-1;
    return true;
  }
  move(n) {
    const next = this.index+n;
    if (next<0 || next>=this.entries.length) return null;
    this.index = next;
    return copy(this.entries[next]);
  }
}
const clean = (s,n=120) => typeof s === "string" && s.length<=n && !/[\u0000-\u001f<>"'\\]/u.test(s);
const allowedKey = s => clean(s,200) && !["__proto__","prototype","constructor"].includes(s);
const isObj = v => v && typeof v==="object" && !Array.isArray(v);
function validateShape(input, model, path="构筑", level=0) {
  const invalid = () => {throw Error(path+" 格式无效")};
  if (level>6) invalid();
  if (Array.isArray(model)) {
    if (!Array.isArray(input)||input.length>500||input.some(v=>!clean(v,220))) invalid();
    return copy(input);
  }
  if (isObj(model)) {
    if (!isObj(input) || Object.keys(input).length>500) invalid();
    const out={};
    if (!Object.keys(model).length) {
      for (const [k,v] of Object.entries(input)) {
        if(!allowedKey(k)) invalid();
        if (isObj(v)) out[k]=validateShape(v,{},path+"."+k,level+1);
        else if(Array.isArray(v)) out[k]=validateShape(v,[],path+"."+k,level+1);
        else if(clean(v,220)) out[k]=v;
        else invalid();
      }
    } else {
      for(const k of Object.keys(model)) if (Object.hasOwn(input,k)) {
        out[k] = validateShape(input[k],model[k],path+"."+k,level+1);
      } else out[k]=copy(model[k]);
    }
    return out;
  }
  if(typeof model!==typeof input || (typeof model==="string" && !clean(input,220)) ||
     (typeof model==="number" && (!Number.isInteger(input)||input<0||input>100))) invalid();
  return input;
}
function readRecord(input, defaults) {
  if(input?.format!=="cloud-builder/1" || !isObj(input.build) ||
    !Object.hasOwn(input.build,"speciesClass") || !clean(input.name,70) ||
    !clean(input.version,160)) throw Error("请选择由构筑库导出的 JSON 文件");
  const build=validateShape(input.build,project(defaults));
  if (new Set(build.civics||[]).size!==(build.civics||[]).length ||
      new Set(build.traits||[]).size!==(build.traits||[]).length) throw Error("存档中有重复的理念或特质");
  if (build.councilorLevel<1||build.councilorLevel>10||build.tenetTier<1||build.tenetTier>3||
    build.env?.memorialLevel>3 || Object.values(build.policies||{}).some(x=>typeof x!=="string")) {
    throw Error("议员等级、信条、纪念堂或政策参数无效");
  }
  const tasks=input.tasks||[], fleet=input.fleet||[];
  if(!Array.isArray(tasks)||tasks.length>200||!Array.isArray(fleet)||fleet.length>120) throw Error("存档条目数量异常");
  for(const t of tasks) if(![0,1,2].includes(t?.phase)||!clean(t.text,160)||!clean(t.tech||"",220)||typeof t.done!=="boolean") throw Error("路线条目格式错误");
  for(const f of fleet) if(!clean(f?.hull,200)||!clean(f.weapon,200)||![f.count,f.slots].every(x=>Number.isInteger(x)&&x>0&&x<=9999)) throw Error("编队条目格式错误");
  const metrics=Array.isArray(input.metrics)
    ? input.metrics.slice(0,100).filter(r=>Array.isArray(r)&&r.length===2&&r.every(v=>typeof v==="string"&&v.length<600))
    : [];
  return {metrics,format:input.format,version:input.version,name:input.name,dataset:clean(input.dataset,80)?input.dataset:"",build,
          tasks:tasks.map(t=>({phase:t.phase,text:t.text,tech:t.tech||"",done:t.done})),
          fleet:fleet.map(f=>({hull:f.hull,weapon:f.weapon,count:f.count,slots:f.slots}))};
}
function refs(build) {
  const items = [];
  function add(table,v) {
    for(const id of Array.isArray(v)?v:[v]) if(id) items.push([table,id]);
  }
  const map = {authority:"authorities",speciesClass:"species_classes",origin:"origins",
    traits:"species_traits",ethics:"ethics",tenets:"tenets",civics:"civics",traditions:"traditions",
    ascensionPerks:"ascension_perks",resolutions:"resolutions",hullId:"ships_hulls",weaponId:"ships_weapons"};
  for(const [field,table] of Object.entries(map)) add(table,build[field]);
  add("species_traits",build.secondary?.traits);
  add("species_classes",build.secondary?.classId);
  return items;
}
function compatibility(record,db,meta={}) {
  const problems=[], sets={};
  const selected=refs(record.build);
  for (const t of record.tasks||[]) if(t.tech) selected.push(["technologies",t.tech]);
  for (const f of record.fleet||[]) selected.push(["ships_hulls",f.hull],["ships_weapons",f.weapon]);
  if(record.version!==db.meta?.version) problems.push("版本不同，需重新核对数值和前置条件");
  for(const [table,id] of selected) {
    const rows=table.startsWith("ships_") ? db.ships?.[table.slice(6)] : db[table];
    if(!Array.isArray(rows)||!rows.length) {problems.push(table+" 数据尚未载入");continue;}
    sets[table]??=new Set(rows.map(r=>r.id));
    if(!sets[table].has(id)) problems.push(table+" 缺少 "+id);
    else if(meta[table]?.includes(id)) problems.push(table+" 中 "+id+" 已发生变化");
  }
  for(const [k,v] of Object.entries(record.build.policies||{}))
    if(v&&!db.policies?.find(row=>row.id===k)?.options?.some(opt=>opt.id===v)) problems.push("政策失效 "+k+" / "+v);
  return [...new Set(problems)];
}
function matchScore(row,query){
  const words=query.toLowerCase().trim().split(/\s+/u).filter(Boolean);
  if(!words.length) return 0;
  let score=0;
  for(const w of words){
    if(row.name===w||row.id===w) score+=100;
    else if(row.name.startsWith(w)) score+=50;
    else if(row.name.includes(w)||row.id.includes(w)) score+=35;
    else if(row.mods.includes(w)) score+=20;
    else if(row.body.includes(w)) score+=10;
    else if(/^[\u3400-\u9fff]{2,8}$/u.test(w)){
      let pos=-1;
      for(const ch of w){pos=row.name.indexOf(ch,pos+1);if(pos<0)return 0;}
      score+=4;
    } else return 0;
  }
  return score;
}
function techTree(items,id,limit=160){
  const index=new Map(items.map(x=>[x.id,x]));
  const result=[],seen=new Set(), stack=new Set();
  function visit(key,depth){
    if(result.length>=limit)return;
    const row=index.get(key);
    const status=stack.has(key)?"循环引用":seen.has(key)?"前文已列":!row?"未收录":"";
    result.push({key,depth,name:row?.name||key,status});
    if(status)return;
    seen.add(key); stack.add(key);
    const req=row.prerequisites;
    if(Array.isArray(req)) for(const pre of req) {
      if(typeof pre==="string") visit(pre,depth+1);
      else if(typeof pre?.id==="string") visit(pre.id,depth+1);
      else if(result.length<limit) result.push({depth:depth+1,name:"复杂前置条件",status:"需查原脚本"});
    }
    else if(typeof req==="string"&&req) visit(req,depth+1);
    else if(req && result.length<limit) result.push({depth:depth+1,name:"复杂前置条件",status:"需查原脚本"});
    stack.delete(key);
  }
  visit(id,0);
  return {result,truncated:result.length>=limit};
}
const labels={authority:"政体",speciesClass:"物种",origin:"起源",traits:"物种特质",civics:"理念",ethics:"思潮",traditions:"传统",ascensionPerks:"飞升",tenets:"信条",resolutions:"决议",policies:"政策",hullId:"舰体",weaponId:"武器",env:"实战环境",secondary:"副物种",midStructs:"巨构与遗物",habitability:"宜居偏好",councilorLevel:"议员等级",customShipSections:"自选舰段",rulerTrait:"领袖",shipCategory:"舰船类型",yardCategory:"工坊类型",enemyProfile:"目标敌人",citizenship:"公民权",tenetTier:"信条等级",faunaSlotPlan:"变异方案",weaponFamily:"武器系列",thirdSlot:"第三理念槽",ascensionTheory:"飞升理论"};
function compare(a,b){
  return Object.keys(labels).filter(k=>stable(a[k])!==stable(b[k])).map(k=>({key:k,label:labels[k],a:a[k],b:b[k]}));
}
function lineDps(line,weapon,calc){
  if(!weapon||!line?.count||!line?.slots)return null;
  const value=calc(weapon);
  if(!Number.isFinite(value)||value<=0)return null;
  return value*line.count*line.slots;
}
const api={stable,copy,project,History,readRecord,compatibility,refs,matchScore,techTree,compare,lineDps,labels};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else root.Builder4Core=api;
})(globalThis);
