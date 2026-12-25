"""Prezentarea „Drona FPV de 5 inch” (stil C + D). Prețuri verificate la 25 decembrie 2026."""
from pathlib import Path

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Emu, Inches, Pt

HERE = Path(__file__).parent
FOTO, PIESE = HERE / "foto", HERE / "piese"
HEAD, BODY = "DM Serif Display", "Figtree"
INK, SOFT, PAPER, NAVY, ORANGE, RUST, WHITE = "14222B", "55656F", "FBFCFD", "0E1B2E", "FF7A1A", "A8461C", "FFFFFF"
EUR = 5.35  # lei, curs BNR 11.12.2026 (aproximativ)

IFLY = "https://iflyfpv.ro/produs/"
ROTO = "https://www.rotorama.com/product/"
DJI = "https://store.dji.com/ro/product/"
DRON = "https://dronshop.ro/"

# cheie: (nume scurt, magazin, preț lei, link)
P = {
    "cadru_s1": ("Cadru TBS Source One V6", "Rotorama", 196, ROTO + "tbs-source-one-v6"),
    "cadru_v2": ("Cadru IFlyFPV 5″ V2 O3", "iFlyFPV", 320, IFLY + "iflyfpv-frame-5-v2-o3/"),
    "cadru_pk5": ("Cadru TryingFly PK5DC V1", "iFlyFPV", 340, IFLY + "tryingfly-frame-5-pk5-dc-v1-o3/"),
    "mot_velox": ("4 × motor VELOX V2207 1950KV", "iFlyFPV", 200, IFLY + "velox-v2207-v2-0/"),
    "mot_v2": ("4 × motor PACER V2 P2207", "iFlyFPV", 320, IFLY + "pacer-v2-p2207/"),
    "mot_v3": ("4 × motor PACER v3 P2207", "iFlyFPV", 400, IFLY + "pacer-v3-p2207/"),
    "st_taker": ("Stack GEPRC Taker F405 50A", "Rotorama", 387, ROTO + "geprc-taker-f405-50a-bls"),
    "st_sky": ("Stack Skystars F7 + KO45", "iFlyFPV", 508, IFLY + "skystars-f7-ko45-blheli_32-30x30/"),
    "st_mamba": ("Stack MAMBA MK4 F722 45A", "iFlyFPV", 572, IFLY + "mamba-mk4-f722-app-stack/"),
    "el4": ("4 seturi elice Gemfan 51363", "iFlyFPV", 60, IFLY + "f4-freestyle4s-durable-3-51363/"),
    "el6": ("6 seturi elice Gemfan 51363", "iFlyFPV", 90, IFLY + "f4-freestyle4s-durable-3-51363/"),
    "el8": ("8 seturi elice Gemfan 51363", "iFlyFPV", 120, IFLY + "f4-freestyle4s-durable-3-51363/"),
    "o4": ("DJI O4 Air Unit", "Dronshop", 699, DRON + "dji-o4-air-unit"),
    "o4pro": ("DJI O4 Air Unit Pro (249 €)", "DJI Store", 1332, DJI + "dji-o4-air-unit-pro"),
    "nd": ("Filtru ND pentru O4 Pro", "iFlyFPV", 50, IFLY + "geprc-filtru-nd-upgraded-dji-o4-air-unit-pro/"),
    "buz": ("Buzzer Flywoo Finder", "iFlyFPV", 49, IFLY + "flywoo-finder-v1-0-w-led-buzzer/"),
    "gps": ("GPS FlyfishRC M10 Mini", "Rotorama", 88, ROTO + "flyfish-m10-mini-gps"),
    "n3": ("DJI Goggles N3 (269 €)", "DJI Store", 1439, DJI + "dji-goggles-n3"),
    "g3": ("DJI Goggles 3 (659 €)", "DJI Store", 3526, DJI + "dji-goggles-3"),
    "rc3": ("Telecomanda DJI RC 3 (149 €)", "DJI Store", 797, DJI + "dji-fpv-remote-controller-3"),
    "bat_ov": ("4 × baterie Ovonic 6S 1300", "iFlyFPV", 432, IFLY + "ovonic-1300mah-6s-100c-xt60-2/"),
    "bat_cod": ("4 × baterie Coddar 6S 1300", "iFlyFPV", 562, IFLY + "coddar-1300mah-6s-110c-xt60/"),
    "bat_tat": ("4 × baterie Tattu R-Line 6S 1480", "Rotorama", 792, ROTO + "tattu-r-line-1480mah-6s-150c-v5"),
    "m7": ("Încărcător ToolkitRC M7AC", "Rotorama", 484, ROTO + "toolkitrc-m7ac"),
    "d6": ("Încărcător HOTA D6 Pro", "Rotorama", 595, ROTO + "hota-d6-pro"),
    "ss": ("VIFLY ShortSaver V2", "iFlyFPV", 76, IFLY + "vifly-shortsaver-v2/"),
}

BUILDS = [
    ("Economic", "Primii pași, cu O4 simplu și Goggles N3",
     ["cadru_s1", "mot_velox", "st_taker", "el4", "o4", "buz"], ["n3", "rc3", "bat_ov", "m7", "ss"]),
    ("Mediu", "Echilibrul bun: imagine 4K cu O4 Pro",
     ["cadru_v2", "mot_v2", "st_sky", "el6", "o4pro", "nd", "buz", "gps"], ["n3", "rc3", "bat_cod", "m7", "ss"]),
    ("Premium", "Cele mai bune: O4 Pro și Goggles 3",
     ["cadru_pk5", "mot_v3", "st_mamba", "el8", "o4pro", "nd", "buz", "gps"], ["g3", "rc3", "bat_tat", "d6", "ss"]),
]


def total(keys):
    return sum(P[k][2] for k in keys)


def lei(v):
    return f"{v:,}".replace(",", ".") + " lei"


def rgb(h):
    return RGBColor.from_string(h)


class Slide:
    used = []  # fotografiile folosite, pentru slide-ul de surse

    def __init__(self, prs, photo, place):
        self.used.append(photo)
        self.s = prs.slides.add_slide(prs.slide_layouts[6])
        self.s.shapes.add_picture(str(FOTO / f"{photo}.jpg"), 0, 0, prs.slide_width, prs.slide_height)
        self.place = place

    def box(self, x, y, w, h, color=WHITE, alpha=1.0):
        sh = self.s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
        sh.shadow.inherit = False
        sh.line.fill.background()
        sh.fill.solid()
        sh.fill.fore_color.rgb = rgb(color)
        if alpha < 1:
            clr = sh.fill._xPr.find(qn("a:solidFill"))[0]
            clr.append(clr.makeelement(qn("a:alpha"), {"val": str(int(alpha * 100000))}))
        return sh

    def text(self, x, y, w, h, content, size=17, color=INK, font=BODY, bold=False,
             align=PP_ALIGN.LEFT, spacing=1.0, gap=0, link=None, anchor=MSO_ANCHOR.TOP):
        tb = self.s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.vertical_anchor = anchor
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Emu(0)
        for i, line in enumerate(content.split("\n")):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            p.alignment = align
            p.line_spacing = spacing
            p.space_after = Pt(gap)
            r = p.add_run()
            r.text = line
            f = r.font
            f.name, f.size, f.bold = font, Pt(size), bold
            f.color.rgb = rgb(color)
            if link:
                r.hyperlink.address = link
        return tb

    def corners(self, x, y, w, h, arm=0.6, t=0.025, color=WHITE):
        for cx, sx in ((x, 1), (x + w, -1)):
            for cy, sy in ((y, 1), (y + h, -1)):
                self.box(cx if sx > 0 else cx - arm, cy if sy > 0 else cy - t, arm, t, color)
                self.box(cx if sx > 0 else cx - t, cy if sy > 0 else cy - arm, t, arm, color)

    def finish(self, tag_left=False):
        """Colțurile vizorului și eticheta cu locul fotografiei."""
        self.corners(.22, .22, 12.89, 7.06)
        w = .25 + .105 * len(self.place)
        x = .5 if tag_left else 12.85 - w
        self.box(x, 6.82, w, .3, NAVY, .7)
        self.text(x, 6.82, w, .3, self.place, 12, WHITE, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)

    def fit(self, name, x, y, w, h):
        """Poza unei piese, centrată în dreptunghi, fără deformare."""
        path = PIESE / f"{name}.png"
        iw, ih = Image.open(path).size
        k = min(w / iw, h / ih)
        self.s.shapes.add_picture(str(path), Inches(x + (w - iw * k) / 2), Inches(y + (h - ih * k) / 2),
                                  Inches(iw * k), Inches(ih * k))

    def target(self, name, x, y, w, h):
        """Piesa încadrată ca o țintă urmărită în ochelari."""
        self.box(x, y, w, h, WHITE)
        self.fit(name, x + .25, y + .25, w - .5, h - .5)
        self.corners(x - .14, y - .14, w + .28, h + .28, .75, .08, ORANGE)


def card_slide(prs, photo, place, title, blocks, right=False, width=6.3):
    """Card alb cu titlu și câteva idei: [(titlu mic, explicație)]."""
    s = Slide(prs, photo, place)
    x = 13.333 - .55 - width if right else .55
    s.box(x, .55, width, 6.15, PAPER, .95)
    s.text(x + .5, .9, width - .9, .8, title, 38, font=HEAD)
    step = 4.65 / max(len(blocks), 1)
    for i, (head, body) in enumerate(blocks):
        y = 1.95 + i * step
        s.text(x + .5, y, width - .9, .3, head, 17, RUST, bold=True)
        s.text(x + .5, y + .34, width - .9, step - .4, body, 14, INK, spacing=1.05)
    s.finish(tag_left=right)
    return s


def part_slide(prs, photo, place, image, title, what, specs, price, note, links):
    s = Slide(prs, photo, place)
    s.box(.55, .55, 6.2, 6.15, PAPER, .95)
    s.text(1.05, .9, 5.3, .75, title, 38, font=HEAD)
    s.text(1.05, 1.68, 5.3, 1.25, what, 17, spacing=1.1)
    s.text(1.05, 2.95, 5.3, 1.3, specs, 14, SOFT, spacing=1.05, gap=5)
    s.text(1.05, 4.34, 5.3, .5, price, 28, RUST, HEAD)
    s.text(1.05, 4.87, 5.3, .3, note, 12, SOFT)
    for i, (label, url) in enumerate(links):
        s.text(1.05, 5.27 + i * .34, 5.3, .3, label, 13, "1F5FA8", bold=True, link=url)
    s.target(image, 7.45, 1.55, 5.0, 3.9)
    s.finish()
    return s


def build():
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)

    # 1. copertă
    s = Slide(prs, "romania-11921224", "Transfăgărășan, România, vară")
    s.box(2.0, 2.2, 9.33, 3.1, NAVY, .86)
    s.corners(1.82, 2.02, 9.69, 3.46, .85, .09, ORANGE)
    s.text(2.2, 2.65, 8.93, 1.15, "Drona FPV de 5 inch", 66, WHITE, HEAD, align=PP_ALIGN.CENTER)
    s.text(2.2, 3.95, 8.93, .4, "Piese, prețuri și builduri cu livrare în București", 21, WHITE, align=PP_ALIGN.CENTER)
    s.text(2.2, 4.55, 8.93, .35, "Sistem DJI O4, ochelari DJI și telecomanda DJI FPV RC 3", 15, "FFC08A",
           align=PP_ALIGN.CENTER)
    s.finish()

    # 2. de ce FPV
    s = Slide(prs, "maldive-28859943", "Maldive, Asia")
    s.box(.55, .55, 12.23, 1.2, PAPER, .95)
    s.text(1.0, .82, 11.3, .7, "De ce FPV și nu o dronă normală?", 36, font=HEAD)
    for x, head, body in (
            (.55, "Drona FPV", "Vezi prin ochelari ca și cum ai sta în ea\nO controlezi tu, complet: viraje, loopinguri, dive\nDepășește 100 km/h\nO construiești și o repari singur\nZbor scurt: 3–6 minute pe baterie"),
            (6.8, "Drona normală (ex. DJI Mini)", "O privești pe ecranul telecomenzii\nSe stabilizează singură, cu GPS și senzori\nZboară liniștit, pentru filmări lente\nDe obicei se repară în service\nZbor lung: peste 30 de minute")):
        s.box(x, 2.0, 5.98, 3.85, PAPER, .94)
        s.text(x + .45, 2.3, 5.1, .4, head, 22, RUST, HEAD)
        s.text(x + .45, 2.95, 5.2, 2.8, body, 15, gap=12)
    s.box(.55, 6.05, 8.6, .62, NAVY, .9)
    s.text(.85, 6.05, 8.2, .62, "FPV = „First Person View”, adică vezi la persoana întâi.", 15, WHITE, anchor=MSO_ANCHOR.MIDDLE)
    s.finish()

    # 3. componentele
    s = Slide(prs, "islanda-4338152", "Islanda, Europa, vară")
    s.box(.55, .55, 12.23, 6.15, PAPER, .95)
    s.text(1.05, .9, 11, .7, "Din ce e făcută o dronă FPV", 38, font=HEAD)
    groups = [
        ("Pe dronă", [("Cadrul", "scheletul"), ("4 motoare", "mușchii"), ("Stack FC + ESC", "creierul și puterea"),
                      ("4 elice", "aripile"), ("DJI O4", "ochiul și antena"), ("Buzzer și GPS", "ca s-o găsești")]),
        ("În mâna ta", [("Ochelari DJI", "vezi în direct"), ("DJI RC 3", "telecomanda"), ("Baterii LiPo 6S", "energia"),
                        ("Încărcător", "umple bateriile"), ("ShortSaver", "siguranța"), ("Unelte", "letcon, șurubelnițe")]),
    ]
    for gi, (head, items) in enumerate(groups):
        x = 1.05 + gi * 5.9
        s.text(x, 1.95, 5, .35, head, 20, RUST, HEAD)
        for i, (name, role) in enumerate(items):
            y = 2.55 + i * .64
            s.box(x, y + .08, .16, .03, ORANGE)
            s.box(x, y + .08, .03, .16, ORANGE)
            s.text(x + .32, y, 2.3, .35, name, 17, bold=True)
            s.text(x + 2.75, y + .02, 2.7, .35, role, 15, SOFT)
    s.finish()

    # 4–6. riscuri, reguli, de știut
    card_slide(prs, "sahara-30710158", "Sahara, Africa", "Riscuri", [
        ("Elicele taie", "Scoate elicele când configurezi drona pe masă. Nu o ridica niciodată cu bateria conectată și motoarele armate."),
        ("Bateriile LiPo pot lua foc", "Încarcă-le în geantă ignifugă, supravegheat. Nu folosi baterii umflate sau înțepate."),
        ("Pierzi drona", "Semnal pierdut sau baterie goală. Setează failsafe și pune buzzer."),
        ("Bani", "Prăbușirile sunt normale: ține elice și un motor de rezervă."),
    ])
    card_slide(prs, "iarna-1438761", "Pădure de brazi, iarnă", "Reguli în România", [
        ("Te înregistrezi la AACR", "Obligatoriu pentru drone cu cameră (uas.caa.ro). Lipești codul primit pe dronă. Taxa: circa 20 €."),
        ("Faci examenul A1/A3", "Curs și test online, gratuite."),
        ("Drona construită de tine: categoria A3", "Cel puțin 150 m de case și zone populate, maximum 120 m înălțime, fără oameni în jur."),
        ("Cu ochelari ai nevoie de observator", "O persoană lângă tine care ține drona în câmpul vizual."),
        ("În București", "Zone restricționate și aeroporturi: verifică harta zonelor și zboară în afara orașului."),
    ], right=True, width=6.6)
    card_slide(prs, "amazon-17025853", "Amazon, America de Sud", "Înainte să cumperi", [
        ("Începe în simulator", "Liftoff sau VelociDrone, cu telecomanda RC 3 legată la calculator. 10–20 de ore te scapă de multe piese rupte."),
        ("Trebuie să lipești cu letconul", "Motoarele și cablurile se lipesc pe placă."),
        ("Cere o mână de ajutor", "Un pilot FPV cu experiență îți poate verifica primul build."),
        ("Asigurare și ploaie", "Asigurarea e obligatorie peste 20 kg; verifică totuși dacă ai răspundere civilă. Electronica nu e impermeabilă."),
    ])

    # 7–17. componentele
    part_slide(prs, "vietnam-6874911", "Vietnam, Asia", "cadru", "Cadrul",
               "Scheletul din fibră de carbon pe care prinzi tot. Trebuie să fie rezistent, fiindcă el ia loviturile.",
               "Elice de 5,1″, motoare cu prindere 16 × 16 mm\nStack 30,5 × 30,5 mm\nCamera O4 Pro are 20 mm: cadrul trebuie să o accepte",
               "196 – 340 lei", "În poză: IFlyFPV 5″ V2 O3",
               [("TBS Source One V6, 196 lei (Rotorama)", P["cadru_s1"][3]),
                ("IFlyFPV 5″ V2, 320 lei (iFlyFPV)", P["cadru_v2"][3]),
                ("TryingFly PK5DC, 340 lei (iFlyFPV)", P["cadru_pk5"][3])])
    part_slide(prs, "australia-36016910", "Yeppoon, Australia", "motor", "Motoarele",
               "Cele 4 motoare învârt elicele. Ele dau viteza și forța.",
               "Mărime 2207: partea care învârte are 22 mm lățime și 7 mm înălțime\n1950KV pentru baterie 6S\nAi nevoie de 4, ideal și unul de rezervă",
               "200 – 400 lei / 4 buc.", "În poză: T-Motor PACER V2 P2207",
               [("VELOX V2207, 50 lei bucata", P["mot_velox"][3]),
                ("PACER V2 P2207, 80 lei bucata", P["mot_v2"][3]),
                ("PACER v3 P2207, 100 lei bucata", P["mot_v3"][3])])
    part_slide(prs, "patagonia-40735640", "Patagonia, Argentina", "stack", "Stack FC + ESC",
               "Două plăci una peste alta. FC este creierul care ține drona dreaptă. ESC trimite curentul la motoare.",
               "Format 30,5 × 30,5 mm, baterie 6S\nCel puțin 45 A pe motor\nAre ieșire de 5–10 V care alimentează sistemul O4",
               "387 – 572 lei", "În poză: Skystars F7 + KO45",
               [("GEPRC Taker F405 50A, 387 lei", P["st_taker"][3]),
                ("Skystars F7 + KO45, 508 lei", P["st_sky"][3]),
                ("MAMBA MK4 F722 45A, 572 lei", P["st_mamba"][3])])
    part_slide(prs, "maldive-3293187", "Insulă tropicală", "elice", "Elicele",
               "Împing aerul și ridică drona. Sunt piesa pe care o schimbi cel mai des.",
               "5,1″, 3 pale (model 51363)\nUn set = 4 elice: 2 pe dreapta și 2 pe stânga\nCumpără din start 4–8 seturi",
               "15 lei / set", "Gemfan F4 Freestyle4S, mai multe culori",
               [("Cumpără de la iFlyFPV", P["el4"][3])])
    part_slide(prs, "africa-6624568", "Cape Town, Africa de Sud", "o4pro", "Sistemul video DJI O4",
               "Camera și emițătorul de pe dronă. Trimite imaginea în ochelari și primește comenzile de la RC 3, deci nu îți trebuie receptor separat.",
               "O4 Pro (în poză): filmează 4K, 7,4–26,4 V\nO4 simplu: mic și ușor, dar numai 3,7–13,2 V. Nu îl lega direct la baterie!\nPrețul include camera și antenele",
               "O4 Pro: 1.332 lei", "249 € la DJI. O4 simplu: 699 lei la Dronshop",
               [("O4 Air Unit Pro, magazinul oficial DJI", P["o4pro"][3]),
                ("O4 Air Unit, Dronshop", P["o4"][3])])
    part_slide(prs, "canada-19885873", "Lac în pădure, toamnă", "rc3", "Telecomanda DJI RC 3",
               "Cu ea pilotezi. Manșa stângă dă gazul și rotește drona, manșa dreaptă o înclină.",
               "Se leagă direct cu O4 și cu ochelarii\nÎn Betaflight alegi protocolul SBUS\nMerge numai cu sisteme digitale DJI",
               "797 lei", "149 € în magazinul oficial DJI (F64 și iDrones: circa 795–800 lei)",
               [("Cumpără de la DJI Store", P["rc3"][3])])

    # ochelari
    s = Slide(prs, "nz-1467481", "Lake Wakatipu, Noua Zeelandă")
    s.box(.55, .4, 12.23, .95, PAPER, .95)
    s.text(1.0, .55, 11.3, .7, "Ochelarii: N3 sau Goggles 3?", 34, font=HEAD)
    for x, img, name, price, body, url in (
            (.75, "n3", "DJI Goggles N3", "1.439 lei (269 €)",
             "Un ecran LCD 1080p, 60 Hz, câmp 54°\nMerg peste ochelarii de vedere\nBaterie integrată, până la 2,7 ore\nAlegerea bună pentru început", P["n3"][3]),
            (6.93, "g3", "DJI Goggles 3", "3.526 lei (659 €)",
             "Două ecrane OLED 1080p, 100 Hz, câmp 44°\nReglaj de dioptrii, de la +2 la −6\nCompacți, imagine mai contrastată\nPentru cine vrea maximum", P["g3"][3])):
        s.target(img, x + .14, 1.72, 5.38, 2.25)
        s.box(x, 4.25, 5.65, 2.45, PAPER, .95)
        s.text(x + .35, 4.42, 3, .4, name, 21, font=HEAD)
        s.text(x + 2.9, 4.45, 2.45, .35, price, 17, RUST, bold=True, align=PP_ALIGN.RIGHT)
        s.text(x + .35, 4.95, 5, 1.3, body, 13, gap=3)
        s.text(x + .35, 6.3, 5, .3, "Cumpără de la DJI Store", 13, "1F5FA8", bold=True, link=url)
    s.finish()

    part_slide(prs, "iarna-29848041", "Pădure înghețată, iarnă", "baterie", "Bateria LiPo",
               "Dă energie la tot. „6S” înseamnă 6 celule legate, cam 22 V. Cu cât are mai mulți mAh, cu atât zbori mai mult, dar e mai grea.",
               "6S, 1300–1500 mAh, mufă XT60\nUn zbor: 3–6 minute\nIa cel puțin 4 baterii\nPăstreaz-o la 3,8 V pe celulă",
               "108 – 198 lei / buc.", "În poză: Coddar 6S 1300 mAh",
               [("Ovonic 1300, 108 lei (iFlyFPV)", P["bat_ov"][3]),
                ("Coddar 1300, 140 lei (iFlyFPV)", P["bat_cod"][3]),
                ("Tattu R-Line 1480, 198 lei (Rotorama)", P["bat_tat"][3])])
    part_slide(prs, "sua-9227744", "Canion din deșert", "incarcator", "Încărcătorul",
               "Încarcă bateria și egalează celulele între ele (balansare). Alege unul care merge direct la priză.",
               "LiPo 6S, mod „balance charge”\nÎncarcă la 1C: 1300 mAh înseamnă 1,3 A\nPune bateria în geantă ignifugă",
               "484 – 595 lei", "În poză: ToolkitRC M7AC, 100 W la priză",
               [("ToolkitRC M7AC, 484 lei (90,39 €)", P["m7"][3]),
                ("HOTA D6 Pro, 595 lei (111,29 €)", P["d6"][3])])
    part_slide(prs, "islanda-4072840", "Islanda, vară", "gps", "Buzzer și GPS",
               "Buzzerul țipă ca să găsești drona în iarbă, chiar dacă a sărit bateria. GPS-ul o poate aduce spre casă dacă pierzi semnalul.",
               "Buzzer cu baterie proprie: foarte recomandat\nGPS M10: opțional, dar util la distanță\nGPS Rescue se configurează în Betaflight",
               "de la 49 lei", "În poză: GPS FlyfishRC M10 Mini",
               [("Buzzer Flywoo Finder, 49 lei (iFlyFPV)", P["buz"][3]),
                ("GPS FlyfishRC M10, 88 lei (Rotorama)", P["gps"][3])])
    part_slide(prs, "vietnam-9761821", "Hoàng Su Phì, Vietnam", "shortsaver", "ShortSaver și unelte",
               "ShortSaver taie curentul dacă ai lipit greșit, înainte să se ardă ceva. Folosește-l la prima alimentare.",
               "Letcon SEQURE SI012 PRO MAX: 165 lei\nSet șurubelnițe hex: 150 lei\nCositor, flux, coliere și bandă dublu adezivă",
               "76 lei", "În poză: VIFLY ShortSaver V2",
               [("VIFLY ShortSaver V2", P["ss"][3]),
                ("Letcon și unelte (iFlyFPV)", "https://iflyfpv.ro/scule-si-unelte/")])

    # compatibilitate
    card_slide(prs, "patagonia-21822256", "El Chaltén, Patagonia, iarnă", "Se potrivesc între ele?", [
        ("Cadru și motoare", "Prindere 16 × 16 mm la toate cadrele și motoarele alese."),
        ("Cadru și stack", "Toate stack-urile sunt 30,5 × 30,5 mm."),
        ("Cadru și cameră", "V2 și PK5DC primesc camera O4 Pro (20 mm). Pentru O4 simplu pe Source One ai nevoie de un adaptor printat 3D."),
        ("Curent", "Baterie 6S cu XT60. O4 simplu se leagă la 5 V de pe FC, nu la baterie."),
        ("Control video", "O4 și O4 Pro merg cu Goggles N3, Goggles 3 și RC 3."),
    ], width=6.8)

    # builduri
    photos = [("iarna-3509971", "Pădure, iarnă", "australia-2218649", "Coastă, vară"),
              ("canada-29212006", "Montreal, Canada, toamnă", "maldive-28408430", "Atol, Maldive"),
              ("alpi-6052417", "Alpi, Europa, iarnă", "norvegia-32160255", "Geiranger, Norvegia, vară")]
    for (name, sub, drone, ground), (ph1, pl1, ph2, pl2) in zip(BUILDS, photos):
        for keys, part, ph, pl in ((drone, "drona", ph1, pl1), (ground, "ce ții la sol", ph2, pl2)):
            s = Slide(prs, ph, pl)
            s.box(1.2, .5, 10.93, 6.2, PAPER, .95)
            s.corners(1.06, .36, 11.21, 6.48, .75, .08, ORANGE)
            s.text(1.75, .78, 9.8, .6, f"Build {name.lower()}: {part}", 32, font=HEAD)
            s.text(1.75, 1.45, 9.8, .3, sub, 14, SOFT)
            step = min(.6, 3.9 / len(keys))
            for i, k in enumerate(keys):
                label, shop, price, url = P[k]
                y = 2.0 + i * step
                s.text(1.75, y, 5.6, .32, label, 16, link=url)
                s.text(7.45, y + .02, 2.0, .3, shop, 13, SOFT)
                s.text(9.5, y, 2.05, .32, lei(price), 16, bold=True, align=PP_ALIGN.RIGHT)
                s.box(1.75, y + step - .1, 9.8, .01, "D5DCE1")
            if part == "drona":
                s.text(1.75, 6.05, 9.8, .45, f"Drona: {lei(total(drone))}", 24, RUST, HEAD, align=PP_ALIGN.RIGHT)
            else:
                s.text(1.75, 6.1, 4.6, .3, f"Drona {lei(total(drone))} + la sol {lei(total(ground))}", 13, SOFT)
                s.text(6.4, 6.02, 5.15, .5, f"Total: {lei(total(drone) + total(ground))}", 26, RUST, HEAD,
                       align=PP_ALIGN.RIGHT)
            s.finish()

    # comparație
    s = Slide(prs, "primavara-3908916", "Câmpuri cu flori, primăvară")
    s.box(.55, .55, 12.23, .95, PAPER, .95)
    s.text(1.0, .7, 11.3, .7, "Ce build aleg?", 36, font=HEAD)
    why = ["Vrei să vezi dacă îți place. Imagine bună, cost minim.",
           "Recomandarea mea: O4 Pro filmează 4K și piesele țin mult.",
           "Vrei cea mai bună imagine în ochelari și nu te uiți la preț."]
    for i, ((name, _, drone, ground), note) in enumerate(zip(BUILDS, why)):
        x = .55 + i * 4.16
        s.box(x, 1.85, 3.91, 4.55, PAPER, .95)
        s.corners(x + .12, 1.97, 3.67, 4.31, .5, .06, ORANGE)
        s.text(x + .2, 2.35, 3.5, .5, name, 30, font=HEAD, align=PP_ALIGN.CENTER)
        s.text(x + .2, 3.15, 3.5, .7, lei(total(drone) + total(ground)), 34, RUST, HEAD, align=PP_ALIGN.CENTER)
        s.text(x + .4, 4.15, 3.1, 1.0, note, 15, align=PP_ALIGN.CENTER, spacing=1.1)
        s.text(x + .4, 5.45, 3.1, .5, "Ochelari: " + ("Goggles 3" if name == "Premium" else "Goggles N3") +
               "\nVideo: " + ("O4" if name == "Economic" else "O4 Pro"), 13, SOFT, align=PP_ALIGN.CENTER)
    s.box(.55, 6.47, 7.2, .38, NAVY, .92)
    s.text(.8, 6.54, 6.9, .3, "Fără transport, unelte și geantă de baterii. 1 € ≈ 5,35 lei.", 12, WHITE)
    s.finish()

    # asamblare, conectare, primul zbor
    card_slide(prs, "vietnam-40061409", "Sapa, Vietnam", "Asamblarea, pas cu pas", [
        ("1. Cadrul și motoarele", "Montezi brațele, apoi motoarele. Șuruburile nu trebuie să atingă bobinele."),
        ("2. Stack-ul", "Pe amortizoarele de cauciuc, cu săgeata FC-ului spre față. Lipești motoarele, XT60 și condensatorul."),
        ("3. Sistemul O4", "Camera în față, modulul în spate, antenele departe de elice."),
        ("4. Verificarea", "Fără elice, prima alimentare prin ShortSaver."),
        ("5. La final", "Buzzer, GPS, curea de baterie și abia apoi elicele."),
    ], width=6.8)
    card_slide(prs, "iarna-1427513", "Drum prin zăpadă, iarnă", "Conectarea O4 și setările", [
        ("Cablurile O4", "Roșu: alimentare. Negru: masă. Alb: la TX de pe FC. Gri: la RX de pe FC. Galben: la SBUS. Maro: masă de semnal."),
        ("Betaflight, Ports", "MSP pe portul serial al O4 și „Serial RX” pe portul SBUS."),
        ("Betaflight, Receiver", "Mod serial, protocol SBUS. Pune „Arm” pe un comutator al RC 3."),
        ("Betaflight, OSD", "Alege formatul HD ca datele să apară în ochelari."),
        ("Activare", "Activează și actualizează O4, ochelarii și RC 3 cu DJI Assistant 2."),
    ], right=True, width=6.8)
    card_slide(prs, "maldive-30037452", "Plajă tropicală", "Primul zbor", [
        ("Acasă", "Baterii încărcate, elice strânse și în sensul corect, failsafe testat fără elice."),
        ("Pe câmp", "Loc deschis, departe de oameni și case. Observatorul lângă tine."),
        ("În aer", "Începe în modul Angle, jos și aproape. Treci la Acro după ce exersezi în simulator."),
        ("La aterizare", "Aterizează când celula ajunge la 3,5 V."),
    ])

    # magazine
    s = Slide(prs, "vietnam-14025263", "Vietnam, răsărit")
    s.box(.55, .55, 8.4, 6.15, PAPER, .95)
    s.text(1.05, .9, 7.4, .7, "De unde cumperi", 38, font=HEAD)
    shops = [
        ("Magazinul oficial DJI", "Ochelari, RC 3, O4 Pro: în stoc și de regulă cel mai ieftin.", "https://store.dji.com/ro"),
        ("iFlyFPV", "Piese FPV din România, curier Sameday sau Cargus, 2–3 zile.", "https://iflyfpv.ro"),
        ("Rotorama (Cehia)", "Livrează în România cu 8,19 €. Închis 24.12–3.01.", "https://www.rotorama.com"),
        ("Dronshop", "O4 simplu în stoc, livrare de la 23 lei.", "https://dronshop.ro"),
        ("F64 și Yellow Store", "Alternative DJI; verifică stocul (multe la precomandă).", "https://www.f64.ro"),
    ]
    for i, (name, note, url) in enumerate(shops):
        y = 1.9 + i * .84
        s.text(1.05, y, 7.4, .32, name, 17, "1F5FA8", bold=True, link=url)
        s.text(1.05, y + .34, 7.5, .3, note, 14, INK)
    s.text(1.05, 6.25, 7.5, .3, "Prețuri și stoc verificate pe 25 decembrie 2026. Verifică din nou înainte să comanzi.", 12, SOFT)
    s.finish()

    # surse
    s = Slide(prs, "sua-30348238", "Canyonlands, SUA")
    s.box(.55, .55, 12.23, 6.15, PAPER, .96)
    s.text(1.05, .85, 11, .6, "Surse", 30, font=HEAD)
    used = list(dict.fromkeys(Slide.used))
    s.text(1.05, 1.6, 11, .3, "Fotografii aeriene: Pexels (licență gratuită), pexels.com/photo/ + numărul", 14, bold=True)
    ids = [f.rsplit("-", 1)[1] for f in used]
    for c in range(5):
        chunk = ids[c * 7:(c + 1) * 7]
        for i, pid in enumerate(chunk):
            s.text(1.05 + c * 2.2, 2.05 + i * .28, 2.0, .26, pid, 12, "1F5FA8",
                   link=f"https://www.pexels.com/photo/{pid}/")
    s.text(1.05, 4.2, 11, 1.9,
           "Pozele pieselor: paginile produselor de la iFlyFPV, Rotorama și Yellow Store (linkurile de pe slide-uri).\n"
           "Prețuri: paginile magazinelor, 25.12.2026. Curs: 1 € ≈ 5,35 lei (BNR, 11.12.2026).\n"
           "Reguli: Regulamentul (UE) 2019/947 și ghiduri despre înregistrarea la AACR. Verifică pe caa.ro.\n"
           "Conectarea O4: manualul DJI O4 Air Unit.", 13, gap=8, spacing=1.05)
    s.finish()

    prs.save(HERE / "drona-fpv-5-inch.pptx")


if __name__ == "__main__":
    build()
    for name, _, drone, ground in BUILDS:
        print(name, total(drone), total(ground), total(drone) + total(ground))
