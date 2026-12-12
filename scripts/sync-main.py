"""Check or fast-forward the primary checkout, even from a linked worktree."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

REMOTE = "refs/remotes/origin/main"
ENV = {k: v for k, v in os.environ.items() if k not in (
    "GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE", "GIT_PREFIX",
    "GIT_OBJECT_DIRECTORY", "GIT_ALTERNATE_OBJECT_DIRECTORIES",
)}
ENV["BIO_CHECKING_MAIN"] = "1"


def primary_checkout():
    # Git lists the primary checkout first. Ignore the caller's branch and index.
    raw = subprocess.check_output(
        ["git", "-C", str(Path(__file__).resolve().parent), "worktree", "list", "--porcelain", "-z"],
        env=ENV,
    )
    record = raw.split(b"\0\0", 1)[0].split(b"\0")
    if not record[0].startswith(b"worktree ") or b"bare" in record:
        sys.exit("找不到主工作树。")
    return Path(os.fsdecode(record[0][len(b"worktree "):]))


def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args], env=ENV, text=True).rstrip("\n")


def state():
    if git("branch", "--show-current") != "main":
        sys.exit("主目录未检出 main，保留现状。")
    local = git("rev-parse", "HEAD")
    remote = git("rev-parse", REMOTE)
    ahead, behind = map(int, git("rev-list", "--left-right", "--count", local + "..." + remote).split())
    print(f"main {local[:9]} / origin/main {remote[:9]} · 本地领先 {ahead}，落后 {behind}", flush=True)
    if ahead:
        sys.exit("本地有独有提交。请保留分支并比较历史，不会推送或改写历史。")
    for name in ("MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-apply", "rebase-merge",
                 "BISECT_START", "sequencer", "index.lock"):
        if (GIT_DIR / name).exists():
            sys.exit("主目录有未完成的 Git 操作，保留现状。")
    if git("diff", "--cached", "--name-only", "-z"):
        sys.exit("主目录有暂存内容，保留现状。")
    changed = set(git("diff", "--no-renames", "--name-only", "-z", "HEAD").split("\0")) - {""}
    untracked = set(git("ls-files", "--others", "--exclude-standard", "-z", "--",
                        "src", "public", "relay", "scripts", "index.html", "package*.json", "vite.config.*").split("\0")) - {""}
    unsafe = {p for p in changed if not p.endswith(".md") or p.startswith(("src/", "public/", "relay/", "scripts/"))} | untracked
    if unsafe:
        sys.exit("主目录有未提交的代码或资源，已保留 " + ", ".join(sorted(unsafe)))
    if changed:
        print(f"另有 {len(changed)} 份未提交的本机 Markdown。")
    if behind:
        incoming = set(git("diff", "--no-renames", "--name-only", "-z", local, remote).split("\0"))
        if changed & incoming:
            sys.exit("新版也修改了以下本地文档，先备份并核对内容，再同步 " + ", ".join(sorted(changed & incoming)))
    return remote, behind


def run():
    parser = argparse.ArgumentParser(description="核对主目录与 GitHub main。默认仅在可安全快进时更新主目录。")
    parser.add_argument("--check", action="store_true", help="仅获取远端并比较，不更新工作树")
    args = parser.parse_args()
    print(f"主目录 {ROOT}", flush=True)
    if git("rev-parse", "--show-toplevel") != str(ROOT):
        sys.exit("无法确认主目录。")
    git("fetch", "--no-tags", "--no-write-fetch-head", "--no-recurse-submodules",
        "origin", "refs/heads/main:" + REMOTE)
    remote, behind = state()
    if behind:
        if args.check:
            sys.exit("主目录待更新，可运行 git sync-main。")
        print(git("merge", "--ff-only", "--no-overwrite-ignore", "--no-stat", remote))
        if state()[1]:
            sys.exit("检查期间远端引用发生变化，请重新核对。")
    print("主目录与本次获取的 origin/main 提交一致。正式站另行核验。")


if __name__ == "__main__":
    try:
        ROOT = primary_checkout()
        GIT_DIR = Path(git("rev-parse", "--absolute-git-dir"))
        run()
    except subprocess.CalledProcessError as error:
        sys.exit(f"Git 操作失败，未确认同步完成（退出码 {error.returncode}）。")
