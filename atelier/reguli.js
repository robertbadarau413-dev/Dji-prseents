// Locurile din build, regulile de potrivire și estimările. Fără DOM, ca să poată fi testate separat.
export const SLOTS = [
  { id: 'frame', name: 'Cadru', view: 'drona', what: 'Scheletul din carbon. De el se prind toate celelalte piese.' },
  { id: 'motor', name: 'Motoare', view: 'drona', n: 4, what: 'Patru motoare fără perii. KV arată cât de repede se învârt pentru fiecare volt.' },
  { id: 'stack', name: 'Stack (FC + ESC)', view: 'drona', what: 'FC-ul e creierul dronei. ESC-ul de sub el dă curent fiecărui motor.' },
  { id: 'prop', name: 'Elice', view: 'drona', qty: [1, 12], unit: 'seturi', what: 'Împing aerul în jos. Se rup des, de aceea iei mai multe seturi.' },
  { id: 'video', name: 'Sistem video O4', view: 'drona', what: 'Camera filmează, iar modulul trimite imaginea live în ochelari.' },
  { id: 'filter', name: 'Filtru', view: 'drona', opt: 1, what: 'Ca niște ochelari de soare pentru cameră: filmarea iese mai naturală.' },
  { id: 'gps', name: 'GPS', view: 'drona', opt: 1, what: 'Știe unde e drona și o poate aduce înapoi dacă pierzi semnalul.' },
  { id: 'buzzer', name: 'Buzzer', view: 'drona', opt: 1, what: 'Bipăie tare, ca să găsești drona căzută în iarbă.' },
  { id: 'battery', name: 'Baterii LiPo', view: 'sol', also: 'drona', qty: [1, 8], unit: 'bucăți', what: 'O baterie înseamnă un zbor. Cu patru ai o sesiune bună.' },
  { id: 'goggles', name: 'Ochelari', view: 'sol', what: 'Aici vezi live ce vede drona.' },
  { id: 'radio', name: 'Telecomandă', view: 'sol', what: 'Cu ea zbori. Merge și la simulator, prin USB-C.' },
  { id: 'charger', name: 'Încărcător', view: 'sol', what: 'Încarcă egal toate cele 6 celule ale bateriei.' },
  { id: 'saver', name: 'Protecție la scurtcircuit', view: 'sol', opt: 1, what: 'O pui între baterie și dronă la prima pornire. Dacă ai greșit o lipitură, oprește curentul.' },
  { id: 'iron', name: 'Letcon', view: 'unelte', opt: 1, what: 'Lipește firele motoarelor și mufa bateriei.' },
  { id: 'driver', name: 'Șurubelnițe', view: 'unelte', opt: 1, what: 'Aproape toate șuruburile dronei sunt hex de 2 sau 2,5 mm.' },
  { id: 'solder', name: 'Aliaj de lipit', view: 'unelte', opt: 1, what: 'Se topește și unește firul cu placa.' },
  { id: 'bag', name: 'Geantă LiPo', view: 'unelte', opt: 1, what: 'Material ignifug: încarci și transporți bateriile mai sigur.' },
];
export const slotOf = (id) => SLOTS.find((s) => s.id === id);

export const PRESETS = {
  eco: { q: { prop: 4, battery: 4 }, b: { frame: 'cadru_s1', motor: 'mot_velox', stack: 'st_taker', prop: 'el_f4', video: 'o4', filter: null, gps: null, buzzer: 'buz', battery: 'bat_ov', goggles: 'n3', radio: 'rc3', charger: 'm7', saver: 'ss', iron: 'let_si', driver: 'sur_ifly', solder: 'sol_seq', bag: 'gea_guard' } },
  med: { q: { prop: 6, battery: 4 }, b: { frame: 'cadru_v2', motor: 'mot_v2', stack: 'st_sky', prop: 'el_f4', video: 'o4pro', filter: 'nd_ge', gps: 'gps', buzzer: 'buz', battery: 'bat_cod', goggles: 'n3', radio: 'rc3', charger: 'm7', saver: 'ss', iron: 'let_si', driver: 'sur_ifly', solder: 'sol_seq', bag: 'gea_guard' } },
  pre: { q: { prop: 8, battery: 4 }, b: { frame: 'cadru_pk5', motor: 'mot_v3', stack: 'st_mamba', prop: 'el_f4', video: 'o4pro', filter: 'nd_ge', gps: 'gps', buzzer: 'buz', battery: 'bat_tat', goggles: 'g3', radio: 'rc3', charger: 'd6', saver: 'ss', iron: 'let_si', driver: 'sur_ifly', solder: 'sol_seq', bag: 'gea_guard' } },
};

// [loc A, loc B, se potrivesc?, de ce nu]
const RULES = [
  ['frame', 'video', (f, v) => f.vid.includes(v.vt), (f, v) => v.vt === 'o4pro' ? 'camera O4 Pro cere un cadru cu loc de 20 mm' : 'cadrul are suport doar pentru camera O4 Pro'],
  ['frame', 'stack', (f, s) => f.st.includes(s.mm), (f, s) => s.mm === 20 ? 'cadrul nu are găuri de 20 × 20 mm' : 'cadrul primește doar stack de 20 × 20 mm'],
  ['frame', 'prop', (f, p) => p.dia <= f.dia, () => 'elicea e prea mare pentru cadru'],
  ['stack', 'motor', (s, m) => m.amp <= s.burst, (s, m) => `motorul poate cere ${fmt(m.amp)} A, prea mult pentru un ESC de ${s.amp} A`],
  ['video', 'filter', (v, f) => f.fit.includes(v.id), () => 'filtrul e pentru alt model de cameră'],
];
export const fmt = (n, d = 1) => n.toLocaleString('ro-RO', { maximumFractionDigits: d });

/** Cu ce se bate cap în cap o piesă, dacă ar intra în build. b: loc → piesă */
export function clashes(slot, part, b) {
  return RULES.flatMap(([x, y, ok, why]) => {
    if (slot !== x && slot !== y) return [];
    const other = slot === x ? y : x, o = b[other];
    if (!o || !part) return [];
    const [m, n] = slot === x ? [part, o] : [o, part];
    return ok(m, n) ? [] : [{ slot: other, why: why(m, n) }];
  });
}
/** Schimbările minime ca piesa să se potrivească: înlocuiește doar ce o încurcă, cu ce e mai aproape ca preț. */
export function fitWith(slot, part, b, parts) {
  const nb = { ...b, [slot]: part }, changed = [], locked = new Set([slot]);
  for (let i = 0; i < 8; i++) {
    const bad = SLOTS.map((s) => s.id).find((id) => !locked.has(id) && clashes(id, nb[id], nb).length);
    if (!bad) return changed;
    const old = nb[bad];
    const cands = parts.filter((p) => p.slot === bad && [...locked].every((l) => !clashes(bad, p, { [l]: nb[l] }).length))
      .sort((p, q) => clashes(bad, p, nb).length - clashes(bad, q, nb).length || Math.abs(p.lei - (old?.lei || 0)) - Math.abs(q.lei - (old?.lei || 0)));
    if (!cands.length && !slotOf(bad).opt) return null;
    nb[bad] = cands[0] || null; locked.add(bad); changed.push({ slot: bad, part: nb[bad] });
  }
  return null;
}

export const count = (s, q) => s.n || q[s.id] || 1;
export const lineCost = (s, p, q) => (p ? Math.round(p.lei * count(s, q)) : 0);
/** Câte bucăți ai deja din piesa aleasă și cât mai ai de plătit pentru rest. */
export const owned = (s, p, q, have) => (p ? Math.min(count(s, q), have?.[p.id] || 0) : 0);
export const lineLeft = (s, p, q, have) => { const h = owned(s, p, q, have); return !p ? 0 : h ? Math.round(p.lei * (count(s, q) - h)) : lineCost(s, p, q); };
export function totals(b, q, have) {
  const t = { drona: 0, sol: 0, unelte: 0, left: 0 };
  for (const s of SLOTS) { t[s.view] += lineCost(s, b[s.id], q); t.left += lineLeft(s, b[s.id], q, have); }
  t.all = t.drona + t.sol + t.unelte;
  return t;
}
/** Fără acestea drona nu se ridică de la sol. */
export const FLYING = ['frame', 'motor', 'stack', 'prop', 'video', 'battery'];
export const missing = (b) => SLOTS.filter((s) => !b[s.id]);

/** Estimări, nu măsurători. Reperul de tracțiune: 1.337 g la motorul VYRO 2208 1950KV cu HQ J37 (test publicat). */
export const SMALL = 35; // cabluri, șuruburi, curea, condensator, mufă
export function flight(b) {
  if (FLYING.some((k) => !b[k])) return null;
  const w = [['Cadru', b.frame.g], ['Motoare', b.motor.g * 4], ['Stack', b.stack.g], ['Elice', b.prop.g * 4 + 4], ['Video', b.video.g],
    ['Accesorii', (b.filter?.g || 0) + (b.gps?.g || 0) + (b.buzzer?.g || 0)], ['Cabluri, șuruburi', SMALL], ['Baterie', b.battery.g]];
  const g = w.reduce((a, x) => a + x[1], 0), { motor: m, prop: p, battery: t } = b;
  const thrust = 4 * 1337 * (p.dia / 4.9) ** 2.5 * (p.pitch / 3.7) ** .4 * (m.kv / 1950) ** .8 * ((m.sd ** 2 * m.sh) / 3872) ** .15;
  const wh = t.mah * 22.2 / 1000 * .8, load = (g / 650) ** 1.5 * (p.pitch / 3.6) ** .25 * (m.kv / 1950) ** .2;
  return { weight: w, g, dry: g - t.g, thrust, ratio: thrust / g, free: wh / (310 * load) * 60, cruise: wh / (175 * load) * 60 };
}
/** Minute până sunt toate pline: la cel mult 2C, plus ~30% pentru egalizarea celulelor. */
export function chargeTime(t, c, n) {
  if (!t || !c) return null;
  const wh = t.mah * 22.2 / 1000, one = Math.max(30, wh / (c.watt / c.ch) * 60) * 1.3;
  return Math.ceil(n / c.ch) * one;
}
