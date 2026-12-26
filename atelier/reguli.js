// Locurile din build, regulile de potrivire și estimările. Fără DOM, ca să poată fi testate separat.
export const SYS = { dji: 'DJI O4', ws: 'Walksnail', ana: 'analog' }, SYS_NAME = { dji: 'DJI O4', ws: 'Walksnail', ana: 'Analog' };
const sysOf = (b) => b.video?.sys || b.goggles?.sys || 'dji';
// opt: drona zboară și fără; extra: nu lasă siluetă decât dacă l-ai scos tu; when: contează numai în unele builduri
export const SLOTS = [
  { id: 'frame', name: 'Cadru', view: 'drona' },
  { id: 'motor', name: 'Motoare', view: 'drona', n: 4 },
  { id: 'stack', name: 'Stack (FC + ESC)', view: 'drona' },
  { id: 'prop', name: 'Elice', view: 'drona', qty: [1, 12], unit: 'seturi' },
  { id: 'video', name: 'Sistem video', view: 'drona' },
  { id: 'fcam', name: 'Cameră FPV', view: 'drona', when: (b) => !!b.video?.nocam },
  { id: 'ant', name: 'Antenă video', view: 'drona', when: (b) => b.video?.sys === 'ana' },
  { id: 'rx', name: 'Receptor radio', view: 'drona', when: (b) => !b.stack?.elrs && (b.radio ? b.radio.link === 'elrs' : sysOf(b) !== 'dji') },
  { id: 'act', name: 'Cameră de acțiune', view: 'drona', opt: 1, extra: 1 },
  { id: 'filter', name: 'Filtru', view: 'drona', opt: 1, when: (b) => b.video ? b.video.id === 'o4pro' || b.video.id === 'o4wide' : sysOf(b) === 'dji' },
  { id: 'gps', name: 'GPS', view: 'drona', opt: 1 },
  { id: 'buzzer', name: 'Buzzer', view: 'drona', opt: 1 },
  { id: 'battery', name: 'Baterii LiPo', view: 'sol', also: 'drona', qty: [1, 8], unit: 'bucăți' },
  { id: 'goggles', name: 'Ochelari', view: 'sol' },
  { id: 'radio', name: 'Telecomandă', view: 'sol' },
  { id: 'charger', name: 'Încărcător', view: 'sol' },
  { id: 'saver', name: 'Protecție la scurtcircuit', view: 'sol', opt: 1 },
  { id: 'iron', name: 'Letcon', view: 'unelte', opt: 1 },
  { id: 'driver', name: 'Șurubelnițe', view: 'unelte', opt: 1 },
  { id: 'solder', name: 'Aliaj de lipit', view: 'unelte', opt: 1 },
  { id: 'bag', name: 'Geantă LiPo', view: 'unelte', opt: 1 },
  { id: 'meter', name: 'Multimetru', view: 'unelte', opt: 1, extra: 1 },
  { id: 'hand', name: 'Ajutor la lipit', view: 'unelte', opt: 1, extra: 1 },
  { id: 'ruck', name: 'Rucsac', view: 'unelte', opt: 1, extra: 1 },
];
export const slotOf = (id) => SLOTS.find((s) => s.id === id);
export const applies = (s, b) => !s.when || !!s.when(b);
export const inView = (s, v) => s.view === v || s.also === v;

export const fmt = (n, d = 1) => n.toLocaleString('ro-RO', { maximumFractionDigits: d });
const inch = (n) => `${fmt(n)}″`, klass = (m) => (m.sd < 21.6 ? 3.5 : m.sd < 26 ? 5 : 7), LOAD = { 3.5: [60, 160], 5: [170, 300], 7: [240, 450] };

// [loc A, loc B, se potrivesc?, de ce nu]
const RULES = [
  ['frame', 'motor', (f, m) => klass(m) === f.size, (f, m) => klass(m) > f.size ? `motorul e pentru drone de ${inch(klass(m))}, prea mare aici` : `motorul e pentru drone de ${inch(klass(m))}, prea slab aici`],
  ['frame', 'motor', (f, m) => f.mt.includes(m.mt), (f, m) => `motorul se prinde la ${m.mt} mm, cadrul are găuri de ${f.mt.join(' sau ')} mm`],
  ['frame', 'prop', (f, p) => p.dia <= f.dia, (f, p) => `elicea de ${inch(p.dia)} e prea mare: cadrul primește cel mult ${inch(f.dia)}`],
  ['frame', 'prop', (f, p) => p.dia > f.size * .9, (f, p) => `elicea de ${inch(p.dia)} e prea mică pentru un cadru de ${inch(f.size)}`],
  ['frame', 'stack', (f, s) => f.st.includes(s.mm), (f, s) => `stackul se prinde la ${s.mm} mm, cadrul are găuri de ${f.st.join(' sau ')} mm`],
  ['frame', 'video', (f, v) => f.vid.includes(v.vt), (f, v) => v.vt === 'o4pro' ? 'cadrul nu are loc de camera mare O4 Pro' : v.vt === 'mic' ? 'cadrul e făcut pentru DJI O4 Pro, nu are prindere de 19 mm' : 'cadrul e făcut pentru O4 Pro; camera mică O4 nu are prindere'],
  ['frame', 'battery', (f, t) => t.g >= LOAD[f.size][0] && t.g <= LOAD[f.size][1], (f, t) => t.g > LOAD[f.size][1] ? `bateria de ${fmt(t.g, 0)} g e prea grea pentru ${inch(f.size)}` : `bateria de ${fmt(t.g, 0)} g e prea mică pentru ${inch(f.size)}`],
  ['frame', 'act', (f, a) => f.size > 4 || a.g < 70, (f, a) => `camera de ${fmt(a.g, 0)} g, cu suport, e prea grea pentru ${inch(f.size)}`],
  ['motor', 'prop', (m, p) => p.ax.includes(m.ax), (m, p) => m.ax === 5 ? 'elicea se prinde cu două șuruburi, iar motorul are ax de 5 mm' : 'elicea are gaură de 5 mm, iar motorul are ax de 1,5 mm'],
  ['motor', 'battery', (m, t) => m.s === t.s, (m, t) => `motorul e făcut pentru ${m.s}S, iar bateria e de ${t.s}S`],
  ['stack', 'battery', (s, t) => t.s >= s.s[0] && t.s <= s.s[1], (s, t) => `placa merge la ${s.s[0]}–${s.s[1]}S, iar bateria e de ${t.s}S`],
  ['stack', 'motor', (s, m) => m.amp <= s.burst, (s, m) => `motorul poate cere ${fmt(m.amp)} A, prea mult pentru un ESC de ${s.amp} A`],
  ['video', 'filter', (v, f) => f.fit.includes(v.id), () => 'filtrul e pentru alt model de cameră'],
  ['video', 'fcam', (v, c) => v.sys === c.sys, (v, c) => `camera e pentru sistemul ${SYS[c.sys]}, iar transmițătorul e ${SYS[v.sys]}`],
  ['video', 'goggles', (v, g) => v.sys === g.sys, (v, g) => `ochelarii văd doar semnal ${SYS[g.sys]}, iar drona transmite ${SYS[v.sys]}`],
  ['video', 'radio', (v, r) => r.link !== 'dji' || v.sys === 'dji', (v) => `DJI FPV RC 3 merge numai cu DJI O4, iar drona are ${SYS[v.sys]}`],
  ['charger', 'battery', (c, t) => t.s <= c.smax, (c, t) => `încărcătorul merge până la ${c.smax}S, iar bateria e de ${t.s}S`],
];

/** Cu ce se bate cap în cap o piesă, dacă ar intra în build. b: loc → piesă */
export function clashes(slot, part, b) {
  return !part ? [] : RULES.flatMap(([x, y, ok, why]) => {
    if (slot !== x && slot !== y) return [];
    const other = slot === x ? y : x, o = b[other]; if (!o) return [];
    const [m, n] = slot === x ? [part, o] : [o, part];
    return ok(m, n) ? [] : [{ slot: other, why: why(m, n) }];
  });
}
/**
 * Repară un build cu cât mai puține schimbări: scoate ce nu mai are rost, înlocuiește ce se bate cap în cap
 * cu piesele păstrate și adaugă ce a devenit necesar. Întoarce lista schimbărilor sau null dacă nu există soluție.
 */
export function repair(want, keep, parts, before = want) {
  let tries = 0; const had = (id) => before[id]?.lei || 0;
  const go = (b, locked, changed) => {
    if (++tries > 400) return null; b = { ...b }; changed = [...changed];
    for (const s of SLOTS) if (b[s.id] && !applies(s, b)) { changed.push({ slot: s.id, part: null, old: b[s.id] }); b[s.id] = null; }
    const bad = SLOTS.find((s) => b[s.id] && !locked.has(s.id) && clashes(s.id, b[s.id], b).length), need = bad || SLOTS.find((s) => !b[s.id] && !s.opt && s.when && applies(s, b) && (before[s.id] || !applies(s, before)));
    if (!need) return SLOTS.some((s) => clashes(s.id, b[s.id], b).length) ? null : changed;
    const only = Object.fromEntries([...locked].map((l) => [l, b[l]])), price = had(need.id);
    const cands = parts.filter((p) => p.slot === need.id && !clashes(need.id, p, only).length).sort((p, q) => clashes(need.id, p, b).length - clashes(need.id, q, b).length || Math.abs(p.lei - price) - Math.abs(q.lei - price));
    for (const p of cands.slice(0, 5)) { const r = go({ ...b, [need.id]: p }, new Set([...locked, need.id]), [...changed.filter((c) => c.slot !== need.id), { slot: need.id, part: p, old: before[need.id] }]); if (r) return r; }
    return need.opt && bad ? go({ ...b, [need.id]: null }, locked, [...changed, { slot: need.id, part: null, old: b[need.id] }]) : null;
  };
  return go(want, new Set(keep), []);
}
/** Ce trebuie schimbat ca piesa să intre în build. */
export const fitWith = (slot, part, b, parts) => repair({ ...b, [slot]: part }, [slot], parts, b);

export const count = (s, q) => s.n || q[s.id] || 1;
/** Prețul piesei în culoarea aleasă (unele culori se vând în alt magazin). */
export const priceOf = (p) => p.lei;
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
export const FLYING = ['frame', 'motor', 'stack', 'prop', 'video', 'fcam', 'ant', 'rx', 'battery'];
export const missing = (b, extra) => SLOTS.filter((s) => !b[s.id] && applies(s, b) && (extra || !s.extra));

/** Estimări, nu măsurători. Reperul de tracțiune: 1.337 g la motorul VYRO 2208 1950KV cu HQ J37 (test publicat). */
export const SMALL = { 3.5: 18, 5: 35, 7: 50 }; // cabluri, șuruburi, curea, condensator, mufă
const G9 = 9.81, volts = (t) => t.s * 3.7;
export function flight(b) {
  if (['frame', 'motor', 'stack', 'prop', 'video', 'battery'].some((k) => !b[k])) return null;
  const { frame: f, motor: m, prop: p, battery: t } = b, V = volts(t), kvv = m.kv * V / (1950 * 22.2);
  const w = [['Cadru', f.g], ['Motoare', m.g * 4], ['Stack', b.stack.g], ['Elice', p.g * 4 + (m.ax === 5 ? 4 : 1)], ['Video', b.video.g + (b.fcam?.g || 0) + (b.ant?.g || 0)],
    ['Cameră de acțiune', b.act?.g || 0], ['Accesorii', (b.filter?.g || 0) + (b.gps?.g || 0) + (b.buzzer?.g || 0) + (b.rx?.g || 0)], ['Cabluri, șuruburi', SMALL[f.size]], ['Baterie', t.g]].filter((x) => x[1]);
  const g = w.reduce((a, x) => a + x[1], 0);
  const thrust = 4 * 1337 * (p.dia / 4.9) ** 2.5 * (p.pitch / 3.7) ** .4 * kvv ** .8 * ((m.sd ** 2 * m.sh) / 3872) ** .15 * (p.blades === 2 ? .88 : 1), ratio = thrust / g;
  const wh = t.mah * V / 1000 * .8, load = (g / 650) ** 1.5 * (p.pitch / 3.6) ** .25 * kvv ** .2 * (5.1 / p.dia) * (p.blades === 2 ? .92 : 1) * (f.duct ? 1.12 : 1), cruise = wh / (175 * load) * 60;
  // viteza: tracțiunea scade cu viteza aerului, iar rezistența crește cu pătratul ei
  const kg = g / 1000, T0 = kg * ratio * G9, vp = m.kv * V * .85 * p.pitch * .0254 / 60 * 1.15, A = { 3.5: .007, 5: .015, 7: .028 }[f.size] + (b.act ? .002 : 0) + (f.duct ? .01 : 0), drag = (v) => .5 * 1.225 * A * v * v;
  const push = (v) => { const T = T0 * Math.max(0, 1 - v / vp); return T > kg * G9 ? Math.sqrt(T * T - (kg * G9) ** 2) : 0; };
  let v = 0, s = .15, t100 = null, vmax = 0; for (let i = 0; i < 6000; i++) { const a = (push(v) * .75 - drag(v) * .75) / kg; if (a < .02) break; v += a * .005; s += .005; if (t100 === null && v >= 27.78) t100 = s; } vmax = v * 3.6;
  let c = 0; for (let i = 0; i < 4000; i++) { const a = (T0 * Math.max(0, 1 - c / vp) - kg * G9 - drag(c) * 1.7) / kg; if (a < .02) break; c += a * .005; }
  const vc = { 3.5: 35, 5: 45, 7: 60 }[f.size];
  return { weight: w, g, dry: g - t.g, thrust, ratio, free: wh / (310 * load) * 60, cruise, vmax, t100, climb: c * 3.6, hover: Math.min(100, 100 / Math.sqrt(ratio)), range: cruise / 60 * vc, vc, amps: m.amp * 4, peak: t.c * t.mah / 1000, wh: t.mah * V / 1000 };
}
/** Pentru cine e buildul și ce e bine să știi despre el. */
export function advice(b, q = {}) {
  const f = flight(b), out = []; if (!f) return null; const size = b.frame.size, sys = b.video.sys, tip = (k, t) => out.push([k, t]);
  const hard = (size === 7 ? 2 : size === 5 ? 1 : 0) - (b.frame.duct ? 1 : 0) + (f.ratio > 10 ? 1 : 0) + (f.vmax > 160 ? 1 : 0) + (b.motor.amp > 52 ? 1 : 0) + (b.motor.kv * volts(b.battery) > 46500 ? 1 : 0);
  const level = hard <= 0 ? 'începători' : hard <= 2 ? 'nivel mediu' : 'avansați', film = sys === 'dji' && b.video.id !== 'o4' || b.video.rec4k || b.act;
  const use = b.frame.duct ? 'filmare de aproape' : size === 7 ? 'distanță lungă' : b.fcam?.id === 'fc_pred' || b.prop.id === 'el_r28' ? 'curse' : film && (b.frame.geo === 'dc' || b.filter) ? 'filmare și freestyle' : size === 3.5 ? 'zbor agil, în spații mici' : 'freestyle';
  if (hard > 2) tip('atent', 'E foarte puternică. Limitează gazul la 60–70% în Betaflight în primele săptămâni.');
  else if (hard > 0) tip('sfat', 'La început limitează gazul la 70% în Betaflight, apoi crește treptat.');
  else tip('bun', 'Iartă greșelile mai ușor, deci e un prim build potrivit după simulator.');
  if (size === 7 && !b.gps) tip('atent', 'La 7″ zbori departe: pune GPS, ca drona să se poată întoarce singură.');
  if (sys === 'ana' && !b.act) tip('sfat', 'Imaginea analog e bună de pilotat, nu de filmat. Pentru clipuri adaugă o cameră de acțiune.');
  if (sys === 'ws' && !b.video.rec4k && !b.act) tip('sfat', 'Walksnail înregistrează doar 1080p. Pentru 4K adaugă o cameră de acțiune.');
  if (b.act) { const n = flight({ ...b, act: null }); tip('sfat', `Camera de acțiune adaugă ${fmt(b.act.g, 0)} g: zbori cu ~${fmt(n.cruise - f.cruise)} min mai puțin și urci mai greu.`); if (sys === 'dji' && b.video.id === 'o4pro') tip('sfat', 'O4 Pro filmează deja 4K. Camera de acțiune merită doar pentru stabilizare și unghi mai bun.'); }
  if (f.ratio < 4) tip('atent', 'Forța e mică pentru greutate: zbor lin, fără figuri.');
  if (f.peak < f.amps * .75) tip('atent', 'La gaz plin bateria e la limită. Alege una cu mai mulți C dacă zbori agresiv.');
  if (b.stack.burst < b.motor.amp * 1.1) tip('sfat', 'ESC-ul are puțină rezervă. Unul mai mare rezistă mai bine la căzături.');
  if ((q.battery || 1) < 3) tip('sfat', `Cu ${q.battery || 1} ${q.battery > 1 ? 'baterii' : 'baterie'} sesiunea e scurtă. Trei sau patru sunt ideale.`);
  if ((q.prop || 1) < 3 && hard <= 1) tip('sfat', 'La început rupi des elice. Ia măcar 4 seturi.');
  if (b.video.id === 'o4pro' && !b.filter) tip('sfat', 'Un filtru ND face filmările ziua mai naturale.');
  if (!b.buzzer) tip('sfat', 'Fără buzzer, o dronă căzută în iarbă se găsește greu.');
  if (f.g >= 250) tip('lege', 'Are peste 249 g: te înregistrezi ca operator și dai testul online. Verifică regulile pe caa.ro.'); else tip('lege', 'Are sub 250 g, dar are cameră, deci tot te înregistrezi ca operator. Verifică pe caa.ro.');
  return { level, use, hard, tips: out };
}
/** Minute până sunt toate pline: la cel mult 2C, plus ~30% pentru egalizarea celulelor. */
export function chargeTime(t, c, n) {
  if (!t || !c) return null;
  const wh = t.mah * volts(t) / 1000, one = Math.max(30, wh / (c.watt / c.ch) * 60) * 1.3;
  return Math.ceil(n / c.ch) * one;
}
