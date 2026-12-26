// Modelele 3D ale pieselor, în milimetri, construite după dimensiunile din fișe și după pozele produselor.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, maps, finish, canvasTexture, join } from './materiale.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, FONT = 'Figtree, system-ui, sans-serif';

/* ---------- materiale folosite des ---------- */
const M = {
  carbon: mat('#c9ccd0', 'carbon', .44, .1, { bump: .8 }), steel: mat('#cfd3d6', 'brushed', .3, 1, { bump: .3 }), bolt: mat('#2b2d30', 'anod', .38, .85), silver: mat('#c3c7ca', 'anod', .36, .9),
  black: mat('#141517', 'plastic', .55), ink: mat('#1e2022', 'plastic', .62), rubber: mat('#1b1c1e', 'rubber', .8, 0, { sss: .15 }), hole: mat('#050506', null, .9, 0, { rim: 0 }),
  edge: mat('#45494d', 'rubber', .7, .1), gold: mat('#d8a53a', 'anod', .3, 1), copper: mat('#b5622a', 'brushed', .34, 1, { bump: .5 }), tin: mat('#d5d8d9', 'anod', .42, .95), chip: mat('#17181a', 'anod', .5, .1, { bump: .5 }),
  amber: mat('#e8a200', 'plastic', .42, 0, { sss: .7 }), jst: mat('#e6dfcb', 'plastic', .5, 0, { sss: .5 }), wireR: mat('#b5201b', 'rubber', .5, 0, { sss: .5 }), wireK: mat('#17181a', 'rubber', .5, 0, { sss: .2 }),
  coax: mat('#1a1b1d', 'rubber', .45), nylon: mat('#1d1f21', 'fabric', .9), foam: mat('#1a1b1d', 'foam', .98, 0, { sss: .1 }), white: mat('#e9e9e4', 'plastic', .5, 0, { sss: .35 }),
};
const glow = (color, k) => mat(color, null, .3, 0, { emissive: color, emissiveIntensity: k, rim: 0 });
const tpu = (c, s = .4) => mat(c, 'tpu', .66, 0, { sss: s, bump: .7 });

/* ---------- forme de bază ---------- */
const G = (...k) => { const g = new THREE.Group(); for (const o of k.flat(9)) if (o) g.add(o); return g; };
const at = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const mesh = (g, m, x, y, z, rx, ry, rz) => at(new THREE.Mesh(g, m), x, y, z, rx, ry, rz);
const box = (w, h, d, m, x, y, z, r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.05, h / 2.05, d / 2.05)) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (r1, r2, h, m, x, y, z, s = 28) => mesh(new THREE.CylinderGeometry(r1, r2, h, s), m, x, y, z);
const cylZ = (r1, r2, h, m, x, y, z, s) => { const c = cyl(r1, r2, h, m, x, y, z, s); c.rotation.x = Math.PI / 2; return c; };
const cylX = (r, h, m, x, y, z, s) => { const c = cyl(r, r, h, m, x, y, z, s); c.rotation.z = Math.PI / 2; return c; };
const lathe = (pts, m, s = 48) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), s), m);
const tube = (pts, r, m, seg = 28) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, 8), m);
const shapeOf = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
const roundRect = (w, h, r, cx = 0, cy = 0, T = THREE.Path) => { const p = new T(), a = w / 2, b = h / 2; r = Math.min(r, a, b); p.moveTo(cx - a + r, cy - b); p.lineTo(cx + a - r, cy - b); p.absarc(cx + a - r, cy - b + r, r, -Math.PI / 2, 0); p.lineTo(cx + a, cy + b - r); p.absarc(cx + a - r, cy + b - r, r, 0, Math.PI / 2); p.lineTo(cx - a + r, cy + b); p.absarc(cx - a + r, cy + b - r, r, Math.PI / 2, Math.PI); p.lineTo(cx - a, cy - b + r); p.absarc(cx - a + r, cy - b + r, r, Math.PI, Math.PI * 1.5); return p; };
const ring = (r, cx = 0, cy = 0) => { const p = new THREE.Path(); p.absarc(cx, cy, r, 0, TAU); return p; };
const poly = (pts) => new THREE.Path(pts.map(([x, y]) => new THREE.Vector2(x, y)));
/** Extrudare pe grosimea d, cu muchii teșite; fața e în planul xy. */
function slab(shape, d, m, bevel = .4, seg = 1, curve = 12) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.01, d - 2 * bevel), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, bevelOffset: -bevel, curveSegments: curve });
  g.translate(0, 0, bevel); if (m.userData.tex !== 'carbon') return mesh(g, m);
  const part = (i, k) => { const { start, count } = g.groups[i], q = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) { const a = g.attributes[n]; q.setAttribute(n, new THREE.BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize)); } return mesh(q, k); };
  return G(part(0, m), part(1, M.edge)); // CNC-ul lasă muchia mată și mai deschisă la culoare
}
/** Placă orizontală: contur [x, z], grosime în sus. */
const plate = (shape, d, m, bevel, seg, curve) => { const o = slab(shape, d, m, bevel, seg, curve); o.rotation.x = -Math.PI / 2; return G(o); };
const flip = (pts) => pts.map(([x, z]) => [x, -z]);
/** Corp rotunjit: superelipsoid cu exponent e (2 = elipsă, 5 = aproape cutie) și o funcție care îl poate modela. */
function blob(w, h, d, e, m, bend, nu = 72, nv = 40) {
  const pos = [], idx = [], p2 = (v, k) => Math.sign(v) * Math.abs(v) ** (2 / k);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const b = -Math.PI / 2 + j / nv * Math.PI, a = i / nu * TAU, q = V(w / 2 * p2(Math.cos(b), e) * p2(Math.cos(a), e), h / 2 * p2(Math.sin(b), e), d / 2 * p2(Math.cos(b), e) * p2(Math.sin(a), e));
    if (bend) bend(q); pos.push(q.x, q.y, q.z);
    if (i < nu && j < nv) { const k = j * (nu + 1) + i; idx.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; // cusătura de la capătul buclei
  for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), c = a + nu, x = n.getX(a) + n.getX(c), y = n.getY(a) + n.getY(c), z = n.getZ(a) + n.getZ(c), l = Math.hypot(x, y, z) || 1; for (const k of [a, c]) n.setXYZ(k, x / l, y / l, z / l); }
  return mesh(g, m);
}
/** Etichetă: desen pe pânză, lipit pe un plan, sau pe un cilindru dacă dai raza. */
function decal(w, h, draw, o = {}) {
  const k = Math.min(1024, Math.round(w * (o.res || 24))), t = canvasTexture(k, Math.max(8, Math.round(k * h / w)), (g, W, H) => { g.scale(W / w, H / h); g.textBaseline = 'middle'; g.textAlign = 'center'; draw(g, w, h); });
  const m = finish(new THREE.MeshStandardMaterial({ map: t, transparent: !o.solid, roughness: o.rough ?? .5, metalness: o.metal ?? 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...(o.glow ? { emissive: '#fff', emissiveMap: t, emissiveIntensity: o.glow, color: '#000' } : {}) }));
  if (o.r) { const a = w / o.r, c = new THREE.CylinderGeometry(o.r, o.r, h, 24, 1, true, -a / 2, a); return mesh(c, m); }
  return mesh(new THREE.PlaneGeometry(w, h), m);
}
const text = (g, s, x, y, size, color, weight = 700, align = 'center', style = '') => { g.font = `${style} ${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); };
const dji = (g, x, y, s, c = '#e8eaeb') => text(g, 'dji', x, y, s, c, 800, 'center', 'italic');
/** Șurub cu cap cilindric și locaș hexagonal, cu capul spre +y. */
const screw = (r, m = M.bolt, x = 0, y = 0, z = 0) => at(G(cyl(r * .92, r, r * .9, m, 0, r * .45, 0, 18), cyl(r * .5, r * .5, .1, M.hole, 0, r * .92, 0, 6)), x, y, z);
const xt60 = () => G(slab((() => { const s = new THREE.Shape(); s.moveTo(-8, -4); s.lineTo(5.5, -4); s.lineTo(8, -1.6); s.lineTo(8, 1.6); s.lineTo(5.5, 4); s.lineTo(-8, 4); s.closePath(); s.holes.push(roundRect(13, 5.6, 1, -.6)); return s; })(), 16, M.amber, .5, 2), box(13.4, 6, 10, M.amber, -.6, 0, 5), [-4.2, 3].map((x) => cylZ(1.75, 1.75, 6, M.gold, x, 0, 12.4, 14)));
const xt30 = () => { const g = xt60(); g.scale.setScalar(.66); return G(g); };
function usbc() { const s = roundRect(8.9, 3.2, 1.6, 0, 0, THREE.Shape); s.holes.push(roundRect(7.9, 2.3, 1.1)); return G(slab(s, 7.2, M.tin, .15), box(7.4, 1.8, 5, M.hole, 0, 0, 2.6), box(6, .7, 6, M.black, 0, 0, 3.6)); }
function jst(n, m = M.jst) { const w = n * 1.05 + 2.4; return G(box(w, 1.2, 4.4, m, 0, .6, 0), box(w, 3.2, .8, m, 0, 1.6, -1.8), box(w, 1, 3.6, m, 0, 3, -.3), [-1, 1].map((s) => box(.8, 3.4, 4.4, m, s * (w / 2 - .4), 1.7, 0)), box(w - 1.8, 1.6, .6, M.hole, 0, 1.9, -1.2), Array.from({ length: n }, (_, i) => box(.42, .3, 1.6, M.tin, (i - (n - 1) / 2) * 1.05, .35, -2.8))); }

/* ---------- topirea unei piese în câteva obiecte: un obiect pe material, cu coordonate de textură în milimetri ---------- */
export function bake(root) {
  root.updateMatrixWorld(true); const by = new Map(), inv = root.matrixWorld.clone().invert(), A = V(), B = V(), C = V();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mx = inv.clone().multiply(o.matrixWorld), g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(mx), p = g.attributes.position, m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(p.count * 2, 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(k === 'aRow' && m.userData.joined)) g.deleteAttribute(k);
    const uv = g.attributes.uv, n = g.attributes.normal;
    if (mx.determinant() < 0) for (let i = 0; i < p.count; i += 3) for (const a of [p, n, uv]) for (let c = 0; c < a.itemSize; c++) { const x = a.getComponent(i + 1, c); a.setComponent(i + 1, c, a.getComponent(i + 2, c)); a.setComponent(i + 2, c, x); }
    if (m.userData.tex) for (let i = 0; i < p.count; i += 3) {
      A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A); B.cross(C); const x = Math.abs(B.x), y = Math.abs(B.y), z = Math.abs(B.z);
      for (let k = i; k < i + 3; k++) { const X = p.getX(k), Y = p.getY(k), Z = p.getZ(k); y >= x && y >= z ? uv.setXY(k, X, Z) : x >= z ? uv.setXY(k, Z, Y) : uv.setXY(k, X, Y); }
    }
    const j = join(m), to = j ? j.m : m; if (j) g.setAttribute('aRow', new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(j.id), 1));
    g.clearGroups(); g.userData = { order: m.id }; (by.get(to) || by.set(to, []).get(to)).push(g);
  });
  for (const list of by.values()) list.sort((a, b) => a.userData.order - b.userData.order); // aceeași ordine de desenare ca atunci când erau separate
  const out = new THREE.Group();
  for (const [m, list] of by) { const o = new THREE.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], m); o.castShadow = !m.transparent || m.opacity > .6; o.receiveShadow = true; out.add(o); }
  return out;
}

/* ================= CADRE ================= */
const LOOK = {
  cadru_s1: { end: 'trefla', top: 'truss' }, cadru_v2: { end: 'colt', top: 'hex', tpu: '#c4c3bc', line: '#a3271e', nose: 1, tail: 1 }, cadru_pk5: { end: 'colt', top: 'hex', tpu: '#e98b98', line: '#d8707f', nose: 2, tail: 1, side: '#e98b98' },
  cadru_mk5: { end: 'colt', top: 'truss', tpu: '#c4501d', nose: 2, tail: 1, silver: 1 }, cadru_vd5: { end: 'colt', top: 'slats', tpu: '#1c1d1f', side: '#c24a22', nose: 1, tail: 1, silver: 1 }, cadru_vx5: { end: 'colt', top: 'slats', tpu: '#1c1d1f', side: '#c24a22', nose: 1, tail: 1, silver: 1 },
  cadru_seek: { end: 'oval', top: 'pad', pad: '#dfe1e0', tpu: '#1c1d1f', side: '#202225', tail: 1, silver: 1 }, cadru_fvd5: { end: 'colt', top: 'logo', pad: '#6f7174', tpu: '#1b1c1e', rail: 1, nose: 1, inner: '#c9a32a', silver: 1 }, cadru_fvx5: { end: 'colt', top: 'logo', pad: '#6f7174', tpu: '#1b1c1e', rail: 1, nose: 1, inner: '#c9a32a', silver: 1 },
  cadru_apex: { end: 'oval', top: 'truss', tone: '#aeb8b0' }, cadru_apexdc: { end: 'oval', top: 'truss', tpu: '#35b5dd', nose: 2, tail: 2 }, cadru_echo: { end: 'colt', top: 'pad', pad: '#7fae2b', tpu: '#7fae2b', side: '#1f2123', stripe: '#8dc42f', nose: 1, tail: 1, inner: '#7fae2b', silver: 1 },
  f35_vx: { end: 'colt', top: 'logo', pad: '#55585c', tpu: '#2f9d74', rail: 1, nose: 1, tail: 1, inner: '#2f9d74', silver: 1 }, f35_manta: { end: 'colt', top: 'truss', tpu: '#e58a1f', nose: 2, tail: 1, silver: 1 }, f35_seek: { end: 'oval', top: 'pad', pad: '#dfe1e0', tpu: '#1c1d1f', side: '#d9661f', tail: 1, silver: 1 }, f35_c35: { end: 'oval', top: 'slats', tpu: '#17181a', nose: 2, tail: 1, duct: 1 },
  f5_mark4: { end: 'trefla', top: 'truss' }, f5_mk5s: { end: 'colt', top: 'truss', silver: 1 }, f5_mse: { end: 'colt', top: 'slats', tpu: '#6b3fa0', side: '#7a48b5', nose: 1, tail: 1, silver: 1 }, f5_nazdc: { end: 'colt', top: 'hex', tpu: '#b9d42c', side: '#1d1f21', nose: 1, tail: 1 }, f5_evo: { end: 'colt', top: 'hex', tpu: '#49c22f', side: '#1d1f21', nose: 1, tail: 1 }, f5_mpro: { end: 'colt', top: 'hex', tpu: '#c9cccd', side: '#1a1b1d', stripe: '#c8252c', nose: 1, tail: 1, inner: '#c8252c' },
  f7_rts: { end: 'trefla', top: 'truss' }, f7_mark4: { end: 'trefla', top: 'truss' }, f7_rocky: { end: 'trefla', top: 'truss', rail: 1 }, f7_tbs: { end: 'trefla', top: 'slats' }, f7_roc: { end: 'oval', top: 'pad', pad: '#dfe1e0', tpu: '#17181a', side: '#1b1c1e', nose: 1, tail: 1, silver: 1 },
  cadru_cine: { end: 'colt', top: 'hex', tpu: '#c2222a', side: '#2a2c2f', nose: 2, tail: 1, silver: 1 },
};
export function motorSpots(f) {
  const h = f.wb / 2, k = { x: [[.707, .707], [.707, -.707]], wx: [[.76, .65], [.76, -.65]], sx: [[.75, .66], [.75, -.66]], dc: [[.84, .54], [.68, -.73]] }[f.geo];
  return k.flatMap(([x, z]) => [V(-x * h, 0, z * h), V(x * h, 0, z * h)]);
}
export const TOP = 31;
/** Corpul cadrului e desenat la 5″ și scalat pe x, y, z la 3,5″ și 7″; w = lățimea brațului. */
export const FIT = { 3.5: { x: .76, y: .84, z: .72, w: .76 }, 5: { x: 1, y: 1, z: 1, w: 1 }, 7: { x: 1.02, y: 1.03, z: 1.1, w: 1.08 } };
const padR = { trefla: (t) => 12.2 + 3.2 * Math.cos(4 * t), oval: (t) => 13.6 + 1.2 * Math.cos(2 * t), colt: (t) => 13 + 1.6 * Math.cos(4 * t) + .8 * Math.cos(2 * t) };
function armShape(L, look) {
  const R = padR[look.end], pts = [[9.5, 6], [8.6, L * .2], [6.4, L * .5], [6.2, L - 21]], cap = [];
  for (let i = 0; i <= 44; i++) { const t = -Math.PI * .37 + i / 44 * Math.PI * 1.74, r = R(t); cap.push([r * Math.cos(t), L + r * Math.sin(t)]); }
  const s = shapeOf([...pts, ...cap, ...pts.map(([x, z]) => [-x, z]).reverse()]);
  s.holes.push(ring(3.7, 0, L)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) s.holes.push(ring(1.75, a * 5.66, L + b * 5.66));
  return s;
}
const mirrorPts = (r) => [...r, ...r.map(([x, z]) => [-x, z]).reverse()];
function frame(f) {
  const look = LOOK[f.id] || LOOK.cadru_s1, cf = look.tone ? mat(look.tone, 'carbon', .46, .1, { bump: .8 }) : M.carbon, T = look.tpu && tpu(look.tpu), low = G(), up = G(), F = FIT[f.size], legs = G();
  const edge = look.silver ? M.silver : M.bolt;
  // placa de jos, cu tăieturi, și brațele
  const bottom = shapeOf(flip(mirrorPts([[11, 84], [17, 78], [19, 60], [23, 40], [22, 16], [24, -14], [22, -42], [17, -60], [14, -80], [9, -84]])));
  bottom.holes.push(roundRect(11, 20, 3, 0, -60), roundRect(13, 13, 3, 0, 0), roundRect(12, 24, 3, 0, 56)); for (const x of [-15.25, 15.25]) for (const z of [-15.25, 15.25]) bottom.holes.push(ring(1.6, x, z));
  low.add(plate(bottom, 2.5, cf));
  for (const p of motorSpots(f)) {
    const L = Math.hypot(p.x, p.z) / F.w, a = Math.atan2(p.x, p.z), arm = slab(armShape(L, look), f.arm, cf, .45, 2, 14), g = G(at(arm, 0, f.arm, 0, Math.PI / 2));
    if (look.line) for (const s of [-1, 1]) { const q = [[2.5, 24], [2.5, 40], [4, 46], [4, 58], [1.6, 64], [1.6, L - 24]]; for (let i = 0; i < q.length - 1; i++) { const [x1, z1] = q[i], [x2, z2] = q[i + 1], l = Math.hypot(x2 - x1, z2 - z1); g.add(at(box(.7, .16, l, mat(look.line, null, .5, 0, { emissive: look.line, emissiveIntensity: .25 })), s * (x1 + x2) / 2, f.arm + .06, (z1 + z2) / 2, 0, Math.atan2((x2 - x1) * s, z2 - z1))); } }
    if (look.rail) for (const s of [-1, 1]) g.add(box(2.6, f.arm + 1.6, L - 62, M.silver, s * 5.6, f.arm / 2, L * .5 + 4, 1));
    if (T) { // apărătoare de motor din TPU: semilună ridicată peste capătul brațului
      const s = new THREE.Shape(), R = padR[look.end], n = 26; for (let i = 0; i <= n; i++) { const t = .18 + i / n * (Math.PI - .36), r = R(t) + 3.4 + (look.end === 'colt' ? 2.4 * Math.sin(t) ** 6 : 0); s[i ? 'lineTo' : 'moveTo'](r * Math.cos(t), L + r * Math.sin(t)); } for (let i = n; i >= 0; i--) { const t = .18 + i / n * (Math.PI - .36), r = R(t) - .2; s.lineTo(r * Math.cos(t), L + r * Math.sin(t)); }
      g.add(at(slab(s, f.arm + 4.4, T, .8, 2), 0, f.arm + 1.8, 0, Math.PI / 2));
    }
    g.scale.set(F.w, 1, F.w); g.rotation.y = a; g.position.y = -f.arm; legs.add(g);
  }
  for (const [x, z] of [[-8, 26], [8, 26], [-8, -26], [8, -26], [-17, 0], [17, 0]]) low.add(screw(2.7, M.bolt, x, 2.5, z));
  // distanțiere hexagonale
  for (const [x, z] of [[-15, 46], [15, 46], [-17, -30], [17, -30], [-11.5, -72], [11.5, -72]]) low.add(cyl(2.7, 2.7, TOP - 2.5, T && f.id === 'cadru_v2' ? mat('#b58a3a', 'anod', .35, .9) : edge, x, TOP / 2 + 1.2, z, 6));
  // placa de sus
  const top = shapeOf(flip(mirrorPts([[10, 80], [14.5, 74], [16, 52], [20, 44], [18.5, 8], [20, -26], [19, -36], [14, -46], [14, -78], [9, -82]])));
  const H = top.holes, tri = (a, b, c) => H.push(poly(flip([a, b, c])));
  if (look.top === 'truss') { for (const [a, b, w] of [[42, 14, 14], [10, -16, 15], [-20, -42, 14.5], [-47, -76, 10]]) { const c = (a + b) / 2, k = 2.3; for (const s of [-1, 1]) tri([s * w, a - k * 1.6], [s * w, b + k * 1.6], [s * k, c]); tri([-w + k * 1.2, a], [w - k * 1.2, a], [0, c + k]); tri([-w + k * 1.2, b], [w - k * 1.2, b], [0, c - k]); } }
  else if (look.top === 'hex') { for (const z of [35, 15, -5, -25]) for (const s of [-1, 1]) H.push(poly(flip([[s * 2, z + 6], [s * 8, z + 8], [s * 14, z + 3], [s * 14, z - 4], [s * 8, z], [s * 2, z - 7]]))); H.push(roundRect(13, 16, 3, 0, 62)); }
  else if (look.top === 'slats') for (const x of [-10.5, -3.6, 3.6, 10.5]) for (const z of [20, -20]) H.push(roundRect(4, 30, 1.5, x, -z));
  else H.push(roundRect(7, 12, 2, 0, -62), roundRect(10, 8, 2, 0, 66));
  up.add(plate(top, 2, cf));
  for (const [x, z] of [[-15, 46], [15, 46], [-17, -30], [17, -30], [-11.5, -72], [11.5, -72]]) up.add(screw(2.6, edge, x, 2, z));
  if (look.pad) { up.add(at(box(25, 1.4, 66, mat(look.pad, 'rubber', .8), 0, 0, 0, 3), 0, 2.6, 4)); if (look.top === 'logo') up.add(at(decal(62, 20, (g, w, h) => { text(g, 'FlyFishRC', w / 2 + 4, h / 2, 10.5, '#26282b', 800, 'center', 'italic'); g.fillStyle = '#e08a1e'; g.fillRect(2, 6, 5, 3); g.fillStyle = '#2f6fc4'; g.fillRect(3, 10, 5, 3); }), 0, 3.35, 4, -Math.PI / 2, 0, Math.PI / 2)); }
  // plăcile camerei: profil decupat, una pe fiecare parte
  for (const s of [-1, 1]) {
    const c = shapeOf([[50, -28], [76, -28], [88, -20], [90, -10], [84, 0], [50, 0], [46, -10]]); c.holes.push(poly([[56, -23], [68, -23], [60, -9], [54, -9]]), roundRect(3, 14, 1.4, 78, -14), ring(1.4, 72, -4.5));
    up.add(at(slab(c, 2.4, cf, .3), s * 12.6 + 1.2, 0, 0, 0, -Math.PI / 2)); if (look.silver) { const e = [[84, 0], [90, -10], [88, -20], [76, -28]]; for (let i = 0; i < 3; i++) { const [z1, y1] = e[i], [z2, y2] = e[i + 1]; up.add(at(box(3, 1.4, Math.hypot(z2 - z1, y2 - y1) + 1, M.silver), s * 12.6, (y1 + y2) / 2, (z1 + z2) / 2, Math.atan2(y1 - y2, z2 - z1))); } }
    if (look.inner) up.add(at(box(1.4, 15, 9, tpu(look.inner), 0, 0, 0, 1), s * 10.6, -15, 78));
    up.add(at(screw(1.9, edge), s * 13.8, -14, 72, 0, 0, -s * Math.PI / 2));
    if (look.side) { const q = shapeOf([[42, -25], [40, -3], [8, -1.5], [-30, -1.5], [-62, -5], [-68, -22], [-40, -26], [-34, -20], [-10, -20], [-4, -26]]); q.holes.push(poly([[30, -20], [28, -8], [14, -8], [18, -20]]), poly([[-44, -20], [-40, -8], [-56, -10], [-58, -20]])); up.add(at(slab(q, 2, tpu(look.side, .4), .5), s * 19.5 + 1, 0, 0, 0, -Math.PI / 2)); if (look.stripe) for (const k of [0, 1, 2]) up.add(at(box(.4, 1.3, 20 - k * 4, mat(look.stripe, null, .5)), s * 20.8, -8 - k * 3.4, 6 - k * 3, .35)); }
  }
  if (look.nose) { const s = shapeOf(flip(mirrorPts([[7, 88], [13, 82], [15.5, 66], [15.5, 52], [6, 50]]))); up.add(at(plate(s, look.nose === 2 ? 5 : 3, T || M.ink, 1, 2), 0, 2, 0)); if (look.nose === 2 || f.id !== 'cadru_v2') for (const x of [-5.6, 0, 5.6]) up.add(at(cylX(6, 2.8, T || M.ink, x, 0, 0, 20), x, 11, 62, 0, 0, Math.PI / 2), box(2.8, 7, 12, T || M.ink, x, 6, 62)); }
  if (look.tail) { up.add(box(24, 13, 12, T, 0, -5, -84, 2.5), box(17, 9.4, 13, M.hole, 0, -5, -85)); for (const s of look.tail === 2 ? [-1, 1] : []) up.add(at(cyl(4, 4, 18, T), s * 9, 4, -88, -.6, 0, -s * .5)); }
  // cureaua bateriei
  up.add(box(29, 1.1, 18, M.nylon, 0, 2.9, 30, .4));
  if (look.duct) { // inele de protecție, câte unul la fiecare elice, legate de corp
    const R = f.dia * 12.7 + 3.4, m = mat('#1d1e20', 'plastic', .5, 0, { sss: .2 });
    for (const p of motorSpots(f)) legs.add(at(lathe([[R + .2, -4], [R + 1.9, -3], [R + 2.1, 12], [R + 3.4, 18], [R + 2.2, 20], [R + .4, 18], [R, 12], [R + .2, -4]], m, 72), p.x, 0, p.z), at(box(5, 3, R - 12, M.carbon, 0, 0, 0, 1), p.x + Math.sign(p.x) * R * .36, -3, p.z + Math.sign(p.z) * R * .36, 0, Math.atan2(p.x, p.z)));
  }
  low.scale.set(F.x, F.y, F.z); up.scale.copy(low.scale); return { low: G(low, legs), up: G(up) };
}

/* ================= MOTOARE ================= */
// b = clopot, t = spițe, p = talpă, l = inscripție, k = culoarea ei
const BELL = {
  mot_velox: { b: '#cfc8ba', t: '#7fa9c2', p: '#7fa9c2', l: ['V2207', 'V2.0'], k: '#94765a' }, mot_v2: { b: '#b9c4cf', t: '#a9b9c6', p: '#b4bcc3', in: '#2f8fce', l: ['P2207', 'V2.0'], k: '#8b7b68' },
  mot_p2306: { b: '#ab8a5f', t: '#8c6a42', p: '#a78556', in: '#c2701e', l: ['P2306', 'V2.0'], k: '#f1ece2' }, mot_v3: { b: '#c3c8cc', t: '#cfd3d6', p: '#c3c8cc', in: '#1f86ad', l: ['P2207', 'V3.0'], k: '#f5f6f7' },
  mot_flash: { b: '#101113', t: '#17181a', p: '#121315', l: ['FLASH', '2207'], k: '#f3f4f5' }, mot_vci: { b: '#131416', t: '#16181b', p: '#c05a22', l: ['SPARK', ''], k: '#a9adb1' }, mot_yuki: { b: '#4a1878', t: '#7a2fc0', p: '#5a1d8e', l: ['2207', 'PRO'], k: '#f1eaf7' },
  mot_flux: { b: '#3b372d', t: '#45402f', p: '#2b2820', in: '#1590a8', l: ['FLUX × HQProp', ''], k: '#cfc9ba' }, mot_c246: { b: '#1f2430', t: '#262c3a', p: '#1b1f29', in: '#b0253a', l: ['C246', '1650KV'], k: '#eef0f3' }, mot_mck: { b: '#dcdbe0', t: '#6a1fb8', p: '#d5d5da', l: ['MATRIX', ''], k: '#4b4b52' },
  mot_ae: { b: '#14161c', t: '#525c6c', p: '#1b1e26', l: ['AE 2306.5', '1960KV'], k: '#f0f2f4' }, mot_aether: { b: '#4b4c4e', t: '#2c2d2f', p: '#3a3b3d', l: ['AETHER', '2207.3'], k: '#e9eaeb' }, mot_eco19: { b: '#38352f', t: '#45413a', p: '#24221f', l: ['E3 SERIES', ''], k: '#e6e3dc', slash: 1 }, mot_eco17: { b: '#38352f', t: '#45413a', p: '#24221f', l: ['EMAX', ''], k: '#e6e3dc', slash: 1 },
  mot_fh: { b: '#1d2a26', t: '#0c8a4e', p: '#0f7a47', l: ['2207.5', '1900KV'], k: '#cdb98a' }, mot_ge: { b: '#111214', t: '#17181a', p: '#121315', l: ['2207E', '1960KV'], k: '#d9dbdd' }, mot_ge24: { b: '#111214', t: '#17181a', p: '#121315', l: ['2407E', '1750KV'], k: '#d9dbdd' },
  mot_xing17: { b: '#1b1c1e', t: '#202225', p: '#1b1c1e', l: ['XING2', '2207'], k: '#f3f4f5', barrel: 1 }, mot_xing20: { b: '#1b1c1e', t: '#202225', p: '#1b1c1e', l: ['XING2', '2207'], k: '#f3f4f5', barrel: 1 }, mot_vyro: { b: '#2b2c2e', t: '#323336', p: '#27282a', l: ['VYRO', '2208'], k: '#dcdedf', open: 1 },
  mot_gts: { b: '#1b1c1f', t: '#232427', sp: '#d29a1e', p: '#1a1b1d', l: ['RCINPOWER', ''], k: '#d5d7d9', nut: 1 }, mot_wasp: { b: '#4b4c36', t: '#b98d1c', p: '#3f402e', l: ['WASP MAJOR', 'II'], k: '#e6e4d6', nut: 1 }, mot_koko: { b: '#202125', t: '#26272b', sp: '#b5202e', p: '#1b1c1f', l: ['KOKO', '1950KV'], k: '#eceded' },
};
const bellOf = (m) => BELL[m.id] || { b: m.c1, t: m.c2, p: m.c1, l: m.lab, k: parseInt(m.c1.slice(1, 3), 16) > 150 ? '#4a4643' : '#eef0f2', barrel: /keg|xing/.test(m.id) ? 1 : 0, open: m.id === 'm7_vyro' ? 1 : 0, slash: m.id === 'm7_eco3' ? 1 : 0, nut: 1 };
function motor(m) {
  const c = bellOf(m), q0 = m.mt / 16, thin = m.ax < 3, R = m.sd / 2 + 2.9, bh = m.sh + 4.6, y0 = 6.2, H = y0 + bh, bell = mat(c.b, 'anod', .34, .75), topM = mat(c.t, 'anod', .3, .85), foot = mat(c.p, 'anod', .36, .8), spoke = c.sp ? mat(c.sp, 'anod', .28, .85) : topM, g = G();
  // talpa: patru urechi cu găuri și trecere rotunjită spre centru
  const s = new THREE.Shape(); for (let i = 0; i <= 72; i++) { const t = i / 72 * TAU, r = q0 * (6.6 + 5 * Math.max(0, Math.cos(4 * (t - Math.PI / 4))) ** .55); s[i ? 'lineTo' : 'moveTo'](r * Math.cos(t), r * Math.sin(t)); } s.holes.push(ring(2.2)); for (const a of [1, 3, 5, 7]) s.holes.push(ring(thin ? 1.1 : 1.6, m.mt / 2 * Math.cos(a * Math.PI / 4), m.mt / 2 * Math.sin(a * Math.PI / 4)));
  g.add(plate(s, 3.4, foot, .7, 3), lathe([[9.6 * q0, 3], [8.4 * q0, 3.8], [7 * q0, 5.4], [6 * q0, 7], [0, 7]], foot, 32));
  // stator: tole și douăsprezece bobine de cupru
  g.add(cyl(R - 2.4, R - 2.4, m.sh * .5, M.bolt, 0, y0 + bh * .45, 0, 36));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; for (const y of [y0 + .6, H - 3.6]) g.add(at(box(4.2, 3.4, R - 6.6, M.copper, 0, 0, 0, 1.4), Math.sin(a) * (R / 2 + 1.4), y, Math.cos(a) * (R / 2 + 1.4), 0, a)); }
  // clopotul
  const mid = c.barrel ? .9 : 0, prof = [[R - 1.6, y0 - .1], [R - .5, y0], [R, y0 + .6], [R + mid * .8, y0 + bh * .3], [R + mid, y0 + bh * .5], [R + mid * .8, y0 + bh * .7], [R, H - 1.9], [R - .7, H - .6], [R - 1.8, H], [R - 3.2, H + .1], [R - 3.4, H - 1.4]];
  g.add(lathe(prof, bell, 64), lathe([[R - 1.6, y0 - .1], [R - 1.6, H - 1.6]], M.hole, 48)); if (c.t !== c.b) g.add(lathe([[R - .02, H - 2.2], [R + .08, H - 1.8], [R - .6, H - .5], [R - 1.8, H + .12], [R - 3.3, H + .2]], topM, 64)); if (c.open) g.add(lathe([[R - 2.2, y0 - .6], [R - .3, y0 - .4], [R + .1, y0 + .5]], M.gold, 48));
  // spițele curbate care leagă clopotul de butuc
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, w = 1; const sp = shapeOf([[-w * 1.2, 3.5], [-w * .5, R * .45], [-w * .7, R * .7], [-w * 1.5, R - 1.6], [w * 2, R - 1.6], [w * 1.2, R * .7], [w * .7, R * .45], [w * 1.2, 3.5]]); g.add(at(G(at(plate(sp, 1.9, spoke, .35, 2), 0, 0, 0, -.13)), 0, H + .1, 0, 0, a)); if (c.in) g.add(at(box(.6, 1.5, R - 8, mat(c.in, 'anod', .3, .7)), Math.sin(a + .12) * -(R / 2 + .4), H + .35, Math.cos(a + .12) * -(R / 2 + .4), 0, a + .12)); }
  g.add(lathe([[4.8, H - 1], [4.6, H + .9], [3.8, H + 1.8], [2.6, H + 2.1]], topM, 32));
  // axul M5, filetat
  if (thin) { g.add(lathe([[.75, H + 1.6], [.75, H + 7.4], [.4, H + 7.8], [0, H + 7.8]], M.steel, 14)); for (const s of [-1, 1]) g.add(cyl(1, 1, .3, M.hole, s * 3.1, H + 2, 0, 12)); }
  const th = [[2.5, H + 1.6], [2.5, H + 6.4]]; for (let i = 0; i < 11; i++) th.push([2.2, H + 6.7 + i * .75], [2.5, H + 7.05 + i * .75]); th.push([2.2, H + 15.2], [1.7, H + 15.8], [.9, H + 15.8], [.9, H + 14]); if (!thin) g.add(lathe(th, M.steel, 20));
  const L = 2 * Math.PI * R * .36; g.add(at(decal(L, bh * .8, (q, w, h) => { if (c.slash) { q.fillStyle = c.k; q.globalAlpha = .85; for (const x of [0, w * .86]) { q.beginPath(); q.moveTo(x, h); q.lineTo(x + w * .1, 0); q.lineTo(x + w * .16, 0); q.lineTo(x + w * .06, h); q.fill(); } q.globalAlpha = 1; } q.save(); q.translate(w / 2, h / 2); q.scale(1, 1.2); const n = c.l[0].length, sz = Math.min(h * .52, w / n * 1.12); text(q, c.l[0], 0, c.l[1] ? -h * .08 : 0, sz, c.k, 800, 'center', 'italic'); if (c.l[1]) text(q, c.l[1], 0, h * .27, h * .2, c.k, 600); q.restore(); }, { r: R + mid + .06, metal: .3, rough: .45, res: 40 }), 0, y0 + bh * .48, 0, 0, Math.PI));
  g.add(at(decal(L, bh * .8, (q, w, h) => text(q, `${m.kv}KV`, w / 2, h / 2, h * .32, c.k, 700), { r: R + mid + .06, metal: .3, rough: .45, res: 30 }), 0, y0 + bh * .48, 0, 0, 0));
  // cele trei fire, în manșon
  const wz = R - 1.4; g.add(box(thin ? 6 : 8.6, thin ? 2.2 : 3, 8, M.rubber, 0, 2, wz, 1.2)); for (const x of thin ? [-1.7, 0, 1.7] : [-2.5, 0, 2.5]) g.add(tube([[x, 2, wz + 1.5], [x, 1.6, wz + 7.5], [x * 1.15, 1.2, wz + 14.5]], thin ? .75 : 1.15, M.wireK, 8));
  g.userData.H = H + 2.1; return g;
}

/* ================= ELICE ================= */
function propeller(p) {
  const R = p.dia * 25.4 / 2, pitch = p.pitch * 25.4, NR = 26, NC = 8, pos = [], idx = [], light = parseInt(p.col.slice(1, 3), 16) + parseInt(p.col.slice(3, 5), 16) + parseInt(p.col.slice(5, 7), 16), clear = /el_(mck3|499|s4)|e35_t|e7_7[03]|el_52/.test(p.id) && light > 200 || light > 620, kc = (p.dia / 5.1) ** .8 * (p.blades === 2 ? 1.12 : 1), T1 = p.ax.includes(1.5), hk = T1 ? .82 : 1;
  for (let b = 0; b < p.blades; b++) for (const side of [1, -1]) {
    const base = pos.length / 3, turn = b / p.blades * TAU;
    for (let i = 0; i <= NR; i++) {
      const t = i / NR, r = 4.6 + (R - 4.6) * t, tip = t > .9 ? Math.sqrt(Math.max(.004, 1 - ((t - .9) / .1) ** 2)) : 1, chord = kc * (7.5 + 11.5 * Math.sin(Math.PI * Math.min(1, t * .92 + .1)) ** .8) * tip, tilt = Math.atan(pitch / (TAU * Math.max(r, 12))), sweep = kc * (9 * Math.sin(t * Math.PI * .9) - 8.5 * t ** 2.4), thick = (1.9 - 1.35 * t) * Math.max(.35, tip);
      for (let j = 0; j <= NC; j++) {
        const u = j / NC - .5, prof = Math.sqrt(Math.max(0, 1 - (2 * u) ** 2)) * (1 - u * .5), n = (1 - 4 * u * u) * chord * .055 + side * prof * thick / 2, x = Math.cos(tilt) * u * chord + sweep + Math.sin(tilt) * n, y = -Math.sin(tilt) * u * chord + Math.cos(tilt) * n;
        pos.push(r * Math.cos(turn) - x * Math.sin(turn), y, r * Math.sin(turn) + x * Math.cos(turn));
        if (i < NR && j < NC) { const a = base + i * (NC + 1) + j, q = [a, a + NC + 1, a + 1, a + 1, a + NC + 1, a + NC + 2]; idx.push(...(side > 0 ? q.map((_, k) => q[k - k % 3 + [0, 2, 1][k % 3]]) : q)); }
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = mat(p.col, 'plastic', .34, 0, { sss: .7, transparent: true, opacity: clear ? .62 : .93, bump: .5 });
  const hub = shapeOf(Array.from({ length: 48 }, (_, i) => { const t = i / 48 * TAU, r = hk * (6.3 + .7 * Math.cos(p.blades * t)); return [r * Math.cos(t), r * Math.sin(t)]; })); hub.holes.push(ring(T1 ? .85 : 2.55)); if (T1) for (const s of [-1, 1]) hub.holes.push(ring(1.05, s * 3.1, 0));
  return G(mesh(g, m), at(plate(hub, 6.6, m, .7, 3), 0, -3.3, 0), !T1 && lathe([[2.55, 3.4], [4.2, 3.4], [4.6, 3]], m, 24));
}
const nut = (m) => { if (m.ax < 3) return G([-1, 1].map((s) => at(screw(1.5, M.bolt), s * 3.1, 3.3, 0))); const c = mat(m.id === 'm7_aos' ? '#2350c9' : bellOf(m).nut ? '#202123' : '#26282b', 'anod', .32, .85); return G(cyl(5.4, 5.4, .8, c, 0, 3.9, 0, 32), cyl(4.6, 4.6, 5, c, 0, 6.6, 0, 6), lathe([[4.2, 9], [3.6, 9.8], [2.4, 9.9]], M.white, 20)); };

/* ================= STACK ================= */
const BOARD = {
  st_entry: { g: '#1b2fae', n: 'plastic', t: ['F405', 'FlyingRC'], cable: 0 }, st_taker: { g: '#151618', n: 'nut', t: ['F405', 'GEPRC'], cable: 1 }, st_skyf4: { g: '#d11f1f', n: '', t: ['F405', 'SKYSTARS'], cable: 1, tag: 1 }, st_sky: { g: '#b01c1c', n: 'clear', t: ['F722', 'SKYSTARS'], cable: 1, tag: 1 },
  st_skyf7: { g: '#17181a', n: 'clear', t: ['F722', 'SKYSTARS'], cable: 1, sink: '#8c1f22' }, st_skyam: { g: '#17181a', n: 'clear', t: ['AM60', 'SKYSTARS'], cable: 1, sink: '#33363a' }, st_mamba: { g: '#7cc9da', n: 'nut', t: ['MAMBA', 'MK4'], cable: 1, tag: 1 }, st_h7: { g: '#1b3fc0', n: 'plastic', t: ['H743', 'H7D PRO'], sink: '#b06a45' },
  st_blitz: { g: '#17181a', n: 'nut', pcb: '#14662b', t: ['F745', 'BLITZ'] }, st_argus: { g: '#17181a', n: 'plastic', box: '#28303b', t: ['ARGUS', 'F7'] }, st_hak: { g: '#ee5a14', n: '', t: ['F722', 'HAKRC'] }, st_borg: { g: '#1b1c1e', n: 'nut', t: ['F722', 'BORG'] },
  st_h35: { g: '#ee5a14', n: '', t: ['F405', 'HAKRC'] }, st_mini: { g: '#3a3c40', n: 'clear', pcb: '#14862f', t: ['F435', 'BLITZ'] }, st_t65: { g: '#17181a', n: 'nut', t: ['F405', 'GEPRC'], cable: 1 }, st_t80: { g: '#17181a', n: 'nut', t: ['F722', 'GEPRC'], cable: 1 }, st_halo: { g: '#c2222a', n: '', pcb: '#e4e5e2', t: ['H743', 'HALO'] },
  aio_g435: { t: ['G4', 'GEPRC'] }, aio_g445: { t: ['G4', 'GEPRC'] }, aio_sky: { t: ['F405', 'SKYSTARS'], sink: '#17181a' }, aio_odd: { t: ['F7', 'ODDITY'], sink: '#8d9094', red: 1 }, aio_tal: { t: ['H743', 'DEEPSPACE'] },
};
/** Placa de circuit desenată: trasee, paduri aurii, piese SMD și inscripții; aurul rămâne metalic printr-o hartă separată. */
function pcbTop(w, d, base, draw) {
  const size = 512, h = Math.round(size * d / w), paint = (metal) => canvasTexture(size, h, (g, W, H) => {
    g.scale(W / w, H / d); g.fillStyle = metal ? 'rgb(255,150,20)' : base; g.fillRect(0, 0, w, d); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    if (!metal) { g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = .16; for (let i = 0; i < 90; i++) { let x = r() * w, y = r() * d; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { r() > .5 ? x += (r() - .5) * 9 : y += (r() - .5) * 9; g.lineTo(x, y); } g.stroke(); } }
    const q = { pad: (x, y, a, b) => { g.fillStyle = metal ? 'rgb(255,90,255)' : '#d9a83e'; g.fillRect(x, y, a, b); }, part: (x, y, a, b, c) => { g.fillStyle = metal ? 'rgb(255,130,40)' : c; g.fillRect(x, y, a, b); g.fillStyle = metal ? 'rgb(255,80,230)' : '#c9ccce'; if (a > b) { g.fillRect(x, y, a * .24, b); g.fillRect(x + a * .76, y, a * .24, b); } else { g.fillRect(x, y, a, b * .24); g.fillRect(x, y + b * .76, a, b * .24); } }, txt: (t, x, y, z, c = '#dfe2e4') => { if (!metal) { g.textBaseline = 'middle'; text(g, t, x, y, z, c, 700); } }, hole: (x, y, a) => { g.fillStyle = metal ? 'rgb(255,90,255)' : '#d9a83e'; g.beginPath(); g.arc(x, y, a, 0, TAU); g.fill(); }, r, metal, g };
    draw(q);
  }, !metal);
  const rm = paint(true), m = finish(new THREE.MeshStandardMaterial({ map: paint(false), roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1 })); return G(at(mesh(new THREE.PlaneGeometry(w, d), m), 0, .02, 0, -Math.PI / 2));
}
const smd = (q, n, x0, y0, w, h) => { for (let i = 0; i < n; i++) { const v = q.r() > .5, a = v ? .55 : 1.1; q.part(x0 + q.r() * (w - 1.2), y0 + q.r() * (h - 1.2), a, v ? 1.1 : .55, ['#8f6f4a', '#1a1b1d', '#6d5a43'][Math.floor(q.r() * 3)]); } };
function qfp(w, label, m = M.chip) { const g = G(box(w, 1.3, w, m, 0, .95, 0, .15), at(decal(w * .8, w * .8, (q, a, h) => { text(q, label, a / 2, h * .42, a * .24, '#8d9194', 600); text(q, 'ARM', a / 2, h * .66, a * .13, '#6b6f72', 600); q.fillStyle = '#6b6f72'; q.beginPath(); q.arc(a * .1, h * .9, a * .04, 0, TAU); q.fill(); }), 0, 1.62, 0, -Math.PI / 2)); const n = Math.round(w / .75); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const p = (i - (n - 1) / 2) * .72; g.add(box(.3, .3, 1, M.tin, p, .3, s * (w / 2 + .3)), box(1, .3, .3, M.tin, s * (w / 2 + .3), .3, p)); } return g; }
/** O singură placă: FC și ESC împreună, prinsă în diagonală. */
function aio(s, b, edge) {
  const w = 33, k = 12.75 / Math.SQRT2 * 2 * .99, g = G(), c = 7, half = w / 2, sh = shapeOf([[-half, half - c], [-half + c, half], [half - c, half], [half, half - c], [half, -half + c], [half - c, -half], [-half + c, -half], [-half, -half + c]]), gum = mat('#17181a', 'rubber', .6, 0, { sss: .3 });
  g.add(plate(sh, 1.6, edge, .15), at(pcbTop(w - 1, w - 1, '#0f1011', (q) => { smd(q, 150, 5, 5, w - 11, w - 11); for (let i = 0; i < 7; i++) { q.pad(8 + i * 2.5, .5, 1.7, 2.6); q.pad(.5, 8 + i * 2.5, 2.6, 1.7); q.pad(w - 4.1, 8 + i * 2.5, 2.6, 1.7); } q.txt(b.t[1], w / 2, w - 6, 3); }), 0, 1.62, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (let i = 0; i < 3; i++) g.add(at(box(3.4, 1, 3.4, M.chip, 0, 0, 0, .2), x * (6 + i * 2.4), 2.1, z * (12.6 - i * 2.4), 0, Math.PI / 4));
  if (b.sink) { const m = mat(b.sink, 'anod', .34, .85); g.add(box(23, 1.6, 23, m, 0, 3.2, 0, .8)); for (let i = 0; i < 4; i++) for (const s1 of [-1, 1]) g.add(at(box(17 - i * 3, .5, 1.1, b.red && i === 1 ? mat('#c2252c', null, .4) : m, 0, 0, 0, .1), 0, 4.1, s1 * (2 + i * 2.6), 0, s1 * .5)); g.add(at(decal(17, 5, (q, W, H) => text(q, b.t[1], W / 2, H / 2, 3.2, '#eceeef', 800)), 0, 4.45, 0, -Math.PI / 2)); }
  else g.add(at(qfp(8, b.t[0]), 0, 1.6, 1), at(qfp(3.4, ''), 7, 1.6, -4), box(5, 1.6, 2.6, M.tin, -7, 2.4, -3, .3), box(1, .8, 1.6, glow('#39c5ff', 3), 6, 2, 6));
  g.add(at(usbc(), 0, 3.3, half - 5.6)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(G(cyl(2.7, 2.7, 6, gum, 0, 0, 0, 22), cyl(1.1, 1.1, 8, M.bolt, 0, 1.4, 0, 12)), x * k / 2 * 1.41, .8, z * k / 2 * 1.41));
  g.add(tube([[-3, 2, -half + 1], [-3.4, 4, -half - 6], [-2.6, 5, -half - 18]], 1.5, M.wireK), tube([[3, 2, -half + 1], [3.4, 4, -half - 6], [2.6, 5, -half - 18]], 1.5, M.wireR), at(s.s[1] > 4 && s.id !== 'aio_g445' ? xt60() : xt30(), 0, 5, -half - 17, 0, Math.PI, 0));
  g.add(at(G(cyl(4, 4, 15, mat('#1b2a3d', 'wrap', .35, .1), 0, 0, 0, 24), cyl(3.7, 3.7, .4, M.tin, 0, 7.6, 0, 20)), 0, 8, -half - 6, 0, 0, Math.PI / 2)); return { esc: g };
}
function stack(s) {
  const b = BOARD[s.id], big = s.mm === 30, base = b.pcb || '#101113', edge = mat(b.pcb || '#1c1a14', 'anod', .5, .1), k = big ? 15.25 : 10, gum = mat(b.g || '#17181a', 'rubber', .6, 0, { sss: .8 });
  const cut = (w, d, c) => shapeOf([[-w / 2 + c, d / 2], [w / 2 - c, d / 2], [w / 2, d / 2 - c], [w / 2, -d / 2 + c], [w / 2 - c, -d / 2], [-w / 2 + c, -d / 2], [-w / 2, -d / 2 + c], [-w / 2, d / 2 - c]]), corners = (g, f) => { for (const x of [-k, k]) for (const z of [-k, k]) g.add(at(f(), x, 0, z)); };
  if (s.aio) return aio(s, b, edge, gum, smd);
  const [ew, ed, fw] = big ? [45, 43, 36.6] : [34, 38, 28.5], esc = G(), fc = G();
  // ESC: tranzistoare, paduri mari pentru motoare, fire și mufă
  esc.add(plate(cut(ew, ed, 5), 1.6, edge, .15), at(pcbTop(ew - 1.4, ed - 1.4, base, (q) => { smd(q, 90, 8, 6, ew - 17, ed - 13); for (const x of [.4, ew - 6.2]) for (const y of [ed * .26, ed * .74]) for (const i of [-1, 0, 1]) q.pad(x, y + i * 4 - 2.4, 4.4, 3); q.txt('+', ew / 2 + 8, ed - 8, 4); q.txt('−', ew / 2 - 8, ed - 8, 4); }), 0, 1.62, 0));
  for (const x of [-1, 1]) { for (const z of [-ed / 4, ed / 4]) for (const i of [-1, 0, 1]) esc.add(box(4.6, 1.9, 2.9, M.gold, x * (ew / 2 - 1.8), .8, z + i * 4, .3)); for (let z = -2; z <= 2; z++) for (const o of [0, 1]) esc.add(box(5, 1.1, 5.1, M.chip, x * (ew / 2 - 9.5 - o * 5.6), 2.2, z * 5.9, .2)); }
  corners(esc, () => cyl(3.1, 3.1, 6.4, gum, 0, .8, 0, 24)); if (b.sink) { const m = mat(b.sink, 'anod', .3, .9); esc.add(box(ew - 14, 1.6, ed - 13, m, 0, 3.6, 0, .4)); for (let i = -5; i <= 5; i++) esc.add(box(1.1, 1.8, ed - 15, m, i * 2.6, 5, 0, .3)); }
  esc.add(box(8, 2, 7, M.gold, -8, .9, -ed / 2 + 1, .4), box(8, 2, 7, M.gold, 8, .9, -ed / 2 + 1, .4)); const zs = -ed / 2;
  esc.add(tube([[-8, 2.6, zs + 1], [-8, 4, zs - 7], [-4.2, 4, zs - 20], [-4.2, 4, zs - 30]], 2, M.wireK), tube([[8, 2.6, zs + 1], [8, 4, zs - 7], [3, 4, zs - 20], [3, 4, zs - 30]], 2, M.wireR), at(xt60(), 0, 4, zs - 29, 0, Math.PI, 0));
  esc.add(at(G(cyl(5, 5, 21, mat('#1b2a3d', 'wrap', .35, .1), 0, 0, 0, 28), cyl(4.6, 4.6, .4, M.tin, 0, 10.6, 0, 24), at(decal(14, 14, (g, w, h) => { g.fillStyle = '#c9ced2'; g.fillRect(0, 0, 2.4, h); text(g, '1000µF', w / 2 + 1, 4, 3, '#c9ced2'); text(g, '35V', w / 2 + 1, 8, 3, '#c9ced2'); }, { r: 5.05 }), 0, 0, 0)), 0, 9.4, zs - 9, 0, 0, Math.PI / 2));
  // FC
  if (b.box) { const m = mat(b.box, 'anod', .36, .8), c = cut(fw, fw, 4); fc.add(plate(c, 8.5, m, .8, 2)); for (let i = -4; i <= 4; i++) fc.add(at(box(1.3, .5, 16 - Math.abs(i) * 1.6, M.hole), i * 2.5, 8.4, 0, 0, .5)); fc.add(box(9, .7, 9, m, 0, 8.8, 0, .8), at(decal(12, 5, (g, w, h) => text(g, 'ARGUS', w / 2, h / 2, 3.4, '#dfe3e6', 800, 'center', 'italic')), 9, 8.56, -14, -Math.PI / 2)); for (const z of [-9, 0, 9]) fc.add(at(jst(5), fw / 2 - 1.5, 2, z, 0, Math.PI / 2)); }
  else {
    const c = cut(fw, fw, 3.2); fc.add(plate(c, 1.6, edge, .15), at(pcbTop(fw - 1, fw - 1, base, (q) => { smd(q, 70, 5, 6, fw - 11, fw - 13); for (let i = 0; i < Math.floor((fw - 16) / 2.6); i++) { q.pad(8 + i * 2.6, .7, 1.7, 2); q.pad(8 + i * 2.6, 3.4, 1.7, 1.7); q.pad(8 + i * 2.6, fw - 3.7, 1.7, 2); } for (let i = 0; i < 6; i++) { q.pad(.6, 9 + i * 2.8, 2, 1.8); q.pad(3.2, 9 + i * 2.8, 1.6, 1.8); } q.txt(b.t[1], fw * .3, fw - 7.4, 2.6); q.txt('▲', fw / 2, fw - 10.6, 2.4); q.txt('5V G T1 R1', fw * .62, 6.8, 1.7); for (const x of [fw / 2 - .5 - k, fw / 2 - .5 + k]) for (const y of [fw / 2 - .5 - k, fw / 2 - .5 + k]) q.hole(x, y, 3.4); }), 0, 1.62, 0));
    fc.add(at(G(qfp(big ? (s.id === 'st_h7' ? 13 : 9.5) : 8.5, b.t[0]), b.tag && at(decal(8, 8, (g, w) => { g.fillStyle = '#c9ccce'; g.fillRect(0, 0, w, w); text(g, b.t[0], w / 2, w * .36, 2.5, '#111', 800); text(g, 'HD', w / 2, w * .7, 2, '#111', 800); }, { solid: 1, metal: .6, rough: .35 }), 0, 1.75, 0, -Math.PI / 2)), 0, 1.6, 0, 0, s.id === 'st_blitz' ? 0 : .0));
    fc.add(at(usbc(), big ? 7 : 5, 3.3, fw / 2 - 6.6), at(jst(8), big ? -6 : -4, 1.6, fw / 2 - 3, 0, 0), at(jst(4), -fw / 2 + 3, 1.6, -1, 0, -Math.PI / 2), at(jst(4), fw / 2 - 3, 1.6, -3, 0, Math.PI / 2), at(qfp(3.6, ''), big ? -8 : -6, 1.6, -8), box(3.6, 1.8, 3.6, M.chip, big ? 9 : 7, 2.5, -9, .5), box(1, .8, 1.6, glow('#39c5ff', 3.2), -fw / 2 + 7, 2, fw / 2 - 7), box(1, .8, 1.6, glow('#ff4a3a', 2.6), -fw / 2 + 9.4, 2, fw / 2 - 7), box(2, 1.2, 2, M.tin, 2, 2.2, -fw / 2 + 7, .3));
    if (s.id === 'st_h7' || s.id === 'st_blitz') fc.add(box(11, 1.7, 11, M.tin, -7, 2.5, 9, .4));
  }
  if (b.cable) ['#2f6fd0', '#2f6fd0', '#5a9be0', '#2f6fd0', '#5a9be0', '#1a1b1d', '#b5201b'].forEach((c, i) => fc.add(tube([[-9.6 + i * 1.05, 3.4, fw / 2 - 1], [-10 + i * 1.1, 6, fw / 2 + 4], [-15 + i * 1.2, 8 + i * .15, fw / 2 + 2], [-21 + i * 1.1, 7, fw / 2 - 5]], .5, mat(c, 'rubber', .5, 0, { sss: .5 }), 14)));
  corners(fc, () => G(cyl(2.9, 2.9, 6.6, gum, 0, .4, 0, 24), b.n === 'nut' && cyl(3.1, 3.1, 3, M.silver, 0, b.box ? 10 : 5.2, 0, 6), b.n === 'clear' && cyl(3.1, 3.1, 3, mat('#dfe6e8', 'plastic', .2, 0, { transparent: true, opacity: .6, sss: .8 }), 0, 5.2, 0, 6), b.n === 'plastic' && cyl(2.9, 2.9, 3, M.ink, 0, b.box ? 10 : 5.2, 0, 6), cyl(1.5, 1.5, b.box ? 12 : 9, M.bolt, 0, b.box ? 6 : 3.6, 0, 14)));
  return { esc, fc };
}

/* ================= DJI O4 ================= */
const lensGlass = (r, dome, z) => { const m = mat('#050a0c', null, .04, .2, { coat: 1, rim: 1.6 }), g = mesh(new THREE.SphereGeometry(r, 36, 14, 0, TAU, 0, Math.PI / 2), m); g.scale.y = dome; return at(G(g), 0, 0, z, Math.PI / 2); };
const lensRings = (r, z) => G([.98, .8, .62, .46].map((k, i) => at(mesh(new THREE.TorusGeometry(r * k, r * .045, 10, 48), i % 2 ? M.black : mat('#2a3431', null, .25, .6)), 0, 0, z - i * .5)), cylZ(r * .2, r * .2, .3, mat('#7fd3c0', null, .1, .3, { emissive: '#1e6b5c', emissiveIntensity: .6 }), 0, 0, z - 1.4));
function o4pro() {
  const shell = mat('#26282a', 'plastic', .58), mod = G(), W = 33.5, h = 13;
  // modulul: carcasă cu aripioare pe contur, placă netedă cu logo, patru colțuri cu câte trei găuri, clapetă USB
  mod.add(box(W, h - 3.4, W, shell, 0, -1.2, 0, 3)); for (let i = 0; i < 13; i++) { const x = (i - 6) * 2.35; if (Math.abs(x) < 8.6) for (const s of [-1, 1]) mod.add(box(1.25, 3, 8.6, shell, x, h / 2 - 1.8, s * (W / 2 - 4.6), .5)); if (Math.abs(x) < 8.6) mod.add(box(8.6, 3, 1.25, shell, -(W / 2 - 4.6), h / 2 - 1.8, x, .5)); }
  mod.add(at(plate(roundRect(20.5, 16.4, 1, 3.2, 0, THREE.Shape), 2.4, shell, .5, 2), 0, h / 2 - 2.7, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const s = shapeOf(Array.from({ length: 48 }, (_, i) => { const t = i / 48 * TAU, r = 3.9 + 1.3 * Math.cos(4 * t); return [r * Math.cos(t), r * Math.sin(t)]; })); for (const [a, b] of [[0, 0], [2.7, 0], [0, 2.7], [-2.7, 0], [0, -2.7]].slice(1)) s.holes.push(ring(1.05, a, b)); mod.add(at(plate(s, 3.4, shell, .35, 2), x * (W / 2 - 6), h / 2 - 3, z * (W / 2 - 6), 0, Math.PI / 4)); }
  mod.add(box(7.6, 1.6, 10, mat('#1f2123', 'rubber', .7), W / 2 - 5, h / 2 - .4, 0, .8), box(1, 3.4, 8.8, M.hole, W / 2 + .02, h / 2 - 3.4, 0)); for (let i = -4; i <= 4; i++) mod.add(box(.5, 1.2, 1.8, M.hole, W / 2 + .02, -2 + (i % 2) * 2.2, i * 3));
  mod.add(at(decal(14, 12, (g, w, d) => { dji(g, w / 2, d * .3, 5.4); text(g, 'O4 AIR UNIT', w / 2, d * .66, 1.75, '#c4c8ca', 600); text(g, 'PRO', w / 2, d * .86, 1.75, '#c4c8ca', 600); }, { res: 40 }), .8, h / 2 - .22, 0, -Math.PI / 2, 0, 0), at(decal(4, 4, (g, w) => text(g, '⌁', w / 2, w / 2, 3.4, '#aeb2b4')), W / 2 - 5.4, h / 2 + .45, 0, -Math.PI / 2), box(1.4, .6, .8, glow('#54e08a', 3), W / 2 - 3.6, -h / 2 + 5, W / 2 - .2));
  // camera: cub teșit, ramă mare rotunjită, lentilă bombată, patru șuruburi negre în lateral
  const cam = G(box(19.4, 19.4, 13, shell, 0, 0, -3.6, 2.4), box(17, 15, 4, M.ink, 0, 0, -10.6, 1)), rim = roundRect(20, 20, 6.4, 0, 0, THREE.Shape); rim.holes.push(ring(8.2)); cam.add(at(slab(rim, 6.4, shell, .9, 3, 20), 0, 0, 3), cylZ(8.4, 8.4, 5, M.hole, 0, 0, 3), lensRings(8, 8.6), lensGlass(7.3, .42, 6.6));
  for (const x of [-1, 1]) for (const y of [-1, 1]) cam.add(at(G(cyl(1.5, 1.5, 3, M.bolt, 0, 0, 0, 14), cyl(2.3, 2.3, 2.6, M.ink, 0, 2.4, 0, 20), cyl(1, 1, .1, M.hole, 0, 3.75, 0, 6)), x * 10.6, y * 7.2, -6.4, 0, 0, -x * Math.PI / 2)); cam.add(at(decal(6, 5, (g, w, d) => { text(g, '1/1.3', w / 2, d * .32, 1.9, '#d5d8da', 600); text(g, 'F2.8', w / 2, d * .72, 1.9, '#d5d8da', 600); }, { res: 60 }), 9.76, -.4, -1.4, 0, Math.PI / 2));
  cam.add(tube([[0, -3, -12], [0, -5, -18], [0, -8, -26], [0, -8.6, -32]], 1.1, M.coax));
  // cele două antene în formă de capsulă
  const ant = G(); for (const s of [-1, 1]) { const cap = G(lathe([[0, 15.4], [4.6, 15.4], [6.2, 14.6], [6.9, 13.2], [6.9, 5], [6.3, 3.2], [4.4, 1.2], [2.2, 0], [1.7, -5], [1.1, -7]], mat('#2c2e30', 'plastic', .6), 40), at(decal(6, 4, (g, w, d) => dji(g, w / 2, d / 2, 3.2, '#5b5f62')), 0, 15.45, 0, -Math.PI / 2)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; cap.add(at(box(1.6, 3, .9, M.hole, 0, 0, 0), Math.sin(a) * 6.75, 13.6, Math.cos(a) * 6.75, 0, a)); } ant.add(at(cap, s * 10, 9, -5, -.75, 0, -s * .5), tube([[s * 5, -4, 22], [s * 5.4, -2, 12], [s * 6, 0, 4], [s * 7.4, 3.6, -.6]], .95, M.coax)); }
  return { cam, mod, ant, front: 9.8 };
}
function o4small(wide) {
  const shell = mat('#232527', 'plastic', .62), mod = G(), pc = mat('#1a1812', 'anod', .5, .1), W = 30, ring4 = mat('#e9dfbd', 'anod', .35, .5), sq = roundRect(W, W, 2.4, 0, 0, THREE.Shape);
  for (const x of [-1, 1]) for (const z of [-1, 1]) sq.holes.push(ring(1.6, x * 12.75, z * 12.75));
  // modulul: placă goală, ecran argintiu cu colț decupat, cip negru, USB-C, conectorul camerei
  mod.add(plate(sq, 1.2, pc, .1), at(pcbTop(W - .5, W - .5, '#0f1011', (q) => { smd(q, 210, 1.4, 1.4, W - 3.4, W - 3.4); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) q.part(13.6 + i * 2, 11 + j * 1.7, 1.6, 1, '#a99a78'); for (const x of [2, W - 2.5]) for (const y of [2, W - 2.5]) { q.hole(x, y, 2.8); } }), 0, 1.23, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) mod.add(at(mesh(new THREE.TorusGeometry(2.1, .5, 8, 28), ring4), x * 12.75, 1.25, z * 12.75, Math.PI / 2));
  const can = shapeOf([[-10.8, 13], [-1.6, 13], [-1.6, 9.4], [1.6, 6.8], [1.6, 1.4], [.4, .4], [-10, .4], [-10.8, 1.4]]); mod.add(at(plate(can, 2, M.tin, .6, 3), 0, 1.2, 0), at(cyl(.5, .5, .1, M.hole, 0, 0, 0, 12), -9.6, 3.22, -1.6));
  mod.add(box(11.6, 1.5, 11.6, M.chip, -6.6, 2, 6.8, .25), at(usbc(), 10.6, 2.9, -4.4, 0, Math.PI / 2), box(6.4, 2, 7, M.ink, 10.6, 2.2, 5.4, .4), box(11, 1.6, 2.6, M.tin, 2.2, 2, 13.2, .3), box(9, .5, 1, M.hole, 2.2, 2.7, 13.4), box(3, 1.4, 5, M.ink, -14.4, 2, -7, .4), at(G(cyl(1.5, 1.5, 1, M.gold), cyl(.5, .5, 1.6, M.gold)), 3.4, 1.8, -12.4), box(1, .7, 1, glow('#54e08a', 3), 7, 1.7, -12.6)); mod.position.y = -2;
  // camera
  const cam = G();
  if (wide) {
    cam.add(box(13.4, 13.4, 9, shell, 0, 0, -4, 1.6), cylZ(7, 7.4, 5, shell, 0, 0, 2.6, 40), lensRings(6.2, 5.6), lensGlass(6, .8, 4.6)); for (const [a, l] of [[0, 1], [Math.PI, 1]]) { const p = new THREE.Shape(); p.absarc(0, 0, 8.2, a + .55, a + Math.PI - .55, false); p.absarc(0, 0, 6.5, a + Math.PI - .55, a + .55, true); cam.add(at(slab(p, 6.4 * l, shell, .4, 2, 16), 0, 0, 2.6)); }
    for (const y of [-1, 1]) for (const x of [-1, 1]) cam.add(box(4, 3.6, 8.4, shell, x * 6.4, y * 6.6, -4.6, .8), cylX(.9, .2, M.gold, x * 8.42, y * 6.6, -5, 12));
  } else {
    const f = new THREE.Shape(); [[-3.2, 5.8], [3.2, 5.8], [5.7, 3.2], [5.7, -3.2], [3.2, -5.8], [-3.2, -5.8], [-5.7, -3.2], [-5.7, 3.2]].forEach(([x, y], i) => f[i ? 'lineTo' : 'moveTo'](x, y)); f.closePath(); f.holes.push(ring(4.3));
    cam.add(box(12.6, 12, 9, shell, 0, 0, -3.6, 1.8), at(slab(f, 3.6, shell, .8, 3, 20), 0, 0, 1), cylZ(4.4, 4.4, 3, M.hole, 0, 0, 1.4), lensRings(4.1, 4.1), lensGlass(3.4, .45, 2.4)); for (const x of [-1, 1]) for (const y of [-1, 1]) cam.add(at(box(4.6, 5, 11.6, shell, 0, 0, 0, 1.4), x * 5.3, y * 6.3, -2.2, 0, 0, x * y * .42), cylX(1, .3, M.hole, x * 7.7, y * 6.1, -3, 12), cylZ(.7, .7, .3, M.hole, x * 4.9, y * 6.6, 3.6, 12)); cam.add(box(12, 11.4, 1.2, mat('#a5552c', 'anod', .4, .5), 0, 0, -8.6, .3), box(6, 5, 2, M.ink, 0, 1, -10, .4));
  }
  const T = tpu('#1f2224', .4); for (const x of [-1, 1]) { const s = roundRect(9, 10, 2.4, 0, 0, THREE.Shape); s.holes.push(ring(1.7)); cam.add(at(slab(s, 1.8, T, .4, 2), x * (wide ? 9.4 : 8.2) + .9, 0, -4, 0, -Math.PI / 2)); } // adaptorul printat 3D pentru cadru de 20 mm
  cam.add(tube([[0, -2, -10], [0, -5, -16], [0, -8, -24]], .9, M.coax));
  const ant = G(tube([[0, -5, 24], [1, -2, 14], [0, 2, 4], [0, 6, -2]], .75, M.coax), at(G(lathe([[.8, -8], [1.2, -2], [2.9, 0], [3.1, 1.4], [3.1, 8], [2.7, 9.6], [1.3, 11], [1.25, 24], [.6, 24.5], [0, 24.5]], M.rubber, 28)), 0, 12, -5, -.45));
  return { cam, mod, ant, front: wide ? 9.6 : 5.2 };
}

/* ================= WALKSNAIL ȘI ANALOG ================= */
/** Cameră FPV de 19 mm: corp cu fața teșită ca o piramidă, inel zimțat, obiectiv, placă bej în spate. */
function microcam(sz, col, brand = '', hood = 0) {
  const k = 19 / 19, m = mat(col, 'anod', .42, .35), g = G(), w = 18.6 * (sz === 14 ? .78 : 1), W = 18.6, pr = new THREE.CylinderGeometry(6.2, w / 2 * Math.SQRT2, 7, 4, 1); pr.rotateY(Math.PI / 4); pr.rotateX(Math.PI / 2);
  g.add(box(w, w, 7, m, 0, 0, -5, 1.4), mesh(pr, m, 0, 0, 1.8), cylZ(7.2, 7.2, 2.6, M.ink, 0, 0, 4.4, 40), cylZ(6.4, 6.4, 5, M.ink, 0, 0, 7.4, 40), cylZ(8, 7.4, 4.2, M.black, 0, 0, 11, 44), lensRings(6.9, 12.8), lensGlass(5.8, .5, 11.2)); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; g.add(at(box(.8, .7, 2.2, M.black), Math.cos(a) * 7.3, Math.sin(a) * 7.3, 4.4, 0, 0, a)); }
  for (const s of [-1, 1]) g.add(cylX(1.9, 1.4, M.gold, s * (w / 2 + .2), 0, -3.6, 20), cylX(1, 1.8, M.hole, s * (w / 2 + .2), 0, -3.6, 14)); g.add(box(w - .4, w - .4, 1.2, mat('#c9b487', 'anod', .5), 0, 0, -9, .2), box(w - 1, w - 1, 2, M.ink, 0, 0, -10.4, .4), box(8, 4, 3, M.jst, 0, w / 2 - 4, -12, .3));
  if (brand) g.add(at(decal(12, 3, (q, a, h) => text(q, brand, a / 2, h / 2, 2.2, '#dcdfe1', 700, 'center', 'italic'), { res: 50 }), 0, w / 2 + .06, -5, -Math.PI / 2)); if (sz === 14) for (const s of [-1, 1]) g.add(box((W - w) / 2, 9, 6, tpu('#1f2224'), s * (W / 2 - (W - w) / 4 + .6), 0, -3.6, .8)); if (hood) g.add(box(15.6, 15.6, 6, mat('#0c0d0f', null, .12, .2, { coat: 1 }), 0, 0, 12, 2), box(2, 5, .4, mat('#d9b81e', 'plastic', .5), 9.5, 0, -4));
  g.add(tube([[0, -3, -11], [0, -5, -17], [0, -8, -26]], 1.2, M.coax)); return g;
}
const wsAnt = (n) => { const g = G(); for (const s of n > 1 ? [-1, 1] : [0]) { const top = G(lathe([[0, 9.4], [5.6, 9.4], [6.4, 8.6], [6.4, 1.2], [5.4, 0], [1.6, 0]], M.black, 32), at(decal(7, 7, (q, w) => { q.strokeStyle = '#eceeef'; q.lineWidth = 1; q.beginPath(); q.moveTo(1.4, 1.6); q.lineTo(5.6, 5.4); q.lineTo(5.6, 1.6); q.lineTo(1.4, 5.4); q.closePath(); q.stroke(); }), 0, 9.46, 0, -Math.PI / 2), cyl(1.7, 1.7, 22, M.rubber, 0, -11, 0, 16)); g.add(at(top, s * 9, 27, -10, -.45, 0, -s * .38), tube([[s * 3, -4, 20], [s * 4, -2, 10], [s * 4.6, 0, 2], [s * 5, 6, -1]], .8, M.coax)); } return g; };
const radiator = (w, d, h, m, n = 9) => G(box(w, h * .7, d, m, 0, 0, 0, 1), Array.from({ length: n }, (_, i) => box(w - 5, h * .3, d / n * .5, m, 0, h * .46, (i - (n - 1) / 2) * d / n * .94, .2)));
function walksnail(p) {
  const m = mat('#232528', 'anod', .5, .4), mod = G(), k = 10, big = p.look === 'gt', moon = p.look === 'moon', w = big ? 33 : 30, h = big ? 16 : moon ? 13 : 8.4;
  mod.add(radiator(w, w, h, m, big ? 6 : 11)); for (const x of [-1, 1]) for (const z of [-1, 1]) mod.add(at(G(cyl(2.8, 2.8, h * .8, m, 0, 0, 0, 20), screw(1.5, M.bolt, 0, h * .4, 0)), x * (w / 2 - 2.4), 0, z * (w / 2 - 2.4)));
  if (big) { mod.add(cyl(11, 11, .6, M.hole, 0, h * .62, 0, 40)); for (let i = 0; i < 7; i++) mod.add(at(box(8, .8, 3, M.ink, 0, 0, 0, .3), Math.cos(i / 7 * TAU) * 6, h * .63, Math.sin(i / 7 * TAU) * 6, .3, -i / 7 * TAU)); mod.add(cyl(3.4, 3.4, 1.4, M.ink, 0, h * .64, 0, 24)); for (let i = 0; i < 4; i++) mod.add(at(box(27, 1.2, 1.4, m), 0, h * .7, 0, 0, i * Math.PI / 4)); }
  mod.add(box(1, 3.2, 9, M.hole, w / 2 + .1, -1, 0), box(.6, 1.4, 6, M.tin, w / 2 + .3, -h * .3, -9), box(1.2, .8, 1.2, glow('#4fd36e', 3), -w / 2 + 4, h * .3, w / 2 + .1), at(decal(16, 4, (q, a, b) => text(q, 'WALKSNAIL', a / 2, b / 2, 2.6, '#c9ccce', 800)), 0, -h * .05, w / 2 + .1));
  return { cam: p.nocam ? null : microcam(19, '#26282b', 'AVATAR', moon), mod, ant: wsAnt(p.look === 'pro' || p.look === 'mini' ? 1 : 2), front: 12 };
}
function vtx(p) {
  const L = { vtx_hg: [22, 33, 5.4, '#17181a', 'HGLRC'], vtx_mat: [36, 36, 6.4, '#1b1c1f', 'MATEN'], vtx_smu: [30, 30, 7.4, '#1e8fdc', 'AXIS'], vtx_red: [30, 36, 13, '#1c1d1f', 'RED GIANT'] }[p.id], [w, d, h, c, t] = L, m = mat(c, 'anod', .4, .7), g = G();
  if (p.look === 'slim') { const s = shapeOf([[-w / 2 + 4, d / 2], [w / 2 - 4, d / 2], [w / 2, d / 2 - 4], [w / 2, -d / 2 + 4], [w / 2 - 4, -d / 2], [-w / 2 + 4, -d / 2], [-w / 2, -d / 2 + 4], [-w / 2, d / 2 - 4]]); g.add(at(plate(s, h, mat(c, 'fabric', .8), .5, 2), 0, -h / 2, 0), box(9, .4, 4, M.white, -4, h / 2, d / 2 - 5)); }
  else if (p.look === 'sq20') { g.add(box(w, h * .7, d, m, 0, 0, 0, 1.6)); for (const s of [-1, 1]) for (const u of [-1, 1]) for (let i = 0; i < 3; i++) g.add(box(w * .4 - i * 3, h * .3, 1.4, m, s * (w * .25 + i * .8), h * .42, u * (3 + i * 3.6), .3), box(1.4, h * .3, d * .3 - i * 2, m, s * (3 + i * 3.6), h * .42, u * (d * .3 + i), .3)); }
  else if (p.look === 'fan') { g.add(box(w, h * .3, d, m, 0, -h * .3, 0, 1), box(w, 1, d, mat('#c2222a', 'plastic', .5), 0, -h * .1, 0), box(w, h * .5, d, m, 0, h * .18, 0, 1.4), cyl(10.6, 10.6, .4, M.hole, 0, h * .44, 0, 40)); for (let i = 0; i < 9; i++) g.add(at(box(8, .6, 2.6, M.ink, 0, 0, 0, .2), Math.cos(i / 9 * TAU) * 5.6, h * .45, Math.sin(i / 9 * TAU) * 5.6, .3, -i / 9 * TAU)); for (const a of [.5, 2.6, 4.7]) g.add(at(box(11, 1, 1.4, m), Math.cos(a) * 5.4, h * .48, Math.sin(a) * 5.4, 0, -a)); }
  else g.add(radiator(w - 4, d - 4, h, m, 11), box(15, .5, 7, M.white, 6, h * .64, 8));
  if (p.look !== 'slim') for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(G(cyl(2.6, 2.6, h * .8, m, 0, 0, 0, 18), cyl(1.2, 1.2, h * 1.1, M.bolt, 0, 0, 0, 12)), x * (w / 2 - 2.4), 0, z * (d / 2 - 2.4)));
  g.add(at(decal(16, 5, (q, a, b) => text(q, t, a / 2, b / 2, t.length > 6 ? 2.6 : 3.8, p.look === 'sq30' ? '#1b1c1e' : '#eceeef', 800, 'center', 'italic')), p.look === 'sq30' ? 6 : 0, h * (p.look === 'sq30' ? .68 : .6) + .3, p.look === 'fan' ? 14 : p.look === 'sq30' ? 8 : 0, -Math.PI / 2), at(cylZ(2, 2, 5, M.gold, 0, 0, 0, 18), w * .2, 0, -d / 2 - 2), box(1, .7, 1, glow('#ff4a3a', 3), -w / 2 + 3, 0, d / 2 + .1), at(jst(5), -w * .18, -h * .3, d / 2 - 2)); return { mod: g };
}
function antenna(p) {
  const c = mat(p.col, 'plastic', .4, 0, { sss: .3 }), g = G(), H = { pagoda: 34, lolli: 40, cherry: 34, stubby: 6 }[p.look], sma = G(cyl(3.6, 3.6, 7, M.gold, 0, 3.4, 0, 6), cyl(3.1, 3.1, 4, M.gold, 0, -1.6, 0, 24));
  if (p.look === 'stubby') g.add(lathe([[0, 30], [6.6, 30], [8, 28.6], [8, 21], [7, 19.6], [7, 6], [5.6, 5], [0, 5]], c, 40), at(decal(10, 5, (q, w, h) => text(q, 'TRUERC', w / 2, h / 2, 2.6, '#fff', 800), { r: 7.05 }), 0, 12, 0));
  else { g.add(cyl(1.7, 1.7, H - 6, M.rubber, 0, H / 2 + 3, 0, 18)); if (p.look === 'pagoda') g.add(at(lathe([[0, 0], [4, .6], [11, 6], [12.6, 10], [12.4, 11.6], [0, 11.6]], c, 48), 0, H, 0)); else { const r = p.look === 'cherry' ? 8 : 6.6, h = p.look === 'cherry' ? 13 : 14; g.add(at(lathe([[0, 0], [r - 1, 0], [r, 1], [r, h - 1.4], [r - 1.2, h], [0, h]], c, 40), 0, H, 0)); if (p.look === 'cherry') { for (let i = 0; i < 3; i++) g.add(at(cyl(3, 3, 2.4, c, 0, 0, 0, 18), Math.cos(i * TAU / 3) * 4, 16, Math.sin(i * TAU / 3) * 4)); g.add(cyl(r + .1, r + .1, 1.4, M.silver, 0, H + 6, 0, 40)); } } g.add(at(decal(8, 8, (q, w) => text(q, p.look === 'cherry' ? 'RUSH' : 'X', w / 2, w / 2, p.look === 'cherry' ? 2.6 : 6, '#f1f2f3', 800)), 0, H + (p.look === 'pagoda' ? 11.7 : p.look === 'cherry' ? 13.1 : 14.1), 0, -Math.PI / 2)); }
  g.add(sma); return g;
}
/* ================= RECEPTOR ELRS ================= */
function rx(p) {
  const [l, w] = p.size, blue = /fly|mat|gem/.test(p.id), base = blue ? '#16407f' : '#121316', g = G(box(w, 1, l, mat(base, 'anod', .5), 0, 0, 0, .15), at(pcbTop(w - .2, l - .2, base, (q) => { smd(q, 34, .8, .8, w - 2, l - 2); for (let i = 0; i < 4; i++) q.pad(w * (.12 + i * .22), l - 1.9, w * .12, 1.6); }), 0, .52, 0), at(qfp(Math.min(5, w * .5), ''), 0, .4, -l * .05), box(2.2, .9, 1.7, M.tin, w * .24, 1, l * .22, .2), box(.8, .6, .8, glow('#39c5ff', 3), -w * .32, .9, l * .2));
  if (p.id === 'rx_gem') g.add(at(decal(w * .9, l * .56, (q, a, b) => { q.fillStyle = '#1e3f9c'; q.fillRect(0, 0, a, b); q.fillStyle = '#1aa6b4'; q.beginPath(); q.moveTo(a, 0); q.lineTo(a, b); q.lineTo(a * .3, b); q.fill(); q.fillStyle = '#f2f4f5'; q.fillRect(a * .16, b * .3, a * .68, b * .4); text(q, '900M / 2.4G', a / 2, b / 2, a * .1, '#15171a', 800); }, { solid: 1 }), 0, 2.2, -l * .04, -Math.PI / 2), box(w * .9, 1.2, l * .56, M.tin, 0, 1.5, -l * .04, .2));
  if (p.id === 'rx_flat') g.add(box(w * .8, 1.4, l * .3, mat('#c2252c', 'ceramic', .4), 0, 1.1, -l * .3, .2));
  else for (const s of p.two ? [-1, 1] : [0]) { const x = s * w * .26, tz = -l / 2 - 34 - (s > 0 ? 6 : 0); g.add(cyl(1.1, 1.1, 1.2, M.gold, x, 1, -l / 2 + 1.6, 14), tube([[x, 1.6, -l / 2 + 1.6], [x + s * 2, 3, -l / 2 - 8], [x + s * 5, 3, tz + 10], [x + s * 6, 3, tz]], .6, M.coax, 24)); const tx = x + s * 6; g.add(at(box(4.4, 3, 5, M.rubber, 0, 0, 0, 1), tx, 3, tz)); for (const u of [-1, 1]) g.add(cylX(.7, 13, M.rubber, tx + u * 8, 3, tz - .6, 10), at(box(5, 2.2, 2.6, M.rubber, 0, 0, 0, 1), tx + u * 15, 3, tz - .6)); }
  return g;
}
/* ================= CAMERA DE ACȚIUNE, cu suport TPU ================= */
function act(p) {
  const g = G(), T = tpu('#1f2124', .3), c = mat('#24262a', 'rubber', .72, 0), scr = (w, h) => decal(w, h, (q, W, H) => { const s = q.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#1b2733'); s.addColorStop(1, '#0d141b'); q.fillStyle = s; q.fillRect(0, 0, W, H); q.fillStyle = '#e8433a'; q.beginPath(); q.arc(W * .14, H * .17, H * .05, 0, TAU); q.fill(); text(q, '4K 60', W * .5, H * .5, H * .22, '#f1f4f6', 800); text(q, 'REC', W * .34, H * .17, H * .12, '#f1f4f6', 700); q.strokeStyle = '#5d6b77'; q.lineWidth = .3; q.strokeRect(W * .06, H * .74, W * .88, H * .14); }, { solid: 1, glow: 1.2, res: 24 });
  const lens = (r, z, x = 0, y = 0, acc) => at(G(cylZ(r, r + .6, 5, M.ink, 0, 0, 0, 52), mesh(new THREE.TorusGeometry(r - 1, .5, 8, 56), acc ? mat(acc, 'anod', .3, .6) : M.silver, 0, 0, 2.6), cylZ(r * .82, r * .82, .4, M.black, 0, 0, 2.7, 44), lensRings(r * .62, 3), lensGlass(r * .55, .42, 2.2)), x, y, z);
  const [w, h, d] = p.size, y = h / 2 + 7; g.add(box(24, 3, 34, T, 0, 1.5, 0, 1), box(p.look === 'nano' ? 34 : w * .7, 7, d + 5, T, 0, 5, 0, 1.6));
  const cam = at(G(), 0, y, 0, -.34); g.add(cam);
  if (p.look === 'osmo') { cam.add(box(w, h, d - 6, c, 0, 0, 0, 5), at(decal(26, 28, () => {}), 0, 0, 0)); cam.children.pop(); const acc = { ac_a4: '#b99f52', ac_a5: '#c2252c', ac_a6: '#8d9296' }[p.id]; cam.add(lens(16, d / 2 - 2, 15, 5, acc), box(31, 32, 1, M.black, -16, 3, d / 2 - 3.2, 1), at(scr(27, 27), -16, 3, d / 2 - 2.6), box(12, 2, 7, mat('#c2252c', 'plastic', .5), -20, h / 2, 0, .8), box(9, 2, 6, M.ink, 4, h / 2, 0, .8), at(decal(24, 5, (q, a, b) => text(q, p.id === 'ac_a4' ? 'ACTION 4' : p.id === 'ac_a5' ? 'ACTION 5' : 'ACTION 6', a / 2, b / 2, 4.2, '#cfd3d6', 800, 'center', 'italic')), 16, -h / 2 + 4.6, d / 2 - 2.9)); }
  else if (p.look === 'ace') { cam.add(box(w, h, d - 8, c, 0, 0, 0, 5), at(plate(roundRect(38, 38, 5, 0, 0, THREE.Shape), 6, M.ink, 1.4, 3), 14, 4, d / 2 - 7, Math.PI / 2), lens(13, d / 2, 14, 4), box(22, 26, 1, M.black, -19, 4, d / 2 - 3.6, 1), at(scr(19, 19), -19, 4, d / 2 - 3), box(12, 2, 7, mat('#c9362b', 'plastic', .5), -20, h / 2, 0, .8)); cam.add(at(decal(20, 5, (q, a, b) => text(q, 'Insta360', a / 2, b / 2, 3.8, '#dfe2e4', 800)), -17, -h / 2 + 5, d / 2 - 3.8)); }
  else if (p.look === 'nano') { cam.add(box(w, h, d - 8, c, 0, 0, 0, 7), lens(12, d / 2 - 2, 13, 0), at(decal(14, 9, (q, a, b) => dji(q, a / 2, b / 2, 7.4)), -13, 0, d / 2 - 3.8), box(1.4, 6, .8, glow('#4fd36e', 3), -25, 0, d / 2 - 4)); }
  else { cam.add(box(w, h, d - 4, mat('#1c1d20', 'plastic', .5), 0, 0, 0, 12), cylZ(20, 20, 2, M.black, 0, 0, d / 2 - 2, 56), lens(12, d / 2 - .4, 0, 0), at(decal(20, 4, (q, a, b) => text(q, 'Insta360', a / 2, b / 2, 3.2, '#dfe2e4', 800)), 0, -h / 2 + 5, d / 2 - 1.8)); }
  if (p.look !== 'nano') g.add(box(4, h * .5, d - 2, T, -w * .35 + 1, 7 + h * .2, 0, 1), box(4, h * .5, d - 2, T, w * .35 - 1, 7 + h * .2, 0, 1)); return g;
}

/* ================= FILTRU, GPS, BUZZER ================= */
function filter(f) {
  const m = mat({ nd_cb: '#1c3448', nd_wide: '#1b1c1e' }[f.id] || '#17181a', 'anod', .38, .7), s = roundRect(20.4, 27, 5.4, 0, 0, THREE.Shape), win = new THREE.Shape(), tint = { nd_ge: '#20242a', nd_if: '#15171b', nd_cb: '#8b2f9c', uv_if: '#b9d3dc', nd_wide: '#5b2f9a' }[f.id], P = [[-7.6, 7], [-5, 8.2], [5, 8.2], [7.6, 7], [8.3, 5], [8.3, -5], [7.6, -7], [5, -8.2], [-5, -8.2], [-7.6, -7], [-8.3, -5], [-8.3, 5]];
  s.holes.push(poly(P)); for (const y of [-1, 1]) s.holes.push(poly([[-5, y * 10], [0, y * 9.3], [5, y * 10], [4, y * 11.4], [-4, y * 11.4]])); P.forEach(([x, y], i) => win[i ? 'lineTo' : 'moveTo'](x, y));
  return G(at(slab(s, 2, m, .5, 2, 14), 0, 0, -1), at(slab(win, .7, mat(tint, null, .05, .25, { coat: 1, transparent: true, opacity: f.id === 'uv_if' ? .28 : .82, rim: 2 }), .1), 0, 0, -.3), at(decal(8, 1.6, (g, w, h) => text(g, f.id === 'uv_if' ? 'UV' : 'ND8', w / 2, h / 2, 1.4, '#cfd3d6', 700), { res: 60 }), 0, -12.4, 1.04));
}
function gps(p) {
  const [w, d, h] = p.size, L = { gps: ['#0d0e10', 'GPS'], gps_m100: ['#e4e2dc', ''], gps_pro: ['#0c0d0f', 'M100-PRO'], gps_ws: ['#e6e4de', 'W'], gps_bl: ['#1d1f22', 'M10 V2'] }[p.id], a = Math.min(w, d) * .94, cer = mat(p.id === 'gps_pro' ? '#8d8a92' : '#6d3a24', 'ceramic', .5), hc = Math.max(2.2, h - 2.4);
  const g = G(box(w, 1.2, d, mat('#101113', 'anod', .5), 0, .6, 0, .2), box(a, hc, a, cer, 0, 1.2 + hc / 2, 0, .5), at(decal(a * .84, a * .84, (c, s) => { c.fillStyle = L[0]; c.fillRect(0, 0, s, s); if (p.id === 'gps') { text(c, 'GPS', s / 2, s * .24, s * .15, '#e8eaec'); const q = c.createLinearGradient(0, s * .35, s, s); q.addColorStop(0, '#e0762b'); q.addColorStop(1, '#2f6fc4'); c.fillStyle = q; c.fillRect(s * .3, s * .38, s * .12, s * .46); c.fillRect(s * .3, s * .55, s * .4, s * .1); c.fillRect(s * .58, s * .38, s * .12, s * .46); } else if (L[1]) text(c, L[1], s / 2, s * .6, s * (L[1].length > 2 ? .17 : .4), L[0] < '#5' ? '#f1f2f3' : '#1b1c1e', 800); c.strokeStyle = L[0] < '#5' ? '#dfe2e4' : '#b9b7b0'; c.lineWidth = s * .02; c.strokeRect(s * .05, s * .05, s * .9, s * .9); }, { solid: 1, rough: .4, metal: .3, res: 40 }), 0, 1.24 + hc, 0, -Math.PI / 2), box(1, .7, .7, glow('#3aa0ff', 3), w / 2 - 1, 1.4, d / 2 - .5));
  if (L[0] > '#5') g.add(cyl(.8, 1.1, .5, M.tin, .6, 1.5 + hc, .4, 18)); ['#b5201b', '#1a1b1d', '#d9b12a', '#d9dcdd'].forEach((c, i) => g.add(tube([[(i - 1.5) * 1.3, .8, d / 2 - 1], [(i - 1.5) * 1.3, 1.4, d / 2 + 3], [(i - 1.5) * 1.1, 0, d / 2 + 8]], .42, mat(c, 'rubber', .5, 0, { sss: .5 }), 10))); return g;
}
function buzzer(p) {
  const [l, w, h] = p.size, cap = (r, y, q = 7) => G(lathe([[r, 0], [r, q - .8], [r - .7, q], [r * .3, q], [r * .3, q - .4], [0, q - .4]], M.ink, 36), at(box(r * .9, 1.4, 2.4, M.hole), 0, q * .62, r - .8));
  if (p.id === 'buz_5v') return G(cap(4.5, 0, 4.5), tube([[1.4, 1, 0], [6, 2, 2], [14, 4, 0], [20, 2, -5]], .7, M.wireR), tube([[-1, 1, 0], [6, 1, 4], [15, 3, 2], [20, 1, -3]], .7, M.wireK), at(box(5, 2.6, 6, mat('#b5201b', 'plastic', .5, 0, { sss: .5 }), 0, 0, 0, .5), 22, 1.6, -6));
  const redPcb = p.id === 'buz_v2' || p.id === 'buz_mini', film = mat('#cfd6d6', 'wrap', .18, 0, { transparent: true, opacity: .3, sss: 1.4, rim: 1.8 }), g = G(box(l * .94, h * .3, w * .9, mat('#c3c6c8', 'wrap', .4, .7), 0, h * .16, 0, 1), box(l * .22, h * .31, w * .92, mat('#d59a1c', 'wrap', .4, 0, { sss: .6 }), l * .34, h * .16, 0, 1), box(l * .94, 1, w * .9, mat(redPcb ? '#8f1518' : '#141517', 'anod', .5), 0, h * .37, 0, .2), at(cap(w * .42, 0, h * .56), -l * .2, h * .4, 0), at(jst(3), l * .34, h * .4, w * .2, 0, Math.PI / 2), box(2.4, 1.2, 2.4, M.tin, l * .16, h * .46, -w * .3, .2), box(1.4, 1, 1.4, glow('#fff1c0', 3.4), l * .18, h * .46, w * .25));
  if (p.id !== 'buz_mini') g.add(box(l, h * .72, w, film, 0, h * .37, 0, 2)); return g;
}

/* ================= BATERII ================= */
const LOGO = { Ovonic: 'OVONIC', Coddar: 'CODDAR', GPR: 'GPR', Bonka: 'BONKA', Dogcom: 'DOGCOM', CNHL: 'CNHL', GNB: 'GNB', Tattu: 'R-LINE' };
function battery(b, strap = true) {
  const [L, W, H] = b.size, [c1, c2] = b.col.split('|'), lum = (c) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 3 + (n >> 8 & 255) * 6 + (n & 255)) / 10; }, on = lum(c1) > 120 ? '#15171a' : '#f4f5f6', on2 = lum(c2) > 120 ? '#15171a' : '#f4f5f6', name = LOGO[b.name.split(' ')[0]] || 'LIPO', g = G(), n = maps('wrap').normalMap.clone(); n.repeat.set(1.2, .7);
  const face = (h) => { const t = canvasTexture(768, Math.round(768 * h / L), (q, cw, ch) => {
    q.scale(cw / L, cw / L); q.fillStyle = c1; q.fillRect(0, 0, L, h); q.fillStyle = c2; q.beginPath(); q.moveTo(L * .84, 0); q.lineTo(L, 0); q.lineTo(L, h); q.lineTo(L * .76, h); q.fill(); q.fillRect(0, h * .94, L, h * .06);
    q.globalAlpha = .16; q.fillStyle = on; for (let i = 0; i < 9; i++) q.fillRect(L * (.02 + i * .02), h * .1, .5, h * .8); q.globalAlpha = 1; q.textBaseline = 'middle'; const m = L / 2;
    text(q, name, m, h * .2, Math.min(h * .19, 34 / name.length * 1.5), on, 800, 'center', 'italic'); text(q, String(b.mah), m, h * .45, h * .35, on, 800); text(q, `mAh   ${b.c}C`, m, h * .67, h * .14, on, 700); text(q, `${b.s}S1P   ${b.s === 4 ? '14,8' : '22,2'} V`, m, h * .85, h * .12, on, 700); text(q, `${b.c}C`, L * .91, h * .5, h * .2, on2, 800); text(q, `${b.s}S`, L * .07, h * .5, h * .2, on, 800);
    q.strokeStyle = 'rgba(0,0,0,.16)'; q.lineWidth = .25; for (let i = 1; i < b.s; i++) { q.beginPath(); q.moveTo(0, h * i / b.s); q.lineTo(L, h * i / b.s); q.stroke(); } }); return finish(new THREE.MeshPhysicalMaterial({ map: t, roughness: .42, clearcoat: .5, clearcoatRoughness: .3, normalMap: n, normalScale: new THREE.Vector2(.35, .35) })); };
  const S = face(H), T = face(W), end = mat(c1, 'wrap', .5), r = 2.2;
  g.add(box(W, H, L, end, 0, H / 2, 0, r)); for (const s of [-1, 1]) g.add(at(mesh(new THREE.PlaneGeometry(L - 2 * r, H - 2 * r), S), s * (W / 2 + .05), H / 2, 0, 0, s * Math.PI / 2), at(mesh(new THREE.PlaneGeometry(L - 2 * r, W - 2 * r), T), 0, s > 0 ? H + .05 : -.05, 0, -s * Math.PI / 2, 0, Math.PI / 2));
  for (let i = 1; i < b.s; i++) for (const s of [-1, 1]) g.add(box(W - 4, .35, .3, M.hole, 0, H * i / b.s, s * L / 2)); const z = -L / 2;
  g.add(tube([[-7, H * .72, z + 1], [-8, H * .86, z - 10], [-4.2, H * .5, z - 22], [-4.2, H * .3, z - 30]], 2.1, M.wireK), tube([[7, H * .72, z + 1], [8, H * .86, z - 10], [3, H * .5, z - 22], [3, H * .3, z - 30]], 2.1, M.wireR), at(b.mufa === 'XT30' ? xt30() : xt60(), 0, H * .3, z - 29, 0, Math.PI, 0));
  ['#1a1b1d', '#c62f2a', '#d9dcdd', '#d9b12a', '#2f6fd0', '#3f9a3f', '#b5201b'].slice(0, b.s + 1).forEach((c, i) => g.add(tube([[W * .26 + i, H * .82, z + 1], [W * .3 + i, H + 3, z - 6], [W * .4 + i * .5, H + 1, z - 13], [W * .44, H * .62 + i * 1.6, z - 18]], .5, mat(c, 'rubber', .5, 0, { sss: .5 }), 14))); g.add(at(jst(b.s + 1), W * .44, H * .62 + 5, z - 19, Math.PI / 2, 0, Math.PI / 2));
  const sz = Math.min(26, L * .3); if (strap) g.add(box(W + 2.6, H + 2.4, 17, M.nylon, 0, H / 2, sz, 1.6), box(W * .5, 1.4, 15, mat('#2a2c2f', 'rubber', .8), 0, H + 1.4, sz, .5)); return g;
}

/* ================= LA SOL ================= */
const paddle = (m, h = 62) => G(slab(roundRect(17, h, 5, 0, h / 2, THREE.Shape), 8, m, 2.4, 4), cylX(5.4, 15, M.ink, 0, 1, 4, 24));
function goggles(p) {
  if (p.look) return GOG[p.look](p); const g = G();
  if (p.id === 'n3') {
    const body = mat('#303236', 'plastic', .62), vis = mat('#74777b', 'anod', .3, .55, { coat: .6, bump: .5 });
    g.add(at(blob(172, 92, 92, 3, body, (q) => { q.z -= (q.x / 86) ** 2 * 16; if (q.y < 0) q.x *= 1 + q.y * .0016; }), 0, 48, -8));
    // vizorul: coajă lucioasă curbată, tăiată la nas
    g.add(at(blob(168, 76, 44, 4.2, vis, (q) => { q.z -= (q.x / 84) ** 2 * 20; q.z += Math.max(0, .5 - Math.abs(q.x) / 60) * 7 * (q.y > -30 ? 1 : 0); if (q.y < 0) { const k = Math.max(0, 1 - Math.abs(q.x) / 24) * Math.min(1, -q.y / 14); q.z -= k * 26; q.x *= 1 + q.y * .0022; } }, 110, 60), 0, 50, 26));
    const nose = shapeOf([[-17, -34], [17, -34], [8, -2], [-8, -2]]); g.add(at(slab(nose, 30, body, 2.5, 3), 0, 48, 12), at(slab(shapeOf([[-8, -30], [8, -30], [3.6, -6], [-3.6, -6]]), 5, M.ink, 1, 2), 0, 48, 39.4));
    g.add(at(blob(46, 14, 40, 4, body), 0, 92, 6), at(decal(16, 8, (c, w, h) => dji(c, w / 2, h / 2, 6, '#0f1012')), 0, 99.2, 10, -Math.PI / 2), at(blob(158, 84, 26, 3.4, M.foam, (q) => { q.z -= (q.x / 80) ** 2 * 14; }), 0, 50, -52));
    for (const s of [-1, 1]) g.add(at(paddle(M.ink), s * 72, 82, -6, -.08, 0, -s * .52), box(6, 30, 22, M.ink, s * 84, 48, -18, 2.5), cylX(5, 5, M.silver, s * 88, 58, -8, 24)); g.add(cyl(3, 3, 3, M.ink, -58, 91, 14), cyl(3, 3, 3, M.ink, -48, 93, 16));
  } else {
    const grey = mat('#77797c', 'plastic', .56), darkS = mat('#2b2d30', 'plastic', .55);
    g.add(at(blob(170, 76, 80, 3, grey, (q) => { q.z -= (q.x / 85) ** 2 * 18; if (q.y < 0) { q.x *= 1 + q.y * .003; q.z += q.y * .12; } if (q.y > 0) q.z -= Math.max(0, 1 - Math.abs(q.x) / 40) * -4; }), 0, 46, -4), at(blob(158, 42, 72, 3.2, darkS, (q) => { q.z -= (q.x / 80) ** 2 * 16; }), 0, 27, 2.6));
    g.add(at(slab(shapeOf([[-8, -26], [8, -26], [6, 18], [-6, 18]]), 12, darkS, 2.4, 3), 0, 46, 32), at(decal(12, 6, (c, w, h) => dji(c, w / 2, h / 2, 4.6, '#55585b')), 0, 74, 33.5, -.55));
    for (const s of [-1, 1]) {
      g.add(at(G(cylZ(8, 9, 6, darkS, 0, 0, 0, 36), cylZ(5.4, 5.4, 1.6, M.silver, 0, 0, 3.4, 32), at(lensGlass(4.2, .5, 0), 0, 0, 4)), s * 30, 47, 34, -.05, s * .2), at(slab(shapeOf([[-20, -8], [18, -11], [21, 7], [-12, 10]].map(([x, y]) => [x * s, y]).sort(() => 0)), 7, M.black, 2, 3), s * 55, 31, 22, 0, s * .52), at(box(26, 2.4, 3, M.hole, 0, 0, 0, 1), s * 53, 33, 31.4, 0, s * .52));
      g.add(at(G(cyl(7, 7, 11, M.ink, 0, 0, 0, 12), cyl(5, 5, 4, darkS, 0, 7, 0, 20)), s * 32, 3, 12), at(screw(2, M.ink), s * 66, 60, 21, Math.PI / 2, 0, 0), at(paddle(s < 0 ? M.ink : darkS), s * 70, 74, 0, -.05, 0, -s * .62), tube([[s * 62, 84, -26], [s * 60, 104, -22], [s * 40, 110, -10]], 4, M.nylon));
    }
    g.add(at(blob(104, 34, 28, 3.2, grey, (q) => { q.z -= (q.x / 52) ** 2 * 9; }), 0, 108, -2), at(blob(98, 30, 20, 3, M.foam, (q) => { q.z -= (q.x / 52) ** 2 * 9; }), 0, 107, -14), at(blob(150, 74, 24, 3.4, M.foam, (q) => { q.z -= (q.x / 76) ** 2 * 14; }), 0, 46, -44), box(36, 8, 14, darkS, 0, 87, -2, 3));
  }
  const strap = []; for (let i = 0; i <= 16; i++) { const a = -.12 + i / 16 * (Math.PI + .24); strap.push([Math.cos(a) * 84, 50, -34 - Math.sin(a) * 58]); } for (const y of [-7, 0, 7]) g.add(tube(strap.map(([x, , z]) => [x, 50 + y, z]), 4, M.nylon, 48)); g.add(at(blob(70, 40, 18, 3.6, mat(p.id === 'n3' ? '#303236' : '#8b8e91', 'plastic', .6)), 0, 50, -94)); return g;
}
function radio(p) {
  if (p.look) return radioElrs(p);
  const c = mat('#8a8c8e', 'plastic', .56), g = G(), out = new THREE.SplineCurve([[-62, 40], [0, 44], [62, 40], [78, 30], [84, 0], [90, -44], [82, -62], [62, -58], [50, -34], [34, -22], [0, -20], [-34, -22], [-50, -34], [-62, -58], [-82, -62], [-90, -44], [-84, 0], [-78, 30], [-62, 40]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(120), s = new THREE.Shape(out);
  g.add(plate(s, 38, c, 9, 6, 4)); const y = 38.2;
  for (const x of [-49, 49]) { const w = roundRect(18, 18, 3, 0, 0, THREE.Shape); g.add(at(lathe([[21, -2], [21.6, .6], [20.6, 1.9], [18.8, 1.9], [17.6, .4], [17.4, -1]], mat('#b9bbbd', 'anod', .4, .35), 56), x, y, -8), cyl(17.6, 17.6, .6, mat('#1c1d1f', 'plastic', .5), x, y + .2, -8, 48), at(plate(w, 2.4, M.black, .8, 2), x, y + .3, -8), box(30, .8, 6, M.hole, x, y + .5, -8), cyl(5.6, 6.6, 1.4, M.ink, x, y + 3, -8, 32), lathe([[0, 0], [2.3, 0], [2.3, 9], [3.6, 11], [5.4, 12], [5.6, 14.4], [4.6, 15.6], [0, 15.2]], M.silver, 28).translateX(x).translateY(y).translateZ(-8)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.add(box(1, .8, 2.2, M.tin, x + Math.sin(a) * 3.4, y + 15.4, -8 + Math.cos(a) * 3.4)); } }
  const btn = (x, m, t) => G(lathe([[6.6, 0], [6.8, .8], [5.6, 1], [5.2, .2]], M.silver, 36), cyl(5.1, 5.1, 1.4, m, 0, .4, 0, 32), t && at(decal(6, 6, (q, w) => text(q, t, w / 2, w / 2, 3.6, '#3a3c3e', 700)), 0, 1.14, 0, -Math.PI / 2)).translateX(x).translateY(y).translateZ(12);
  g.add(btn(-19, c, 'C1'), btn(19, c, '⏻'), at(plate(roundRect(14, 8, 4, 0, 0, THREE.Shape), 1.4, M.silver, .4, 2), 0, y - .4, 12), box(5, 4, 6, M.black, 0, y + 1, 12, 1.4), at(decal(20, 10, (q, w, h) => dji(q, w / 2, h / 2, 9, '#f2f3f4'), { rough: .3 }), 0, y + .1, -14, -Math.PI / 2)); for (let i = 0; i < 4; i++) g.add(cyl(.8, .8, .5, i < 3 ? glow('#e9f6ff', 3) : M.ink, (i - 1.5) * 5, y, 22, 14));
  for (const x of [-1, 1]) g.add(box(34, 13, 12, M.ink, x * 58, 24, -41, 4), at(G(cyl(3.6, 3.6, 8, M.silver, 0, 0, 0, 24), cyl(2.6, 2.6, 6, M.ink, 0, 6, 0, 20)), x * 46, 31, -47, -Math.PI / 2 + .3)); g.add(tube([[-26, 33, -44], [-22, 34, -50], [22, 34, -50], [26, 33, -44]], 2.6, M.ink)); return g;
}
/* ---------- ochelari analog și Walksnail ---------- */
const strapOn = (g, w, y, z) => { const q = []; for (let i = 0; i <= 16; i++) { const a = -.12 + i / 16 * (Math.PI + .24); q.push([Math.cos(a) * w, 0, z - Math.sin(a) * 60]); } for (const k of [-8, 0, 8]) g.add(tube(q.map(([x, , b]) => [x, y + k, b]), 4.4, M.nylon, 48)); return g; };
const stubAnt = (h = 30, r = 5.4) => G(cyl(3, 3, 5, M.gold, 0, 2, 0, 18), cyl(r * .55, r * .7, h * .5, M.ink, 0, h * .3, 0, 20), lathe([[0, h * .5], [r, h * .5], [r + .6, h * .54], [r + .6, h - 1], [r - .6, h], [0, h]], M.ink, 28));
const mush = (h, c) => G(cyl(3, 3, 6, M.gold, 0, 3, 0, 18), cyl(1.8, 1.8, h, M.ink, 0, h / 2, 0, 16), at(lathe([[0, 0], [13, 0], [14, 2], [13, 7], [8, 11], [0, 12.4]], M.ink, 40), 0, h, 0), at(lathe([[14.1, 2], [14.3, 3], [13.8, 4.4]], mat(c, 'plastic', .4), 40), 0, h, 0));
const patch = (s) => G(cyl(3, 3, 6, M.gold, 0, 3, 0, 18), cyl(1.8, 1.8, 16, M.ink, 0, 12, 0, 16), at(box(s, s, 7, mat('#24282b', 'plastic', .55), 0, 0, 0, 4), 0, 20 + s / 2, 0));
const GOG = {
  boxl(p) {
    const c = mat('#e9eaea', 'plastic', .42, 0, { sss: .35 }), g = G(at(blob(176, 104, 116, 4.6, c, (q) => { const k = (q.z + 58) / 116; q.y *= .82 + .2 * (1 - k); q.x *= .94 + .06 * (1 - k); }), 0, 54, 10), at(blob(170, 98, 34, 4, M.foam, (q) => { q.z -= (q.x / 85) ** 2 * 18; }), 0, 54, -56));
    g.add(at(box(122, 4.4, 2, glow('#eef4f7', 1.1), 0, 0, 0, 1), 0, 34, 66.4), at(decal(15, 15, (q, w) => { q.strokeStyle = '#2a2c2f'; q.lineWidth = 1.6; q.beginPath(); q.moveTo(3, 4); q.lineTo(12, 11); q.lineTo(12, 4); q.lineTo(3, 11); q.closePath(); q.stroke(); }), 0, 103.5, 18, -Math.PI / 2)); for (let i = 0; i < 14; i++) g.add(box(1.6, 1, 9, M.hole, (i - 6.5) * 5, 105, -14)); for (const i of [0, 1, 2]) g.add(cylX(3.2, 3, M.ink, -86, 62, 0 + i * 12, 20)); g.add(box(4, 26, 36, M.ink, 86, 54, -34, 2), box(4, 26, 36, M.ink, -86, 54, -34, 2)); return strapOn(g, 86, 54, -40);
  },
  slimx(p) {
    const c = mat('#1d1f21', 'plastic', .5), g = G(at(blob(168, 74, 74, 3.2, c, (q) => { q.z -= (q.x / 84) ** 2 * 20; if (q.y < 0) q.x *= 1 + q.y * .003; }), 0, 44, 0)), red = mat('#d3232b', null, .3, .1, { emissive: '#d3232b', emissiveIntensity: .7 });
    for (const s of [-1, 1]) { const f = at(G(slab(shapeOf([[-34, 14], [30, 17], [36, -6], [10, -20], [-30, -16]].map(([x, y]) => [x * s, y])), 7, mat('#0b0c0e', null, .12, .2, { coat: 1 }), 2, 3), box(52, 2.4, 2, red, 0, 7, 7.6, .8)), s * 40, 44, 23, 0, s * .34); g.add(f); for (const u of [-1, 1]) g.add(at(stubAnt(32, 6.4), s * 70, 44 + u * 26, 4, 0, 0, -s * (Math.PI / 2 - u * .75))); g.add(at(G(cyl(8, 8, 9, M.ink, 0, 0, 0, 14), cyl(6, 6, 3, c, 0, 5.4, 0, 20)), s * 34, 6, 10), cyl(5, 5, 5, M.ink, s * 44, 81, 0, 20)); }
    g.add(at(slab(shapeOf([[-7, -20], [7, -20], [4, 16], [-4, 16]]), 10, c, 2, 3), 0, 42, 30), at(blob(148, 70, 24, 3.4, M.foam, (q) => { q.z -= (q.x / 74) ** 2 * 14; }), 0, 44, -42)); return strapOn(g, 80, 46, -34);
  },
  ev(p) {
    const c = mat('#23332f', 'plastic', .58), g = G(at(blob(172, 104, 96, 6, c, (q) => { const k = (q.z + 48) / 96; q.y -= k * 6; }), 0, 54, 18), at(blob(164, 92, 34, 4, M.foam), 0, 54, -36), box(174, 1.4, 60, M.hole, 0, 44, 24)); for (let i = 0; i < 6; i++) g.add(cyl(2.6, 2.6, 2.4, M.ink, -50 + i * 12, 104, 44, 16)); g.add(at(patch(48), -54, 100, 24), at(mush(58, '#e8d422'), 6, 100, 26), box(3, 1, 3, glow('#4fd36e', 3), 40, 104, 46)); return strapOn(g, 86, 56, -24);
  },
  cobra(p) {
    const c = mat(p.id === 'gg_csd' ? '#dcdedf' : p.tone, 'plastic', .55, 0, { sss: .2 }), g = G(at(blob(160, 82, 104, 6, c, (q) => { const k = (q.z + 52) / 104; q.y += k * 3 * (q.y < 0 ? 1 : 0); q.x *= 1.04 - k * .07; }), 0, 46, 10), at(blob(150, 74, 30, 4, M.foam, (q) => { q.z -= (q.x / 75) ** 2 * 10; }), 0, 46, -50));
    g.add(at(blob(92, 22, 52, 5, c), 0, 90, -8), at(box(30, 5, 7, c, 0, 0, 0, 2), 0, 104, -22), box(4, 40, 46, c, 82, 48, 6, 2), box(2, 24, 30, mat('#8f969b', 'anod', .5, .3), 84.6, 48, 6, 1)); for (const x of [-9, 9]) g.add(at(stubAnt(38, 6), x * 3, 100, -4, 0, 0, -x * .02)); for (const s of [-1, 1]) { g.add(at(cyl(8, 8, 5, M.ink), s * 46, 5, 40)); for (let i = 0; i < 6; i++) g.add(box(1, 3, 12, M.hole, s * 78, 30 + i * 6, 38)); } g.add(at(decal(46, 12, (q, W, H) => text(q, 'SKYZONE', W / 2, H / 2, 9, p.id === 'gg_csd' ? '#6d7276' : '#8d9296', 800)), 0, 52, 62.8)); return strapOn(g, 80, 48, -34);
  },
  slim(p) {
    const c = mat(p.tone, 'plastic', .36, 0, { coat: .5 }), g = G(at(blob(172, 62, 66, 3.6, c, (q) => { q.z -= (q.x / 86) ** 2 * 34; if (q.y < 0) { const k = Math.max(0, 1 - Math.abs(q.x) / 30); q.y += k * 13; } }, 96, 48), 0, 38, 6), at(blob(150, 56, 26, 3.4, M.foam, (q) => { q.z -= (q.x / 75) ** 2 * 24; }), 0, 42, -26));
    g.add(at(radiator(28, 28, 9, mat('#a39c96', 'anod', .4, .7), 6), 0, 71, 2)); for (const [x, y] of [[62, 34], [62, 22]]) g.add(at(cylZ(3, 3, 9, M.gold, 0, 0, 0, 20), x, y, 20, 0, .5)); g.add(at(mush(34, '#1b1c1e'), 40, 68, 8), at(patch(36), -72, 46, 4, 0, 0, 1.2)); for (let i = 0; i < 4; i++) g.add(cyl(3, 3, 2, M.ink, -56 + i * 9, 68 - i * .4, -8, 16)); g.add(at(decal(36, 9, (q, W, H) => text(q, 'SKYZONE', W / 2, H / 2, 7, '#9aa0a5', 800)), 0, 47, 39.6)); return strapOn(g, 78, 42, -34);
  },
};
/* ---------- telecomenzi ELRS: corp, manșe, ecran, comutatoare și antenă, după poza fiecăreia ---------- */
function gimbal(r, metal, x, z, y, red) {
  const rim = red ? mat('#c2222a', 'anod', .3, .8) : metal ? M.silver : M.ink, g = at(G(), x, y, z); g.add(lathe([[r * .86, -3], [r, -1], [r, 1.6], [r * .9, 2], [r * .84, .6]], rim, 48), cyl(r * .86, r * .86, 1, M.black, 0, -2, 0, 44), at(plate(roundRect(r * 1.05, r * 1.05, 3, 0, 0, THREE.Shape), 2, metal ? M.silver : M.ink, .5, 2), 0, -1.6, 0), box(r * .3, 1.2, r * 1.2, M.hole, 0, .5, 0), cyl(r * .2, r * .24, 3, M.ink, 0, 1.6, 0, 24)); g.add(lathe([[0, 0], [1.9, 0], [1.9, 9], [3.2, 11], [4.4, 12], [4.6, 15], [3.8, 16.4], [0, 16]], M.silver, 24)); return g;
}
function radioElrs(p) {
  const c = mat(p.col, 'plastic', .52, 0, { sss: .3 }), g = G(), L = p.look, [w, h] = p.dim ? [p.dim[0], p.dim[1] * .82] : { lite: [172, 108], pocket: [150, 112], game: [170, 116] }[L], a = w / 2, b = h / 2, T = 34, y = T + .1, metal = /metal|mari/i.test(p.specs.find((s) => s[0] === 'Manșe')[1]);
  const spl = (pts) => { // contur simetric închis, fără colț la mijloc
    const all = [...pts, ...pts.slice(1, -1).map(([x, z]) => [-x, z]).reverse()], q = new THREE.CatmullRomCurve3(all.map(([x, z]) => V(x, z, 0)), true, 'catmullrom', .5).getPoints(150); q.pop(); return new THREE.Shape(q.map((v) => new THREE.Vector2(v.x, v.y))); };
  const body = L === 'lite' ? spl([[0, b * .9], [a * .6, b * .92], [a * .82, b * .5], [a, -b * .5], [a * .86, -b], [a * .66, -b * .84], [a * .48, -b * .34], [0, -b * .3]]) : L === 'game' ? spl([[0, b * .86], [a * .6, b * .9], [a * .84, b * .6], [a * .92, 0], [a, -b * .7], [a * .82, -b], [a * .62, -b * .8], [a * .46, -b * .3], [0, -b * .26]]) : L === 'pocket' ? spl([[0, b * .9], [a * .7, b * .92], [a * .94, b * .6], [a * .9, 0], [a * .98, -b * .7], [a * .84, -b], [a * .5, -b * .86], [0, -b * .8]]) : spl([[0, b * .96], [a * .62, b * .98], [a * .93, b * .8], [a * .98, b * .3], [a * .96, -b * .2], [a * .97, -b * .7], [a * .82, -b * .96], [a * .4, -b], [0, -b]]);
  g.add(plate(body, T, c, 7, 5, 4)); const r = L === 'full' ? Math.min(23, w * .125) : L === 'pocket' ? 18 : 17, gx = w * (L === 'pocket' ? .3 : L === 'full' ? .29 : .27), gz = L === 'full' ? -h * .16 : -h * .1, red = p.id === 'rd_v12';
  for (const s of [-1, 1]) g.add(gimbal(r, metal, s * gx, gz, y, red));
  const lcd = (W, H, x, z, col, rx0 = 0) => at(G(box(W + 6, 2, H + 6, mat('#0c0d10', null, .15, .1, { coat: 1 }), 0, 0, 0, .8), at(decal(W, H, (q, A, B) => { const mono = !col; q.fillStyle = mono ? '#b9c6bb' : '#0c1622'; q.fillRect(0, 0, A, B); const f = mono ? '#1b221d' : '#eaf2f8'; text(q, 'ATELIER', A * .3, B * .16, B * .12, f, 800); text(q, '7.9V', A * .84, B * .16, B * .12, f, 700); text(q, 'FPV', A * .5, B * .52, B * .34, mono ? f : '#4fb3ff', 800); q.fillStyle = mono ? f : '#2f6fc4'; q.fillRect(A * .08, B * .8, A * .56, B * .07); q.fillStyle = mono ? f : '#3fbf6a'; q.fillRect(A * .7, B * .8, A * .22, B * .07); }, { solid: 1, glow: col ? 1.2 : .55, res: 12 }), 0, 1.1, 0, -Math.PI / 2)), x, y + .4, z, rx0);
  const colr = /color/.test(p.specs.find((s) => s[0] === 'Ecran')[1]), pill = (x, z, W = 9, H = 4.4, m = M.ink) => at(plate(roundRect(W, H, 2, 0, 0, THREE.Shape), 2, m, .6, 2), x, y - .4, z);
  if (L === 'full') {
    const sw = p.big === 2 ? w * .5 : p.big ? w * .42 : w * .3, sh = sw * (p.big ? .56 : .5), sz = h * .5 - sh / 2 - 12; if (p.id === 'rd_gx') { g.add(at(G(box(62, 14, 40, c, 0, 0, 0, 4), at(lcd(44, 26, 0, 0, colr), 0, 7 - y, 0)), 0, T + 4, -h * .5 + 8, .5)); for (const x of [-8, 8]) g.add(lathe([[7, 0], [7, 5], [6, 6], [0, 6]], M.ink, 28).translateX(x).translateY(y).translateZ(h * .3)); } else if (p.id === 'rd_t20') g.add(lcd(30, 14, 0, -h * .32, colr)); else g.add(lcd(sw, sh, 0, sz, colr));
    for (let i = 0; i < 4; i++) { g.add(pill(-w * .36, h * .16 + i * 9, 12, 5)); } g.add(at(cylZ(6, 6, 9, M.ink, 0, 0, 0, 24), w * .36, y - 2, h * .26), box(12, 2, 24, M.black, w * .36, y - .6, h * .26, 1)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(pill(s * (16 + i * 9), h * .07, 5.4, 5.4, M.ink)); if (p.id === 'rd_t20') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(pill(s * w * .34, h * .16 + i * 9, 15, 6)); g.add(cyl(5.2, 5.2, 1.6, M.ink, 0, y, -h * .06, 28), at(mesh(new THREE.TorusGeometry(5.4, .5, 8, 36), glow(p.id === 'rd_t20' ? '#54e08a' : '#dfe9f0', 1.6)), 0, y + .7, -h * .06, Math.PI / 2));
  } else if (L === 'pocket') { g.add(lcd(30, 20, 0, -h * .2, 0)); for (let i = 0; i < 4; i++) g.add(pill(-w * .34, h * .16 + i * 7, 9, 4)); g.add(at(cylZ(4.4, 4.4, 7, M.ink, 0, 0, 0, 20), w * .3, y - 1, h * .22), box(9, 1.6, 20, M.black, w * .3, y - .4, h * .22, 1)); for (const s of [-1, 1]) g.add(cyl(4.6, 4.6, 2, M.ink, s * 14, y, h * .1, 26)); g.add(pill(0, h * .1, 12, 6, M.black)); for (let i = 0; i < 9; i++) g.add(cyl(.8, .8, .4, M.hole, (i - 4) * 3.4, y, h * .26 + i % 2 * 3, 10)); }
  else if (L === 'game') { g.add(at(G(box(50, 9, 40, red ? M.ink : c, 0, 0, 0, 4), at(lcd(36, 27, 0, 0, colr), 0, 4.6 - y, 0)), 0, T + (red ? 1 : 8), -h * .4, red ? 0 : .62)); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) g.add(pill(s * w * .36, h * .08 + i * 8, 8, 5, red && i < 2 ? mat('#c2222a', 'plastic', .5) : M.ink)); g.add(pill(s * 11, h * .02, 7, 7, red ? mat('#c2222a', 'plastic', .5) : M.ink)); } g.add(box(10, 1.6, 5, glow('#39c5ff', red ? 0 : 1.2), 0, y, h * .06, .6)); }
  else { g.add(cyl(5, 5, 1.4, M.silver, 0, y, -h * .1, 28), at(mesh(new THREE.TorusGeometry(5.2, .6, 8, 32), M.ink), 0, y + .6, -h * .1, Math.PI / 2), pill(0, h * .08, 13, 6, M.black)); for (const s of [-1, 1]) g.add(cyl(3.6, 3.6, 2, M.ink, s * 17, y, h * .14, 24)); for (let i = 0; i < 5; i++) g.add(cyl(.8, .8, .4, i ? M.ink : glow('#54e08a', 3), (i - 2) * 4, y, h * .18, 10)); g.add(at(decal(36, 7, (q, A, B) => text(q, 'BETAFPV', A / 2, B / 2, 5.4, '#9a9ea1', 800)), 0, y, -h * .34, -Math.PI / 2)); }
  // comutatoare și antenă
  if (L !== 'lite') for (const s of [-1, 1]) for (const k of L === 'full' ? [.4, .3] : [.36]) { g.add(at(G(cyl(3.4, 3.4, 5, M.ink, 0, 0, 0, 20), cyl(1.5, 2, 13, M.silver, 0, 8, 0, 14), at(mesh(new THREE.SphereGeometry(2, 14, 10), M.silver), 0, 14, 0)), s * w * k, T - 2, -h * (k > .35 ? .4 : .45), -.5, 0, -s * .15)); } for (const s of [-1, 1]) g.add(box(24, 11, 10, M.ink, s * w * .33, T * .55, -h * .47, 4));
  const zt = -h * .47; if (p.two && p.id === 'rd_gx') for (const s of [-1, 1]) g.add(at(G(cyl(5, 5, 10, M.ink, 0, 0, 0, 20), box(9, 62, 5, M.ink, 0, 34, 0, 2.2)), s * 44, 24, zt - 4, -1.15, 0, -s * .5)); else if (p.id === 'rd_tx12') g.add(at(G(cyl(4.6, 5, 14, M.ink, 0, 4, 0, 20), cyl(3.2, 3.8, 84, M.ink, 0, 50, 0, 20)), 0, 24, zt - 2, -1.2)); else if (L !== 'lite') { const thin = red || p.id === 'rd_box' || L === 'game', tw = red ? 116 : thin ? 52 : w * .62; g.add(at(G(thin ? cyl(2.2, 2.6, 34, M.ink, 0, 18, 0, 16) : box(13, 26, 8, M.ink, 0, 12, 0, 3), red ? cylX(1.4, tw, M.ink, 0, 36, 0, 12) : at(box(tw, 9, 9, M.ink, 0, 0, 0, 3.4), 0, thin ? 38 : 28, 0)), 0, 26, zt - 1, -1.05)); }
  if (L === 'full' && p.id !== 'rd_gx') g.add(at(decal(56, 8, (q, A, B) => text(q, p.name.startsWith('Jumper') ? 'JUMPER' : 'RADIOMASTER', A / 2, B / 2, 6.4, parseInt(p.col.slice(1, 3), 16) > 120 ? '#6d7276' : '#aab0b4', 800, 'center', 'italic')), 0, y, -h * (p.id === 'rd_t20' ? .43 : .36), -Math.PI / 2)); return g;
}
const CASE = { // w lățime, h înălțime, d adâncime, c culoare, s ecranul [lățime, înălțime] din față, ui culorile lui
  ch_s100: [106, 62, 105, '#2b2f34', [40, 27], ['#33373b']], ch_m6: [108, 60, 106, '#26282b', [38, 28], ['#2a2e31']], ch_608: [110, 31, 110, '#33353a', [40, 30], ['#d9762b', '#f0f1f2']], m7: [100, 34, 72, '#222427', [52, 28], ['#e9ecee', '#cfd3d6']], ch_m8: [108, 62, 113, '#2a2c2f', [42, 30], ['#2a2e31']],
  d6: [108, 76, 105, '#73777e', [66, 34], ['#d9ae2b', '#3f9f45']], ch_d6u: [108, 76, 105, '#34363a', [66, 34], ['#d9b12a', '#2f73d0']], ch_m6d: [116, 63, 112, '#2c2f33', [46, 32], ['#2a2e31']], ch_s6: [116, 85, 116, '#7d828a', [56, 40], ['#22262a']], ch_c4: [70, 40, 108, '#4a4c50', [36, 24], ['#c9343a', '#2f73d0']], ch_k4: [183, 57, 176, '#2b2d30', [48, 32], ['#d9762b', '#2f73d0']],
};
function charger(p) {
  const [w, h, d, col, [sw, sh], ui] = CASE[p.id], low = h < 40, big = p.id === 'ch_k4', c = mat(col, 'plastic', .6), g = G(), front = d / 2, yk = low || big ? h * .55 : h * .42, zk = low ? d * .34 : big ? d * .2 : d * .1;
  const prof = shapeOf([[-front, 5], [-front + 4, 2], [front - 3, 2], [front, 6], [front, yk], [zk, h - 1], [zk - 5, h], [-front + 7, h], [-front, h - 8]]), body = slab(prof, w, c, 3.4, 4); g.add(at(body, w / 2, 0, 0, 0, -Math.PI / 2));
  const dz = front - zk, dy = h - 1 - yk, a = Math.atan2(dy, dz), len = Math.hypot(dy, dz), face = at(G(), 0, (yk + h - 1) / 2, (front + zk) / 2, a - 0), P = low || big ? at(G(), 0, h + .1, low ? -d * .06 : -d * .1) : face; if (!(low || big)) { face.rotation.set(a, 0, 0); face.translateY(.1); } g.add(P); const bh = low || big ? sh + 12 : Math.min(len - 8, sh + 12);
  P.add(at(box(Math.min(w - 14, sw + 26), 1.2, bh, mat('#0f1012', null, .16, .1, { coat: .9 }), 0, 0, 0, .5), 0, .3, 0), at(decal(sw, Math.min(sh, bh - 5), (q, W, H) => { q.fillStyle = '#0b1016'; q.fillRect(0, 0, W, H); const n = ui.length; ui.forEach((u, i) => { q.fillStyle = u; q.fillRect(i * W / n + .8, .8, W / n - 1.6, H * .62); const f = u > '#c' ? '#111' : '#fff', x = (i + .5) * W / n; text(q, i ? '0,8 A' : '25,2 V', x, H * .27, H * .24, f, 800); text(q, `${p.smax || 6}S LiPo`, x, H * .48, H * .12, f, 600); }); for (let i = 0; i < 6; i++) { q.fillStyle = '#4f6a7d'; q.fillRect(1 + i * (W - 2) / 6, H * .7, (W - 2) / 6 - .8, H * .22); text(q, '4,20', 1 + (i + .42) * (W - 2) / 6, H * .815, H * .11, '#e8eef2', 600); } }, { solid: 1, glow: 1.35, res: 14 }), big ? 0 : -7, 1, 0, -Math.PI / 2));
  for (let i = 0; i < 3; i++) P.add(at(cyl(i === 1 ? 4.6 : 3.4, i === 1 ? 5 : 3.8, 2, M.ink, 0, 0, 0, 28), (big ? 1 : 1) * (sw / 2 + 4), 1.4, (i - 1) * 10));
  for (let i = 0; i < p.ch; i++) g.add(at(xt60(), (i - (p.ch - 1) / 2) * w * .24 + (p.ch === 1 ? w * .28 : 0), Math.min(yk - 7, h * .24), front - 12)); if (p.id === 'm7') g.add(box(26, 11, 3, M.hole, 14, 14, front, 1)); g.add(at(jst(7, M.ink), -w * .3, Math.min(yk, h * .3) - 6, front - 1, 0, 0, 0)); for (let i = -9; i <= 9; i++) { if (Math.abs(i * w / 22) < w / 2 - 8) g.add(box(2, 3.4, 1, M.hole, i * w / 22, 7.4, front + .02)); } for (const s of [-1, 1]) for (let i = 0; i < 8; i++) g.add(box(.8, h * .3, 2.4, M.hole, s * w / 2, h * .42, -front + 14 + i * 5)); for (const s of [-1, 1]) for (const z of [-1, 1]) g.add(cyl(5, 5, 2.4, M.rubber, s * (w / 2 - 12), 1, z * (d / 2 - 12), 20));
  g.add(at(decal(30, 8, (q, W, H) => text(q, { 0: 'SKYRC', 1: 'ToolkitRC', 2: 'iSDT', 3: 'HOTA' }[/s100/.test(p.id) ? 0 : /608|k4/.test(p.id) ? 2 : /d6|s6/.test(p.id) ? 3 : 1], W / 2, H / 2, 5.4, p.id === 'd6' || p.id === 'ch_s6' ? '#1d2022' : '#8f969b', 800, 'center', 'italic')), 0, h + .08, low || big ? -d * .38 : -d * .2, -Math.PI / 2)); return g;
}
function saver(p) {
  const simple = p.id !== 'ss', a = at(xt60(), 0, 7, 16), b = at(xt60(), 0, 7, -16, 0, Math.PI, 0), g = G(box(30, 1.6, 42, mat(simple ? '#151617' : '#123a7a', 'anod', .45), 0, 1.4, 0, .4), at(pcbTop(29, 41, simple ? '#121314' : '#123a7a', (q) => { smd(q, 120, 3, 3, 23, 35); q.pad(6, 1, 5, 4); q.pad(18, 1, 5, 4); q.pad(6, 36, 5, 4); q.pad(18, 36, 5, 4); q.txt(simple ? 'SMOKE STOPPER' : 'ShortSaver V2', 14.5, 33, 2.6); }), 0, 2.24, 0), a, b, at(qfp(7, ''), 0, 2.2, 0));
  for (const z of [-7, 7]) g.add(box(6, 2.4, 6.4, M.chip, -8, 3.4, z, .4)); g.add(box(3, 1, 1.8, glow('#3f8dff', 4), 8, 2.8, 8), box(3, 1, 1.8, glow('#ff4a3a', 3), 8, 2.8, 4), cyl(2, 2, 2.6, M.ink, 9, 3.6, -6, 18)); return g;
}

/* ================= UNELTE ================= */
function iron(p) {
  const pen = (c, metal, L = 104) => { const h = mat(c, metal ? 'anod' : 'plastic', .42, metal ? .8 : .05), g = G(lathe([[0, -L / 2], [6, -L / 2], [7.4, -L / 2 + 2], [7.4, L / 2 - 20], [8.2, L / 2 - 12], [7, L / 2 - 2], [4.4, L / 2 + 4]], h, 24), lathe([[4, L / 2 + 3], [2.6, L / 2 + 8], [2.6, L / 2 + 34], [1.8, L / 2 + 38], [.5, L / 2 + 48], [0, L / 2 + 48]], M.steel, 24)); for (let i = 0; i < 5; i++) g.add(lathe([[7.4, L / 2 - 40 + i * 4], [7.9, L / 2 - 39 + i * 4], [7.4, L / 2 - 38 + i * 4]], M.rubber, 24)); g.add(box(9, 30, 2, mat('#07090b', null, .1, 0, { coat: 1 }), 0, 0, 6.9, .6), at(decal(27, 7, (q, W, H) => { text(q, '350°C', W / 2, H * .5, 5.4, '#dff4ff', 700); }, { glow: 2.2, res: 20 }), 0, 0, 7.95, 0, 0, Math.PI / 2), cylZ(1.8, 1.8, 1.4, M.ink, 0, -24, 7.4, 16), cylZ(1.8, 1.8, 1.4, M.ink, 0, -30, 7.4, 16)); return G(at(g, 0, 8, 0, Math.PI / 2, Math.PI, 0)); };
  if (p.id === 'let_kit') return G(at(iron({ id: 'let_b2' }), -26, 0, 0), at(G(box(52, 26, 150, mat('#1d1f21', 'carbon', .5, .1), 0, 13, 0, 11), box(53, 1.2, 151, M.black, 0, 13, 0, .4), box(8, 3, 12, M.silver, 0, 14, 76, 1)), 22, 0, 0));
  if (!p.station) return at(pen({ let_si: '#c9ccce', let_hs: '#26282b', let_b2: '#3c4c44', let_ts: '#17181a' }[p.id], p.id !== 'let_ts'));
  const c = mat('#26282c', 'plastic', .55), g = G(at(slab(shapeOf([[-50, 4], [48, 4], [50, 38], [22, 90], [16, 94], [-50, 94]]), 94, c, 3, 4), 47, 0, 0, 0, -Math.PI / 2)), a = Math.atan2(54, 28), f = at(G(), 0, 64, 37, a);
  f.add(at(box(80, 1.4, 48, mat('#0c0d0f', null, .14, .1, { coat: 1 }), 0, 0, 0, .5)), at(decal(62, 34, (q, W, H) => { q.fillStyle = '#081018'; q.fillRect(0, 0, W, H); text(q, '350', W * .42, H * .48, H * .62, '#ffb347', 800); text(q, '°C', W * .84, H * .34, H * .24, '#ffb347', 700); q.fillStyle = '#2f86c0'; q.fillRect(3, H - 5, W * .6, 2.4); }, { solid: 1, glow: 1.6, res: 12 }), 0, .9, 0, -Math.PI / 2)); g.add(f, at(cylZ(9, 10, 10, M.silver, 0, 0, 0, 36), 24, 20, 54), at(pen('#1f2123', 0, 116), 82, 10, 6, 0, Math.PI, 0), tube([[82, 18, 66], [78, 24, 88], [30, 10, 92], [-16, 14, 72], [-24, 20, 52]], 3, M.rubber, 40)); return g;
}
function drivers(p) {
  const g = G(), red = p.id === 'sur_fly', tbs = p.id === 'sur_tbs', kit = !['sur_4', 'sur_rot'].includes(p.id), tip = p.id === 'sur_tbs' ? M.steel : M.gold, h = mat(red ? '#b5201f' : p.id === 'sur_ifly' ? p.col : '#17181a', 'anod', .34, .8);
  const handle = (L, m) => { const q = G(lathe([[0, -L / 2], [7, -L / 2], [8.4, -L / 2 + 2], [8.4, L / 2 - 6], [6, L / 2 - 2], [4.4, L / 2], [0, L / 2]], m, 24)); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; q.add(at(box(1.4, L * .55, 1.2, red ? M.silver : M.ink, 0, 0, 0, .4), Math.sin(a) * 8.3, 0, Math.cos(a) * 8.3, 0, a)); } return q; };
  const shaft = (r, L, m, s = 6) => G(cyl(r, r, L, m, 0, 0, 0, s), cyl(3.4, 3.4, 8, m, 0, -L / 2 + 4, 0, 6));
  if (red || tbs) for (let i = 0; i < 4; i++) g.add(at(G(handle(58, h), at(i === 3 ? G(shaft(2.4, 66, tip, 16), cyl(5.6, 5.6, 14, tip, 0, 34, 0, 24), cyl(4.4, 4.4, .2, M.hole, 0, 41.1, 0, 6)) : shaft(1 + i * .3, 78, tip), 0, i === 3 ? 60 : 66, 0)), (i - 1.5) * 25, 9, 20, -Math.PI / 2));
  else { g.add(at(G(handle(100, h), cyl(4.6, 6, 12, M.silver, 0, 55, 0, 24)), 36, 9, 14, -Math.PI / 2)); for (let i = 0; i < (kit ? 4 : 4); i++) g.add(at(kit && i === 3 ? G(shaft(2.4, 60, tip, 16), cyl(5.6, 5.6, 14, tip, 0, 32, 0, 24)) : shaft(1 + i * .3, kit ? 76 : 44, kit ? tip : M.steel), 12 - i * 16, 4, kit ? 6 : 18, -Math.PI / 2)); } return g;
}
function solder() {
  const film = mat('#dce6ea', 'plastic', .12, 0, { transparent: true, opacity: .28, sss: 1.2, rim: 2 }), g = G(lathe([[0, -41], [8.4, -41], [9, -40], [9, 41]], film, 36), lathe([[0, 52], [8.6, 52], [9.8, 50.6], [9.8, 40], [9, 40]], mat('#1f5fb4', 'plastic', .45, 0, { sss: .6 }), 36), at(decal(26, 40, (q, w, h) => { q.fillStyle = '#eef1f2'; q.fillRect(0, 0, w, h); text(q, 'SEQURE', w / 2, h * .2, 5, '#1f5fb4', 800); text(q, 'Sn99 Ag0,3 Cu0,7', w / 2, h * .42, 2.8, '#33373a', 600); text(q, '0,8 mm · 12 g', w / 2, h * .58, 3, '#33373a', 600); }, { solid: 1, r: 9.1 }), 0, -8, 0)), wire = []; for (let i = 0; i <= 420; i++) { const a = i / 420 * TAU * 36; wire.push([Math.cos(a) * 6.6, -36 + i / 420 * 72, Math.sin(a) * 6.6]); } g.add(tube(wire, .8, M.steel, 900)); return G(at(g, 0, 10, 0, Math.PI / 2, 0, .5));
}
function meter() {
  const c = mat('#3b3e43', 'plastic', .55), g = G(), jaw = (s) => { const q = new THREE.Shape(); q.absarc(0, 0, 25, -.35, Math.PI / 2, false); q.absarc(0, 0, 14, Math.PI / 2, -.35, true); return at(slab(q, 17, mat(s > 0 ? '#2a2c30' : '#33363b', 'plastic', .5), 2, 3, 20), 0, 6, 0, 0, 0, 0); };
  const body = roundRect(62, 142, 12, 0, 0, THREE.Shape); g.add(plate(body, 28, c, 5, 4), at(plate(roundRect(52, 128, 8, 0, 0, THREE.Shape), 2, mat('#1b1d20', 'plastic', .4), .6, 2), 0, 27.4, 0));
  const top = G(jaw(1)); top.children[0].rotation.x = -Math.PI / 2; const top2 = G(jaw(-1)); top2.children[0].rotation.x = -Math.PI / 2; top2.scale.x = -1; g.add(at(top, 1, 0, -88), at(top2, -1, 0, -88), box(17, 20, 24, c, -34, 14, -52, 5));
  g.add(at(decal(42, 56, (q, W, H) => { q.fillStyle = '#071018'; q.fillRect(0, 0, W, H); text(q, 'A', W * .5, 7, 8, '#ffffff', 800); q.fillStyle = '#c2303a'; q.fillRect(4, 14, W - 8, 1); text(q, '24,6', W / 2, 26, 15, '#f4f7f9', 800); q.fillStyle = '#2f8f4e'; q.fillRect(4, 38, 15, 13); q.fillStyle = '#c98a1e'; q.fillRect(23, 38, 15, 13); text(q, 'V', 11.5, 44.5, 7, '#fff'); text(q, 'Ω', 30.5, 44.5, 7, '#fff'); }, { solid: 1, glow: 1.3, res: 16 }), 0, 29.6, -30, -Math.PI / 2));
  for (const x of [-14, 0, 14]) g.add(at(plate(roundRect(10, 7, 3, 0, 0, THREE.Shape), 2.4, mat(x ? '#2f73d0' : '#33363b', 'rubber', .6), .7, 2), x, 29, 14), at(plate(roundRect(10, 7, 3, 0, 0, THREE.Shape), 2.4, M.ink, .7, 2), x, 29, 28)); for (const x of [-12, 12]) g.add(cylZ(4, 4, 3, mat(x > 0 ? '#b5201b' : '#111214', 'plastic', .4), x, 13, 71, 24)); return g;
}
function hand(p) {
  if (p.look === 'wick') { const g = G(at(lathe([[9, -1.6], [30, -1.6], [30, -.6], [16, 0], [16, 5], [30, 5.6], [30, 6.6], [9, 6.6], [9, -1.6]], mat('#b9ab98', 'plastic', .4, 0, { sss: .5 }), 64), 0, 2, 0), at(mesh(new THREE.CircleGeometry(29.6, 60), at(decal(60, 60, (q, w) => { q.fillStyle = '#1f6cc0'; q.fillRect(0, 0, w, w); q.fillStyle = '#eef1f3'; q.fillRect(0, 34, w, 26); text(q, 'Desoldering wick', w / 2, 13, 4.6, '#fff', 700); text(q, 'SEQURE', w / 2, 7, 4, '#dfe9f5', 800); text(q, '2,5 mm · 1,5 m', w / 2, 44, 4.4, '#1b1d20', 700); }, { solid: 1 })).material), 0, 8.7, 0, -Math.PI / 2), cyl(9, 9, 9, M.hole, 0, 4.4, 0, 32)); g.add(tube([[16, 5, 10], [28, 5, 14], [40, 3, 12], [52, 2, 20]], 1.2, M.copper, 24)); return g; }
  const g = G(at(plate(roundRect(74, 104, 20, 0, 0, THREE.Shape), 18, mat('#17181a', 'plastic', .5), 5, 4), 0, 0, 0)), rod = (a, b, r = 2.4, m = M.steel) => { const A = V(...a), B = V(...b), d = B.clone().sub(A), o = cyl(r, r, d.length(), m, 0, 0, 0, 14); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.position.copy(A.add(B).multiplyScalar(.5)); return o; };
  g.add(rod([0, 16, 30], [0, 62, 34], 3.4), rod([-74, 62, 34], [74, 62, 34], 2.6), rod([-22, 16, -30], [-22, 118, -36], 3)); const ln = at(G(mesh(new THREE.TorusGeometry(31, 3.6, 14, 60), M.ink), at(mesh(new THREE.SphereGeometry(30, 40, 16, 0, TAU, 0, Math.PI / 2), mat('#cfe3ea', null, .03, 0, { transparent: true, opacity: .24, coat: 1, rim: 2.2 })), 0, 0, 0, Math.PI / 2)), 30, 124, -8, .5, .2, 0); ln.children[1].scale.y = .16; g.add(ln, rod([-22, 118, -36], [2, 122, -14], 2.6));
  for (const s of [-1, 1]) { g.add(cyl(6, 6, 9, M.silver, s * 62, 62, 34, 20), rod([s * 74, 62, 34], [s * 44, 74, 58], 2)); const c = at(G(box(5, 5, 26, M.tin, 0, 1.8, 0, 1), box(5, 3, 26, M.tin, 0, -2.4, 2, 1), box(6, 7, 5, M.copper, 0, 0, -10, 1)), s * 34, 78, 64, .1, -s * 1.1); g.add(c); } const spring = []; for (let i = 0; i <= 200; i++) { const a = i / 200 * TAU * 8; spring.push([-22 + Math.cos(a) * 11, 30 + i * .26, -32 + Math.sin(a) * 11]); } g.add(tube(spring, 1.1, M.steel, 260), box(26, 1.6, 36, mat('#1c6b3a', 'anod', .5), 0, 78, 70, .2), at(pcbTop(25, 35, '#1c6b3a', (q) => { smd(q, 70, 2, 2, 21, 31); }), 0, 78.9, 70)); return g;
}
function ruck(p) {
  const [w, h, d] = p.look, m = mat('#1b1c1e', 'fabric', .85), big = w > 300, acc = mat('#c3d92a', 'rubber', .55, 0, { sss: .3 }), g = G();
  g.add(at(blob(w, h, d * .8, 5, m, (q) => { if (q.y > 0) { const k = (q.y / (h / 2)) ** 3; q.x *= 1 - k * .12; q.z *= 1 - k * .22; } }), 0, h / 2, -d * .06), at(blob(w * .8, h * .56, d * .34, 4.6, m), 0, h * .32, d * .34), at(blob(w * .82, h * .2, d * .3, 4, m), 0, h * .78, d * .2));
  const arc = (y0, hh, z) => { const q = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI; q.push([Math.cos(a) * w * .38, y0 + Math.sin(a) ** .5 * hh, z - (1 - Math.sin(a)) * 8]); } return q; }; g.add(tube(arc(h * .3, h * .3, d * .5), 2.2, M.rubber, 60), tube(arc(h * .72, h * .17, d * .36), big ? 3 : 2.2, big ? acc : M.rubber, 60));
  for (let i = 0; i < 4; i++) g.add(at(box(w * .32, 2, 3, M.rubber), -w * .15, h * (.16 + i * .08), d * .515, 0, 0, -.25), at(box(w * .32, 2, 3, M.rubber), w * .15, h * (.16 + i * .08), d * .515, 0, 0, .25)); g.add(at(decal(w * .34, w * .14, (q, W, H) => { text(q, 'TORVOL', W / 2, H * .74, H * .34, '#c9dc2a', 800); q.fillStyle = '#c9dc2a'; q.beginPath(); q.moveTo(W * .34, H * .06); q.lineTo(W * .66, H * .16); q.lineTo(W * .5, H * .46); q.fill(); }, { res: 6 }), 0, h * .8, d * .358));
  g.add(tube([[-24, h - 6, 0], [-20, h + 16, 0], [20, h + 16, 0], [24, h - 6, 0]], 5, M.nylon)); for (const s of [-1, 1]) g.add(tube([[s * w * .3, h * .86, -d * .4], [s * w * .34, h * .74, -d * .74], [s * w * .36, h * .4, -d * .7], [s * w * .42, h * .12, -d * .4]], 9, M.nylon, 30), tube([[s * w * .47, h * .5, d * .1], [s * w * .5, h * .44, d * .16], [s * w * .5, h * .3, d * .16]], 3, big ? acc : M.rubber)); return g;
}
function bag(p) {
  const guard = p.id === 'gea_guard', m = guard ? mat('#a9abab', 'fabric', .42, .55, { bump: 1.4 }) : mat({ gea_tor: '#191a1c', gea_ste: '#1c1d1f', gea_sec: '#26302e' }[p.id], 'fabric', .85), w = guard ? 180 : 200, h = guard ? 150 : 140, d = guard ? 64 : 92, trim = p.id === 'gea_tor' ? '#b9cc1f' : '#0f1011', g = G();
  if (guard) { g.add(at(blob(w, h, d, 14, m, (q) => { q.z *= 1 - Math.max(0, q.y / h) * .5; q.x += Math.sin(q.y * .09) * .8; }), 0, h / 2, 0), at(box(w * .96, 46, 3, m, 0, 0, 0, 1.4), 0, h * .82, d * .425, -.1), at(box(w * .7, 10, 3, M.nylon, 0, 0, 0, 1), 0, h * .68, d * .47, -.1), at(decal(70, 50, (q, W, H) => { text(q, 'LIPO GUARD', W / 2, 9, 10, '#b5201b', 800); q.fillStyle = '#d9a51e'; q.fillRect(6, 18, W - 12, 28); q.fillStyle = '#2a2c2e'; for (let i = 0; i < 5; i++) q.fillRect(10, 22 + i * 4.6, W - 20 - (i % 2) * 8, 1.2); }), 0, h * .4, d / 2 + .6)); }
  else { g.add(box(w, h, d, m, 0, h / 2, 0, 18), ...[-1, 1].map((s) => { const q = roundRect(w - 3, h - 3, 18, 0, 0, THREE.Shape); q.holes.push(roundRect(w - 10, h - 10, 15)); return at(slab(q, 3.6, mat(trim, 'rubber', .6), 1.2, 3, 16), 0, h / 2, s * (d / 2 - 7) - 1.8 + s * 4.4); }), box(2, 5, d * .5, M.silver, w / 2, h * .5, 0, .8), at(decal(56, 20, (q, W, H) => { text(q, 'TORVOL', W / 2, H * .72, 8, p.id === 'gea_tor' ? '#c9dc2a' : '#8d9295', 800); q.fillStyle = p.id === 'gea_tor' ? '#c9dc2a' : '#8d9295'; q.beginPath(); q.moveTo(W / 2 - 6, 2); q.lineTo(W / 2 + 6, 2); q.lineTo(W / 2, 9); q.fill(); }), 0, h * .34, d / 2 + .3)); }
  g.add(tube([[-34, h - 3, 0], [-31, h + 18, 0], [31, h + 18, 0], [34, h - 3, 0]], 4.6, guard ? M.nylon : M.rubber)); return g;
}

/* ---------- șabloane păstrate: fiecare piesă se construiește o singură dată ---------- */
const cache = new Map();
/** Întoarce bucățile unei piese, gata topite. Fiecare apel dă copii noi, care împart aceeași geometrie. */
export function model(slot, p, variant = '') {
  const key = p.id + variant + (p.col || '');
  if (!cache.has(key)) {
    let r; const b = (o) => { const H = o.userData.H, front = o.userData.front, k = bake(o); Object.assign(k.userData, { H, front }); return k; };
    if (slot === 'frame') { const f = frame(p); r = { low: b(f.low), up: b(f.up) }; }
    else if (slot === 'motor') r = { one: b(motor(p)), nut: b(nut(p)) };
    else if (slot === 'prop') { const a = propeller(p), z = G(propeller(p)); z.scale.x = -1; r = { cw: b(a), ccw: b(G(z)) }; }
    else if (slot === 'stack') { const s = stack(p); r = { esc: b(s.esc), fc: s.fc && b(s.fc) }; }
    else if (slot === 'video') { const v = p.sys === 'ws' ? walksnail(p) : p.sys === 'ana' ? vtx(p) : p.id === 'o4pro' ? o4pro() : o4small(p.id === 'o4wide'); r = { cam: v.cam && b(v.cam), mod: b(v.mod), ant: v.ant && b(v.ant), front: v.front }; }
    else if (slot === 'fcam') { const c = microcam(p.sz, p.col, p.sys === 'ws' ? 'CADDXFPV' : p.name.split(' ')[0]); r = { one: b(c), front: 12 }; }
    else r = { one: b(G({ filter, gps, buzzer, goggles, radio, charger, saver, iron, driver: drivers, solder, bag, meter, hand, ruck, act, rx, ant: antenna, battery: () => battery(p, !variant) }[slot](p))) };
    cache.set(key, r);
  }
  return Object.fromEntries(Object.entries(cache.get(key)).filter(([, v]) => v != null).map(([k, v]) => [k, v?.isObject3D ? Object.assign(v.clone(), { userData: { ...v.userData } }) : v]));
}
