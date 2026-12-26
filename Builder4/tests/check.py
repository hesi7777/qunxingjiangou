"""临时合成数据只用于接口测试，不会混入原游戏数据或预览输出。"""
import functools
import json
from pathlib import Path
import sys
import tempfile
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import audit
import upgrade

APP = """
const STATE=createDefaultState();
const DB=FIXTURE;
const ENEMY_PROFILES=[{name:"测试目标",id:"demo"}];
const CODEX_CATEGORIES=[{id:"technologies",label:"科技"},{id:"civics",label:"理念"}];
const BUILD_TEMPLATES=[{name:"测试模板",state:{origin:"o",authority:"a"}}];
function createDefaultState(){return {traits:[],speciesClass:"sc",origin:"o",authority:"a",ethics:[],tenets:[],resolutions:[],
  traditions:[],ascensionPerks:[],civics:[],policies:{},env:{memorialLevel:0},councilorLevel:10,tenetTier:1,
  activeView:"setup",hullId:"h",weaponId:"w",weaponFamily:"test",shipTouched:false,enemyProfile:"demo",secondary:{traits:[]}};}
function getWeaponDps(w){return w.dps}
function getCurrentHull(){return DB.ships.hulls[0]}
function getWeaponPool(){return DB.ships.weapons}
function getCurrentWeapon(){return DB.ships.weapons[0]}
function getAllSpeciesTraitIds(ctx){return ctx.traits}
function getCodexDataset(key){return DB[key]}
async function ensureData(){return true}
function syncEnvInputs(){}
function renderSimulator(){document.querySelector("#selectedChips").textContent="已选测试理念 "+STATE.civics.length;}
function renderShipyard(){}
function switchStep(step){document.querySelector("#status").textContent=step}
function activateView(view){STATE.activeView=view}
function checkItemValidity(){return {ok:true}}
const checkTraitValidity=checkItemValidity; const checkTraditionValidity=checkItemValidity; const checkPerkValidity=checkItemValidity;
function isGoodModifier(k,v){return v>0}
function getTraditionEffectiveMods(t){return t.total_modifiers||{}}
function formatModifierValue(k,v){return String(v)}
function modLabel(k){return k==="tech_test"?"科研测试":k}
document.querySelector("#pick").onclick=()=>{STATE.civics=STATE.civics.length?[]:["c"];renderSimulator()};
renderSimulator();
"""
HTML="""<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>构筑器接口测试</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="./style.css"></head><body><main class="container">
<div id="selectedChips"></div><button id="pick" type="button">切换测试理念</button>
<div id="view-setup"><section><h1>接口测试样本</h1><p id="status">此页仅用于验证扩展，不含游戏数据。</p>
<div id="buildStatusBadge">测试</div><div id="strengthDiagnosis">RADAR</div></section><aside class="setup-tools"></aside></div>
</main><script src="./app.js?v=fixture" defer></script></body></html>"""
CSS="""body{padding:20px;background:#08111f;color:#e2f3ff;font-family:system-ui}
.container{max-width:1160px;margin:auto} #view-setup{display:grid;grid-template-columns:1fr minmax(260px,350px)}
#selectedChips{margin:12px}button{padding:8px}
@media(max-width:720px){#view-setup{display:block}body{padding:5px}}"""


def sample():
    data = {
        "technologies":[{"id":"pre","name":"光学试验","prerequisites":[]},
              {"id":"t","name":"波谱测试","prerequisites":["pre"],"desc":"示例科技说明"}],
        "origins":[{"id":"o","name":"测试起源"}],"authorities":[{"id":"a","name":"测试政体"}],
        "civics":[{"id":"c","name":"测试理念","modifiers":{"tech_test":1}}],
        "species_classes":[{"id":"sc","name":"测试物种"}],"traditions":[],"ascension_perks":[],"species_traits":[],
        "councilors":{"c1":{"name":"测试职位"}},
        "ships":{"hulls":[{"id":"h","name":"测试舰体"}],"weapons":[{"id":"w","name":"测试武器","family":"test","dps":2,"size":"S"}]}
    }
    data["meta"]={"version":"接口样本 v1","counts":{k:len(v) for k,v in audit.tables(data)}}
    return data


def fixture(path):
    src=path/"web"
    (src/"data").mkdir(parents=True)
    data=sample()
    for k,v in data.items():
        upgrade.write(src/"data"/(k+".json"),upgrade.dump(v))
    radar="".join(f'<p class="diagnosis-row"><b class="diag-name">{k}</b><span class="diag-score">{v}</span></p>'
                  for k,v in zip(["机制","产出","军事","成型"],"SABC"))
    upgrade.write(src/"index.html",HTML.replace("RADAR",radar))
    upgrade.write(src/"app.js",APP.replace("FIXTURE",upgrade.dump(data)))
    upgrade.write(src/"style.css",CSS)


class Checks(unittest.TestCase):
    def test_data(self):
        data=sample()
        self.assertEqual(audit.audit(data)["errors"],[])
        data["civics"].append(data["civics"][0])
        data["meta"]["counts"]["technologies"]=3
        info=audit.audit(data)
        self.assertEqual(len(info["errors"]),2)
        self.assertTrue(info["notes"])

    def test_delta(self):
        before=sample()
        after=sample()
        after["meta"]["extractedAt"]="test"
        self.assertFalse(audit.diff(before,after)["entries"])
        after["civics"][0]["modifiers"]["tech_test"]=3
        after["ships"]["weapons"].clear()
        after["councilors"]["new"]={"name":"新职位"}
        delta=audit.diff(before,after)
        self.assertEqual(delta["counts"],{"改动":1,"移除":1,"新增":1})
        self.assertEqual(delta["entries"][0]["fields"],["modifiers"])

    def test_build(self):
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)
            fixture(path)
            (path/"web"/"private.txt").write_text("omit",encoding="utf-8")
            old={f:audit.fingerprint(f) for f in (path/"web").rglob("*") if f.is_file()}
            dest=upgrade.build(path,path/"out")
            upgrade.verify(path,dest)
            import subprocess
            subprocess.run(["node",str(Path(__file__).with_name("panel.cjs")),str(dest)],check=True)
            subprocess.run(["node",str(Path(__file__).with_name("offline.cjs")),str(dest)],check=True)
            self.assertEqual(old,{f:audit.fingerprint(f) for f in old})
            self.assertFalse((dest/"private.txt").exists())
            self.assertIn("b4-panel.js",(dest/"index.html").read_text(encoding="utf-8"))
            self.assertIn("data/ships.json",(dest/"b4-sw.js").read_text(encoding="utf-8"))
            with self.assertRaises(ValueError):
                upgrade.build(path,path/"out")
            with self.assertRaises(ValueError):
                upgrade.build(path,path/"web"/"test")

    def test_extract(self):
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)
            fixture(path)
            (path/"parser").mkdir()
            newer=sample()
            newer["meta"]["version"]="接口样本 v2"
            newer["civics"][0]["name"]="新理念"
            upgrade.write(path/"parser"/"extract_stellaris.py",f"""from pathlib import Path
import json
d=Path(__file__).resolve().parent.parent/"web"/"data"
d.mkdir(parents=True)
for k,v in {newer!r}.items():
    (d/(k+".json")).write_text(json.dumps(v),encoding="utf-8")
""")
            dest=upgrade.build(path,path/"out",extract=True)
            self.assertEqual(audit.read_data(dest/"data"),newer)
            self.assertEqual(audit.read_data(path/"web"/"data"),sample())
            self.assertTrue((path/"out"/"reports"/"diff.json").exists())


if __name__=="__main__":
    if "--sample" in sys.argv:
        from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            fixture(root)
            site=upgrade.build(root,root/"out")
            print("仅含测试样本 http://127.0.0.1:18947/",flush=True)
            ThreadingHTTPServer(("127.0.0.1",18947),functools.partial(SimpleHTTPRequestHandler,directory=str(site))).serve_forever()
    else:
        unittest.main()
