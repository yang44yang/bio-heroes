"""Offline integration checks. Run with python3 scripts/test-sync-main.py."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

SCRIPTS = Path(__file__).resolve().parent


class SyncMainTest(unittest.TestCase):
    def command(self, folder, *args, success=True):
        result = subprocess.run(args, cwd=folder, env=self.env, text=True,
                                stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        self.assertEqual(result.returncode == 0, success, result.stdout)
        return result.stdout.strip()

    def commit(self, repo, name, content):
        (repo / name).write_text(content)
        self.command(repo, "git", "add", "--", name)
        self.command(repo, "git", "commit", "-qm", "fixture")

    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="bio sync ")
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        self.env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
        self.env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
                        GIT_AUTHOR_NAME="Test", GIT_COMMITTER_NAME="Test",
                        GIT_AUTHOR_EMAIL="test@example.invalid", GIT_COMMITTER_EMAIL="test@example.invalid")
        self.remote = root / "origin"
        self.repo = root / "local"
        self.command(root, "git", "init", "-qb", "main", "origin")
        (self.remote / "scripts").mkdir()
        shutil.copy(SCRIPTS / "sync-main.py", self.remote / "scripts")
        self.command(self.remote, "git", "add", "scripts")
        self.commit(self.remote, "game", "original")
        self.commit(self.remote, "doc.md", "original")
        self.command(root, "git", "clone", "-q", "origin", "local")

    def sync(self, *args, success=True):
        return self.command(self.repo, sys.executable, "scripts/sync-main.py", *args, success=success)

    def test_check_and_fast_forward(self):
        self.sync("--check")
        (self.repo / "doc.md").write_text("local")
        (self.repo / "draft").write_text("keep")
        self.commit(self.remote, "game", "updated")
        self.sync("--check", success=False)
        self.assertEqual((self.repo / "game").read_text(), "original")
        self.sync()
        self.assertEqual((self.repo / "game").read_text(), "updated")
        self.assertEqual((self.repo / "draft").read_text(), "keep")
        self.commit(self.remote, "doc.md", "remote")
        self.sync(success=False)
        self.assertEqual((self.repo / "doc.md").read_text(), "local")

    def test_protect_work(self):
        self.commit(self.remote, "next", "next")
        (self.repo / "game").write_text("unfinished")
        self.sync(success=False)
        self.command(self.repo, "git", "add", "game")
        self.sync(success=False)
        self.assertFalse((self.repo / "next").exists())
        self.assertEqual((self.repo / "game").read_text(), "unfinished")

    def test_file_collisions(self):
        for name in ("draft", "ignored"):
            self.commit(self.remote, name, "remote")
            (self.repo / name).write_text("keep")
            (self.repo / ".git/info/exclude").write_text("ignored\n")
            self.sync(success=False)
            self.assertEqual((self.repo / name).read_text(), "keep")
            (self.repo / name).rename(self.repo / (name + ".saved"))
            self.sync()

    def test_local_history_and_wrong_branch(self):
        self.commit(self.repo, "only-here", "local")
        self.sync(success=False)
        self.commit(self.remote, "other", "remote")
        self.sync(success=False)
        self.command(self.repo, "git", "switch", "-qc", "topic")
        self.assertIn("未检出 main", self.sync(success=False))
        self.assertTrue((self.repo / "only-here").exists())

    def test_notification_and_offline(self):
        hook = self.repo / ".git/hooks/reference-transaction"
        hook.parent.mkdir(exist_ok=True)
        shutil.copy(SCRIPTS / "git-hooks/reference-transaction", hook)
        self.commit(self.remote, "notice", "remote")
        self.assertIn("主目录尚未同步", self.command(self.repo, "git", "fetch", "origin"))
        self.assertFalse((self.repo / "notice").exists())
        self.sync()
        self.command(self.repo, "git", "remote", "set-url", "origin", "../missing")
        self.sync("--check", success=False)


if __name__ == "__main__":
    unittest.main()
