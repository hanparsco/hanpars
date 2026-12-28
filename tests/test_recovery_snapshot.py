"""Backup tests: no network, real-repository commits, releases, builds or deploys.

One temporary snapshot is created from the current committed HEAD. Dirty edits
(including an uncommitted snapshot tool) are deliberately NOT archived.
Run: python3 -B -m unittest discover -s tests -p 'test_recovery_snapshot.py' -v
"""

import copy
import hashlib
import importlib.util
import json
import os
from pathlib import Path, PurePosixPath
import stat
import subprocess
import tempfile
import unittest
import zipfile


REPO = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("recovery_snapshot", REPO / "scripts/create-recovery-snapshot.py")
SNAPSHOT = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(SNAPSHOT)


class RecoverySnapshotTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temporary = tempfile.TemporaryDirectory(prefix="hanpars-recovery-tests-")
        cls.addClassCleanup(cls.temporary.cleanup)
        cls.output_dir = Path(cls.temporary.name)
        cls.commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=REPO, text=True).strip()
        cls.result = SNAPSHOT.create_snapshot(REPO, cls.commit, output_dir=cls.output_dir)
        cls.archive_path = Path(cls.result["zip"])
        with zipfile.ZipFile(cls.archive_path) as archive:
            cls.payload = {info.filename: archive.read(info) for info in archive.infolist()}
            cls.infos = archive.infolist()
        cls.manifest = json.loads(cls.payload["hanpars/RECOVERY-MANIFEST.json"])
        cls.source = {name.removeprefix("hanpars/"): data for name, data in cls.payload.items()
                      if name not in ("hanpars/RECOVERY-MANIFEST.json", "hanpars/HISTORY.txt")}

    def test_full_commit_and_committed_ref_identity(self):
        manifest = self.manifest
        self.assertEqual(manifest["source"]["commit"], self.commit)
        self.assertRegex(self.commit, r"^[0-9a-f]{40}$")
        self.assertEqual(self.result["commit"], self.commit)
        self.assertEqual(manifest["source"]["packaging"], "git archive")
        self.assertFalse(manifest["source"]["working_tree_changes_included"])
        self.assertTrue(manifest["created_at_utc"].endswith("Z"))
        self.assertEqual(manifest["toolchain"]["package_manager"], "pnpm@11.25.0")
        self.assertEqual(manifest["toolchain"]["astro"], "5.13.2")
        self.assertEqual(manifest["toolchain"]["required_node_major"], 22)

    def test_zip_paths_are_unique_safe_regular_files(self):
        names = [info.filename for info in self.infos]
        self.assertEqual(len(names), len(set(names)))
        for info in self.infos:
            self.assertTrue(info.filename.startswith("hanpars/"))
            relative = info.filename.removeprefix("hanpars/")
            self.assertEqual(SNAPSHOT.safe_path(relative), relative)
            self.assertFalse(PurePosixPath(relative).is_absolute())
            self.assertTrue(stat.S_ISREG(info.external_attr >> 16))

    def test_manifest_covers_every_other_file_with_lengths_and_hashes(self):
        manifest = self.manifest
        rows = manifest["files"]
        self.assertEqual(len(rows), manifest["file_count"])
        self.assertEqual(len(rows), len({row["path"] for row in rows}))
        self.assertEqual(set(self.payload), {"hanpars/" + row["path"] for row in rows} | {"hanpars/RECOVERY-MANIFEST.json"})
        for row in rows:
            data = self.payload["hanpars/" + row["path"]]
            self.assertEqual(len(data), row["size"], row["path"])
            self.assertEqual(hashlib.sha256(data).hexdigest(), row["sha256"], row["path"])

    def test_sha256_sidecar_covers_entire_zip_and_is_adjacent(self):
        sidecar = Path(self.result["sha256_file"])
        self.assertEqual(sidecar, Path(str(self.archive_path) + ".sha256"))
        digest, name = sidecar.read_text().strip().split("  ", 1)
        self.assertEqual(name, self.archive_path.name)
        self.assertEqual(digest, hashlib.sha256(self.archive_path.read_bytes()).hexdigest())
        self.assertEqual(digest, self.result["sha256"])

    def test_all_56_images_and_all_65_locked_files(self):
        lock = json.loads(self.source[SNAPSHOT.LOCK])
        expected_paths = set()
        for category, prefix in [("assets", "public" + lock["mediaPrefix"]), ("presentation", "cf/presentation/")]:
            for name, expected in lock[category].items():
                path = prefix + name
                expected_paths.add(path)
                data = self.source[path]
                self.assertEqual(len(data), expected["size"], path)
                self.assertEqual(hashlib.sha256(data).hexdigest(), expected["sha256"], path)
        self.assertEqual(len(lock["assets"]), 56)
        self.assertEqual(len(expected_paths), 65)
        inventory = self.manifest["presentation"]
        self.assertEqual(set(inventory["locked_files"]), expected_paths)
        self.assertEqual(inventory["locked_file_count"], 65)
        self.assertEqual(inventory["artwork_count"], 56)
        self.assertEqual(inventory["slide_count"], 19)
        self.assertEqual(inventory["first_product"], "vasoserc")
        self.assertEqual(lock["mediaPrefix"], "/images/hero/nb3-530a2e3a/")

    def test_only_committed_tree_plus_generated_metadata(self):
        tracked = subprocess.check_output(["git", "ls-tree", "-rz", "--name-only", self.commit], cwd=REPO)
        names = {name.decode("utf-8") for name in tracked.split(b"\0") if name}
        self.assertEqual(set(self.source), names)
        for name in ["README.md", "REBUILD-GUIDE.md", "package.json", "cf/worker.js"]:
            committed = subprocess.check_output(["git", "show", f"{self.commit}:{name}"], cwd=REPO)
            self.assertEqual(self.source[name], committed)
        self.assertNotIn("cf/presentation.generated.js", self.source)
        self.assertIn(self.commit.encode(), self.payload["hanpars/HISTORY.txt"])
        self.assertNotIn(".env", self.source)
        # If this new tool is still uncommitted, it must not appear in a HEAD snapshot.
        if "scripts/create-recovery-snapshot.py" not in names:
            self.assertNotIn("scripts/create-recovery-snapshot.py", self.source)

    def test_existing_zip_is_rejected_without_changes(self):
        digest_before = hashlib.sha256(self.archive_path.read_bytes()).hexdigest()
        with self.assertRaisesRegex(ValueError, "overwrite"):
            SNAPSHOT.create_snapshot(REPO, self.commit, output=self.archive_path)
        self.assertEqual(hashlib.sha256(self.archive_path.read_bytes()).hexdigest(), digest_before)

    def test_existing_sidecar_is_rejected_without_creating_zip(self):
        path = self.output_dir / "existing-sidecar.zip"
        checksum = Path(str(path) + ".sha256")
        checksum.write_text("do not overwrite\n")
        with self.assertRaisesRegex(ValueError, "overwrite"):
            SNAPSHOT.create_snapshot(REPO, self.commit, output=path)
        self.assertFalse(path.exists())
        self.assertEqual(checksum.read_text(), "do not overwrite\n")

    def test_symlink_output_name_is_rejected(self):
        path = self.output_dir / "symlink.zip"
        target = self.output_dir / "untouched-target"
        path.symlink_to(target)
        with self.assertRaisesRegex(ValueError, "overwrite"):
            SNAPSHOT.create_snapshot(REPO, self.commit, output=path)
        self.assertTrue(path.is_symlink())
        self.assertFalse(target.exists())

    def test_worktree_output_is_rejected_even_when_ignored(self):
        for path in [REPO / "recovery-test-must-not-exist.zip", REPO / "dist/recovery-test-must-not-exist.zip"]:
            with self.subTest(path=path):
                with self.assertRaisesRegex(ValueError, "outside"):
                    SNAPSHOT.create_snapshot(REPO, self.commit, output=path)
                self.assertFalse(os.path.lexists(path))

    def test_invalid_ref_and_output_names_are_rejected(self):
        with self.assertRaises(ValueError):
            SNAPSHOT.create_snapshot(REPO, "this-ref-does-not-exist-recovery-test", output=self.output_dir / "invalid-ref.zip")
        with self.assertRaises(ValueError):
            SNAPSHOT.create_snapshot(REPO, "--help", output=self.output_dir / "invalid-option.zip")
        for name in ["not-a-zip.txt", "bad name.zip", "bad\nname.zip"]:
            with self.subTest(name=name):
                with self.assertRaisesRegex(ValueError, "filename"):
                    SNAPSHOT.create_snapshot(REPO, self.commit, output=self.output_dir / name)

    def test_unsafe_paths_and_workspace_artifacts_are_rejected(self):
        bad = ["", "/absolute", "../escape", "a/../escape", "a/./b", "a//b", "C:/file", "a\\b",
               "file\x00name", "file\nname", ".git/config", "node_modules/a", "dist/index.html",
               "a/.env", ".env.production", ".env.local", ".wrangler/state"]
        for name in bad:
            with self.subTest(name=repr(name)):
                with self.assertRaises(ValueError):
                    SNAPSHOT.safe_path(name)
        for name in [".github/workflows/backup.yml", ".env.example", "public/images/hero/nb3-530a2e3a/p19-1600.webp",
                     "scripts/__pycache__/legacy.pyc", "product-photo-bank/product_photo_bank_full_album.zip"]:
            self.assertEqual(SNAPSHOT.safe_path(name), name)

    def test_presentation_validation_fails_on_missing_corrupt_or_extra_asset(self):
        victim = "public/images/hero/nb3-530a2e3a/p19-1600.webp"
        changed = dict(self.source)
        del changed[victim]
        with self.assertRaisesRegex(ValueError, "missing"):
            SNAPSHOT.presentation_inventory(changed)
        changed = dict(self.source)
        changed[victim] += b"corrupt"
        with self.assertRaisesRegex(ValueError, "mismatch"):
            SNAPSHOT.presentation_inventory(changed)
        changed = dict(self.source)
        changed["public/images/hero/nb3-530a2e3a/unapproved.webp"] = b"unexpected"
        with self.assertRaisesRegex(ValueError, "differs"):
            SNAPSHOT.presentation_inventory(changed)

    def test_presentation_validation_rejects_lock_path_traversal(self):
        lock = copy.deepcopy(json.loads(self.source[SNAPSHOT.LOCK]))
        value = lock["assets"].pop(next(iter(lock["assets"])))
        lock["assets"]["../escape.webp"] = value
        changed = dict(self.source)
        changed[SNAPSHOT.LOCK] = json.dumps(lock).encode()
        with self.assertRaisesRegex(ValueError, "Unsafe"):
            SNAPSHOT.presentation_inventory(changed)

    def test_help_requires_explicit_ref_and_destination(self):
        script = REPO / "scripts/create-recovery-snapshot.py"
        result = subprocess.run(["python3", str(script), "--help"], cwd=REPO, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0)
        self.assertIn("--ref", result.stdout)
        self.assertIn("--output-dir", result.stdout)
        self.assertIn("NOT included until committed", result.stdout)
        missing = subprocess.run(["python3", str(script)], cwd=REPO, capture_output=True, text=True)
        self.assertNotEqual(missing.returncode, 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
