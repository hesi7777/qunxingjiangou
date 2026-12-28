"use strict";
// node tests/m4.cjs — 只读运行，内容验收无需网络或游戏安装目录。
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = name => fs.readFileSync(path.join(__dirname, "../web", name), "utf8");
const json = name => JSON.parse(read(name + ".json"));
const api = require("../web/engine/playbook.js");
const catalogue = json("content/playbooks");
const evidence = json("content/meta_evidence");
const manifest = json("data/source_manifest");
const db = {};
for (const domain of ["origins", "civics", "species_classes", "species_traits", "ethics", "authorities",
  "policies", "tenets", "traditions", "ascension_perks", "technologies", "ships", "component_sets", "gameplay_defines"]) {
  db[domain] = json("data/" + domain);
}
const { entries } = evidence;
const { playbooks } = catalogue;
const groups = new Set(["organic", "megacorp", "individual_machine", "machine_intelligence", "hive_mind"]);
const tracks = new Set(["rush", "mp30", "crisis25x", "beginner"]);
assert.equal(evidence.targetGameVersion, "Corona Borealis v4.6.2 (9281)");
assert.equal(evidence.generatedFromManifestVersion, manifest.version);
assert.ok(entries.length >= 35);
assert.deepEqual(new Set(entries.map(e => e.evidenceTier)), new Set(["L1", "L2", "L3", "L4"]));
assert.deepEqual(new Set(entries.flatMap(e => e.groups)), groups);
const watched = new Set();
for (const e of entries) {
  assert.deepEqual(new Set(Object.keys(e.tracks)), tracks);
  assert.equal(e.version, "v4.6.2");
  assert.ok(e.claim.trim() && e.rationale.trim() && e.sources.length && e.conditions.length && e.counterExamples.length, e.id);
  for (const source of e.sources) {
    if (["measurement", "model"].includes(source.type)) {
      assert.ok(fs.statSync(path.join(__dirname, "..", source.ref)).isFile(), source.ref);
    }
    if (source.type === "community") {
      assert.equal(new URL(source.ref).protocol, "https:");
      assert.match(source.label, /Reddit r\/Stellaris · u\/\w+/);
    }
  }
  assert.ok(Object.keys(e.watchedFingerprints).length);
  for (const [key, value] of Object.entries(e.watchedFingerprints)) {
    watched.add(key);
    const [domain, id] = key.split(":");
    assert.match(value, /^[0-9a-f]{64}$/);
    assert.equal(manifest.domains[domain].fingerprints[id], value, e.id + " " + key);
  }
}
assert.ok(playbooks.length >= 8);
assert.deepEqual(new Set(playbooks.map(b => b.group)), groups);
const validate = (books = catalogue, ev = evidence, data = db, m = manifest) =>
  api.validateContentIntegrity(books, ev, data, m);
assert.deepEqual(validate(), { ok: true, errors: [] });

// 与现有三态求值器交叉验证主开局、替代开局与成型路线。未知的事件标记不判为冲突。
const game = vm.createContext({ db });
game.window = game;
for (const name of ["conditions.js", "campaign.js", "app.js"]) {
  const source = read(name);
  vm.runInContext(name === "app.js" ? source.split("\ninit().catch(")[0] : source, game, { filename: name });
}
vm.runInContext("Object.assign(DB, db)", game);
function legal(ctx) {
  const find = (domain, id) => db[domain].find(x => x.id === id);
  const noConflict = (item, result) => assert.equal(result.reasons.length, 0, item + " " + result.reasons.join(", "));
  for (const [domain, ids] of [["authorities", [ctx.authority]], ["origins", [ctx.origin]], ["civics", ctx.civics]]) {
    for (const id of ids) noConflict(id, game.checkItemValidity(find(domain, id), ctx));
  }
  const budget = game.computeTraitBudget(ctx);
  assert.ok(budget.remainingPoints >= 0 && budget.usedPicks <= budget.maxPicks);
  for (const id of ctx.traits) noConflict(id, game.checkTraitValidity(find("species_traits", id), ctx));
  for (const [key, id] of Object.entries(ctx.policies)) {
    const cat = find("policies", key);
    noConflict(id, game.checkPolicyValidity(cat.options.find(x => x.id === id), cat, ctx));
  }
  for (const id of ctx.traditions) noConflict(id, game.checkTraditionValidity(find("traditions", id), ctx));
  ctx.ascensionPerks.forEach((id, i) => noConflict(id, game.checkPerkValidity(find("ascension_perks", id), ctx, i)));
}
for (const book of playbooks) {
  const { T0, T1, T2, T3 } = book.timeline;
  assert.ok(T0 && T1 && T2 && T3 && T0.civics.length === 2, book.id);
  assert.deepEqual(new Set(Object.keys(book.tracks)), tracks);
  assert.ok(book.day1Checklist.length >= 4 && book.milestones.length === 4 && book.branches.length >= 3);
  assert.ok(book.pitfalls.length >= 2 && book.variants.length && book.evidenceIds.length);
  const base = { ...T0, traditions: [], ascensionPerks: [], tenets: [] };
  legal(base);
  for (const v of book.variants) legal({ ...base, ...v.replace });
  legal({ ...base, thirdSlot: true, civics: [...T0.civics, T1.addCivic], tenets: T1.tenets || [],
    policies: { ...T0.policies, ...T1.policies }, ascensionPerks: T2.ascensionPerks,
    traditions: [...new Set([...T2.traditions.map(t => t.id), T2.ascensionTradition])] });

  const [best] = api.matchPlaybooksForBuild(Object.freeze({ ...T0, civics: [...T0.civics].reverse() }), catalogue);
  assert.equal(best.id, book.id);
  assert.equal(best.score, 100);
  assert.deepEqual(best.differences, []);
  assert.deepEqual(best.day1Checklist, book.day1Checklist);
  assert.deepEqual(best.branches, book.branches);
}

// 反例须穿过与正常数据相同的入口，不能只相信指纹表或只查字段是否存在。
for (const mutate of [
  b => { b.evidenceIds[0] = "missing"; },
  b => { b.timeline.T0.authority = "missing"; },
  b => { b.timeline.T0.origin = "missing"; },
  b => { b.timeline.T0.ethics[0] = "missing"; },
  b => { b.timeline.T0.civics[1] = b.timeline.T0.civics[0]; },
  b => { b.timeline.T0.policies.economic_policy = "trade_policy_default"; },
  b => { b.timeline.T1.addCivic = "missing"; },
  b => { b.timeline.T2.traditions[0].id = "missing"; },
  b => { b.timeline.T2.ascensionPerks[2] = "missing"; },
  b => { b.timeline.T2.technologies[0] = "missing"; },
  b => { b.timeline.T3.hullId = "missing"; },
  b => { b.timeline.T3.weaponId = "ARC_EMITTER_2"; }, // 真实 X 槽武器不能装巡洋舰
  b => { b.branches[0].pivotTimelinePatch.technologies = ["missing"]; },
  b => { b.variants[0].replace.traits = ["missing"]; },
  b => { b.day1Checklist[0].why = " "; },
  b => { b.branches.pop(); },
  b => { b.timeline.T2 = null; },
]) {
  const broken = structuredClone(catalogue);
  mutate(broken.playbooks[0]);
  assert.equal(validate(broken).ok, false, String(mutate));
}
for (const change of [{ claim: " " }, { rationale: "" }, { sources: [] }, { version: "v4.6.1" },
  { subjectIds: ["origin_default"] }, { tracks: {} }, { watchedFingerprints: {} }, { id: entries[1].id }]) {
  const broken = { ...evidence, entries: [{ ...entries[0], ...change }, ...entries.slice(1)] };
  assert.equal(validate(catalogue, broken).ok, false, JSON.stringify(change));
}
assert.equal(validate(catalogue, evidence, { ...db, origins: db.origins.filter(t => t.id !== "origin_clone_army") }).ok, false);

const fresh = api.auditEvidenceFreshness(evidence, manifest);
assert.equal(fresh.length, entries.length);
assert.ok(fresh.every(r => r.status === "fresh" && !r.changed.length && !r.missing.length && !r.versionChanged));
const patch = structuredClone(manifest);
patch.version = "test patch";
const changed = ["origins:origin_clone_army", "civics:civic_worker_coop"];
for (const key of changed) {
  const [domain, id] = key.split(":");
  patch.domains[domain].fingerprints[id] = "a".repeat(64);
}
for (const row of api.auditEvidenceFreshness(evidence, patch)) {
  const original = entries.find(e => e.id === row.id);
  const expected = changed.filter(key => key in original.watchedFingerprints);
  assert.equal(row.status, expected.length ? "stale" : "fresh", row.id);
  assert.deepEqual(row.changed, expected);
  assert.deepEqual(row.missing, []);
}
// 再移除实体，验证一条证据同时有变更和缺失时仍保留两份明细。
const removed = "civics:civic_catalytic_processing";
delete patch.domains.civics.fingerprints.civic_catalytic_processing;
const audit = api.auditEvidenceFreshness(evidence, patch);
for (const r of audit) {
  const watches = entries.find(e => e.id === r.id).watchedFingerprints;
  const missing = removed in watches ? [removed] : [];
  const stale = changed.filter(k => k in watches);
  assert.deepEqual(r.missing, missing, r.id);
  assert.deepEqual(r.changed, stale, r.id);
  assert.equal(r.status, missing.length ? "missing" : stale.length ? "stale" : "fresh", r.id);
  assert.equal(r.versionChanged, true);
}
for (const state of ["fresh", "stale", "missing"]) assert.ok(audit.some(r => r.status === state));
assert.equal(validate(catalogue, evidence, db, { ...patch, version: manifest.version }).ok, false);
assert.deepEqual(api.auditEvidenceFreshness(evidence, manifest), fresh);

for (const [origin, civic, expectedBook, expectedEvidence] of [
  ["origin_clone_army", "civic_catalytic_processing", "clone_catalytic_rush", "clone-grain"],
  ["origin_toxic_knights", "civic_technocracy", "toxic_knights_research", "knight-survey"],
  ["origin_arc_welders", "civic_machine_replication", "arc_machine_modularity", "arc-second"],
  ["origin_default", "civic_worker_coop", "worker_coop_trade", "coop-policy"],
]) {
  const ctx = Object.freeze({ origin, civics: Object.freeze([civic]) });
  const best = api.matchPlaybooksForBuild(ctx, catalogue)[0];
  assert.equal(best.id, expectedBook);
  assert.ok(best.score < 100 && best.differences.some(d => d.field === "civics" && d.add.length === 1));
  const hits = api.getEvidenceForBuild(ctx, evidence, patch);
  assert.equal(hits[0].id, expectedEvidence);
  for (const [i, hit] of hits.entries()) {
    assert.equal(hit.status, audit.find(a => a.id === hit.id).status);
    if (i) assert.ok(hits[i - 1].relevance > hit.relevance ||
      (hits[i - 1].relevance === hit.relevance && hits[i - 1].evidenceTier <= hit.evidenceTier));
  }
}
assert.deepEqual(api.getEvidenceForBuild({}, evidence, manifest), []);
assert.deepEqual(api.matchPlaybooksForBuild({}, catalogue), []);
for (const [ctx, id] of [
  [{ authority: "auth_machine_intelligence", civics: ["civic_machine_servitor"] }, "servitor-care"],
  [{ authority: "auth_machine_intelligence", civics: ["civic_machine_assimilator"] }, "assimilation"],
  [{ weaponId: "TORPEDO_3" }, "torpedo-size"],
  [{ ascensionPerks: ["ap_synthetic_age"] }, "synthetic-window"],
  [{ traditions: ["tradition_modularity"] }, "modular-metal"],
]) assert.equal(api.getEvidenceForBuild(ctx, evidence, manifest)[0].id, id);
for (const [bookId, tier] of [["clone_catalytic_rush", "L2"], ["worker_coop_trade", "L3"], ["arc_machine_modularity", "L4"]]) {
  const { T0 } = playbooks.find(book => book.id === bookId).timeline;
  const hits = api.getEvidenceForBuild(T0, evidence, manifest);
  assert.ok(hits.some(e => e.evidenceTier === tier) && hits.some(e => e.evidenceTier === "L1"));
}
const browser = { window: {} };
vm.runInNewContext(read("engine/playbook.js"), browser);
assert.deepEqual(Object.keys(browser.window.StellarisPlaybook), Object.keys(api));
assert.equal(browser.window.StellarisPlaybook.matchPlaybooksForBuild({ origin: "origin_arc_welders" }, catalogue)[0].id,
  "arc_machine_modularity");
console.log("PASS M4", entries.length, "条证据", watched.size, "个指纹", playbooks.length, "套攻略",
  playbooks.flatMap(b => b.branches).length, "条分支，真实数据校验、条件、检索与补丁审计通过");
