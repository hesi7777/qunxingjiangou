"""离线测试指纹与差异工具。Git 用例只在临时目录构造树对象。"""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from parser.source_manifest import ROW_DOMAINS, build_manifest, fingerprint
from tools.check_patch_diff import MANIFEST, compare_manifests, read_ref, summary


def snapshot(*techs, version="旧版"):
    data = {name + ".json": [] for name in ROW_DOMAINS}
    data.update({
        "meta.json": {"version": version, "rawVersion": version, "extractedAt": "2026-01-01 00:00:00"},
        "technologies.json": list(techs),
        "ships.json": {"hulls": [{"id": "corvette", "hp": 200}], "weapons": [], "source": "test"},
        "gameplay_defines.json": {"combat": {"defines": {"SHIP_MAX_EVASION": 0.9}}},
    })
    return build_manifest(data)


class PatchDiffTest(unittest.TestCase):
    def setUp(self):
        self.old = snapshot({"id": "z", "cost": 20}, {"id": "a", "cost": 10}, {"id": "b", "cost": 30})
        self.new = snapshot({"id": "b", "cost": 31}, {"id": "新增", "cost": 10}, version="新版")

    def test_translation_timestamp_path_and_order(self):
        other = snapshot({"name": "新译名", "desc": "更新说明", "cost": 10.0, "id": "a"},
                         {"id": "b", "source": "other.txt", "cost": 30}, {"cost": 20, "id": "z"})
        other["extractedAt"] = "2027-01-01 00:00:00"
        self.assertEqual(compare_manifests(self.old, other)["domains"], {})
        self.assertEqual(list(other["domains"]["technologies"]["fingerprints"]), ["a", "b", "z"])
        variants = [{"key": "X", "power": -20}, {"key": "A", "power": -10}]
        self.assertEqual(fingerprint({"variants": variants}), fingerprint({"variants": variants[::-1]}))

    def test_nested_logic_and_numeric_changes(self):
        def rule(op, threshold):
            return fingerprint({"weight_modifiers": [{"factor": 2, "conditions": [
                {"k": "years_passed", "op": op, "v": threshold}]}]})
        self.assertNotEqual(rule(">", 20), rule(">=", 20))
        self.assertNotEqual(rule(">", 20), rule(">", 21))
        self.assertNotEqual(fingerprint({"swaps": [{"name": "tr_a"}]}),
                            fingerprint({"swaps": [{"name": "tr_b"}]}))
        self.assertNotEqual(fingerprint({"weight": 0}), fingerprint({"weight": None}))

    def test_differences_and_domain_changes(self):
        del self.old["domains"]["ships"]
        del self.new["domains"]["gameplay_defines"]
        report = compare_manifests(self.old, self.new)
        self.assertEqual(report["totals"], {"added": 2, "removed": 3, "changed": 1})
        self.assertEqual(report["domains"]["technologies"],
                         {"added": ["新增"], "removed": ["a", "z"], "changed": ["b"]})
        self.assertEqual(report["domains"]["ships"]["added"], ["corvette"])
        self.assertEqual(report["domains"]["gameplay_defines"]["removed"], ["combat.SHIP_MAX_EVASION"])
        self.assertIn("旧版 → 新版", summary(report))

    def test_invalid_input_does_not_look_like_a_patch(self):
        with self.assertRaises(ValueError):
            snapshot({"id": "a"}, {"id": "a"})
        for bad in ({}, {"schemaVersion": 2}, {**self.new, "algorithm": "other"}):
            with self.assertRaises(ValueError):
                compare_manifests(self.old, bad)
        domain = self.new["domains"]["technologies"]
        domain["count"] += 1
        with self.assertRaisesRegex(ValueError, "计数"):
            compare_manifests(self.old, self.new)
        domain["count"] -= 1
        domain["fingerprints"]["b"] = "bad"
        with self.assertRaisesRegex(ValueError, "SHA-256"):
            compare_manifests(self.old, self.new)

    def test_cli_utf8_json_and_summary(self):
        tool = Path(__file__).resolve().parents[1] / "tools/check_patch_diff.py"
        with tempfile.TemporaryDirectory() as tmp:
            old, new = Path(tmp, "旧.json"), Path(tmp, "新.json")
            old.write_text(json.dumps(self.old, ensure_ascii=False), encoding="utf-8")
            new.write_text(json.dumps(self.new, ensure_ascii=False), encoding="utf-8")
            cmd = [sys.executable, "-B", "-X", "utf8", str(tool), str(old), str(new)]
            result = subprocess.check_output([*cmd, "--json"], encoding="utf-8")
            self.assertEqual(json.loads(result), compare_manifests(self.old, self.new))
            self.assertIn("technologies 变更 1  b", subprocess.check_output(cmd, encoding="utf-8"))
            old.write_text("{", encoding="utf-8")
            error = subprocess.run(cmd, capture_output=True, encoding="utf-8")
            self.assertNotEqual(error.returncode, 0)
            self.assertNotIn("Traceback", error.stderr)

    def test_git_ref_uses_snapshot_and_keeps_current_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)

            def git(*args):
                return subprocess.check_output(["git", *args], cwd=root, encoding="utf-8").strip()

            git("init", "--quiet")
            path = root / MANIFEST
            path.parent.mkdir(parents=True)
            path.write_text(json.dumps(self.old, ensure_ascii=False), encoding="utf-8")
            git("add", MANIFEST)
            tree = git("write-tree")
            path.write_text(json.dumps(self.new, ensure_ascii=False), encoding="utf-8")
            self.assertEqual(read_ref(tree, root), self.old)
            self.assertEqual(json.loads(path.read_text(encoding="utf-8")), self.new)
            for ref in ("missing", "--help", "HEAD:another.json"):
                with self.assertRaises(ValueError):
                    read_ref(ref, root)


if __name__ == "__main__":
    unittest.main()
