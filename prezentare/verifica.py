"""Verifică în PDF-ul randat că fiecare cuvânt stă într-un chenar, cu margine."""
import re
import subprocess
import sys
from pathlib import Path

from pptx import Presentation

HERE = Path(__file__).parent
MARGIN = 0.1  # inch
NAME = sys.argv[1] if len(sys.argv) > 1 else "drona-fpv-5-inch"

prs = Presentation(HERE / f"{NAME}.pptx")
xml = subprocess.run(["pdftotext", "-bbox", str(HERE / f"{NAME}.pdf"), "-"],
                     capture_output=True, text=True, check=True).stdout
pages = re.findall(r"<page [^>]*>(.*?)</page>", xml, re.S)
assert len(pages) == len(prs.slides)
bad = 0
for n, (slide, page) in enumerate(zip(prs.slides, pages), 1):
    cards = []
    for sh in slide.shapes:
        if sh.shape_type == 1 and sh.width > 914400 * .8 and sh.height > 914400 * .25:
            cards.append(tuple(v / 914400 for v in (sh.left, sh.top, sh.left + sh.width, sh.top + sh.height)))
    words = [(*(float(v) / 72 for v in m[:4]), m[4]) for m in
             re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>', page)]
    for x0, y0, x1, y1, w in words:
        m = 0.02 if y0 > 6.7 else MARGIN  # eticheta cu locul e mică intenționat
        if not any(x0 >= a + m and x1 <= c - m and y0 >= b - .02 and y1 <= d - m + .02 for a, b, c, d in cards):
            bad += 1
            print(f"slide {n}: «{w}» iese din chenar (x {x0:.2f}-{x1:.2f}, y {y0:.2f}-{y1:.2f})")
    for i, a in enumerate(words):  # suprapuneri de text
        for b in words[i + 1:]:
            dx = min(a[2], b[2]) - max(a[0], b[0])
            dy = min(a[3], b[3]) - max(a[1], b[1])
            if dx > .04 and dy > .06:
                bad += 1
                print(f"slide {n}: «{a[4]}» se suprapune cu «{b[4]}»")
print("Probleme:", bad)
