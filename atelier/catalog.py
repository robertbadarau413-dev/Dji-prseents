"""Construiește piese.json pentru atelierul 3D. Prețul și stocul vin din datele descărcate de la magazine.

Folosire: python3 catalog.py <folderul cu iflyfpv.json și rot3.json>
"""
import json
import sys
from pathlib import Path

DATA = Path(sys.argv[1])
IFLY = {p["id"]: p for p in json.loads((DATA / "iflyfpv.json").read_text())}
ROTO = json.loads((DATA / "rot3.json").read_text())
EUR = 5.35  # lei, curs BNR aproximativ, 11.12.2026
PARTS, IMGS = [], {}


def add(slot, pid, name, src, specs, note="", **data):
    """src: număr = id iFlyFPV, text = slug Rotorama, tuplu = (magazin, lei, euro, link, poză locală)."""
    if isinstance(src, int):
        p = IFLY[src]
        assert p["stock"], name
        shop, lei, eur, url, img = "iFlyFPV", round(float(p["price"]), 2), None, p["url"], p["img"][0]
    elif isinstance(src, str):
        p = ROTO[src]
        assert p["stock"] == "In Stock", name
        eur = float(p["eur"].replace(",", "."))
        shop, lei, url, img = "Rotorama", round(eur * EUR), "https://www.rotorama.com/product/" + src, p["img"][0]
    else:
        shop, lei, eur, url, img = src
    div = data.pop("div", 1)  # pachete de mai multe bucăți: prețul pe bucată
    if div > 1:
        lei, eur = round(lei / div, 2), eur and round(eur / div, 2)
    IMGS[pid] = img
    PARTS.append({"slot": slot, "id": pid, "name": name, "shop": shop, "lei": lei, "eur": eur, "url": url,
                  "specs": specs, "note": note, **data})


# ---------------------------------------------------------------- cadre
# st: prinderi stack (mm), dia: elicea maximă (inch), vid: sisteme video acceptate, geo: forma 3D
O4P, O4S = "o4pro", "o4"


def frame(pid, name, src, g, geo, wb, arm, st, dia, vid, extra, note="", **k):
    add("frame", pid, name, src,
        [["Formă", {"x": "X", "sx": "X turtit", "wx": "X lat", "dc": "Deadcat, elicele nu apar în filmare"}[geo]],
         ["Greutate", f"{g} g"], ["Distanța între motoare", f"{wb} mm"], ["Grosimea brațelor", f"{arm} mm"],
         ["Prindere stack", " sau ".join("30,5 × 30,5" if s == 30 else "20 × 20" for s in st) + " mm"],
         ["Elice, maximum", f"{str(dia).replace('.', ',')}″"]] + extra, note, g=g, geo=geo, wb=wb, arm=arm, st=st, dia=dia,
        vid=vid, **k)


frame("cadru_s1", "TBS Source One V6", "tbs-source-one-v6", 136, "wx", 240, 6, [30, 20], 5.2, [O4S],
      [["Camera", "cu adaptor printat 3D"]], "Proiect open-source: piesele de schimb se găsesc ușor.", col="#1b1d20")
frame("cadru_v2", "IFlyFPV 5″ V2 O3", 7160, 162, "x", 218, 5, [30, 20], 5.1, [O4P, O4S],
      [["Camera", "până la 20 mm"], ["Carbon", "T700"], ["În cutie", "piese TPU, șuruburi, curea"]], "Cadru românesc, cu piese TPU incluse.",
      col="#1b1d20", acc="#c79a4a")
frame("cadru_pk5", "TryingFly PK5DC V1", 8554, 184, "dc", 225, 5, [30], 5.1, [O4P, O4S],
      [["Camera", "până la 20 mm"], ["Carbon", "T700"], ["În cutie", "piese TPU, șuruburi, curea"]], "Bun pentru filmări: elicele rămân în afara cadrului.",
      col="#1b1d20", acc="#f08a94")
frame("cadru_mk5", "GEPRC Mark5 O4 Pro DC", "geprc-mk5-o4-pro-dc", 197, "dc", 230, 5, [30], 5.2, [O4P],
      [["Camera", "20 mm, pentru O4 Pro"], ["Protecția camerei", "aluminiu 7075"]], "Camera stă în cauciuc, deci mai puține vibrații.",
      col="#1b1d20", acc="#d8622e", cage=1)
frame("cadru_vd5", "GEPRC Vapor D5 O4 Pro", "geprc-vapor-d5-o4-pro", 221, "dc", 238, 5, [30, 20], 5.1, [O4P],
      [["Camera", "20 mm, pentru O4 Pro"], ["Panouri laterale", "da, contra prafului"], ["Curea și suport GoPro", "incluse"]],
      "Un braț rupt se schimbă după doar două șuruburi.", col="#202327", acc="#d0502c", cage=1, side=1)
frame("cadru_vx5", "GEPRC Vapor X5 O4 Pro", "geprc-vapor-x5-o4-pro-frame", 206, "x", 230, 5, [30, 20], 5.1, [O4P],
      [["Camera", "20 mm, pentru O4 Pro"], ["Panouri laterale", "da, contra prafului"]], "Forma X e cea mai echilibrată pentru freestyle.",
      col="#202327", acc="#d0502c", cage=1, side=1)
frame("cadru_seek", "DeepSpace Seeker 5 DC", "deepspace-seeker-5-dc", 190, "dc", 228, 5, [30, 20], 5.2, [O4P, O4S],
      [["Camera", "14–20 mm"], ["Loc pentru GPS", "18 × 18 mm, în suportul GoPro"], ["Greutate declarată", "nu; am estimat"]],
      "GPS-ul are loc special, departe de antene.", col="#1b1d20", acc="#d9dcdf", cage=1, side=1)
frame("cadru_fvd5", "FlyfishRC Volador II VD5", "flyfish-volador-vd5-2", 186, "dc", 225, 6, [30, 20], 5.1, [O4P, O4S],
      [["Camera", "19–20 mm"], ["Șuruburi", "oțel 12.9, cu adeziv"], ["Suport GPS și GoPro", "incluse"]],
      "Brațe de 6 mm: printre cele mai rezistente la lovituri.", col="#1b1d20", acc="#c9ced3", cage=1)
frame("cadru_fvx5", "FlyfishRC Volador II VX5", "flyfish-volador-ii-vx5", 177, "sx", 225, 6, [30, 20], 5.1, [O4P, O4S],
      [["Camera", "19–20 mm"], ["Șuruburi", "oțel 12.9, cu adeziv"], ["Suport GPS și GoPro", "incluse"]],
      "Același cadru ca VD5, dar simetric, pentru freestyle.", col="#1b1d20", acc="#c9ced3", cage=1)
frame("cadru_apex", "HSKRC APEX 5 HD", "hskrc-apex-hd-5", 140, "x", 250, 5.5, [30, 20], 5.2, [O4S],
      [["Camera", "loc de 22 mm, cu adaptor"], ["Înălțime pentru stack", "19 mm"]], "Cel mai ieftin cadru din atelier.", col="#1b1d20")
frame("cadru_apexdc", "Readytosky APEX DC 5", "readytosky-apex-dc-5", 163, "dc", 250, 5.5, [30, 20], 5.2, [O4S],
      [["Camera", "loc de 22 mm, cu adaptor"]], "Variantă ieftină de deadcat.", col="#1b1d20", acc="#3fc3ea")
frame("cadru_echo", "OddityRC Echo5 DC", "oddityrc-echo5-frame-kit-dc-dual-antenna", 203, "dc", 231, 5.5, [30, 20], 5.1, [O4P, O4S],
      [["Camera", "19–20 mm"], ["Baterie recomandată", "6S, 1100–1800 mAh"], ["Panouri laterale", "da"]],
      "Producătorul cere un FC la care USB-C se poate lipi separat.", col="#1b1d20", acc="#9ac63a", cage=1, side=1)
frame("cadru_cine", "iFlight Cineflow 5 O4", "iflight-cineflow-5-o4-frame-kit", 220, "dc", 222, 5, [20], 5.2, [O4P],
      [["Camera", "cușcă de aluminiu, O4 Pro"], ["Panouri laterale", "injectate, nu printate"], ["Mufă XT60", "fixată pe cadru"]],
      "Primește doar stack mic, de 20 × 20 mm.", col="#23262b", acc="#d23a3a", cage=1, side=1)


# ---------------------------------------------------------------- motoare
# amp: vârf de curent (A); est: valoare estimată de atelier, nu declarată de producător
def motor(pid, name, src, dia, h, kv, g, note="", amp=None, extra=(), **k):
    add("motor", pid, name, src,
        [["Stator", f"{str(dia).replace('.', ',')} × {str(h).replace('.', ',')} mm"], ["Turație", f"{kv} KV"], ["Greutate", f"{str(g).replace('.', ',')} g bucata, cu cablu"],
         ["Baterie", "6S"], ["Prindere", "16 × 16 mm, M3"], ["Curent maxim", f"{str(amp).replace('.', ',')} A" if amp else "nedeclarat; calculăm cu ~42 A"], *extra],
        note, g=g, sd=dia, sh=h, kv=kv, amp=amp or 42, **k)


motor("mot_velox", "T-Motor VELOX V2207 1950KV", 1207, 22, 7, 1950, 35.2, "Cel mai ieftin motor bun. Ideal cât înveți.", c1="#dfe6ea", c2="#7fc0dc")
motor("mot_v2", "T-Motor PACER V2 P2207 1950KV", 1072, 22, 7, 1950, 33.9, "Echilibru foarte bun între preț și putere.", c1="#d5dadd", c2="#4f9fd0")
motor("mot_p2306", "T-Motor PACER V2 P2306 1950KV", 1217, 23, 6, 1950, 31.7, "Mai lat și mai scund: gaz mai lin, pentru freestyle fluid.", c1="#a88a63", c2="#c9813a")
motor("mot_v3", "T-Motor PACER v3 P2207 1950KV", 2872, 22, 7, 1950, 33.9, "Versiunea nouă, cu clopot mai rezistent.", c1="#e6e9eb", c2="#3f97cf")
motor("mot_flash", "FlyfishRC Flash 2207 1950KV", 3667, 22, 7, 1950, 33, "Greutatea e estimată: magazinul nu o declară.", c1="#24262a", c2="#8d9399")
motor("mot_vci", "VCI Spark 2207 Pro 1950KV", 8695, 22, 7, 1950, 33.3, "Clopot de aluminiu 7075, magneți puternici.", c1="#26282c", c2="#c0632d", amp=50.3)
motor("mot_yuki", "VCI Spark Pro Yuki 2207 2110KV", 9465, 22, 7, 2110, 33.3, "Rapid și nervos. Mai bun pentru curse.", c1="#6a2fa3", c2="#c04fd0", amp=50.3)
motor("mot_flux", "HQProp FLUX 2207 1980KV", 5742, 22, 7, 1980, 33, "Greutatea e estimată: magazinul nu o declară.", c1="#3a352c", c2="#39a9b5")
motor("mot_c246", "Axisflying C246 2406 1650KV", 6904, 24, 6, 1650, 34.5, "Turație mică, cuplu mare: zbor mai lung și mai lin.", c1="#23304a", c2="#c9462f", amp=45.7)
motor("mot_mck", "VCI MCK Matrix 2207 2160KV", 14836, 22, 7, 2160, 33.5, "Motor de curse. Greutatea e estimată.", c1="#e9e6f2", c2="#7d35c0", amp=50.3)
motor("mot_ae", "Axisflying AE2306.5 V2 1960KV", "axisflying-ae23065-1960kv-v2", 23, 6.5, 1960, 33.7, "Bun și la freestyle, și la curse.", c1="#2c3340", c2="#7d8694")
motor("mot_aether", "DeepSpace Aether 2207.3 1960KV", "deepspace-aether-2207-3-1960kv", 22, 7.3, 1960, 35.6, "Ax gol din titan și rulmenți NMB.", c1="#4a4a4a", c2="#a9a59c")
motor("mot_eco19", "Emax Eco III 2207 1900KV", "emax-eco-iii-2207-1900kv", 22, 7, 1900, 34.5, "Raport excelent preț/performanță. 31,6 g fără cablu.", c1="#38342f", c2="#d8d2c4")
motor("mot_eco17", "Emax Eco III 2207 1700KV", "emax-eco-iii-2207-1700kv", 22, 7, 1700, 34.8, "Varianta calmă: consumă mai puțin. 31,9 g fără cablu.", c1="#38342f", c2="#a58d5c")
motor("mot_fh", "Flashhobby A2207.5 1900KV", "flashhobby-2207-5-1900kv", 22, 7.5, 1900, 36, "Ieftin, cu rulmenți NSK.", c1="#1f7a52", c2="#2fae78")
motor("mot_ge", "GEPRC SpeedX2 2207E 1960KV", "geprc-speedx2-2207e-1960kv", 22, 7, 1960, 34.5, "Ieftin și robust, bun de început.", c1="#1f2023", c2="#5b6068")
motor("mot_ge24", "GEPRC SpeedX2 2407E 1750KV", "geprc-speedx2-2407e-1750kv", 24, 7, 1750, 39, "Cuplu mare, pentru drone mai grele.", c1="#1f2023", c2="#5b6068")
motor("mot_xing17", "iFlight XING2 2207 1750KV", "iflight-xing2-2207-1750kv", 22, 7, 1750, 30.5, "Foarte ușor și lin la gaz.", c1="#1e2024", c2="#c6cbd0")
motor("mot_xing20", "iFlight XING2 2207 2050KV", "iflight-xing2-2207-2050kv", 22, 7, 2050, 30.5, "Foarte ușor și rapid.", c1="#1e2024", c2="#c6cbd0")
motor("mot_vyro", "iFlight VYRO 2208 1950KV", "iflight-vyro-2208-1950kv", 22, 8, 1950, 39, "Cel mai puternic motor de aici, cu test de tracțiune publicat.",
      amp=59.5, extra=(["Tracțiune măsurată", "1.337 g cu HQ J37"],), c1="#3a3b3e", c2="#9a9da2")
motor("mot_gts", "RCinpower GTS V4 2207 2040KV", "rcinpower-gts-v4-2207-2040kv", 22, 7, 2040, 32.8, "Motor de top pentru curse.", c1="#4f4a3c", c2="#d9a62e")
motor("mot_wasp", "RCinpower Wasp Major V2 1980KV", "rcinpower-wasp-major-v2-22-6-6-6-1980kv", 22.6, 6.6, 1980, 33, "Stator atipic, mult folosit la curse.", c1="#6d6a45", c2="#b9b48a")
motor("mot_koko", "Skystars Koko 2207.5 1950KV", "skystars-koko-2207-5-1950kv", 22, 7.5, 1950, 32, "Se vinde în pachet de 2: pentru 4 motoare iei 2 pachete.", div=2, pack=2, c1="#2b2c30", c2="#b5323a")


# ---------------------------------------------------------------- stack
# mm: prindere, burst: vârful de curent acceptat; bec: ieșirea pentru O4 Pro
def stack(pid, name, src, mm, amp, burst, cpu, fw, bec, g, extra, note="", **k):
    add("stack", pid, name, src,
        [["Procesor", cpu], ["ESC", f"{amp} A pe motor, {fw}"], ["Ieșiri", bec], ["Prindere", ("30,5 × 30,5" if mm == 30 else "20 × 20") + " mm"],
         ["Baterie", "până la 6S"], *extra], note, g=g, mm=mm, amp=amp, burst=burst, **k)


BOX = ["Cutie neagră", "16 MB"]
BARO = ["Barometru", "da"]
stack("st_entry", "FlyingRC Entry F405 + 45A", "flyingrc-entry-stack-f405-45a-4in1-esc", 30, 45, 50, "F405", "AM32", "5 V/3 A și 9 V/2 A", 23, [BOX, BARO], "Cel mai ieftin stack, dar cu firmware modern AM32.", col="#1a1c22|#2a55c8")
stack("st_taker", "GEPRC Taker F405 + 50A", "geprc-taker-f405-50a-bls", 30, 50, 55, "F405", "BLHeli_S", "5 V și 9 V", 25, [BOX, ["În cutie", "condensator, XT60, cabluri"]], "Conectori gata făcuți: puține lipituri.", col="#17191c|#c9ced3")
stack("st_skyf4", "Skystars F4 V4 + KO50A II", "skystars-f4-v2-ko50a-bls", 30, 50, 55, "F405", "BLHeli_S", "5 V/3 A și 10 V/2 A", 25, [BOX, BARO, ["Conector DJI", "da"]], "Are conector direct pentru sistemul DJI.", col="#17191c|#d02f2f")
stack("st_sky", "Skystars F7 + KO45", 5452, 30, 45, 50, "F722", "BLHeli_32", "5 V și 10 V/3 A", 21, [BARO, ["Porturi seriale", "6"]], "Procesor F7: loc pentru GPS, O4 și alte accesorii.", col="#17191c|#d02f2f")
stack("st_skyf7", "Skystars F7 Pro5 + KO50A II", "skystars-f7-ko50a-2", 30, 50, 55, "F722", "BLHeli_S", "5 V/3 A și 10 V/3 A", 26, [BOX, BARO, ["Conector DJI", "da"]], "ESC cu radiator de aluminiu.", sink=1, col="#17191c|#d5d9dc")
stack("st_skyam", "Skystars F7 Pro5 + AM60 II", "skystars-f7-pro5-am60-am32-2", 30, 60, 66, "F722", "AM32", "5 V/3 A și 10 V/3 A", 28, [BOX, BARO, ["Conector DJI", "da"]], "Rezervă mare de curent, pentru motoare puternice.", sink=1, col="#17191c|#3a3d42")
stack("st_mamba", "MAMBA MK4 F722 + 45A", 1933, 30, 45, 55, "F722", "BLHeli_32", "5 V/3 A și 9 V/3 A", 26, [["Cutie neagră", "nu"], ["Vârf de curent", "55 A, 10 secunde"]], "Se poate configura și din aplicația de telefon.", col="#141518|#9adbe8")
stack("st_h7", "FlyingRC H7D Pro + 75A", "flyingrc-flagship-stack-h7d-pro-75a-4in1-esc", 30, 75, 82, "H743, 480 MHz", "AM32", "5 V/3 A și 9 V/3 A", 28, [["Cutie neagră", "pe card microSD"], BARO, ["Giroscoape", "2"]], "Cel mai puternic stack din atelier.", col="#1a2030|#2a55c8")
stack("st_blitz", "iFlight BLITZ F745 + E55", "iflight-blitz-f745-stack", 30, 55, 60, "F745", "BLHeli_32", "5 V/2,5 A și 9 V/2 A", 27, [BOX, BARO], "Merge și cu iNav sau ArduPilot.", col="#1f7a35|#b9bfc4")
stack("st_argus", "Axisflying Argus Pro F7 + 55A", "axisflying-argus-pro-55a-f7-stack", 30, 55, 60, "F722", "BLHeli_32", "5 V/2 A și 9 V/2 A", 45, [BOX, BARO, ["Carcasă", "aluminiu"]], "Închis în aluminiu: răcit și ferit de umezeală.", sink=2, col="#2b323c|#4a5462")
stack("st_hak", "HAKRC F7 + 40A, 20 × 20", 11801, 20, 40, 45, "F722", "BLHeli_32", "5 V/3 A și 9 V/2,5 A", 16, [["Cutie neagră", "da"], BARO], "Stack mic și ușor.", col="#16171a|#ef6a24")
stack("st_borg", "iFlight Borg Mini F7 + 60A, 20 × 20", "iflight-borg-mini-f7-stack-60-4v1-2", 20, 60, 66, "F722", "BLHeli_32", "5 V/2,5 A și 12 V/2 A", 17.1, [["Cutie neagră", "32 MB"], BARO], "Mic, dar suportă 60 A pe motor.", col="#17191c|#b9bfc4")
# ---------------------------------------------------------------- elice (prețul e pe set de 4)
def prop(pid, name, src, dia, pitch, g, col, note="", blades=3):
    add("prop", pid, name, src,
        [["Diametru", f"{str(dia).replace('.', ',')}″"], ["Pas", f"{str(pitch).replace('.', ',')}″"], ["Pale", str(blades)], ["Greutate", f"{str(g).replace('.', ',')} g bucata"],
         ["Un set", "4 elice: 2 pe dreapta, 2 pe stânga"]], note, dia=dia, pitch=pitch, g=g, col=col, blades=blades)


prop("el_f4", "Gemfan F4 Freestyle 51363", 1557, 5.1, 3.6, 3.6, "#1f9d92", "Alegerea clasică de freestyle, bună și la început.")
prop("el_f3", "Gemfan Freestyle 3S 5130", "gemfan-freestyle-3-5-1x3x3", 5.1, 3, 3.5, "#25a99a", "Pas mic: mai blândă și mai economică.")
prop("el_mck2", "Gemfan Hurricane 51466 MCK V2", "gemfan-hurricane-51466-3-mck-v2", 5.18, 3.6, 4.2, "#4a4f55", "Pentru curse. Diametru 131,8 mm: cere un cadru mai larg.")
prop("el_mck3", "Gemfan 51366 MCK V3", "gemfan-hurricane-51466-3-mck-v3", 5.0, 2.8, 4.2, "#dfe6ea", "Pas mic, pentru motoare rapide, peste 1950KV.")
prop("el_499", "Gemfan Hurricane 51499", "gemfan-hurricane-51499-3", 5.1, 4.2, 5.2, "#cfe3ea", "Pas mare: viteză, dar consumă mult.")
prop("el_van", "Gemfan Vannystyle 5136", "gemfan-vannystyle-5136-3", 5.15, 3.6, 4.3, "#35d13a", "Făcută cu pilotul Alex Vanover.")
prop("el_hq43", "HQProp 5×4,3×3 V2S", "hqprop-5x4-3x3-v2s-durable", 5.0, 4.3, 3.8, "#9aa2ad", "Rezistentă, bună și la curse.")
prop("el_p3", "HQProp Ethix P3", "hqprop-ethix-p3", 5.1, 3, 3.5, "#e07a72", "Foarte lină, răspuns blând la gaz.")
prop("el_p35", "HQProp Ethix P3.5 RAD Berry", 11676, 5.1, 3.5, 3.5, "#e8d43a", "Compromis între lin și rapid.")
prop("el_p4", "HQProp Ethix P4 Candy Cane", 2738, 5.1, 4, 3.8, "#e04a4a", "Mai multă viteză, mai mult consum.")
prop("el_s4", "HQProp Ethix S4", "hqprop-ethix-s4", 5.0, 3.7, 3.6, "#b6e02f", "Desenată cu pilotul Mr. Steele.")
prop("el_j33", "HQProp J33 4,9″", "hqprop-j33-4-9x3-3x3", 4.9, 3.3, 3.8, "#5a5f66", "Mai mică: motoarele răspund mai repede.")
prop("el_pig", "HQProp FlowerPig 5129", "hqprop-flowerpig", 5.1, 2.9, 4.4, "#7a4fd0", "Pentru drone ușoare și motoare rapide.")

# ---------------------------------------------------------------- video
DJI = "https://store.dji.com/ro/product/"
add("video", "o4pro", "DJI O4 Air Unit Pro", ("DJI Store", 1332, 249, DJI + "dji-o4-air-unit-pro", "piese/o4pro.png"),
    [["Rezoluție maximă", "4K"], ["Cadre pe secundă, 4K", "până la 120 fps (16:9), 60 fps (4:3)"], ["Cadre pe secundă, 1080p", "până la 120 fps"],
     ["Senzor", "1/1,3″"], ["Unghi de filmare", "155°"], ["Bitrate", "130 Mbps"], ["Culoare", "normal și D-Log M"], ["Memorie", "4 GB + microSD până la 512 GB"],
     ["Întârziere", "de la 15 ms (Goggles 3), 19 ms (N3)"], ["Alimentare", "7,4–26,4 V"], ["Greutate", "32 g"]],
    "Imagine foarte bună. Suportă și tensiunea bateriei 6S.", g=36, vt=O4P, alt=[["Rotorama", 1483, "https://www.rotorama.com/product/dji-o4-pro"]])
add("video", "o4", "DJI O4 Air Unit", ("Dronshop", 699, None, "https://dronshop.ro/dji-o4-air-unit", "piese/o4.png"),
    [["Rezoluție maximă", "4K"], ["Cadre pe secundă, 4K", "până la 60 fps"], ["Cadre pe secundă, 1080p", "până la 120 fps"], ["Senzor", "1/2″"],
     ["Unghi de filmare", "117,6°"], ["Bitrate", "100 Mbps"], ["Culoare", "normal"], ["Memorie", "23 GB, fără card"], ["Întârziere", "de la 20 ms (Goggles 3), 24 ms (N3)"],
     ["Alimentare", "3,7–13,2 V, din ieșirea de 5 V"], ["Greutate", "8,2 g"]],
    "Nu se leagă direct la bateria 6S. Pe cadru de 5″ cere adaptor printat 3D, iar cablul camerei are doar 50 mm.", g=10, vt=O4S,
    more=["Cablu de 13 cm pentru cameră", 73, "https://www.rotorama.com/product/axisflying-koaxialni-kabel-pro-dji-o4-lite-13cm"])
add("video", "o4wide", "DJI O4 Wide", "dji-o4-wide",
    [["Rezoluție maximă", "4K"], ["Cadre pe secundă, 4K", "până la 60 fps"], ["Cadre pe secundă, 1080p", "până la 120 fps"], ["Senzor", "1/2″"],
     ["Unghi de filmare", "159°"], ["Bitrate", "100 Mbps"], ["Culoare", "normal"], ["Memorie", "23 GB, fără card"], ["Alimentare", "3,7–13,2 V, din ieșirea de 5 V"], ["Greutate", "13,3 g"]],
    "Ca O4 simplu, dar cu unghi mult mai larg. Gândit pentru drone mici; pe 5″ cere adaptor printat 3D.", g=14, vt=O4S,
    more=["Cablu de 13 cm pentru cameră", 73, "https://www.rotorama.com/product/axisflying-koaxialni-kabel-pro-dji-o4-lite-13cm"])

# ---------------------------------------------------------------- filtre, GPS, buzzer
add("filter", "nd_ge", "GEPRC filtru ND pentru O4 Pro", 12955, [["Variante", "ND8, ND16 sau ND32"], ["Pentru", "O4 Pro"]], "Face mișcarea din filmare mai naturală, ziua.", vt=[O4P], fit=["o4pro"], g=1, col="#1a2430")
add("filter", "nd_if", "iFlight set UV + ND8/16/32", "iflight-sada-filtru-pro-dji-o4-pro", [["În set", "UV, ND8, ND16, ND32"], ["Ramă", "aluminiu"], ["Pentru", "O4 Pro"]], "Set complet, pentru orice lumină.", fit=["o4pro"], g=1, col="#2b3a55")
add("filter", "nd_cb", "CameraButter ND/UV", "camera-butter-nd-filtr-pro-dji-o4-pro", [["Variante", "ND8 și ND16, set ND4–ND32 sau 2 × UV"], ["Pentru", "O4 Pro"]], "Filtre de calitate, foarte rezistente.", fit=["o4pro"], g=1, col="#3a2a1d")
add("filter", "uv_if", "iFlight filtru UV", "iflight-uv-filtr-pro-dji-o4", [["Tip", "UV, transparent"], ["Pentru", "O4 Pro"]], "Doar protejează lentila.", fit=["o4pro"], g=1, col="#9db4c4")
add("filter", "nd_wide", "Flywoo ND V2 pentru O4 Wide", 13582, [["Greutate", "0,47 g"], ["Pentru", "O4 Wide"]], "Sticlă optică, aproape fără greutate.", fit=["o4wide"], g=0.5, col="#1a2430")


def gps(pid, name, src, size, g, extra, note=""):
    add("gps", pid, name, src, [["Dimensiuni", f"{' × '.join(str(s).replace('.', ',') for s in size)} mm"], ["Greutate", f"{str(g).replace('.', ',')} g"], *extra], note, g=g, size=size)


gps("gps", "FlyfishRC M10 Mini", "flyfish-m10-mini-gps", [16.2, 12.3, 4.9], 2.4, [["Busolă", "nu"], ["Alimentare", "5 V"]], "Ajută drona să se întoarcă dacă pierzi semnalul (GPS Rescue).")
gps("gps_m100", "HGLRC M100 Mini", "hglrc-m100-mini-gps", [15, 15, 5.2], 2.7, [["Busolă", "nu"], ["Precizie", "cam 2 m"]], "Mic și ușor de montat.")
gps("gps_pro", "HGLRC M100 Pro", "hglrc-m100-pro-gps", [21, 21, 8], 7.9, [["Busolă", "da"], ["Precizie", "cam 2 m"]], "Antenă mare: prinde repede sateliții.")
gps("gps_ws", "Walksnail WS-M181", "walksnail-ws-m181-gps-s-kompasem", [18, 18, 4.6], 4.3, [["Busolă", "da"], ["Precizie", "1,5 m"]], "Precizie bună la preț mic.")
gps("gps_bl", "iFlight Blitz Mini M10 V2", "iflight-blitz-mini-m10-gps-v2", [18, 18, 8], 7, [["Busolă", "da"], ["Actualizare", "de 10 ori pe secundă"], ["Greutate declarată", "nu; am estimat"]], "Cel mai scump GPS din listă.")

add("buzzer", "buz", "Flywoo Finder V1.0", 9120, [["Baterie proprie", "da"], ["Volum", "100 dB"], ["LED", "da"], ["Greutate", "2,9 g"]], "Sună și după ce sare bateria, la 30 de secunde.", g=2.9, size=[23, 12, 10.5])
add("buzzer", "buz_v2", "VIFLY Finder V2", "vifly-finder-v2", [["Baterie proprie", "da"], ["Senzor de lumină", "da"], ["Greutate", "5 g"]], "Cel mai cunoscut buzzer cu baterie proprie.", g=5, size=[22, 16, 13])
add("buzzer", "buz_mini", "VIFLY Finder Mini", "vifly-finder-mini", [["Baterie proprie", "da"], ["Greutate", "2,7 g"]], "Varianta mică și ușoară.", g=2.7, size=[19, 11, 12])
add("buzzer", "buz_beacon", "VIFLY Beacon", "vifly-beacon", [["Baterie proprie", "da, cu USB"], ["Detectează căderea", "da"], ["Greutate", "cam 5 g, estimat"]], "Nu se leagă la dronă: pornește singur după impact.", g=5, size=[25, 15, 12])
add("buzzer", "buz_5v", "Buzzer simplu 5 V", "buzzer-5v", [["Baterie proprie", "nu"], ["Mărime", "9 × 4,5 mm"]], "Foarte ieftin, dar tace dacă sare bateria.", g=1, size=[9, 9, 4.5])


# ---------------------------------------------------------------- baterii 6S (prețul e pe bucată)
def bat(pid, name, src, mah, c, g, size, col, note="", **k):
    wh = round(mah * 22.2 / 1000, 1)
    add("battery", pid, name, src,
        [["Capacitate", f"{mah} mAh, {str(wh).replace('.', ',')} Wh"], ["Celule", "6S, 22,2 V (25,2 V plină)"], ["Descărcare", f"{c}C, declarat"], ["Greutate", f"{g} g"],
         ["Dimensiuni", f"{' × '.join(str(s).replace('.', ',') for s in size)} mm"], ["Mufă", "XT60"]], note, mah=mah, c=c, g=g, size=size, col=col, **k)


bat("bat_ov", "Ovonic 1300 mAh 100C", 10269, 1300, 100, 223, [75, 44, 36], "#20241c|#8fd12f", "Cea mai ieftină, bună pentru antrenament.")
bat("bat_ov130", "Ovonic 1300 mAh 130C", 10262, 1300, 130, 195, [74, 44, 33], "#201c1a|#e8702a", "Se vinde în pachet de 2.", div=2, pack=2)
bat("bat_ov14", "Ovonic 1400 mAh 130C", 12573, 1400, 130, 222, [75, 40, 38], "#201c1a|#e8702a", "Se vinde în pachet de 2.", div=2, pack=2)
bat("bat_reb14", "Ovonic Rebel 1400 mAh 150C", 13142, 1400, 150, 226, [77, 40, 39], "#5a3a6e|#7ed13a", "Se vinde în pachet de 2.", div=2, pack=2)
bat("bat_reb15", "Ovonic Rebel 1550 mAh 150C", 13144, 1550, 150, 250, [80, 52.5, 37.5], "#5a3a6e|#7ed13a", "Se vinde în pachet de 2.", div=2, pack=2)
bat("bat_cod11", "Coddar 1100 mAh 140C", 12254, 1100, 140, 200, [81, 40, 35], "#d9d5dc|#d0579a", "Ușoară, pentru zbor agil.")
bat("bat_cod", "Coddar 1300 mAh 110C", 9536, 1300, 110, 210, [75, 43, 34], "#e4e6e2|#3c8f3c", "Echilibru bun între preț și greutate.")
bat("bat_cod13", "Coddar 1350 mAh 160C", 12264, 1350, 160, 235, [82, 41, 38], "#e6e2ea|#a03a9a", "Mai puternică decât cea de 110C.")
bat("bat_gpr", "GPR 1400 mAh 150C", 13454, 1400, 150, 210, [79, 39, 36], "#1c201a|#a6dd3a", "Multă energie la doar 210 g.")
bat("bat_bonka", "Bonka Dandelion 1350 mAh", 13175, 1340, 100, 235, [81, 40.5, 38], "#34363c|#e0c04a", "Eticheta spune 200C, iar fișa 100C.")
bat("bat_uc13", "Dogcom UCELL 1300 mAh 150C", "dogcom-ucell-1300mah-6s-150c", 1300, 150, 220, [81.5, 40, 36.5], "#15171c|#f0d02a", "Calitate bună la preț mic.")
bat("bat_uc15", "Dogcom UCELL 1550 mAh 150C", "dogcom-ucell-1550mah-6s-150c", 1550, 150, 259, [84.7, 43, 40], "#15171c|#f0d02a", "Zbor mai lung, dronă mai grea.")
bat("bat_dc13", "Dogcom 1380 mAh 180C", "dogcom-1380mah-6s-180c", 1380, 180, 221, [80, 39, 36], "#101218|#e8c41f", "Curent foarte mare, pentru curse.")
bat("bat_dc14", "Dogcom SBANG 1480 mAh 160C", "dogcom-1480mah-6s-160c", 1480, 160, 247, [80, 40.5, 39], "#101a18|#3fd07a", "Pentru freestyle agresiv.")
bat("bat_cn10", "CNHL Ultra Black 1050 mAh 150C", "cnhl-1050mah-6s-150c", 1050, 150, 180, [76, 38, 31], "#16171a|#c9a75a", "Cea mai ușoară din listă.")
bat("bat_cn13", "CNHL SPD Pro 1350 mAh 150C", "cnhl-1350mah-6s-150c", 1350, 150, 215, [78, 38, 38], "#e8c21f|#1a1a1a", "Înveliș de cauciuc, rezistă la lovituri.")
bat("bat_gnb13", "GNB 1350 mAh 140C", "gnb-1350mah-6s-140c", 1350, 140, 235, [83, 43, 39], "#e6c92a|#d02a5a", "Folosită mult la curse.")
bat("bat_gnb14", "GNB 1400 mAh 160C", "gnb-1400mah-6s-160c", 1400, 160, 233, [82, 40, 38], "#d8308a|#f2e03a", "Variantă nouă, mai puternică.")
bat("bat_gnb15", "GNB 1550 mAh 140C", "gnb-1550mah-6s-140c", 1550, 140, 273, [83, 50, 39], "#e6d02a|#d02a3a", "Cea mai grea; pentru zbor lung.")
bat("bat_ta12", "Tattu R-Line 1200 mAh 150C", "tattu-r-line-1200mah-6s-150c-v5", 1200, 150, 196, [78, 39, 35], "#d6d8d8|#f0d21f", "Ușoară și de top.")
bat("bat_ta13", "Tattu R-Line V6 1300 mAh 160C", "tattu-r-line-1300mah-6s-160c-v6", 1300, 160, 197, [76, 39, 33], "#2a2b2e|#f0d21f", "Generația nouă: 1300 mAh la doar 197 g.")
bat("bat_ta14", "Tattu R-Line 1400 mAh 150C", "tattu-r-line-1400mah-6s-150c-v5", 1400, 150, 223, [78, 40, 38], "#cfd2d2|#f0d21f", "Preț foarte bun pentru seria R-Line.")
bat("bat_tat", "Tattu R-Line 1480 mAh 150C", "tattu-r-line-1480mah-6s-150c-v5", 1480, 150, 237, [76, 44, 39], "#d6d8d8|#f0d21f", "Mai mult timp în aer, fără să fie prea grea.")
bat("bat_ta16", "Tattu R-Line V6 1600 mAh 160C", "tattu-r-line-1600mah-6s-160c-st", 1600, 160, 240, [77, 40, 37.6], "#c9cccc|#f0d21f", "Cea mai multă energie din listă.")

# ---------------------------------------------------------------- la sol
add("goggles", "n3", "DJI Goggles N3", ("DJI Store", 1439, 269, DJI + "dji-goggles-n3", "piese/n3.png"),
    [["Ecran", "unul, LCD 1080p"], ["Fluiditate", "60 Hz"], ["Câmp vizual", "54°"], ["Ochelari de vedere", "încap dedesubt"], ["Baterie", "integrată, până la 2,7 ore"]],
    "Suficienți pentru învățat și freestyle.", alt=[["Rotorama", 1626, "https://www.rotorama.com/product/dji-goggles-n3"]])
add("goggles", "g3", "DJI Goggles 3", ("DJI Store", 3526, 659, DJI + "dji-goggles-3", "piese/g3.png"),
    [["Ecran", "două, micro-OLED 1080p"], ["Fluiditate", "până la 100 Hz"], ["Câmp vizual", "44°"], ["Dioptrii", "reglabile, +2 până la −6"], ["Întârziere", "de la 15 ms cu O4 Pro"]],
    "Contrast mai bun și imagine mai fluidă.", alt=[["Rotorama", 3828, "https://www.rotorama.com/product/dji-goggles-3"]])
add("radio", "rc3", "DJI FPV Remote Controller 3", ("DJI Store", 797, 149, DJI + "dji-fpv-remote-controller-3", "piese/rc3.png"),
    [["Autonomie", "cam 10 ore"], ["Merge cu", "O4, O4 Pro și Avata 2"], ["Protocol în Betaflight", "SBUS"], ["Simulator", "da, prin USB-C"]],
    "Singura telecomandă DJI care merge cu O4 și ochelarii N3 sau 3.")


def chg(pid, name, src, watt, ch, dc, extra, note="", **k):
    add("charger", pid, name, src, [["La priză", f"{watt} W în total"], ["Baterii simultan", str(ch)], ["Din altă sursă", dc], *extra], note, watt=watt, ch=ch, **k)


chg("ch_s100", "SkyRC S100neo", "skyrc-s100-neo-100-200w", 100, 1, "200 W", [["Greutate", "340 g"]], "Cel mai ieftin încărcător care merge direct la priză.")
chg("ch_m6", "ToolkitRC M6AC", "toolkitrc-m6ac-100-300w", 100, 1, "300 W", [["Greutate", "350 g"]], "Mic și cu multe funcții.")
chg("ch_608", "iSDT 608AC", "isdt-608ac", 50, 1, "200 W", [["Greutate", "350 g"], ["Sursa", "se detașează"]], "La priză are doar 50 W, deci e mai lent.")
chg("m7", "ToolkitRC M7AC", "toolkitrc-m7ac", 100, 1, "300 W", [["Mufe", "XT60 și XT30"]], "Nu are nevoie de adaptoare.")
chg("ch_m8", "ToolkitRC M8AC", "toolkitrc-m8ac-200-600w", 200, 1, "600 W", [["Greutate", "500 g"], ["USB-C", "65 W, poate alimenta letconul"]], "Puternic, util pentru încărcare în paralel.")
chg("d6", "HOTA D6 Pro", "hota-d6-pro", 200, 2, "2 × 325 W", [["Greutate", "575 g"]], "Încarcă două baterii odată.")
chg("ch_d6u", "HOTA D6 Ultra", "hota-d6-ultra-325w-15a-1-6s", 300, 2, "2 × 325 W", [["Greutate", "575 g"]], "Ca D6 Pro, dar cu 300 W la priză.")
chg("ch_m6d", "ToolkitRC M6DAC Pro", "toolkitrc-m6ac-pro-200-800w", 300, 2, "2 × 400 W", [["USB-C", "65 W"], ["Greutate", "600 g"]], "Are și încărcare wireless pentru telefon.")
chg("ch_s6", "HOTA S6 Ultra", "hota-s6-400w-2", 480, 2, "2 × 325 W", [["Greutate", "825 g"]], "Cel mai puternic la priză.")
chg("ch_k4", "iSDT K4", "isdt-k4-2x-200-600w", 400, 2, "2 × 600 W", [["Greutate", "1.230 g"]], "Pentru multe baterii; prea mult la început.")

add("saver", "ss", "VIFLY ShortSaver V2", 6868, [["Prag", "1 A sau 2 A"], ["Reacție", "3 ms la scurtcircuit"], ["Mufe", "XT30 și XT60"]], "Taie curentul dacă ai lipit greșit, la prima pornire.")
add("saver", "ss_simple", "Smoke stopper XT60/XT30", "readytosky-xt30-xt60-smoke-stopper", [["Tip", "siguranță cu mufe"], ["Prag", "reglabil"]], "Varianta ieftină, mai puțin precisă.")

# ---------------------------------------------------------------- unelte
add("iron", "let_si", "SEQURE SI012 PRO MAX", 10037, [["Putere", "până la 100 W"], ["Temperatură", "50–450 °C"], ["Alimentare", "USB-C sau 9–25 V"], ["Sursă inclusă", "nu"]], "Mic și rapid. Cere un încărcător USB-C puternic.")
add("iron", "let_hs", "FNIRSI HS-02A", "fnirsi-fnirsi-hs-02a-intelligent-soldering-iron", [["Putere", "până la 100 W"], ["Temperatură", "100–450 °C"], ["Alimentare", "USB-C"], ["Sursă inclusă", "nu"]], "Ecran color, ușor de folosit.")
add("iron", "let_b2", "SEQURE SI012 Pro", "sequre-si012-pro-b2", [["Putere", "până la 65 W"], ["Temperatură", "50–450 °C"], ["Alimentare", "USB-C sau 12–25 V"], ["Sursă inclusă", "nu"]], "Varianta mai simplă a lui PRO MAX.")
add("iron", "let_ts", "Miniware TS101", "ts101-65w-pajeci-pero", [["Putere", "până la 65 W"], ["Temperatură", "50–400 °C"], ["Alimentare", "USB-C sau 9–24 V"], ["Sursă inclusă", "nu"]], "Foarte cunoscut printre piloți.")
add("iron", "let_dws", "FNIRSI DWS-200, stație", "fnirsi-fnirsi-dws-200-f245-plus-electric-soldering-station", [["Putere", "până la 200 W"], ["Temperatură", "100–450 °C"], ["Alimentare", "direct la priză"], ["Vârfuri incluse", "6"]], "Stație completă: cea mai comodă pentru XT60.", station=1)
add("driver", "sur_ifly", "IFlyFPV set șurubelnițe HEX", 13080, [["Mărimi", "1,5, 2 și 2,5 mm"], ["Cheie de elice", "8 mm"], ["Vârfuri", "placate cu titan"]], "Vârfuri dure, care nu strică șuruburile.", col="#c8322b")
add("driver", "sur_fly", "FlyfishRC set șurubelnițe", "flyfish-sada-sroubovaku", [["Mărimi", "1,5, 2 și 2,5 mm"], ["Cheie de elice", "8 mm"]], "Set complet, la jumătate de preț.", col="#2d2f34")
add("driver", "sur_tbs", "TBS Sexy Driver Kit", "tbs-sexy-driver-kit-sada-sroubovaku", [["Mărimi", "hex 2 mm și cruce 2 mm"], ["Chei tubulare", "5 și 8 mm"]], "Nu are hex de 2,5 mm.", col="#17191d")
add("driver", "sur_4", "Șurubelniță 4-în-1", "4v1-sada-sroubovaku", [["Mărimi", "1,5, 2, 2,5 și 3 mm"], ["Cheie de elice", "nu"]], "Ieftină; îți mai trebuie o cheie de 8 mm.", col="#3a6ea5")
add("driver", "sur_rot", "Rotorama 4-în-1, magnetică", "rotorama-sestihranny-sroubovak-4v1", [["Mărimi", "1,5, 2, 2,5 și 3 mm"], ["Cheie de elice", "nu"]], "Încape în buzunar.", col="#c9ced3")
add("solder", "sol_seq", "SEQURE aliaj, 0,8 mm", "sequre-bezolovnata-pajka-sn99ag0-3cu0-7-0-8-mm-12-g", [["Tip", "fără plumb, cu flux"], ["Cantitate", "12 g"], ["Vârf", "350–370 °C"]], "Ajunge pentru un build.")
add("bag", "gea_guard", "LiPo Guard", "lipo-guard-ochranny-obal", [["Dimensiuni", "240 × 64 × 180 mm"], ["Material", "ignifug"]], "Geantă simplă pentru încărcare și depozitare.", col="#b9bfc4")
add("bag", "gea_tor", "Torvol LiPo Safe Bag", "torvol-lipo-safe-bag", [["Capacitate", "cam 15 baterii"], ["Interior", "8 × 23 × 17 cm"]], "Încăpătoare, cu fermoar.", col="#c8322b")
add("bag", "gea_ste", "Torvol Safe Bag Stealth", "torvol-lipo-safe-bag-stealth-edice", [["Capacitate", "cam 15 baterii"], ["Interior", "8 × 23 × 17 cm"]], "Aceeași geantă, pe negru.", col="#24272b")
add("bag", "gea_sec", "Torvol Safe Bag Security", "torvol-lipo-safe-bag-security", [["Capacitate", "cam 15 baterii"], ["Prindere", "sistem Molle"]], "Cea mai rezistentă variantă.", col="#30353b")

if __name__ == "__main__":
    assert len({p["id"] for p in PARTS}) == len(PARTS)
    out = Path(__file__).parent
    (out / "piese.json").write_text("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in PARTS) + "\n]\n")
    (DATA / "imgs.json").write_text(json.dumps(IMGS))
    from collections import Counter
    print(len(PARTS), dict(Counter(p["slot"] for p in PARTS)))
