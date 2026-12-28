// M4 只读接口。传入完整的两份内容 JSON、按文件名索引的 DB 和 source_manifest。
// 审计与检索均返回数组。changed / missing 使用“域:实体”键，便于直接对照指纹。
(function (root) {
  "use strict";

  const tracks = ["rush", "mp30", "crisis25x", "beginner"];
  const groups = ["organic", "megacorp", "individual_machine", "machine_intelligence", "hive_mind"];
  const tiers = ["L1", "L2", "L3", "L4"];
  const subjects = {
    origin: ["origins"], civic: ["civics"], trait: ["species_traits"],
    tradition: ["traditions"], ascension_perk: ["ascension_perks"],
    weapon_meta: ["ships"], economy_rule: ["gameplay_defines"],
    mechanic: ["species_traits", "civics", "ships", "technologies", "gameplay_defines"],
  };
  const isObject = x => x !== null && typeof x === "object" && !Array.isArray(x);
  const nonempty = x => typeof x === "string" && x.trim().length > 0;
  const array = x => Array.isArray(x) ? x : [];
  const sha = x => typeof x === "string" && /^[a-f0-9]{64}$/.test(x);
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  function groupOf(ctx) {
    if (ctx.authority === "auth_machine_intelligence") return "machine_intelligence";
    if (ctx.authority === "auth_hive_mind") return "hive_mind";
    if (ctx.authority === "auth_corporate") return "megacorp";
    if (ctx.species === "MACHINE" || ctx.speciesClass === "MACHINE") return "individual_machine";
    return ctx.species || ctx.speciesClass ? "organic" : ctx.group;
  }

  function fingerprint(manifest, key) {
    const [domain, id] = key.split(":");
    return manifest?.domains?.[domain]?.fingerprints?.[id];
  }

  function auditEvidenceFreshness(evidence, currentManifest) {
    return evidence.entries.map(({ id, watchedFingerprints }) => {
      const changed = [], missing = [];
      for (const [key, expected] of Object.entries(watchedFingerprints || {})) {
        const actual = fingerprint(currentManifest, key);
        if (actual == null) missing.push(key);
        else if (!sha(expected) || actual !== expected) changed.push(key);
      }
      // 单条的状态只由所监测的实体决定。版本号变动另行提示人工复核未覆盖的依赖。
      const unbound = !Object.keys(watchedFingerprints || {}).length;
      const status = missing.length || unbound ? "missing" : changed.length ? "stale" : "fresh";
      return { id, status, changed, missing, versionChanged: evidence.targetGameVersion !== currentManifest?.version };
    });
  }

  function getEvidenceForBuild(ctx, evidence, currentManifest) {
    const audits = auditEvidenceFreshness(evidence, currentManifest);
    const selected = new Set([ctx.origin, ctx.authority, ...array(ctx.civics), ...array(ctx.traits),
      ...array(ctx.traditions), ...array(ctx.ascensionPerks), ...array(ctx.technologies),
      ctx.weaponId, ctx.hullId, ...array(ctx.weaponIds)].filter(nonempty));
    if (!selected.size) return [];
    const group = ctx.authority && groupOf(ctx);
    const matches = [];
    evidence.entries.forEach((entry, index) => {
      if (group && !entry.groups.includes(group)) return;
      const matchedIds = entry.subjectIds.filter(id => selected.has(id));
      // 通用经济规则与具体构筑命中分开排序，不把仅用于监测的依赖当作推荐理由。
      const general = entry.subjectType === "economy_rule" && entry.groups.length === groups.length;
      if (entry.subjectType === "economy_rule") {
        for (const key of Object.keys(entry.watchedFingerprints)) {
          const id = key.split(":")[1];
          if (selected.has(id) && !matchedIds.includes(id)) matchedIds.push(id);
        }
      }
      if (!matchedIds.length && !general) return;
      const relevance = matchedIds.reduce((score, id) => score +
        (entry.subjectType === "economy_rule" ? 1 : id === ctx.origin ? 10 : array(ctx.civics).includes(id) ? 7 : 3), 0);
      matches.push({ ...entry, ...audits[index], matchedIds, relevance });
    });
    return matches.sort((a, b) => b.relevance - a.relevance || tiers.indexOf(a.evidenceTier) - tiers.indexOf(b.evidenceTier));
  }

  function matchPlaybooksForBuild(ctx, playbooks) {
    const result = [];
    const list = value => Array.isArray(value) ? [...new Set(value)] : value ? [value] : [];
    for (const book of playbooks.playbooks) {
      const start = book.timeline.T0;
      let score = 0;
      const differences = [];
      for (const [field, weight] of Object.entries({ authority: 20, origin: 38, civics: 26, ethics: 12, species: 4 })) {
        const current = list(ctx[field]), target = list(start[field]);
        const add = target.filter(x => !current.includes(x));
        const remove = current.filter(x => !target.includes(x));
        if (add.length || remove.length) differences.push({ field, add, remove });
        // 按集合交并比计分，已改革的第三理念只降低部分相似度。
        score += weight * (target.length - add.length) / (target.length + remove.length);
      }
      if (score > 0) result.push({ ...book, score: Math.round(score), differences });
    }
    return result.sort((a, b) => b.score - a.score);
  }

  // 供内容验收调用，完整检查需要 M1 规则、组件和科技数据。运行时检索不加载 DB。
  function validateContentIntegrity(playbooks, evidence, db, manifest) {
    const errors = [];
    const check = (ok, path) => { if (!ok) errors.push(path); };
    const fields = (obj, path, names) => {
      for (const name of names) check(nonempty(obj?.[name]), path + "." + name);
    };
    function items(value, path, min = 1, max = Infinity) {
      check(Array.isArray(value) && value.length >= min && value.length <= max, path + " 数量");
      return array(value);
    }
    function texts(value, path, min, max) {
      const rows = items(value, path, min, max);
      check(rows.every(nonempty) && new Set(rows).size === rows.length, path + " 空值或重复");
      return rows;
    }
    function records(value, path, min, max) {
      const rows = items(value, path, min, max);
      check(rows.every(isObject), path + " 类型");
      return rows.filter(isObject);
    }
    function collection(doc, key) {
      check(doc?.schemaVersion === 1, key + ".schemaVersion");
      check(nonempty(doc?.targetGameVersion) && doc.targetGameVersion === manifest?.version, key + ".targetGameVersion");
      const rows = records(doc?.[key], key);
      texts(rows.map(row => row.id), key + ".id");
      return rows;
    }
    function ratings(obj, path, comments) {
      for (const track of tracks) {
        const item = obj?.[track];
        const rating = comments ? item?.rating : item;
        check(["S", "A", "B", "C", "D", "适用", "谨慎", "不适用"].includes(rating), path + ".tracks." + track);
        if (comments) check(nonempty(item?.comment), path + ".tracks." + track + ".comment");
      }
    }

    // 按域建索引，避免同名的舰体、组件或政策选项相互代替。
    const domains = {};
    function index(name, rows) {
      domains[name] = new Map(array(rows).map(row => [row.id, row]));
    }
    for (const key of ["species_classes", "species_traits", "origins", "authorities", "ethics", "civics",
      "traditions", "ascension_perks", "technologies", "policies", "tenets", "component_sets"]) index(key, db?.[key]);
    index("hulls", db?.ships?.hulls);
    index("weapons", db?.ships?.weapons);
    domains.ships = new Map([...domains.hulls, ...domains.weapons]);
    const rules = db?.gameplay_defines;
    const ruleIds = new Set();
    for (const section of ["market", "combat", "empire_size"]) {
      for (const key of Object.keys(rules?.[section]?.defines || {})) ruleIds.add(section + "." + key);
    }
    for (const key of Object.keys(rules?.market?.resources || {})) ruleIds.add("market." + key);
    for (const item of Object.values(rules?.shortages?.resources || {})) ruleIds.add("shortages." + item.id);
    for (const key of Object.keys(rules?.ship_behaviors?.behaviors || {})) ruleIds.add("ship_behaviors." + key);
    domains.gameplay_defines = ruleIds;

    function ref(domain, id, path) {
      const row = domains[domain].get(id);
      check(!!row, path + " 未知 " + domain + ":" + id);
      return row;
    }
    function refs(domain, ids, path, min, max) {
      return texts(ids, path, min, max).map(id => ref(domain, id, path)).filter(Boolean);
    }
    function policies(map, path) {
      check(isObject(map) && Object.keys(map).length > 0, path + ".policies");
      for (const [category, id] of Object.entries(map || {})) {
        const cat = ref("policies", category, path);
        check(cat?.options.some(option => option.id === id), path + " " + category + ":" + id);
      }
    }

    const entries = collection(evidence, "entries");
    const books = collection(playbooks, "playbooks");
    check(manifest?.algorithm === "sha256" && nonempty(manifest?.rawVersion), "manifest.algorithm/version");
    check(evidence?.generatedFromManifestVersion === manifest?.version, "generatedFromManifestVersion");
    fields(evidence?.tiers, "tiers", tiers);
    const evidenceIds = new Set(entries.map(e => e.id));
    for (const e of entries) {
      const p = "entries." + e.id;
      fields(e, p, ["claim", "rationale", "version"]);
      check(e.version === manifest?.rawVersion, p + ".version");
      check(tiers.includes(e.evidenceTier), p + ".evidenceTier");
      const allowed = own(subjects, e.subjectType) ? subjects[e.subjectType] : [];
      check(allowed.length, p + ".subjectType");
      for (const g of texts(e.groups, p + ".groups")) check(groups.includes(g), p + ".groups." + g);
      ratings(e.tracks, p, true);
      texts(e.conditions, p + ".conditions");
      texts(e.counterExamples, p + ".counterExamples");
      const sources = records(e.sources, p + ".sources");
      for (const s of sources) {
        fields(s, p + ".sources", ["type", "label", "ref", "note"]);
        check(["source", "model", "measurement", "community"].includes(s.type), p + ".sources.type");
        if (s.type === "source") check(/^common\/.+\.txt$/.test(s.ref), p + ".sources.ref");
        if (s.type === "community") check(/^https:\/\/[^/]+\/.+/.test(s.ref), p + ".sources.ref");
      }
      const required = { L1: "source", L2: "measurement", L3: "community", L4: "source" }[e.evidenceTier];
      check(sources.some(s => s.type === required), p + " 缺少分级出处");
      const watched = e.watchedFingerprints;
      check(isObject(watched) && Object.keys(watched).length, p + ".watchedFingerprints");
      for (const id of texts(e.subjectIds, p + ".subjectIds")) {
        check(allowed.some(d => domains[d].has(id) && own(watched || {}, d + ":" + id)), p + ".subjectIds." + id);
      }
      for (const [key, hash] of Object.entries(watched || {})) {
        const [domain, id] = key.split(":");
        check(key === domain + ":" + id && own(domains, domain) && domains[domain].has(id)
          && sha(hash) && fingerprint(manifest, key) === hash, p + ".watchedFingerprints." + key);
      }
    }

    function opening(t, group, path) {
      check(t.year === 2200, path + ".year");
      const species = ref("species_classes", t.speciesClass, path);
      const climate = ref("species_traits", t.habitability, path);
      check(t.species === species?.archetype && climate?.is_habitability &&
        climate.allowed_archetypes.includes(t.species), path + ".species/habitability");
      const authority = ref("authorities", t.authority, path);
      check(groupOf(t) === group, path + ".group");
      ref("origins", t.origin, path);
      refs("civics", t.civics, path + ".civics", 2, 2);
      const ethics = refs("ethics", t.ethics, path + ".ethics");
      check(ethics.reduce((sum, x) => sum + x.cost, 0) === 3 && !ethics.some(x => x.is_absolute) &&
        new Set(ethics.map(x => x.category)).size === ethics.length &&
        ethics.some(x => x.is_gestalt) === authority?.is_gestalt, path + ".ethics 预算或政体冲突");
      const traits = refs("species_traits", t.traits, path + ".traits", 1, species?.max_traits);
      check(traits.reduce((sum, x) => sum + x.cost, 0) <= species?.trait_points, path + ".traits 点数超支");
      for (const tr of traits) {
        check(!tr.is_habitability && !tr.is_innate &&
          (!tr.allowed_archetypes?.length || tr.allowed_archetypes.includes(t.species)) &&
          !tr.opposites?.some(id => t.traits.includes(id)), path + ".traits." + tr.id);
      }
      for (const category of [t.shipCategory, t.yardCategory]) {
        check(array(db?.ships?.hulls).some(h => h.shipCategory === category), path + " 舰种 " + category);
      }
      policies(t.policies, path);
    }

    for (const b of books) {
      const p = "playbooks." + b.id;
      fields(b, p, ["name", "archetype", "summary"]);
      check(groups.includes(b.group), p + ".group");
      ratings(b.tracks, p, false);
      for (const k of ["apm", "rng"]) check(["低", "中", "高"].includes(b[k]), p + "." + k);
      texts(b.requiredDlcs, p + ".requiredDlcs");
      for (const id of texts(b.evidenceIds, p + ".evidenceIds")) check(evidenceIds.has(id), p + ".evidenceIds." + id);
      const { T0, T1, T2, T3 } = b.timeline || {};
      if (![T0, T1, T2, T3].every(isObject)) {
        errors.push(p + ".timeline 缺少 T0 至 T3");
        continue;
      }
      opening(T0, b.group, p + ".T0");
      check(T1.years === "2215-2225" && T2.years === "2230-2250" && T3.years === "2280+", p + ".timeline.years");
      fields(T1, p + ".T1", ["action"]);
      ref("civics", T1.addCivic, p + ".T1");
      check(!array(T0.civics).includes(T1.addCivic), p + ".T1.addCivic 重复");
      const unlock = ref("technologies", T1.requiresTech, p + ".T1");
      check(unlock?.modifiers?.country_government_civic_points_add > 0, p + ".T1.requiresTech");
      policies(T1.policies, p + ".T1");
      if (own(T1, "tenets")) refs("tenets", T1.tenets, p + ".T1.tenets");

      fields(T2, p + ".T2", ["targetYears", "action"]);
      const [first, last] = String(T2.targetYears).split("-").map(Number);
      check(/^22\d\d-22\d\d$/.test(T2.targetYears) && first >= 2230 && first <= last && last <= 2250, p + ".T2.targetYears");
      const trees = records(T2.traditions, p + ".T2.traditions", 3, 3);
      refs("traditions", trees.map(t => t.id), p + ".T2.traditions", 3, 3);
      for (const tree of trees) check(["opener", "complete"].includes(tree.mode), p + ".T2.mode");
      check(ref("traditions", T2.ascensionTradition, p + ".T2")?.is_ascension_tree, p + ".T2.ascensionTradition");
      refs("technologies", T2.technologies, p + ".T2.technologies");
      const perks = refs("ascension_perks", T2.ascensionPerks, p + ".T2.ascensionPerks", 3, 3);
      perks.forEach((ap, i) => check((ap.required_prev_perks || 0) <= i ||
        ap.exempt_origins?.includes(T0.origin), p + ".T2 飞升槽 " + ap.id));

      fields(T3, p + ".T3", ["fleet"]);
      const hull = ref("hulls", T3.hullId, p + ".T3");
      const weapon = ref("weapons", T3.weaponId, p + ".T3");
      refs("technologies", T3.technologies, p + ".T3.technologies");
      if (hull && weapon) {
        check(hull.shipCategory === T0.yardCategory && hull.weaponSizes.includes(weapon.size)
          && (!weapon.requiresSpaceFauna || hull.shipCategory === "space_fauna")
          && (!weapon.requiresBioShips || hull.shipCategory === "bio_ship")
          && (!weapon.requiresDefaultShips || hull.shipCategory === "default")
          && (!weapon.bioHullPrefix || hull.id.startsWith(weapon.bioHullPrefix))
          && !weapon.excludedBioHulls?.some(prefix => hull.id.startsWith(prefix)), p + ".T3 舰体和武器不兼容");
        for (const tech of [...hull.prerequisites, ...weapon.prerequisites]) {
          check(array(T3.technologies).includes(tech), p + ".T3 缺少前置 " + tech);
        }
      }

      records(b.day1Checklist, p + ".day1Checklist", 4).forEach((step, i) => {
        check(step.step === i + 1, p + ".day1Checklist.step");
        fields(step, p + ".day1Checklist", ["action", "why"]);
      });
      const windows = ["2200-2210", "2210-2225", "2225-2245", "2245+"];
      records(b.milestones, p + ".milestones", 4, 4).forEach((m, i) => {
        check(m.years === windows[i] && nonempty(m.goal), p + ".milestones." + windows[i]);
      });
      for (const branch of records(b.branches, p + ".branches", 3)) {
        fields(branch, p + ".branches", ["trigger", "signal", "tradeOff"]);
        texts(branch.immediateActions, p + ".immediateActions");
        const patch = branch.pivotTimelinePatch;
        check(["T1", "T2", "T3"].includes(patch?.stage) && nonempty(patch?.priority), p + ".pivotTimelinePatch");
        if (isObject(patch)) {
          check(Object.keys(patch).every(k => ["stage", "priority", "policies", "technologies"].includes(k)), p + ".pivotTimelinePatch 字段");
          if (own(patch, "policies")) policies(patch.policies, p + ".pivotTimelinePatch");
          if (own(patch, "technologies")) refs("technologies", patch.technologies, p + ".pivotTimelinePatch");
        }
      }
      for (const pit of records(b.pitfalls, p + ".pitfalls", 2)) fields(pit, p + ".pitfalls", ["signal", "stopLoss"]);
      for (const v of records(b.variants, p + ".variants")) {
        fields(v, p + ".variants", ["when", "action"]);
        check(isObject(v.replace) && Object.keys(v.replace).length && Object.keys(v.replace).every(k => own(T0, k)),
          p + ".variants.replace");
        opening({ ...T0, ...v.replace }, b.group, p + ".variants");
      }
    }
    return { ok: errors.length === 0, errors };
  }

  const api = { validateContentIntegrity, auditEvidenceFreshness, getEvidenceForBuild, matchPlaybooksForBuild };
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StellarisPlaybook = api;
})(typeof window === "object" ? window : null);
