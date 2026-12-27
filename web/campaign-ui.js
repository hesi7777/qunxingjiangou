// 推演存档和 JSON 文件共用格式，构筑分享链接保持独立。
const CampaignUI=(()=>{
  const C=Campaign, esc=t=>escapeHtml(String(t)), n=(v,d=1)=>Number.isFinite(v)?Number(v.toFixed(d)).toLocaleString("zh-CN"):"—";
  const signed=v=>(v>0?"+":"")+n(v);
  const month=day=>day===null?"未达到":(2200+Math.floor(day/360))+"." + String(1+Math.floor(day%360/30)).padStart(2,"0");
  const fullDate=day=>month(day)+"."+String(day%30+1).padStart(2,"0");
  const prefix="stellaris_campaign_462_", pages=["战备总览","经济运营","舰队与交战","解锁进度","方案对比","月度计划"];
  const fields=["authority","speciesClass","species","shipCategory","yardCategory","faunaSlotPlan","habitability","traits","secondary",
    "rulerTrait","citizenship","hullId","weaponId","weaponFamily","shipTouched","enemyProfile","ethics","origin","civics","resolutions",
    "midStructs","policies","traditions","tenets","tenetTier","ascensionPerks","ascensionTheory","thirdSlot","councilorLevel","activeTemplateId",
    "customShipSections","env","showAdvTraits","showAbsolute","campaign"];
  let civicSlot=-1, page=0, saveTimer, saveMessage="", ready=false, searchText="", lastName="";
  const slots=[1,2,3,4], node=()=>$("#campaignPanel"),plan=()=>STATE.campaign ||= C.defaults(STATE);
  function syncFleet(){
    const p=STATE.campaign;
    if(!p || !DB.ships?.hulls)return;
    if(findById(DB.ships.hulls,p.fleet)?.shipCategory!==STATE.shipCategory){
      p.fleet=C.basic(STATE);
      p.other="";
      p.override=p.foodOverride=p.upkeepA=p.upkeepE=p.upkeepF=p.coreCost=0;
    }
  }
  const title=s=>C.guides[s.activeTemplateId]?.[0]||BUILD_TEMPLATES.find(t=>t.id===s.activeTemplateId)?.tag||lookupName("origin",s.origin)||"自定义帝国";
  const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
  const strings=v=>Array.isArray(v)&&v.every(x=>typeof x==="string");
  const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  const validYear=v=>integer(v,2200,2350);
  function check(ok,key){
    if(!ok)throw new Error("方案字段缺失或无效："+key);
  }
  function validAction(a){
    if(!record(a)||typeof a.type!=="string"||!Object.hasOwn(C.actions,a.type)||!validYear(a.year)||!integer(a.month,1,12))return false;
    if(a.type==="tradition")return typeof a.id==="string";
    if(!Number.isFinite(a.qty)||Math.abs(a.qty)>100000)return false;
    if(a.type==="fieldIncome")return Math.abs(a.qty)<=10000&&typeof a.area==="string"&&Object.hasOwn(C.fields,a.area);
    if(a.type==="ships"||a.type==="farm")return integer(a.qty,1,500)&&(a.start===undefined||integer(a.start,1,30));
    return a.qty>0&&(a.type==="unityFee"||Number.isFinite(a.price)&&a.price>=0&&a.price<=100000);
  }
  function mergePlan(s,importing){
    const saved=s.campaign, p=C.defaults(s);
    check(record(saved),"campaign");
    for(const [key,base] of Object.entries(p)){
      if(!Object.hasOwn(saved,key))continue;
      const v=saved[key];
      if(!importing&&v===null)continue;
      if(record(base)){
        const valid=key==="fieldIncome"?x=>Number.isFinite(x)&&x>=0&&x<=100000:
          key==="council"?x=>integer(x,0,10):x=>x===0||validYear(x);
        check(record(v)&&Object.values(v).every(valid),key);
        p[key]={...base,...v};
      }else if(key==="actions"){
        check(Array.isArray(v)&&v.every(validAction),key);
        p.actions=v.map(a=>({...a}));
      }else if(key==="weights"){
        check(Array.isArray(v)&&v.length<=base.length&&(!importing||v.length===base.length)&&
          v.every(x=>Number.isFinite(x)&&x>=0&&x<=100),key);
        p.weights=base.map((x,i)=>v[i]??x);
      }else if(Array.isArray(base)){
        check(strings(v),key);
        p[key]=[...v];
      }else{
        check(typeof base==="number"?Number.isFinite(v)&&Math.abs(v)<=1000000:typeof v===typeof base,key);
        p[key]=v;
      }
    }
    if(saved.reference==="clone")p.reference="clone";
    for(const key of ["year","war","end"])check(validYear(importing?saved[key]:p[key]),key);
    for(const key of ["month","warMonth"])check(integer(p[key],1,12),key);
    for(const key of ["yards","extraYards"])check(integer(p[key],0,50),key);
    check(integer(p.travel,0,3600),"travel");
    check(integer(p.target,1,5000),"target");
    if(p.war===2350){p.war=2349;p.end=2350;}
    return p;
  }
  // 每次解析都生成独立的构筑和推演，旧档缺项从该帝国的默认值补齐。
  function parseSave(raw,importing=false){
    let obj;
    try{obj=JSON.parse(raw);}catch{throw new Error("JSON 格式错误，请选择已导出的方案文件");}
    if(obj?.version!==1)throw new Error("不支持的方案版本，需要 version 1");
    const s=obj.state, base=createDefaultState();
    check(record(s),"state");
    check(obj.label===undefined||typeof obj.label==="string","label");
    for(const key of importing?["traits","civics","ethics","traditions"]:["traits","civics"])check(strings(s[key]),key);
    for(const key of fields){
      if(key==="campaign")continue;
      const d=base[key];
      if(!Object.hasOwn(s,key))s[key]=d;
      if(Array.isArray(d))check(strings(s[key]),key);
      else if(record(d)){
        check(record(s[key]),key);
        s[key]={...d,...s[key]};
        for(const [k,v] of Object.entries(d))check(Array.isArray(v)?strings(s[key][k]):typeof s[key][k]===typeof v,key+"."+k);
      }else check(typeof s[key]===typeof d,key);
    }
    check(Object.values(s.policies).every(v=>typeof v==="string"),"policies");
    check(Object.values(s.customShipSections).every(m=>record(m)&&Object.values(m).every(v=>typeof v==="string")),"customShipSections");
    s.campaign=importing||s.campaign!=null?mergePlan(s,importing):null;
    return {label:obj.label||title(s),state:s};
  }
  function read(key){
    try{
      const raw=localStorage.getItem(prefix+key);
      return raw?parseSave(raw):null;
    }catch{return null;}
  }
  function serialize(label){
    const state=Object.fromEntries(fields.map(k=>[k,STATE[k]]));
    return JSON.stringify({version:1,label,state});
  }
  function write(key,label) {
    try {
      localStorage.setItem(prefix+key,serialize(label));
      saveMessage=key==="auto"?"已自动保存到本机":"已保存到 "+key+" 号位";
    } catch {saveMessage="无法写入本地存储，更改仅保留在本页";}
  }
  function restore(obj) {
    if(!obj)return;
    for(const key of fields)STATE[key]=obj.state[key];
  }
  function loadPlan(obj){
    restore(obj);civicSlot=-1;lastName=obj.label;searchText="";
    syncEnvInputs();renderSimulator();render();
  }
  function exportPlan(){
    const raw=serialize(lastName.trim()||title(STATE));
    const url=URL.createObjectURL(new Blob([raw],{type:"application/json;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=url;link.download="实战推演-"+plan().year+".json";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function importPlan(input){
    const file=input.files[0];
    if(!file)return;
    input.value="";
    let obj;
    try{obj=parseSave(await file.text(),true);}
    catch(e){showToast("导入失败："+e.message);return;}
    loadPlan(obj);
    showToast("已导入方案，手动档位保持不变");
  }
  function restoreAuto(){restore(read("auto"));}
  function flush(){
    if(!ready)return;
    clearTimeout(saveTimer);
    write("auto","自动存档");
    const status=$("#cpSaved");
    if(status)status.textContent=saveMessage;
  }
  function queueSave(){
    if(!ready)return;
    syncFleet();
    clearTimeout(saveTimer);saveTimer=setTimeout(flush,250);
  }
  function open(reset=false){if(reset){page=0;searchText="";lastName="";}loadViewData("campaign",[...SHIP_FILES,"technologies","static_modifiers"],render);}
  const btn=(op,label,primary=false)=>`<button type="button" class="btn btn-sm ${primary?"btn-primary":""}" data-cp="${esc(op)}">${esc(label)}</button>`;
  const card=(name,body,wide=false)=>`<section class="cp-card${wide?" cp-wide":""}"><h3>${esc(name)}</h3>${body}</section>`;
  const tip=txt=>`<p class="cp-tip">${esc(txt)}</p>`;
  const tags=items=>`<div class="cp-tags">${items.filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join("")}</div>`;
  const wrap=inner=>`<div class="cp-fields">${inner}</div>`;
  const row=(k,v,accent="")=>`<div class="cp-row"><span>${esc(k)}</span><strong class="${accent}">${esc(v)}</strong></div>`;
  const grid=(cols,rows)=>`<div class="cp-scroll"><table><thead><tr>${cols.map(k=>`<th>${esc(k)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  function value(key){
    return key.split(":").reduce((obj,k)=>obj?.[k],plan())??0;
  }
  function num(key,label,min=0,max=100000,step=1,optional=false) {
    return `<label>${esc(label)}<input data-key="${esc(key)}" type="number" min="${min}" max="${max}" step="${step}" ${optional?'data-date="1" placeholder="未解锁"':""} value="${optional&&!value(key)?"":esc(value(key))}"></label>`;
  }
  const year=(k,t)=>num(k,t,k==="end"?plan().war+1:2200,k==="war"?2349:2350);
  const date=(k,t)=>num(k,t,2200,2350,1,true);
  function select(key,label,opts){
    return `<label>${esc(label)}<select data-key="${esc(key)}">${Object.entries(opts).map(([k,v])=>`<option value="${esc(k)}" ${String(value(key))===k?"selected":""}>${esc(v)}</option>`).join("")}</select></label>`;
  }
  const yes=(k,t)=>select(k,t,["否","是"]);
  const months=Array.from({length:12},(_,i)=>(i+1)+" 月");
  const monthSelect=(key,label)=>select(key,label,Object.fromEntries(months.map((m,i)=>[i+1,m])));
  const shipMode=()=>select("shipMode","造舰方式",["连续造舰","按计划下单"]);
  function top(r,p){
    const years=[2200,2205,2210,2215,2220,2230,2250,2300];
    const phase=r.end<r.warDay?(p.year<p.begin?"和平":"备战"):p.year<p.end?"交战":"战后";
    const metrics=Object.entries(C.resources).map(([k,name])=>`<div title="库存与月净收入，造舰下单另扣"><span>${name}</span><b>${n(r.stock[k],0)}</b><small class="${r.net[k]<0?"cp-warn":"cp-good"}">${signed(r.net[k])} / 月</small></div>`).join("");
    return `<div class="cp-strip">${metrics}<div><span>海军容量</span><b>${r.cap} / ${r.capacity}</b><small>${r.delivered} 艘已完工</small></div></div>
      <div class="cp-head"><div><div class="cp-kicker">${esc(title(STATE))} · ${phase} · 4.6.2</div><h2>${month(r.end)} <span>推演</span></h2>
      <div class="cp-period">${btn("step:-1","上月")}${monthSelect("month","观察月")}${btn("step:1","下月")}</div></div>
      <div class="cp-slider"><input aria-label="推演到哪一年" type="range" min="2200" max="2350" value="${p.year}" data-key="year">
      <div>${years.map(y=>btn("year:"+y,y,y===p.year)).join("")}</div></div>
      <div class="cp-score" title="按方案对比页中的六项权重折算"><strong>${n(r.score,0)}</strong><span>方案分 / 100</span></div></div>
      <div class="cp-menu">${[0,5,1,2,3,4].map(i=>btn("page:"+i,pages[i],page===i)).join("")}<span id="cpSaved" role="status">${esc(saveMessage)}</span></div>`;
  }
  function timeline(r,p){
    const rows=r.history, max=Math.max(1,...rows.map(t=>t.ships),p.target);
    const x=i=>Math.round(35+630*rows[i].day/Math.max(1,r.end)),y=v=>Math.round(135-114*v/max);
    const points=rows.map((t,i)=>x(i)+","+y(t.ships)).join(" ");
    return `<svg class="cp-plot" role="img" aria-label="历年完工舰船数，虚线为目标" viewBox="0 0 700 159">
      <defs><linearGradient id="cpShade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".3"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".02"/></linearGradient></defs>
      <path stroke="var(--border)" d="M24 20H674M24 77H674M24 135H674"/>
      <polygon points="24,135 ${points} ${x(rows.length-1)},135" fill="url(#cpShade)"/>
      <path stroke="var(--warn)" stroke-dasharray="6 6" d="M24 ${y(p.target)}H674"/>
      <polyline points="${points}" stroke="var(--accent)" stroke-width="3" fill="none"/>
      ${rows.map((t,i)=>i===rows.length-1||i%Math.ceil(rows.length/6)===0&&x(i)<x(rows.length-1)-70?
        `<g text-anchor="middle" fill="var(--text)" font-size="14"><circle fill="var(--accent)" cx="${x(i)}" cy="${y(t.ships)}" r="4"/><text x="${x(i)}" y="${y(t.ships)-8}">${t.ships}</text><text x="${x(i)}" y="154">${t.day%360?month(t.day):t.year}</text></g>`:"").join("")}</svg>
      ${tip("实线为完工总数，虚线为目标。到前线还需 "+p.travel+" 天，图中未扣除假设战损。")}`;
  }

  function diagnostics(r,p) {
    const tips=[];
    if(!r.fleet)tips.push("当前舰种或 DLC 无可用方案，前往舰队页核对");
    if(STATE.yardCategory==="space_fauna")tips.push("太空兽群缺少可靠的产能与舰容数据，本页仅推演帝国常规或生物舰队");
    if(r.fleet&&r.fleet.id!==p.fleet)tips.push("主力科技未齐，暂用"+r.fleet.name+"，原有舰艇不会自动升级");
    if(r.fleet?.power>r.fleet?.supply)tips.push("设计超出基础供能，已暂停该设计造舰");
    if(r.idle)tips.push("生产受限 · "+r.idle);
    for(const l of r.log.filter(l=>l.failed))tips.push(month(l.day)+" "+l.label+" · "+l.detail);
    if(r.farms*200>r.eco.farmers)tips.push("新增农业岗位缺 "+n(r.farms*200-r.eco.farmers,0)+" 单位，核对月度计划中的可调配人口");
    if(p.shipMode&&!p.actions.some(a=>a.type==="ships"))tips.push("按计划下单模式尚无造舰订单");
    if(r.eco.unity<0)tips.push("凝聚力月净额为负，请检查岗位和领袖维护");
    if(r.eco.supportScale<1)tips.push("保留人口不足，基础岗位按比例减产");
    if(r.eco.scale<1)tips.push("专家岗位缺员 "+n(100*(1-r.eco.scale))+"%，先补人口或减少岗位");
    if(p.popCeiling&&r.pop>=p.popCeiling)tips.push("人口达到设定上限，后续增长和组装暂停。新建克隆舱或获得其他人口时请调整上限");
    if(Object.keys(C.resources).some(k=>p[k]>r.storage[k]))tips.push("部分初始库存超过仓储上限，已按上限起算");
    for(const [k,d] of Object.entries(r.short))tips.push(C.resources[k]+"在 "+month(d)+" 首次耗尽，后续产出为未计短缺惩罚的上界");
    if(r.shortWar<0)tips.push("宣称时影响力缺 "+n(-r.shortWar));
    if(r.muster.need)tips.push("距按期集结还差 "+r.muster.need+" 艘，检查工期、预算与航程");
    if(r.cap>r.capacity)tips.push("舰容超出 "+n((r.cap/r.capacity-1)*100)+"%，已提高维护估算");
    if(!r.built&&(p.districts+p.labs)&&p.year>=p.buildingYear)tips.push("矿物不足，建设计划仍在等待");
    if(r.colonies<p.colonies&&p.year>=p.colonyYear)tips.push("殖民尚未全部完成，检查合金储备");
    if(!r.expanded&&p.year>=p.yardYear&&p.extraYards)tips.push("新增船坞尚未支付合金");
    if(p.end<=p.war)tips.push("停战年应晚于开战年，本次无交战期");
    if(p.begin>p.war)tips.push("动员晚于开战，舰队可能无法及时到达");
    return `<ul class="cp-alerts">${[...tips,...r.st.notes,...r.st.blocked,...r.st.unknown].map(x=>`<li>${esc(x)}</li>`).join("")||"<li>当前假设下没有已识别的短缺。</li>"}</ul>`;
  }
  function variants(r,items){
    return grid(["同月试算","前线","首达目标","月科研","月净合金","食物库存","曾短缺","方案分"],
      [{label:"当前方案",result:r},...items].map(({label,result:v})=>[label,v.arrived,month(v.first),n(v.eco.science),signed(v.net.a),n(v.stock.f),
        Object.keys(v.short).map(k=>C.resources[k]).join("/")||"无",n(v.score)]));
  }
  // Display-only observations. The simulator never reads these checkpoints.
  function checkpoints(r,p){
    if(p.reference!=="clone")return "";
    const samples=[
      [360,4,185.01327,138.826,378.77142,234.91573],
      [720,6,57.23101,370.91136,228.78814,119.92689],
      [1080,6,142.06619,250.59278,409.81422,284.11585],
      [1320,6,89.60262,200.87877,533.90091,17.0599],
    ];
    const saved=samples.find(x=>x[0]===r.end)?.slice(1);
    const model=[r.delivered,r.stock.a,r.stock.f,r.stock.t,r.unityStock];
    const dates=samples.map(([d])=>btn("jump:"+d,month(d),r.end===d)).join("");
    const table=saved?grid(["来源","已完工","合金","食物","贸易","凝聚力"],[
      ["游戏存档",...saved.map(x=>n(x,2))],["当前推演",...model.map(x=>n(x,2))],
      ["推演 − 存档",...model.map((x,i)=>n(x-saved[i],2))],
    ]):tip("选择上方的一个存档月份，查看当前计划的偏差。");
    return card("水生克隆 · 存档对照",`<div class="cp-actions">${dates}</div>`+table+
      tip("参考值来自同一局 4.6.2 存档，记录有 8 个模组。最后一份是 2203.09.05，推演按月结算。修改计划后，存档一行保持原值。")+
      btn("page:5","调整这局的操作"),true);
  }
  function overview(r,p){
    const guide=C.guides[STATE.activeTemplateId];
    const templates=BUILD_TEMPLATES.filter(t=>C.guides[t.id]);
    return card("出兵窗口",wrap(year("war","计划开战年")+monthSelect("warMonth","开战月")+year("begin","开始造舰")+num("target","目标总艘数",1,5000)+num("travel","航程 / 天",0,3600)+shipMode())+
      row("最早集结至目标",month(r.first),r.first===null||r.first>r.warDay?"cp-warn":"cp-good")+
      row("前线 / 已完工 / 在建",r.arrived+" / "+r.delivered+" / "+r.queue.length+" 艘")+
      row(r.end>=r.warDay?"开战时已到前线":"含在建可按时到达",r.muster.paid+" / "+p.target+" 艘")+
      (r.end<r.warDay&&r.muster.need?
        row("剩余 "+r.muster.need+" 艘最晚开工",r.muster.latest===null?"当前船坞无法按期完成":fullDate(r.muster.latest),r.muster.latest===null?"cp-warn":"")+
        (r.muster.possible!==undefined?row("立即下单缺合金 / 食物",n(r.muster.alloyGap)+" / "+n(r.muster.foodGap)):"")+
        tip("按当前主力、船坞和已付订单倒推，含航程与合金保底。另需核对舰容、预算和后续计划。"):"")+
      (r.opening?row("开战月后勤 / 贸易净额",n(r.opening.trade)+" / "+signed(r.opening.net.t)):"")+
      row("当前船坞 / 年造舰上限",r.yards+" 座 · "+(r.fleet?n(r.yards*360/r.fleet.days):"—")+" 艘")+
      row("可持续补舰 / 年",n(r.repair)+" 艘")+row("当前赤字可维持",Number.isFinite(r.runway)?n(r.runway)+" 个月":"无月赤字")+
      btn("jump:"+r.warDay,"推到开战月",true)+" "+btn("page:5","排月度计划")+" "+btn("page:2","检查配舰"))+
      card("舰队成型曲线",timeline(r,p)+row("已下单合金",n(r.spent))+
        row("科研产出 / 月",n(r.eco.research))+row("计入研究速度 / 月",n(r.eco.science)) + row("凝聚力 / 月",n(r.eco.unity)) + btn("page:1","调整经济"))+
      checkpoints(r,p)+card("当前瓶颈与待核对项",diagnostics(r,p)+btn("page:3","安排研究和传统"))+
      card("开局路线",`<div class="cp-actions">${templates.map(t=>btn("template:"+t.id,C.guides[t.id][0],STATE.activeTemplateId===t.id)).join("")}</div>`+
        tip("选择路线会套用帝国并重置推演参数，当前方案可先存入对比位。")+
        `<div class="cp-actions">${btn("replay","复盘水生克隆 2200–2203",true)}${btn("sample","仅套用实测开局")}</div>`+
        tip("复盘含交易、扩农、传统、三系研究和逐批造舰。仅套用开局时沿用 2201 年初常态收支和连续造舰。两种方式都会重置当前推演。")+
        (guide?["建设","科技","传统","转型"].map((name,i)=>row(name,guide[i+1])).join(""):tip("沿用当前自定义帝国，可在开局前设定自行搭配。"))+
        btn("page:4","保存并对比")+" "+btn("setup","编辑帝国"))+
      card("现在改一项，会怎样？",variants(r,C.alternatives(STATE,p))+tip("每行只改一项。新增船坞沿用建设年份和单坞价格，临时超容包含维护惩罚。"),true)+
      card("推演范围",tip("从 2200 年按示例库存、岗位和敌情起算，可按存档校准。观察月显示计划执行后、当月收支结算前的库存。月净额不含一次性支出。")+
        tip("每月 30 天，造舰按天排队。战斗单独估算，未模拟地图、外交 AI、殖民事件或战后占领。"),true);
  }
  function schedule(r,p){
    const choices={"":"选择已确认的传统"};
    for(const id of STATE.traditions){
      const tr=findById(DB.traditions,id);
      if(!tr)continue;
      choices[id]="采纳"+tr.name;
      for(const x of tr.traditions)choices[x.id]=tr.name+" · "+x.name;
    }
    const rows=p.actions.map((a,i)=>({a,i,day:C.dateDay(a.year,a.month)})).sort((x,y)=>x.day-y.day);
    const list=rows.map(({a,i,day})=>{
      const key="actions:"+i+":",build=["ships","farm"].includes(a.type);
      const input=a.type==="tradition"?select(key+"id","节点",choices):
        a.type==="fieldIncome"?select(key+"area","领域",C.fields)+num(key+"qty","额外月产变化",-10000,10000,.1):
        num(key+"qty",a.type==="unityFee"?"每月支出":"数量",a.type==="unityFee" ? .1 : 1,build?500:100000,a.type==="unityFee" ? .1 : 1)+
        (a.price!==undefined?num(key+"price","含费单价 / 贸易",.001,100000,.001):"")+
        (build?num(key+"start","开工日",1,30):"");
      return `<div class="cp-order${day===r.end?" cp-now":""}">
        <div class="cp-order-title"><strong>${esc(C.actions[a.type])}</strong>
        ${btn("jump:"+day,day>r.end?"推到 "+month(day):month(day))}</div>
        ${wrap(year(key+"year","年")+num(key+"month","月",1,12)+input)}
        <div class="cp-order-tools">${rows.some(x=>x.day===day&&x.i<i)?btn("up:"+i,"同月上移"):""}${btn("drop:"+i,"移除")}</div>
      </div>`;
    }).join("");
    const shortcuts=Object.entries(C.actions).map(([k,v])=>btn("add:"+k,"＋ "+v)).join("");
    return card("月度计划 · "+month(r.end),wrap(year("year","观察年")+shipMode()+num("reserve","合金保底")+num("yards","初始船坞",0,50))+
      tip("点击项目加到观察月，可改日期。同月从上到下执行，出售可为后续买入筹款。新增造舰批次会切到按计划下单。")+
      `<div class="cp-actions">${shortcuts}</div>`+
      (list||tip("尚未添加操作。可从战备总览载入水生克隆复盘，也可从本月开始自行安排。"))+
      tip("月初先结算到期项目和基础建设，再预付本月操作。造舰、农业区划按开工日排队，农业岗位在完工后首个月初生效。资金不足的交易跳过，造舰按可支付数量下单，缺额不自动重试。"),true)+
      card("执行记录 · 截至 "+month(r.end),(r.log.length?
        grid(["月份","操作","实际结算","末件完工"],r.log.map(l=>[month(l.day),l.label,(l.failed?"受限 · ":"")+l.detail,l.finish?fullDate(l.finish):"—"])):tip("截至观察月还没有操作或完成的科技。"))+
        diagnostics(r,p),true)+
      card("农业与人口",wrap(num("farmCost","每区划矿物")+num("farmDays","每区划工期 / 天",1,3600)+num("farmPool","可调配农业人口")+num("farmOutput","每百岗位月产覆盖",0,100,.01)+num("foodGrowth","每百新增人口耗粮",0,100,.01))+
        row("完工区划 / 新上岗",r.farms+" / "+n(r.eco.farmers,0))+
        tip("单星串行施工，每区划增加 200 个岗位、月耗 1 能量。可调配人口来自未在生产岗位单列的保留人口，默认 0。月产覆盖为 0 时按农业岗位估算。")+btn("page:1","核对岗位和月收支"))+
      card("凝聚力与传统",wrap(num("seedUnity","初始凝聚力")+num("uRate","岗位外月净额",-10000,10000,.001)+num("tradPercent","传统花费 %",25,500,.1)+num("empireSize","固定帝国规模"))+
        row("余额 / 月净额",n(r.unityStock)+" / "+signed(r.eco.unity))+
        row("额外月费",n(r.unityFee))+
        (r.paying?row("已购买 / 下一项约需",r.bought+" / "+Math.ceil(r.nextCost)):"")+
        tip("添加传统后，所有传统改按计划扣费，忽略手填年份。先采纳再买节点，各树按游戏脚本检查前置。条件未知时可安排购买，暂不计入加成。移除全部传统操作可恢复年份模式。")+
        btn("page:3","核对解锁"))+
      (p.reference==="clone"?card("水生克隆样本的假设",tip("单局 4.6.2，存档列出 8 个模组。2201.07 卖 500 矿、买 500 食物的均价由交易前后余额估算。农业按增加 200 岗位后的产出差校准，凝聚力新增月费的起始月取估计值。")+
        tip("2203.09 以 3 艘假想护卫舰作为遭遇目标。地点、航程和出航维护可在舰队页与总览修改。实测只确认我方 6 艘已下水、第 7 艘在建，战损仍待战报核对。"),true):"");
  }
  function economics(r,p) {
    const res=Object.keys(C.resources);
    const income=res.map(k=>num(k+"Rate",C.resources[k]+"月基线",-10000,10000,.001)).join("");
    const detail=res.map(k=>[C.resources[k],n(p[k+"Rate"]),signed(r.eco.net[k]-p[k+"Rate"]),n(r.fees[k]||0),signed(r.net[k]),n(r.stock[k]),r.short[k]?month(r.short[k]):"未耗尽"]);
    return card("月度收支",grid(["资源","基线","岗位与建设","舰队维护","含交易净额","当前库存","首次耗尽"],detail)+
      tip("基线填扣除基础人口及其他日常支出后的净额，剔除本页单列的铸造、科研、凝聚力、贸易与舰队。增长只填补空余岗位。赤字库存按零处理，需手动调整供给。"),true)+
      card("母星与岗位",wrap(num("pop","初始人口单位")+num("workers","保留给其他岗位")+num("growth","每球月增长",0,500,.1)+num("assembly","每球月组装",0,500,.1)+
        num("foundry","铸造岗位单位")+num("lab","三系科研总岗位")+num("unityJobs","凝聚力岗位单位")+num("conversion","科研转铸造",0,p.lab)+
        num("extraWorkforce","专家额外劳动力 %",-90,500,.1)+num("popCeiling","增长上限 · 0 不限")+num("baseScience","三系均分科研总额",0,100000,.1)+num("extraSpeed","额外研究速度 %",-90,500,.1))+
        row("当前人口 / 专家上岗率",n(r.pop,0)+" / "+n(r.eco.scale*100)+"%")+
        row(r.eco.catalytic?"催化食物投入":"铸造矿物投入",n(r.eco.input)+" / 月")+row("铸造合金",n(r.eco.alloys)+" / 月")+
        row("科研产出 / 折算进度（月）",n(r.eco.research)+" / "+n(r.eco.science))+
        row("科研进度累计 / 凝聚力余额",n(r.science,0)+" / "+n(r.unityStock))+
        tip("科研岗位按三系均分，每 100 单位基础产出 3 点。额外的单系科研在解锁进度页填写。凝聚力每 100 单位按 4 点估算。人口上限只限制增长和组装，样本按另一局克隆人口稳定在 5000 时估算。"))+
      card("保留人口中的生产岗位",wrap(num("mining","矿工单位")+num("farming","农业单位")+num("generators","技工单位")+num("goods","消费品岗位单位"))+
        row("上岗率",n(r.eco.supportScale*100)+"%")+
        row(r.eco.catalytic?"消费品所需食物 / 月":"消费品所需矿物 / 月",n(r.eco.artisanInput,2))+
        tip("填入后请从月基线中扣除这些岗位的原收支。每 100 单位消费品岗位基础消耗 6 矿物产出 6 消费品，催化加工消耗 9 食物产出 7.5 消费品。"))+
      card("初始库存和月基线",wrap(res.map(k=>num(k,C.resources[k]+"库存")).join("")+income)+
        wrap(num("stability","稳定度",0,100,.01)+num("habit","宜居度 %",0,100)+num("amenities","舒适度盈余",-100,100)+num("production","额外岗位产出 %",-80,500)+num("industrialBonus","铸造和消费品额外产出 %",-80,500,.1))+
        tip("环境折算假设为稳定度每偏离 50 一点变化 0.6%，宜居度每缺一点减 0.5%，舒适度每点 1%，上下限 +10% 和 −20%。可设为中性并手填游戏内净修正。"))+
      card("殖民地与建设",wrap(year("colonyYear","首批殖民")+num("colonies","殖民地数量",0,50)+num("colonyCost","单球合金")+num("colonyPop","每球初始人口")+num("colonyJobs","每球岗位单位")+
        select("specialty","殖民地特化",["基础供给","锻造","科研"])+num("colonyUpkeep","单球能量月费")+year("buildingYear","完工年")+num("districts","新增工业区划",0,200)+num("labs","新增实验室",0,200)+num("buildCost","每项矿物成本"))+
        tip("殖民地从指定年起每月最多落地一座，支付合金后并入总人口。基础供给由月基线填写。区划、实验室各按 100 个岗位和 1 能量月费估算。"))+
      card("市场与溢出",wrap(num("market","每月买合金（负为卖）",-500,500,.1)+num("price","买价",.1,100,.1)+num("salePrice","卖价",.1,100,.1)+
        num("energyStore","能量上限",1,1000000)+num("tradeStore","贸易上限",1,1000000)+num("store","其余各资源上限",1,1000000)+
        select("sell","溢出政策",["丢弃","自动出售"])+num("marketFee","溢出交易费 %",5,100,.1)+num("tradeRoom","月出售收入上限 · 0 不限"))+
        row("溢出出售累计贸易",n(r.sold))+
        tip("月交易用手填单价。溢出部分按能量、矿物和食物基价 1、消费品 2、合金 4 扣费出售，受贸易仓储限制。单笔交易可在月度计划里填写实际成交均价。")+btn("page:5","安排交易和扩农"));
  }

  function describe(f){
    return row(f.name+" · 每艘",n(f.cost.a)+" 合金 / "+n(f.cost.f)+" 食物 · "+f.days+" 天")+
      row("舰容 / 能耗与供应",f.cap+" 点 · "+n(f.power)+" / "+n(f.supply),f.power>f.supply?"cp-warn":"")+
      row("舰体 / 甲 / 盾",f.hp+" / "+n(f.defense)+" / "+n(f.shield))+
      row("停泊维护 · 能量 / 合金 / 食物",[f.upkeep.e,f.upkeep.a,f.upkeep.f].map(x=>n(x,2)).join(" / "))+
      tags([...f.choices.map(w=>w.name),f.boosted?"反应堆增压器 I":""])+(f.incomplete||f.bio?tip("含估算项或空槽。生物核心、护甲用等效预算，特殊资源和缺失组件请按游戏面板校准。"):"");
  }
  function military(r,p) {
    const b=r.battle;
    const pool=DB.ships.hulls.filter(h=>C.hulls[h.id]&&h.shipCategory===STATE.shipCategory);
    const options=Object.fromEntries(pool.map(h=>[h.id,h.name+(h.prerequisites.every(x=>r.st.ctx.knownTech.has(x))?"":" · 待解锁")]));
    const secondary=r.st.fits.get(p.other);
    const guns={"":"按敌情选取",SMALL_RED_LASER:"小型红激光",SMALL_MASS_DRIVER_1:"小型物质加速炮",MISSILE_1:"核导弹"};
    const deployed=new Map();
    for(const {ship,n} of r.groups){
      const label=ship.name+" · "+[...new Set(ship.choices.map(w=>w.name))].join("、");
      deployed.set(label,(deployed.get(label)||0)+n);
    }
    const cover=Object.fromEntries(Object.entries(C.opponents).map(([k,v])=>[k,v[0]]));
    return card("编队与造舰预算",wrap(shipMode()+select("fleet","主力舰型",options)+select("other","混编舰型",{"":"单一舰型",...options})+num("mix","混编舰占比 %",0,100)+
      num("initial","开局基础舰数",0,2000)+num("yards","初始船坞",0,50)+num("extraYards","新增船坞",0,50)+year("yardYear","扩建生效年")+num("yardCost","单坞合金")+
      num("cap","基础舰容",1,9999)+num("extraCap","额外舰容",0,9999)+num("capacityScale","舰容倍率 %",50,500)+num("command","基础指挥上限",1,1000)+
      yes("over","允许超舰容")+num("reserve","合金保底")+num("budget","可用合金占比 %",0,100)+num("maxSpend","年造舰限额，0 不限"))+
      row("单队指挥上限 / 至少分队",r.command+" / "+Math.ceil(r.cap/r.command))+
      (r.queue.length?grid(["船坞","在建舰型","预计下水","预计抵达"],r.queue.slice(0,12).map(x=>[x.yard+1,x.ship.name,fullDate(x.finish),fullDate(x.finish+p.travel)]))+tip("已预付 "+r.queue.length+" 艘，最多列出 12 艘。"):"")+
      btn("page:5","安排造舰批次")+
      tip("占比按累计可用合金计算，扩建和殖民先支付。初始舰按基础舰型，未解锁主力时退回基础舰，混编未解锁时继续造主力。"))+
      card("按已选科技配舰",([...new Set([r.fleet,secondary].filter(Boolean))].map(describe).join("")||tip("当前舰种缺少可靠数据，暂无可用设计。"))+
        row("已下水舰艇",[...deployed].map(([label,k])=>label+" × "+k).join("、")||"无")+
        tip("继承舰船页手选舰段。按已确认前置选择舰炮、防御件，反应堆按已解锁等级，其余用基础核心。实测护卫舰采用两甲一盾和反应堆增压器 I，其他辅助槽与舰载机留空。")+
        (STATE.shipCategory==="default"?wrap(select("initialGun","开局护卫舰小槽",guns)+select("orderGun","新造护卫舰小槽",guns)+
          yes("boostCorvette","护卫舰实测防御与增压器")+num("corvetteUpkeep","护卫舰停泊维护 %",0,500,.1)+num("warCorvette","护卫舰出航维护 %",0,500,.1))+
          tip("锁定小槽武器时优先用三小槽舰段，舰船页手选舰段优先级更高。停泊 67.5% 来自水生克隆单局，出航倍率请按面板校准。手填整舰维护优先。"):"")+
        wrap(num("powerReserve","额外预留功率")+num("coreCost","补计合金 / 艘",0,9999,.1)+num("override","整舰合金覆盖",0,9999,.1)+num("foodOverride","整舰食物覆盖",0,9999,.1)+
          num("upkeepA","合金维护覆盖",0,500,.001)+num("upkeepE","能量维护覆盖",0,500,.00001)+num("upkeepF","食物维护覆盖",0,500,.01))+
        tip("手填主力造价或维护时，该组整体覆盖，全部为 0 恢复估算。造价填折后值，维护填舰队全局修正前值。")+btn("page:3","补充已研究科技"))+
      card("假想敌 · 单舰参数",wrap(select("enemy","预设轮廓",cover)+num("count","敌方数量",1,10000)+num("shield","护盾")+num("armor","装甲")+num("hp","船体",1,1000000)+
        num("evade","闪避 %",0,100)+num("dps","原始日伤",0,100000,.1)+num("range","射程",0,1000)+num("pd","导弹拦截 %",0,100)+num("accuracy","命中 %",0,100)+num("tracking","追踪 %",0,100))+
        tip("六种预设均为可修改的假想目标。按敌方实测数值填写，避免把示例当作难度加成。"))+
      card("前线交火估算",row("已抵达 / 敌舰",b.ships+" / "+p.count)+row("有效日伤 / 承受日伤",n(b.dps)+" / "+n(b.incoming))+
        row("射程先手折算",signed(b.lead)+" 天")+
        row("到场造价 · 合金 / 食物",n(b.alloys)+" / "+n(b.food))+
        row(b.alloys?"每百合金日伤":"每百食物日伤",b.alloys||b.food?n(b.dps*100/(b.alloys||b.food),2):"—")+
        row("预计损失",b.ships?b.low+" – "+b.high+" 艘":"未抵达","cp-warn")+
        row("按上界补舰",!b.ships?"—":isFinite(r.recovery)?n(r.recovery)+" 个月":"需补充资源或船坞")+
        tip("用命中、追踪、分层穿透与点防御折算日伤，射程差每 12 对应一天，最多 10 天。双方恒定齐射，损失比例上下浮动 20% 做敏感性分析。未模拟撤退、集火、维修和战斗 AI，结果不回写库存。")+
        diagnostics(r,p))+
      card("战争计划与影响力",wrap(year("war","开战年")+monthSelect("warMonth","开战月")+year("end","停战年初")+select("warZone","战时舰队位置",["停泊 ×0","友方 ×0.5","中立 ×1","敌方 ×2"])+select("goal","战争目标",C.goals)+num("claims","宣称数量")+num("claimCost","每处影响力")+
        num("influence","初始影响力",0,1000)+num("infRate","影响力月入",0,100,.1)+num("infSpend","其他月支出",0,100,.1)+select("stance","对手相对实力",["未知","较弱","相当","更强"])+
        (STATE.civics.some(c=>c.startsWith("civic_warmongers"))?select("warTier","战争贩子 · 游戏已显示",["未确认","适度交战","重大交战","武力考验"]):"")+
        num("warFire","已确认战时射速 %",-90,500,.1)+num("warIndustry","已确认战时合金 %",-90,500,.1))+
        row("当前影响力余额",n(r.influence))+
        row("后勤贸易消耗 / 月",n(r.fees.t))+
        (r.opening?row("开战月已到 / 有效日伤",r.opening.battle.ships+" 艘 / "+n(r.opening.battle.dps))+row("宣称后当月影响力",n(r.shortWar),r.shortWar<0?"cp-warn":""):"")+
        tip("按战时全舰队同一位置、其余月份停泊估算后勤。支持的舰型每点舰容基础消耗 0.2 贸易，再乘空间倍率。未按航路分段。")+
        tip("征服按宣称预算扣除，其他目标需自行核实外交资格。战争贩子等动态效果请按开战与每次战斗后的面板更新，手填修正仅应用于开战至停战前。"),true);
  }
  function techSearch() {
    const p=plan(), query=searchText.toLowerCase().trim();
    const wanted=new Set([p.fleet,p.other,STATE.hullId,STATE.weaponId,"tech_swarmer_missiles_2","tech_destroyers","tech_cruisers","tech_torpedoes_1",
      "tech_fusion_power","tech_doctrine_navy_size_1","tech_ship_armor_2"]);
    for(const x of [...DB.ships.hulls,...DB.ships.weapons])if(wanted.has(x.id)) for(const id of x.prerequisites)wanted.add(id);
    for(const key of [...Object.keys(p.tech),...p.projects])for(const id of findById(DB.technologies,key)?.prerequisites||[])wanted.add(id);
    const base=C.known(STATE,{...p,tech:{}},2200);
    const rows=DB.technologies.filter(t=>!base.has(t.id)&&!Object.hasOwn(p.tech,t.id)&&!p.projects.includes(t.id)&&
      (query?(t.name+" "+t.id).toLowerCase().includes(query):wanted.has(t.id))).slice(0,12);
    return rows.map(t=>`<div class="cp-tech"><span>${esc(t.name)} · ${esc(C.fields[t.area]||t.area)}</span>
      ${C.fields[t.area]&&t.cost>0?btn("research:"+t.id,"排研究"):""}${btn("tech:"+t.id,"填年份")}</div>`).join("")||tip("没有其他匹配科技");
  }
  function studies(r,p){
    const lanes=Object.entries(C.fields).map(([field,name])=>{
      const list=r.projects.filter(x=>x.t.area===field);
      return `<section class="cp-lane"><h4>${name}</h4>${row("月产 / 进度",n(r.eco.raw[field],2)+" / "+n(r.eco.rates[field],2))}
        ${list.map(({t,wait,progress,done,cost,rate})=>{
          const eta=done!==null?"完成于 "+month(done):wait||(rate?"按当前速度约 "+month(r.end+Math.ceil((cost-progress)/rate)*30)+" 完成":"暂无进度");
          return `<div class="cp-project"><strong>${esc(t.name)}</strong>
            <progress aria-label="${esc(t.name)}" value="${progress}" max="${cost}"></progress>
            <small>${n(progress)} / ${n(cost)} · ${esc(eta)}</small>
            <div class="cp-actions">${list[0].t!==t?btn("promote:"+t.id,"优先研究"):""}${btn("cancel:"+t.id,"移除")}</div></div>`;
        }).join("")||tip("未排研究")}</section>`;
    }).join("");
    return card("三系研究队列",`<div class="cp-lanes">${lanes}</div>`+
      wrap(num("baseScience","三系均分科研总额",0,100000,.1)+Object.entries(C.fields).map(([id,name])=>num("fieldIncome:"+id,name+"额外月产",0,100000,.1)).join("")+
        num("extraSpeed","额外研究速度 %",-90,500,.1)+num("techPercent","科技花费 %",1,5000,.1)+num("empireSize","固定帝国规模"))+
      tip("从 2200 年起三系独立排队。请只安排已确认可抽取的科技，按已知前置检查，缺前置会停在队首。完成后才升级新舰设计，旧舰和已有订单保留原配置。")+
      tip("三系总额均分后，另加各领域空间站等非岗位产出。可在月度计划调整单系收入。科技花费请填未含规模惩罚的倍率，另计规模超过 100 后每点 0.2%。未模拟抽卡、储存研究或溢出。样本的 130% 仅用于复盘。"),true);
  }
  function progress(r,p){
    const st=r.st, dates=[];
    for(const id of STATE.civics){
      const c=findById(DB.civics,id),seat=DB.councilors[c?.councilor_id];
      if(seat)dates.push(date("unlock:seat_"+id,seat.name+"就任")+num("council:"+id,"职级 · 0 未任",0,10));
    }
    const trees=STATE.traditions.map(id=>findById(DB.traditions,id)).filter(Boolean).map(t=>
      `<details class="cp-tree" data-tree="${esc(t.id)}"><summary>${esc(t.name)} · ${st.ctx.traditionNodes[t.id]?.length??0} / ${t.traditions.length}</summary>${wrap(date("unlock:"+t.id,"采纳年份")+t.traditions.map(x=>date("unlock:"+x.id,x.name)).join(""))}</details>`).join("");
    const advances=STATE.ascensionPerks.map(id=>date("unlock:"+id,lookupName("perk",id))).join("");
    const policies=Object.entries(STATE.policies).map(([key,id])=>id?date("unlock:"+id,findById(findById(DB.policies,key)?.options,id)?.name||id):"").join("");
    const absolutes=STATE.ethics.filter(x=>x.startsWith("ethic_fanatic_")).map(x=>findById(DB.ethics,x.replace("fanatic_","absolute_"))).filter(Boolean);
    const tenets=STATE.tenets.map(id=>date("unlock:"+id,findById(DB.tenets,id)?.name||id)).join("");
    const tech=Object.keys(p.tech).map(id=>{
      const t=findById(DB.technologies,id);
      if(!t)return "";
      const needs=t.prerequisites.filter(x=>!st.ctx.knownTech.has(x));
      return `<div class="cp-tech">${date("tech:"+id,t.name)}${btn("remove:"+id,"移除")}${needs.length?tip("缺 "+needs.map(k=>lookupName("tech",k)).join("、")):""}</div>`;
    }).join("");
    return studies(r,p)+card("已生效与待确认",tags(st.applied)+tip("只结算已完成或手填年份已到、并通过条件检查的选择。未知条件保留提示。需要其他项目时，先在开局前设定选择目标。")+
      diagnostics(r,p)+btn("setup","编辑目标构筑")+
      '<details class="cp-tree" data-tree="mods"><summary>核对当前修正</summary>'+
      Object.entries(st.mods).filter(([k,v])=>v&&!k.startsWith("add_attunement")).map(([k,v])=>row(modLabel(k),formatModifierValue(k,v))).join("")+
      tip("列出当前已选项目的数值。推演仅使用已建模的资源、岗位及舰队相关项。")+"</details>",true)+
      card("添加科技",tip("排研究会消耗该系进度。填年份直接指定取得年份，适用于已知存档结果，不消耗研究进度。")+
        tags([...st.ctx.knownTech].filter(x=>!p.tech[x]).map(k=>lookupName("tech",k)))+
        `<input id="cpSearch" type="search" aria-label="搜索科技" placeholder="输入科技名或 ID" value="${esc(searchText)}"><div id="cpMatches">${techSearch()}</div>${tech}`)+
      card("议员、理念与政策",wrap((STATE.thirdSlot?date("third","第三理念生效"):"")+dates.join("")+policies)+
        tip("议员须填写就任年份及等级。政策按该年起持续有效处理，未满足前置时暂不计入。"))+
      card("传统与飞升",(r.paying?row("凝聚力余额 / 下次约需",n(r.unityStock)+" / "+Math.ceil(r.nextCost))+tip("月度计划扣费模式已启用。移除全部传统操作可恢复年份。"):trees)+
        btn("page:5","安排传统购买")+wrap((STATE.ascensionTheory?date("theory","飞升理论"):"")+advances)+
        tip("传统树全部完成才获得完成奖励和飞升槽。年份模式不扣凝聚力，飞升按构筑顺序解锁。")+
        (!trees?btn("traditions","选择传统树"):""))+
      card("意识形态与扩展包",wrap(date("ideology","采纳意识形态")+date("level2","第二档启用")+date("level3","第三档启用")+tenets+
        select("absolute","绝对思潮",{"":"不转化",...Object.fromEntries(absolutes.map(x=>[x.id,x.name]))})+date("unlock:absolute","转化年"))+
        tip("档位按年份逐步启用，信条需独立填写启用年。扩展包按已识别的脚本条件及路线筛选，特殊组合需要游戏内核验。")+
        `<div class="cp-checks">${Object.entries(C.dlc).map(([k,t])=>`<label><input type="checkbox" data-dlc="${k}" ${p.disabled.includes(k)?"":"checked"}>${esc(t)}</label>`).join("")}</div>`);
  }

  const dimensions=["军事","工业","成型","续航","科研","凝聚力"];
  function compare(r,p){
    const lines=[], controls=[];
    const swap=STATE.civics.map((id,i)=>({item:findById(DB.civics,id),i})).filter(x=>x.item?.removable&&r.st.ctx.civics.includes(x.item.id));
    const options=swap.some(x=>x.i===civicSlot)?C.civicOptions(STATE,p,civicSlot):[];
    const addResult=(label,x)=>lines.push([label,n(x.score,0),month(x.first),x.opening?.battle.ships??"—",x.arrived,n(x.eco.alloys),n(x.eco.science),n(x.battle.dps),
      x.battle.ships?x.battle.low+"–"+x.battle.high:"—",n(x.recovery),Object.keys(x.short).map(k=>C.resources[k]).join("/")||"无"]);
    addResult("当前 · "+title(STATE),r);
    for(const i of slots){
      const obj=read(i);
      controls.push(`<div class="cp-slot"><span>${i} · ${esc(obj?.label||"空位")}</span>${obj?btn("load:"+i,"读取"):""}${btn("save:"+i,obj?"覆盖":"保存")}</div>`);
      if(obj?.state.campaign) {
        const other=obj.state.campaign;
        for(const key of ["year","month","war","warMonth","end","travel","target","enemy","count","shield","armor","hp","evade","dps","range","pd","tracking","accuracy","warZone","goal","claims","claimCost"])other[key]=p[key];
        other.weights=[...p.weights];
        addResult(i+" · "+obj.label,C.run(obj.state,other));
      }
    }
    return card(month(r.end)+" 同场对比",grid(["方案","分数","目标集结","开战到场","当前前线","月产合金","月科研","当前日伤","战损","补舰月数","曾短缺"],lines)+
      tip("统一观察月、战争时间、目标、宣称、航程、战时位置、敌情和权重。各方案保留自己的经济和解锁假设。读取会还原原始月份。破折号表示暂时无法估计。"),true)+
      (swap.length?card("单项替换国民理念",swap.map(({item,i})=>btn("swap:"+i,"试换 "+item.name,civicSlot===i)).join(" ")+
        tip("同类可替换理念按资料顺序抽取最多 12 个，排除未通过条件检查和无相关数值的候选，按本次权重展示前 5 项。新议员默认未就任，保留原有资源和岗位，未计特殊事件。")+
        (options.length?variants(r,options):civicSlot>=0?tip("没有可确认的候选。"):""),true):"")+
      card("本地存档",`<label>方案名称<input id="cpName" maxlength="28" placeholder="${esc(title(STATE))}" value="${esc(lastName)}"></label>${controls.join("")}`+
        `<div class="cp-actions">${btn("export","导出 JSON")}${btn("import","导入 JSON")}<input type="file" id="cpFile" accept=".json,application/json" hidden></div>`+
        tip("JSON 包含帝国构筑和推演计划。导入会替换当前草稿，保留手动档位。")+
        tip("当前草稿自动保存在本机浏览器。分享链接仍仅包含原构筑，四个手动档位彼此独立。"))+
      card("评分侧重",select("preset","选择预设",{rush:"早战",growth:"运营",science:"科研",custom:"自定义"})+
        wrap(dimensions.map((v,i)=>num("weights:"+i,v+"权重",0,100)).join(""))+
        dimensions.map((v,i)=>row(v,n(r.stats[i],0)+" / 100")).join("")+
        tip("军事看有效日伤与敌方原始日伤之比，成型看已抵达艘数占目标比例，并乘宣称费用覆盖率。开战后这两项锁定开战月，后续增援不补分。")+
        tip("工业、科研、凝聚力满分分别对应铸造月产 30 合金、月研究进度 60、月净凝聚力 20。续航取开战月与当前的较短值，24 个月满分，曾短缺乘 0.6。各项封顶 100，按权重归一，只供方案比较。"));
  }
  function render(){
    const host=node();
    if(![...SHIP_FILES,"technologies","static_modifiers"].every(isDataReady)){
      host.innerHTML=tip("正在加载舰段、组件与科技…");return;
    }
    const opened=Array.from(host.querySelectorAll("details[open]"),d=>d.dataset.tree);
    const focus=host.contains?.(document.activeElement)?document.activeElement?.dataset?.key:null;
    const p=plan(), r=C.run(STATE,p);
    host.innerHTML=top(r,p)+`<div class="cp-grid">${[overview,economics,military,progress,compare,schedule][page](r,p)}</div>`;
    for(const d of host.querySelectorAll("details"))d.open=opened.includes(d.dataset.tree);
    if(focus)Array.from(host.querySelectorAll("[data-key]")).find(e=>e.dataset.key===focus)?.focus({preventScroll:true});
  }
  function edit(el){
    const p=plan(), key=el.dataset.key;
    if(el.dataset.dlc){
      const id=el.dataset.dlc;
      p.disabled=el.checked?p.disabled.filter(x=>x!==id):[...p.disabled,id];
    } else if(key){
      const [root,sub,field]=key.split(":");
      let val=el.value;
      if(el.type==="number"||el.type==="range"){
        val=el.dataset.date&&!val?0:Math.max(+el.min,Math.min(+el.max,Number(val)||0));
        if(el.step==="1"||!el.step)val=Math.round(val);
      } else if(typeof value(key)==="number")val=Number(val);
      if(root==="war"){
        val=Math.min(2349,val);
        p.end=Math.min(2350,val+Math.max(1,p.end-p.war));
      }
      if(root==="end")val=Math.max(p.war+1,val);
      if(field!==undefined)p[root][sub][field]=val;
      else if(sub===undefined)p[root]=val;
      else p[root][sub]=val;
      if(root==="lab")p.conversion=Math.min(p.conversion,p.lab);
      if(root==="weights")p.preset="custom";
      if(root==="preset"&&C.presets[val])p.weights=[...C.presets[val]];
      if(root==="enemy")[,p.shield,p.armor,p.hp,p.evade,p.dps,p.range,p.pd]=C.opponents[val];
      if(p.fleet===p.other)p.other="";
    } else return;
    // Let a click on the next field finish before replacing the controls.
    queueSave();
    if(el.type==="number")setTimeout(()=>{if(STATE.activeView==="campaign")render();},0);
    else render();
  }
  function action(op){
    const [kind,id]=op.split(":");
    const p=plan();
    if(kind==="export")return exportPlan();
    if(kind==="import")return $("#cpFile").click();
    if(kind==="page"){page=+id;civicSlot=-1;}
    if(kind==="swap")civicSlot=civicSlot===+id?-1:+id;
    if(kind==="year"){p.year=+id;p.month=1;}
    if(kind==="jump"||kind==="step"){
      const day=kind==="jump"?+id:Math.max(0,Math.min(C.dateDay(2350,12),C.dateDay(p.year,p.month)+30*Number(id)));
      p.year=2200+Math.floor(day/360);p.month=1+Math.floor(day%360/30);
    }
    if(kind==="add"&&C.actions[id]){
      const a={year:p.year,month:p.month,type:id};
      if(id==="tradition")a.id="";
      else if(id==="fieldIncome"){a.qty=2;a.area="physics";}
      else if(id==="ships"||id==="farm"){a.qty=1;a.start=1;}
      else if(id==="unityFee")a.qty=1;
      else{
        a.qty=100;
        const base=C.basePrices[id.slice(-1).toLowerCase()];
        a.price=Number((base*(1+(id.startsWith("buy")?1:-1)*p.marketFee/100)).toFixed(3));
      }
      if(id==="ships")p.shipMode=1;
      p.actions.push(a);
    }
    if(kind==="drop")p.actions.splice(+id,1);
    if(kind==="up"){
      const a=p.actions[id];
      const earlier=p.actions.findLastIndex((b,i)=>i<+id&&a.year===b.year&&a.month===b.month);
      if(earlier>=0)[p.actions[earlier],p.actions[id]]=[a,p.actions[earlier]];
    }
    if(kind==="research"){if(!p.projects.includes(id))p.projects.push(id);searchText="";}
    if(kind==="cancel"||kind==="promote"){
      p.projects=p.projects.filter(x=>x!==id);
      if(kind==="promote")p.projects.unshift(id);
    }
    if(kind==="tech"){p.tech[id]=p.year;searchText="";}
    if(kind==="remove")delete p.tech[id];
    if(kind==="setup"||kind==="traditions"){switchStep(kind==="setup"?"core":kind);return;}
    if(kind==="template"){applyBuildTemplate(id);lastName="";searchText="";}
    if(kind==="sample"||kind==="replay"){
      applyBuildTemplate("clone_catalytic_rush");
      STATE.campaign=kind==="sample"?C.cloneOpening(STATE):C.cloneReplay(STATE);
      lastName=kind==="sample"?"水生克隆 · 实测开局":"水生克隆 · 复盘";searchText="";
    }
    if(kind==="save"){
      if(read(id)&&!window.confirm("覆盖 "+id+" 号存档？"))return;
      write(id,lastName.trim()||title(STATE));
      render();return;
    }
    if(kind==="load"){
      const obj=read(id);
      if(!obj)return;
      return loadPlan(obj);
    }
    render();queueSave();
  }
  function bind(){
    const host=node();
    ready=true;
    host.addEventListener("click",e=>{
      const el=e.target.closest("[data-cp]");
      if(el)action(el.dataset.cp);
    });
    host.addEventListener("input",e=>{
      if(e.target.id==="cpName")lastName=e.target.value;
      if(e.target.id==="cpSearch"){searchText=e.target.value;$("#cpMatches").innerHTML=techSearch();}
      if(e.target.type==="range")host.querySelector(".cp-head h2").textContent=e.target.value+" 年 · 松开更新";
    });
    host.addEventListener("change",e=>e.target.id==="cpFile"?importPlan(e.target):edit(e.target));
    window.addEventListener?.("pagehide",flush);
  }
  return {open,restoreAuto,queueSave,bind,render};
})();
