"""Add the independent microscope and Human studies to the hosted application."""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCUMENT = b'<!doctype html>\n<html lang="en">'
HOSTED = b'<!doctype html>\n<html lang="en" data-cell-stack>'
PAGE_LOOKUP = (b'    let html = pages.get(name);\n'
               b"    if (!html) throw new Error('The embedded section is missing: ' + name);\n")
STUDIES = {"index.html", "entry.js", "plates.js", "flow.js", "cases.js", "plates.css", "table.html",
           "thumbs.js", "heart.webp"}
STUDIES |= {"art/" + key + ".png" for key in ("cage", "cavity", "heart", "brain", "kidney", "abdomen")}
STUDIES |= {"atlas/" + key + ".bin" for key in ("heads", "reference", "bones", "limbs", "axial", "torso", "frog", "cockroach")}


def files(folder):
    names = set()
    for path in folder.rglob("*"):
        if path.is_symlink():
            raise ValueError(f"Unexpected symlink in web delivery: {path}")
        if path.is_file():
            names.add(path.relative_to(folder).as_posix())
    return names


def stage(base, output, check=False, root=ROOT):
    """Keep the original download and every content-addressed asset byte-identical."""
    index = (base / "index.html").read_bytes()
    tag = b'<script id="bioq-manifest" type="application/json">'
    if not index.startswith(DOCUMENT) or index.count(tag) != 1:
        raise ValueError("Unexpected Biology web document")
    manifest = json.loads(index.split(tag, 1)[1].split(b"</script>", 1)[0])
    assets = {entry["external"] for entry in manifest["assets"].values()}
    if manifest.get("delivery") != "web" or not assets or not all(
            re.fullmatch(r"assets/web/[0-9a-f]{24}\.[A-Za-z0-9]+", name) for name in assets):
        raise ValueError("Unexpected Biology web asset manifest")
    original = assets | {"index.html", "404.html", "CNAME", ".nojekyll", "bioq-og.jpg",
                         "downloads/biology-entelloq-offline.html"}
    if files(base) != original:
        raise ValueError("Unexpected or missing files in the original web build")
    source = root / "src/human"
    if files(source) != STUDIES | {"host-hook.js"} or index.count(PAGE_LOOKUP) != 1:
        raise ValueError("Unexpected Human lab asset set or host integration point")
    hook = (source / "host-hook.js").read_text(encoding="utf-8").encode("utf-8")
    expected = original | {"microscopy.html"} | {"dissection/" + name for name in STUDIES}
    existing = files(output)
    if existing - expected or (check and existing != expected):
        raise ValueError("Unexpected or missing files in the staged web build")
    for name in sorted(expected):
        if name == "index.html":
            data = HOSTED + index[len(DOCUMENT):]
            data = data.replace(PAGE_LOOKUP, PAGE_LOOKUP + hook + b"\n", 1)
        elif name.startswith("dissection/"):
            data = (source / name.split("/", 1)[1]).read_bytes()
        elif name == "microscopy.html":
            data = (root / name).read_bytes()
        else:
            data = (base / name).read_bytes()
        target = output / name
        if check:
            if target.read_bytes() != data:
                raise ValueError(f"Stale staged file: {name}")
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", type=Path, help="Checked build-single-file.py --web output")
    parser.add_argument("--output", type=Path, default=ROOT / "web-dist")
    parser.add_argument("--check", action="store_true", help="Verify all staged bytes without writing")
    args = parser.parse_args()
    try:
        stage(args.base, args.output, args.check)
    except (OSError, ValueError, KeyError) as error:
        parser.exit(1, str(error) + "\n")
    print("Verified" if args.check else "Staged", "Biology web delivery:", args.output)
