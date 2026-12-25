import { SLOTS, PRESETS, slotOf, fmt, clashes, fitWith, count, lineCost, totals, flight, chargeTime } from './reguli.js';

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const lei = (n) => Math.round(n).toLocaleString('ro-RO') + ' lei';
const mins = (m) => { const t = Math.round(m * 6) * 10; return `${Math.floor(t / 60)} min${t % 60 ? ` ${t % 60} s` : ''}`; };
const clock = (m) => { const t = Math.round(m * 6) * 10; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const hours = (m) => (m < 100 ? `${Math.round(m / 5) * 5} min` : `${fmt(m / 60)} ore`);
const KEY = 'atelier-fpv-1', small = () => innerWidth <= 940;
const VIEW_NAMES = { drona: 'Drona', sol: 'La sol', unelte: 'Unelte' };
const SHOP_NOTES = {
  'Rotorama': 'Magazin din Cehia, livrează în București. Închis până pe 3 ianuarie; trimite comenzile din săptămâna 4 ianuarie. Lei la un curs de 5,35.',
  'DJI Store': 'Magazinul oficial DJI. Verifică transportul în coș. Lei la un curs de 5,35.',
  'Dronshop': 'Magazin românesc. O4 simplu se livrează din 30 decembrie.',
  'iFlyFPV': 'Magazin românesc, livrare prin curier.',
};
const PNAMES = { eco: 'Economic', med: 'Mediu', pre: 'Premium' };

let parts = [], byId = {}, scene = null, past = [], hover = null, step = -1;
let S = { b: { ...PRESETS.med.b }, q: { ...PRESETS.med.q }, view: 'drona', panel: null, tab: 'info', sort: 'lei', explode: 100 };
const B = () => Object.fromEntries(SLOTS.map((s) => [s.id, byId[S.b[s.id]] || null]));
const inView = (s, v = S.view) => s.view === v || s.also === v;

/* ---------- schimbări ---------- */
function commit(b, q, slot, say) {
  const before = totals(B(), S.q).all;
  past.push({ b: S.b, q: S.q }); if (past.length > 60) past.shift();
  S.b = b; S.q = q;
  const d = totals(B(), S.q).all - before;
  scene?.build(B(), S.q.battery, slot);
  render(); save();
  toast(`${say}${d ? ` ${d > 0 ? '+' : '−'}${lei(Math.abs(d))}` : ''}`);
}
function choose(slot, id) {
  const p = byId[id] || null, now = B(), extra = p ? fitWith(slot, p, now, parts) : [];
  if (extra === null || S.b[slot] === id) return;
  const b = { ...S.b, [slot]: id || null };
  for (const x of extra) b[x.slot] = x.part?.id || null;
  const more = extra.map((x) => (x.part ? x.part.name : `fără ${slotOf(x.slot).name.toLowerCase()}`));
  commit(b, S.q, slot, (p ? p.name : `Fără ${slotOf(slot).name.toLowerCase()}`) + (more.length ? `, împreună cu ${more.join(', ')}.` : '.'));
}
let toastTimer;
function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3600); }
function save() { try { localStorage.setItem(KEY, JSON.stringify({ b: S.b, q: S.q })); } catch { /* fără memorie locală */ } }
function valid(x) {
  if (!x?.b || !x?.q) return false;
  for (const s of SLOTS) { const p = byId[x.b[s.id]]; if (p ? p.slot !== s.id : !s.opt) return false; if (s.qty && !(x.q[s.id] >= s.qty[0] && x.q[s.id] <= s.qty[1])) return false; }
  const b = Object.fromEntries(SLOTS.map((s) => [s.id, byId[x.b[s.id]] || null]));
  return SLOTS.every((s) => !clashes(s.id, b[s.id], b).length);
}

/* ---------- panou ---------- */
function openPanel(kind, tab) {
  if (kind !== 'steps' && step >= 0) stopSteps();
  S.panel = kind; if (tab) S.tab = tab;
  const s = slotOf(kind); if (s && !inView(s)) setView(s.view);
  render(); $('pbody').scrollTop = 0;
}
function closePanel() { if (step >= 0) stopSteps(); S.panel = null; scene?.unpick(); render(); }
function setView(v) { S.view = v; scene?.view(v); }
function insets() {
  const st = $('stage').getBoundingClientRect(), open = !$('panel').hidden, pr = $('panel').getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const calls = !small() && S.view === 'drona' && step < 0 ? 150 : 0;
  if (small()) return { l: 20, r: 20, t: st.top + 6, b: open ? H - pr.top + 6 : H - st.bottom + 62 };
  return { l: 30 + calls, r: W - st.right + 30 + calls, t: st.top + 34, b: H - st.bottom + 64 };
}

const row = ([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`;
function priceTop(s, p) {
  const n = count(s, S.q), u = s.id === 'prop' ? 'set' : 'bucata';
  return `<div class="cost"><b>${n > 1 ? lei(lineCost(s, p, S.q)) : lei(p.lei)}</b><span>${n > 1 ? `${n} × ${fmt(p.lei, 2)} lei ${u}` : ''}${p.eur && n === 1 ? `${fmt(p.eur, 2)} €` : ''}</span></div>`;
}
function infoHTML(s, p) {
  if (!p) return `<p class="what">${esc(s.what)}</p><p>Nu ai ales nimic aici. Drona zboară și fără, iar piesa nu intră în total.</p>`;
  const b = B(), f = flight(b); let big = '';
  if (s.id === 'battery') big = `<div class="big"><div><b>${clock(f.free)}</b>minute de freestyle</div><div><b>${clock(f.cruise)}</b>minute de zbor lin</div><div><b>${hours(chargeTime(p, b.charger, S.q.battery))}</b>încarci ${S.q.battery === 1 ? 'bateria' : `toate ${S.q.battery}`}</div></div><p class="what">Estimări pe drona ta: folosești 80% din baterie și încarci la 2C.</p>`;
  if (s.id === 'charger') big = `<div class="big"><div><b>${hours(chargeTime(b.battery, p, S.q.battery))}</b>${S.q.battery} baterii ca ale tale, la priză, la 2C (estimat)</div></div>`;
  if (s.id === 'video') { const get = (k) => (p.specs.find((x) => x[0] === k) || [])[1]; big = `<div class="big"><div><b>4K</b>${esc(get('Cadre pe secundă, 4K'))}</div><div><b>${esc(get('Unghi de filmare'))}</b>unghi</div><div><b>${esc(get('Bitrate').replace(' Mbps', ''))}</b>Mbps</div></div>`; }
  if (s.id === 'motor') big = `<div class="big"><div><b>${fmt(f.ratio)} : 1</b>forță față de greutate, estimat</div><div><b>${fmt(p.g * 4, 0)} g</b>toate patru</div></div>`;
  const qty = s.qty ? `<div class="qty"><span>${s.id === 'prop' ? 'Câte seturi' : 'Câte baterii'}</span><button id="less" aria-label="Mai puține">−</button><output>${S.q[s.id]}</output><button id="more" aria-label="Mai multe">+</button></div>` : '';
  const pack = p.pack ? `<p class="note">${s.id === 'motor' ? 'Prețul e pe bucată, dar se vinde în pachete de 2.' : 'Prețul e pe bucată, dar se vinde în pachet de 2: alege un număr par.'}</p>` : '';
  return `<img class="pic" src="img/${esc(p.id)}.webp" alt="${esc(p.name)}">${priceTop(s, p)}
    <a class="shop" href="${esc(p.url)}" target="_blank" rel="noopener">Vezi la ${esc(p.shop)}</a>
    ${(p.alt || []).map(([sh, l, u]) => `<a class="alt" href="${esc(u)}" target="_blank" rel="noopener">Și la ${esc(sh)}, cu ${lei(l)}</a>`).join('')}
    ${p.more ? `<a class="alt" href="${esc(p.more[2])}" target="_blank" rel="noopener">Opțional: ${esc(p.more[0])}, ${lei(p.more[1])}, neinclus în total</a>` : ''}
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
  const b = B(), d = lineCost(s, p, S.q) - lineCost(s, cur, S.q) + more, on = p === cur;
  const extra = s.id === 'battery' ? `, ~${clock(flight({ ...b, battery: p }).free)} min` : '';
  return `<button class="opt" data-id="${esc(p.id)}" ${on ? 'aria-current="true"' : ''}><img src="img/${esc(p.id)}.webp" alt="" loading="lazy"><span><b>${esc(p.name)}</b><small>${esc(shortSpec(s, p) + extra)}</small><small>${esc(p.shop)}</small></span>
    <em>${fmt(p.lei, 2)} lei<small>${on ? 'ales' : d ? `${d > 0 ? '+' : '−'}${fmt(Math.abs(d), 0)} total` : 'la fel'}</small></em>${why ? `<span class="why">${why}</span>` : ''}</button>`;
}
function swapHTML(s, cur) {
  const b = B(), all = parts.filter((p) => p.slot === s.id), ok = all.filter((p) => !clashes(s.id, p, b).length), no = all.filter((p) => !ok.includes(p));
  const sorters = { lei: (p) => p.lei, g: (p) => p.g, min: (p) => -flight({ ...b, battery: p }).free };
  const key = sorters[S.sort] && !(S.sort === 'min' && s.id !== 'battery') && !(S.sort === 'g' && !all[0].g) ? S.sort : 'lei';
  ok.sort((x, y) => sorters[key](x) - sorters[key](y));
  const opts = [['lei', 'Preț']].concat(all[0].g ? [['g', 'Greutate']] : [], s.id === 'battery' ? [['min', 'Timp de zbor']] : []);
  const none = s.opt ? `<button class="opt" data-id="" ${cur ? '' : 'aria-current="true"'} style="grid-template-columns:minmax(0,1fr) auto;padding-left:14px"><b>Fără ${esc(s.name.toLowerCase())}</b><em>${cur ? '−' + lei(lineCost(s, cur, S.q)) : 'ales'}</em></button>` : '';
  const more = no.length ? `<details ${ok.length < 4 ? 'open' : ''}><summary>${no.length === 1 ? 'Încă una merge' : `Încă ${no.length} merg`} doar cu altă schimbare</summary><p>Dacă alegi una, atelierul schimbă și piesa care o încurcă, ca totul să se potrivească.</p><div class="list">${no.map((p) => {
    const x = fitWith(s.id, p, b, parts); if (!x) return '';
    const why = clashes(s.id, p, b)[0].why, more = x.reduce((a, y) => a + lineCost(slotOf(y.slot), y.part, S.q) - lineCost(slotOf(y.slot), b[y.slot], S.q), 0);
    return option(s, p, cur, `${esc(why[0].toUpperCase() + why.slice(1))}. Vine cu: ${esc(x.map((y) => (y.part ? y.part.name : `fără ${slotOf(y.slot).name.toLowerCase()}`)).join(', '))}`, more);
  }).join('')}</div></details>` : '';
  return `<div class="sort"><span>${!ok.length ? 'Nimic nu se potrivește direct cu buildul tău' : ok.length === 1 ? 'O piesă se potrivește' : `${ok.length} se potrivesc cu buildul tău`}</span>${opts.length > 1 && ok.length > 2 ? `<select id="sort" aria-label="Ordonează după">${opts.map(([k, t]) => `<option value="${k}" ${k === key ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}</div><div class="list">${ok.map((p) => option(s, p, cur)).join('')}${none}</div>${more}`;
}
function sumHTML() {
  const t = totals(B(), S.q);
  return `<div class="sum">${Object.keys(VIEW_NAMES).map((v) => `<div><span>${VIEW_NAMES[v]}</span><span>${lei(t[v])}</span></div>`).join('')}<div><span>Total, fără transport</span><span>${lei(t.all)}</span></div></div>`;
}
function shops() {
  const b = B(), g = new Map();
  for (const s of SLOTS) { const p = b[s.id]; if (p) (g.get(p.shop) || g.set(p.shop, []).get(p.shop)).push({ s, p, n: count(s, S.q), l: lineCost(s, p, S.q) }); }
  return [...g].sort((x, y) => y[1].length - x[1].length);
}
const packOf = ({ p, n }) => (p.pack ? `${Math.ceil(n / p.pack)} × pachet de ${p.pack}` : n > 1 ? `${n} ×` : '');
function buyHTML() {
  return sumHTML() + shops().map(([shop, items]) => `<section class="grp"><h3><span>${esc(shop)}</span><span>${lei(items.reduce((a, i) => a + i.l, 0))}</span></h3><ul>${items.map((i) => `<li><a href="${esc(i.p.url)}" target="_blank" rel="noopener">${esc(packOf(i))} ${esc(i.p.name)}</a><span>${lei(i.l)}</span></li>`).join('')}</ul><p>${esc(SHOP_NOTES[shop])}</p></section>`).join('')
    + `<p class="note what">Prețuri și stoc citite pe 25 decembrie 2026. Deschide linkul înainte să comanzi, pentru că se pot schimba.</p>`;
}
function buyText() {
  const t = totals(B(), S.q);
  return `Dronă FPV de 5 inch, listă de cumpărături (prețuri din 25.12.2026)\n\n` + shops().map(([shop, items]) => `${shop}\n${items.map((i) => `- ${packOf(i)} ${i.p.name}: ${lei(i.l)}\n  ${i.p.url}`.replace('-  ', '- ')).join('\n')}`).join('\n\n') + `\n\nTotal fără transport: ${lei(t.all)} (drona ${lei(t.drona)}, la sol ${lei(t.sol)}, unelte ${lei(t.unelte)})\n`;
}
function flyHTML() {
  const f = flight(B()), top = Math.max(...f.weight.map((x) => x[1]));
  return `<div class="big"><div><b>${mins(f.free)}</b>freestyle, cu multe accelerații</div><div><b>${mins(f.cruise)}</b>zbor lin, de filmare</div><div><b>${fmt(f.ratio)} : 1</b>forță față de greutate</div><div><b>${fmt(f.g, 0)} g</b>gata de zbor</div></div>
    <h3>De unde vine greutatea</h3>${f.weight.map(([k, v]) => `<div class="bar"><span>${k}</span><i style="width:${v / top * 100}%"></i><span>${fmt(v, 0)} g</span></div>`).join('')}
    <p class="note">${f.ratio > 8 ? 'Are putere multă: la început, limitează gazul din Betaflight.' : 'Putere bună și ușor de controlat.'} O dronă cu cameră cere înregistrare ca operator, iar peste 250 g și examenul online. Verifică regulile pe caa.ro.</p>
    <p class="what">Sunt estimări calculate din greutate, energia bateriei, turația motorului și mărimea elicei, nu măsurători. Vântul, frigul și stilul de zbor pot schimba timpul cu câteva minute. Forța pornește de la testul publicat al motorului iFlight VYRO 2208.</p>`;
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
  const b = B(), t = totals(b, S.q), f = flight(b);
  document.body.classList.toggle('open', !!S.panel);
  $('total').innerHTML = `<b>${lei(t.all)}</b><span>${innerWidth > 1180 ? `Drona ${lei(t.drona)}, la sol ${lei(t.sol)}, unelte ${lei(t.unelte)}` : `din care drona ${lei(t.drona)}`}</span>`;
  for (const x of $('presets').children) { const p = PRESETS[x.dataset.p]; x.setAttribute('aria-pressed', SLOTS.every((s) => p.b[s.id] === S.b[s.id]) && p.q.prop === S.q.prop && p.q.battery === S.q.battery); }
  for (const x of $('views').children) x.setAttribute('aria-pressed', x.dataset.v === S.view);
  $('osd').innerHTML = S.view === 'drona' && step < 0 ? `<button><b>${mins(f.free)}</b><span>freestyle</span></button><button><b>${mins(f.cruise)}</b><span>zbor lin</span></button><button class="opt2"><b>${fmt(f.ratio)} : 1</b><span>forță / greutate</span></button><button><b>${fmt(f.g, 0)} g</b><span>gata de zbor</span></button>` : '';
  $('hint').hidden = step >= 0; $('undo').disabled = !past.length; $('exp').style.visibility = S.view === 'drona' && step < 0 ? '' : 'hidden';
  $('explode').value = S.explode;
  const vis = SLOTS.filter((s) => inView(s));
  $('chips').innerHTML = vis.map((s) => `<button data-s="${s.id}" aria-pressed="${S.panel === s.id}">${esc(s.name)}</button>`).join('');
  $('tags').innerHTML = vis.map((s) => `<button class="tag${S.panel === s.id ? ' on' : ''}" data-s="${s.id}" hidden><b>${esc(b[s.id]?.name || `Fără ${s.name.toLowerCase()}`)}</b><i>${esc(s.name)}${b[s.id] ? `, ${lei(lineCost(s, b[s.id], S.q))}` : ''}</i></button>`).join('');
  drawPanel(b);
  requestAnimationFrame(() => { scene?.inset(insets(), false); scene?.wake(); });
}
function drawPanel(b) {
  const k = S.panel, s = slotOf(k), head = (a, h) => { $('phead').querySelector('p').textContent = a; $('phead').querySelector('h2').textContent = h; };
  $('panel').hidden = !k; $('ptabs').hidden = !s; $('pfoot').hidden = !(k === 'steps' || k === 'buy');
  if (!k) return;
  if (s) {
    const p = b[k], n = parts.filter((x) => x.slot === k).length; head(s.name, p ? p.name : `Fără ${s.name.toLowerCase()}`);
    for (const t of $('ptabs').children) t.setAttribute('aria-pressed', t.dataset.t === S.tab);
    $('ptabs').children[1].textContent = `Schimbă (${n})`;
    $('pbody').innerHTML = S.tab === 'swap' ? swapHTML(s, p) : infoHTML(s, p);
  } else if (k === 'buy') {
    head('Grupate pe magazine', 'Listă de cumpărături'); $('pbody').innerHTML = buyHTML(); $('pfoot').innerHTML = '<button class="btn go" id="copy">Copiază lista</button>';
  } else if (k === 'fly') { head('Pentru buildul ales', 'Estimări de zbor'); $('pbody').innerHTML = flyHTML(); }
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
function overlay(rect) {
  const sel = step >= 0 ? steps()[step].now[0] : slotOf(S.panel)?.id;
  place($('lock'), sel && !(step >= 0 && sel === 'frame') ? rect(sel) : null, 9); place($('aim'), hover && hover !== sel && step < 0 ? rect(hover) : null, 7);
  const svg = $('over').firstElementChild;
  if (small() || step >= 0) { svg.innerHTML = ''; for (const t of $('tags').children) t.hidden = true; return; }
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
      const ex = right ? x : x + w, ey = c.ly + 24, k = right ? -22 : 22; out += `<path d="M${ex} ${ey}h${k}L${c.x} ${c.y}"/><circle cx="${c.x}" cy="${c.y}" r="3"/>`;
    }
  }
  svg.innerHTML = out;
}

/* ---------- evenimente ---------- */
$('presets').onclick = (e) => { const k = e.target.dataset.p; if (k) { if (step >= 0) closePanel(); commit({ ...PRESETS[k].b }, { ...PRESETS[k].q }, null, `Build ${PNAMES[k].toLowerCase()}.`); } };
$('views').onclick = (e) => { const v = e.target.dataset.v; if (v) { if (step >= 0) stopSteps(); setView(v); const s = slotOf(S.panel); if (S.panel === 'steps' || (s && !inView(s))) S.panel = null; render(); } };
$('total').onclick = $('buy').onclick = () => openPanel('buy');
$('close').onclick = closePanel;
$('chips').onclick = $('tags').onclick = (e) => { const s = e.target.closest('[data-s]')?.dataset.s; if (s) openPanel(s, S.b[s] ? 'info' : 'swap'); };
$('osd').onclick = (e) => { if (e.target.closest('button')) openPanel('fly'); };
$('ptabs').onclick = (e) => { if (e.target.dataset.t) { S.tab = e.target.dataset.t; render(); $('pbody').scrollTop = 0; } };
$('undo').onclick = () => { const p = past.pop(); if (!p) return; Object.assign(S, p); scene?.build(B(), S.q.battery); render(); save(); if (step >= 0) showStep(step); };
$('build').onclick = () => showStep(0);
$('explode').oninput = (e) => { S.explode = +e.target.value; scene?.explode(S.explode / 100); };
$('pbody').onclick = (e) => {
  const o = e.target.closest('.opt'), s = slotOf(S.panel), q = e.target.closest('#less,#more');
  if (o) { const y = $('pbody').scrollTop; choose(s.id, o.dataset.id); $('pbody').scrollTop = y; }
  else if (q) { const n = S.q[s.id] + (q.id === 'more' ? 1 : -1), id = q.id, y = $('pbody').scrollTop; if (n >= s.qty[0] && n <= s.qty[1]) { commit(S.b, { ...S.q, [s.id]: n }, null, `${n} ${n === 1 ? (s.id === 'prop' ? 'set de elice' : 'baterie') : s.id === 'prop' ? 'seturi de elice' : 'baterii'}.`); $('pbody').scrollTop = y; $(id).focus(); } }
};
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
  if (valid(old)) S = { ...S, ...old, panel: slotOf(old.panel) || ['buy', 'fly'].includes(old.panel) ? old.panel : null };
  render();
  try {
    const { createScene } = await import('./scena.js');
    scene = createScene($('scene'), { onPick: (s) => { $('hint').style.visibility = 'hidden'; if (step >= 0) return; s ? openPanel(s, S.panel === s ? S.tab : 'info') : S.panel && !small() ? closePanel() : 0; }, onHover: (s) => { if (hover !== s) { hover = s; scene?.wake(); } }, onFrame: overlay });
    scene.build(B(), S.q.battery); scene.explode(S.explode / 100); scene.view(S.view); scene.inset(insets(), true); scene.reset();
    $('load').hidden = true; render();
  } catch (err) {
    console.error(err); $('loadtext').textContent = 'Modelul 3D nu pornește în acest browser. Piesele, prețurile și lista merg în continuare.';
    $('chips').style.display = 'flex';
  }
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
