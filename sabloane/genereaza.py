"""Construiește cele 4 șabloane (copertă + slide de componentă) într-un singur .pptx."""
from pathlib import Path

from PIL import Image, ImageDraw
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Emu, Inches, Pt

from peisaje import render

HERE = Path(__file__).parent
ART = HERE / "fundaluri"
ART.mkdir(exist_ok=True)


def rgb(h):
    return RGBColor.from_string(h)


def motor(path):
    """Desen provizoriu de motor, fundal transparent."""
    s = 1200
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((230, 640, 970, 940), fill=(28, 31, 36, 255))
    d.rectangle((230, 470, 970, 790), fill=(44, 48, 55, 255))
    for x in range(268, 940, 96):
        d.rounded_rectangle((x, 520, x + 52, 770), 24, fill=(184, 110, 52, 255))
        for y in range(535, 765, 18):
            d.line((x + 4, y, x + 48, y), fill=(128, 72, 30, 255), width=5)
    d.ellipse((230, 320, 970, 620), fill=(86, 93, 104, 255))
    d.ellipse((330, 362, 870, 578), fill=(58, 63, 72, 255))
    d.rounded_rectangle((560, 190, 640, 470), 16, fill=(196, 201, 208, 255))
    d.ellipse((515, 430, 685, 510), fill=(160, 166, 176, 255))
    for x, y in ((420, 440), (780, 440), (600, 548), (480, 530), (720, 530)):
        d.ellipse((x - 20, y - 12, x + 20, y + 12), fill=(24, 26, 30, 255))
    im.crop((180, 150, 1020, 970)).save(path)


class Slide:
    def __init__(self, prs, bg):
        self.s = prs.slides.add_slide(prs.slide_layouts[6])
        self.s.shapes.add_picture(str(bg), 0, 0, prs.slide_width, prs.slide_height)

    def box(self, x, y, w, h, color="FFFFFF", alpha=1.0, shape=MSO_SHAPE.RECTANGLE, line=None):
        sh = self.s.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
        sh.shadow.inherit = False
        if color is None:
            sh.fill.background()
        else:
            sh.fill.solid()
            sh.fill.fore_color.rgb = rgb(color)
            if alpha < 1:
                clr = sh.fill._xPr.find(qn("a:solidFill"))[0]
                a = clr.makeelement(qn("a:alpha"), {"val": str(int(alpha * 100000))})
                clr.append(a)
        if line:
            sh.line.color.rgb = rgb(line)
            sh.line.width = Pt(1.25)
        else:
            sh.line.fill.background()
        return sh

    def scrim(self, color, edge, x=0, y=0, w=13.333, h=7.5):
        """Degradeu transparent (PNG), opac spre `edge`: "jos", "sus" sau "stanga"."""
        n = 256
        ramp = [int(255 * .86 * (i / (n - 1)) ** 1.3) for i in range(n)]
        if edge != "jos":
            ramp.reverse()
        alpha = Image.new("L", (1, n))
        alpha.putdata(ramp)
        if edge == "stanga":
            alpha = alpha.transpose(Image.Transpose.TRANSPOSE)
        im = Image.new("RGB", alpha.size, "#" + color)
        im.putalpha(alpha)
        path = ART / f"degradeu-{color}-{edge}.png"
        im.resize((640, 360)).save(path)
        self.s.shapes.add_picture(str(path), Inches(x), Inches(y), Inches(w), Inches(h))

    def text(self, x, y, w, h, content, font, size, color="FFFFFF", bold=False,
             align=PP_ALIGN.LEFT, spacing=1.0, anchor=MSO_ANCHOR.TOP):
        tb = self.s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.vertical_anchor = anchor
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Emu(0)
        for i, line in enumerate(content.split("\n")):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            p.alignment = align
            p.line_spacing = spacing
            r = p.add_run()
            r.text = line
            f = r.font
            f.name, f.size, f.bold = font, Pt(size), bold
            f.color.rgb = rgb(color)

    def corners(self, x, y, w, h, arm=0.55, t=0.055, color="FFFFFF"):
        """Cele patru colțuri în formă de L."""
        for cx, sx in ((x, 1), (x + w, -1)):
            for cy, sy in ((y, 1), (y + h, -1)):
                self.box(cx if sx > 0 else cx - arm, cy if sy > 0 else cy - t, arm, t, color)
                self.box(cx if sx > 0 else cx - t, cy if sy > 0 else cy - arm, t, arm, color)

    def picture(self, path, x, y, h):
        self.s.shapes.add_picture(str(path), Inches(x), Inches(y), height=Inches(h))


SPECS = "Mărime: 2207 (stator 22 × 7 mm)\nKV: 1750–1950 pentru baterie 6S\nBucăți necesare: 4"
WHY = "Învârt elicele și țin drona în aer.\nCu cât sunt mai puternice, cu atât\naccelerează mai repede."


def build():
    bgs = {}
    for i, (name, kind, seed) in enumerate((
            ("a1", "iarna", 7), ("a2", "tropic", 21), ("b1", "desert", 5), ("b2", "iarna", 31),
            ("c1", "toamna", 11), ("c2", "desert", 44), ("d1", "tropic", 8), ("d2", "toamna", 3))):
        bgs[name] = ART / f"{name}.jpg"
        render(kind, seed, bgs[name])
    mot = ART / "motor.png"
    motor(mot)

    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)

    # A — Ochelari DJI: alb curat, OSD discret
    head, body = "Barlow Condensed SemiBold", "Barlow"
    s = Slide(prs, bgs["a1"])
    s.scrim("0A1420", "jos", y=2.6, h=4.9)
    s.corners(.35, .35, 12.63, 6.8)
    s.text(.75, .68, 3, .35, "24.8V  6S", body, 15, bold=True)
    s.text(5.2, .68, 2.9, .35, "O4  1080p/100", body, 15, bold=True, align=PP_ALIGN.CENTER)
    s.text(9.6, .68, 3, .35, "04:12", body, 15, bold=True, align=PP_ALIGN.RIGHT)
    s.text(.9, 4.45, 11, 1.2, "Drona FPV de 5 inch", head, 76)
    s.text(.92, 5.75, 8, .5, "Piese, prețuri și builduri pentru România", body, 22)
    s.text(9.0, 6.5, 3.6, .3, "Alpi, iarnă", body, 12, align=PP_ALIGN.RIGHT)

    s = Slide(prs, bgs["a2"])
    s.box(.75, 1.0, 5.6, 5.5, "0A1420", .72)
    s.corners(.35, .35, 12.63, 6.8)
    s.text(1.15, 1.4, 4.8, .9, "Motoarele", head, 54)
    s.text(1.15, 2.55, 4.9, 1.2, WHY, body, 17, spacing=1.15)
    s.text(1.15, 4.0, 4.9, 1.1, SPECS, body, 15, "C9DAEA", spacing=1.25)
    s.text(1.15, 5.45, 4.9, .6, "Preț: ___ lei / set de 4", head, 30)
    s.picture(mot, 7.5, 1.6, 4.4)

    # B — OSD analog: imagine de DVR
    mono = "Share Tech Mono"
    s = Slide(prs, bgs["b1"])
    s.scrim("120A04", "jos", y=2.6, h=4.9)
    s.corners(.35, .35, 12.63, 6.8, .7, .08, "FFE45C")
    s.box(.78, .76, .17, .17, "FF3B30", shape=MSO_SHAPE.OVAL)
    s.text(1.08, .68, 3, .35, "REC  02:47", mono, 18)
    s.text(9.6, .68, 3, .35, "RSSI 99", mono, 18, align=PP_ALIGN.RIGHT)
    for x in (5.55, 7.03):
        s.box(x, 3.04, .75, .035, "FFFFFF")
    s.box(6.64, 3.04, .06, .06, "FFFFFF")
    s.text(.9, 4.6, 11.6, 1.0, "DRONA FPV DE 5 INCH", mono, 62, "FFE45C")
    s.text(.92, 5.75, 9, .4, "Piese, prețuri și builduri pentru România", mono, 21)
    s.text(9.0, 6.5, 3.6, .3, "SAHARA, VARĂ", mono, 14, align=PP_ALIGN.RIGHT)

    s = Slide(prs, bgs["b2"])
    s.scrim("05080C", "stanga", w=9.5)
    s.corners(.35, .35, 12.63, 6.8, .7, .08, "FFE45C")
    s.text(1.0, 1.05, 6, .8, "MOTOARELE", mono, 48, "FFE45C")
    s.text(1.0, 2.3, 5.6, 1.2, WHY, mono, 18, spacing=1.15)
    s.text(1.0, 3.95, 5.6, 1.2, SPECS, mono, 17, spacing=1.3)
    s.text(1.0, 5.75, 5.6, .5, "PREȚ: ___ LEI / SET", mono, 28, "FFE45C")
    s.picture(mot, 7.6, 1.7, 4.1)

    # C — Țintă blocată: fișă tehnică + piesa încadrată
    head, body, acc = "Chakra Petch", "Barlow", "FF7A1A"
    s = Slide(prs, bgs["c1"])
    s.box(.75, 4.35, 8.4, 2.45, "0E1B2E", .9)
    s.corners(.35, .35, 12.63, 6.8, .65, .07)
    s.text(1.15, 4.65, 7.8, .9, "Drona FPV de 5 inch", head, 46, bold=True)
    s.text(1.15, 5.65, 7.6, .4, "Piese, prețuri și builduri pentru România", body, 20, "FFB374")
    s.text(1.15, 6.25, 7.6, .3, "Canada, toamnă", body, 13, "B8C6DA")

    s = Slide(prs, bgs["c2"])
    s.box(.75, .75, 5.5, 6.0, "0E1B2E", .92)
    s.corners(.35, .35, 12.63, 6.8, .65, .07)
    s.text(1.2, 1.2, 4.8, .8, "Motoarele", head, 46, bold=True)
    s.text(1.2, 2.35, 4.7, 1.2, WHY, body, 17, spacing=1.15)
    s.text(1.2, 3.9, 4.7, 1.2, SPECS, body, 15, "B8C6DA", spacing=1.3)
    s.text(1.2, 5.5, 4.7, .5, "___ lei", head, 34, acc, bold=True)
    s.text(1.2, 6.2, 4.7, .3, "Magazin: ___", body, 14, "B8C6DA")
    s.box(7.55, 1.55, 4.5, 4.4, "FFFFFF", .22)
    s.corners(7.55, 1.55, 4.5, 4.4, .8, .09, acc)
    s.picture(mot, 7.95, 1.9, 3.7)

    # D — Atlas din aer: editorial, mult spațiu
    head, body = "DM Serif Display", "Figtree"
    s = Slide(prs, bgs["d1"])
    s.scrim("04202A", "sus", h=4.6)
    s.corners(.45, .45, 12.43, 6.6, .9, .025)
    s.text(1.0, 1.05, 11.33, 1.2, "Drona FPV de 5 inch", head, 70, align=PP_ALIGN.CENTER)
    s.text(1.0, 2.35, 11.33, .5, "Piese, prețuri și builduri pentru România", body, 21, align=PP_ALIGN.CENTER)
    s.text(.95, 6.5, 4, .3, "Thailanda, vară", body, 14)

    s = Slide(prs, bgs["d2"])
    s.box(.45, .45, 6.0, 6.6, "FBFCFD", .95)
    s.corners(.45, .45, 12.43, 6.6, .9, .025)
    ink = "14222B"
    s.text(1.15, 1.2, 4.8, .9, "Motoarele", head, 52, ink)
    s.text(1.15, 2.45, 4.8, 1.2, WHY, body, 17, ink, spacing=1.2)
    s.text(1.15, 4.0, 4.8, 1.2, SPECS, body, 15, "4A5C66", spacing=1.35)
    s.text(1.15, 5.7, 4.8, .6, "___ lei / set de 4", head, 30, "A8461C")
    s.picture(mot, 7.7, 1.55, 4.4)
    s.text(8.4, 6.5, 4, .3, "Vermont, toamnă", body, 14, align=PP_ALIGN.RIGHT)

    prs.save(HERE / "sabloane-drona-fpv.pptx")


if __name__ == "__main__":
    build()
