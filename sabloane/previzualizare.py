"""Randează .pptx-ul și lipește câte o planșă (copertă + componentă) pentru fiecare șablon."""
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
NAMES = {"A": "Ochelari DJI", "B": "OSD analog", "C": "Țintă blocată", "D": "Atlas din aer"}

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", tmp,
                    str(HERE / "sabloane-drona-fpv.pptx")], check=True, capture_output=True)
    subprocess.run(["pdftoppm", "-png", "-r", "96", f"{tmp}/sabloane-drona-fpv.pdf", f"{tmp}/p"], check=True)
    pages = [Image.open(p).convert("RGB") for p in sorted(Path(tmp).glob("p-*.png"))]
    font = ImageFont.truetype(str(Path.home() / ".fonts" / "f1.ttf"), 40)
    for f in Path.home().glob(".fonts/*.ttf"):
        if ImageFont.truetype(str(f)).getname() == ("Barlow", "Bold"):
            font = ImageFont.truetype(str(f), 40)
    for i, (key, name) in enumerate(NAMES.items()):
        a, b = pages[2 * i], pages[2 * i + 1]
        sheet = Image.new("RGB", (a.width, 70 + a.height * 2 + 16), "white")
        ImageDraw.Draw(sheet).text((20, 10), f"Șablon {key}: {name}", fill="black", font=font)
        sheet.paste(a, (0, 70))
        sheet.paste(b, (0, 70 + a.height + 16))
        sheet.save(HERE / f"sablon-{key}.png", optimize=True)
