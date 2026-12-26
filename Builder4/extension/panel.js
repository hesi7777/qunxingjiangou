// 在原版应用初始化完成后加载，所有改动仅存在于预览副本。
(async function(){
"use strict";
const C=window.Builder4Core, $4=s=>document.querySelector(s);
const host=$4("#builder4");
const e=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const button=(action,label,arg="",cls="")=>`<button type="button" data-b4="${action}" data-arg="${e(arg)}" class="${cls}">${e(label)}</button>`;
const hint=text=>`<p class="b4-hint">${e(text)}</p>`;
try {
  if(!host||typeof STATE==="undefined"||typeof createDefaultState!=="function") throw Error("未检测到原版构筑器接口");
  if(typeof coreReadyPromise!=="undefined")await coreReadyPromise;
  if(!DB.meta?.version||typeof renderSimulator!=="function")throw Error("原版核心数据未就绪");
  const version=DB.meta.version, schema="cloud-builder/1", base=createDefaultState();
  const storageKey="cloud-builder-v1";
  const defaults={saved:[],draft:null,stars:false};
  let box,storeOk=true;
  try { box=JSON.parse(localStorage.getItem(storageKey)||"null")||defaults; }
  catch {box=C.copy(defaults);storeOk=false}
  try {
    if(!Array.isArray(box.saved)) throw Error("存储数据不完整");
    box.saved=box.saved.map(r=>C.readRecord(r,base));
    if(box.draft) box.draft=C.readRecord(box.draft,base);
  } catch {box=C.copy(defaults);storeOk=false;}
  let fleet=[],tasks=[],page="",choice=0,activeIndex=[],index=[],indexed=false,reading=null,detail=null,tech=null;
  let goal="科研",offset=0,phase=0,filterText="",category="",pwa=null;
  let manualSave=false,loadedName="";
  const tabs={library:"构筑库",compare:"对比",search:"全局检索",suggest:"流派建议",fleet:"编队试算",route:"发展路线",tools:"数据与离线"};
  host.innerHTML=`<div class="b4-nav"><div class="b4-strip">${Object.entries(tabs).map(([id,label])=>button("tab",label,id)).join("")}</div>
    <div class="b4-navend">${button("undo","撤销")}${button("redo","重做")}<small id="b4-save" role="status"></small></div></div>
    <div id="b4-message" role="status" hidden></div>
    <section id="b4-page" hidden><div class="b4-line"><h2 id="b4-heading"></h2>${button("close","收起 ×")}</div><div id="b4-content"></div></section>`;
  const content=$4("#b4-content"), shelf=document.createElement("section");
  shelf.id="b4-summary";
  const tools=$4(".setup-tools");
  if(tools)tools.prepend(shelf);
  else host.after(shelf);
  const snap=()=>({build:C.project(STATE),tasks:C.copy(tasks),fleet:C.copy(fleet)});
  function metrics(){
    const data=[];
    for (const row of document.querySelectorAll("#strengthDiagnosis .diagnosis-row")) {
      const name=row.querySelector(".diag-name")?.textContent;
      if(name)data.push([name,row.textContent.replace(name,"").replace(/\s+/g," ").trim()]);
    }
    for(const card of document.querySelectorAll("#jobSimOutput .job-card, #speciesEconomyOutput .job-card")){
      const job=card.querySelector(".job-name")?.textContent;
      if(!job)continue;
      for(const metric of card.querySelectorAll(".metric-pill")){
        const title=metric.querySelector("span")?.textContent;
        const value=metric.querySelector("strong")?.textContent;
        if(title&&value)data.push([job+" · "+title,value]);
      }
    }
    return data.slice(0,100);
  }
  function compareMetrics(saved){
    const old=new Map(saved.metrics||[]), current=new Map(metrics());
    if(!old.size)return hint("所选存档没有结算快照。");
    const names=new Set([...current.keys(),...old.keys()]);
    const rows=[...names].map(k=>`<tr><th>${e(k)}</th><td>${e(current.get(k)||"—")}</td><td>${e(old.get(k)||"—")}</td></tr>`);
    return `<h3>结算快照</h3>${hint("右栏取自保存时的页面，按存档当时的游戏版本和计算口径显示。")}
      <table><thead><tr><th>指标</th><th>当前预览</th><th>存档快照</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
  }
  const record=name=>({format:schema,version,metrics:metrics(),dataset:window.Builder4Data?.dataset||"",name,...snap()});
  const history4=new C.History(snap());
  function msg(t){
    const el=$4("#b4-message");
    el.hidden=!t;el.textContent=t;
  }
  function write(){
    try { if(storeOk)localStorage.setItem(storageKey,JSON.stringify(box)); }
    catch { storeOk=false; }
    showState();
  }
  function showState(){
    $4("#b4-save").textContent=!storeOk?"仅本次 · 请导出":manualSave?"草稿已保存":box.draft?"有草稿":"自动保存";
    host.querySelector('[data-b4="undo"]').disabled=history4.index<=0;
    host.querySelector('[data-b4="redo"]').disabled=history4.index>=history4.entries.length-1;
  }
  function objectName(field,id){
    if(!id)return "—";
    const type={authority:"authorities",origin:"origins",speciesClass:"species_classes",traits:"species_traits",civics:"civics",tenets:"tenets",ethics:"ethics",traditions:"traditions",ascensionPerks:"ascension_perks",resolutions:"resolutions",habitability:"species_traits"}[field];
    const rows=field==="weaponId"?DB.ships?.weapons:field==="hullId"?DB.ships?.hulls:DB[type];
    return rows?.find(x=>x.id===id)?.name||id;
  }
  function radar(){
    const rows=[...document.querySelectorAll("#strengthDiagnosis .diagnosis-row")].map(n=>[n.querySelector(".diag-name")?.textContent,n.querySelector(".diag-score")?.textContent.trim()]);
    if(rows.length!==4||rows.some(r=>!"SABCD".includes(r[1])||r[1].length!==1))return hint("选择政体或特质后显示四维诊断。");
    const shape=values=>values.map((r,i)=>[125+[0,1,0,-1][i]*r,86+[-1,0,1,0][i]*r].join(",")).join(" ");
    const titles=rows.map(([title,value],i)=>`<text x="${[125,215,125,35][i]}" y="${[14,90,167,90][i]}">${e(title)} ${e(value)}</text>`).join("");
    return `<svg class="b4-radar" viewBox="0 0 250 180" role="img" aria-label="${e(rows.map(r=>r.join(" ")).join("，"))}">
      ${[1,2,3,4,5].map(v=>`<polygon points="${shape(Array(4).fill(v*12))}"/>`).join("")}
      <path d="M125 26V146M65 86H185"/><polygon class="b4-value" points="${shape(rows.map(r=>12*(5-"SABCD".indexOf(r[1]))))}"/>${titles}</svg>
      ${hint("按原站 S 至 D 五档等距显示，仅表示等级。")}`;
  }
  function summary(){
    const badge=$4("#buildStatusBadge")?.textContent||"待配置";
    const warnings=[...document.querySelectorAll("#buildWarnings .warn-item")].map(x=>x.textContent);
    const preview=[...document.querySelectorAll("#jobSimOutput .job-card, #speciesEconomyOutput .job-card")].slice(0,10);
    const selected=[];
    for(const k of ["traits","ethics","civics","tenets","traditions","ascensionPerks","resolutions"]){
      (STATE[k]||[]).forEach((v,i)=>selected.push(button("remove",objectName(k,v)+" ×",k+"/"+i)));
    }
    const open=shelf.querySelector("details")?.open;
    shelf.innerHTML=`<div class="b4-line"><h3>实时结算</h3><b>${e(badge)}</b></div>
      ${warnings.length?`<p class="b4-alert">${e(warnings[0])}</p>`:""}
      ${radar()}
      <div class="b4-list">${selected.join("")}</div>
      <details ${open?"open":""}><summary>岗位与人口预览</summary><div id="b4-metrics"></div></details>
      <div class="b4-actions">${button("goto","查看结算","summary")}${button("tab","保存方案","library","b4-primary")}</div>`;
    const metrics=shelf.querySelector("#b4-metrics");
    for(const card of preview){
      const text=[...card.querySelectorAll(".job-name, .metric-pill")].map(x=>x.textContent.trim()).join(" · ");
      const line=document.createElement("p");line.textContent=text;metrics.append(line);
    }
    if(!metrics.childElementCount)metrics.textContent="暂无岗位数据";
  }
  let queued=false;
  function sync(){
    queued=false;
    if(history4.push(snap())){
      manualSave=true;
      box.draft=record("最近编辑");
      write();
      if(["suggest","compare","fleet"].includes(page))draw();
    }
    summary();showState();
  }
  function schedule(){
    if(!queued){queued=true;queueMicrotask(sync);}
  }
  function apply(state){
    Object.assign(STATE,C.copy(state.build));
    tasks=C.copy(state.tasks);fleet=C.copy(state.fleet);
    syncEnvInputs();
    renderSimulator();
    if(STATE.activeView==="ships")renderShipyard();
    sync();
  }
  function edit(){
    STATE.activeTemplateId="";
    renderSimulator();
    sync();
  }
  function readSaved(v){return C.readRecord(v,base);}
  function one(id){return id==="draft"?box.draft:box.saved[Number(id)];}
  function exportJson(v){
    const url=URL.createObjectURL(new Blob([JSON.stringify(v,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.download=(v.name||"构筑").replace(/[\\/:*?"<>|]/g,"_")+".json";a.href=url;a.click();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  const metadata=window.Builder4Data||{};
  function issues(r){
    const list=C.compatibility(r,DB,r.dataset===metadata.dataset?{}:metadata.changed||{});
    if(r.build.midStructs?.length && typeof getMidStructPool==="function"){
      const pool=new Set(getMidStructPool().map(x=>x.id));
      for(const id of r.build.midStructs)if(!pool.has(id))list.push("找不到巨构或遗物 "+id);
    }
    return list;
  }
  function library(){
    const row=(r,id)=>`<article><div class="b4-line"><strong>${e(r.name)}</strong><small>${e(r.version)}</small></div>
      <p>${e(objectName("authority",r.build.authority))} · ${e(objectName("origin",r.build.origin))} · ${r.build.civics?.length||0} 项理念</p>
      <div class="b4-actions">${button("load","读取",id)}${button("export","导出",id)}${id!=="draft"?button("compare","对比",id)+button("removeSave","删除",id):""}</div></article>`;
    return `<div class="b4-actions"><input id="b4-name" aria-label="构筑名称" maxlength="55" value="${e(loadedName)}" placeholder="给当前构筑命名">
      ${button("save","另存新方案","","b4-primary")}${button("export","导出当前","current")}
      <label class="b4-file">导入 JSON<input type="file" id="b4-import" accept=".json,application/json"></label></div>
      ${hint(storeOk?"具名方案与草稿只保存在此浏览器。读取前可另存当前配置，导入只会新增方案。":"本地存储不可用。刷新前请导出构筑。")}
      <div class="b4-grid">${box.draft?row(box.draft,"draft"):""}${box.saved.map(row).join("")}</div>`;
  }
  function showValue(k,v){
    if(typeof v==="boolean")return v?"开":"关";
    if(Array.isArray(v))return v.map(x=>objectName(k,x)).join("、")||"—";
    if(v&&typeof v==="object")return Object.entries(v).map(([key,value])=>key+" "+showValue(key,value)).join("，")||"—";
    return objectName(k,v);
  }
  function compare(){
    if(!box.saved.length)return hint("先在构筑库中保存要比较的方案。")+button("tab","进入构筑库","library");
    if(!box.saved[choice])choice=0;
    const chosen=box.saved[choice], diff=C.compare(snap().build,chosen.build);
    return `<div class="b4-actions">当前构筑与<select aria-label="比较对象" id="b4-choice">${box.saved.map((v,i)=>`<option value="${i}" ${choice===i?"selected":""}>${e(v.name)}</option>`).join("")}</select>的配置差异</div>
      ${diff.length?`<table><thead><tr><th>项目</th><th>当前</th><th>${e(chosen.name)}</th></tr></thead><tbody>${diff.map(r=>`<tr><th>${e(r.label)}</th><td>${e(showValue(r.key,r.a))}</td><td>${e(showValue(r.key,r.b))}</td></tr>`).join("")}</tbody></table>`:hint("已比较的构筑字段相同。")}
      ${compareMetrics(chosen)}
      ${hint(issues(chosen).join("，")||"已检查引用的主要条目。具体互斥条件仍由原站校验。")}`;
  }
  function createIndexRow(row,cat){
    const mods=new Set();
    for(const [key,v] of Object.entries(row)) if(/modifier|produces|upkeep/.test(key)&&v&&typeof v==="object"){
      for(const sub of Object.keys(v)){mods.add(sub);mods.add(modLabel(sub));}
    }
    return {row,cat,name:String(row.name||"").toLowerCase(),id:String(row.id||"").toLowerCase(),
      mods:[...mods].join(" ").toLowerCase(),body:[row.desc,row.effect_desc,row.category_name].filter(Boolean).join(" ").toLowerCase()};
  }
  async function indexAll(){
    if(indexed)return;
    if(reading)return reading;
    reading=(async()=>{
      const result=[],missing=[];
      for(const cat of CODEX_CATEGORIES){
        try{
          await ensureData([cat.id]);
          for(const it of getCodexDataset(cat.id)) result.push(createIndexRow(it,cat));
        }catch{missing.push(cat.label)}
        if(result.length>0)await new Promise(resolve=>setTimeout(resolve,0));
      }
      index=result; indexed=!missing.length;
      if(page==="search"){
        const status=$4("#b4-index");
        if(status)status.textContent=index.length+" 条已载入"+(missing.length?"，未载入 "+missing.join("、"):"");
        search();
      }
    })().finally(()=>{reading=null;});
    return reading;
  }
  function searchPage(){
    return `<div class="b4-actions"><input id="b4-q" type="search" aria-label="全库关键词" value="${e(filterText)}" placeholder="中文、ID 或修正名，可用空格组合">
      <select id="b4-cat" aria-label="限定类别"><option value="">所有分类</option>${CODEX_CATEGORIES.map(c=>`<option value="${e(c.id)}" ${category===c.id?"selected":""}>${e(c.label)}</option>`).join("")}</select></div>
      <p id="b4-index">${indexed?index.length+" 条已载入":"正在读取百科，首次检索会下载其余分类。"}</p>
      <div class="b4-split"><div id="b4-hits"></div><article id="b4-detail">点选条目查看效果与科技前置。</article></div>`;
  }
  function search(resetPage=true){
    if(resetPage)offset=0;
    if(page!=="search")return;
    const q=filterText.trim().toLowerCase();
    activeIndex=index.filter(r=>!category||r.cat.id===category).map(r=>({r,score:q?C.matchScore(r,q):1}))
      .filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
    const hits=$4("#b4-hits"),size=40;
    if(offset>=activeIndex.length)offset=0;
    const end=Math.min(activeIndex.length,offset+size);
    hits.innerHTML=hint(activeIndex.length? (offset+1)+"–"+end+" / "+activeIndex.length+" 条":"没有匹配条目")+
      (offset?button("prevHits","上一页"):"")+
      activeIndex.slice(offset,end).map(({r},i)=>button("hit",r.cat.label+" · "+r.row.name,i+offset)).join("")+
      (end<activeIndex.length?button("nextHits","下一页"):"");
    hits.scrollTop=0;
    detail=null;
    $4("#b4-detail").textContent="点选条目查看效果与科技前置。";
  }
  function describe(idx){
    detail=activeIndex[idx]?.r;
    if(!detail)return;
    const row=detail.row;
    const values=Object.entries(row.modifiers||row.modifier||row.total_modifiers||{}).filter(([,v])=>typeof v==="number");
    let extra="";
    if(detail.cat.id==="technologies"){
      tech=C.techTree(DB.technologies,row.id);
      extra=`<h4>前置关系</h4>${hint("按数据中列出的前置 ID 展开，事件、动态条件和替代路径需另行确认。")}
        ${tech.result.map((n,i)=>`<div class="b4-tech" style="margin-left:${Math.min(6,n.depth)*10}px">${e(n.name)} ${n.status?e(n.status):button("planTech","加入路线",i)}</div>`).join("")}${tech.truncated?hint("前置较多，暂列出前 160 项。"):""}`;
    }
    $4("#b4-detail").innerHTML=`<h3>${e(row.name)}</h3><small>${e(row.id)}</small>
      <p>${e(row.effect_desc||"")}</p><p>${e(row.desc||"")}</p>
      ${values.map(([k,v])=>`<div class="b4-line">${button("related",modLabel(k),k)}<b>${e(formatModifierValue(k,v))}</b></div>`).join("")}
      <div class="b4-actions">${button("codex","打开原词条")}${button("note","加入路线")}</div>${extra}`;
  }
  function suggestions(){
    const goals={科研:/research|tech|scientist/,经济:/produces|jobs|upkeep|trade|growth|workforce/,军事:/fleet|ship|naval|weapon|army|command/,凝聚力:/unity|tradition|ascension/};
    const selected=new Set([STATE.origin,STATE.authority,...STATE.ethics,...STATE.civics,...STATE.traditions,...STATE.ascensionPerks,...STATE.traits].filter(Boolean));
    const fit=BUILD_TEMPLATES.map(tpl=>{
      const overlap=[...new Set(C.refs(tpl.state).map(([,id])=>id).filter(id=>selected.has(id)))];
      return {tpl,overlap};
    }).filter(x=>x.overlap.length).sort((a,b)=>b.overlap.length-a.overlap.length);
    const groups=[
      ["理念","civics",DB.civics,STATE.civics,checkItemValidity],
      ["特质","species",DB.species_traits.filter(t=>t.is_initial&&!t.is_habitability&&!t.is_innate&&!getAllSpeciesTraitIds(STATE).includes(t.id)),STATE.traits,checkTraitValidity],
      ["传统","traditions",DB.traditions,STATE.traditions,checkTraditionValidity],
      ["飞升","perks",DB.ascension_perks,STATE.ascensionPerks,(r,ctx)=>checkPerkValidity(r,ctx,ctx.ascensionPerks.length)]
    ];
    const cards=groups.map(([label,step,rows,picked,validate])=>{
      const options=[];
      for(const r of rows){
        if(picked.includes(r.id))continue;
        const values=Object.entries(step==="traditions"?getTraditionEffectiveMods(r,STATE):r.modifiers||{});
        const relevant=values.filter(([k,v])=>goals[goal].test(k)&&typeof v==="number"&&v!==0&&isGoodModifier(k,v));
        if(!relevant.length)continue;
        const chk=validate(r,STATE);
        if(!chk.ok)continue;
        options.push({r,relevant,unknown:!!chk.unknowns?.length});
      }
      options.sort((a,b)=>Number(a.unknown)-Number(b.unknown)||b.relevant.length-a.relevant.length);
      return `<article><h3>${label}</h3>${options.slice(0,4).map(({r,relevant,unknown})=>`<p><strong>${e(r.name)}</strong> ${unknown?"· 有未校验条件":""}<br>
        ${e(relevant.map(([k,v])=>modLabel(k)+" "+formatModifierValue(k,v)).join("，"))}</p>`).join("")||hint("当前没有匹配条目。")}${button("goto","进入"+label+"页",step)}</article>`;
    }).join("");
    return `<div class="b4-actions">${Object.keys(goals).map(g=>button("goal",g,g,g===goal?"b4-primary":"")).join("")}</div>
      ${hint("根据已选政体、思潮和起源筛除明确冲突，再按目标相关的有利修正项数排序。候选各自独立，点数、槽位、其他代价和组合冲突须在套用后检查。")}
      <div class="b4-grid">${cards}</div><h3>相近的现有模板</h3>
      ${fit.length?fit.slice(0,3).map(({tpl,overlap})=>`<p>${e(tpl.name)} · ${overlap.length} 项选择相同</p>`).join(""):hint("先选择政体、起源或理念。")}${button("templates","查看模板")}`;
  }
  function fleetPage(){
    const hull=getCurrentHull();
    const pool=hull?getWeaponPool(hull):[], current=getCurrentWeapon();
    let sum=0,unknown=0;
    const lines=fleet.map((line,i)=>{
      const w=DB.ships.weapons.find(x=>x.id===line.weapon);
      const h=DB.ships.hulls.find(x=>x.id===line.hull);
      const dps=C.lineDps(line,w,getWeaponDps);
      if(dps==null)unknown++;else sum+=dps;
      return `<tr><td>${e(h?.name||line.hull)} × ${line.count}</td><td>${e(w?.name||line.weapon)} × ${line.slots}</td><td>${dps==null?"未计入":dps.toFixed(2)}</td><td>${button("delLine","移除",i)}</td></tr>`;
    });
    return `<div class="b4-line"><h3>${e(hull?.name||"尚未选定舰体")}</h3>${button("yard","调整舰体与舰段")}</div>
      ${hint("从原工坊允许的武器池中挑选。每行代表一组同型舰的同一种武器，按原站基础日伤 × 每舰件数 × 艘数求和。件数需自行核对槽位，未计护盾、射程或机动。")}
      <div class="b4-actions"><select id="b4-weapon" aria-label="候选武器">${pool.map(w=>`<option value="${e(w.id)}" ${w.id===current?.id?"selected":""}>${e(w.name)} · ${e(w.size)} · ${getWeaponDps(w).toFixed(2)}</option>`).join("")}</select>
        <label>每舰件数 <input id="b4-slots" type="number" min="1" max="9999" value="1"></label>
        <label>艘数 <input id="b4-count" type="number" min="1" max="9999" value="1"></label>
        ${button("addLine","加入试算","","b4-primary")}${button("equip","在原工坊选用此武器")}</div>
      <table><thead><tr><th>舰体</th><th>武器</th><th>基础日伤</th><th></th></tr></thead><tbody>${lines.join("")}</tbody></table>
      <p>已计入的武器合计 <b>${sum.toFixed(2)}</b>　${unknown?"未计入 "+unknown+" 组":""}</p>
      <h3>目标防御对比</h3>${hint("切换原工坊敌人后可查看原有有效伤害排行。试算总数仅统计基础伤害。")}
      <div class="b4-actions">${ENEMY_PROFILES.map(p=>button("enemy",p.name,p.id,STATE.enemyProfile===p.id?"b4-primary":"")).join("")}</div>`;
  }
  function routePage(){
    return `<div class="b4-actions"><label>新增到 <select id="b4-phase">${["开局","中期","后期"].map((s,i)=>`<option value="${i}" ${phase===i?"selected":""}>${s}</option>`).join("")}</select></label>
      <input id="b4-note" maxlength="130" placeholder="输入里程碑或资源目标" aria-label="里程碑">
      ${button("addTask","添加目标","","b4-primary")}${button("seed","从当前构筑生成")}${button("techSearch","查科技前置")}</div>
      ${hint("按当前起源、理念、传统与飞升生成可编辑清单。阶段划分供规划使用，不代表游戏解锁年份。")}
      <div class="b4-grid">${["开局","中期","后期"].map((label,n)=>`<article><h3>${label}</h3>
      ${tasks.map((t,i)=>t.phase===n?`<div class="b4-task"><label><input type="checkbox" data-task="${i}" ${t.done?"checked":""}> ${e(t.text)}</label>
        <div class="b4-actions">${button("earlier","前一阶段",i)}${button("later","后一阶段",i)}${button("up","上移",i)}${button("delTask","移除",i)}</div></div>`:"").join("")||hint("尚无目标")}</article>`).join("")}</div>`;
  }
  function toolsPage(){
    const a=metadata.audit||{};
    return `<div class="b4-grid"><article><h3>数据检查</h3><p>${e(version)} · ${a.files||0} 份数据</p>
       <p>错误 ${a.errors?.length||0} 项，待核查 ${a.notes?.length||0} 项</p>
       ${[...(a.errors||[]),...(a.notes||[])].slice(0,8).map(hint).join("")}
       ${hint("完整报告位于预览副本的 reports 目录。")}</article>
       <article><h3>界面与离线</h3><div class="b4-actions">${button("stars",box.stars?"关闭星空":"开启星空")}${button("offline","下载离线数据")}${pwa?button("install","安装应用"):""}</div>
       ${hint("离线包仅在 HTTPS 或本机 HTTP 上可用，需缓存所有站点数据。浏览器清理站点数据会同时移除存档。")}</article></div>`;
  }
  function draw(){
    const ui={library,compare,search:searchPage,suggest:suggestions,fleet:fleetPage,route:routePage,tools:toolsPage};
    $4("#b4-page").hidden=!page;
    host.querySelectorAll('[data-b4="tab"]').forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.arg===page)));
    if(!page){content.replaceChildren();return;}
    $4("#b4-heading").textContent=tabs[page];
    content.innerHTML=ui[page]();
    if(page==="search"){search();indexAll().catch(err=>msg(err.message));}
  }
  function openPage(target){
    page=target; msg("");draw();
    if(page) host.scrollIntoView({block:"start"});
  }
  function archive(item){
    const next=readSaved(item);
    if(box.saved.length>=80)throw Error("本地最多保留 80 套，请导出后腾出位置。");
    box.saved.unshift(next);
    write();draw();msg(storeOk?"已增加一份独立存档。":"暂存在本页，请及时导出。");
  }
  const validText=value=>{
    const text=value.trim();
    if(!text||/[<>"'\\\x00-\x1f]/.test(text))throw Error("请填写名称，避免引号、反斜杠或尖括号。");
    return text;
  };
  function task(text,n=phase,id=""){
    if(tasks.length>=200)throw Error("路线已达到 200 项上限");
    if(!tasks.some(t=>t.text===text))tasks.push({text,phase:n,done:false,tech:id});
  }
  async function action(buttonEl){
    const {b4:cmd,arg}=buttonEl.dataset;
    const i=Number(arg);
    msg("");
    if(cmd==="tab"||cmd==="close"){openPage(cmd==="tab"&&page!==arg?arg:"");return;}
    if(cmd==="undo"||cmd==="redo"){
      const prev=history4.move(cmd==="undo"?-1:1);
      if(prev){apply(prev);box.draft=record("最近编辑");manualSave=true;write();draw();}
      return;
    }
    if(cmd==="remove"){
      const [key,number]=arg.split("/");
      STATE[key].splice(Number(number),1);edit();return;
    }
    if(cmd==="goto"){openPage("");switchStep(arg);return;}
    if(cmd==="templates"){
      openPage("");switchStep("species");
      const h=$4('[data-collapse-trigger="buildTemplates"]');
      if(h.getAttribute("aria-expanded")!=="true")h.click();
      h.scrollIntoView({block:"center"});return;
    }
    if(cmd==="save"){archive(record(validText($4("#b4-name").value)));return;}
    if(cmd==="export"){exportJson(arg==="current"?record("当前构筑"):one(arg));return;}
    if(cmd==="removeSave"){buttonEl.textContent="确认删除此存档";buttonEl.dataset.b4="confirmRemoval";return;}
    if(cmd==="confirmRemoval"){box.saved.splice(i,1);write();draw();return;}
    if(cmd==="load"){
      const r=readSaved(one(arg));
      if(r.tasks.some(t=>t.tech))await ensureData(["technologies"]);
      const warnings=issues(r);
      if(warnings.length){
        msg("未替换当前构筑。"+warnings.join("。"));
        return;
      }
      const before=snap();
      try{apply(r);}catch(err){apply(before);throw err;}
      loadedName=r.name;draw();msg("已读取 "+r.name+"。原站诊断已刷新，可撤销。");return;
    }
    if(cmd==="compare"){choice=i;openPage("compare");return;}
    if(cmd==="goal"){goal=arg;draw();return;}
    if(cmd==="nextHits"||cmd==="prevHits"){offset=Math.max(0,offset+(cmd==="nextHits"?40:-40));search(false);return;}
    if(cmd==="hit"){describe(i);return;}
    if(cmd==="related"){filterText=arg;category="";draw();return;}
    if(cmd==="codex"&&detail){
      const target=detail;
      openPage("");$4("#codexSearch").value=target.row.id;
      $4("#categorySearch").value="";
      STATE.codexCat=target.cat.id;STATE.codexLimit=60;activateView("codex");
      if(typeof filterCodexCategories==="function")filterCodexCategories();
      return;
    }
    if(cmd==="techSearch"){category="technologies";filterText="";openPage("search");return;}
    if(cmd==="planTech"||cmd==="note"){
      if(cmd==="planTech")task("研究 · "+tech.result[i].name,phase,tech.result[i].key);
      else task(detail.cat.label+" · "+detail.row.name);
      sync();msg("已加入发展路线，同名项目会自动去重。");return;
    }
    if(cmd==="addTask")task(validText($4("#b4-note").value));
    if(cmd==="seed"){
      for(const [k,n] of [["origin",0],["civics",0],["traditions",1],["ascensionPerks",2]]){
        const ids=Array.isArray(STATE[k])?STATE[k]:[STATE[k]];
        for(const id of ids)if(id)task(C.labels[k]+" · "+objectName(k,id),n);
      }
    }
    if(cmd==="delTask")tasks.splice(i,1);
    if(cmd==="earlier")tasks[i].phase=Math.max(0,tasks[i].phase-1);
    if(cmd==="later")tasks[i].phase=Math.min(2,tasks[i].phase+1);
    if(cmd==="up"){
      for(let j=i-1;j>=0;j--)if(tasks[j].phase===tasks[i].phase){
        [tasks[i],tasks[j]]=[tasks[j],tasks[i]];break;
      }
    }
    if(cmd==="yard"||cmd==="enemy"){
      if(cmd==="enemy")STATE.enemyProfile=arg;
      openPage("");activateView("ships");sync();return;
    }
    if(cmd==="equip"||cmd==="addLine"){
      const h=getCurrentHull(),w=h&&getWeaponPool(h).find(w=>w.id===$4("#b4-weapon").value);
      if(!w)throw Error("当前舰体没有可用的候选武器。");
      if(cmd==="equip"){
        STATE.weaponId=w.id;STATE.weaponFamily=w.family;STATE.shipTouched=true;
        edit();openPage("");activateView("ships");return;
      }
      const slots=Number($4("#b4-slots").value),count=Number($4("#b4-count").value);
      if(![slots,count].every(n=>Number.isInteger(n)&&n>0&&n<=9999))throw Error("请输入 1 至 9999 的整数。");
      if(fleet.length>=120)throw Error("单份方案最多可添加 120 组。");
      fleet.push({hull:h.id,weapon:w.id,slots,count});
    }
    if(cmd==="delLine")fleet.splice(i,1);
    if(cmd==="stars"){box.stars=!box.stars;document.body.classList.toggle("b4-stars",box.stars);write();}
    if(cmd==="install"&&pwa){await pwa.prompt();pwa=null;}
    if(cmd==="offline"){
      if(!navigator.serviceWorker||!window.isSecureContext)throw Error("请在 HTTPS 或本机预览服务中开启离线功能。");
      msg("正在下载离线包，失败时不会清除现有方案。");
      const reg=await navigator.serviceWorker.register("./b4-sw.js");
      await reg.update();
      const worker=reg.installing||reg.waiting||reg.active;
      if(!worker)throw Error("离线包暂不可用");
      if(worker.state!=="activated")await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error("离线下载超时，请检查连接。")),60000);
        worker.addEventListener("statechange",()=>{
          if(worker.state==="activated"){clearTimeout(timer);resolve();}
          if(worker.state==="redundant"){clearTimeout(timer);reject(Error("离线包未能完整下载。"));}
        });
      });
      msg("离线包已启用。请在此地址刷新后测试。");return;
    }
    sync();draw();
  }
  function click(event){
    const btn=event.target.closest("[data-b4]");
    if(btn)action(btn).catch(err=>msg("操作未完成，"+err.message));
  }
  host.addEventListener("click",click);
  shelf.addEventListener("click",click);
  let debounce;
  host.addEventListener("input",ev=>{
    if(ev.target.id==="b4-q"){
      filterText=ev.target.value;
      clearTimeout(debounce);debounce=setTimeout(search,110);
    }
  });
  host.addEventListener("change",async ev=>{
    const el=ev.target;
    try{
      if(el.id==="b4-choice"){choice=Number(el.value);draw();}
      if(el.id==="b4-phase")phase=Number(el.value);
      if(el.id==="b4-cat"){category=el.value;search();}
      if(el.hasAttribute("data-task")){tasks[Number(el.dataset.task)].done=el.checked;sync();}
      if(el.id==="b4-import"&&el.files.length){
        const f=el.files[0];
        if(f.size>1024*1024)throw Error("导入文件超过 1 MB。");
        archive(JSON.parse((await f.text()).replace(/^\uFEFF/,"")));
      }
    }catch(err){msg("无法导入或更新，"+err.message);el.value="";}
  });
  document.addEventListener("keydown",ev=>{
    if(ev.defaultPrevented||ev.target.closest("input,textarea,select,[contenteditable]"))return;
    if(ev.key==="Escape"&&page){openPage("");return;}
    if((ev.ctrlKey||ev.metaKey)&&["z","y"].includes(ev.key.toLowerCase())){
      ev.preventDefault();
      const redo=ev.key.toLowerCase()==="y"||ev.shiftKey;
      host.querySelector(redo?'[data-b4="redo"]':'[data-b4="undo"]').click();
    }
  });
  window.addEventListener("beforeinstallprompt",ev=>{pwa=ev;if(page==="tools")draw();});
  document.body.classList.toggle("b4-stars",!!box.stars);
  const watcher=new MutationObserver(schedule);
  for(const sel of ["#selectedChips","#buildStatusBadge","#strengthDiagnosis","#shipDesignerMount"]){
    const target=$4(sel);
    if(target)watcher.observe(target,{childList:true,subtree:true});
  }
  document.addEventListener("change",ev=>{if(!host.contains(ev.target))schedule()});
  document.addEventListener("click",ev=>{
    if(!host.contains(ev.target)&&!shelf.contains(ev.target))schedule();
  });
  if(!storeOk)msg("浏览器未允许持久化，请在关闭前导出方案。");
  else if(box.draft)msg("发现上次草稿。可在构筑库中读取，继续编辑将更新草稿。");
  sync();
}catch(error){
  if(host)host.textContent="扩展未能启动，原版界面保持可用。"+error.message;
  console.warn("Builder4",error);
}
})();
