#!/usr/bin/env python3
"""Create a no-overwrite recovery ZIP from one explicit committed Git ref.

Uses git archive, never workspace traversal. The ZIP contains hanpars/ source,
HISTORY.txt, and RECOVERY-MANIFEST.json. A SHA256 sidecar sits beside the ZIP.
No network, package installation, Git mutation, release, or deployment occurs.
"""

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import platform
import re
import subprocess
import sys
import tarfile
import tempfile
import zipfile


MANIFEST = "RECOVERY-MANIFEST.json"
HISTORY = "HISTORY.txt"
ROOT = "hanpars/"
LOCK = "cf/presentation/approved-lock.json"
MEDIA_PREFIX = "/images/hero/nb3-530a2e3a/"
BLOCKED_PARTS = {".git", "node_modules", "dist", ".astro", ".wrangler"}


def command(args, cwd):
    result = subprocess.run(args, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    if result.returncode:
        raise ValueError(f"Command failed ({args[0]}): {result.stderr.decode('utf-8', errors='replace').strip()}")
    return result.stdout


def git(repo, *args):
    return command(["git", "--no-replace-objects", "-C", str(repo), *args], repo)


def safe_path(name):
    """Reject traversal, extraction ambiguities, and disallowed source content."""
    if not name or "\\" in name or any(ord(c) < 32 or ord(c) == 127 for c in name):
        raise ValueError(f"Unsafe archive path: {name!r}")
    path = PurePosixPath(name)
    if path.is_absolute() or any(part in {"", ".", ".."} for part in name.split("/")) or ":" in name:
        raise ValueError(f"Unsafe archive path: {name!r}")
    for part in path.parts:
        if part in BLOCKED_PARTS or (part.startswith(".env") and part != ".env.example"):
            raise ValueError(f"Disallowed tracked content: {name!r}; remove it from source before backup")
    return name


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def observed_node(repo):
    try:
        return command(["node", "--version"], repo).decode().strip()
    except (OSError, ValueError):
        return None


def presentation_inventory(source):
    """Fail closed if any of the 65 approved presentation/artwork files differ."""
    lock = json.loads(source[LOCK])
    if lock.get("mediaPrefix") != MEDIA_PREFIX or lock.get("slideCount") != 19 or lock.get("firstProduct") != "vasoserc":
        raise ValueError("Unexpected approved presentation identity")
    if len(lock["assets"]) != 56 or len(lock["presentation"]) != 9:
        raise ValueError("Expected 56 artwork files and 9 locked presentation files")
    entries = []
    for category, prefix in (("presentation", "cf/presentation/"), ("assets", "public" + MEDIA_PREFIX)):
        for name, expected in sorted(lock[category].items()):
            safe_path(name)
            path = safe_path(prefix + name)
            if path not in source:
                raise ValueError(f"Approved file missing from committed archive: {path}")
            data = source[path]
            if len(data) != expected["size"] or sha256(data) != expected["sha256"]:
                raise ValueError(f"Approved lock mismatch: {path}")
            entries.append(path)
    artwork = sorted(path for path in source if path.startswith("public" + MEDIA_PREFIX))
    if artwork != sorted(path for path in entries if path.startswith("public/")):
        raise ValueError("Committed versioned artwork directory differs from the 56-file approved lock")
    return {"lock_path": LOCK, "media_prefix": MEDIA_PREFIX, "slide_count": 19,
            "first_product": "vasoserc", "artwork_count": 56, "locked_file_count": len(entries),
            "locked_files": sorted(entries)}


def read_committed_source(repo, commit):
    # git archive reads the committed tree. It never includes untracked or dirty files.
    # Use a temporary tar rather than unpacking paths into the filesystem.
    with tempfile.TemporaryDirectory(prefix="hanpars-git-archive-") as temporary:
        archive = Path(temporary) / "source.tar"
        git(repo, "archive", "--format=tar", f"--output={archive}", commit)
        source, modes = {}, {}
        with tarfile.open(archive, "r:") as tar:
            seen = set()
            for member in tar:
                name = safe_path(member.name.rstrip("/") if member.isdir() else member.name)
                if name in seen:
                    raise ValueError(f"Duplicate archive path: {name}")
                seen.add(name)
                if member.isdir():
                    continue
                if not member.isfile():
                    raise ValueError(f"Only regular committed files are supported (no links/submodules): {name}")
                with tar.extractfile(member) as content:
                    source[name] = content.read()
                modes[name] = 0o755 if member.mode & 0o111 else 0o644
        # Git omits gitlinks (submodules) from archives; require each tree entry to
        # be a regular blob and present. Also catches export-ignore omissions.
        expected = set()
        for record in git(repo, "ls-tree", "-rz", "--full-tree", commit).split(b"\0"):
            if not record:
                continue
            metadata, raw_name = record.split(b"\t", 1)
            mode, kind, _ = metadata.split(b" ")
            name = safe_path(raw_name.decode("utf-8"))
            if kind != b"blob" or mode not in (b"100644", b"100755"):
                raise ValueError(f"Only regular committed files are supported: {name}")
            expected.add(name)
        if set(source) != expected:
            raise ValueError("git archive omitted tracked files (check export-ignore attributes)")
        return source, modes


def create_snapshot(repo, ref, output=None, output_dir=None):
    repo = Path(git(repo, "rev-parse", "--show-toplevel").decode().strip()).resolve()
    commit = git(repo, "rev-parse", "--verify", "--end-of-options", ref + "^{commit}").decode().strip()
    if not re.fullmatch(r"[0-9a-f]{40}|[0-9a-f]{64}", commit):
        raise ValueError("Could not resolve a full commit ID")
    created = datetime.now(timezone.utc)
    stamp = created.strftime("%Y%m%dT%H%M%S%fZ")
    if output_dir is not None:
        output = Path(output_dir) / f"hanpars-com-recovery-{stamp}-{commit}.zip"
    output = Path(output).expanduser().absolute()
    # Inspect both lexical location and symlink-resolved location. No workspace
    # outputs are allowed, even under ignored directories.
    if output.is_relative_to(repo) or output.resolve().is_relative_to(repo):
        raise ValueError("Output must be outside the repository working tree")
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*\.zip", output.name):
        raise ValueError("Output filename must be a simple .zip name (letters, digits, dot, underscore, hyphen)")
    sidecar = output.with_name(output.name + ".sha256")
    if os.path.lexists(output) or os.path.lexists(sidecar):
        raise ValueError("Refusing to overwrite an existing ZIP or SHA256 sidecar")
    if not output.parent.is_dir():
        raise ValueError("Output directory must already exist")

    source, modes = read_committed_source(repo, commit)
    if MANIFEST in source or HISTORY in source:
        raise ValueError("Committed source collides with generated recovery metadata filenames")
    inventory = presentation_inventory(source)
    package = json.loads(source["package.json"])
    source[HISTORY] = git(repo, "log", "--date=iso-strict", "--pretty=format:%H %cI %s", commit) + b"\n"
    modes[HISTORY] = 0o644
    files = [{"path": name, "size": len(data), "sha256": sha256(data),
              "origin": "generated-history" if name == HISTORY else "git-archive"}
             for name, data in sorted(source.items())]
    manifest = {
        "schema": 1, "archive_root": ROOT,
        "created_at_utc": created.isoformat().replace("+00:00", "Z"),
        "source": {"repository": "https://github.com/hanparsco/hanpars", "canonical_branch": "main",
                   "requested_ref": ref, "commit": commit,
                   "tree": git(repo, "rev-parse", commit + "^{tree}").decode().strip(),
                   "commit_time": git(repo, "show", "-s", "--format=%cI", commit).decode().strip(),
                   "packaging": "git archive", "working_tree_changes_included": False},
        "toolchain": {"required_node_major": 22,
                      "package_manager": package["packageManager"], "astro": package["dependencies"]["astro"],
                      "install": "npx -y pnpm@11.25.0 install --frozen-lockfile",
                      "snapshot_python": platform.python_version(), "snapshot_node_observed": observed_node(repo),
                      "snapshot_git": git(repo, "--version").decode().strip()},
        "presentation": inventory,
        "file_count": len(files), "files": files,
        "manifest_scope": "Every ZIP file except RECOVERY-MANIFEST.json itself; paths relative to hanpars/. "
                          "The adjacent SHA256 sidecar covers the entire ZIP including this manifest.",
        "generated_files": [HISTORY, MANIFEST],
        "excluded": ["uncommitted/untracked files", "Git object database", "dependencies/build output",
                     "account-side Cloudflare bindings/secrets/settings", "GitHub and Google account state"],
    }
    manifest_bytes = (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
    # Exclusive creation protects against races, including names created after
    # the preflight check. On failure, remove only files this invocation created.
    zip_created = checksum_created = False
    try:
        with output.open("xb") as destination:
            zip_created = True
            with sidecar.open("xb") as checksum:
                checksum_created = True
                with zipfile.ZipFile(destination, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
                    for name, data in [*sorted(source.items()), (MANIFEST, manifest_bytes)]:
                        info = zipfile.ZipInfo(ROOT + name, created.timetuple()[:6])
                        info.create_system = 3
                        info.external_attr = (0o100000 | modes.get(name, 0o644)) << 16
                        info.compress_type = zipfile.ZIP_DEFLATED
                        archive.writestr(info, data, compresslevel=9)
                destination.flush()
                digest_state = hashlib.sha256()
                with output.open("rb") as completed_zip:
                    for chunk in iter(lambda: completed_zip.read(1024 * 1024), b""):
                        digest_state.update(chunk)
                digest = digest_state.hexdigest()
                checksum.write(f"{digest}  {output.name}\n".encode("utf-8"))
    except BaseException:
        if checksum_created:
            sidecar.unlink(missing_ok=True)
        if zip_created:
            output.unlink(missing_ok=True)
        raise
    return {"zip": str(output), "sha256_file": str(sidecar), "sha256": digest,
            "commit": commit, "created_at_utc": manifest["created_at_utc"],
            "file_count": len(files) + 1, "artwork_count": 56, "locked_file_count": 65,
            "working_tree_changes_included": False}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="Example: python3 scripts/create-recovery-snapshot.py --ref HEAD --output-dir /tmp/hanpars-recovery\n"
               "Create the output directory first. Outputs must be outside the working tree.\n"
               "HEAD means committed HEAD only: edits to this tool/docs are NOT included until committed.\n"
               "No overwrite is a local/workflow policy, not provider-enforced WORM or a signed attestation.")
    parser.add_argument("--repo", type=Path, default=Path(__file__).resolve().parents[1], help="Git working tree (default: this script's repository)")
    parser.add_argument("--ref", required=True, help="Explicit committed ref or full commit; resolved once to its full object ID")
    destination = parser.add_mutually_exclusive_group(required=True)
    destination.add_argument("--output", type=Path, help="New .zip path outside the working tree; existing ZIP/sidecar is an error")
    destination.add_argument("--output-dir", type=Path, help="Existing external directory; generate a unique UTC timestamp/full-commit filename")
    args = parser.parse_args(argv)
    try:
        result = create_snapshot(args.repo.resolve(), args.ref, args.output, args.output_dir)
    except (ValueError, OSError, KeyError, json.JSONDecodeError, tarfile.TarError, zipfile.BadZipFile) as error:
        parser.exit(1, f"Snapshot failed: {error}\n")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
