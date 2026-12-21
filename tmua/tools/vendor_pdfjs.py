#!/usr/bin/env python3
"""Copy PDF.js (legacy build, works on older Safari) into app/vendor/pdfjs/.

    npm pack pdfjs-dist@3.11.174 && tar xzf pdfjs-dist-3.11.174.tgz
    python3 tmua/tools/vendor_pdfjs.py package

PDF.js renders the official papers that the student adds from their own
device; the papers themselves are never bundled.
"""
import pathlib
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    pkg = pathlib.Path(sys.argv[1])
    out = ROOT / "app" / "vendor" / "pdfjs"
    out.mkdir(parents=True, exist_ok=True)
    for f in ("pdf.min.js", "pdf.worker.min.js"):
        shutil.copy(pkg / "legacy" / "build" / f, out / f)
    shutil.copy(pkg / "LICENSE", out / "LICENSE")
    print(f"PDF.js copied to {out}")


if __name__ == "__main__":
    main()
