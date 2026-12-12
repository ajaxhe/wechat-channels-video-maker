#!/usr/bin/env python3
"""Initialize a new WeChat Channels video episode workspace from the skill template.

Usage:
  python3 ~/.agents/skills/wechat-channels-video-maker/scripts/init_episode.py /path/to/new-episode [--deps-from /path/to/prev-episode]
"""
from __future__ import annotations
import argparse
import pathlib
import shutil
import subprocess
import sys

SKILL_ROOT = pathlib.Path(__file__).resolve().parent.parent
TEMPLATE_DIR = SKILL_ROOT / "resources" / "template"
LOGO_ASSET = SKILL_ROOT / "assets" / "logo.jpg"
SCRIPTS_DIR = SKILL_ROOT / "scripts"
DEFAULT_SCRATCH_DIR = pathlib.Path.home() / ".gemini" / "antigravity" / "scratch"


def clone_or_install_deps(target: pathlib.Path, donor: pathlib.Path | None):
    candidates = []
    if donor:
        candidates.append(donor / "node_modules")
    # Also check sibling projects in target parent or default scratch workspace
    for search_root in [target.parent, DEFAULT_SCRATCH_DIR]:
        if search_root.exists():
            for sibling in sorted(search_root.glob("*/node_modules"), reverse=True):
                if sibling.parent != target and (sibling / "remotion").exists():
                    candidates.append(sibling)

    for nm in candidates:
        if nm.exists() and (nm / "remotion").exists():
            print(f"==> Cloning node_modules via APFS copy-on-write from {nm}...")
            res = subprocess.run(
                ["cp", "-cR", str(nm), str(target / "node_modules")],
                capture_output=True,
                text=True,
            )
            if res.returncode == 0:
                lock = nm.parent / "package-lock.json"
                if lock.exists():
                    shutil.copy2(lock, target / "package-lock.json")
                print("==> Instant APFS clone succeeded (0 extra disk blocks).")
                return

    print("==> Running npm install...")
    subprocess.run(["npm", "install"], cwd=target, check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("target", help="Target directory for the new episode")
    ap.add_argument("--deps-from", help="Existing episode folder to clone node_modules from")
    ap.add_argument("--force", action="store_true", help="Allow writing into existing directory")
    args = ap.parse_args()

    target = pathlib.Path(args.target).expanduser().resolve()
    if target.exists() and any(target.iterdir()) and not args.force:
        sys.exit(f"ERROR: Target {target} already exists and is non-empty. Pass --force to override.")

    target.mkdir(parents=True, exist_ok=True)
    print(f"==> Initializing episode workspace at {target}")

    for item in TEMPLATE_DIR.iterdir():
        dest = target / item.name
        if item.is_dir():
            shutil.copytree(item, dest, dirs_exist_ok=True)
        else:
            shutil.copy2(item, dest)

    (target / "public" / "audio").mkdir(parents=True, exist_ok=True)
    if LOGO_ASSET.exists():
        shutil.copy2(LOGO_ASSET, target / "public" / "logo.jpg")

    shutil.copy2(SCRIPTS_DIR / "tts.py", target / "tts.py")
    shutil.copy2(SCRIPTS_DIR / "render_episode.sh", target / "render_episode.sh")
    (target / "render_episode.sh").chmod(0o755)

    donor = pathlib.Path(args.deps_from).expanduser().resolve() if args.deps_from else None
    clone_or_install_deps(target, donor)

    print("==> Running initial TypeScript sanity check...")
    subprocess.run(["npx", "tsc"], cwd=target, check=True)
    print(f"==> Ready! Edit {target}/src/episode.json and {target}/script.md next.")


if __name__ == "__main__":
    main()
