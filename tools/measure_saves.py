"""Read v4.6.2 text saves locally. Outputs contain game IDs and measurements only."""
import argparse
import csv
import hashlib
import io
import re
import stat
import time
import zipfile
from collections import Counter
from datetime import datetime
from pathlib import Path

VERSION = "Corona Borealis v4.6.2"
RESOURCES = "energy minerals food consumer_goods alloys trade unity influence".split()
SCIENCES = "physics society engineering".split()
IDS = re.compile(r'\n\t(\d+)=\n\t\{\n')


# The game's text writer formats a block's closing brace at the key's indentation.
# Only index the sections we actually sample. Never unpack the archive to disk.
def block(text, key, level=0):
    indent = "\t" * level
    start = "\n" + indent + key + "=\n" + indent + "{"
    i = text.find(start)
    if i < 0:
        return ""
    i += len(start)
    j = text.find("\n" + indent + "}", i)
    if j < 0:
        raise ValueError("unclosed block")
    return text[i:j]


def entries(text):
    for m in IDS.finditer(text):
        j = text.find("\n\t}", m.end() - 1)
        if j < 0:
            raise ValueError("unclosed record")
        yield m[1], text[m.end()-1:j]


def field(text, key, level=2, default=""):
    prefix = "\n" + "\t" * level + key + "="
    i = text.find(prefix)
    if i < 0:
        return default
    i += len(prefix)
    end = text.find("\n", i)
    return text[i:end if end >= 0 else None].strip(' \t"')


def tokens(text):
    return " ".join(re.findall(r'"([\w.-]+)"', text))


def amounts(text, level):
    values = Counter()
    for k, v in re.findall(r"\n" + "\t" * level + r"(\w+)=(-?\d+(?:\.\d+)?)", text):
        values[k] += float(v)
    return values


def add_budget(country, row):
    store = block(block(block(country, "modules", 2), "standard_economy_module", 3), "resources", 4)
    stock = amounts(store, 5)
    budget = block(country, "budget", 2)
    month = block(budget, "current_month", 3)
    balance = block(month, "balance", 4)
    trade = block(month, "trade_balance", 4)
    rates, market = amounts(balance, 6), amounts(trade, 6)
    for resource in RESOURCES:
        row["stock_" + resource] = stock[resource] if store else None
        row["net_" + resource] = round(rates[resource] + market[resource], 5) if balance else None
    tech = block(country, "tech_status", 2)
    row["technologies"] = len(re.findall(r'\n\t{3}technology="', tech))
    for area in SCIENCES:
        queue = block(tech, area + "_queue", 3)
        row[area] = round(rates[area + "_research"], 5) if balance else None
        row[area + "_queue"] = field(queue, "technology", 5)
        row[area + "_progress"] = field(queue, "progress", 5)
    for group, key in (("ships", "alloys"), ("ship_components", "alloys"),
                       ("planet_metallurgists", "alloys"), ("planet_metallurgists", "food"),
                       ("planet_artisans", "food"), ("planet_soldiers", "alloys")):
        row[group + "_" + key] = amounts(block(balance, group, 5), 6)[key] if balance else None
    row["research_jobs"] = round(sum(amounts(block(balance, k, 5), 6)[a + "_research"]
                                     for a, k in zip(SCIENCES, ("planet_physicists", "planet_biologists", "planet_engineers"))), 5) if balance else None


def player_detail(game, players, rows, ships):
    colonies = dict(entries(block(game, "colony")))
    jobs = dict(entries(block(game, "pop_jobs")))
    fleets = dict(entries(block(game, "fleet")))
    wanted = {}
    for cid, country in players.items():
        row = rows[cid]
        home = colonies.get(field(country, "capital"), "")
        row["capital_stability"] = field(home, "stability")
        assigned = Counter()
        for pid in block(country, "owned_planets", 2).split():
            for jid in block(colonies.get(pid, ""), "pop_jobs", 2).split():
                job = jobs.get(jid, "")
                assigned[field(job, "type")] += max(0, float(field(job, "workforce", default="0")))
        for name in ("foundry", "artisan", "physicist", "biologist", "engineer", "farmer", "soldier"):
            row["jobs_" + name] = assigned[name] if assigned else None
        manager = block(country, "fleets_manager", 2)
        n, power = 0, 0
        for fid in re.findall(r"\n\t+fleet=(\d+)", block(manager, "owned_fleets", 3)):
            fleet = fleets.get(fid, "")
            if field(fleet, "ship_class") != "shipclass_military":
                continue
            power += float(field(fleet, "military_power", default=0))
            for sid in block(fleet, "ships", 2).split():
                wanted[sid] = cid, fid
                n += 1
        row["military_ships"] = n if manager else None
        row["fleet_power"] = round(power, 5) if manager else None

    designs = dict(entries(block(game, "ship_design")))
    for sid, ship in entries(block(game, "ships")):
        if sid not in wanted:
            continue
        cid, fid = wanted[sid]
        impl = block(ship, "ship_design_implementation", 2)
        did = field(impl, "design", 3)
        design = designs.get(did, "")
        parts = re.findall(r'\n\t+(?:template|required_component)="([\w.-]+)"', design)
        kind = re.search(r'\n\t+ship_size="([\w.-]+)"', design)
        ships.append(dict(snapshot=rows[cid]["snapshot"], country=cid, fleet=fid, ship=sid,
                          design=did, hull=kind[1] if kind else "", built=field(ship, "construction_date"),
                          components=" ".join(parts), **{k: field(ship, k) for k in (
                              "hitpoints", "max_hitpoints", "max_armor_hitpoints", "max_shield_hitpoints")}))


def snapshot(meta, game, tag, source):
    date, seed = field(game, "date", 0), field(game, "random_seed", 0)
    if not date or not seed or field(game, "version", 0) != VERSION:
        raise ValueError("unexpected gamestate")
    galaxy = block(game, "galaxy")
    common = dict(snapshot=tag, source=source, seed=seed, date=date,
                  cheated_on_save=field(game, "cheated_on_save", 0),
                  mod_count=len(re.findall(r'\n\t"', block(meta, "mods"))),
                  difficulty=field(galaxy, "difficulty", 1),
                  tech_cost=field(galaxy, "technology", 1),
                  tradition_cost=field(galaxy, "traditions", 1))
    human = set(re.findall(r'\n\t\tcountry=(\d+)', block(game, "player")))
    rows, players, ships, battles = {}, {}, [], []
    for cid, country in entries(block(game, "country")):
        if field(country, "type") != "default":
            continue
        gov = block(country, "government", 2)
        row = dict(common, country=cid, player=int(cid in human), origin=field(gov, "origin", 3),
                   civics=tokens(block(gov, "civics", 3)), ethics=tokens(block(country, "ethos", 2)),
                   traditions=tokens(block(country, "traditions", 2)))
        for name in ("num_pops", "num_sapient_pops", "empire_size", "used_naval_capacity",
                     "military_power", "economy_power", "tech_power", "victory_score", "victory_rank"):
            row[name] = field(country, name)
        add_budget(country, row)
        rows[cid] = row
        if cid in human:
            players[cid] = country
    if not rows:
        raise ValueError("no standard empires")
    player_detail(game, players, rows, ships)
    for wid, war in entries(block(game, "war")):
        records = block(war, "battles", 2)
        for i, battle in enumerate(records.split("\n\t\t\t{\n")[1:]):
            battle = "\n" + battle
            battles.append(dict(snapshot=tag, seed=seed, war=wid, battle=i,
                                attackers=" ".join(block(battle, "attackers", 4).split()),
                                defenders=" ".join(block(battle, "defenders", 4).split()),
                                **{k: field(battle, k, 4) for k in (
                                    "date", "type", "system", "attacker_victory",
                                    "attacker_losses", "defender_losses")}))
    return list(rows.values()), ships, battles


def plain(p):
    return not (p.is_symlink() or getattr(p.lstat(), "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT)


def candidates(folder):
    if folder.is_file() and plain(folder) and folder.suffix.lower() == ".sav":
        yield folder
    elif folder.is_dir() and plain(folder):
        children = (d for d in folder.iterdir() if d.is_dir() and plain(d))
        for directory in [folder, *children]:
            yield from (p for p in directory.glob("*.sav") if p.is_file() and plain(p))


def read_save(path, seen, source):
    before = path.stat()
    with zipfile.ZipFile(path) as z:
        if z.getinfo("meta").file_size > 2**20 or z.getinfo("gamestate").file_size > 256 * 2**20:
            raise ValueError("oversized archive")
        meta = "\n" + z.read("meta").decode("utf-8-sig").replace("\r\n", "\n")
        if field(meta, "version", 0) != VERSION:
            return "version"
        raw = z.read("gamestate")
    if before.st_mtime_ns != path.stat().st_mtime_ns or before.st_size != path.stat().st_size:
        raise ValueError("save in progress")
    tag = hashlib.sha256(raw).hexdigest()[:16]
    if tag in seen:
        return "duplicate"
    game = "\n" + raw.decode("utf-8-sig").replace("\r\n", "\n")
    data = snapshot(meta, game, tag, source)
    seen.add(tag)
    return data


def csv_bytes(data):
    if not data:
        return None
    columns = list(dict.fromkeys(k for r in data for k in r))
    with io.StringIO(newline="") as out:
        writer = csv.DictWriter(out, fieldnames=columns)
        writer.writeheader()
        for row in data:
            writer.writerow({k: "'" + v if isinstance(v, str) and v.startswith(("=", "+", "@", "-", "\t")) else v
                             for k, v in row.items()})
        return out.getvalue().encode("utf-8-sig")


def write_snapshot(root, tables, force):
    # 空表沿用旧格式，不生成对应文件。双方均缺表才视为相同。
    if not force and root.is_dir():
        latest = max((d for d in root.iterdir() if re.fullmatch(r"\d{8}-\d{6}-\d{6}", d.name)
                      and d.is_dir() and plain(d)), default=None)
        if latest:
            for name, content in tables.items():
                path = latest / name
                if (path.read_bytes() if path.is_file() else None) != content:
                    break
            else:
                print("与最新快照的 CSV 内容完全一致，跳过重复写入。使用 --force 可强制生成新快照。")
                return latest
    folder = root / datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    folder.mkdir(parents=True, exist_ok=False)
    for name, content in tables.items():
        if content is not None:
            (folder / name).write_bytes(content)
    return folder


def main():
    ap = argparse.ArgumentParser(description="批量读取群星 v4.6.2 存档，在项目 measurements 下生成独立的 CSV 快照。")
    ap.add_argument("saves", type=Path, nargs="*", help="本地 .sav、战役文件夹或 save games 目录")
    ap.add_argument("--steam-userdata", type=Path, help="可选，额外读取此目录下 281990 的本地云存档副本")
    ap.add_argument("--out", type=Path, default=Path(__file__).resolve().parents[1] / "measurements",
                    help="快照根目录，每次写入独立的时间戳子目录")
    ap.add_argument("--force", action="store_true", help="即使与最新快照完全相同也生成新目录")
    args = ap.parse_args()
    start = time.perf_counter()
    folders = args.saves or [Path.home() / "Documents" / "Paradox Interactive" / "Stellaris" / "save games"]
    sources = [(p, "local") for p in folders]
    if args.steam_userdata:
        sources.extend((d / "281990" / "remote" / "save games", "steam")
                       for d in sorted(args.steam_userdata.iterdir()) if d.is_dir() and plain(d))
    seen, skipped = set(), Counter()
    countries, ships, battles = [], [], []
    for folder, source in sources:
        for path in sorted(candidates(folder)):
            try:
                result = read_save(path, seen, source)
            except (OSError, KeyError, ValueError, RuntimeError, zipfile.BadZipFile) as error:
                skipped[type(error).__name__] += 1
                continue
            if isinstance(result, str):
                skipped[result] += 1
                continue
            countries.extend(result[0])
            ships.extend(result[1])
            battles.extend(result[2])
    if not seen:
        ap.error(f"没有可解析的存档。跳过 {dict(skipped)}")
    countries.sort(key=lambda r: (r["seed"], r["date"], int(r["country"])))
    tables = {"empires.csv": csv_bytes(countries), "ships.csv": csv_bytes(ships), "battles.csv": csv_bytes(battles)}
    folder = write_snapshot(args.out, tables, args.force)
    print(f"{len(seen)} saves, {len(set(r['seed'] for r in countries))} seeds, {len(countries)} empire snapshots, "
          f"{len(ships)} player ship snapshots, {len(battles)} battle rows, {time.perf_counter()-start:.2f}s")
    print(f"Skipped {dict(skipped)}")
    print(folder)


if __name__ == "__main__":
    main()
