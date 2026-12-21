#!/usr/bin/env python3
"""Find where each official question sits in its paper PDF.

    python3 tmua/tools/build_question_pages.py     (needs papers/ downloaded)

Writes data/question_pages.json: for every paper, 20 entries
[page, top, bottom, *extra_pages], where top/bottom are fractions of the page
height. The app uses them to show one question, cropped from the PDF the
student added on their own device. Only page numbers and positions are stored,
never question text.

Question numbers are found with `pdftotext -bbox`: the left-most words in the
margin that read 1, 2, 3... (or "1.", "2." in the specimen papers). The 2016
papers use fonts with no text mapping, so there the numbers are the wide glyphs
in the number column, taken in reading order. A paper must yield exactly 20.
"""
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORD = re.compile(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>')
BOTTOM = 0.93  # below this is the page footer


def pages_of(pdf):
    out = subprocess.run(["pdftotext", "-bbox", str(pdf), "-"], capture_output=True, text=True, check=True).stdout
    pages = []
    for pg in out.split("<page ")[1:]:
        h = float(re.search(r'height="([\d.]+)"', pg).group(1))
        words = [(float(x), float(y) / h, float(x2) - float(x), t) for x, y, x2, _, t in WORD.findall(pg)]
        pages.append(words)
    return pages


def page_bottom(words):
    """Just above the page footer (page number, copyright line)."""
    foot = [y for x, y, w, t in words if y > 0.85]
    return round(min(min(foot) - 0.006, BOTTOM), 3) if foot else BOTTOM


def numbers(pages):
    """(page, y) of question numbers 1..20, by reading order."""
    found = []
    for pi, words in enumerate(pages, 1):
        for x, y, w, t in sorted(words, key=lambda v: v[1]):
            if x > 85:
                continue
            m = re.fullmatch(r"(\d{1,2})\.?", t)
            if m and int(m.group(1)) == len(found) + 1:
                found.append((pi, y))
    if len(found) == 20:
        return found
    # No usable text (2016): the number glyphs are the wide words in the number column.
    found = []
    col = min((x for words in pages[2:] for x, y, w, t in words if 4 < w < 14 and y < 0.9 and not t.isascii() and t != "©"), default=None)
    for pi, words in enumerate(pages, 1):
        for x, y, w, t in sorted(words, key=lambda v: v[1]):
            if col is not None and abs(x - col) < 1 and 4 < w < 14 and y < 0.9 and not t.isascii():
                found.append((pi, y))
    return found


def main():
    papers = ROOT / "papers"
    links = json.loads((ROOT / "data" / "paper_links.json").read_text())["papers"]
    result, bad = {}, []
    for pid, l in links.items():
        pdf = papers / l["paper"]
        if not pdf.exists():
            sys.exit(f"missing {pdf}: run tools/fetch_papers.py first")
        pages = pages_of(pdf)
        nums = numbers(pages)
        if len(nums) != 20:
            bad.append(f"{pid}: found {len(nums)} question numbers")
            continue
        entries = []
        for i, (pg, y) in enumerate(nums):
            top = max(0.0, round(y - 0.012, 3))
            nxt = nums[i + 1] if i < 19 else None
            if nxt and nxt[0] == pg:
                entries.append([pg, top, round(nxt[1] - 0.012, 3)])
                continue
            # runs to the bottom of the page, plus any non-blank pages before the next question
            extra = []
            if nxt:
                extra = [p for p in range(pg + 1, nxt[0]) if len(pages[p - 1]) > 12]
            entries.append([pg, top, page_bottom(pages[pg - 1]), *extra])
        result[pid] = entries
    if bad:
        sys.exit("\n".join(bad))
    out = ROOT / "data" / "question_pages.json"
    out.write_text(json.dumps({
        "_note": "Where each official question sits in its paper PDF: [page, top, bottom, extra pages...], top/bottom as fractions of page height. Positions only, no question text. Built by tools/build_question_pages.py.",
        "papers": result}, separators=(",", ":")).replace('],"', '],\n"') + "\n")
    print(f"wrote {out} for {len(result)} papers")


if __name__ == "__main__":
    main()
