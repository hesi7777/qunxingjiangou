// 三层估值：岗位与特质的反事实收益、政体机制、独立赛道。分数是方案比较尺度。
const Scoring = (() => {
  "use strict";
  const T = typeof module !== "undefined" && module.exports ? require("./timeline.js") : Timeline;
  const engineVersion = "4.6.2-M2";
  const weights = {alloys:4,science:4,unity:3,trade:2,consumer_goods:2,energy:1,minerals:1,food:1};
  const organic = ["organic"], regular = ["organic","individual"], corporate = ["corporate"];
  const individual = ["individual"], machine = ["machine"], hive = ["hive"];
  const registry = [];
  function entry(domain,id,groups,reason,effects = {},operation = "",requires = []) {
    registry.push({domain,id,groups,reason,effects,operation,requires,basis:"4.6.2 条目说明与修正，数值为情景估值"});
  }
  const origin = (...args)=>entry("origins",...args);
  const civic = (...args)=>entry("civics",...args);
  origin("origin_clone_army",organic,"克隆仓提供前期补员，按保留克隆路线和有限培养容量估算",
    {earlyGrowth:35,maxPop:10000,earlyCombat:0.18},"分配克隆仓与早战补员");
  origin("origin_toxic_knights",["organic","corporate"],"骑士团特殊岗位替代部分政客产出，计入科研与凝聚力",
    {science:12,unity:6},"协调试炼与骑士职责");
  origin("origin_shroudwalker_apprentice",["organic","corporate"],"预留灵能理论窗口，灵能树无需另占路线飞升槽",{savedSlot:1});
  origin("origin_cybernetic_creed",["organic","corporate"],"义体信条祭司供给凝聚力并开放义体路线",{unity:5,savedSlot:1},"维护信条派系");
  origin("origin_evolutionary_predators",["organic","hive"],"适应进化局势提供基因路线入口",{savedSlot:1},"维持适应进化进度");
  origin("origin_arc_welders",["individual","machine","corporate"],"电弧炉支援矿物和合金，按分期扩建估算",{minerals:14,alloys:4},"安排巨构建造与维护");
  origin("origin_progenitor_hive",hive,"按始祖后代舰全程随队估算，抵消脱离后代的惩罚",{escort:0.5},"分舰队必须配后代舰");
  civic("civic_parliamentary_system",regular,"派系提前成立，按实际人口与派系修正计算凝聚力",{earlyFactions:true});
  civic("civic_exalted_priesthood",regular,"祭司使用官僚岗位的静态加成，计入额外高阶祭司岗位",{unity:4});
  entry("tenets","tenet_unism",regular,"祭司与一元信条联动，按已确认层级计算稳定与凝聚力",{},"",["civic_exalted_priesthood"]);
  civic("civic_memorialist",regular,"纪念建筑的特殊凝聚力岗位",{unity:4});
  civic("civic_technocracy",regular,"科学主管和定向研究按研究岗位折算",{science:4,lab:0.35});
  civic("civic_merchant_guilds",regular,"按殖民地估计商人岗位的贸易产出",{trade:3});
  civic("civic_meritocracy",regular,"专家加算收益受已有产出修正稀释");
  civic("civic_beacon_of_liberty",regular,"按人口规模减免和凝聚力修正结算");
  civic("civic_distinguished_admiralty",regular,"直接计入射速与舰队修正");
  civic("civic_worker_coop",corporate,"合作社理事岗位提供凝聚力，互助政策按贸易额转化资源",{unity:4});
  entry("policies","trade_policy_mutual_aid",corporate,"同舟共济按说明保留 25% 贸易，每点各转化 0.27 基础资源和 0.1 凝聚力",
    {mutualAid:true},"管理贸易转化",["civic_worker_coop"]);
  civic("civic_free_traders",corporate,"商人贸易和分部价值按静态修正结算");
  civic("civic_brand_loyalty",corporate,"企业凝聚力按国家倍率结算");
  civic("civic_trading_posts",corporate,"恒星基地贸易网按殖民进度折算",{trade:2},"布置贸易站");
  civic("civic_individual_machine_replication",individual,"装配倍率直接影响各殖民地人口增长");
  civic("civic_individual_machine_predictive_analysis",individual,"研究预测提高技术路线效率，按科研岗位估算",{lab:0.25});
  civic("civic_machine_servitor",machine,"有机陈设的服务与产出折算为凝聚力和专家岗位增益，并保留消费品需求",
    {unity:8,lab:0.55},"分别供养有机陈设和机械子个体");
  civic("civic_machine_assimilator",machine,"按前期同化人口补充劳动力的情景估算",{earlyGrowth:6},"规划同化与征服节奏");
  civic("civic_machine_terminator",machine,"灭绝路线按早期总体战的出击效率估算",{earlyCombat:0.15},"持续总体战");
  civic("civic_machine_replication",machine,"复制加成按实际装配乘区结算");
  civic("civic_machine_maintenance_protocols",machine,"维护子个体贡献凝聚力",{unity:5});
  civic("civic_machine_introspective",machine,"工程研究侧重按研究岗位估算",{lab:0.25});
  civic("civic_machine_ota_updates",machine,"按人口规模减免结算科研与传统费用");
  civic("civic_hive_devouring_swarm",hive,"吞噬路线按早期总体战补员估算，船体与造价使用静态修正",
    {earlyGrowth:4,earlyCombat:0.12},"扩军和消化占领区");
  civic("civic_hive_one_mind",hive,"国家凝聚力修正进入传统购买排程");
  civic("civic_hive_subsumed_will",hive,"按人口规模减免结算");
  civic("civic_hive_ascetic",hive,"宜居加成按各殖民地结算");
  for (const [id,groups] of [["civic_catalytic_processing",regular],["civic_corporate_catalytic_processing",corporate],
    ["civic_machine_catalytic_processing",machine],["civic_hive_catalytic_processing",hive]]) {
    civic(id,groups,"改用食物供给铸造与消费品岗位，投入与产出同时调整",{},"保证工业食物供给");
  }
  function mechanics(ctx,confirmed) {
    const group = T.groupOf(ctx);
    return registry.filter(e=>e.groups.includes(group) && confirmed.has(e.id) && e.requires.every(k=>confirmed.has(k)));
  }
  const trackIds = ["rush","mp30","crisis25x","beginner"];
  function grade(score) {
    return score>=80 ? "S" : score>=70 ? "A" : score>=55 ? "B" : score>=40 ? "C" : "D";
  }
  function compare(value,reference) {
    if (typeof reference === "number") {
      if (!Number.isFinite(reference) || reference<=0) throw new RangeError("赛道基准必须是正数");
      return 100*value/(value+0.62*reference);
    }
    const {p10,p50,p90} = reference;
    if (!(p10>=0 && p50>p10 && p90>p50)) throw new RangeError("存档分位值应满足 0 ≤ P10 < P50 < P90");
    if (value < p10) return 10*value/p10;
    if (value < p50) return 10+40*(value-p10)/(p50-p10);
    if (value < p90) return 50+40*(value-p50)/(p90-p50);
    return 100-10*p90/value;
  }

  function controls(timeline) {
    const reasons = new Set();
    for (const {entries} of timeline.mechanics) for (const e of entries) if (e.operation) reasons.add(e.operation);
    const phases = timeline.phases;
    if (phases.slice(1).some((p,i)=>p.authority!==phases[i].authority || phases[i].civics.some(id=>!p.civics.includes(id)))) reasons.add("中期改革换理念");
    if (timeline.deals.length) reasons.add("跟踪市场订单与价格");
    if (timeline.snapshots[2230].deficitMonths>12) reasons.add("处理前期连续短缺");
    const load = reasons.size;
    return {level:load >= 2 ? "高" : load ? "中" : "低",reasons:load ? [...reasons] : ["按常规殖民与岗位排程"],load};
  }

  function rate(timeline,rng,apm,benchmarks = {}) {
    const s = timeline.snapshots;
    const metric = (year,key,low = false) => {
      const reference = benchmarks[year]?.[key] ?? T.benchmarks(year)[key === "effectiveResearch" ? "science" : key];
      const value = low ? rng.checkpoints[year][key].p10 : s[year][key];
      return {year,key,low,value,reference,points:compare(value,reference)};
    };
    const asc = {key:"ascensionYear",value:timeline.ascensionYear,confirmed:timeline.ascensionConfirmed,points:timeline.ascensionYear ?
      Math.max(0,Math.min(100,100-(timeline.ascensionYear-2230)*1.05)) : 0};
    const reserve = year=>({key:"supply",year,value:s[year].deficitMonths,points:100*(1-s[year].deficitMonths/((year-2200)*12))});
    const risk = {key:"rng",value:rng.sensitivity,points:100/(1+rng.sensitivity)};
    const ease = {key:"apm",value:apm.load,points:100/(1+apm.load*0.45)};
    function track(parts) {
      const metrics = parts.map(([stat,weight])=>({...stat,weight}));
      const score = metrics.reduce((a,x)=>a+x.weight*x.points,0)/100;
      return {score,grade:grade(score),metrics};
    }
    return {
      rush:track([[metric(2205,"readiness"),25],[metric(2215,"readiness"),25],[metric(2225,"readiness"),15],
        [metric(2215,"alloys"),15],[metric(2215,"readiness",true),15],[reserve(2215),5]]),
      mp30:track([[metric(2230,"effectiveResearch"),28],[metric(2230,"readiness"),25],[metric(2230,"alloys"),12],
        [metric(2230,"unity"),12],[metric(2230,"readiness",true),13],[asc,10]]),
      crisis25x:track([[metric(2250,"effectiveResearch"),20],[metric(2280,"effectiveResearch"),30],
        [metric(2280,"readiness"),15],[metric(2280,"effectiveResearch",true),15],[asc,15],[reserve(2280),5]]),
      beginner:track([[metric(2215,"readiness",true),16],[metric(2230,"effectiveResearch",true),18],
        [metric(2230,"unity",true),10],[reserve(2230),20],[ease,20],[risk,16]]),
    };
  }

  // 各赛道仅在可比方案间判断支配关系，不把四个分数合成单一排名。
  function pareto(results) {
    const fronts = {};
    for (const id of trackIds) {
      const vectors = results.map(x=>x.tracks[id].metrics.map(m=>m.points));
      fronts[id] = vectors.flatMap((a,i)=>vectors.some(b=>b.every((v,j)=>v>=a[j]) && b.some((v,j)=>v>a[j])) ? [] : [i]);
    }
    return fronts;
  }


  // 反事实对比保持岗位、市场、阶段和初始库存一致。去掉负面特质的中间态仅用于归因。
  function utility(timeline) {
    let sum = 0;
    for (const year of [2215,2230,2250,2280]) {
      const s = timeline.snapshots[year];
      let output = 0;
      for (const [k,w] of Object.entries(weights)) {
        const value = k === "science" ? s.effectiveResearch : k === "unity" ? s.unity/s.size.tradition : s.production[k];
        output += w*value;
      }
      sum += output/T.benchmarks(year).science;
    }
    return sum;
  }

  function issues(state,t,get) {
    const s = t.snapshots[2230], late = t.snapshots[2280], list = [];
    const add = (id,reason,value)=>list.push({id,reason,value});
    if (s.unity/s.size.tradition < 0.8*T.benchmarks(2230).unity || (t.phases.some(p=>p.traditions.some(x=>T.paths[x.id])) &&
        (!t.ascensionYear || t.ascensionYear>2250))) add("unity","早期凝聚力不足或路线过晚，检查首批传统和飞升槽",s.unity/s.size.tradition);
    const lost = 1-1/late.size.tech;
    if (lost>0.4) add("size","后期科研受规模通胀拖累",lost);
    if (s.additive>=0.75) add("dilution","加算产出已集中，比较独立额外劳动力的收益",1/(1+s.additive));
    if ((state.shipCategory === "bio_ship" || t.phases.some(p=>p.civics.some(id=>id.endsWith("catalytic_processing")))) &&
      (s.net.food<0 || t.alerts.some(a=>a.resource === "food"))) add("food","工业或生物舰食物供给不足",s.net.food);
    const locked = t.phases[0].civics.filter(id=>get("civics",id)?.removable === false);
    if (locked.length) add("locked","锁定理念不能在改革时替换",locked);
    if (s.deficitMonths) add("shortage","检查前期库存与净赤字",s.deficitMonths);
    return list;
  }

  const traitPool = ["trait_intelligent","trait_traditional","trait_rapid_breeders","trait_natural_engineers",
    "trait_industrious","trait_agrarian","trait_robot_logic_engines","trait_robot_mass_produced"];

  function createEngine(db,rules = db.gameplay_defines) {
    const simulation = T.createEngine(db,rules);
    const {inspect,get} = simulation;
    function efficiency(state,opts,full) {
      const opening = opts.stages?.T0 ?? opts.stages?.[0];
      const traits = opening?.traits ?? state.traits ?? [];
      const positive = traits.filter(id=>(get("species_traits",id)?.cost || 0)>=0);
      const without = ids=>simulation.simulate({...state,traits:ids},opening?.traits ?
        {...opts,stages:{...opts.stages,T0:{...opening,traits:ids}}} : opts);
      const all = utility(full), base = traits.length ? utility(without([])) : all;
      const gain = positive.length === traits.length ? all : positive.length ? utility(without(positive)) : base;
      const percent = value=>100*value/Math.max(1,base);
      const budget = full.budget;
      return {positive:percent(gain-base),cost:percent(gain-all),net:percent(all-base),
        perPoint:percent(all-base)/Math.max(1,budget.points),budget};
    }
    function evaluate(state,options = {}) {
      const last = options.stages?.T3 ?? options.stages?.[3];
      const opts = {...options,mechanics,endYear:Math.max(2300,options.endYear || 0,last?.year || 0)};
      const {timeline,rng} = simulation.project(state,opts);
      const apm = controls(timeline), tracks = rate(timeline,rng,apm,opts.benchmarks);
      const result = {engineVersion,group:timeline.group,tracks,timeline,apm,rng,
        mechanics:timeline.mechanics,diagnostics:{bottlenecks:issues(state,timeline,get)}};
      if (!opts.trial) result.traitEfficiency = efficiency(state,opts,timeline);
      if (opts.diagnose && !opts.trial) result.diagnostics = diagnoseBuild(state,opts,result);
      return result;
    }

    function diagnoseBuild(state,options = {},current) {
      const track = options.track ?? "mp30";
      if (!trackIds.includes(track)) throw new RangeError("未知赛道 " + track);
      const opts = {...options,diagnose:false,trial:true};
      const baseline = current || evaluate(state,opts);
      function measure(result) {
        const t = result.timeline, s = t.snapshots[2230];
        return {score:result.tracks[track].score,ascensionYear:t.ascensionYear,ascensionConfirmed:t.ascensionConfirmed,
          effectiveResearch2230:s.effectiveResearch,alloys2230:s.alloys};
      }
      const before = measure(baseline), candidates = [], runs = [baseline];
      const group = T.groupOf(state);
      const pools = {civics:registry.filter(r=>r.domain === "civics" && r.groups.includes(group)).map(r=>r.id),traits:traitPool};
      for (const [key,pool] of Object.entries(pools)) {
        const ids = state[key] || [];
        for (let index=0;index<ids.length;index++) {
          const from = ids[index];
          if (key === "civics" && get("civics",from)?.removable === false) continue;
          if (key === "traits" && inspect(state).ctx.forced.includes(from)) continue;
          for (const to of pool) {
            if (ids.includes(to) || (key === "civics" && get("civics",to)?.removable === false)) continue;
            const trial = {...state,[key]:ids.map(id=>id===from ? to : id)};
            const valid = inspect(trial);
            if (!valid.ok || !valid.confirmed.has(to)) continue;
            const phases = T.fromState(trial,opts.stages);
            if (key === "civics" && !phases.some(p=>p.civics.includes(to))) continue;
            if (phases.some(p=>{
              const info = inspect({...trial,...p,traditions:[],ascensionPerks:[]});
              return !info.ok || ((key==="traits" || p.civics.includes(to)) && !info.confirmed.has(to));
            })) continue;
            const run = evaluate(trial,opts);
            if (run.timeline.errors.length || run.timeline.unknowns.some(k=>!baseline.timeline.unknowns.includes(k))) continue;
            const after = measure(run);
            const delta = {score:after.score-before.score,effectiveResearch2230:after.effectiveResearch2230-before.effectiveResearch2230,
              alloys2230:after.alloys2230-before.alloys2230,yearsEarlier:before.ascensionYear && after.ascensionYear ? before.ascensionYear-after.ascensionYear : null};
            if (delta.score<=1e-8 && !(delta.yearsEarlier>0) && !(after.ascensionYear && !before.ascensionYear)) continue;
            const extraPoints = key === "traits" ? Math.max(0,get("species_traits",to).cost-get("species_traits",from).cost) : 0;
            const efficiency = (delta.score+Math.max(0,delta.yearsEarlier || 0)*0.2)/(1+extraPoints);
            candidates.push({key,index,from,to,before,after,delta,efficiency,budget:valid.budget,trialIndex:runs.length});
            runs.push(run);
          }
        }
      }
      const front = pareto(runs)[track];
      const ranked = candidates.sort((a,b)=>b.efficiency-a.efficiency);
      const suggestions = ranked.filter((c,i)=>ranked.findIndex(x=>x.to===c.to)===i).slice(0,3)
        .map(({trialIndex,...c})=>({...c,pareto:front.includes(trialIndex)}));
      return {track,bottlenecks:baseline.diagnostics.bottlenecks,before,suggestions};
    }
    return {evaluate,diagnoseBuild,inspect,simulation};
  }

  return {createEngine,registry,weights,trackIds,pareto,mechanics,engineVersion};
})();
if (typeof module !== "undefined" && module.exports) module.exports = Scoring;
