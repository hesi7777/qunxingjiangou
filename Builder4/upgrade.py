"""为原站创建独立、可重复生成的本地预览副本。仅写入本工具的 output 目录。"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import functools
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import webbrowser

from audit import audit, diff, fingerprint, fresh, read_data, save_report

HERE = Path(__file__).resolve().parent
# 上一轮本机记录的前缀只用于提示基线差异。实际构建还会检测所需接口。
KNOWN = {"index.html": "ecd9801e46bd","app.js":"4e56dc48cfe0","style.css":"788c0e4796da"}
API = ("createDefaultState","getWeaponDps","getCurrentHull","getWeaponPool",
       "getCurrentWeapon","getAllSpeciesTraitIds","getCodexDataset","ensureData",
       "syncEnvInputs","renderSimulator","renderShipyard","switchStep","activateView",
       "checkItemValidity","checkTraitValidity","checkTraditionValidity","checkPerkValidity",
       "isGoodModifier","getTraditionEffectiveMods","formatModifierValue","modLabel")
MARK = '<main class="container">'
ICON = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="512" height="512">
<rect width="128" height="128" fill="#0c1c2b" rx="26"/><circle cx="64" cy="64" r="39" stroke="#a6cfe0" stroke-width="3" fill="none"/>
<ellipse cx="64" cy="64" rx="56" ry="17" transform="rotate(-35 64 64)" fill="none" stroke="#44cfdb" stroke-width="4"/>
<path d="M64 21 72 56 106 64 72 72 64 107 56 72 22 64 56 56Z" fill="#63f2cb"/></svg>"""


def write(path: Path, content):
    path.write_text(content, encoding="utf-8", newline="\n")


def dump(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",",":"), allow_nan=False)


def baseline(src):
    html=(src/"index.html").read_text(encoding="utf-8-sig")
    app=(src/"app.js").read_text(encoding="utf-8-sig")
    missing=[name for name in API if not re.search(r"\bfunction\s+"+name+r"\s*\(", app)
             and not re.search(r"\b(?:const|let)\s+"+name+r"\s*=",app)]
    for var in ("CODEX_CATEGORIES","BUILD_TEMPLATES","ENEMY_PROFILES","DB","STATE"):
        if not re.search(r"\b(?:const|let)\s+"+var+r"\s*=",app):
            missing.append(var)
    if missing:
        raise ValueError("原版接口不匹配，未生成预览。缺少 "+", ".join(missing))
    if (html.count(MARK)!=1 or html.count("</head>")!=1 or
        html.count("</body>")!=1 or 'id="builder4"' in html or
        not re.search(r'<script[^>]+src="\./app\.js[^"]*"[^>]*defer[^>]*>',html)):
        raise ValueError("页面结构与 20261226d 不匹配，请使用原项目，不要重复叠加。")
    return html, [f for f,digest in KNOWN.items() if not fingerprint(src/f).startswith(digest)]


def build(project: Path, target: Path, *, extract=False, game=None):
    src=project/"web"
    if not (src/"index.html").is_file():
        raise ValueError("找不到 web/index.html。请将 Builder4 放到原项目根目录，与 web 平级。")
    html, changed_source=baseline(src)
    base=read_data(src/"data")
    data=fresh(project,game) if extract else base
    report=audit(data)
    report["baseline_drift"]=changed_source
    if changed_source:
        report["notes"].append("与上次记录的 20261226d 文件指纹不同，需复核 "+", ".join(changed_source))
    delta=diff(base,data) if extract else None
    target=target.resolve()
    if target==src.resolve() or src.resolve() in target.parents:
        raise ValueError("预览目录不能位于原 web 目录内")
    if target.exists():
        raise ValueError("目标目录已存在，拒绝覆盖")
    save_report(target/"reports",report,delta)
    if report["errors"]:
        raise ValueError(f"数据检查发现错误，见 {target/'reports'}")
    # 只复制原站的网页入口和数据，不复制凭据、游戏目录或其他本机配置。
    web=target/"web"
    (web/"data").mkdir(parents=True)
    modules = [f for f in ("conditions.js", "strength.js") if f'src="./{f}?' in html]
    for name in ("app.js", "style.css", *modules):
        shutil.copyfile(src/name,web/name)
    for k,v in data.items():
        if not re.fullmatch(r"[a-zA-Z0-9_]+",k):
            raise ValueError("数据文件名异常 "+k)
        if extract:
            write(web/"data"/(k+".json"),dump(v))
        else:
            shutil.copyfile(src/"data"/(k+".json"),web/"data"/(k+".json"))
    changes={}
    if delta:
        for item in delta["entries"]:
            if item["kind"]=="改动":
                changes.setdefault(item["table"],[]).append(item["id"])
    # 同版本重新提取只变时间戳时，继续识别为相同数据。
    signature=hashlib.sha256()
    for name in sorted(data):
        value=data[name]
        if name=="meta": value={k:v for k,v in value.items() if k not in ("extractedAt","extractSeconds")}
        signature.update(dump([name,value]).encode())
    payload={"dataset":signature.hexdigest(),"audit": report,"changed": changes,"original": base["meta"]["version"]}
    write(web/"b4-info.js","window.Builder4Data = "+dump(payload)+";\n")
    for file in ("plus.css","core.js","panel.js"):
        shutil.copyfile(HERE/"extension"/file, web/("b4-"+file))
    write(web/"b4-icon.svg",ICON)
    write(web/"b4.webmanifest",dump({"name":"云群星构筑器 · 预览","short_name":"云群星",
        "display":"standalone","start_url":"./","scope":"./","lang":"zh-CN",
        "theme_color":"#0c1c2b","background_color":"#0c1c2b",
        "icons":[{"src":"./b4-icon.svg","type":"image/svg+xml","sizes":"any"}]}))
    stamp=fingerprint(web/"b4-plus.css")[:10]
    if extract:
        html=re.sub(r'window\.__assetVer\s*=\s*"[^"]+"', 'window.__assetVer = "'+payload["dataset"][:12]+'"',html)
    html=html.replace("</head>",f'<link rel="stylesheet" href="./b4-plus.css?v={stamp}"/>\n<link rel="manifest" href="./b4.webmanifest"/>\n</head>')
    html=html.replace(MARK,MARK+'\n<section id="builder4" aria-label="构筑工作栏"></section>')
    scripts="".join(f'<script defer src="./{f}?v={fingerprint(web/f)[:10]}"></script>\n' for f in ["b4-info.js","b4-core.js","b4-panel.js"])
    html=html.replace("</body>",scripts+"</body>")
    write(web/"index.html",html)
    assets={f.relative_to(web).as_posix():fingerprint(f) for f in sorted(web.rglob("*")) if f.is_file()}
    sw=(HERE/"extension"/"offline.js").read_text(encoding="utf-8")
    version=hashlib.sha256((dump(assets)+sw).encode()).hexdigest()[:18]
    write(web/"b4-sw.js",f'const VERSION="{version}",FILES={dump(sorted(assets))};\n'+sw)
    write(target/"reports"/"hashes.json",dump({**assets,"b4-sw.js":fingerprint(web/"b4-sw.js")}))
    return web


def verify(project,web):
    if not shutil.which("node"):
        raise ValueError("需要 Node 运行测试。检查 Node 是否已加入 PATH。")
    for f in web.glob("*.js"):
        subprocess.run(["node","--check",str(f)],check=True)
    subprocess.run(["node",str(HERE/"tests"/"core.cjs")],check=True)
    tests=web.parent/"tests"
    tests.mkdir()
    for f in ("regression.cjs","layout.cjs"):
        if (project/"tests"/f).is_file():
            shutil.copyfile(project/"tests"/f,tests/f)
        else:
            print(f"原项目未提供 {f}，未执行相应回归。")
    if (tests/"regression.cjs").is_file():
        subprocess.run(["node","tests/regression.cjs"],cwd=web.parent,check=True)
    if sys.platform=="win32" and (tests/"layout.cjs").is_file():
        subprocess.run(["node","tests/layout.cjs"],cwd=web.parent,check=True)


def preview(folder,port):
    # 固定回环端口让同一浏览器在多次重启后仍能读取本地存档。
    class Handler(SimpleHTTPRequestHandler):
        def end_headers(self):
            self.send_header("Cache-Control","no-cache")
            super().end_headers()
    with ThreadingHTTPServer(("127.0.0.1",port),functools.partial(Handler,directory=str(folder))) as server:
        url=f"http://127.0.0.1:{server.server_port}/"
        print("预览服务 "+url+"  关闭窗口结束服务。")
        webbrowser.open(url)
        server.serve_forever()


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("project",nargs="?",type=Path,default=HERE.parent)
    p.add_argument("--extract",action="store_true",help="在临时副本中重新提取数据，仅用于新版预览")
    p.add_argument("--game",type=Path)
    p.add_argument("--preview",action="store_true",help="成功后在本机浏览器预览")
    p.add_argument("--port",type=int,default=18765)
    args=p.parse_args()
    project=args.project.resolve()
    output=HERE/"output"/dt.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    web=build(project,output,extract=args.extract,game=args.game)
    verify(project,web)
    print("预览输出 "+str(web))
    if args.preview:
        preview(web,args.port)


if __name__=="__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        sys.exit("未完成预览，原站保持不变。"+str(exc))
    except KeyboardInterrupt:
        pass
