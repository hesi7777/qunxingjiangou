"""只用临时生成的 v4.6.2 文本存档测试命令行，不读取用户存档。"""
import csv
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from textwrap import indent


def group(key, *lines):
    return (key + "=\n" if key else "") + "{\n" + indent("\n".join(lines), "\t") + "\n}"


def make_save(path, *, details=True, version="Corona Borealis v4.6.2"):
    header = f'version="{version}"'
    country = [
        'type="default"', "num_pops=3000", 'economy_power="+2"', 'victory_score="-3"',
        group("government", 'origin="=1+2"', group("civics", '"civic_meritocracy"')),
        group("modules", group("standard_economy_module", group("resources", "alloys=214.5"))),
        group("budget", group("current_month",
                              group("balance", group("planet_metallurgists", "alloys=7.25")),
                              group("trade_balance", group("market", "alloys=-1")))),
    ]
    game = [header, 'date="2203.09.05"', "random_seed=777", group("galaxy", 'difficulty="@test"'),
            group("player", group("", "country=0"))]
    if details:
        country.append(group("fleets_manager", group("owned_fleets", group("", "fleet=3"))))
        game.extend([
            group("fleet", group("3", 'ship_class="shipclass_military"', "military_power=80", group("ships", "8"))),
            group("ship_design", group("4", 'ship_size="corvette"', 'template="SMALL_RED_LASER"')),
            group("ships", group("8", group("ship_design_implementation", "design=4"))),
            group("war", group("1", group("battles", group("", 'date="2203.01.01"', "attacker_victory=yes",
                                                            group("attackers", "0"), group("defenders", "2"))))),
        ])
    game.append(group("country", group("0", *country)))
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("meta", header.encode("utf-8"))
        archive.writestr("gamestate", "\r\n".join(game).encode("utf-8-sig"))


class MeasureSavesTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.script = self.root / "tools" / "measure_saves.py"
        self.script.parent.mkdir()
        shutil.copyfile(Path(__file__).resolve().parents[1] / "tools" / self.script.name, self.script)
        self.save = self.root / "最小样本.sav"
        self.out = self.root / "快照 目录"
        make_save(self.save)

    def run_tool(self, *args):
        return subprocess.run([sys.executable, "-B", "-X", "utf8", self.script, self.save, *args],
                              cwd=self.root, encoding="utf-8", capture_output=True, check=True).stdout

    def test_export_and_escape(self):
        self.run_tool("--out", self.out)
        folder, = self.out.iterdir()
        self.assertRegex(folder.name, r"^\d{8}-\d{6}-\d{6}$")

        def read(name):
            with (folder / name).open(encoding="utf-8-sig", newline="") as f:
                row, = csv.DictReader(f)
                return row

        empire = read("empires.csv")
        self.assertEqual((empire["player"], empire["date"], empire["military_ships"]), ("1", "2203.09.05", "1"))
        self.assertEqual((empire["stock_alloys"], empire["net_alloys"]), ("214.5", "6.25"))
        self.assertEqual([empire[k] for k in ("origin", "economy_power", "victory_score", "difficulty")],
                         ["'=1+2", "'+2", "'-3", "'@test"])
        ship, battle = read("ships.csv"), read("battles.csv")
        self.assertEqual((ship["hull"], ship["components"]), ("corvette", "SMALL_RED_LASER"))
        self.assertEqual((battle["attackers"], battle["defenders"], battle["attacker_victory"]), ("0", "2", "yes"))
        self.assertEqual(ship["snapshot"], empire["snapshot"])
        self.assertEqual(battle["snapshot"], empire["snapshot"])

    def test_default_dedup_and_force(self):
        root = self.root / "measurements"
        self.run_tool()
        first, = root.iterdir()
        self.assertIn("跳过重复写入", self.run_tool())
        self.assertEqual(list(root.iterdir()), [first])
        self.run_tool("--force")
        self.assertEqual(len(list(root.iterdir())), 2)
        # 仅最新目录参与比较。任一表不同都必须写新快照。
        for index, name in enumerate(("ships.csv", "battles.csv", "empires.csv"), 3):
            latest = max(root.iterdir())
            (latest / name).write_text("不同内容", encoding="utf-8")
            self.run_tool()
            self.assertEqual(len(list(root.iterdir())), index)
            self.assertEqual((latest / name).read_text(encoding="utf-8"), "不同内容")

    def test_absent_tables(self):
        make_save(self.save, details=False)
        self.run_tool("--out", self.out)
        folder, = self.out.iterdir()
        self.assertEqual([p.name for p in folder.iterdir()], ["empires.csv"])
        self.assertIn("跳过重复写入", self.run_tool("--out", self.out))
        (folder / "ships.csv").write_text("旧表", encoding="utf-8")
        self.run_tool("--out", self.out)
        self.assertEqual(len(list(self.out.iterdir())), 2)

    def test_steam_copy_and_version(self):
        userdata = self.root / "userdata"
        cloud = userdata / "123" / "281990" / "remote" / "save games" / "战役"
        cloud.mkdir(parents=True)
        shutil.copyfile(self.save, cloud / "duplicate.sav")
        make_save(cloud / "other.sav", details=False)
        make_save(cloud / "old.sav", version="Corona Borealis v4.6.1")
        result = self.run_tool("--out", self.out, "--steam-userdata", userdata)
        self.assertIn("'duplicate': 1", result)
        self.assertIn("'version': 1", result)
        folder, = self.out.iterdir()
        with (folder / "empires.csv").open(encoding="utf-8-sig", newline="") as f:
            self.assertEqual([row["source"] for row in csv.DictReader(f)], ["local", "steam"])


if __name__ == "__main__":
    unittest.main()
