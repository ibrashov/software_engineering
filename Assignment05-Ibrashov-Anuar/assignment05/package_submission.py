"""Build SHA-256 MANIFEST.json and Assignment05-Ibrashov-Anuar.zip without node_modules/dist/caches."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import json

ROOT = Path(__file__).parent
PROJECT = ROOT.parent
EXCLUDED = {"node_modules", "dist", "__pycache__", ".vite", "_report_render.html"}


def collect(directory: Path, acc: list[Path]) -> None:
    for item in sorted(directory.iterdir()):
        if item.name in EXCLUDED:
            continue
        if item.is_dir():
            collect(item, acc)
        else:
            acc.append(item)


def main() -> None:
    files: list[Path] = []
    collect(ROOT, files)

    baseline_files = [
        str(p.relative_to(ROOT)).replace("\\", "/")
        for p in sorted((ROOT / "baseline").rglob("*"))
        if p.is_file()
    ]
    final_files = [
        str(p.relative_to(ROOT)).replace("\\", "/")
        for p in sorted((ROOT / "final").rglob("*"))
        if p.is_file()
    ]

    sha256_map = {
        str(f.relative_to(ROOT)).replace("\\", "/"): hashlib.sha256(f.read_bytes()).hexdigest()
        for f in files
        if f.name != "MANIFEST.json"
    }

    manifest_data = {
        "assignment": "Software Engineering - Assignment #05",
        "student": "Ibrashov Anuar",
        "repository": "https://github.com/ibrashov/software_engineering",
        "bolt_workspace": "https://bolt.new/~/sb1-mh6keblv",
        "baseline_commit": (ROOT / "evidence" / "baseline-commit.txt").read_text(encoding="utf-8").strip(),
        "baseline_file_count": len(baseline_files),
        "final_file_count": len(final_files),
        "sha256": sha256_map,
    }
    manifest_path = ROOT / "MANIFEST.json"
    manifest_path.write_text(json.dumps(manifest_data, indent=2), encoding="utf-8")

    archive = PROJECT / "Assignment05-Ibrashov-Anuar.zip"
    with ZipFile(archive, "w", ZIP_DEFLATED) as zf:
        for f in files:
            if f.name != "MANIFEST.json":
                zf.write(f, "assignment05/" + str(f.relative_to(ROOT)).replace("\\", "/"))
        zf.write(manifest_path, "assignment05/MANIFEST.json")

    with ZipFile(archive) as zf:
        assert zf.testzip() is None, "Corrupt ZIP archive!"
        print(f"Verified archive: {archive.name} ({len(zf.namelist())} files, {archive.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
