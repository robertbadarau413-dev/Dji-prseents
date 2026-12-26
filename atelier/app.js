import { SLOTS, PRESETS, slotOf, fmt, FLYING, clashes, fitWith, count, lineCost, lineLeft, owned, missing, totals, flight, chargeTime } from './reguli.js';

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const lei = (n) => Math.round(n).toLocaleString('ro-RO') + ' lei';
const mins = (m) => { const t = Math.round(m * 6) * 10; return `${Math.floor(t / 60)} min${t % 60 ? ` ${t % 60} s` : ''}`; };
const clock = (m) => { const t = Math.round(m * 6) * 10; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const hours = (m) => (m < 100 ? `${Math.round(m / 5) * 5} min` : `${fmt(m / 60)} ore`);
const KEY = 'atelier-fpv-1', GKEY = 'atelier-fpv-graf', small = () => innerWidth <= 940;
const VIEW_NAMES = { drona: 'Drona', sol: 'La sol', unelte: 'Unelte' };
const SHOP_NOTES = {
  'Rotorama': 'Magazin din Cehia, livrează în București. Închis până pe 3 ianuarie; trimite comenzile din săptămâna 4 ianuarie. Lei la un curs de 5,35.',
  'DJI Store': 'Magazinul oficial DJI. Verifică transportul în coș. Lei la un curs de 5,35.',
  'Dronshop': 'Magazin românesc. O4 simplu se livrează din 30 decembrie.',
  'iFlyFPV': 'Magazin românesc, livrare prin curier.',
};
const PNAMES = { eco: 'Economic', med: 'Mediu', pre: 'Premium' };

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
let gfx = { level: 'auto', own: null, tags: true }, auto = small() ? 'mid' : 'high';
const effects = () => (gfx.level === 'own' ? gfx.own : LEVELS[gfx.level === 'auto' ? auto : gfx.level]);
function setGfx(x) { gfx = { ...gfx, ...x }; try { localStorage.setItem(GKEY, JSON.stringify(gfx)); } catch { /* fără memorie locală */ } scene?.fx(effects()); }
function onSlow() { const i = ORDER.indexOf(auto); if (gfx.level !== 'auto' || i < 1) return; auto = ORDER[i - 1]; scene.fx(effects()); if (S.panel === 'set') render(); }

let parts = [], byId = {}, scene = null, past = [], hover = null, step = -1;
let S = { b: { ...PRESETS.med.b }, q: { ...PRESETS.med.q }, have: {}, last: {}, view: 'drona', panel: null, tab: 'info', sort: 'lei', explode: 100 };
const B = () => Object.fromEntries(SLOTS.map((s) => [s.id, byId[S.b[s.id]] || null]));
const T = () => totals(B(), S.q, S.have), nm = (s) => (s.id === 'gps' ? 'GPS' : s.name[0].toLowerCase() + s.name.slice(1));
const andList = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} și ${a.at(-1)}` : a[0] || '');
const inView = (s, v = S.view) => s.view === v || s.also === v;

/* ---------- schimbări ---------- */
/** Pentru scenă: piesa din fiecare loc sau, dacă lipsește, silueta celei scoase ultima (altfel cea mai ieftină care s-ar potrivi). */
function shown() {
  const b = B(); return Object.fromEntries(SLOTS.map((s) => { if (b[s.id]) return [s.id, { p: b[s.id] }]; const all = parts.filter((p) => p.slot === s.id), old = byId[S.last[s.id]]; return [s.id, { p: old || all.filter((p) => !clashes(s.id, p, b).length).sort((x, y) => x.lei - y.lei)[0] || all[0], ghost: true }]; }));
}
function commit(next, slot, say) {
  $('hint').style.visibility = 'hidden';
  const before = T().left, was = B(), q0 = S.q; past.push({ b: S.b, q: S.q, have: S.have, last: S.last }); if (past.length > 60) past.shift();
  const last = { ...S.last }; for (const s of SLOTS) if (S.b[s.id]) last[s.id] = S.b[s.id]; S = { ...S, last, ...next };
  const d = T().left - before; if (q0.battery !== S.q.battery || SLOTS.some((s) => (was[s.id]?.id || null) !== (S.b[s.id] || null))) scene?.build(shown(), S.q.battery, slot);
  render(); save(); toast(`${say}${d ? ` ${d > 0 ? '+' : '−'}${lei(Math.abs(d))}` : ''}`, true);
}
function setHave(p, n) { const s = slotOf(p.slot), k = Math.max(0, Math.min(count(s, S.q), n)), have = { ...S.have }; k ? have[p.id] = k : delete have[p.id]; commit({ have }, null, k ? `Ai deja ${count(s, S.q) > 1 ? `${k} din ${count(s, S.q)}: ` : ''}${p.name}.` : `Nu mai e bifat: ${p.name}.`); }
function choose(slot, id) {
  const p = byId[id] || null, now = B(), extra = p ? fitWith(slot, p, now, parts) : [];
  if (extra === null || S.b[slot] === id) return;
  const b = { ...S.b, [slot]: id || null };
  for (const x of extra) b[x.slot] = x.part?.id || null;
  const more = extra.map((x) => (x.part ? x.part.name : `fără ${nm(slotOf(x.slot))}`));
  commit({ b }, slot, (p ? p.name : `Fără ${nm(slotOf(slot))}`) + (more.length ? `, împreună cu ${more.join(', ')}.` : '.'));
}
let toastTimer;
function toast(t, undo) { $('toast').firstElementChild.textContent = t; $('undo').hidden = !undo; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, undo ? 5000 : 3600); }
function save() { try { localStorage.setItem(KEY, JSON.stringify({ b: S.b, q: S.q, have: S.have, last: S.last, explode: S.explode })); } catch { /* fără memorie locală */ } }
function valid(x) {
  if (!x?.b || !x?.q) return false;
  for (const s of SLOTS) { const p = byId[x.b[s.id]]; if (p ? p.slot !== s.id : x.b[s.id]) return false; if (s.qty && !(x.q[s.id] >= s.qty[0] && x.q[s.id] <= s.qty[1])) return false; }
  x.have = Object.fromEntries(Object.entries(x.have || {}).filter(([k, n]) => byId[k] && n > 0)); x.last = Object.fromEntries(Object.entries(x.last || {}).filter(([k, id]) => byId[id]?.slot === k)); if (!(x.explode >= 0 && x.explode <= 100)) x.explode = 100;
  const b = Object.fromEntries(SLOTS.map((s) => [s.id, byId[x.b[s.id]] || null]));
  return SLOTS.every((s) => !clashes(s.id, b[s.id], b).length);
}

/* ---------- panou ---------- */
function openPanel(kind, tab) {
  if (kind !== 'steps' && step >= 0) stopSteps();
  S.panel = kind; if (tab) S.tab = tab;
  const s = slotOf(kind); if (s && !inView(s)) setView(s.view, scene?.closed && s.id);
  if (s && scene?.closed && scene.closed !== s.id) scene.close(s.id);
  render(); $('pbody').scrollTop = 0;
}
function closePanel() { if (step >= 0) stopSteps(); S.panel = null; scene?.unpick(); render(); }
function setView(v, near) { S.view = v; scene?.view(v, near); }
function insets() {
  const st = $('stage').getBoundingClientRect(), open = !$('panel').hidden, pr = $('panel').getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const calls = !small() && gfx.tags && !scene?.closed && S.view === 'drona' && step < 0 ? 150 : 0;
  if (small()) return { l: 20, r: 20, t: st.top + 6, b: open ? H - pr.top + 6 : H - st.bottom + 62 };
  return { l: 30 + calls, r: W - st.right + 30 + calls, t: st.top + 34, b: H - st.bottom + 64 };
}

/** Bifa „Am deja”, cu număr când piesa vine în mai multe bucăți. */
function haveHTML(s, p, label = '<span>Am deja</span>') {
  const n = count(s, S.q), h = owned(s, p, S.q, S.have); return `<div class="have" data-id="${esc(p.id)}"><button class="ck" data-act="all" aria-pressed="${h === n ? 'true' : h ? 'mixed' : 'false'}" aria-label="Am deja ${esc(p.name)}">${label}</button>${n > 1 && label.startsWith('<span>Am') ? stepper(h, n) : ''}</div>`;
}
const stepper = (h, n) => `<span class="stp"><button data-act="-1" aria-label="Am mai puține">−</button><output>${h} din ${n}</output><button data-act="1" aria-label="Am mai multe">+</button></span>`;
const row = ([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`;
function priceTop(s, p) {
  const n = count(s, S.q), u = s.id === 'prop' ? 'set' : 'bucata';
  return `<div class="cost"><b>${n > 1 ? lei(lineCost(s, p, S.q)) : lei(p.lei)}</b><span>${n > 1 ? `${n} × ${fmt(p.lei, 2)} lei ${u}` : ''}${p.eur && n === 1 ? `${fmt(p.eur, 2)} €` : ''}</span></div>`;
}
function infoHTML(s, p) {
  const old = byId[S.last[s.id]];
  if (!p) return `<p class="what">${esc(s.what)}</p><p>Nu e în build, deci nu intră în preț.${FLYING.includes(s.id) ? ' Fără ea, drona nu zboară.' : ''}</p><div class="two" style="grid-template-columns:1fr">${old ? `<button class="btn go" id="back">Pune înapoi ${esc(old.name)}</button>` : ''}<button class="btn" data-go="swap">Alege din listă</button></div>`;
  const b = B(), f = flight(b); let big = '';
  const ct = s.id === 'battery' ? chargeTime(p, b.charger, S.q.battery) : s.id === 'charger' ? chargeTime(b.battery, p, S.q.battery) : null;
  if (s.id === 'battery' && (f || ct)) big = `<div class="big">${f ? `<div><b>${clock(f.free)}</b>minute de freestyle</div><div><b>${clock(f.cruise)}</b>minute de zbor lin</div>` : ''}${ct ? `<div><b>${hours(ct)}</b>încarci ${S.q.battery === 1 ? 'bateria' : `toate ${S.q.battery}`}</div>` : ''}</div><p class="what">Estimări pe drona ta: folosești 80% din baterie și încarci la 2C.</p>`;
  if (s.id === 'charger' && ct) big = `<div class="big"><div><b>${hours(ct)}</b>${S.q.battery} baterii ca ale tale, la priză, la 2C (estimat)</div></div>`;
  if (s.id === 'video') { const get = (k) => (p.specs.find((x) => x[0] === k) || [])[1]; big = `<div class="big"><div><b>4K</b>${esc(get('Cadre pe secundă, 4K'))}</div><div><b>${esc(get('Unghi de filmare'))}</b>unghi</div><div><b>${esc(get('Bitrate').replace(' Mbps', ''))}</b>Mbps</div></div>`; }
  if (s.id === 'motor') big = `<div class="big">${f ? `<div><b>${fmt(f.ratio)} : 1</b>forță față de greutate, estimat</div>` : ''}<div><b>${fmt(p.g * 4, 0)} g</b>toate patru</div></div>`;
  const qty = s.qty ? `<div class="qty"><span>${s.id === 'prop' ? 'Câte seturi' : 'Câte baterii'}</span><button id="less" aria-label="Mai puține">−</button><output>${S.q[s.id]}</output><button id="more" aria-label="Mai multe">+</button></div>` : '';
  const pack = p.pack ? `<p class="note">${s.id === 'motor' ? 'Prețul e pe bucată, dar se vinde în pachete de 2.' : 'Prețul e pe bucată, dar se vinde în pachet de 2: alege un număr par.'}</p>` : '';
  return `<img class="pic" src="img/${esc(p.id)}.webp" alt="${esc(p.name)}">${priceTop(s, p)}
    <div class="act">${haveHTML(s, p)}</div>
    <a class="shop" href="${esc(p.url)}" target="_blank" rel="noopener">Vezi la ${esc(p.shop)}</a>
    ${(p.alt || []).map(([sh, l, u]) => `<a class="alt" href="${esc(u)}" target="_blank" rel="noopener">Și la ${esc(sh)}, cu ${lei(l)}</a>`).join('')}
    ${p.more ? `<a class="alt" href="${esc(p.more[2])}" target="_blank" rel="noopener">Opțional: ${esc(p.more[0])}, ${lei(p.more[1])}, neinclus în total</a>` : ''}
    <div class="two"><button class="btn" id="near">${scene?.closed === s.id ? 'Vezi tot buildul' : 'Vezi de aproape'}</button><button class="btn" id="drop">Scoate piesa</button></div>
    ${qty}${big}<p class="note">${esc(p.note)}</p>${pack}<dl>${p.specs.map(row).join('')}</dl>
    <p class="note what">${esc(s.what)}</p>`;
}
const SHORT = {
  frame: (p) => `${p.specs[0][1].split(',')[0]}, ${p.g} g`, motor: (p) => `${p.kv} KV, ${fmt(p.g)} g`, stack: (p) => `${p.specs[0][1].split(',')[0]}, ${p.amp} A, ${p.mm === 30 ? '30,5' : '20'} mm`,
  prop: (p) => `pas ${fmt(p.pitch)}″, ${fmt(p.g)} g`, video: (p) => `4K ${p.id === 'o4pro' ? '120' : '60'} fps, ${p.specs.find((x) => x[0] === 'Unghi de filmare')[1]}`, battery: (p) => `${p.mah} mAh, ${p.g} g`, charger: (p) => `${p.watt} W la priză, ${p.ch === 1 ? 'o baterie' : '2 baterii'}`,
  goggles: (p) => `${p.specs[1][1]}, ${p.specs[2][1]}`,
};
const shortSpec = (s, p) => (SHORT[s.id] ? SHORT[s.id](p) : `${p.specs[0][0]}: ${p.specs[0][1]}`);
function option(s, p, cur, why, more = 0) {
  const b = B(), left = (x) => lineLeft(s, x, S.q, S.have), d = left(p) - left(cur) + more, on = p === cur, h = owned(s, p, S.q, S.have);
  const fl = s.id === 'battery' && flight({ ...b, battery: p }), extra = fl ? `, ~${clock(fl.free)} min` : '';
  return `<button class="opt" data-id="${esc(p.id)}" ${on ? 'aria-current="true"' : ''}><img src="img/${esc(p.id)}.webp" alt="" loading="lazy"><span><b>${esc(p.name)}</b><small>${esc(shortSpec(s, p) + extra)}</small><small>${esc(p.shop)}${h ? `, ai deja${count(s, S.q) > 1 ? ` ${h}` : ''}` : ''}</small></span>
    <em>${fmt(p.lei, 2)} lei<small>${on ? 'ales' : d ? `${d > 0 ? '+' : '−'}${fmt(Math.abs(d), 0)} total` : 'la fel'}</small></em>${why ? `<span class="why">${why}</span>` : ''}</button>`;
}
function swapHTML(s, cur) {
  const b = B(), all = parts.filter((p) => p.slot === s.id), ok = all.filter((p) => !clashes(s.id, p, b).length), no = all.filter((p) => !ok.includes(p));
  const sorters = { lei: (p) => p.lei, g: (p) => p.g, min: (p) => -(flight({ ...b, battery: p })?.free || p.mah) };
  const key = sorters[S.sort] && !(S.sort === 'min' && s.id !== 'battery') && !(S.sort === 'g' && !all[0].g) ? S.sort : 'lei';
  ok.sort((x, y) => sorters[key](x) - sorters[key](y));
  const opts = [['lei', 'Preț']].concat(all[0].g ? [['g', 'Greutate']] : [], s.id === 'battery' ? [['min', 'Timp de zbor']] : []);
  const none = `<button class="opt" data-id="" ${cur ? '' : 'aria-current="true"'} style="grid-template-columns:minmax(0,1fr) auto;padding-left:14px"><b>Fără ${esc(nm(s))}</b><em>${cur ? '−' + lei(lineLeft(s, cur, S.q, S.have)) : 'ales'}</em></button>`;
  const more = no.length ? `<details ${ok.length < 4 ? 'open' : ''}><summary>${no.length === 1 ? 'Încă una merge' : `Încă ${no.length} merg`} doar cu altă schimbare</summary><p>Dacă alegi una, atelierul schimbă și piesa care o încurcă, ca totul să se potrivească.</p><div class="list">${no.map((p) => {
    const x = fitWith(s.id, p, b, parts); if (!x) return '';
    const why = clashes(s.id, p, b)[0].why, more = x.reduce((a, y) => a + lineLeft(slotOf(y.slot), y.part, S.q, S.have) - lineLeft(slotOf(y.slot), b[y.slot], S.q, S.have), 0);
    return option(s, p, cur, `${esc(why[0].toUpperCase() + why.slice(1))}. Vine cu: ${esc(x.map((y) => (y.part ? y.part.name : `fără ${nm(slotOf(y.slot))}`)).join(', '))}`, more);
  }).join('')}</div></details>` : '';
  return `<div class="sort"><span>${!ok.length ? 'Nimic nu se potrivește direct cu buildul tău' : ok.length === 1 ? 'O piesă se potrivește' : `${ok.length} se potrivesc cu buildul tău`}</span>${opts.length > 1 && ok.length > 2 ? `<select id="sort" aria-label="Ordonează după">${opts.map(([k, t]) => `<option value="${k}" ${k === key ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}</div><div class="list">${ok.map((p) => option(s, p, cur)).join('')}${none}</div>${more}`;
}
function shops() {
  const b = B(), g = new Map();
  for (const s of SLOTS) { const p = b[s.id]; if (p) (g.get(p.shop) || g.set(p.shop, []).get(p.shop)).push({ s, p, n: count(s, S.q), h: owned(s, p, S.q, S.have), l: lineCost(s, p, S.q), left: lineLeft(s, p, S.q, S.have) }); }
  return [...g].sort((x, y) => y[1].length - x[1].length);
}
const packOf = (p, n) => (p.pack ? `${Math.ceil(n / p.pack)} × pachet de ${p.pack}` : n > 1 ? `${n} ×` : ''), cost = (i) => i.reduce((a, x) => a + x.left, 0);
function buyHTML() {
  const t = T(), gone = missing(B());
  return `<div class="pay"><b>${lei(t.left)}</b><span>${t.left < t.all ? `mai ai de plătit din ${lei(t.all)}` : 'de plătit, fără transport'}</span></div>
    <p class="what">Bifează ce ai deja. Prețul rămas se schimbă pe loc.</p><dl>${Object.keys(VIEW_NAMES).map((v) => `<div><dt>${VIEW_NAMES[v]}</dt><dd>${lei(t[v])}</dd></div>`).join('')}</dl>`
    + shops().map(([shop, items]) => `<section class="grp"><h3><span>${esc(shop)}</span><span>${lei(cost(items))}</span></h3>${items.map((i) => `<div class="row have" data-id="${esc(i.p.id)}" style="display:grid"><button class="ck" data-act="all" aria-pressed="${i.h === i.n ? 'true' : i.h ? 'mixed' : 'false'}" aria-label="Am deja ${esc(i.p.name)}"><span>${esc(i.p.name)}<small>${esc([i.s.name, packOf(i.p, i.n).replace(/ ×$/, i.s.id === 'prop' ? ' seturi' : ' bucăți')].filter(Boolean).join(', '))}</small></span></button><span>${i.h ? `${lei(i.left)}<small><s>${lei(i.l)}</s></small>` : lei(i.l)}</span>
      ${i.n > 1 ? stepper(i.h, i.n) : ''}<div class="ln"><a href="${esc(i.p.url)}" target="_blank" rel="noopener">Vezi în magazin</a><button data-open="${i.s.id}">Detalii</button><button data-drop="${i.s.id}">Scoate</button></div></div>`).join('')}<p>${esc(SHOP_NOTES[shop])}</p></section>`).join('')
    + (gone.length ? `<section class="grp"><h3>Lipsesc din build</h3>${gone.map((s) => `<button class="gap" data-add="${s.id}">${esc(s.name)}</button>`).join('')}</section>` : '')
    + `<p class="note what">Prețuri și stoc citite pe 25 decembrie 2026. Deschide linkul înainte să comanzi, pentru că se pot schimba.</p>`;
}
function buyText() {
  const t = T(), todo = shops().map(([k, v]) => [k, v.filter((i) => i.left > 0)]).filter((x) => x[1].length);
  return `Dronă FPV de 5 inch, ce mai am de cumpărat (prețuri din 25.12.2026)\n\n` + todo.map(([shop, items]) => `${shop}\n${items.map((i) => `- ${`${packOf(i.p, i.n - i.h)} ${i.p.name}`.trim()}: ${lei(i.left)}\n  ${i.p.url}`).join('\n')}`).join('\n\n') + `\n\nDe plătit, fără transport: ${lei(t.left)}${t.left < t.all ? ` din ${lei(t.all)}` : ''}\n`;
}
function flyHTML() {
  const f = flight(B()); if (!f) return `<p>Drona nu zboară fără ${esc(andList(missing(B()).filter((s) => FLYING.includes(s.id)).map(nm)))}. Pune piesele înapoi ca să vezi estimările.</p>`;
  const top = Math.max(...f.weight.map((x) => x[1]));
  return `<div class="big"><div><b>${mins(f.free)}</b>freestyle, cu multe accelerații</div><div><b>${mins(f.cruise)}</b>zbor lin, de filmare</div><div><b>${fmt(f.ratio)} : 1</b>forță față de greutate</div><div><b>${fmt(f.g, 0)} g</b>gata de zbor</div></div>
    <h3>De unde vine greutatea</h3>${f.weight.map(([k, v]) => `<div class="bar"><span>${k}</span><i style="width:${v / top * 100}%"></i><span>${fmt(v, 0)} g</span></div>`).join('')}
    <p class="note">${f.ratio > 8 ? 'Are putere multă: la început, limitează gazul din Betaflight.' : 'Putere bună și ușor de controlat.'} O dronă cu cameră cere înregistrare ca operator, iar peste 250 g și examenul online. Verifică regulile pe caa.ro.</p>
    <p class="what">Sunt estimări calculate din greutate, energia bateriei, turația motorului și mărimea elicei, nu măsurători. Vântul, frigul și stilul de zbor pot schimba timpul cu câteva minute. Forța pornește de la testul publicat al motorului iFlight VYRO 2208.</p>`;
}

/* ---------- setări ---------- */
const segHTML = (attr, items, on) => `<div class="seg" role="group">${Object.entries(items).map(([k, t]) => `<button data-${attr}="${k}" aria-pressed="${on(k)}">${t}</button>`).join('')}</div>`;
const swHTML = (k, t, d, on) => `<button class="sw" role="switch" data-fx="${k}" aria-checked="${!!on}"><span>${t}${d ? `<small>${d}</small>` : ''}</span></button>`;
const isPreset = (k) => { const p = PRESETS[k]; return SLOTS.every((s) => p.b[s.id] === S.b[s.id]) && p.q.prop === S.q.prop && p.q.battery === S.q.battery; };
/* ---------- aplicația de calculator ---------- */
let desk = null, install = 'unavailable'; // „available” doar în aplicația Claude pentru calculator
/** Pictograma: o dronă văzută de sus, între colțurile „L” ale ochelarilor. */
function appIcon() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), line = (w, col, ...p) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
  g.fillStyle = '#10181d'; g.beginPath(); g.roundRect(8, 8, 240, 240, 52); g.fill(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(9, '#ffffff', [128 + x * 88, 128 + y * 60], [128 + x * 88, 128 + y * 88], [128 + x * 60, 128 + y * 88]);
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { line(13, '#aab6be', [128, 128], [128 + x * 42, 128 + y * 42]); g.lineWidth = 8; g.strokeStyle = '#5fd0bd'; g.beginPath(); g.arc(128 + x * 42, 128 + y * 42, 21, 0, 7); g.stroke(); }
  g.fillStyle = '#ff8a3d'; g.beginPath(); g.roundRect(108, 96, 40, 64, 11); g.fill(); return c.toDataURL('image/png');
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
  return `<div class="set"><h3>Build gata făcut</h3>${segHTML('p', PNAMES, isPreset)}<h3>Ce vezi pe masă</h3>${segHTML('v', VIEW_NAMES, (k) => S.view === k)}
    ${S.view === 'drona' ? `<h3><label for="explode">Cât de desfăcută e drona</label></h3><input type="range" id="explode" min="0" max="100" value="${S.explode}"><div class="ends"><span>Montată</span><span>Desfăcută</span></div>` : ''}
    ${small() ? '' : swHTML('tags', 'Etichete pe piese', '', gfx.tags)}
    <div class="two"><button class="btn" data-do="center">Recentrează</button><button class="btn" data-do="undo" ${past.length ? '' : 'disabled'}>Anulează</button><button class="btn" data-do="build" ${lack.length ? 'disabled' : ''}>Asamblare pas cu pas</button><button class="btn" data-do="buy">Listă de cumpărături</button></div>
    ${lack.length ? `<p>Pentru asamblare pune întâi: ${esc(andList(lack))}.</p>` : ''}
    <h3>Grafică</h3>${segHTML('g', LNAMES, (k) => gfx.level === k)}<p>${gfx.level === 'auto' ? `Acum: ${LNAMES[auto].toLowerCase()}. Scade singură dacă imaginea se mișcă greu.` : gfx.level === 'own' ? 'Alegerea ta de mai jos.' : gfx.level === 'high' ? 'Toate efectele, la rezoluție maximă.' : gfx.level === 'mid' ? 'Fără ocluzie ambientală, care cere cel mai mult.' : 'Cea mai fluidă, potrivită pentru telefoane mai vechi.'}</p>
    ${EFFECTS.map(([k, t, d]) => swHTML(k, t, d, e[k])).join('')}${deskHTML()}</div>`;
}

/* ---------- asamblare ---------- */
function steps() {
  const b = B(), pro = b.video.id === 'o4pro', acc = ['gps', 'buzzer'].filter((s) => b[s]);
  return [
    { now: ['frame'], t: 'Cadrul de jos', p: `Prinde cele patru brațe de placa de jos a cadrului ${b.frame.name}. Placa de sus o pui la final.`, l: ['Strânge șuruburile în cruce, pe rând.', 'O picătură de adeziv albastru pe șuruburile care intră în metal.'] },
    { now: ['motor'], t: 'Motoarele', p: `Câte un ${b.motor.name} pe fiecare braț, cu firele spre centru.`, l: ['Patru șuruburi M3 la fiecare motor.', 'Verifică să nu atingă bobinajul: dacă șurubul e prea lung, arde motorul.'] },
    { now: ['stack'], t: 'Stack-ul și lipiturile', p: `ESC-ul jos, FC-ul deasupra, pe gumițele de ${b.stack.mm === 30 ? '30,5' : '20'} mm.`, l: ['Lipești cele trei fire ale fiecărui motor pe ESC. Ordinea nu contează, sensul îl schimbi din Betaflight.', 'Lipești mufa XT60 și condensatorul: roșu la plus, negru la minus.', 'Săgeata de pe FC arată spre camera dronei.'] },
    { now: ['video'], t: 'Sistemul O4', p: pro ? 'Camera în față, modulul în spate, antenele în afara carbonului.' : 'Camera stă în adaptorul printat 3D, modulul în spate, antena în afara carbonului.', l: [pro ? 'Alimentează-l din ieșirea de 9–12 V a FC-ului sau din tensiunea bateriei: suportă 7,4–26,4 V.' : 'Alimentează-l doar din ieșirea de 5 V a FC-ului. Direct la bateria 6S se arde.', 'TX merge la RX și RX la TX.', 'Montează antenele înainte să pornești drona.', ...(b.filter ? ['Pune filtrul pe cameră la final.'] : [])] },
    ...(acc.length ? [{ now: acc, t: acc.map((s) => slotOf(s).name).join(' și '), p: `${b.gps ? 'GPS-ul stă sus, cu antena spre cer, departe de antenele video. ' : ''}${b.buzzer ? 'Buzzerul îl prinzi unde se aude bine, nu sub carbon.' : ''}`, l: [...(b.gps ? ['Se leagă la un port serial liber de pe FC.'] : []), ...(b.buzzer && b.buzzer.id !== 'buz_beacon' ? ['Se leagă la pinii BZ+ și BZ−, iar cel cu baterie proprie și la 5 V.'] : [])] }] : []),
    { now: ['frame'], lid: 1, seat: 1, t: 'Prima pornire', p: `Închide cadrul, fără elice. ${b.saver ? `Pune ${b.saver.name} între baterie și dronă.` : 'Folosește o protecție la scurtcircuit: acum nu ai una în build.'}`, l: ['Verifică întâi cu multimetrul că plusul și minusul nu se ating.', 'Dacă protecția taie curentul, ai un scurtcircuit: caută lipitura greșită.', 'Miroase a ars sau iese fum: scoate imediat bateria.'] },
    { now: ['frame'], lid: 1, seat: 1, t: 'Betaflight, tot fără elice', p: 'Leagă drona la calculator prin USB-C și deschide Betaflight Configurator.', l: ['Activează MSP și SBUS pentru O4, apoi asociază ochelarii și telecomanda.', 'Verifică ordinea și sensul motoarelor.', 'Setează armarea pe un comutator și failsafe-ul.', ...(b.gps ? ['Activează GPS Rescue și testează-l întâi la mică distanță.'] : [])] },
    { now: ['prop'], lid: 1, t: 'Elicele', p: `${b.prop.name}. Două se rotesc spre dreapta, două spre stânga.`, l: ['Muchia mai înaltă a palei e cea care merge înainte.', 'Strânge piulița cu cheia de 8 mm.', 'De acum, bateria se pune doar afară, pe câmp.'] },
    { now: ['battery'], lid: 1, t: 'Bateria și primul zbor', p: `${b.battery.name}, cu cureaua bine strânsă.`, l: ['Alege un loc deschis, fără oameni.', 'Primul zbor: un minut la 2 metri, apoi verifici dacă motoarele sunt calde. Dacă nu poți ține degetul pe ele, oprește-te.', 'Aterizezi la circa 3,5 V pe celulă.'] },
    { now: [], lid: 1, fly: 1, t: 'Gata de zbor', p: `Drona ta are ${fmt(flight(b).g, 0)} g cu tot cu baterie și ține cam ${mins(flight(b).free)} de freestyle.`, l: ['După fiecare căzătură verifici elicele, brațele și firele.', 'Bateriile le păstrezi la 3,8 V pe celulă, în geanta ignifugă.'] },
  ];
}
function showStep(i) {
  const all = steps(); step = Math.max(0, Math.min(all.length - 1, i)); const c = all[step], done = [...new Set(all.slice(0, step).flatMap((x) => x.now))];
  if (done.includes('video') && S.b.filter) done.push('filter');
  if (S.view !== 'drona') setView('drona');
  scene?.step({ done: c.seat || !c.now.length ? done.concat(c.now) : done.filter((x) => !c.now.includes(x)), now: c.seat ? [] : c.now, lid: c.lid, fly: c.fly, seated: false });
  clearTimeout(showStep.t); if (!c.seat && c.now.length) showStep.t = setTimeout(() => scene?.step({ done, now: c.now, lid: c.lid, seated: true }), 900);
  S.panel = 'steps'; render(); $('pbody').scrollTop = 0;
}
function stopSteps() { step = -1; clearTimeout(showStep.t); scene?.step(null); }

/* ---------- desenarea interfeței ---------- */
function render() {
  const b = B(), t = T(), f = flight(b), lack = missing(b).filter((s) => [...FLYING, 'goggles', 'radio'].includes(s.id)).map(nm);
  document.body.classList.toggle('open', !!S.panel); $('set').setAttribute('aria-expanded', S.panel === 'set');
  $('total').innerHTML = `<b>${lei(t.left)}</b><span>${t.left < t.all ? `de plătit din ${lei(t.all)}` : innerWidth > 1180 ? `Drona ${lei(t.drona)}, la sol ${lei(t.sol)}, unelte ${lei(t.unelte)}` : `din care drona ${lei(t.drona)}`}</span>`;
  $('osd').innerHTML = S.view !== 'drona' || step >= 0 ? '' : lack.length ? `<button data-warn="1"><b>Nu poți zbura încă</b><span>lipsesc: ${esc(lack.length > 4 ? `${lack.length} piese` : andList(lack))}</span></button>` : `<button><b>${mins(f.free)}</b><span>freestyle</span></button><button><b>${mins(f.cruise)}</b><span>zbor lin</span></button><button class="opt2"><b>${fmt(f.ratio)} : 1</b><span>forță / greutate</span></button><button><b>${fmt(f.g, 0)} g</b><span>gata de zbor</span></button>`;
  document.body.classList.toggle('near', !!scene?.closed); $('hint').hidden = step >= 0;
  $('chips').innerHTML = SLOTS.map((s) => `<button data-s="${s.id}" class="${!b[s.id] ? 'no' : owned(s, b[s.id], S.q, S.have) === count(s, S.q) ? 'own' : ''}" aria-pressed="${S.panel === s.id}">${esc(s.name)}</button>`).join('');
  $('tags').innerHTML = SLOTS.filter((s) => inView(s)).map((s) => { const p = b[s.id], n = count(s, S.q), h = owned(s, p, S.q, S.have); return `<button class="tag${S.panel === s.id ? ' on' : ''}" data-s="${s.id}" hidden><b>${esc(p?.name || `Adaugă ${nm(s)}`)}</b><i>${p ? `${esc(s.name)}, ${h === n ? 'ai deja' : h ? `ai ${h} din ${n}` : lei(lineCost(s, p, S.q))}` : 'nu e în preț'}</i></button>`; }).join('');
  drawPanel(b);
  requestAnimationFrame(() => { scene?.inset(insets(), false); scene?.wake(); });
}
function drawPanel(b) {
  const k = S.panel, s = slotOf(k), head = (a, h) => { $('phead').querySelector('p').textContent = a; $('phead').querySelector('h2').textContent = h; };
  $('panel').hidden = !k; $('ptabs').hidden = !s; $('pfoot').hidden = !(k === 'steps' || k === 'buy');
  if (!k) return;
  if (s) {
    const p = b[k], n = parts.filter((x) => x.slot === k).length; head(s.name, p ? p.name : `Fără ${nm(s)}`);
    for (const t of $('ptabs').children) t.setAttribute('aria-pressed', t.dataset.t === S.tab);
    $('ptabs').children[1].textContent = `Schimbă (${n})`;
    $('pbody').innerHTML = S.tab === 'swap' ? swapHTML(s, p) : infoHTML(s, p);
  } else if (k === 'buy') {
    head('Grupate pe magazine', 'Listă de cumpărături'); $('pbody').innerHTML = buyHTML(); $('pfoot').innerHTML = `<button class="btn go" id="copy" ${T().left ? '' : 'disabled'}>Copiază ce mai ai de luat</button>`;
  } else if (k === 'set') { head('Build, vedere și grafică', 'Setări'); const y = $('pbody').scrollTop; $('pbody').innerHTML = setHTML(); $('pbody').scrollTop = y; }
  else if (k === 'fly') { head('Pentru buildul ales', 'Estimări de zbor'); $('pbody').innerHTML = flyHTML(); }
  else if (k === 'steps') {
    const all = steps(), c = all[step]; head(`Pasul ${step + 1} din ${all.length}`, c.t);
    $('pbody').innerHTML = `<div class="steps">${all.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div><div class="step"><p>${esc(c.p)}</p><ul>${c.l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
    $('pfoot').innerHTML = `<button class="btn" id="prev" ${step ? '' : 'disabled'}>Înapoi</button><button class="btn go" id="next">${step < all.length - 1 ? 'Pasul următor' : 'Închide'}</button>`;
  }
}

/* ---------- etichete și ținte peste scenă ---------- */
function place(el, r, pad) {
  const st = $('stage').getBoundingClientRect(), W = innerWidth;
  if (!r || r.x1 < 0 || r.x0 > W) { el.hidden = true; return; }
  el.hidden = false; el.style.transform = `translate(${r.x0 - pad}px,${Math.max(st.top, r.y0 - pad)}px)`;
  el.style.width = `${Math.max(34, r.x1 - r.x0 + pad * 2)}px`; el.style.height = `${Math.max(34, r.y1 - Math.max(st.top + pad, r.y0) + pad * 2)}px`;
}
/** Piesele scoase: un contur pentru fiecare, păstrat între cadre ca pulsul să nu o ia de la capăt. */
const veil = new Map(), curve = (p) => { const m = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`, n = p.length; let d = `M${m(p[n - 1], p[0])}`; for (let i = 0; i < n; i++) d += `Q${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)} ${m(p[i], p[(i + 1) % n])}`; return d + 'Z'; };
function drawGhosts(list) {
  const seen = new Set();
  for (const g of list) {
    seen.add(g.key); let v = veil.get(g.key);
    if (!v) {
      const el = (c) => { const x = document.createElementNS('http://www.w3.org/2000/svg', 'path'); x.setAttribute('class', c); $('ghosts').append(x); return x; }; v = { fog: el('fog pulse'), dots: el('dots pulse') };
      if (!['up', 'ant', 'esc'].includes(g.key)) { v.plus = document.createElement('button'); v.plus.dataset.s = g.slot; v.plus.dataset.add = g.slot; v.plus.textContent = `Adaugă ${nm(slotOf(g.slot))}`; $('pluses').append(v.plus); } veil.set(g.key, v);
    }
    const d = curve(g.pts); v.fog.setAttribute('d', d); v.dots.setAttribute('d', d); if (v.plus) { v.plus.className = `plus${Math.min(g.w, g.h) < 70 ? ' s' : ''}`; v.plus.style.transform = `translate(${g.x}px,${g.y}px)`; }
  }
  for (const [k, v] of veil) if (!seen.has(k)) { v.fog.remove(); v.dots.remove(); v.plus?.remove(); veil.delete(k); }
}
function overlay(rect, ghosts) {
  drawGhosts(ghosts());
  const sel = step >= 0 ? steps()[step].now[0] : slotOf(S.panel)?.id;
  place($('lock'), sel && !document.body.classList.contains('near') && !(step >= 0 && sel === 'frame') ? rect(sel) : null, 9); place($('aim'), hover && hover !== sel && step < 0 ? rect(hover) : null, 7);
  const svg = $('leads');
  if (small() || step >= 0 || !gfx.tags || document.body.classList.contains('near')) { svg.innerHTML = ''; for (const t of $('tags').children) t.hidden = true; return; }
  const st = $('stage').getBoundingClientRect(), mid = (st.left + st.right) / 2, L = [], R = [];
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
function undo() { const p = past.pop(); if (!p) return; Object.assign(S, p); $('toast').hidden = true; scene?.build(shown(), S.q.battery); if (step >= 0 && FLYING.some((k) => !S.b[k])) return closePanel(); render(); save(); if (step >= 0) showStep(step); }
$('total').onclick = () => toggle('buy'); $('set').onclick = () => toggle('set'); $('undo').onclick = undo;
$('close').onclick = closePanel;
$('chips').onclick = $('tags').onclick = (e) => { const s = e.target.closest('[data-s]')?.dataset.s; if (s) openPanel(s, S.b[s] ? 'info' : 'swap'); };
$('osd').onclick = (e) => { const b = e.target.closest('button'); if (b) openPanel(b.dataset.warn ? 'buy' : 'fly'); };
$('pluses').onclick = (e) => { const s = e.target.closest('[data-s]')?.dataset.s; if (s) openPanel(s, 'swap'); };
$('ptabs').onclick = (e) => { if (e.target.dataset.t) { S.tab = e.target.dataset.t; render(); $('pbody').scrollTop = 0; } };
function inSettings(d) {
  if (d.p) commit({ b: { ...PRESETS[d.p].b }, q: { ...PRESETS[d.p].q } }, null, `Build ${PNAMES[d.p].toLowerCase()}.`);
  else if (d.v) { setView(d.v); render(); }
  else if (d.g) { setGfx({ level: d.g }); render(); }
  else if (d.fx === 'tags') { setGfx({ tags: !gfx.tags }); render(); }
  else if (d.fx) { const e = effects(); setGfx({ level: 'own', own: { ...e, px: e.px, [d.fx]: e[d.fx] ? 0 : 1 } }); render(); }
  else if (d.do === 'center') scene?.reset(); else if (d.do === 'undo') undo(); else if (d.do === 'build') showStep(0); else if (d.do === 'buy') openPanel('buy'); else if (d.do === 'app') useApp();
}
$('pbody').onclick = (e) => {
  const c = e.target.closest('button'), d = c?.dataset, y0 = $('pbody').scrollTop;
  if (S.panel === 'set' && c) { const sel = Object.entries(d).map(([k, v]) => `[data-${k}="${v}"]`).join(''); inSettings(d); if (S.panel === 'set') $('pbody').querySelector(sel)?.focus({ preventScroll: true }); return; }
  if (d?.act) { const p = byId[c.closest('[data-id]').dataset.id], s = slotOf(p.slot), n = count(s, S.q), h = owned(s, p, S.q, S.have); if (d.act !== 'all' && (h + +d.act < 0 || h + +d.act > n)) return; setHave(p, d.act === 'all' ? (h === n ? 0 : n) : h + +d.act); $('pbody').scrollTop = y0; $('pbody').querySelector(`[data-id="${p.id}"] [data-act="${d.act}"]`)?.focus({ preventScroll: true }); return; }
  if (d?.open) return openPanel(d.open, 'info'); if (d?.add) return openPanel(d.add, 'swap'); if (d?.go) { S.tab = d.go; return render(); }
  if (d?.drop) { choose(d.drop, ''); $('pbody').scrollTop = y0; return; }
  if (c?.id === 'drop') { choose(S.panel, ''); $('pbody').scrollTop = 0; return; } if (c?.id === 'back') { choose(S.panel, S.last[S.panel]); return; }
  if (c?.id === 'near') { scene?.close(scene.closed === S.panel ? null : S.panel); render(); $('near').focus({ preventScroll: true }); return; }
  const o = e.target.closest('.opt'), s = slotOf(S.panel), q = e.target.closest('#less,#more');
  if (o) { const y = $('pbody').scrollTop; choose(s.id, o.dataset.id); $('pbody').scrollTop = y; }
  else if (q) { const n = S.q[s.id] + (q.id === 'more' ? 1 : -1), id = q.id, y = $('pbody').scrollTop; if (n >= s.qty[0] && n <= s.qty[1]) { commit({ q: { ...S.q, [s.id]: n } }, null, `${n} ${n === 1 ? (s.id === 'prop' ? 'set de elice' : 'baterie') : s.id === 'prop' ? 'seturi de elice' : 'baterii'}.`); $('pbody').scrollTop = y; $(id).focus(); } }
};
$('pbody').oninput = (e) => { if (e.target.id === 'explode') { S.explode = +e.target.value; scene?.explode(S.explode / 100); save(); } };
$('pbody').onchange = (e) => { if (e.target.id === 'sort') { S.sort = e.target.value; render(); $('sort').focus(); } };
$('pfoot').onclick = async (e) => {
  if (e.target.id === 'prev') showStep(step - 1);
  if (e.target.id === 'next') step < steps().length - 1 ? showStep(step + 1) : closePanel();
  if (e.target.id === 'copy') { try { await navigator.clipboard.writeText(buyText()); toast('Lista e copiată.'); } catch { toast('Browserul nu a permis copierea.'); } }
};
addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.panel) closePanel(); });
addEventListener('resize', () => { if (parts.length) render(); });

/* ---------- pornire ---------- */
async function start(data) {
  try { parts = await (await fetch('piese.json')).json(); } catch { $('loadtext').textContent = 'Lista de piese nu s-a încărcat. Reîncarcă pagina.'; return; }
  byId = Object.fromEntries(parts.map((p) => [p.id, p]));
  let old = data?.S; if (!old) { try { old = JSON.parse(localStorage.getItem(KEY)); } catch { /* fără memorie locală */ } }
  if (valid(old)) S = { ...S, ...old, panel: slotOf(old.panel) || ['buy', 'fly', 'set'].includes(old.panel) ? old.panel : null };
  try { gfx = { ...gfx, ...JSON.parse(localStorage.getItem(GKEY)) }; } catch { /* fără memorie locală */ } if (!LNAMES[gfx.level] && !(gfx.level === 'own' && gfx.own)) gfx.level = 'auto';
  render();
  try {
    const [{ createScene }] = await Promise.all([import('./scena.js'), Promise.race([Promise.all(['600', '700', '800', 'italic 800'].map((w) => document.fonts.load(`${w} 20px Figtree`))), new Promise((ok) => setTimeout(ok, 2500))])]);
    scene = createScene($('scene'), { onPick: (s) => { $('hint').style.visibility = 'hidden'; if (step >= 0) return; s ? openPanel(s, S.panel === s ? S.tab : 'info') : S.panel && !small() ? closePanel() : 0; }, onHover: (s) => { if (hover !== s) { hover = s; scene?.wake(); } }, onFrame: overlay, onSlow });
    scene.fx(effects()); scene.build(shown(), S.q.battery); scene.explode(S.explode / 100); scene.view(S.view); scene.inset(insets(), true); scene.reset();
    $('load').hidden = true; render();
  } catch (err) {
    console.error(err); $('loadtext').textContent = 'Modelul 3D nu pornește în acest browser. Piesele, prețurile și lista merg în continuare.';
    $('chips').style.display = 'flex'; $('chips').style.flexWrap = 'wrap';
  }
}
startDesktop();
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
