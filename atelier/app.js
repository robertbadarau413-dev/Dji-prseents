import { SLOTS, SYS_NAME, slotOf, applies, inView, fmt, FLYING, clashes, fitWith, repair, count, lineCost, lineLeft, owned, missing, totals, flight, advice, chargeTime } from './reguli.js';
import { DRONES, GROUND, TOOLS, BUNDLES, allOf } from './kituri.js';
import { HELP, GLOSS, tell, SHORT } from './texte.js';
import { saves, savedIn, put, del, connect } from './salvari.js';

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const lei = (n) => Math.round(n).toLocaleString('ro-RO') + ' lei';
const mins = (m) => { const t = Math.round(m * 6) * 10; return `${Math.floor(t / 60)} min${t % 60 ? ` ${t % 60} s` : ''}`; };
const clock = (m) => { const t = Math.round(m * 6) * 10; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const hours = (m) => (m < 100 ? `${Math.round(m / 5) * 5} min` : `${fmt(m / 60)} ore`);
const up1 = (t) => t[0].toUpperCase() + t.slice(1), inch = (n) => `${fmt(n)}″`;
const KEY = 'atelier-fpv-1', GKEY = 'atelier-fpv-graf', PRICES = '26 decembrie 2026', small = () => innerWidth <= 940, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VIEW_NAMES = { drona: 'Drona', sol: 'La sol', unelte: 'Unelte' }, VIEWS = ['perete', 'drona', 'sol', 'unelte'], WALL_MAX = 8;
const SHOP_NOTES = {
  'Rotorama': 'Magazin din Cehia, livrează în București. Închis până pe 3 ianuarie; trimite comenzile din săptămâna 4 ianuarie. Lei la un curs de 5,35.',
  'DJI Store': 'Magazinul oficial DJI. Verifică transportul în coș. Lei la un curs de 5,35.',
  'Dronshop': 'Magazin românesc. Verifică data livrării pe pagina produsului.',
  'iFlyFPV': 'Magazin românesc, livrare prin curier.',
};

/* ---------- grafică ---------- */
const EFFECTS = [
  ['tex', 'Texturi și relief', 'Granulație, fibre și zgârieturi pe fiecare material'], ['ao', 'Ocluzie ambientală', 'Umbră fină în colțuri și între piese'], ['shadow', 'Umbre moi', 'Mai difuze cu cât piesa e mai sus'],
  ['mirror', 'Reflexii pe masă', 'Piesele se văd oglindite în blat'], ['rim', 'Contur Fresnel', 'Lumină subțire pe marginea pieselor'], ['sss', 'Translucență', 'Lumina trece prin elice, TPU și cabluri'],
  ['bloom', 'Strălucire', 'LED-urile și ecranele luminează în jur'], ['aces', 'Tonuri de film (ACES)', 'Contrast și lumini ca la cinema'],
];
const LEVELS = {
  low: { tex: 1, ao: 0, shadow: 1, mirror: 0, rim: 1, sss: 1, bloom: 0, aces: 1, px: 1 }, mid: { tex: 1, ao: 0, shadow: 1, mirror: 1, rim: 1, sss: 1, bloom: 1, aces: 1, px: 1.5 }, high: { tex: 1, ao: 1, shadow: 1, mirror: 1, rim: 1, sss: 1, bloom: 1, aces: 1, px: 2 },
};
const LNAMES = { auto: 'Automat', low: 'Scăzut', mid: 'Mediu', high: 'Ridicat' }, ORDER = ['low', 'mid', 'high'];
let gfx = { level: 'auto', own: null, tags: true, pulse: true }, auto = small() ? 'mid' : 'high';
const effects = () => (gfx.level === 'own' ? gfx.own : LEVELS[gfx.level === 'auto' ? auto : gfx.level]);
function setGfx(x) { gfx = { ...gfx, ...x }; try { localStorage.setItem(GKEY, JSON.stringify(gfx)); } catch { /* fără memorie locală */ } scene?.fx(effects()); }
function onSlow() { const i = ORDER.indexOf(auto); if (gfx.level !== 'auto' || i < 1) return; auto = ORDER[i - 1]; scene.fx(effects()); if (S.panel === 'set') render(); }

let parts = [], byId = {}, scene = null, past = [], hover = null, step = -1, openId = null, asked = null;
const start0 = allOf(BUNDLES.find((x) => x.id === 'med'));
let S = { b: { ...start0.b }, q: { ...start0.q }, c: {}, have: {}, last: {}, view: 'drona', panel: null, tab: 'info', sort: 'lei', explode: 100, lib: { t: 'p', s: 'lei', up: true, size: '', sys: '' } };

/** Piesa cu tot cu culoarea aleasă. Unele culori se vând în alt magazin, la alt preț. */
const tinted = new Map();
function get(id, c = S.c) {
  const p = byId[id], i = c?.[id]; if (!p?.cols || !i || !p.cols[i]) return p || null; const k = id + i;
  if (!tinted.has(k)) { const [name, col, l, shop, url] = p.cols[i]; tinted.set(k, { ...p, col, cname: name, ...(l ? { lei: l, shop, url, alt: [], eur: null } : {}) }); } return tinted.get(k);
}
const resolve = (b, c) => Object.fromEntries(SLOTS.map((s) => [s.id, get(b[s.id], c)])), ids = (b) => Object.fromEntries(SLOTS.map((s) => [s.id, b[s.id]?.id || null]));
const B = () => resolve(S.b);
const T = () => totals(B(), S.q, S.have), nm = (s) => (['gps'].includes(s.id) ? 'GPS' : s.id === 'fcam' ? 'cameră FPV' : s.name[0].toLowerCase() + s.name.slice(1));
const andList = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} și ${a.at(-1)}` : a[0] || '');
/** Locurile care contează acum: cele potrivite sistemului ales, plus extra pe care le-ai pus. */
const live = (b = B(), v) => SLOTS.filter((s) => applies(s, b) && (b[s.id] || !s.extra || S.last[s.id]) && (!v || inView(s, v)));

/* ---------- schimbări ---------- */
/** Pentru scenă: piesa din fiecare loc sau, dacă lipsește, silueta celei scoase ultima (altfel cea mai ieftină care s-ar potrivi). */
function shown() {
  const b = B(); return Object.fromEntries(live(b).map((s) => { if (b[s.id]) return [s.id, { p: b[s.id] }]; const all = parts.filter((p) => p.slot === s.id), ok = all.filter((p) => !clashes(s.id, p, b).length).sort((x, y) => x.lei - y.lei), old = byId[S.last[s.id]]; return [s.id, { p: old && ok.includes(old) ? old : ok[0] || all[0], ghost: true }]; }));
}
const sig = () => JSON.stringify([S.b, S.c, S.q.battery]);
function commit(next, say) {
  $('hint').hidden = true; const before = T().left, was = sig(); past.push({ b: S.b, q: S.q, c: S.c, have: S.have, last: S.last }); if (past.length > 60) past.shift();
  const last = { ...S.last }; for (const s of SLOTS) if (S.b[s.id]) last[s.id] = S.b[s.id]; S = { ...S, last, ...next }; asked = null;
  const d = T().left - before; if (was !== sig()) scene?.build(shown(), S.q.battery);
  render(); save(); toast(`${say}${d ? ` ${d > 0 ? '+' : '−'}${lei(Math.abs(d))}` : ''}`, true);
}
function setHave(p, n) { const s = slotOf(p.slot), k = Math.max(0, Math.min(count(s, S.q), n)), have = { ...S.have }; k ? have[p.id] = k : delete have[p.id]; commit({ have }, k ? `Ai deja ${count(s, S.q) > 1 ? `${k} din ${count(s, S.q)}: ` : ''}${p.name}.` : `Nu mai e bifat: ${p.name}.`); }
/** all: schimbă și piesele care se bat cap în cap cu cea aleasă. Fără el, o piesă nepotrivită nu intră. */
function choose(slot, id, all) {
  const p = byId[id] || null, now = B(); if (S.b[slot] === (id || null)) return;
  const extra = p ? fitWith(slot, p, now, parts) : []; if (extra === null || p && !all && clashes(slot, p, now).length) return;
  const b = { ...S.b, [slot]: id || null }; for (const x of extra) b[x.slot] = x.part?.id || null;
  const more = extra.map((x) => (x.part ? x.part.name : `fără ${nm(slotOf(x.slot))}`));
  commit({ b }, (p ? p.name : `Fără ${nm(slotOf(slot))}`) + (more.length ? `, împreună cu ${more.length > 3 ? `alte ${more.length} schimbări` : more.join(', ')}.` : '.'));
}
/** Pune un kit întreg: piesele lui rămân, iar restul se schimbă doar dacă nu se mai potrivește. */
function kit(k) { const b = B(), want = { ...b, ...Object.fromEntries(Object.entries(k.b).map(([s, id]) => [s, byId[id] || null])) }; return { want, extra: repair(want, Object.keys(k.b).filter((s) => k.b[s]), parts, b) }; }
function useKit(k) { const { want, extra } = kit(k); if (!extra) return toast('Kitul nu se potrivește cu buildul de acum.'); for (const x of extra) want[x.slot] = x.part; commit({ b: ids(want) }, `${k.name}${extra.length ? `, cu ${andList(extra.map((x) => (x.part ? x.part.name : `fără ${nm(slotOf(x.slot))}`)).slice(0, 3))}` : ''}.`); }
function bundle(p) { const o = allOf(p), b = resolve(o.b, {}); for (const x of repair(b, Object.keys(o.b).filter((s) => o.b[s]), parts, {}) || []) b[x.slot] = x.part; return { b, q: o.q }; }
let toastTimer;
function toast(t, undo) { const el = $('toast'); el.firstElementChild.textContent = t; $('undo').hidden = !undo; el.hidden = true; void el.offsetWidth; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, undo ? 5000 : 3600); }
function save() { try { localStorage.setItem(KEY, JSON.stringify({ b: S.b, q: S.q, c: S.c, have: S.have, last: S.last, explode: S.explode, lib: S.lib })); } catch { /* fără memorie locală */ } }
/** Curăță un build citit din memorie: piese care nu mai există, cantități greșite, piese care nu se mai potrivesc. */
function mend(x) {
  if (!x?.b || !x?.q) return null; const y = { ...x, b: {}, q: {} };
  for (const s of SLOTS) { const p = byId[x.b[s.id]]; y.b[s.id] = p?.slot === s.id ? p.id : null; if (s.qty) y.q[s.id] = Math.max(s.qty[0], Math.min(s.qty[1], Math.round(+x.q[s.id]) || s.qty[0])); }
  y.c = Object.fromEntries(Object.entries(x.c || {}).filter(([k, i]) => byId[k]?.cols?.[i])); y.have = Object.fromEntries(Object.entries(x.have || {}).filter(([k, n]) => byId[k] && n > 0)); y.last = Object.fromEntries(Object.entries(x.last || {}).filter(([k, id]) => byId[id]?.slot === k)); if (!(x.explode >= 0 && x.explode <= 100)) y.explode = 100;
  const b = resolve(y.b, y.c); if (SLOTS.some((s) => clashes(s.id, b[s.id], b).length)) { const fix = repair(b, [], parts, b); if (!fix) return null; for (const f of fix) y.b[f.slot] = f.part?.id || null; } return y;
}

/* ---------- builduri salvate ---------- */
const lacks = (b) => missing(b).filter((s) => !['saver', 'filter'].includes(s.id) || b.video);
const hash = (x) => JSON.stringify([x.name, x.b, x.c, x.q]);
function wall() { scene?.wall(saves().slice(0, WALL_MAX).map((x) => { const b = resolve(x.b, x.c), g = {}; for (const s of SLOTS) if (b[s.id] && s.view === 'drona' || s.id === 'battery' && b.battery) g[s.id] = { p: b[s.id] }; if (!g.frame) g.frame = { p: byId[start0.b.frame], skip: true }; return { id: x.id, hash: hash(x), name: x.name, price: lei(totals(b, x.q).all), b: g }; })); hintText(); }
function autoName() { const b = B(), a = `${b.frame ? inch(b.frame.size) : 'Dronă'} ${b.video ? SYS_NAME[b.video.sys] : ''}`.trim(); let n = 1; while (saves().some((x) => x.name === `${a} ${n}`)) n++; return `${a} ${n}`; }
function keepBuild(name) { const same = saves().find((x) => x.name === name); put({ id: same?.id || `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name, b: { ...S.b }, q: { ...S.q }, c: { ...S.c }, at: Date.now() }); toast(same ? `Am actualizat „${name}”.` : `„${name}” e pe perete.`); closePanel(); setView('perete'); render(); }
const code = (x) => 'ATELIER1.' + btoa(unescape(encodeURIComponent(JSON.stringify({ n: x.name, b: Object.fromEntries(Object.entries(x.b).filter(([, v]) => v)), q: x.q, c: x.c })))).replace(/=+$/, '');
function fromCode(t) { try { const x = JSON.parse(decodeURIComponent(escape(atob(t.trim().replace(/^ATELIER1\./, ''))))), y = mend({ b: x.b, q: x.q, c: x.c }); return y && FLYING.some((k) => y.b[k]) ? { name: String(x.n || 'Build primit').slice(0, 40), b: y.b, q: y.q, c: y.c } : null; } catch { return null; } }

/* ---------- panou ---------- */
const TOP_KINDS = ['buy', 'fly', 'set', 'lib', 'saved', 'save'];
function openPanel(kind, tab) {
  if (kind !== 'steps' && step >= 0) stopSteps();
  const fresh = S.panel !== kind || tab && tab !== S.tab; S.panel = kind; if (tab) S.tab = tab; asked = null;
  const s = slotOf(kind); if (s && !inView(s, S.view)) setView(s.view, scene?.closed && s.id);
  if (s && scene?.closed && scene.closed !== s.id) scene.close(s.id);
  render(fresh); if (fresh) $('pbody').scrollTop = 0;
}
function closePanel() { if (step >= 0) stopSteps(); S.panel = null; openId = null; scene?.unpick(); render(); }
function setView(v, near) { S.view = v; hintText(); scene?.view(v, near); }
function insets() {
  const st = $('stage').getBoundingClientRect(), open = !!S.panel, P = $('panel'), W = innerWidth, H = innerHeight, foot = $('dock').getBoundingClientRect().top, calls = !small() && gfx.tags && !scene?.closed && ['drona', 'sol', 'unelte'].includes(S.view) && step < 0 ? 150 : 0;
  if (small()) return { l: 16, r: 16, t: st.top + 6, b: open ? P.offsetHeight + 6 : H - st.bottom + (S.view === 'drona' ? 62 : 10) };
  return { l: 30 + calls, r: (open ? P.offsetWidth + 14 : 0) + 30 + calls, t: st.top + 24, b: H - foot + (S.view === 'perete' ? 14 : 58) };
}
function hintText() {
  const h = $('hint'), first = !past.length && !S.panel && S.view === 'drona' && step < 0, empty = S.view === 'perete' && !saves().length; h.hidden = !(first || empty);
  if (empty) h.textContent = 'Peretele e gol. Apasă „Salvează” și buildul tău apare aici, ca dronă întreagă.'; else if (first) h.textContent = small() ? 'Trage ca să rotești, apasă pe o piesă ca să o schimbi.' : 'Trage ca să rotești, apasă pe o piesă ca să o schimbi. Săgețile ← → schimbă locul, ↑ ↓ trec prin piese.';
}

/** Bifa „Am deja”, cu număr când piesa vine în mai multe bucăți. */
function haveHTML(s, p) { const n = count(s, S.q), h = owned(s, p, S.q, S.have); return `<div class="have" data-id="${esc(p.id)}"><button class="ck" data-act="all" aria-pressed="${h === n ? 'true' : h ? 'mixed' : 'false'}" aria-label="Am deja ${esc(p.name)}"><span>Am deja</span></button>${n > 1 ? stepper(h, n) : ''}</div>`; }
const stepper = (h, n) => `<span class="stp"><button data-act="-1" aria-label="Am mai puține">−</button><output>${h} din ${n}</output><button data-act="1" aria-label="Am mai multe">+</button></span>`;
const row = ([k, v]) => `<div><dt>${esc(k)}${GLOSS[k] ? `<small>${esc(GLOSS[k])}</small>` : ''}</dt><dd>${esc(v)}</dd></div>`;
const kv = (k, v) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`, big = (a) => `<div class="big${a.length === 4 ? ' four' : ''}">${a.map(([v, t]) => `<div><b>${v}</b>${t}</div>`).join('')}</div>`;
function priceTop(s, p) {
  const n = count(s, S.q), u = s.id === 'prop' ? 'set' : 'bucata';
  return `<div class="cost"><b>${n > 1 ? lei(lineCost(s, p, S.q)) : lei(p.lei)}</b><span>${n > 1 ? `${n} × ${fmt(p.lei, 2)} lei ${u}` : ''}${p.eur && n === 1 ? `${fmt(p.eur, 2)} €` : ''}</span></div>`;
}
const colsHTML = (p) => { const cols = byId[p.id].cols, i = S.c[p.id] || 0; return !cols || cols.length < 2 ? '' : `<div class="cols" role="group" aria-label="Culoare">${cols.map((c, k) => `<button data-col="${k}" aria-pressed="${k === i}" aria-label="${esc(c[0])}" title="${esc(c[0])}"><i style="background:${esc(c[1])}"></i></button>`).join('')}<span>${esc(up1(cols[i][0]))}</span></div>`; };
function infoHTML(s, p) {
  const old = byId[S.last[s.id]], okOld = old && !clashes(s.id, old, B()).length;
  if (!p) return `<p>${esc(HELP[s.id].c)}</p><p class="note">Nu e în build, deci nu intră în preț.${FLYING.includes(s.id) ? ' Fără ea, drona nu zboară.' : ''}</p><div class="two" style="grid-template-columns:1fr">${okOld ? `<button class="btn go" id="back">Pune înapoi ${esc(old.name)}</button>` : ''}<button class="btn" data-go="swap">Alege din listă</button></div>`;
  const b = B(), f = flight(b); let top = '', under = '';
  const ct = s.id === 'battery' ? chargeTime(p, b.charger, S.q.battery) : s.id === 'charger' ? chargeTime(b.battery, p, S.q.battery) : null, val = (k) => (p.specs.find((x) => x[0] === k) || [])[1];
  if (s.id === 'battery' && (f || ct)) { top = big([...(f ? [[clock(f.free), 'minute de freestyle'], [clock(f.cruise), 'minute de zbor lin']] : []), ...(ct ? [[hours(ct), `încarci ${S.q.battery === 1 ? 'bateria' : `toate ${S.q.battery}`}`]] : [])]); under = 'Estimări pe drona ta: folosești 80% din baterie și încarci la 2C.'; }
  if (s.id === 'charger' && ct) top = big([[hours(ct), `${S.q.battery} baterii ca ale tale, la 2C (estimat)`]]);
  if (s.id === 'video') { const a = [[val('Cadre pe secundă, 4K') ? '4K' : (val('Rezoluție maximă') || val('Înregistrare') || val('Rezoluție') || '').split(/[ ,]/)[0], val('Cadre pe secundă, 4K') || 'înregistrare'], [val('Unghi de filmare'), 'unghi de filmare'], [val('Întârziere')?.split(',')[0].replace('de la ', ''), 'întârziere'], [val('Putere'), 'putere']].filter((x) => x[0]).slice(0, 3); top = big(a.map(([v, t]) => [esc(v), esc(t)])); }
  if (s.id === 'motor') top = big([...(f ? [[`${fmt(f.ratio)} : 1`, 'forță față de greutate'], [`${fmt(f.vmax, 0)} km/h`, 'viteză maximă']] : []), [`${fmt(p.g * 4, 0)} g`, 'toate patru']]);
  if (s.id === 'prop' && f) top = big([[`${fmt(f.vmax, 0)} km/h`, 'viteză maximă'], [clock(f.cruise), 'minute de zbor lin']]);
  if (s.id === 'act' && f) { const n = flight({ ...b, act: null }); top = big([[`+${fmt(p.g, 0)} g`, 'pe dronă, cu suport'], [`−${mins(n.cruise - f.cruise)}`, 'zbor lin'], [`−${fmt(n.vmax - f.vmax, 0)} km/h`, 'viteză maximă']]); }
  const qty = s.qty ? `<div class="qty"><span>${s.id === 'prop' ? 'Câte seturi' : 'Câte baterii'}</span><button id="less" aria-label="Mai puține">−</button><output>${S.q[s.id]}</output><button id="more" aria-label="Mai multe">+</button></div>` : '';
  const pack = p.pack ? `<p class="note">${s.id === 'motor' ? 'Prețul e pe bucată, dar se vinde în pachete de 2.' : 'Prețul e pe bucată, dar se vinde în pachet de 2: alege un număr par.'}</p>` : '', say = tell(p);
  return `<img class="pic" src="img/${esc(p.id)}.webp" alt="${esc(p.name)}">${colsHTML(p)}${priceTop(s, p)}
    <div class="act">${haveHTML(s, p)}</div>
    <a class="shop" href="${esc(p.url)}" target="_blank" rel="noopener">Vezi la ${esc(p.shop)}</a>
    ${(p.alt || []).map(([sh, l, u]) => `<a class="alt" href="${esc(u)}" target="_blank" rel="noopener">Și la ${esc(sh)}, cu ${lei(l)}</a>`).join('')}
    ${p.more ? `<a class="alt" href="${esc(p.more[2])}" target="_blank" rel="noopener">Opțional: ${esc(p.more[0])}, ${lei(p.more[1])}, neinclus în total</a>` : ''}
    <div class="two"><button class="btn" id="near">${scene?.closed === s.id ? 'Vezi tot buildul' : 'Vezi de aproape'}</button><button class="btn" id="drop">Scoate piesa</button></div>
    ${qty}${top}${under ? `<p class="what">${under}</p>` : ''}<p class="note">${esc(p.note)}${say ? ` ${esc(say)}` : ''}</p>${pack}<dl>${p.specs.map(row).join('')}</dl>`;
}
function learnHTML(s, p) { const h = HELP[s.id], say = p && tell(p); return `<div class="learn"><h3>Ce face</h3><p>${esc(h.c)}</p><h3>Cum funcționează</h3><p>${esc(h.m)}</p><h3>Cum alegi</h3><p>${esc(h.a)}</p>${say ? `<h3>Despre ${esc(p.name)}</h3><p>${esc(say)}</p>` : ''}<div class="err"><h3>Greșeala frecventă</h3><p>${esc(h.g)}</p></div></div>`; }
function option(s, p0, cur, locked) {
  const p = get(p0.id), b = B(), left = (x) => lineLeft(s, x, S.q, S.have), d = left(p) - left(cur), on = p.id === cur?.id, h = owned(s, p, S.q, S.have), pic = `<img src="img/${esc(p.id)}.webp" alt="" loading="lazy">`;
  if (locked) return `<button class="opt no" data-no="${esc(p.id)}" aria-expanded="${asked === p.id}">${pic}<span><b>${esc(p.name)}</b><small>${esc(SHORT(p))}</small></span><em><span class="lock" role="img" aria-label="Nu se potrivește"></span>${fmt(p.lei, 2)} lei</em></button>${asked === p.id ? fixHTML(s, p) : ''}`;
  const fl = s.id === 'battery' && flight({ ...b, battery: p }), extra = fl ? `, ~${clock(fl.free)} min` : '', n = byId[p.id].cols?.length;
  return `<button class="opt" data-id="${esc(p.id)}" ${on ? 'aria-current="true"' : ''}>${pic}<span><b>${esc(p.name)}</b><small>${esc(SHORT(p) + extra)}</small><small>${esc(p.shop)}${n > 1 ? `, ${n} culori` : ''}${h ? `, ai deja${count(s, S.q) > 1 ? ` ${h}` : ''}` : ''}</small></span>
    <em>${fmt(p.lei, 2)} lei<small>${on ? 'ales' : d ? `${d > 0 ? '+' : '−'}${fmt(Math.abs(d), 0)} total` : 'la fel'}</small></em></button>`;
}
/** Ce ar trebui schimbat ca piesa blocată să intre. Apare doar când o apeși. */
function fixHTML(s, p) {
  const b = B(), x = fitWith(s.id, p, b, parts); if (!x) return '<div class="fixit">Nu am găsit piese cu care să meargă în buildul de acum.</div>';
  const d = x.reduce((a, y) => a + lineLeft(slotOf(y.slot), y.part, S.q, S.have) - lineLeft(slotOf(y.slot), b[y.slot], S.q, S.have), lineLeft(s, p, S.q, S.have) - lineLeft(s, b[s.id], S.q, S.have));
  return `<div class="fixit">Ca să intre, se schimbă și: ${esc(andList(x.map((y) => (y.part ? `${nm(slotOf(y.slot))} (${y.part.name})` : `fără ${nm(slotOf(y.slot))}`))))}.<button class="btn" data-all="${esc(p.id)}">Schimbă tot, ${d >= 0 ? '+' : '−'}${lei(Math.abs(d))}</button></div>`;
}
function swapHTML(s, cur) {
  const b = B(), all = parts.filter((p) => p.slot === s.id), ok = all.filter((p) => !clashes(s.id, p, b).length), no = all.filter((p) => !ok.includes(p));
  const sorters = { lei: (p) => p.lei, g: (p) => p.g, min: (p) => -(flight({ ...b, battery: p })?.free || p.mah), v: (p) => -(flight({ ...b, [s.id]: p })?.vmax || 0) };
  const opts = [['lei', 'Preț']].concat(all[0].g ? [['g', 'Greutate']] : [], s.id === 'battery' ? [['min', 'Timp de zbor']] : [], ['motor', 'prop'].includes(s.id) ? [['v', 'Viteză']] : []), key = opts.some((o) => o[0] === S.sort) ? S.sort : 'lei';
  ok.sort((x, y) => sorters[key](x) - sorters[key](y)); no.sort((x, y) => x.lei - y.lei);
  const none = `<button class="opt" data-id="" ${cur ? '' : 'aria-current="true"'} style="grid-template-columns:minmax(0,1fr) auto;padding-left:14px"><b>Fără ${esc(nm(s))}</b><em>${cur ? '−' + lei(lineLeft(s, cur, S.q, S.have)) : 'ales'}</em></button>`;
  const why = new Map(); for (const p of no) { const w = clashes(s.id, p, b)[0].why; (why.get(w) || why.set(w, []).get(w)).push(p); }
  const groups = [...why].sort((x, y) => y[1].length - x[1].length);
  return `<div class="sort"><span>${!ok.length ? 'Nimic nu se potrivește direct cu buildul tău' : ok.length === 1 ? 'O piesă se potrivește' : `${ok.length} se potrivesc cu buildul tău`}</span>${opts.length > 1 && ok.length > 2 ? `<select id="sort" aria-label="Ordonează după">${opts.map(([k, t]) => `<option value="${k}" ${k === key ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}</div><div class="list">${ok.map((p) => option(s, p, cur)).join('')}${none}</div>
    ${no.length ? `<section class="bad"><h3>Nu se potrivesc: ${no.length}</h3><p>Nu le poți alege direct. Apasă pe una ca să vezi ce altceva s-ar schimba.</p>${groups.map(([w, l], i) => `<details data-g="${i}" ${l.some((p) => p.id === asked) || groups.length === 1 && l.length < 5 ? 'open' : ''}><summary>${esc(up1(w))}<b>${l.length}</b></summary><div class="list">${l.map((p) => option(s, p, cur, true)).join('')}</div></details>`).join('')}</section>` : ''}`;
}
function shops() {
  const b = B(), g = new Map();
  for (const s of SLOTS) { const p = b[s.id]; if (p) (g.get(p.shop) || g.set(p.shop, []).get(p.shop)).push({ s, p, n: count(s, S.q), h: owned(s, p, S.q, S.have), l: lineCost(s, p, S.q), left: lineLeft(s, p, S.q, S.have) }); }
  return [...g].sort((x, y) => y[1].length - x[1].length);
}
const packOf = (p, n) => (p.pack ? `${Math.ceil(n / p.pack)} × pachet de ${p.pack}` : n > 1 ? `${n} ×` : ''), cost = (i) => i.reduce((a, x) => a + x.left, 0), label = (p) => p.name + (p.cname ? `, ${p.cname}` : '');
function buyHTML() {
  const t = T(), gone = lacks(B());
  return `<div class="pay"><b>${lei(t.left)}</b><span>${t.left < t.all ? `mai ai de plătit din ${lei(t.all)}` : 'de plătit, fără transport'}</span></div>
    <p class="what">Bifează ce ai deja. Prețul rămas se schimbă pe loc.</p><dl>${Object.keys(VIEW_NAMES).map((v) => kv(VIEW_NAMES[v], lei(t[v]))).join('')}</dl>`
    + shops().map(([shop, items]) => `<section class="grp"><h3><span>${esc(shop)}</span><span>${lei(cost(items))}</span></h3>${items.map((i) => `<div class="row have" data-id="${esc(i.p.id)}" style="display:grid"><button class="ck" data-act="all" aria-pressed="${i.h === i.n ? 'true' : i.h ? 'mixed' : 'false'}" aria-label="Am deja ${esc(i.p.name)}"><span>${esc(label(i.p))}<small>${esc([i.s.name, packOf(i.p, i.n).replace(/ ×$/, i.s.id === 'prop' ? ' seturi' : ' bucăți')].filter(Boolean).join(', '))}</small></span></button><span>${i.h ? `${lei(i.left)}<small><s>${lei(i.l)}</s></small>` : lei(i.l)}</span>
      ${i.n > 1 ? stepper(i.h, i.n) : ''}<div class="ln"><a href="${esc(i.p.url)}" target="_blank" rel="noopener">Vezi în magazin</a><button data-open="${i.s.id}">Detalii</button><button data-drop="${i.s.id}">Scoate</button></div></div>`).join('')}<p>${esc(SHOP_NOTES[shop])}</p></section>`).join('')
    + (gone.length ? `<section class="grp"><h3>Lipsesc din build</h3>${gapsHTML(gone)}</section>` : '')
    + `<p class="note what">Prețuri și stoc verificate pe ${PRICES}, la cea mai ieftină ofertă în stoc găsită. Deschide linkul înainte să comanzi, pentru că se pot schimba.</p>`;
}
const gapsHTML = (l) => l.map((s) => `<button class="gap" data-add="${s.id}">${esc(s.name)}</button>`).join('');
function buyText() {
  const t = T(), f = B().frame, todo = shops().map(([k, v]) => [k, v.filter((i) => i.left > 0)]).filter((x) => x[1].length);
  return `Dronă FPV${f ? ` de ${fmt(f.size)} inch` : ''}, ce mai am de cumpărat (prețuri din ${PRICES})\n\n` + todo.map(([shop, items]) => `${shop}\n${items.map((i) => `- ${`${packOf(i.p, i.n - i.h)} ${label(i.p)}`.trim()}: ${lei(i.left)}\n  ${i.p.url}`).join('\n')}`).join('\n\n') + `\n\nDe plătit, fără transport: ${lei(t.left)}${t.left < t.all ? ` din ${lei(t.all)}` : ''}\n`;
}
const accel = (f) => (f.t100 ? `${f.t100.toFixed(1).replace('.', ',')} s` : 'nu atinge');
function flyHTML() {
  const b = B(), f = flight(b); if (!f) return `<p>Drona nu zboară fără ${esc(andList(missing(b).filter((s) => FLYING.includes(s.id)).map(nm)))}. Pune piesele înapoi ca să vezi estimările.</p><div style="margin-top:12px">${gapsHTML(missing(b).filter((s) => FLYING.includes(s.id)))}</div>`;
  const top = Math.max(...f.weight.map((x) => x[1])), a = advice(b, S.q);
  return `<div class="lvl"><span>Pentru ${a.level}</span><span>Bun la ${a.use}</span></div>
    ${big([[`${fmt(f.vmax, 0)} km/h`, 'viteză maximă'], [accel(f), '0–100 km/h'], [clock(f.free), 'minute de freestyle'], [clock(f.cruise), 'minute de zbor lin']])}
    <dl>${[['Greutate, gata de zbor', `${fmt(f.g, 0)} g`], ['Fără baterie', `${fmt(f.dry, 0)} g`], ['Forța motoarelor', `${fmt(f.thrust / 1000)} kg`], ['Forță față de greutate', `${fmt(f.ratio)} : 1`], ['Viteză la urcare', `${fmt(f.climb, 0)} km/h`], ['Gaz ca să stea pe loc', `${fmt(f.hover, 0)}%`], ['Drum cu o baterie', `${fmt(f.range)} km, la ${f.vc} km/h`], ['Energia bateriei', `${fmt(f.wh)} Wh`], ['Curent la gaz plin', `până la ${fmt(f.amps, 0)} A`]].map(([k, v]) => kv(k, v)).join('')}</dl>
    <h3 class="sub">Sfaturi pentru buildul tău</h3><ul class="tips">${a.tips.map(([k, t]) => `<li class="${k}">${esc(t)}</li>`).join('')}</ul>
    <h3 class="sub">De unde vine greutatea</h3>${f.weight.map(([k, v]) => `<div class="bar"><span>${k}</span><i style="width:${v / top * 100}%"></i><span>${fmt(v, 0)} g</span></div>`).join('')}
    <p class="what" style="margin-top:16px">Sunt estimări calculate din greutate, energia bateriei, turația motorului și mărimea elicei, nu măsurători. Vântul, frigul și stilul de zbor le schimbă. Forța pornește de la testul publicat al motorului iFlight VYRO 2208.</p>`;
}

/* ---------- builduri gata făcute ---------- */
const LIBS = { p: 'Pachete', d: 'Drone', g: 'La sol', t: 'Unelte' }, SORTS = { lei: 'Preț', v: 'Viteză', acc: 'Accelerație', min: 'Timp de zbor', g: 'Greutate', tw: 'Forță față de greutate' };
const stats = new Map();
/** Cifrele unui build gata făcut, calculate o singură dată. */
function stat(k, type) {
  const id = type + k.id; if (stats.has(id)) return stats.get(id); let b, q = {}; if (type === 'p') ({ b, q } = bundle(k)); else b = resolve(k.b, {}); if (type === 'd') q = { battery: 1, prop: 1 };
  const f = flight(b), t = totals(b, q), a = f && advice(b, q); const x = { b, q, f, a, lei: t.all, v: f?.vmax, acc: f?.t100 || 99, min: f?.cruise, g: f?.g, tw: f?.ratio, size: b.frame?.size, sys: (b.video || b.goggles)?.sys }; stats.set(id, x); return x;
}
const nums = (x, on) => `<div class="nums">${[['v', `${fmt(x.f.vmax, 0)}`, 'km/h'], ['min', clock(x.f.cruise), 'min lin'], ['g', fmt(x.f.g, 0), 'grame'], on === 'acc' ? ['acc', x.f.t100 ? x.f.t100.toFixed(2).replace('.', ',') : '–', 's la 100'] : ['tw', `${fmt(x.f.ratio)} : 1`, 'forță']].map(([k, v, t]) => `<div class="${k === on ? 'on' : ''}"><b>${v}</b>${t}</div>`).join('')}</div>`;
function libHTML() {
  const L = S.lib, src = { p: BUNDLES, d: DRONES, g: GROUND, t: TOOLS }[L.t], fly = L.t === 'p' || L.t === 'd', key = fly ? L.s : 'lei', now = B();
  let list = src.map((k) => ({ k, x: stat(k, L.t) })); if (fly && L.size) list = list.filter((o) => String(o.x.size) === L.size); if (L.t !== 't' && L.sys) list = list.filter((o) => o.x.sys === L.sys);
  list.sort((a, b) => (a.x[key] - b.x[key]) * (L.up ? 1 : -1)); const max = Math.max(...list.map((o) => (key === 'acc' && o.x.acc === 99 ? 0 : o.x[key])), 1), sel = (n, o, v) => `<select data-lib="${n}" aria-label="${n === 'size' ? 'Mărime' : n === 'sys' ? 'Sistem video' : 'Ordonează după'}">${Object.entries(o).map(([k, t]) => `<option value="${k}" ${k === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<div class="flt">${segHTML('t', LIBS, L.t, 'lib')}${L.t === 't' ? '' : `<div class="two">${fly ? sel('size', { '': 'Orice mărime', 3.5: '3,5 inch', 5: '5 inch', 7: '7 inch' }, L.size) : ''}${sel('sys', { '': 'Orice sistem', dji: 'DJI O4', ws: 'Walksnail', ana: 'Analog' }, L.sys)}</div>`}${fly ? `<div class="two">${sel('s', SORTS, L.s)}<button class="btn" data-up="1">${L.up ? 'Crescător' : 'Descrescător'}</button></div>` : ''}</div>
    <p class="what">${{ p: 'Dronă, echipament la sol și unelte care se potrivesc între ele.', d: 'Prețul e pentru dronă, cu un set de elice și o baterie. Echipamentul de la sol rămâne al tău, dacă se potrivește.', g: 'Ochelari, telecomandă, încărcător și protecție. Bateriile rămân cele alese.', t: 'Ce folosești la masă, plus transportul bateriilor.' }[L.t]}</p>
    <div class="list">${list.map(({ k, x }) => {
      const on = Object.entries(ids(x.b)).every(([s, id]) => (L.t === 'p' || s in k.b ? (S.b[s] || null) === id : true)), bad = L.t === 'g' && kit(k).extra?.length ? clashes('goggles', byId[k.b.goggles], now)[0]?.why || clashes('radio', byId[k.b.radio], now)[0]?.why || 'cere și altă piesă pe dronă' : '';
      const tag = [fly && inch(x.size), L.t !== 't' && SYS_NAME[x.sys], x.a && `pentru ${x.a.level}`].filter(Boolean).join(', ');
      return `<article class="card${on ? ' here' : ''}"><h3>${esc(k.name)}<span>${lei(x.lei)}</span></h3><p>${esc(k.txt)}</p>${tag ? `<p>${esc(tag)}</p>` : ''}${x.f ? nums(x, key) : `<p>${esc(Object.values(k.b).filter(Boolean).map((id) => byId[id].name).join(', '))}</p>`}${fly ? `<div class="meter"><i style="width:${key === 'acc' && x.acc === 99 ? 0 : x[key] / max * 100}%"></i></div>` : ''}
      ${bad ? `<p class="lack">Nu merge cu drona de acum: ${esc(bad)}.</p>` : ''}<div class="go2"><button class="btn ${on ? '' : 'go'}" data-use="${L.t + k.id}" ${on ? 'disabled' : ''}>${on ? 'E pe masă' : bad ? 'Schimbă și drona' : 'Pune pe masă'}</button></div></article>`;
    }).join('') || '<p>Niciun build cu filtrele astea. Schimbă mărimea sau sistemul.</p>'}</div>`;
}
/* ---------- salvarea și lista de pe perete ---------- */
function saveHTML() {
  const b = B(), t = totals(b, S.q), f = flight(b), gone = lacks(b);
  return `<label class="lbl" for="name">Numele buildului</label><input class="fld" id="name" maxlength="40" value="${esc(autoName())}" autocomplete="off">
    ${f ? nums({ f }, '') : ''}<dl style="margin-top:12px">${kv('Preț întreg', lei(t.all))}${T().left < t.all ? kv('Mai ai de plătit', lei(T().left)) : ''}${b.goggles ? kv('Ochelari', esc(b.goggles.name)) : ''}${b.radio ? kv('Telecomandă', esc(b.radio.name)) : ''}</dl>
    ${gone.length ? `<section class="grp"><h3>${gone.length === 1 ? 'Lipsește o piesă' : `Lipsesc ${gone.length} piese`}</h3><p>${gone.some((s) => FLYING.includes(s.id)) ? 'Fără unele dintre ele drona nu zboară. Poți salva și așa.' : 'Drona zboară și fără ele. Poți salva așa.'}</p>${gapsHTML(gone)}</section>` : '<p class="note">Buildul e complet.</p>'}`;
}
function savedHTML() {
  const l = saves(); return `<p class="what">${l.length ? `${savedIn() === 'cont' ? 'Păstrate în contul tău, le vezi pe orice dispozitiv.' : 'Păstrate pe acest dispozitiv.'}${l.length > WALL_MAX ? ` Pe perete încap ultimele ${WALL_MAX}.` : ''}` : 'Încă nu ai salvat nimic. Apasă „Salvează” în bara de jos și buildul apare aici și pe perete.'}</p><div class="list">${l.map((x) => {
    const b = resolve(x.b, x.c), t = totals(b, x.q, S.have), f = flight(b), a = f && advice(b, x.q), gone = lacks(b);
    return `<article class="card${x.id === openId ? ' here' : ''}" data-save="${esc(x.id)}"><h3>${esc(x.name)}<span>${lei(t.all)}</span></h3><p>${esc([b.frame && inch(b.frame.size), b.video && SYS_NAME[b.video.sys], a && `pentru ${a.level}`].filter(Boolean).join(', '))}${t.left < t.all ? `. Mai ai de plătit ${lei(t.left)}` : ''}</p>${f ? nums({ f }, '') : ''}${gone.length ? `<p class="lack">${gone.length === 1 ? 'Lipsește' : 'Lipsesc'}: ${esc(andList(gone.map(nm)))}.</p>` : ''}
      <details ${x.id === openId ? 'open' : ''}><summary>Toate piesele</summary>${Object.keys(VIEW_NAMES).map((v) => { const r = SLOTS.filter((s) => s.view === v && b[s.id]); return r.length ? `<h3 style="font-size:15px;margin-top:8px">${VIEW_NAMES[v]}<span>${lei(t[v])}</span></h3><dl>${r.map((s) => kv(s.name + (count(s, x.q) > 1 ? ` × ${count(s, x.q)}` : ''), `<a href="${esc(b[s.id].url)}" target="_blank" rel="noopener">${esc(label(b[s.id]))}</a>, ${lei(lineCost(s, b[s.id], x.q))}`)).join('')}</dl>` : ''; }).join('')}${f ? `<h3 style="font-size:15px;margin-top:8px">Performanțe</h3><dl>${kv('0–100 km/h', accel(f))}${kv('Freestyle', mins(f.free))}${kv('Drum cu o baterie', `${fmt(f.range)} km`)}${kv('Urcare', `${fmt(f.climb, 0)} km/h`)}</dl>` : ''}</details>
      <div class="go2"><button class="btn go" data-load="1">Pune pe masă</button><button class="btn" data-code="1">Copiază codul</button><button class="btn" data-del="1">Șterge</button></div></article>`;
  }).join('')}</div><section class="grp"><h3>Adaugă dintr-un cod</h3><p>Codul copiat de la un build îl pune pe perete și pe alt calculator.</p><input class="fld" id="code" placeholder="ATELIER1…" aria-label="Codul buildului" autocomplete="off"><div class="two" style="grid-template-columns:1fr"><button class="btn" data-paste="1">Adaugă pe perete</button></div></section>`;
}

/* ---------- setări ---------- */
const segAt = {};
/** Butoane alăturate cu un singur fundal care alunecă; ține minte de unde pleacă. */
function segHTML(attr, items, on, id = attr) { const k = Object.keys(items), i = k.indexOf(on), from = segAt[id] ?? i; segAt[id] = i; return `<div class="seg c" role="group" data-to="${i}" style="--n:${k.length};--i:${from}${i < 0 ? ';--ink:#0000' : ''}">${k.map((x) => `<button data-${attr}="${x}" aria-pressed="${x === on}">${items[x]}</button>`).join('')}</div>`; }
const swHTML = (k, t, d, on) => `<button class="sw" role="switch" data-fx="${k}" aria-checked="${!!on}"><span>${t}${d ? `<small>${d}</small>` : ''}</span></button>`;
/* ---------- aplicația de calculator ---------- */
let desk = null, install = 'unavailable'; // „available” doar în aplicația Claude pentru calculator
/** Pictograma: o dronă văzută de sus. */
function appIcon() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), line = (w, col, ...p) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
  g.fillStyle = '#10181d'; g.beginPath(); g.roundRect(8, 8, 240, 240, 52); g.fill(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { line(17, '#aab6be', [128, 128], [128 + x * 58, 128 + y * 58]); g.lineWidth = 11; g.strokeStyle = '#5fd0bd'; g.beginPath(); g.arc(128 + x * 58, 128 + y * 58, 30, 0, 7); g.stroke(); }
  g.fillStyle = '#ff8a3d'; g.beginPath(); g.roundRect(102, 86, 52, 84, 14); g.fill(); return c.toDataURL('image/png');
}
async function startDesktop() {
  try {
    desk = await window.claude?.use?.('desktop'); if (!desk) return;
    if (desk.app) { desk.app.dock.setIcon(appIcon()).catch(console.warn); desk.window.setOptions({ width: 1360, height: 860, minWidth: 380, minHeight: 600, backgroundColor: '#0b0f12' }).catch(console.warn); }
    else { install = await desk.install.state(); if (S.panel === 'set') render(); }
  } catch (err) { console.warn(err); }
}
const deskHTML = () => (install === 'available' || (install === 'installed' && desk?.install.open) ? `<h3>Aplicație pe calculator</h3><button class="btn go wide" data-do="app">${install === 'installed' ? 'Deschide aplicația' : 'Instalează ca aplicație'}</button>` : '');
async function useApp() { const x = await desk.install[install === 'installed' ? 'open' : 'request']().catch(() => 'failed'); if (x === 'installed') install = x; if (x === 'failed' || x === 'unavailable') toast('Nu a mers. Încearcă din meniul atelierului: Install as app.'); if (S.panel === 'set') render(); }
function setHTML() {
  const e = effects(), lack = missing(B()).filter((s) => FLYING.includes(s.id)).map(nm);
  return `<div class="set"><div class="two" style="margin:0"><button class="btn go" data-do="lib">Builduri gata făcute</button><button class="btn" data-do="saved">Buildurile mele</button><button class="btn" data-do="build" ${lack.length ? 'disabled' : ''}>Asamblare pas cu pas</button><button class="btn" data-do="buy">Listă de cumpărături</button><button class="btn" data-do="center">Recentrează</button><button class="btn" data-do="undo" ${past.length ? '' : 'disabled'}>Anulează ultima</button></div>
    ${lack.length ? `<p>Pentru asamblare pune întâi: ${esc(andList(lack))}.</p>` : ''}
    <h3>Pe ecran</h3>${small() ? '' : swHTML('tags', 'Etichete pe piese', '', gfx.tags)}${swHTML('pulse', 'Contur, puls și plus la piesele lipsă', gfx.pulse !== false ? 'Acum se văd. Apasă ca să le ascunzi complet' : 'Acum sunt ascunse complet. Apasă ca să le vezi', gfx.pulse !== false)}
    <h3>Grafică</h3>${segHTML('g', LNAMES, gfx.level)}<p>${gfx.level === 'auto' ? `Acum: ${LNAMES[auto].toLowerCase()}. Scade singură dacă imaginea se mișcă greu.` : gfx.level === 'own' ? 'Alegerea ta de mai jos.' : gfx.level === 'high' ? 'Toate efectele, la rezoluție maximă.' : gfx.level === 'mid' ? 'Fără ocluzie ambientală, care cere cel mai mult.' : 'Cea mai fluidă, potrivită pentru telefoane mai vechi.'}</p>
    ${EFFECTS.map(([k, t, d]) => swHTML(k, t, d, e[k])).join('')}${deskHTML()}</div>`;
}

/* ---------- asamblare ---------- */
function steps() {
  const b = B(), v = b.video, pro = v.id === 'o4pro', dji = v.sys === 'dji', small35 = b.frame.size < 4, acc = ['gps', 'buzzer'].filter((s) => b[s]), M = b.motor.mt < 14 ? 'M2' : 'M3', sep = b.motor.ax !== 5;
  return [
    { now: ['frame'], t: 'Cadrul de jos', p: `Prinde cele patru brațe de placa de jos a cadrului ${b.frame.name}. Placa de sus o pui la final.`, l: ['Strânge șuruburile în cruce, pe rând.', 'O picătură de adeziv albastru pe șuruburile care intră în metal.'] },
    { now: ['motor'], t: 'Motoarele', p: `Câte un ${b.motor.name} pe fiecare braț, cu firele spre centru.`, l: [`Patru șuruburi ${M} la fiecare motor.`, 'Verifică să nu atingă bobinajul: dacă șurubul e prea lung, arde motorul.'] },
    { now: ['stack'], t: b.stack.aio ? 'Placa și lipiturile' : 'Stack-ul și lipiturile', p: b.stack.aio ? `Placa ${b.stack.name} stă pe patru gumițe, la 25,5 mm.` : `ESC-ul jos, FC-ul deasupra, pe gumițele de ${b.stack.mm === 30 ? '30,5' : '20'} mm.`, l: ['Lipești cele trei fire ale fiecărui motor. Ordinea nu contează, sensul îl schimbi din Betaflight.', `Lipești mufa ${b.battery.mufa || 'XT60'} și condensatorul: roșu la plus, negru la minus.`, 'Săgeata de pe FC arată spre camera dronei.'] },
    { now: ['video', ...(b.fcam ? ['fcam'] : []), ...(b.ant ? ['ant'] : [])], t: `Sistemul video ${SYS_NAME[v.sys]}`, p: pro ? 'Camera în față, modulul în spate, antenele în afara carbonului.' : dji ? 'Camera stă în adaptorul printat 3D, modulul în spate, antena în afara carbonului.' : 'Camera în față, transmițătorul în spate, antena în afara carbonului.', l: [pro ? 'Alimentează-l din ieșirea de 9–12 V a FC-ului sau din tensiunea bateriei: suportă 7,4–26,4 V.' : dji ? 'Alimentează-l doar din ieșirea de 5 V a FC-ului. Direct la bateria 6S se arde.' : 'Uită-te în fișa lui ce tensiune acceptă și leagă-l la ieșirea potrivită a FC-ului.', v.sys === 'ana' ? 'Firul de imagine al camerei merge la CAM, iar transmițătorul la VTX, pe FC.' : 'TX merge la RX și RX la TX.', 'Montează antena înainte să pornești drona: fără ea, transmițătorul se arde.', ...(b.filter ? ['Pune filtrul pe cameră la final.'] : [])] },
    ...(b.rx ? [{ now: ['rx'], t: 'Receptorul radio', p: `${b.rx.name} stă departe de antena video, cu antena lui la vedere.`, l: ['Patru fire: 5 V, masă, TX la RX și RX la TX.', 'Pune aceeași frază de legare la receptor și la telecomandă.'] }] : []),
    ...(acc.length ? [{ now: acc, t: acc.map((s) => slotOf(s).name).join(' și '), p: `${b.gps ? 'GPS-ul stă sus, cu antena spre cer, departe de antena video. ' : ''}${b.buzzer ? 'Buzzerul îl prinzi unde se aude bine, nu sub carbon.' : ''}`, l: [...(b.gps ? ['Se leagă la un port serial liber de pe FC.'] : []), ...(b.buzzer && b.buzzer.id !== 'buz_beacon' ? ['Se leagă la pinii BZ+ și BZ−, iar cel cu baterie proprie și la 5 V.'] : [])] }] : []),
    { now: ['frame'], lid: 1, seat: 1, t: 'Prima pornire', p: `Închide cadrul, fără elice. ${b.saver ? `Pune ${b.saver.name} între baterie și dronă.` : 'Folosește o protecție la scurtcircuit: acum nu ai una în build.'}`, l: ['Verifică întâi cu multimetrul că plusul și minusul nu se ating.', 'Dacă protecția taie curentul, ai un scurtcircuit: caută lipitura greșită.', 'Miroase a ars sau iese fum: scoate imediat bateria.'] },
    { now: ['frame'], lid: 1, seat: 1, t: 'Betaflight, tot fără elice', p: 'Leagă drona la calculator prin USB-C și deschide Betaflight Configurator.', l: [v.sys === 'ana' ? 'Verifică în OSD că apar tensiunea și timpul.' : 'Activează MSP pentru sistemul video, ca să vezi datele în ochelari.', b.rx || b.stack.elrs ? 'La receptor alege CRSF, apoi leagă telecomanda.' : 'Alege SBUS la receptor, apoi asociază ochelarii și telecomanda.', 'Verifică ordinea și sensul motoarelor.', 'Setează armarea pe un comutator și failsafe-ul.', ...(b.gps ? ['Activează GPS Rescue și testează-l întâi la mică distanță.'] : [])] },
    { now: ['prop'], lid: 1, t: 'Elicele', p: `${b.prop.name}. Două se rotesc spre dreapta, două spre stânga.`, l: ['Muchia mai înaltă a palei e cea care merge înainte.', sep ? 'Prinde fiecare elice cu două șuruburi M2, strânse pe rând.' : 'Strânge piulița cu cheia de 8 mm.', 'De acum, bateria se pune doar afară, pe câmp.'] },
    { now: ['battery', ...(b.act ? ['act'] : [])], lid: 1, t: 'Bateria și primul zbor', p: `${b.battery.name}, cu cureaua bine strânsă.${b.act ? ` ${b.act.name} stă în față, în suportul moale.` : ''}`, l: ['Alege un loc deschis, fără oameni.', 'Primul zbor: un minut la 2 metri, apoi verifici dacă motoarele sunt calde. Dacă nu poți ține degetul pe ele, oprește-te.', 'Aterizezi la circa 3,5 V pe celulă.', ...(b.act ? ['Primele zboruri le faci fără camera de acțiune.'] : [])] },
    { now: [], lid: 1, fly: 1, t: 'Gata de zbor', p: `Drona ta are ${fmt(flight(b).g, 0)} g cu tot cu baterie și ține cam ${mins(flight(b).free)} de freestyle.`, l: ['După fiecare căzătură verifici elicele, brațele și firele.', 'Bateriile le păstrezi la 3,8 V pe celulă, în geanta ignifugă.', small35 ? 'Deși e mică, elicele taie: ține distanță de oameni.' : 'Ține distanță de oameni, animale și clădiri.'] },
  ];
}
function showStep(i) {
  const all = steps(); step = Math.max(0, Math.min(all.length - 1, i)); const c = all[step], done = [...new Set(all.slice(0, step).flatMap((x) => x.now))];
  if (done.includes('video') && S.b.filter) done.push('filter');
  if (S.view !== 'drona') setView('drona');
  scene?.step({ done: c.seat || !c.now.length ? done.concat(c.now) : done.filter((x) => !c.now.includes(x)), now: c.seat ? [] : c.now, lid: c.lid, fly: c.fly, seated: false });
  clearTimeout(showStep.t); if (!c.seat && c.now.length) showStep.t = setTimeout(() => scene?.step({ done, now: c.now, lid: c.lid, seated: true }), 850);
  S.panel = 'steps'; render(true); $('pbody').scrollTop = 0;
}
function stopSteps() { step = -1; clearTimeout(showStep.t); scene?.step(null); }

/* ---------- desenarea interfeței ---------- */
let rollT, rollN = null;
/** Totalul se derulează până la noua valoare. */
function roll(n) { const el = $('total').querySelector('b'), from = rollN ?? n, t0 = performance.now(); rollN = n; cancelAnimationFrame(rollT); if (calm || from === n) { el.textContent = lei(n); return; } (function go(t) { const k = Math.min(1, Math.max(0, (t - t0) / 800)); el.textContent = lei(from + (n - from) * (1 - (1 - k) ** 4)); if (k < 1) rollT = requestAnimationFrame(go); })(t0); }
/** Trage fundalul butoanelor alăturate până la cel ales. */
const slideSegs = () => { for (const s of document.querySelectorAll('.seg[data-to]')) if (s.style.getPropertyValue('--i') !== s.dataset.to) { void s.offsetWidth; s.style.setProperty('--i', s.dataset.to); } };
function render(fresh) {
  const b = B(), t = T(), f = flight(b), lack = missing(b).filter((s) => [...FLYING, 'goggles', 'radio'].includes(s.id)).map(nm), D = document.body.classList;
  D.toggle('open', !!S.panel); scene?.ghosts(gfx.pulse !== false); D.toggle('dr', S.view === 'drona' && step < 0); $('panel').inert = !S.panel; $('set').setAttribute('aria-expanded', S.panel === 'set');
  $('total').querySelector('span').textContent = t.left < t.all ? `de plătit din ${lei(t.all)}` : innerWidth > 1240 ? `Drona ${lei(t.drona)}, la sol ${lei(t.sol)}, unelte ${lei(t.unelte)}` : `din care drona ${lei(t.drona)}`; roll(t.left);
  const a = f && advice(b, S.q), osd = (v, k, c = '') => `<button class="${c}"><b>${v}</b><span>${k}</span></button>`;
  $('osd').innerHTML = S.view !== 'drona' || step >= 0 ? '' : lack.length ? `<button data-warn="1"><b>Nu poți zbura încă</b><span>lipsesc: ${esc(lack.length > 4 ? `${lack.length} piese` : andList(lack))}</span></button>` : osd(`${fmt(f.vmax, 0)} km/h`, 'viteză maximă') + osd(accel(f), '0–100 km/h', 'opt2') + osd(small() ? clock(f.free) : mins(f.free), 'freestyle') + osd(`${fmt(f.g, 0)} g`, 'gata de zbor') + osd(`${fmt(f.ratio)} : 1`, 'forță / greutate', 'opt2') + osd(up1(a.level), 'pentru cine e');
  D.toggle('near', !!scene?.closed); hintText();
  for (const x of $('nav').children) x.setAttribute('aria-pressed', x.dataset.v === S.view); $('nav').style.setProperty('--i', VIEWS.indexOf(S.view)); $('ex').classList.toggle('off', S.view !== 'drona' || step >= 0);
  const here = S.view === 'perete' ? [] : live(b, S.view);
  $('chips').innerHTML = here.map((s) => `<button data-s="${s.id}" class="${!b[s.id] ? 'no' : owned(s, b[s.id], S.q, S.have) === count(s, S.q) ? 'own' : ''}" aria-pressed="${S.panel === s.id}">${esc(s.name)}</button>`).join(''); $('chips').hidden = !here.length;
  $('tags').innerHTML = here.map((s) => { const p = b[s.id], n = count(s, S.q), h = owned(s, p, S.q, S.have); return `<button class="tag${S.panel === s.id ? ' on' : ''}" data-s="${s.id}" hidden><b>${esc(p?.name || `Adaugă ${nm(s)}`)}</b><i>${p ? `${esc(s.name)}, ${h === n ? 'ai deja' : h ? `ai ${h} din ${n}` : lei(lineCost(s, p, S.q))}` : 'nu e în preț'}</i></button>`; }).join('');
  drawPanel(b, fresh); slideSegs(); scene?.select(step >= 0 ? null : slotOf(S.panel)?.id || null);
  requestAnimationFrame(() => { scene?.inset(insets(), false); scene?.wake(); });
}
function drawPanel(b, fresh) {
  const k = S.panel, s = slotOf(k), head = (a, h) => { $('phead').querySelector('p').textContent = a; $('phead').querySelector('h2').textContent = h; }, body = $('pbody'); if (!k) return; // panoul își păstrează conținutul cât timp iese din ecran
  const html = (h) => { const y = body.scrollTop; body.innerHTML = h; body.scrollTop = y; };
  $('ptabs').hidden = !s; $('pfoot').hidden = !['steps', 'buy', 'save'].includes(k);
  if (s) {
    const p = b[k], n = parts.filter((x) => x.slot === k).length; head(s.name, p ? p.name : `Fără ${nm(s)}`);
    [...$('ptabs').children].forEach((t, i) => { const on = t.dataset.t === S.tab; t.setAttribute('aria-pressed', on); if (on) $('ptabs').style.setProperty('--i', i); });
    $('ptabs').children[1].textContent = `Schimbă (${n})`;
    html(S.tab === 'swap' ? swapHTML(s, p) : S.tab === 'learn' ? learnHTML(s, p) : infoHTML(s, p));
  } else if (k === 'buy') {
    head('Grupate pe magazine', 'Listă de cumpărături'); html(buyHTML()); $('pfoot').innerHTML = `<button class="btn go" id="copy" ${T().left ? '' : 'disabled'}>Copiază ce mai ai de luat</button>`;
  } else if (k === 'set') { head('Versiunea 3.1', 'Setări'); html(setHTML()); }
  else if (k === 'fly') { head('Pentru buildul de pe masă', 'Performanțe și sfaturi'); html(flyHTML()); }
  else if (k === 'lib') { head('Alegi, apoi schimbi ce vrei', 'Builduri gata făcute'); html(libHTML()); }
  else if (k === 'saved') { head('Cele de pe perete', 'Buildurile mele'); html(savedHTML()); }
  else if (k === 'save') { const old = $('name')?.value; head('Îl agăți pe perete', 'Salvează buildul'); html(saveHTML()); if (old && !fresh) $('name').value = old; $('pfoot').innerHTML = '<button class="btn go" id="keep">Salvează pe perete</button>'; }
  else if (k === 'steps') {
    const all = steps(), c = all[step]; head(`Pasul ${step + 1} din ${all.length}`, c.t);
    html(`<div class="steps">${all.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div><div class="step"><p>${esc(c.p)}</p><ul>${c.l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`);
    $('pfoot').innerHTML = `<button class="btn" id="prev" ${step ? '' : 'disabled'}>Înapoi</button><button class="btn go" id="next">${step < all.length - 1 ? 'Pasul următor' : 'Închide'}</button>`;
  }
  if (s && fresh) nearby(s, b[k]);
  if (fresh) { // conținutul nou urcă pe rând, doar la deschidere sau la schimbarea filei
    body.classList.remove('in'); void body.offsetWidth; const kids = [...body.children].flatMap((x) => (x.matches('.list,.set') ? [...x.children] : [x])); kids.forEach((x, i) => x.style.setProperty('--k', Math.min(i, 9))); body.classList.add('in'); clearTimeout(drawPanel.t); drawPanel.t = setTimeout(() => body.classList.remove('in'), 1400);
  }
}

/** Cele șase piese potrivite cu preț apropiat se construiesc din timp, ca schimbarea să nu sacadeze. */
function nearby(s, cur) {
  const b = B(), ok = parts.filter((p) => p.slot === s.id && p.id !== cur?.id && !clashes(s.id, p, b).length).sort((x, y) => Math.abs(x.lei - (cur?.lei || 0)) - Math.abs(y.lei - (cur?.lei || 0)));
  scene?.prepare(ok.slice(0, 6).map((p) => [s.id, get(p.id)]));
}
$('pbody').addEventListener('pointerover', (e) => { const p = byId[e.target.closest?.('.opt[data-id]')?.dataset.id]; if (p && nearby.last !== p.id) { nearby.last = p.id; scene?.prepare([[p.slot, get(p.id)]], true); } });

/* ---------- etichete și siluete peste scenă ---------- */
/** Piesele scoase: un contur pentru fiecare, păstrat între cadre ca pulsul să nu o ia de la capăt. */
const veil = new Map(), curve = (p) => { const m = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`, n = p.length; let d = `M${m(p[n - 1], p[0])}`; for (let i = 0; i < n; i++) d += `Q${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)} ${m(p[i], p[(i + 1) % n])}`; return d + 'Z'; };
function drawGhosts(list) {
  const seen = new Set();
  for (const g of list) {
    seen.add(g.key); let v = veil.get(g.key);
    if (!v) {
      const el = (c) => { const x = document.createElementNS('http://www.w3.org/2000/svg', 'path'); x.setAttribute('class', c); $('ghosts').append(x); return x; }; v = { fog: el('fog pulse'), dots: el('dots pulse') };
      if (!(['up', 'esc'].includes(g.key) || g.slot === 'video' && g.key === 'ant')) { v.plus = document.createElement('button'); v.plus.dataset.s = g.slot; v.plus.dataset.add = g.slot; v.plus.textContent = `Adaugă ${nm(slotOf(g.slot))}`; $('pluses').append(v.plus); } veil.set(g.key, v);
    }
    const d = curve(g.pts); v.fog.setAttribute('d', d); v.dots.setAttribute('d', d); if (v.plus) { v.plus.className = `plus${Math.min(g.w, g.h) < 70 ? ' s' : ''}`; v.plus.style.transform = `translate(${g.x}px,${g.y}px)`; }
  }
  for (const [k, v] of veil) if (!seen.has(k)) { v.fog.remove(); v.dots.remove(); v.plus?.remove(); veil.delete(k); }
}
function overlay(rect, ghosts, moving) {
  $('over').classList.toggle('mv', moving); drawGhosts(ghosts());
  const svg = $('leads');
  if (small() || step >= 0 || !gfx.tags || S.view === 'perete' || document.body.classList.contains('near')) { svg.innerHTML = ''; for (const t of $('tags').children) t.hidden = true; return; }
  const r0 = $('stage').getBoundingClientRect(), st = { left: r0.left, right: r0.right - (S.panel ? $('panel').offsetWidth + 14 : 0), top: r0.top, bottom: r0.bottom, height: r0.height }, mid = (st.left + st.right) / 2, L = [], R = [];
  for (const t of $('tags').children) {
    const r = rect(t.dataset.s); if (!r) { t.hidden = true; continue; }
    (((r.x0 + r.x1) / 2 < mid) ? L : R).push({ t, r, x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 });
  }
  const max = Math.max(3, Math.floor((st.height - 90) / 54)); // cât încape pe o coloană
  for (const [a, z] of [[L, R], [R, L]]) { a.sort((p, q) => Math.abs(p.x - mid) - Math.abs(q.x - mid)); while (a.length > Math.min(max, z.length + 1)) z.push(a.shift()); }
  let out = '';
  for (const [col, right] of [[L, false], [R, true]]) {
    col.sort((p, q) => p.y - q.y); let y = st.top + 24; const end = st.bottom - 74;
    col.forEach((c, i) => { c.ly = Math.max(y, Math.min(c.y - 24, end - (col.length - i) * 54)); y = c.ly + 54; });
    for (const c of col) {
      const w = c.t.offsetWidth || 176, half = Math.min((st.right - st.left) / 2 - 34, 640), x = right ? mid + half - w : mid - half; c.t.hidden = false; c.t.style.transform = `translate(${x}px,${c.ly}px)`;
      const ex = right ? x : x + w, ey = c.ly + 24, k = right ? -22 : 22; out += `<path class="lead" d="M${ex} ${ey}h${k}L${c.x} ${c.y}"/><circle cx="${c.x}" cy="${c.y}" r="3"/>`;
    }
  }
  svg.innerHTML = out;
}


/* ---------- evenimente ---------- */
const toggle = (k) => (S.panel === k ? closePanel() : openPanel(k));
function undo() { const p = past.pop(); if (!p) return; const was = sig(); Object.assign(S, p); asked = null; $('toast').hidden = true; if (was !== sig()) scene?.build(shown(), S.q.battery); if (step >= 0 && FLYING.some((k) => !S.b[k] && applies(slotOf(k), B()))) return closePanel(); render(); save(); if (step >= 0) showStep(step); }
function go(v) { if (!v || v === S.view && !scene?.closed) return; if (step >= 0) stopSteps(); const s = slotOf(S.panel); if (s && !inView(s, v) || S.panel === 'steps') S.panel = null; if (v !== 'perete' && S.panel === 'saved' || small() && S.panel) S.panel = null; setView(v); render(); }
$('total').onclick = () => toggle('buy'); $('set').onclick = () => toggle('set'); $('undo').onclick = undo; $('close').onclick = closePanel; $('save').onclick = () => toggle('save');
$('nav').onclick = (e) => go(e.target.closest('[data-v]')?.dataset.v);
$('explode').oninput = (e) => { S.explode = +e.target.value; scene?.explode(S.explode / 100); }; $('explode').onchange = save;
$('chips').onclick = $('tags').onclick = (e) => { const s = e.target.closest('[data-s]')?.dataset.s; if (s) openPanel(s, S.b[s] ? 'info' : 'swap'); };
$('osd').onclick = (e) => { const b = e.target.closest('button'); if (b) openPanel('fly'); };
$('pluses').onclick = (e) => { const s = e.target.closest('[data-s]')?.dataset.s; if (s) openPanel(s, 'swap'); };
$('ptabs').onclick = (e) => { if (e.target.dataset.t && e.target.dataset.t !== S.tab) { S.tab = e.target.dataset.t; asked = null; render(true); $('pbody').scrollTop = 0; } };
function inSettings(d) {
  if (d.g) { setGfx({ level: d.g }); render(); } else if (d.fx === 'tags') { setGfx({ tags: !gfx.tags }); render(); } else if (d.fx === 'pulse') { setGfx({ pulse: gfx.pulse === false }); if (!gfx.pulse) drawGhosts([]); render(); }
  else if (d.fx) { const e = effects(); setGfx({ level: 'own', own: { ...e, px: e.px, [d.fx]: e[d.fx] ? 0 : 1 } }); render(); }
  else if (d.do === 'center') { scene?.reset(); render(); } else if (d.do === 'undo') undo(); else if (d.do === 'build') showStep(0); else if (d.do === 'app') useApp(); else if (d.do === 'saved') { if (S.view !== 'perete') setView('perete'); openPanel('saved'); } else if (d.do) openPanel(d.do);
}
const gone = new Map();
function useLib(id) {
  const t = id[0], k = { p: BUNDLES, d: DRONES, g: GROUND, t: TOOLS }[t].find((x) => x.id === id.slice(1));
  if (t === 'p') { const { b, q } = bundle(k); commit({ b: ids(b), q: { ...q }, c: {} }, `${k.name} e pe masă.`); } else useKit(k);
  const v = { p: 'drona', d: 'drona', g: 'sol', t: 'unelte' }[t]; if (S.view !== v) setView(v); if (small()) closePanel(); else render();
}
$('pbody').onclick = async (e) => {
  const c = e.target.closest('button'), d = c?.dataset, y0 = $('pbody').scrollTop, at = () => { $('pbody').scrollTop = y0; };
  if (d?.g !== undefined && S.panel === 'set' || c && S.panel === 'set') { const sel = Object.entries(d).map(([k, v]) => `[data-${k}="${v}"]`).join(''); inSettings(d); if (S.panel === 'set' && sel) $('pbody').querySelector(sel)?.focus({ preventScroll: true }); return; }
  if (!c) return;
  if (S.panel === 'lib') { if (d.t && c.closest('.seg')) { S.lib.t = d.t; save(); render(true); $('pbody').scrollTop = 0; } else if (d.up) { S.lib.up = !S.lib.up; save(); render(true); } else if (d.use) useLib(d.use); return; }
  const card = c.closest('[data-save]'), x = card && saves().find((z) => z.id === card.dataset.save);
  if (x && d.load) { commit({ b: { ...x.b }, q: { ...x.q }, c: { ...x.c } }, `„${x.name}” e pe masă.`); closePanel(); setView('drona'); return render(); }
  if (x && d.del) { del(x.id); gone.set(x.id, x); toast(`Am șters „${x.name}”.`); const u = $('undo'); u.hidden = false; u.onclick = () => { put({ ...x }); $('toast').hidden = true; u.onclick = undo; }; setTimeout(() => { u.onclick = undo; }, 5000); return; }
  if (x && d.code) return copy(code(x), 'Codul e copiat. Lipește-l în atelier, pe celălalt calculator.');
  if (d.paste) { const n = fromCode($('code').value); if (!n) { $('code').animate?.([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 300 }); return toast('Codul nu e complet. Copiază-l din nou, cu tot cu ATELIER1.'); } put({ ...n, id: `b${Date.now().toString(36)}`, at: Date.now() }); return toast(`„${n.name}” e pe perete.`); }
  if (d.act) { const p = byId[c.closest('[data-id]').dataset.id], s = slotOf(p.slot), n = count(s, S.q), h = owned(s, p, S.q, S.have); if (d.act !== 'all' && (h + +d.act < 0 || h + +d.act > n)) return; setHave(p, d.act === 'all' ? (h === n ? 0 : n) : h + +d.act); at(); $('pbody').querySelector(`[data-id="${p.id}"] [data-act="${d.act}"]`)?.focus({ preventScroll: true }); return; }
  if (d.open) return openPanel(d.open, 'info'); if (d.add) return openPanel(d.add, 'swap'); if (d.go) { S.tab = d.go; return render(true); }
  if (d.drop) { choose(d.drop, ''); return at(); }
  const s = slotOf(S.panel); if (!s) return;
  if (d.col !== undefined) { const p = B()[s.id], cols = { ...S.c }; +d.col ? cols[p.id] = +d.col : delete cols[p.id]; commit({ c: cols }, `${p.name}, ${byId[p.id].cols[+d.col][0]}.`); at(); $('pbody').querySelector(`[data-col="${d.col}"]`)?.focus({ preventScroll: true }); return; }
  if (d.no) { const open = [...$('pbody').querySelectorAll('details[open]')].map((x) => x.dataset.g); asked = asked === d.no ? null : d.no; render(); for (const g of open) { const o = $('pbody').querySelector(`details[data-g="${g}"]`); if (o) o.open = true; } at(); const o = $('pbody').querySelector(`[data-no="${d.no}"]`); if (o) { if (asked) o.classList.add('shake'); o.focus({ preventScroll: true }); o.nextElementSibling?.matches('.fixit') && o.nextElementSibling.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } return; }
  if (d.all) { choose(s.id, d.all, true); $('pbody').scrollTop = 0; return; }
  if (c.id === 'drop') { choose(s.id, ''); $('pbody').scrollTop = 0; return; } if (c.id === 'back') { choose(s.id, S.last[s.id]); return; }
  if (c.id === 'near') { scene?.close(scene.closed === s.id ? null : s.id); render(); $('near').focus({ preventScroll: true }); return; }
  if (c.matches('.opt')) { choose(s.id, d.id); return at(); }
  if (c.id === 'less' || c.id === 'more') { const n = S.q[s.id] + (c.id === 'more' ? 1 : -1), id = c.id; if (n >= s.qty[0] && n <= s.qty[1]) { commit({ q: { ...S.q, [s.id]: n } }, `${n} ${n === 1 ? (s.id === 'prop' ? 'set de elice' : 'baterie') : s.id === 'prop' ? 'seturi de elice' : 'baterii'}.`); at(); $(id).focus({ preventScroll: true }); } }
};
$('pbody').onchange = (e) => { if (e.target.id === 'sort') { S.sort = e.target.value; render(); $('sort').focus(); } const n = e.target.dataset?.lib; if (n) { S.lib[n] = e.target.value; if (n === 's') S.lib.up = !['v', 'min', 'tw'].includes(e.target.value); save(); render(true); $('pbody').querySelector(`[data-lib="${n}"]`)?.focus(); } };
async function copy(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); } catch { toast('Browserul nu a permis copierea.'); } }
$('pfoot').onclick = (e) => {
  if (e.target.id === 'prev') showStep(step - 1);
  if (e.target.id === 'next') step < steps().length - 1 ? showStep(step + 1) : closePanel();
  if (e.target.id === 'copy') copy(buyText(), 'Lista e copiată.');
  if (e.target.id === 'keep') keepBuild($('name').value.trim() || autoName());
};
// săgețile: stânga și dreapta schimbă locul, sus și jos trec prin piesele de acolo
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && S.panel) return closePanel(); if (e.key === 'Enter' && e.target.id === 'name') return keepBuild(e.target.value.trim() || autoName());
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input,select,textarea')) return; const side = { ArrowLeft: -1, ArrowRight: 1 }[e.key], ud = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (side) { e.preventDefault(); if (step >= 0) return showStep(step + side); go(VIEWS[VIEWS.indexOf(S.view) + side]); }
  if (ud && step < 0) { if (e.target.closest?.('#pbody') && !slotOf(S.panel)) return; e.preventDefault(); if (S.view === 'perete') { const l = saves(); if (l.length) { openId = l[(l.findIndex((x) => x.id === openId) + ud + l.length) % l.length].id; showSaved(); } return; } const l = live(B(), S.view), i = l.findIndex((s) => s.id === S.panel), n = l[i < 0 ? (ud > 0 ? 0 : l.length - 1) : (i + ud + l.length) % l.length]; openPanel(n.id, S.b[n.id] ? 'info' : 'swap'); }
});
function showSaved() { openPanel('saved'); render(); requestAnimationFrame(() => { const el = $('pbody').querySelector(`[data-save="${openId}"]`); if (el) $('pbody').scrollTo({ top: el.offsetTop - $('pbody').offsetTop - 8, behavior: calm ? 'auto' : 'smooth' }); }); }
addEventListener('resize', () => { if (parts.length) render(); });

/* ---------- pornire ---------- */
async function start(data) {
  try { parts = await (await fetch('piese.json')).json(); } catch { $('loadtext').textContent = 'Lista de piese nu s-a încărcat. Reîncarcă pagina.'; return; }
  byId = Object.fromEntries(parts.map((p) => [p.id, p]));
  let old = data?.S; if (!old) { try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* fără memorie locală */ } }
  const y = mend(old); if (y) S = { ...S, ...y, lib: { ...S.lib, ...y.lib }, view: VIEWS.includes(y.view) ? y.view : 'drona', tab: ['info', 'swap', 'learn'].includes(y.tab) ? y.tab : 'info', panel: slotOf(y.panel) || TOP_KINDS.includes(y.panel) ? y.panel : null };
  try { gfx = { ...gfx, ...JSON.parse(localStorage.getItem(GKEY)) }; } catch { /* fără memorie locală */ } if (!LNAMES[gfx.level] && !(gfx.level === 'own' && gfx.own)) gfx.level = 'auto';
  $('explode').value = S.explode; render(true);
  try {
    const [{ createScene }] = await Promise.all([import('./scena.js'), Promise.race([Promise.all(['600', '700', '800', 'italic 800'].map((w) => document.fonts.load(`${w} 20px Figtree`))), new Promise((ok) => setTimeout(ok, 2500))])]);
    scene = createScene($('scene'), { onPick: (s) => { if (step >= 0) return; s ? openPanel(s, S.panel === s ? S.tab : 'info') : S.panel && !small() ? closePanel() : 0; }, onWall: (id) => { openId = id; if (S.view !== 'perete') setView('perete'); showSaved(); }, onHover: (s) => { if (hover !== s) { hover = s; for (const t of $('tags').children) t.classList.toggle('hot', t.dataset.s === s); } }, onFrame: overlay, onSlow });
    scene.fx(effects()); scene.inset(insets(), true); scene.explode(S.explode / 100); scene.view(S.view); scene.build(shown(), S.q.battery); scene.reset();
    scene.ghosts(gfx.pulse !== false); await scene.ready(); $('load').hidden = true; render();
  } catch (err) {
    console.error(err); $('loadtext').textContent = 'Modelul 3D nu pornește în acest browser. Piesele, prețurile și lista merg în continuare.';
    $('chips').style.display = 'flex'; $('chips').style.flexWrap = 'wrap';
  }
  connect((x) => !!mend(x), () => { for (const x of saves()) { const m = mend(x); Object.assign(x, { b: m.b, q: m.q, c: m.c }); } wall(); if (S.panel === 'saved') render(); });
}
startDesktop();
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
