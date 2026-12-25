"""Prezentarea „Avata 2 sau drona construită?”. Prețuri verificate la 25 decembrie 2026."""
from pptx import Presentation
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches

from genereaza import (BUILDS, EUR, HEAD, HERE, NAVY, ORANGE, P, PAPER, RUST, SOFT, WHITE, Slide, lei, total)

BLUE = "1F5FA8"
STORE_AVATA = "https://store.dji.com/ro/product/dji-avata-2"
SPECS_AVATA = "https://www.dji.com/avata-2/specs"
SPECS_O4 = "https://www.dji.com/o4-air-unit/specs"
CARE = "https://shop.yellowstore.ro/accesorii-drone/dji-care-refresh-1-year-plan-avata-2"
MARK5 = "https://www.rotorama.com/product/geprc-mark5-o4-pro-dc-6s-pnp-s-gps"

# Avata 2 Fly More Combo (3 baterii) + telecomanda FPV
KIT = round(1019 * EUR)
KIT_TOTAL = KIT + P["rc3"][2]
# kitul cu Goggles N3 (Fly Smart Combo, 3 baterii), pentru buildurile cu N3
KIT_N3 = round(789 * EUR) + P["rc3"][2]
TOTALS = {name: total(drone) + total(ground) for name, _, drone, ground in BUILDS}
MARK5_LEI = round(615.99 * EUR)

# rândurile tabelului de componente: (nume, chei din P)
PARTS = [
    ("Cadru", ("cadru_s1", "cadru_v2", "cadru_pk5")),
    ("4 motoare", ("mot_velox", "mot_v2", "mot_v3")),
    ("Stack FC + ESC", ("st_taker", "st_sky", "st_mamba")),
    ("Elice", ("el4", "el6", "el8")),
    ("Video DJI O4", ("o4", "o4pro")),
    ("Buzzer, GPS, filtru", ("buz", "gps", "nd")),
    ("Ochelari", ("n3", "g3")),
    ("Telecomanda RC 3", ("rc3",)),
    ("4 baterii", ("bat_ov", "bat_cod", "bat_tat")),
    ("Încărcător", ("m7", "d6")),
    ("ShortSaver", ("ss",)),
]
AVATA_CELLS = ["în kit", "în kit", "în kit", "în kit", "integrat", "GPS în dronă", "în kit (Goggles 3)",
               lei(P["rc3"][2]), "3, în kit", "hub în kit", "nu e nevoie"]


def cover(prs):
    s = Slide(prs, "islanda-4338152", "Islanda, Europa, vară")
    s.box(1.6, 2.2, 10.13, 3.1, NAVY, .86)
    s.corners(1.42, 2.02, 10.49, 3.46, .85, .09, ORANGE)
    s.text(1.8, 2.7, 9.73, 1.1, "Avata 2 sau drona construită?", 46, WHITE, HEAD, align=PP_ALIGN.CENTER)
    s.text(1.8, 3.95, 9.73, .4, "Preț, zbor, reparații și reguli, puse față în față", 21, WHITE, align=PP_ALIGN.CENTER)
    s.text(1.8, 4.55, 9.73, .35, "Ambele cu telecomanda DJI FPV RC 3", 15, "FFC08A", align=PP_ALIGN.CENTER)
    s.finish()


def kit(prs):
    s = Slide(prs, "canada-29212006", "Montreal, Canada, toamnă")
    s.box(.55, .55, 6.2, 6.15, PAPER, .95)
    s.text(1.05, .9, 5.3, .75, "DJI Avata 2", 40, font=HEAD)
    s.text(1.05, 1.7, 5.3, .35, "Fly More Combo, cu 3 baterii", 19, RUST, bold=True)
    s.text(1.05, 2.3, 5.3, 2.0,
           "Drona, gata de zbor\nOchelarii DJI Goggles 3\nRC Motion 3 (controler prin mișcare)\n"
           "3 baterii și hub de încărcare\nGeantă de umăr", 17, gap=8)
    s.text(1.05, 4.35, 5.3, .6, lei(KIT_TOTAL), 36, RUST, HEAD)
    s.text(1.05, 5.05, 5.3, .3, f"Kit 1.019 € ({lei(KIT)}) + telecomanda RC 3 149 € ({lei(P['rc3'][2])})", 13, SOFT)
    s.text(1.05, 5.65, 5.3, .3, "Kitul, în magazinul oficial DJI", 14, BLUE, bold=True, link=STORE_AVATA)
    s.text(1.05, 6.05, 5.3, .3, "Telecomanda DJI RC 3", 14, BLUE, bold=True, link=P["rc3"][3])
    s.target("avata2", 7.45, .85, 5.0, 2.9)
    s.target("g3", 7.45, 4.3, 2.3, 2.0)
    s.target("rc3", 10.15, 4.3, 2.3, 2.0)
    s.finish()


def diy(prs):
    s = Slide(prs, "alpi-6052417", "Alpi, Europa, iarnă")
    s.box(.55, .55, 6.2, 6.15, PAPER, .95)
    s.text(1.05, .9, 5.3, .75, "Drona construită", 40, font=HEAD)
    s.text(1.05, 1.7, 5.3, .35, "Trei variante, preț complet", 19, RUST, bold=True)
    for i, (name, note) in enumerate((("Economic", "O4 și Goggles N3"), ("Mediu", "O4 Pro și Goggles N3"),
                                      ("Premium", "O4 Pro și Goggles 3"))):
        y = 2.35 + i * .95
        s.text(1.05, y, 3.0, .4, name, 22, font=HEAD)
        s.text(1.05, y + .45, 3.0, .3, note, 14, SOFT)
        s.text(4.0, y + .05, 2.25, .5, lei(TOTALS[name]), 24, RUST, HEAD, align=PP_ALIGN.RIGHT)
    s.text(1.05, 5.45, 5.3, .3, "Nu vrei să lipești? GEPRC Mark5 O4 Pro, gata făcută:", 13)
    s.text(1.05, 5.85, 5.3, .3, f"615,99 € (cam {lei(MARK5_LEI)}), doar drona, la Rotorama", 14, BLUE, bold=True,
           link=MARK5)
    s.target("mark5", 7.45, 1.55, 5.0, 3.6)
    s.box(7.31, 5.55, 5.28, .42, NAVY, .9)
    s.text(7.5, 5.55, 4.9, .42, "În poză: exemplu de 5″ asamblată (GEPRC Mark5)", 13, WHITE,
           align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    s.finish()


def build_slide(prs, index, photo, place, note):
    name, _, drone, ground = BUILDS[index]
    s = Slide(prs, photo, place)
    s.box(.55, .4, 12.23, 1.2, PAPER, .95)
    s.text(1.0, .52, 11.3, .6, f"Build {name.lower()}", 32, font=HEAD)
    s.text(1.0, 1.15, 11.3, .3, note, 13, SOFT)
    for x, head, keys in ((.55, "Drona", drone), (6.8, "Ce ții la sol", ground)):
        s.box(x, 1.8, 5.98, 4.3, PAPER, .95)
        s.text(x + .35, 1.95, 4, .4, head, 20, RUST, HEAD)
        for i, k in enumerate(keys):
            label, shop, value, url = P[k]
            y = 2.52 + i * .38
            s.text(x + .35, y, 3.3, .28, label, 13, link=url)
            s.text(x + 3.72, y + .01, .95, .26, shop, 11, SOFT)
            s.text(x + 4.65, y, 1.0, .28, lei(value), 13, bold=True, align=PP_ALIGN.RIGHT)
        s.text(x + .35, 5.62, 5.3, .35, f"Subtotal: {lei(total(keys))}", 18, RUST, HEAD, align=PP_ALIGN.RIGHT)
    kit_price, kit_name = (KIT_TOTAL, "Fly More") if name == "Premium" else (KIT_N3, "Fly Smart")
    diff = TOTALS[name] - kit_price
    goggles = "Goggles 3" if name == "Premium" else "Goggles N3"
    s.box(.55, 6.25, 10.4, .5, NAVY, .93)
    s.text(.85, 6.25, 10.0, .5,
           f"Total: {lei(TOTALS[name])}   |   Avata 2 {kit_name} cu {goggles} + RC 3: {lei(kit_price)}   |   "
           f"{'+' if diff > 0 else '−'}{lei(abs(diff))}", 15, WHITE, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    s.finish()


def parts_table(prs):
    s = Slide(prs, "nz-1467481", "Lake Wakatipu, Noua Zeelandă")
    s.box(.55, .4, 12.23, 6.35, PAPER, .96)
    s.text(1.0, .55, 11.3, .6, "Preț pe componentă", 30, font=HEAD)
    columns = [3.55, 5.75, 7.95, 10.15]
    for x, head in zip(columns, ("Economic", "Mediu", "Premium", "Avata 2")):
        s.text(x, 1.3, 2.0, .35, head, 17, RUST, HEAD)
    for i, ((label, keys), avata) in enumerate(zip(PARTS, AVATA_CELLS)):
        y = 1.82 + i * .37
        s.box(1.0, y - .07, 11.3, .01, "D5DCE1")
        s.text(1.0, y, 2.45, .28, label, 13, bold=True)
        for x, (name, _, drone, ground) in zip(columns, BUILDS):
            mine = [k for k in drone + ground if k in keys]
            cell = lei(total(mine)) if mine else "fără"
            if "n3" in mine or "o4" in mine or "o4pro" in mine or "g3" in mine:
                cell += {"n3": " (N3)", "g3": " (G3)", "o4": " (O4)", "o4pro": " (Pro)"}[mine[0]]
            s.text(x, y, 2.0, .28, cell, 13)
        s.text(columns[3], y, 2.0, .28, avata, 13)
    s.box(1.0, 5.92, 11.3, .03, ORANGE)
    s.text(1.0, 6.05, 2.45, .35, "Total", 18, font=HEAD)
    for x, value in zip(columns, [TOTALS[b[0]] for b in BUILDS] + [KIT_TOTAL]):
        s.text(x, 6.05, 2.0, .35, lei(value), 18, RUST, HEAD)
    s.text(columns[3], 6.42, 2.1, .25, f"cu N3: {lei(KIT_N3)}", 11, SOFT)
    s.finish()


def price(prs):
    s = Slide(prs, "maldive-28408430", "Atol, Maldive")
    s.box(.55, .55, 12.23, 6.15, PAPER, .95)
    s.text(1.05, .85, 11.3, .7, "Preț total, de la mic la mare", 36, font=HEAD)
    bars = sorted([
        ("Construită, economic", "Goggles N3", TOTALS["Economic"], False),
        ("Avata 2 Fly Smart", "Goggles N3", KIT_N3, True),
        ("Construită, mediu", "Goggles N3", TOTALS["Mediu"], False),
        ("Avata 2 Fly More", "Goggles 3", KIT_TOTAL, True),
        ("Construită, premium", "Goggles 3", TOTALS["Premium"], False),
    ], key=lambda b: b[2])
    top = max(b[2] for b in bars)
    for i, (name, goggles, value, is_avata) in enumerate(bars):
        y = 1.9 + i * .82
        s.text(1.05, y, 3.1, .32, name, 17, bold=True)
        s.text(1.05, y + .33, 3.1, .26, goggles, 12, SOFT)
        width = 6.0 * value / top
        s.box(4.3, y + .08, width, .42, ORANGE if is_avata else NAVY)
        s.text(4.45 + width, y + .1, 1.75, .38, lei(value), 20, RUST, HEAD)
    s.text(1.05, 6.12, 11.3, .3,
           "Cu telecomanda RC 3 peste tot. Fără transport; la cele construite mai adaugi unelte (cam 315 lei).",
           13, SOFT)
    s.finish()


def table(prs):
    s = Slide(prs, "sahara-30710158", "Sahara, Africa")
    s.box(.55, .55, 12.23, 6.15, PAPER, .96)
    s.text(1.05, .85, 11, .7, "Zbor și imagine", 36, font=HEAD)
    s.text(4.55, 1.8, 3.9, .35, "Avata 2", 19, RUST, HEAD)
    s.text(8.7, 1.8, 3.6, .35, "Construită, 5″", 19, RUST, HEAD)
    rows = [
        ("Viteză în mod manual", "68 km/h (limită în UE)", "peste 100 km/h"),
        ("Timp pe o baterie", "până la 23 min, ideal", "3–6 min"),
        ("Greutate", "377 g", "cam 600–700 g cu baterie"),
        ("Filmare", "4K la 100 fps, 1/1.3″", "4K la 120 fps, 1/1.3″ *"),
        ("Memorie", "46 GB în dronă", "4 GB + card microSD *"),
        ("Elice", "protejate de inele", "descoperite"),
        ("Stă singură pe loc", "da, cu senzori și GPS", "nu, o ții tu"),
    ]
    for i, (label, a, b) in enumerate(rows):
        y = 2.35 + i * .56
        s.box(1.05, y - .1, 11.23, .01, "D5DCE1")
        s.text(1.05, y, 3.3, .35, label, 16, bold=True)
        s.text(4.55, y, 3.9, .35, a, 16)
        s.text(8.7, y, 3.6, .35, b, 16)
    s.text(1.05, 6.25, 7.4, .28, "* Cu O4 Pro. La economic (O4): 4K la 60 fps, senzor 1/2″, 23 GB.", 12, SOFT)
    s.text(8.7, 6.25, 1.7, .28, "Avata 2: dji.com", 12, BLUE, link=SPECS_AVATA)
    s.text(10.5, 6.25, 1.7, .28, "O4: dji.com", 12, BLUE, link=SPECS_O4)
    s.finish()


def two_columns(prs, photo, place, title, columns, footer):
    s = Slide(prs, photo, place)
    s.box(.55, .55, 12.23, .95, PAPER, .95)
    s.text(1.0, .7, 11.3, .7, title, 36, font=HEAD)
    for x, head, items in ((.55, "Avata 2", columns[0]), (6.8, "Drona construită", columns[1])):
        s.box(x, 1.8, 5.98, 3.95, PAPER, .95)
        s.text(x + .45, 2.1, 5.1, .45, head, 24, RUST, HEAD)
        s.text(x + .45, 2.8, 5.1, 2.8, "\n".join(items), 16, gap=14)
    s.box(.55, 6.0, 9.0, .7, NAVY, .92)
    s.text(.85, 6.0, 8.5, .7, footer, 14, WHITE, anchor=MSO_ANCHOR.MIDDLE)
    s.finish()
    return s


def verdict(prs):
    s = Slide(prs, "romania-11921224", "Transfăgărășan, România, vară")
    s.box(.55, .55, 12.23, .95, PAPER, .95)
    s.text(1.0, .7, 11.3, .7, "Care ți se potrivește?", 36, font=HEAD)
    for x, head, items in (
            (.55, "Alege Avata 2 dacă", ["E prima ta dronă FPV", "Vrei să filmezi fără să lipești nimic",
                                        "Vrei zbor mai lung și elice protejate"]),
            (6.8, "Construiește dacă", ["Vrei viteză și freestyle", "Vrei să repari singur, cu piese ieftine",
                                        "Îți place să asamblezi și să reglezi"])):
        s.box(x, 1.8, 5.98, 2.75, PAPER, .95)
        s.corners(x + .12, 1.92, 5.74, 2.51, .5, .06, ORANGE)
        s.text(x + .5, 2.2, 5.0, .45, head, 24, font=HEAD)
        s.text(x + .5, 2.9, 5.0, 1.4, "\n".join(items), 16, gap=10)
    later = total(BUILDS[1][2]) + total(["bat_cod", "m7", "ss"])
    s.box(.55, 4.85, 12.23, 1.85, PAPER, .95)
    s.text(1.05, 5.1, 11.3, .45, "Recomandarea mea: începe cu Avata 2", 24, RUST, HEAD)
    s.text(1.05, 5.75, 11.3, .8,
           "Ochelarii Goggles 3 și telecomanda RC 3 merg și pe drona construită mai târziu.\n"
           f"La buildul mediu mai iei doar drona, bateriile, încărcătorul și ShortSaver: {lei(later)}.", 16, gap=4)
    s.finish()


def sources(prs):
    s = Slide(prs, "vietnam-6874911", "Vietnam, Asia")
    s.box(.55, .55, 8.6, 6.15, PAPER, .96)
    s.text(1.05, .9, 7.6, .65, "Surse", 34, font=HEAD)
    links = [
        ("Prețul kitului Avata 2: DJI Store România", STORE_AVATA),
        ("Specificații Avata 2: dji.com", SPECS_AVATA),
        ("Specificații O4 Pro: dji.com", SPECS_O4),
        ("Telecomanda DJI RC 3: DJI Store", P["rc3"][3]),
        ("Ochelarii DJI Goggles 3: DJI Store", P["g3"][3]),
        ("DJI Care Refresh, 1 an: Yellow Store", CARE),
        ("GEPRC Mark5 O4 Pro: Rotorama (închis 24.12–3.01)", MARK5),
    ]
    for i, (label, url) in enumerate(links):
        s.text(1.05, 1.85 + i * .42, 7.6, .3, label, 15, BLUE, bold=True, link=url)
    s.text(1.05, 4.95, 7.6, 1.5,
           "Piesele: linkurile sunt pe slide-urile fiecărui build.\n"
           "Poze produse: Yellow Store, Rotorama. Fundaluri: Pexels.\n"
           "Prețuri verificate pe 25.12.2026. 1 € ≈ 5,35 lei. Reguli: Regulamentul (UE) 2019/947.",
           13, SOFT, gap=6)
    s.finish()


def build():
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
    cover(prs)
    kit(prs)
    diy(prs)
    build_slide(prs, 0, "iarna-3509971", "Pădure, iarnă",
                "Cadrul cere un adaptor printat 3D pentru O4. O4: livrare din 30.12. Rotorama: închis până pe 3.01.")
    build_slide(prs, 1, "canada-19885873", "Lac în pădure, toamnă",
                "Echilibrul bun: imagine 4K cu O4 Pro. Rotorama: închis până pe 3.01.")
    build_slide(prs, 2, "norvegia-32160255", "Geiranger, Norvegia, vară",
                "Cele mai bune piese: O4 Pro și Goggles 3. Rotorama: închis până pe 3.01.")
    parts_table(prs)
    price(prs)
    table(prs)
    two_columns(prs, "iarna-29848041", "Pădure înghețată, iarnă", "Când te lovești", (
        ["Inelele apără elicele la atingeri", "Modul Turtle o întoarce dacă aterizează pe spate",
         "Stricăciunile mari merg în service DJI", "DJI Care Refresh, 1 an: cam 310 lei"],
        ["Elicele și brațele iau loviturile", "Set nou de elice: 15 lei", "Motor nou: 50–100 lei",
         "Schimbi singur piesa, cu letconul"]),
        "Indiferent ce alegi: exersează întâi în simulator, cu telecomanda RC 3.")
    two_columns(prs, "australia-2218649", "Coastă, vară", "Reguli în România", (
        ["Are clasa C1: categoria A1", "Poți zbura mai aproape de oameni, dar nu intenționat deasupra lor",
         "Niciodată peste mulțimi", "Maximum 120 m înălțime"],
        ["Fără clasă, peste 250 g: categoria A3", "Cel puțin 150 m de case și zone populate",
         "Fără oameni străini în apropiere", "Maximum 120 m înălțime"]),
        "La ambele: înregistrare la AACR, examen online A1/A3 și un observator când porți ochelarii.")
    verdict(prs)
    sources(prs)
    prs.save(HERE / "avata2-vs-construita.pptx")


if __name__ == "__main__":
    build()
    print("kit", KIT_TOTAL, "kit N3", KIT_N3, TOTALS)
