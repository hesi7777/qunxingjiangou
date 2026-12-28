// v4.6.2. No DOM access. Resolve an independent build for each milestone.
const Campaign = (() => {
  // common/ship_sizes/{00_ship_sizes,00_biogenesis} and scripted_variables/03_scripted_variables_ships.
  // Naval capacity, days, energy, alloys, food. fleet_slot_size has a separate purpose.
  const hulls = {
    corvette:[5,60,1,.5,0], frigate:[8,90,1,.5,0], destroyer:[10,120,2,1,0],
    cruiser:[20,240,4,2,0], battleship:[40,480,8,4,0], titan:[80,1800,16,8,0],
    mauler_stage_1:[4,75,0,.25,1], weaver_stage_1:[8,120,0,.5,2],
    harbinger_stage_1:[16,240,0,1,4], stinger_stage_1:[32,480,0,2,8], bio_titan:[80,1800,0,4,32],
  };
  function hullMetrics(h) {
    const data = hulls[h.id];
    const rows = [{label:"编队槽位",value:String(h.slotSize),cls:"bad"}];
    if (data) {
      const [cap,days,e,a,f] = data;
      rows.push({label:"海军容量",value:String(cap),cls:"bad"}, {label:"基础工期",value:days+" 天",cls:"good"},
        {label:"舰体月维护",value:(e ? e+" 能量" : f+" 食物")+" · "+a+" 合金",cls:"bad"});
    }
    return rows;
  }
  const guides = {
    clone_catalytic_rush:["水生克隆","先核对克隆舱容量和食物盈余，再增设催化岗位","护盾、反应堆 → 驱逐舰 → 巡洋舰与旋风导弹","至高 → 繁荣 → 克隆","克隆人口触顶前补科研，断粮时先停扩产"],
    devouring_bio_swarm:["噬杀蜂群","首都补食物供给，优先保证子嗣舰支援","颚蚁 → 下颚升级 → 孵后","至高 → 坚韧 → 繁荣","先抢近邻补给点，缺子嗣舰时避免远征"],
    arc_machine_modularity:["电弧智械","留足电弧熔炉升级费和电力，扩建发电区","能源 → 工程研究 → 合金加工","治国 → 繁荣 → 模块化","熔炉维护稳定后转造舰，避免能源赤字"],
    warmonger:["战争贩子","补合金，侦察邻国，确认交战对象实力","反应堆 → 武器升级 → 驱逐舰","至高 → 敌意","交战后核对战时修正，弱敌和长和平都可能有代价"],
    purifier:["种族洁癖","保留合金扩船坞，优先防守边境瓶颈","护盾 → 装甲 → 追踪","至高 → 坚韧","先打一线再补后方，避免多线损耗"],
    terminator:["铁心灭绝者","扩发电和铸造，核对组装支出","能源 → 舰体 → 武器升级","至高 → 繁荣","占领后先恢复电力和维护能力"],
    lithoid_swarm:["岩石蜂群","采矿优先，给人口消耗和铸造分别留预算","矿业 → 装甲 → 武器升级","至高 → 扩张","吞噬前衡量长期殖民价值，避免透支矿物"],
    void_industry:["虚空工业","首座居住站优先补矿，另留扩站合金","采矿 → 居住站 → 工程研究","繁荣 → 扩张","确定安全边界后增加科研区，注意扩站成本"],
  };
  function extraTemplates(list) {
    const human = {speciesClass:"HUM",species:"BIOLOGICAL",authority:"auth_oligarchic",origin:"origin_default",
      ethics:["ethic_fanatic_militarist","ethic_materialist"],traits:[],citizenship:"citizenship_full"};
    const military = ["civic_distinguished_admiralty"];
    const configs = {
      warmonger:{...human,civics:["civic_warmongers",...military]},
      purifier:{...human,authority:"auth_dictatorial",ethics:["ethic_fanatic_xenophobe","ethic_militarist"],civics:["civic_fanatic_purifiers",...military]},
      terminator:{...list.find(t=>t.id==="arc_machine_modularity").state,origin:"origin_default",civics:["civic_machine_terminator","civic_machine_replication"]},
      lithoid_swarm:{...list.find(t=>t.id==="devouring_bio_swarm").state,speciesClass:"LITHOID",species:"LITHOID",traits:[],origin:"origin_default",civics:["civic_hive_devouring_swarm","civic_hive_subsumed_will"]},
      void_industry:{...human,origin:"origin_void_dwellers",ethics:["ethic_fanatic_materialist","ethic_egalitarian"],civics:["civic_mining_guilds","civic_meritocracy"]},
    };
    return Object.entries(configs).map(([id,base])=>{
      const [name,start,,trad,late] = guides[id];
      return {id,name,tag:"开局 · "+trad,summary:start+"。"+late+"。",state:{...base,
        thirdSlot:false,traditions:[],ascensionPerks:[],tenets:[],policies:{},shipCategory:"default",yardCategory:"default",
        hullId:"corvette",weaponId:"SMALL_MASS_DRIVER_1",weaponFamily:"动能"}};
    });
  }
  const opponents = {
    corvette:["护卫舰群",100,200,200,60,6,40,0],
    missile:["导弹编队",100,200,200,55,6,100,0],
    armor:["重甲舰队",0,400,300,25,9,50,0],
    shield:["重盾舰队",400,0,300,25,9,50,0],
    bastion:["边境堡垒",1200,2000,5000,0,65,110,25],
    bio:["生物舰群",0,200,500,40,8,35,0],
  };
  const presets = {rush:[30,25,20,15,5,5],growth:[10,20,15,30,15,10],science:[10,15,15,20,30,10]};
  const dlc = {willpower:"意志之力",biogenesis:"生物起源",utopia:"乌托邦",synthetic_dawn:"合成人黎明",lithoids:"岩石物种",aquatics:"水生物种",federations:"联邦",humanoids:"人形物种",machine_age:"智械时代",apocalypse:"启示录",nemesis:"复仇女神",overlord:"四海皆臣",megacorp:"寰宇企业"};
  const goals = ["征服","总体战","附庸","强加意识形态","推翻政府"];
  const resources = {a:"合金",e:"能量",m:"矿物",f:"食物",c:"消费品",t:"贸易"};
  const fields = {physics:"物理",society:"社会",engineering:"工程"};
  const actions = {ships:"下单造舰",sellM:"出售矿物",sellC:"出售消费品",sellF:"出售食物",buyF:"买入食物",buyM:"买入矿物",buyA:"买入合金",
    farm:"建设农业区划",fieldIncome:"调整单系科研",tradition:"购买传统",unityFee:"新增凝聚力月费"};
  // Market prices per unit before fees, from strategic_resources/00_strategic_resources.
  const basePrices = {e:1,m:1,f:1,c:2,a:4};
  const dateDay=(year,month=1)=>(year-2200)*360+(month-1)*30;
  const startTech = ["tech_fission_power","tech_ship_armor_1","tech_thrusters_1","tech_mass_drivers_1","tech_flak_batteries_1",
    "tech_missiles_1","tech_shields_1","tech_hyper_drive_1","tech_lasers_1","tech_reactor_boosters_1"];
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const sum = (arr,fn) => arr.reduce((s,x)=>s+fn(x),0);
  const add = (map,mods,times=1) => {
    for (const [k,v] of Object.entries(mods||{})) if (Number.isFinite(v)) map[k]=(map[k]||0)+times*v;
  };
  const isBio = s=>s.shipCategory==="bio_ship";
  function defaults(s) {
    const bio=isBio(s), machine=s.authority==="auth_machine_intelligence";
    const gestalt=machine||s.authority==="auth_hive_mind";
    const catalyst=s.civics.some(id=>id.includes("catalytic_processing"));
    return {
      year:2215,month:1,war:2215,warMonth:1,end:2225,goal:0,claims:1,claimCost:60,influence:100,infRate:3,infSpend:2,
      shipMode:0,actions:[],projects:[],empireSize:100,techPercent:100,tradPercent:100,fieldIncome:{physics:0,society:0,engineering:0},
      seedUnity:0,uRate:0,farmCost:300,farmDays:240,farmPool:0,farmOutput:0,foodGrowth:0,
      warZone:3,warCorvette:100,marketFee:30,
      a:200,e:500,m:500,f:500,c:500,t:200,aRate:0,eRate:25,mRate:25,fRate:catalyst?42:bio?32:10,cRate:gestalt?0:9,tRate:0,
      baseScience:30,extraSpeed:0,extraWorkforce:0,industrialBonus:0,boostCorvette:0,corvetteUpkeep:100,initialGun:"",orderGun:"",
      pop:3000,popCeiling:0,growth:4,assembly:machine?3:0,foundry:300,lab:300,unityJobs:200,workers:2100,mining:0,farming:0,generators:0,goods:0,
      colonyYear:2207,colonies:0,colonyPop:200,colonyJobs:400,colonyCost:200,colonyUpkeep:3,buildingYear:2205,
      districts:0,labs:0,buildCost:400,specialty:0,stability:50,habit:100,amenities:0,production:0,conversion:0,
      market:0,price:5.2,salePrice:2.8,store:15000,energyStore:25000,tradeStore:50000,sell:1,tradeRoom:0,reserve:100,budget:100,maxSpend:0,
      yards:1,extraYards:0,yardYear:2205,yardCost:50,cap:50,capacityScale:100,command:50,over:0,extraCap:0,
      initial:3,target:10,fleet:bio?"mauler_stage_1":"corvette",other:"",mix:30,travel:90,begin:2200,
      enemy:"corvette",count:10,shield:100,armor:200,hp:200,evade:60,dps:6,range:40,pd:0,tracking:30,accuracy:80,
      powerReserve:0,coreCost:0,override:0,foodOverride:0,upkeepA:0,upkeepE:0,upkeepF:0,
      stance:0,warTier:0,warFire:0,warIndustry:0,absolute:"",third:0,ideology:0,level2:0,level3:0,theory:0,
      disabled:[],tech:{},unlock:{},council:{},weights:[...presets.rush],preset:"rush",
    };
  }
  // Clone Army, 4.6.2 (9281). Starting stock and jobs are from 2200.01.01.
  // Net baselines use 2201.01.01, excluding the jobs and docked corvettes modeled below.
  function cloneOpening(s) {
    return {...defaults(s),year:2201,pop:4800,popCeiling:5000,workers:3970,foundry:150,lab:360,unityJobs:320,goods:350,
      e:200,m:200,f:400,c:100,t:200,aRate:2.8,eRate:37.984,mRate:40.404,fRate:27.478,cRate:-4.01,tRate:14.923,
      stability:60.62,industrialBonus:2,extraWorkforce:10,fieldIncome:{physics:0,society:0,engineering:3},extraSpeed:6,
      seedUnity:50,uRate:.436,empireSize:53,techPercent:130,
      cap:58,boostCorvette:1,reserve:90,corvetteUpkeep:67.5};
  }
  function cloneReplay(s) {
    // Month buckets. The second purchase and the seventh ship were observed on Sep 5.
    return {...cloneOpening(s),reference:"clone",year:2203,month:9,war:2203,warMonth:9,target:6,count:3,claims:0,
      shipMode:1,reserve:0,fRate:28.028,foodGrowth:1.25,farmPool:200,farmOutput:8.59,
      initialGun:"SMALL_RED_LASER",orderGun:"SMALL_MASS_DRIVER_1",
      projects:["tech_fusion_power","tech_doctrine_navy_size_1","tech_ship_armor_2"],
      actions:[
        {year:2200,month:1,type:"ships",qty:1,start:1},
        {year:2201,month:7,type:"sellM",qty:500,price:.69},
        {year:2201,month:7,type:"buyF",qty:500,price:1.352},
        {year:2201,month:7,type:"farm",qty:1,start:23},
        {year:2201,month:7,type:"tradition",id:"tradition_supremacy"},
        {year:2201,month:7,type:"ships",qty:2,start:23},
        {year:2202,month:10,type:"unityFee",qty:6},
        {year:2203,month:9,type:"tradition",id:"tr_supremacy_master_shipwrights"},
        {year:2203,month:9,type:"ships",qty:1,start:5}
      ]};
  }
  function known(s,p,year) {
    const tech = new Set([...startTech,isBio(s)?"tech_maulers":"tech_corvettes"]);
    const pending = Object.keys(p.tech).filter(id=>p.tech[id] && p.tech[id]<=year);
    for(let changed=true;changed;){
      changed=false;
      for(const id of pending) {
        const t=findById(DB.technologies,id);
        if(t && !tech.has(id) && (t.prerequisites||[]).every(x=>tech.has(x))) {
          tech.add(id); changed=true;
        }
      }
    }
    return tech;
  }
  // 按依赖顺序反复核对同年节点，避免用尚未生效的节点满足自身或后续前置。
  function resolveNodes(tr,ctx,due,allowUnknown){
    const nodes=[];
    const view={...ctx,traditionNodes:{...ctx.traditionNodes,[tr.id]:nodes}};
    const helpers=buildEvalHelpers(view);
    for(let changed=true;changed;){
      changed=false;
      for(const node of due){
        if(nodes.includes(node.id))continue;
        const status=node.possible?.length?evalConditionTri(node.possible,view,null,helpers).status:"true";
        if(status==="true"||(allowUnknown&&status==="unknown")){
          nodes.push(node.id);
          changed=true;
        }
      }
    }
    return nodes;
  }

  // 空白年份不产生加成。
  function stage(s,p,y) {
    const has=id=>p.unlock[id]>0 && p.unlock[id]<=y;
    const on=year=>year>0 && y>=year;
    const atWar=y>=p.war+(p.warMonth-1)/12 && y<p.end, knownTech=known(s,p,y);
    const disabledDlc=p.disabled.flatMap(id=>["has_"+id,"has_"+id+"_dlc","has_dlc_"+id]);
    const ctx={...s,knownTech,disabledDlc,atWar,traditionNodes:{},traditions:[],ascensionPerks:[],policies:{},tenets:[],
      thirdSlot:s.thirdSlot && on(p.third),ascensionTheory:s.ascensionTheory && on(p.theory),councilorLevel:0,
      civics:s.civics.slice(0,s.thirdSlot && on(p.third)?3:2),resolutions:[],midStructs:[]};
    const mods={}, notes=[], applied=[], blocked=[], unknown=[], pendingNodes=new Set();
    const put=(item,check,mult=1)=>{
      if(!item)return false;
      if(check && !check.ok){blocked.push(item.name+" · "+check.reasons.join("、"));return false;}
      if(check?.unknowns?.length){unknown.push(item.name+" · "+check.unknowns.join("、"));return false;}
      add(mods,item.modifiers,mult);applied.push(item.name);return true;
    };
    if (p.absolute && has("absolute") && !p.disabled.includes("willpower") && s.ethics.includes(p.absolute.replace("absolute_","fanatic_"))) {
      ctx.ethics=[p.absolute];
      notes.push("绝对思潮已替换原思潮，政体改革须在游戏内核实");
    }
    const locks={civic_warmongers:"willpower",civic_warmongers_corporate:"willpower",origin_clone_army:"humanoids",
      origin_void_dwellers:"federations",origin_arc_welders:"machine_age",civic_hive_devouring_swarm:"utopia",
      civic_machine_terminator:"synthetic_dawn",trait_aquatic:"aquatics"};
    function allowed(id) {
      if(!p.disabled.includes(locks[id])) return true;
      blocked.push((findById(DB.civics,id)||findById(DB.origins,id)||findById(DB.species_traits,id))?.name+" · "+dlc[locks[id]]+" 未启用");
      return false;
    }
    if (s.speciesClass==="LITHOID"&&p.disabled.includes("lithoids"))blocked.push("岩石物种包未启用");
    if (isBio(s)&&p.disabled.includes("biogenesis"))blocked.push("生物舰船未启用");
    if (!allowed(s.origin)) ctx.origin="";
    ctx.civics=ctx.civics.filter(allowed);
    ctx.traits=s.traits.filter(allowed);
    put(findById(DB.authorities,ctx.authority));
    for (const id of ctx.ethics) put(findById(DB.ethics,id));
    const origin=findById(DB.origins,ctx.origin);
    if(origin && !put(origin,checkItemValidity(origin,ctx))) ctx.origin="";
    add(mods,collectSpeciesMods(getAllSpeciesTraitIds(ctx)));
    add(mods,RULER_TRAIT_OPTIONS.find(r=>r.id===ctx.rulerTrait)?.mods);
    add(mods,CITIZENSHIP_OPTIONS.find(r=>r.id===ctx.citizenship)?.mods);
    ctx.civics=ctx.civics.filter(id=>{
      const c=findById(DB.civics,id);
      if(!c || !put(c,checkItemValidity(c,{...ctx,civics:ctx.civics.filter(x=>x!==id)})))return false;
      const level=p.council[id], seat=DB.councilors[c.councilor_id];
      if(level>0 && seat && has("seat_"+id)){
        add(mods,seat.modifiers_per_level,level);applied.push(seat.name+" Lv."+level);
      }
      return true;
    });
    if(s.civics.length>2&&!ctx.thirdSlot)blocked.push("第三理念尚未解锁");
    for (const id of knownTech) if(p.tech[id])add(mods,findById(DB.technologies,id)?.modifiers);
    for (const id of Object.keys(p.tech)) if(on(p.tech[id])&&!knownTech.has(id))blocked.push(lookupName("tech",id)+" · 前置科技不全");
    let slots=Number(ctx.ascensionTheory);
    // Resolve trees and perks in dependency order, without self-enabling a locked perk.
    const trees=s.traditions.map(id=>findById(DB.traditions,id)).filter(t=>t&&has(t.id));
    const perks=s.ascensionPerks.map(id=>findById(DB.ascension_perks,id)).filter(Boolean);
    for(let changed=true;changed;){
      changed=false;
      for (const tr of trees) {
        if(ctx.traditions.includes(tr.id))continue;
        const valid=checkTraditionValidity(tr,ctx);
        if(!valid.ok||valid.unknowns?.length)continue;
        ctx.traditions.push(tr.id);
        const due=tr.traditions.filter(n=>has(n.id));
        const nodes=resolveNodes(tr,ctx,due,false);
        ctx.traditionNodes[tr.id]=nodes;
        if(nodes.length<due.length){
          // 未知条件允许排入计划，相关节点、完成奖励和飞升槽均等到条件确认后再计。
          const possible=resolveNodes(tr,ctx,due,true);
          for(const node of due){
            if(nodes.includes(node.id))continue;
            if(possible.includes(node.id)){
              pendingNodes.add(node.id);
              unknown.push(node.name+" · 树内前置待核对，暂不计入加成");
            }else blocked.push(node.name+" · 未满足树内前置");
          }
        }
        if(nodes.length===tr.traditions.length)slots++;
        add(mods,getTraditionEffectiveMods(tr,ctx));applied.push(tr.name+" "+nodes.length+"/"+tr.traditions.length);
        changed=true;
      }
      const i=ctx.ascensionPerks.length, perk=perks[i];
      if(perk && i<slots && has(perk.id)){
        const valid=checkPerkValidity(perk,ctx,i);
        if(valid.ok&&!valid.unknowns?.length && put(perk,valid)){ctx.ascensionPerks.push(perk.id);changed=true;}
      }
    }
    for(const t of [...trees,...perks.filter(x=>has(x.id))])if(!ctx.traditions.includes(t.id)&&!ctx.ascensionPerks.includes(t.id))
      unknown.push(t.name+" · 核对前置、已完成传统和飞升顺序");
    const tier=on(p.level2)?(on(p.level3)?3:2):1;
    ctx.tenetTier=tier;
    if(s.tenets.some(has)&&(!on(p.ideology)||p.disabled.includes("willpower")))blocked.push("信条尚未启用，检查采纳年份与扩展包");
    if(s.tenets.filter(has).length>tier)blocked.push("信条数量超过已开启的档位");
    if(!p.disabled.includes("willpower") && on(p.ideology)) for(const id of s.tenets.filter(has).slice(0,tier)){
      const tn=findById(DB.tenets,id);
      if(!tn)continue;
      const eff=getTenetEffective(tn,tier,ctx);
      if(put({...tn,modifiers:eff.mods},checkTenetValidity(tn,ctx)))ctx.tenets.push(id);
      if(eff.unknowns?.length||eff.dynamicNotes?.length)unknown.push(tn.name+" · 动态项未计");
    }
    for(const [key,id] of Object.entries(s.policies)){
      if(!has(id))continue;
      const cat=findById(DB.policies,key), opt=findById(cat?.options,id);
      if(opt&&put(opt,checkPolicyValidity(opt,cat,ctx)))ctx.policies[key]=id;
    }
    const warm=ctx.civics.some(id=>id.startsWith("civic_warmongers"));
    if(warm && atWar && p.warTier)put(findById(DB.static_modifiers,"warmongers_at_war_"+p.warTier));
    if(warm)notes.push(!atWar?"战争贩子处于和平期，核对惩罚":p.stance===0?"对手强弱未确认，战时效果待核对":p.stance===1?"对手较弱，核对战时惩罚":"同级或更强对手，战后请更新游戏面板修正");
    if(atWar) {
      add(mods,{ship_fire_rate_mult:p.warFire/100,planet_jobs_alloys_produces_mult:p.warIndustry/100});
      if(p.warFire||p.warIndustry)applied.push("手填战时修正");
    }
    if(p.goal===3 && (!on(p.ideology)||p.disabled.includes("willpower")))blocked.push("强加意识形态需已采纳意识形态");
    if(p.goal===1 && !ctx.civics.some(x=>/devouring_swarm|purifiers|terminator|assimilator/.test(x)))unknown.push("总体战资格需核实");
    if(!s.origin||!s.ethics.length||!s.authority)notes.push("帝国未设定完整，按已选项目试算");
    return {mods,ctx,applied,blocked,unknown,notes,pendingNodes};
  }

  const basic= s => isBio(s)?"mauler_stage_1":"corvette";
  const variantIndex=new WeakMap();
  function components(){
    if(!variantIndex.has(DB.component_sets)){
      const parts=new Map();
      for(const c of DB.component_sets)for(const v of c.variants||[])parts.set(v.key,v);
      variantIndex.set(DB.component_sets,parts);
    }
    return variantIndex.get(DB.component_sets);
  }
  function damage(w,p) {
    const hit=clamp(w.accuracy-Math.max(0,p.evade/100-w.tracking),0,1);
    const PD=/missile|torpedo/i.test(w.type+" "+w.id)?1-p.pd/100:1;
    const shield=p.shield*(1-(w.shieldPenetration||0)), armor=p.armor*(1-(w.armorPenetration||0));
    // Relative time through each defense layer, treating bypass as reduced effective HP.
    const time=shield/Math.max(.01,w.shieldDamage??1)+armor/Math.max(.01,w.armorDamage??1)+p.hp/Math.max(.01,w.hullDamage??1);
    return (w.damageMin+w.damageMax)/2/Math.max(.1,getWeaponCycleDays(w))*hit*PD*(p.shield+p.armor+p.hp)/time;
  }
  // common/scripted_variables/02_scripted_variables_component_cost. Rows are hull classes.
  const reactors = [[75,100,130,170,220],[140,180,240,320,430],[280,360,480,620,800],
    [550,720,950,1250,1550],[1100,1450,1900,2500,3200]];
  const reactorCost = [[10,15,23,34,51],[20,30,45,68,102],[40,60,90,135,203],
    [80,120,180,270,405],[160,240,360,540,810]];
  const reactorTech = ["tech_fission_power","tech_fusion_power","tech_cold_fusion_power","tech_antimatter_power","tech_zero_point_power"];
  function design(id,st,p,gun=p.orderGun) {
    const {mods:b,ctx:s}=st, bio=isBio(s), h=findById(DB.ships.hulls,id);
    if (!hulls[id]|| !h || (h.shipCategory==="bio_ship")!==bio || s.shipCategory==="space_fauna" || (bio&&p.disabled.includes("biogenesis")))return null;
    const ok=o=>o.prerequisites?.every(t=>s.knownTech.has(t));
    if(!ok(h))return null;
    const [cap,time,e,a,f]=hulls[id], ix=[5,10,20,40,80].indexOf(cap);
    const cls=bio?[4,8,16,32,80].indexOf(cap):Math.max(0,ix),scale=2**cls;
    const parts=components(), choices=[], diet=bio?"f":"a";
    const cost={a:0,f:0}, upkeep={a,e,f};
    // Basic reactor, sublight drive, sensors, hyperdrive and combat computer. Bio core is a proxy.
    const reactor=bio?0:reactorTech.reduce((lv,id,i)=>s.knownTech.has(id)?i:lv,0);
    let supply=reactors[cls][reactor];
    let power=10*scale+20+p.powerReserve, defense=0, shield=0, range=0, dps=0, incomplete=false;
    cost[diet]+=reactorCost[cls][reactor]+3*scale+7;
    if (!bio) add(upkeep,{e:scale*.1,a:scale*.01});
    let boosted=false;
    const utilities=[], pool=getWeaponPool(h,h.shipCategory).filter(w=>w.prerequisites?.length&&ok(w));
    const ranked=new Map();
    for(const w of pool){
      const eff=damage(w,p), merit=eff*(1+Math.min(.25,w.range/600))*(w.size==="point_defence"&&p.enemy==="missile"?1.7:1);
      if(!ranked.has(w.size)||ranked.get(w.size).merit<merit)ranked.set(w.size,{w,eff,merit});
    }
    const pinned=id==="corvette"&&gun&&pool.find(w=>w.id===gun&&w.size==="small");
    if(pinned){
      const eff=damage(pinned,p);
      ranked.set("small",{w:pinned,eff,merit:eff*(1+Math.min(.25,pinned.range/600))});
    }
    for (const part of h.sections) {
      const options=DB.section_templates.filter(sec=>sec.ship_size===id&&sec.fits_on_slot===part).map(sec=>{
        const guns=sec.component_slots.map(code=>ranked.get(SD_SLOT_TO_WEAPON_SIZE[code])).filter(Boolean);
        return {sec,guns,merit:sum(guns,x=>x.merit)};
      }).sort((u,v)=>v.merit-u.merit);
      const best=options.find(x=>x.sec.id===s.customShipSections?.[id]?.[part])||
        (pinned&&options.find(x=>x.sec.id==="CORVETTE_MID_S3"))||options[0];
      if(!best)return null;
      const {sec,guns}=best;
      const booster=parts.get("REACTOR_BOOSTER_1");
      if(p.boostCorvette && id==="corvette" && sec.aux_utility_slots && ok(booster)){
        boosted=true;
        cost.a+=booster.cost.alloys;
        supply*=1+booster.modifiers.ship_reactor_power_mult;
        // Basic hyperdrive / thrusters / sensors draw 10 / 10 / 5.
        power=25+p.powerReserve;
      }
      if(guns.length!==sec.component_slots.length)incomplete=true;
      cost.a+=sec.cost?.alloys||0; cost.f+=sec.cost?.food||0;
      for (const {w,eff} of guns) {
        const v=parts.get(w.id);
        if(!v?.cost)incomplete=true;
        cost.a+=v?.cost?.alloys??(bio?0:w.cost||0);
        cost.f+=v?.cost?.food??(bio&&!v?.cost?w.cost||0:0);
        power+=Math.max(0,-w.power);
        add(upkeep,{e:v?.upkeep?.energy||0,a:v?.upkeep?.alloys||0,f:v?.upkeep?.food||0});
        dps+=eff; range+=eff*w.range; choices.push(w);
      }
      for(const size of ["small","medium","large"])for(let i=0;i<sec[size+"_utility_slots"];i++)utilities.push(size);
    }
    if (!choices.length)return null;
    for(const [i,size] of utilities.entries()) {
      const part = kind => {
        for(let level=bio?1:5;level>=1;level--) {
          const v=parts.get(size.toUpperCase()+"_"+(bio?"BIO_":"")+kind+"_"+level);
          if(v&&ok(v)&&(!v.cost||Object.keys(v.cost).every(k=>["food","alloys"].includes(k))))return v;
        }
      };
      const sh=part("SHIELD");
      const wantShield=!bio && i%2===(boosted?1:0) && sh && power-(sh.power||0)<=supply;
      const v=wantShield?sh:part("ARMOR");
      if(!v){incomplete=true;continue;}
      if(bio) {
        const unit=["small","medium","large"].indexOf(size);
        cost.f+=5*2**unit;
        defense+=80*3**unit;
      } else {
        cost.a+=v.cost?.alloys||0;cost.f+=v.cost?.food||0;
        defense+=v.modifiers?.ship_armor_add||0;shield+=v.modifiers?.ship_shield_add||0;
        power-=v.power||0;
        add(upkeep,{e:v.upkeep?.energy||0,a:v.upkeep?.alloys||0});
      }
    }
    const mod=k=>b[k]||0;
    const days=Math.max(1,Math.ceil(time/Math.max(.1,1+mod("starbase_shipyard_build_speed_mult")+mod("shipsize_"+id+"_build_speed_mult"))));
    const mult=Math.max(.1,1+mod("starbase_shipyard_build_cost_mult")+mod("shipsize_"+id+"_build_cost_mult"));
    cost.a*=mult;cost.f*=mult;
    const sailing={...upkeep};
    if(id==="corvette"){
      upkeep.a*=p.corvetteUpkeep/100;
      upkeep.e*=p.corvetteUpkeep/100;
      sailing.a*=p.warCorvette/100;
      sailing.e*=p.warCorvette/100;
    }
    if(id===p.fleet){
      if(p.override>0||p.foodOverride>0){cost.a=p.override;cost.f=p.foodOverride;}
      cost.a+=p.coreCost;
      if(p.upkeepA||p.upkeepE||p.upkeepF)Object.assign(sailing,Object.assign(upkeep,{a:p.upkeepA,e:p.upkeepE,f:p.upkeepF}));
    }
    return {id,name:h.name,days,cap,cost,upkeep,sailing,choices,power,supply,incomplete,bio,boosted,
      evasion:h.evasion,range:dps?range/dps:0,raw:dps,hp:h.hp,defense,shield,picket:choices.filter(x=>x.size==="point_defence").length};
  }

  // Editable production assumptions. Per-100 foundry coefficients mirror simulateJobs.
  function economy(p,st,pop,colonies,built,farms=0,unityFee=0) {
    const s=st.ctx, b=st.mods, q=k=>b[k]||0;
    const machine=s.authority==="auth_machine_intelligence"||s.species==="MACHINE", gestalt=["auth_machine_intelligence","auth_hive_mind"].includes(s.authority);
    const catalytic=s.civics.some(id=>id.includes("catalytic_processing"));
    const housing=colonies*p.colonyJobs, workers=Math.max(0,pop-p.workers);
    const fJobs=Math.max(0,p.foundry+p.conversion+(built?p.districts*100:0)+(p.specialty===1?housing:0));
    const lJobs=Math.max(0,p.lab-p.conversion+(built?p.labs*100:0)+(p.specialty===2?housing:0));
    const scale=Math.min(1,workers/Math.max(1,fJobs+lJobs+p.unityJobs));
    const factor=Math.max(.1,1+(clamp(p.stability+q("planet_stability_add"),0,100)-50)*.006-(100-p.habit)*.005+clamp(p.amenities/100,-.2,.1)+p.production/100);
    const general=1+q("planet_jobs_produces_mult")+(gestalt?0:q("planet_jobs_specialist_produces_mult"));
    const industry=Math.max(.1,factor+p.industrialBonus/100);
    const workforce=1+p.extraWorkforce/100+q("pop_bonus_workforce_mult")+q(gestalt?"pop_cat_complex_drone_bonus_workforce_mult":"pop_cat_specialist_bonus_workforce_mult");
    const base=machine?4:3, ingot=fJobs*scale/100, labs=lJobs*scale/100;
    const foundryWork=ingot*Math.max(.1,workforce+q("metallurgist_jobs_bonus_workforce_mult"));
    const input=foundryWork*(machine?8:6)*(catalytic?1.5:1)*Math.max(.1,1+q("planet_metallurgists_upkeep_mult")+q("planet_jobs_upkeep_mult"));
    const alloys=foundryWork*base*(catalytic?1.25:1)*Math.max(.1,general+q("planet_jobs_alloys_produces_mult")+q("country_alloys_produces_mult")+q("planet_metallurgists_produces_mult"))*industry;
    // 4.6.2 employs separate physicists, biologists and engineers. Count each worker once.
    const raw={},rates={};
    const speed=1+p.extraSpeed/100+q("research_speed_mult")+q("all_technology_research_speed");
    let researchWork=0, research=0, science=0;
    for(const [area,job] of [["physics","physicist"],["society","biologist"],["engineering","engineer"]]){
      const work=labs/3*Math.max(.1,workforce+q("researcher_jobs_bonus_workforce_mult")+q(job+"_jobs_bonus_workforce_mult"));
      researchWork+=work;
      raw[area]=p.baseScience/3+p.fieldIncome[area]+
        work*3*factor*Math.max(.1,general+q("planet_jobs_"+area+"_research_produces_mult")+
        q("country_"+area+"_research_produces_mult")+q("planet_"+job+"s_produces_mult"));
      rates[area]=raw[area]*Math.max(.1,speed+q(area+"_research_speed_mult"));
      research+=raw[area];science+=rates[area];
    }
    const unityWork=p.unityJobs*scale/100*Math.max(.1,workforce);
    const unity=p.uRate-unityFee+unityWork*4*factor*Math.max(.1,general+q("country_unity_produces_mult")+q("planet_jobs_unity_produces_mult"));
    const supportScale=Math.min(1,Math.min(pop,p.workers)/Math.max(1,p.mining+p.farming+p.generators+p.goods));
    const basicOutput=(jobs,name,res,base)=>jobs*supportScale/100*(base+q("planet_"+name+"_"+res+"_produces_add"))*
      Math.max(.1,1+q("planet_jobs_produces_mult")+q("planet_jobs_"+res+"_produces_mult")+q("country_"+res+"_produces_mult")+
        q("planet_"+name+"_produces_mult"))*factor;
    const artisanWork=p.goods*supportScale/100*Math.max(.1,workforce+q("artisan_jobs_bonus_workforce_mult"));
    const artisanInput=artisanWork*(catalytic?9:6)*Math.max(.1,1+q("planet_artisans_upkeep_mult")+q("planet_jobs_upkeep_mult"));
    const net={a:p.aRate+alloys,t:p.tRate,e:p.eRate-colonies*p.colonyUpkeep-(built?p.labs+p.districts:0)+basicOutput(p.generators,"technicians","energy",6),
      m:p.mRate+basicOutput(p.mining,"miners","minerals",4),f:p.fRate+basicOutput(p.farming,"farmers","food",6),
      c:p.cRate+artisanWork*((catalytic?7.5:6)+q("planet_artisans_consumer_goods_produces_add"))*industry*
        Math.max(.1,general+q("planet_jobs_consumer_goods_produces_mult")+q("country_consumer_goods_produces_mult")+q("planet_artisans_produces_mult"))};
    net[catalytic?"f":"m"]-=input+artisanInput;
    const farmers=Math.min(200*farms,p.farmPool,Math.max(0,Math.min(pop,p.workers)-p.mining-p.farming-p.generators-p.goods));
    net.f+=(p.farmOutput?farmers*p.farmOutput/100:basicOutput(farmers,"farmers","food",6))-Math.max(0,pop-p.pop)*p.foodGrowth/100;
    net.e-=farms;
    net[gestalt?(machine?"e":"m"):"c"]-=researchWork*(gestalt?(machine?3:4):1.5)+unityWork*2;
    const potential=(p.growth*Math.max(0,1+q("bonus_pop_growth_mult")+q("logistic_growth_mult")+q("founder_species_growth_mult"))+
      p.assembly*Math.max(0,1+q("planet_pop_assembly_mult")))*(1+colonies);
    const growth=p.popCeiling?Math.min(potential,Math.max(0,p.popCeiling-pop)):potential;
    return {net,research,raw,rates,science,unity,alloys,growth,scale,catalytic,input,artisanInput,ingot,labs,supportScale,farmers};
  }
  function limits(p,st) {
    const b=st.mods;
    const capacity=Math.max(1,Math.floor((p.cap+p.extraCap+(b.country_naval_cap_add||0))*(1+(b.country_naval_cap_mult||0))*p.capacityScale/100));
    const command=Math.max(1,Math.floor((p.command+(b.command_limit_add||0))*(1+(b.command_limit_mult||0))));
    return {capacity,command};
  }
  function maintenance(st,groups,cap,capacity,p){
    const factor=Math.max(.1,1+(st.mods.ships_upkeep_mult||0))*Math.max(1,cap/capacity);
    // 03_scripted_variables_ships: all supported sizes use 0.2 Trade per naval capacity.
    // 00_defines: docked / friendly / neutral / hostile logistics multipliers.
    const zone=st.ctx.atWar?[0,.5,1,2][p.warZone]:0;
    const fees={e:0,a:0,f:0,t:cap*.2*zone};
    for(const {ship,n} of groups) add(fees,zone?ship.sailing:ship.upkeep,n*factor);
    return fees;
  }
  function combat(groups,st,p) {
    const b=st.mods, q=k=>b[k]||0;
    let dps=0,hit=0,range=0,hp=0,ships=0,intercept=0,alloys=0,food=0;
    for(const {ship:h,n} of groups){
      const fire=n*h.raw*Math.max(.1,1+q("ship_fire_rate_mult"))*Math.max(.1,1+q("ship_weapon_damage")+(p.enemy==="bastion"?q("ship_damage_against_starbases_mult"):0));
      range+=fire*h.range; dps+=fire; ships+=n;
      alloys+=n*(h.cost?.a||0);food+=n*(h.cost?.f||0);
      hp+=n*(h.hp*(1+q("ship_hull_mult"))+h.shield*(1+q("ship_shield_mult"))+h.defense*(1+q("ship_armor_mult")));
      hit+=n*clamp((p.accuracy-Math.max(0,h.evasion-p.tracking))/100,0,1);
      intercept+=n*h.picket;
    }
    const incoming=p.dps*p.count*hit/Math.max(1,ships)*(p.enemy==="missile"?1-Math.min(.8,.6*intercept/p.count):1);
    const lead=clamp((range/Math.max(.001,dps)-p.range)/12,-10,10);
    const duration=dps>0?(p.shield+p.armor+p.hp)*p.count/dps:Infinity;
    const loss=hp>0&&isFinite(duration)?clamp(incoming*Math.max(0,duration-lead)/hp,0,1):1;
    return {ships,hp,dps,incoming,alloys,food,low:Math.floor(ships*loss*.8),high:Math.ceil(ships*Math.min(1,loss*1.2)),loss,lead};
  }
  const yearOf = day=>2200+Math.floor(day/360);
  // Work backwards from the front, keeping the current yard queues and design fixed.
  function muster(p,day,warDay,queue,byWar,yards,fleet,stock) {
    const deadline=warDay-p.travel;
    const paid=byWar+queue.filter(x=>x.finish<=deadline).length;
    const need=Math.max(0,p.target-paid);
    if(!need||!fleet||!yards||fleet.power>fleet.supply)return {paid,need,latest:null};
    const ready=Array(yards).fill(Math.max(day,dateDay(p.begin)));
    for(const item of queue)ready[item.yard]=Math.max(ready[item.yard],item.finish);
    const slots=t=>sum(ready,free=>Math.max(0,Math.floor((deadline-Math.max(t,free))/fleet.days)));
    let lo=day,hi=deadline;
    const possible=slots(day);
    if(possible>=need)while(lo<hi){
      const mid=Math.ceil((lo+hi)/2);
      if(slots(mid)>=need)lo=mid;else hi=mid-1;
    }
    return {paid,need,possible,latest:possible>=need?lo:null,
      alloyGap:Math.max(0,need*fleet.cost.a+p.reserve-stock.a),foodGap:Math.max(0,need*fleet.cost.f-stock.f)};
  }
  function run(s,plan) {
    // Local dates are unlocked by completed work only. Neither a comparison nor a replay edits the plan.
    const p={...plan,tech:{...plan.tech},unlock:{...plan.unlock},fieldIncome:{...plan.fieldIncome}};
    const end=dateDay(p.year,p.month),warDay=dateDay(p.war,p.warMonth);
    const stock={},history=[],short={},queue=[],groups=[],transit=[],log=[],schedule=new Map(),construction=[];
    const trees=s.traditions.map(id=>findById(DB.traditions,id)).filter(Boolean);
    const paying=p.actions.some(a=>a.type==="tradition"&&a.id);
    if(paying)for(const tr of trees)for(const x of [tr,...tr.traditions])delete p.unlock[x.id];
    for(const a of p.actions){
      const day=dateDay(a.year,a.month);
      if(!schedule.has(day))schedule.set(day,[]);
      schedule.get(day).push(a);
    }
    const sizeFactor=1+Math.max(0,p.empireSize-100)*.002;
    const projects=[...new Set(p.projects)].map(id=>findById(DB.technologies,id))
      .filter(t=>t&&fields[t.area]&&t.cost>0&&!p.tech[t.id])
      .map(t=>({t,progress:0,done:null,cost:t.cost*p.techPercent/100*sizeFactor}));
    const years=[2200,p.end,p.third,p.theory,p.ideology,p.level2,p.level3,...Object.values(p.tech),...Object.values(p.unlock)];
    const times=[warDay,...years.filter(y=>y>=2200).map(y=>dateDay(y))].sort((a,b)=>b-a);
    let stamp,frame;
    function at(day){
      const since=times.find(x=>x<=day);
      if(!frame||since!==stamp){
        stamp=since;
        frame=stage(s,p,2200+day/360);
        const ids=new Set([basic(s),p.fleet,p.other].filter(Boolean));
        frame.fits=new Map([...ids].map(id=>[id,design(id,frame,p)]));
      }
      return frame;
    }
    function study(st,day,settle){
      const active=new Set();
      for(const project of projects){
        const {t}=project;
        if(project.done!==null)continue;
        const needs=t.prerequisites.filter(x=>!st.ctx.knownTech.has(x));
        project.wait=active.has(t.area)?"排队中":needs.length?"缺 "+needs.map(x=>lookupName("tech",x)).join("、"):"";
        active.add(t.area);
        project.rate=project.wait?0:Math.max(0,eco.rates[t.area]+eco.raw[t.area]*(st.mods["category_"+t.category+"_research_speed_mult"]||0));
        if(!settle||!project.rate)continue;
        project.progress=Math.min(project.cost,project.progress+project.rate);
        if(project.progress>=project.cost){
          project.done=day+30;
          p.tech[t.id]=yearOf(project.done); frame=null;
          log.push({day:project.done,label:t.name,detail:"研究完成"});
        }
      }
    }
    let cap=0,committed=0,first=null,science=0,unity=0,built=false,expanded=false,colonies=0,spent=0,sideCount=0,orders=0;
    let influence=Math.min(1000,p.influence),pop=p.pop,delivered=0,arrived=0,idle="",maxSpend=0,byWar=0,shortWar=null,net={},eco,fees;
    let opening=null,farms=0,unityFee=0,unityStock=p.seedUnity,bought=0,sold=0;
    const traditionCost=()=> (300+(8*bought)**1.8)*sizeFactor*p.tradPercent/100;
    const storage={a:p.store,c:p.store,f:p.store,m:p.store,e:p.energyStore,t:p.tradeStore};
    for(const key in resources)stock[key]=Math.min(p[key],storage[key]);
    function deliver(ship,n,day){
      const prev=groups.find(g=>g.ship===ship);
      if(prev)prev.n+=n;else groups.push({ship,n});
      cap+=ship.cap*n;delivered+=n;
      if(day+p.travel<=end)arrived+=n;
      if(day+p.travel<=warDay)byWar+=n;
      transit.push({ship,n,day:day+p.travel});
      if(first===null&&delivered>=p.target)first=day+p.travel;
    }
    const initial=p.initialGun===p.orderGun?at(0).fits.get(basic(s)):design(basic(s),at(0),p,p.initialGun);
    if(initial&&p.initial)deliver(initial,p.initial,0);
    const yardCount=()=>p.yards+(expanded?p.extraYards:0);
    const monthsLeft=()=>Math.min(...Object.keys(net).map(k=>net[k]<0?stock[k]/-net[k]:Infinity));
    function readMonth(st) {
      const {capacity}=limits(p,st);
      eco=economy(p,st,pop,colonies,built,farms,unityFee);
      fees=maintenance(st,groups,cap,capacity,p);
      net={...eco.net}; add(net,fees,-1);
      const deal=p.market>0?Math.min(p.market,stock.t/p.price):-Math.min(-p.market,stock.a);
      net.a+=deal;net.t-=deal*(deal>0?p.price:p.salePrice);
    }
    function place(st,t,wanted=0){
      const yards=yardCount(),{capacity}=limits(p,st);
      const ready=Array(yards).fill(t);
      for(const item of queue)ready[item.yard]=Math.max(ready[item.yard],item.finish);
      idle=yards?"":"没有船坞";
      let placed=0,last=t;
      while(yards&&(wanted?placed<wanted:queue.length<yards)){
        if(yearOf(t)<p.begin){idle="尚未动员";break;}
        const side=p.other && sideCount<(orders+1)*p.mix/100-.5;
        const ship=st.fits.get(side?p.other:p.fleet)||st.fits.get(p.fleet)||st.fits.get(basic(s));
        if(!ship){idle="没有可用舰型";break;}
        if(ship.power>ship.supply){idle="反应堆供能不足";break;}
        if(!p.over&&cap+committed+ship.cap>capacity){idle="舰容不足";break;}
        if(stock.a-p.reserve<ship.cost.a){idle="可动用合金不足";break;}
        if(stock.f<ship.cost.f){idle="食物不足";break;}
        if((p.maxSpend&&maxSpend+ship.cost.a>p.maxSpend)||spent+ship.cost.a>Math.max(0,spent+stock.a-p.reserve)*p.budget/100){idle="已达造舰预算";break;}
        const yard=ready.indexOf(Math.min(...ready)),finish=ready[yard]+ship.days;
        ready[yard]=finish;
        queue.push({ship,finish,yard}); last=Math.max(last,finish);placed++;
        committed+=ship.cap;spent+=ship.cost.a;maxSpend+=ship.cost.a;orders++;
        if(ship.id===p.other)sideCount++;
        stock.a-=ship.cost.a;stock.f-=ship.cost.f;
      }
      return {placed,last};
    }
    function execute(a,day){
      const {type,qty,id}=a;
      const record={day,label:actions[type]};log.push(record);
      const fail=reason=>Object.assign(record,{failed:true,detail:reason});
      if(type==="tradition"){
        const tr=trees.find(t=>t.id===id||t.traditions.some(x=>x.id===id));
        if(!tr)return fail("请先在构筑中选择对应传统树");
        const adopt=tr.id===id;
        record.label=adopt?"采纳"+tr.name:tr.traditions.find(x=>x.id===id).name;
        if(p.unlock[id])return fail("已购买");
        if(!adopt&&!p.unlock[tr.id])return fail("尚未采纳"+tr.name);
        const unlock={...p.unlock,[id]:yearOf(day)};
        const trial=stage(s,{...p,unlock},2200+day/360);
        if(!trial.ctx.traditions.includes(tr.id))return fail("采纳条件未确认");
        const pending=trial.pendingNodes.has(id);
        if(!adopt&&!pending&&!trial.ctx.traditionNodes[tr.id].includes(id))return fail("未满足树内前置");
        const cost=traditionCost();
        if(unityStock<cost)return fail("凝聚力还缺 "+Math.ceil(cost-unityStock));
        p.unlock=unlock;frame=null;unityStock-=cost;bought++;
        record.detail="−"+Math.ceil(cost)+" 凝聚力"+(pending?" · 前置待核对，暂不计入加成":"");
      }else if(type==="ships"){
        if(!p.shipMode)return fail("请切换到按计划下单");
        const before=stock.a,food=stock.f,{placed,last}=place(at(day),day+(a.start||1)-1,qty);
        record.detail=placed+" / "+qty+" 艘 · −"+Math.round(before-stock.a)+" 合金"+(food>stock.f?" · −"+Math.round(food-stock.f)+" 食物":"");
        if(placed)record.finish=last;
        if(placed<qty)fail(record.detail+" · "+idle);
      }else if(type==="farm"){
        if(stock.m<p.farmCost*qty)return fail("矿物还缺 "+Math.ceil(p.farmCost*qty-stock.m));
        stock.m-=p.farmCost*qty;
        for(let i=0;i<qty;i++)construction.push(Math.max(day+(a.start||1)-1,construction.at(-1)||0)+p.farmDays);
        record.finish=construction.at(-1);
        record.detail=qty+" 区划 · −"+p.farmCost*qty+" 矿物";
      }else if(type==="fieldIncome"){
        if(!fields[a.area]||p.fieldIncome[a.area]+qty<0)return fail("单系额外月产不足");
        p.fieldIncome[a.area]+=qty;
        record.detail=fields[a.area]+"额外月产 "+Number(p.fieldIncome[a.area].toFixed(2));
      }else if(type==="unityFee"){
        unityFee+=qty;
        record.detail="每月合计 "+unityFee;
      }else{
        const buying=type.startsWith("buy"),k=type.slice(-1).toLowerCase();
        const from=buying?"t":k,to=buying?k:"t",cost=buying?qty*a.price:qty,gain=buying?qty:qty*a.price;
        if(!basePrices[k]||!(a.price>0))return fail("请核对成交价");
        if(stock[from]+1e-8<cost)return fail(resources[from]+"还缺 "+Math.ceil(cost-stock[from]));
        if(stock[to]+gain>storage[to]+1e-8)return fail(resources[to]+"剩余仓储不足");
        stock[from]=Math.max(0,stock[from]-cost);stock[to]+=gain;
        record.detail="−"+Number(cost.toFixed(2))+" "+resources[from]+" · +"+Number(gain.toFixed(2))+" "+resources[to];
      }
    }
    // Construction and research finish before this month's actions. Equal dates preserve input order.
    for(let day=0;day<=end;day+=30){
      const y=yearOf(day);
      if(day%360===0)maxSpend=0;
      while(construction.length&&construction[0]<=day){construction.shift();farms++;}
      if(y>=p.colonyYear&&colonies<p.colonies&&stock.a>=p.colonyCost){
        stock.a-=p.colonyCost;pop+=p.colonyPop;colonies++;
      }
      if(!expanded&&y>=p.yardYear&&stock.a>=p.extraYards*p.yardCost){stock.a-=p.extraYards*p.yardCost;expanded=true;}
      if(!built&&y>=p.buildingYear&&stock.m>=p.buildCost*(p.districts+p.labs)){
        stock.m-=p.buildCost*(p.districts+p.labs);built=true;
      }
      for(const action of schedule.get(day)||[])execute(action,day);
      const st=at(day);
      readMonth(st);
      if(day===warDay&&p.end>p.war){
        const claims=p.goal===0?p.claims*p.claimCost:0;
        shortWar=influence-claims;
        opening={battle:combat(transit.filter(x=>x.day<=day),st,p),stock:{...stock},net:{...net},runway:monthsLeft(),
          claims,coverage:claims?clamp(influence/claims,0,1):1,trade:fees.t};
        influence=Math.max(0,shortWar);
      }
      if(day%360===0||day===end)history.push({year:y,day,ships:delivered,cap,alloys:stock.a,food:stock.f,rate:net.a,science:eco.science});
      study(st,day,day!==end);
      if(day===end)break;
      // Reserve a monthly sale before spending the same alloys in the automatic shipyard.
      const held=p.market<0?Math.min(-p.market,stock.a):0;
      stock.a-=held;
      if(!p.shipMode)place(st,day);
      while(queue.length){
        queue.sort((a,b)=>a.finish-b.finish);
        if(queue[0].finish>day+30)break;
        const {ship,finish}=queue.shift();
        committed-=ship.cap;deliver(ship,1,finish);
        if(!p.shipMode&&finish<day+30)place(st,finish);
      }
      stock.a+=held;
      pop+=eco.growth;science+=eco.science;unity+=eco.unity;unityStock=Math.max(0,unityStock+eco.unity);
      influence=clamp(influence+p.infRate-p.infSpend,0,1000);
      for(const key in resources){
        stock[key]+=net[key];
        if(stock[key]<-1e-6&&!short[key])short[key]=day+30;
        stock[key]=Math.max(0,stock[key]);
      }
      stock.t=Math.min(storage.t,stock.t);
      let room=Math.min(p.tradeRoom||storage.t,storage.t-stock.t);
      for(const [key,price] of Object.entries(basePrices)){
        if(stock[key]<=storage[key])continue;
        if(p.sell&&room>0){
          const gain=Math.min(room,(stock[key]-storage[key])*price*(1-p.marketFee/100));
          stock.t+=gain;room-=gain;sold+=gain;
        }
        stock[key]=storage[key];
      }
    }
    const st=at(end),{capacity,command}=limits(p,st);
    const fleet=st.fits.get(p.fleet)||st.fits.get(basic(s)),yards=yardCount();
    const battle=combat(transit.filter(x=>x.day<=end),st,p);
    const runway=monthsLeft();
    const repair=fleet&&fleet.power<=fleet.supply?Math.min(yards*360/fleet.days,...["a","f"].filter(k=>fleet.cost[k]>0).map(k=>12*Math.max(0,net[k])/fleet.cost[k])):0;
    const recovery=battle.high?repair?12*battle.high/repair:Infinity:0;
    const front=opening?.battle||battle;
    const formation=Math.min(1,front.ships/p.target)*(opening?.coverage??1);
    const endurance=Math.min(runway,opening?.runway??Infinity);
    const target=Timeline.benchmarks(p.year);
    const stats=[front.dps/Math.max(1,p.count*p.dps)*100,eco.alloys/target.alloys*100,formation*100,
      Math.min(100,endurance*100/24)*(Object.keys(short).length ? .6 : 1),eco.science/target.science*100,eco.unity/target.unity*100].map(v=>clamp(v,0,100));
    const total=p.weights.reduce((a,b)=>a+b,0);
    const score=total?stats.reduce((s,v,i)=>s+v*p.weights[i],0)/total:null;
    return {st,stock,history,short,net,eco,fees,queue,groups,delivered,arrived,byWar,first,cap,capacity,command,fleet,spent,pop,colonies,
      built,expanded,yards,idle,science,unity,battle,runway,repair,recovery,influence,shortWar,score,stats,opening,projects,log,farms,
      sold,storage,unityStock,unityFee,paying,bought,nextCost:traditionCost(),end,warDay,
      muster:muster(p,end,warDay,queue,byWar,yards,fleet,stock)};
  }
  // Limited, same-budget counterfactuals. Keep the actual build and its existing slots intact.
  function alternatives(s,p) {
    const changes=[];
    if(p.shipMode)changes.push(["改为连续造舰",{shipMode:0,actions:p.actions.filter(a=>a.type!=="ships")}]);
    if(p.actions.some(a=>a.type==="farm"))changes.push(["暂缓农业区划",{actions:p.actions.filter(a=>a.type!=="farm")}]);
    if(p.actions.some(a=>a.type==="buyF"))changes.push(["不买入食物",{actions:p.actions.filter(a=>a.type!=="buyF")}]);
    if(p.extraYards<50)changes.push(["多建一座船坞",{extraYards:p.extraYards+1}]);
    if(p.conversion+100<=p.lab)changes.push(["100 科研转铸造",{conversion:p.conversion+100}]);
    if(!p.over)changes.push(["临时超舰容",{over:1}]);
    if(p.begin>2200)changes.push(["提前一年动员",{begin:p.begin-1}]);
    return changes.map(([label,patch])=>({label,result:run(s,{...p,...patch})}));
  }
  function civicOptions(s,p,idx) {
    const old=findById(DB.civics,s.civics[idx]);
    if(!old?.removable)return [];
    const results=[];
    for(const c of DB.civics){
      if(!c.removable||c.group!==old.group||s.civics.includes(c.id))continue;
      const trial={...s,civics:s.civics.map((id,i)=>i===idx?c.id:id)};
      const st=stage(trial,p,p.year);
      if(!st.ctx.civics.includes(c.id)||st.ctx.civics.length<Math.min(s.civics.length,st.ctx.thirdSlot?3:2)||
        st.ctx.origin!==s.origin ||!Object.keys(c.modifiers||{}).some(k=>/alloys|produces|naval_cap|ship_|shipyard|growth|assembly|workforce|research_speed/.test(k)))continue;
      const r=run(trial,p);
      results.push({label:c.name,result:r});
      if(results.length>=12)break;
    }
    return results.sort((a,b)=>b.result.score-a.result.score).slice(0,5);
  }
  return {alternatives,civicOptions,defaults,cloneOpening,cloneReplay,fields,actions,basePrices,dateDay,guides,hulls,goals,extraTemplates,hullMetrics,opponents,presets,dlc,resources,stage,run,known,design,limits,combat,damage,economy,basic,startTech};
})();
