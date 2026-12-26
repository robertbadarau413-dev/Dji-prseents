// Builduri, kituri și pachete gata făcute. Ordinea pieselor e în K; „-” înseamnă că lipsește intenționat.
const K = ['frame', 'motor', 'stack', 'prop', 'battery', 'video', 'fcam', 'ant', 'rx', 'act', 'filter', 'gps', 'buzzer'];
const D = (id, name, txt, s) => ({ id, name, txt, b: Object.fromEntries(s.split(' ').map((v, i) => [K[i], v === '-' ? null : v])) });
export const DRONES = [
  D('a35', 'Mica ieftină', 'Primul pas în analog, ușor de cărat.', 'f35_vx m35_eco aio_g435 e35_3520 b4_cn85 vtx_hg fc_robin an_lol rx_flat - - - buz_5v'),
  D('a35x', 'Iute de 3,5″', 'Mică, rezistentă și foarte agilă.', 'f35_manta m35_v204 st_h35 e35_3630 b4_gn93 vtx_smu fc_ratel an_rush rx_rp1 - - - buz_mini'),
  D('a35n', 'Mica de filmat', 'Analog, cu Osmo Nano deasupra.', 'f35_seek m35_sx aio_g445 e35_3525 b4_gn11 vtx_smu fc_phxp an_rush rx_rp1 ac_nano - - buz_mini'),
  D('w35', 'Digitală ușoară', 'Imagine digitală sub 300 g.', 'f35_vx m35_fl4 aio_g435 e35_t25 b4_gn72 ws_pro - - rx_fox - - - buz_mini'),
  D('w35m', 'Walksnail 4K mică', 'Filmează 4K și seara, pe 3,5″.', 'f35_manta m35_sx st_mini e35_3630 b4_bk ws_moon - - rx_ds - - - buz_mini'),
  D('d35', 'DJI de buzunar', 'Cea mai mică dronă cu O4.', 'f35_vx m35_gts4 aio_g435 e35_t25 b4_ta75 o4 - - - - - - buz_mini'),
  D('d35c', 'DJI 3,5″ pe 6S', 'O4 Pro pe cadru fără elice în imagine.', 'f35_seek m35_vci6 aio_tal e35_3525 b6_gn93 o4pro - - - - nd_ge gps buz_mini'),
  D('cine', 'Cinewhoop', 'Cu inele: zbori aproape de oameni și obiecte mult mai sigur.', 'f35_c35 m35_vci4 aio_odd e35_3520 b4_gn11 o4pro - - - - nd_ge - buz_mini'),
  D('a5', 'Primul 5 inch', 'Cel mai ieftin 5″ complet, ușor de reparat.', 'f5_mark4 mot_velox st_entry el_f3 bat_ov vtx_hg fc_robin an_pag rx_flat - - - buz_5v'),
  D('a5f', 'Freestyle analog', 'Rapid, cu piese verificate.', 'cadru_s1 mot_p2306 st_taker el_yuki bat_cod vtx_mat fc_ratel an_rush rx_rp1 - - - buz'),
  D('a5r', 'Curse', 'Ușoară, cu cameră de 4 ms.', 'cadru_apex mot_gts st_borg el_r28 bat_cn10 vtx_smu fc_pred an_rush rx_rp4 - - - buz_5v'),
  D('a5g', 'Analog cu Action 4', 'Zbor analog, clipuri 4K de pe camera de deasupra.', 'cadru_v2 mot_ge24 st_skyam el_hq43 bat_gnb15 vtx_mat fc_phx an_true rx_rp1 ac_a4 - gps buz'),
  D('w5', 'Walksnail simplu', 'Digital la preț mediu.', 'cadru_s1 mot_flash st_taker el_f4 bat_cod13 ws_gt - - rx_rp1 - - - buz'),
  D('w5m', 'Walksnail 4K', 'Imaginea vine direct de pe Moonlight.', 'cadru_seek mot_vci st_skyf7 el_p33 bat_ov14 ws_moon - - rx_ds - - gps buz'),
  D('w5h', 'Walksnail Halo', 'Receptorul e deja pe placă.', 'cadru_echo mot_c246 st_halo el_514 bat_dc13 ws_gt2 - - - - - gps_bl buz_beacon'),
  D('eco', 'Economic O4', 'Cel mai ieftin 5″ cu sistem DJI.', 'cadru_s1 mot_velox st_taker el_f4 bat_ov o4 - - - - - - buz'),
  D('med', 'Mediu O4 Pro', 'Echilibrul recomandat: filmează 4K și zboară foarte bine.', 'cadru_v2 mot_v2 st_sky el_f4 bat_cod o4pro - - - - nd_ge gps buz'),
  D('pre', 'Premium O4 Pro', 'Motoare de top și cadru comod de lucrat.', 'cadru_pk5 mot_v3 st_mamba el_f4 bat_tat o4pro - - - - nd_ge gps buz'),
  D('d5m', 'Manta deadcat', 'O4 simplu, fără elice în imagine.', 'f5_mse mot_yuki st_skyf4 el_yuki bat_uc13 o4 - - - - - gps buz'),
  D('d5w', 'Unghi larg', 'O4 Wide: imagine amplă pe cadru ușor.', 'cadru_fvx5 mot_flash st_skyf7 el_yuki bat_ta13 o4wide - - - - nd_wide gps_m100 buz'),
  D('d5n', 'Nazgul DC5', 'Cadru gata făcut pentru O4 Pro.', 'f5_nazdc mot_xing17 st_blitz el_hq43 bat_ta14 o4pro - - - - nd_ge gps_bl buz_beacon'),
  D('d5c', 'Cinematic', 'Zbor lin și imagine curată.', 'cadru_cine mot_aether st_hak el_522 bat_gnb14 o4pro - - - - nd_if gps_m100 buz'),
  D('d5x', 'Vârf de gamă 5″', 'Tot ce e mai bun, pentru cine știe deja.', 'f5_mpro mot_vyro st_halo el_p4 bat_dc14 o4pro - - - - nd_cb gps_pro buz_beacon'),
  D('a7', 'Distanță, ieftin', 'Drumeție aeriană analog, cu GPS.', 'f7_rts m7_rts st_entry e7_735 b7_cn20 vtx_red fc_phx an_lol rx_rp3 - - gps buz'),
  D('a7g', 'Munte cu Action 5', 'Analog cu bătaie mare și cameră 4K.', 'f7_mark4 m7_xe st_t65 e7_704 b7_ta22 vtx_red fc_phxp an_true rx_gem ac_a5 - gps_bl buz_beacon'),
  D('w7', 'Walksnail de distanță', 'Digital, cu două pale și zbor lung.', 'f7_tbs m7_se st_t65 e7_7042 b7_ta22 ws_gt2 - - rx_rp3 - - gps_bl buz_beacon'),
  D('d7', 'O4 de distanță', 'Ușoară pentru 7″, cu O4 simplu.', 'f7_tbs m7_av st_t65 e7_735 b7_ta18 o4 - - - - - gps_m100 buz'),
  D('d7p', 'Peisaje O4 Pro', 'Filmări 4K lungi, de sus.', 'f7_rocky m7_eco3 st_t65 e7_cine b7_gn28 o4pro - - - - nd_ge gps_m100 buz_beacon'),
  D('d7x', 'Expediție', 'Cea mai scumpă și cea mai capabilă de 7″.', 'f7_roc m7_aos st_halo e7_7035 b7_gn28 o4pro - - - - nd_cb gps_pro buz_beacon'),
];
const S = (id, name, txt, goggles, radio, charger, saver) => ({ id, name, txt, b: { goggles, radio, charger, saver } });
export const GROUND = [
  S('ga1', 'Analog minim', 'Cel mai ieftin mod de a zbura cu ochelari.', 'gg_ev', 'rd_lite', 'ch_s100', 'ss_simple'),
  S('ga2', 'Analog bun', 'Ochelari compacți și telecomanda Pocket.', 'gg_csd', 'rd_pock', 'ch_m6', 'ss'),
  S('ga3', 'Analog de club', 'Receptor dublu și telecomandă mare.', 'gg_cx', 'rd_tx12', 'm7', 'ss'),
  S('ga4', 'Analog de top', 'Ecrane OLED și telecomanda TX16S.', 'gg_04x', 'rd_16', 'd6', 'ss'),
  S('gw1', 'Walksnail de start', 'Digital, cu ecran mare.', 'gg_l', 'rd_pock', 'ch_m6', 'ss'),
  S('gw2', 'Walksnail complet', 'Ochelari OLED și ecran color la telecomandă.', 'gg_x', 'rd_tx15', 'd6', 'ss'),
  S('gd1', 'DJI de start', 'Goggles N3 și RC 3: cel mai simplu de legat.', 'n3', 'rc3', 'm7', 'ss'),
  S('gd2', 'DJI cu radio ELRS', 'N3, dar cu telecomandă pe care o poți păstra la orice dronă.', 'n3', 'rd_box', 'm7', 'ss'),
  S('gd3', 'DJI premium', 'Goggles 3 și două baterii încărcate deodată.', 'g3', 'rc3', 'd6', 'ss'),
  S('gd4', 'DJI de top, ELRS', 'Goggles 3 și TX15 Max.', 'g3', 'rd_max', 'ch_d6u', 'ss'),
];
const T = (id, name, txt, iron, driver, solder, bag, meter = null, hand = null, ruck = null) => ({ id, name, txt, b: { iron, driver, solder, bag, meter, hand, ruck } });
export const TOOLS = [
  T('u1', 'Strictul necesar', 'Cu astea poți asambla drona.', 'let_si', 'sur_rot', 'sol_seq', 'gea_guard'),
  T('u2', 'Recomandat', 'Șurubelnițe bune și letcon rapid.', 'let_si', 'sur_ifly', 'sol_seq', 'gea_guard'),
  T('u3', 'Cu verificări', 'Adaugă multimetru și a treia mână.', 'let_kit', 'sur_tbs', 'sol_seq', 'gea_tor', 'mm_dmc', 'ma_treia'),
  T('u4', 'Atelier complet', 'Stație de lipit, măsurători și rucsac mare.', 'let_dws', 'sur_ifly', 'sol_seq', 'gea_sec', 'mm_dmc', 'ma_treia', 'ru_mare'),
];
const P = (id, name, txt, d, g, t, prop, battery) => ({ id, name, txt, d, g, t, q: { prop, battery } });
export const BUNDLES = [
  P('p1', 'Cel mai ieftin start', 'Analog de 5″, fără nimic în plus.', 'a5', 'ga1', 'u1', 4, 3),
  P('p2', 'Zbor analog, clipuri 4K', 'Pentru cine vrea și radio universal, și filmări.', 'a5g', 'ga2', 'u2', 5, 4),
  P('p3', 'Digital fără DJI', 'Walksnail cu ELRS.', 'w5', 'gw1', 'u2', 4, 4),
  P('eco', 'Economic DJI', 'Primul build recomandat cu O4.', 'eco', 'gd1', 'u2', 4, 4),
  P('med', 'Mediu DJI', 'Cel mai bun raport între preț și imagine.', 'med', 'gd1', 'u2', 6, 4),
  P('pre', 'Premium DJI', 'Goggles 3 și O4 Pro.', 'pre', 'gd3', 'u2', 8, 4),
  P('p4', 'Filmări de aproape', 'Cinewhoop cu O4 Pro.', 'cine', 'gd1', 'u3', 6, 5),
  P('p5', 'Drumeții și munte', '7″ cu O4 Pro și rucsac.', 'd7p', 'gd2', 'u4', 4, 3),
  P('p6', 'Fără compromis', 'Vârful de gamă la dronă, la sol și în atelier.', 'd5x', 'gd4', 'u4', 8, 6),
];
export const allOf = (p) => ({ b: { ...DRONES.find((x) => x.id === p.d).b, ...GROUND.find((x) => x.id === p.g).b, ...TOOLS.find((x) => x.id === p.t).b }, q: { ...p.q } });
