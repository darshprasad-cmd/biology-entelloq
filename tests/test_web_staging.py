"""Verify the separate hosted microscope, the portable boundary and release freshness."""
import base64
import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
import zlib

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("stage_web", ROOT / "scripts/stage-web.py")
WEB = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(WEB)


class WebStaging(unittest.TestCase):
    def test_full_published_stack_is_preserved(self):
        page = (ROOT / "microscopy.html").read_bytes()
        data = page.split(b'<script id="data" type="application/json">')[1].split(b"</script>")[0]
        sections = json.loads(data)
        self.assertEqual(len(sections), 60)
        # Original cells3d TIFF pinned in learning-tools-source/biology/assets/provenance.json.
        # Decoded little-endian uint16 sample order is Z, channel, Y, X.
        digest = hashlib.sha256()
        for section in sections:
            raw = zlib.decompress(base64.b64decode(section, validate=True))
            self.assertEqual(len(raw), 2 * 256 * 256 * 2)
            digest.update(raw)
        self.assertEqual(digest.hexdigest(), "194c613aed62b3337ba505c19b308a81c7a117c51d3edf3c4a558c7baf34ca0c")

    def test_exact_file_set_and_read_only_freshness_check(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            base, out = root / "original", root / "web-dist"
            asset = "assets/web/" + "a" * 24 + ".png"
            manifest = {"delivery": "web", "assets": {"a": {"external": asset}}}
            index = (b'<!doctype html>\n<html lang="en"><script id="bioq-manifest" type="application/json">'
                     + json.dumps(manifest).encode() + b"</script>" + WEB.PAGE_LOOKUP + b"</html>")
            download = "downloads/biology-entelloq-offline.html"
            files = {"index.html": index, "404.html": b"redirect", "CNAME": b"example.org",
                     ".nojekyll": b"", "bioq-og.jpg": b"cover", download: b"portable", asset: b"image"}
            for name, data in files.items():
                (base / name).parent.mkdir(parents=True, exist_ok=True)
                (base / name).write_bytes(data)
            (root / "microscopy.html").write_bytes(b"stack")
            source = root / "src/human"
            for name in WEB.STUDIES | {"host-hook.js"}:
                (source / name).parent.mkdir(parents=True, exist_ok=True)
                (source / name).write_bytes(name.encode())
            WEB.stage(base, out, root=root)
            self.assertEqual(WEB.files(out), set(files) | {"microscopy.html"} |
                             {"dissection/" + name for name in WEB.STUDIES})
            self.assertEqual((out / "index.html").read_bytes(), index.replace(b'lang="en"', b'lang="en" data-cell-stack')
                             .replace(WEB.PAGE_LOOKUP, WEB.PAGE_LOOKUP + b"host-hook.js\n"))
            self.assertEqual((out / download).read_bytes(), b"portable")
            WEB.stage(base, out, check=True, root=root)
            for name in ("index.html", "microscopy.html", "dissection/table.html",
                         "dissection/art/brain.png", "dissection/atlas/torso.bin", download, asset):
                with self.subTest(name=name):
                    target = out / name
                    original = target.read_bytes()
                    target.write_bytes(b"stale")
                    with self.assertRaisesRegex(ValueError, "Stale staged file"):
                        WEB.stage(base, out, check=True, root=root)
                    self.assertEqual(target.read_bytes(), b"stale")
                    target.write_bytes(original)
            for folder in (out, base):
                extra = folder / "unexpected.html"
                extra.write_bytes(b"leftover")
                with self.assertRaisesRegex(ValueError, "Unexpected or missing"):
                    WEB.stage(base, out, check=True, root=root)
                extra.unlink()
