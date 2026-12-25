// Scena 3D: construiește fiecare piesă din dimensiunile ei reale (milimetri) și o mișcă între „montat” și „desfăcut”.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- materiale ---------- */
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const weave = canvasTexture(64, 64, (g) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = ((x + y) >> 1) % 2 ? '#3b4047' : '#23262b';
    g.fillRect(x * 8, y * 8, 8, 8);
  }
});
weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
weave.repeat.set(0.05, 0.05);
const mats = new Map();
function mat(color, rough = 0.55, metal = 0, extra) {
  const key = color + rough + '/' + metal + (extra ? JSON.stringify(extra) : '');
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
  return mats.get(key);
}
const carbon = new THREE.MeshStandardMaterial({ map: weave, roughness: 0.42, metalness: 0.25 });
const steel = mat('#d3d8dc', 0.28, 0.95), dark = mat('#1b1e22', 0.6, 0.1), black = mat('#0c0d0f', 0.5, 0.1);
const gold = mat('#d9a441', 0.35, 0.8), copper = mat('#c4713a', 0.4, 0.7), yellow = mat('#f0c21c', 0.5);
const red = mat('#c62f2a', 0.5), wire = mat('#17181a', 0.6), glass = mat('#0b1420', 0.06, 0.4);

/* ---------- forme de bază ---------- */
function mesh(geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true; o.receiveShadow = true;
  return o;
}
const box = (w, h, d, m, x, y, z, r = 0) =>
  mesh(r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (r1, r2, h, m, x, y, z, seg = 32) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m, x, y, z);
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids.flat()); return g; };
function tube(points, r, m) {
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p))), 24, r, 8), m);
}
/** Placă orizontală de grosime h, din contur [x,z]; găurile sunt [x,z,lățime,lungime]. */
function plate(pts, h, m, holes = []) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const [x, z, w, l] of holes) {
    const p = new THREE.Path(), r = Math.min(w, l) / 2, a = w / 2, b = l / 2;
    p.moveTo(x - a + r, -z - b); p.lineTo(x + a - r, -z - b); p.absarc(x + a - r, -z - b + r, r, -Math.PI / 2, 0);
    p.lineTo(x + a, -z + b - r); p.absarc(x + a - r, -z + b - r, r, 0, Math.PI / 2);
    p.lineTo(x - a + r, -z + b); p.absarc(x - a + r, -z + b - r, r, Math.PI / 2, Math.PI);
    p.lineTo(x - a, -z - b + r); p.absarc(x - a + r, -z - b + r, r, Math.PI, Math.PI * 1.5);
    s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 1, curveSegments: 10 });
  g.rotateX(-Math.PI / 2);
  return mesh(g, m);
}
/** Profil [z,y] întins pe lățimea w: carcase cu față înclinată. */
function profile(pts, w, m, bevel = 2) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
  g.translate(0, 0, -(w - 2 * bevel) / 2); g.rotateY(-Math.PI / 2);
  return mesh(g, m);
}
function xt60(m = yellow) {
  return group(box(16, 8, 16, m, 0, 0, 0, 1.5), cyl(1.8, 1.8, 6, gold, -3.6, 0, 9).rotateX(Math.PI / 2), cyl(1.8, 1.8, 6, gold, 3.6, 0, 9).rotateX(Math.PI / 2));
}

/* ---------- cadru ---------- */
export function motorSpots(f) {
  const h = f.wb / 2;
  const k = { x: [[.707, .707], [.707, -.707]], wx: [[.76, .65], [.76, -.65]], sx: [[.75, .66], [.75, -.66]], dc: [[.84, .54], [.68, -.73]] }[f.geo];
  return k.flatMap(([x, z]) => [V(-x * h, 0, z * h), V(x * h, 0, z * h)]);
}
const TOP = 30; // înălțimea plăcii de sus
function frameParts(f) {
  const acc = mat(f.acc || '#5a6066', 0.5, f.acc === '#d9dcdf' ? 0.6 : 0.1), low = new THREE.Group(), up = new THREE.Group();
  const body = [[-17, 78], [17, 78], [21, 60], [21, -52], [15, -76], [-15, -76], [-21, -52], [-21, 60]];
  low.add(plate(body, 2.5, carbon, [[0, 55, 14, 22], [0, -52, 14, 26], [0, 0, 16, 34]]));
  for (const p of motorSpots(f)) {
    const L = Math.hypot(p.x, p.z), a = Math.atan2(p.x, p.z);
    const arm = plate([[-10, 8], [-7.5, L * 0.45], [-6.5, L - 10], [6.5, L - 10], [7.5, L * 0.45], [10, 8]], f.arm, carbon);
    const pad = cyl(14.5, 14.5, f.arm + .6, carbon, 0, f.arm / 2 + .2, L);
    const g = group(arm, pad, cyl(3.6, 3.6, .5, black, 0, f.arm + .7, L));
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(cyl(1.7, 1.7, .5, black, sx * 5.66, f.arm + .7, L + sz * 5.66, 12));
    if (f.acc) g.add(box(15, f.arm + 3, 5, acc, 0, f.arm / 2, L + 14.5, 2));
    g.rotation.y = a; g.position.y = -f.arm;
    low.add(g);
  }
  const post = f.cage ? steel : mat(f.acc || '#8c9298', 0.35, 0.7);
  for (const z of [44, -28, -64]) for (const x of [-16, 16]) low.add(cyl(2.6, 2.6, TOP - 3, post, x, TOP / 2 + 1, z, 16));
  up.add(plate([[-13, 82], [13, 82], [18, 64], [18, -58], [12, -80], [-12, -80], [-18, -58], [-18, 64]], 2, carbon, [[0, 38, 16, 34], [0, -4, 16, 34], [0, -46, 16, 34]]));
  const side = f.cage ? mat('#9aa1a7', 0.35, 0.8) : carbon;
  for (const x of [-14.5, 14.5]) {
    const s = profile([[52, -24], [80, -20], [86, -8], [80, -1], [52, -1]], 2.4, side, .4);
    s.position.x = x; up.add(s);
  }
  if (f.side) for (const x of [-18.6, 18.6]) {
    const s = profile([[40, -23], [40, -3], [-56, -3], [-66, -23]], 2, acc, .4);
    s.position.x = x; up.add(s);
  }
  up.add(box(26, 10, 12, f.acc ? acc : dark, 0, -5, -80, 2));
  return { low, up };
}

/* ---------- motor, elice, stack ---------- */
function motor(m) {
  const R = m.sd / 2 + 3, H = m.sh + 9.5, c1 = mat(m.c1, 0.35, 0.65), c2 = mat(m.c2, 0.35, 0.6), g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const leg = box(6.5, 3, 11, c1, 0, 1.5, 6.5, 1.2), a = group(leg); a.rotation.y = Math.PI / 4 + i * Math.PI / 2; g.add(a);
  }
  g.add(cyl(8, 8, 4, c1, 0, 2.5, 0), cyl(R - 2.6, R - 2.6, H - 6, copper, 0, H / 2 + 1, 0, 24));
  const spin = new THREE.Group();
  spin.add(mesh(new THREE.CylinderGeometry(R, R, m.sh + 3.4, 40, 1, true), c1, 0, H - (m.sh + 3.4) / 2, 0));
  spin.add(cyl(R + .1, R + .1, 1.4, c2, 0, H - m.sh - 2.4, 0, 40));
  const ring = mesh(new THREE.RingGeometry(R - 3, R, 40), c1, 0, H, 0); ring.rotation.x = -Math.PI / 2; spin.add(ring);
  for (let i = 0; i < 9; i++) {
    const s = group(box(1.8, 1.6, R - 2, c2, 0, H - .8, R / 2, 0)); s.rotation.y = i * Math.PI * 2 / 9; spin.add(s);
  }
  spin.add(cyl(5, 5.6, 2.6, c1, 0, H + .4, 0), cyl(2.5, 2.5, 14, steel, 0, H + 7, 0, 16));
  g.add(spin);
  for (const x of [-2.4, 0, 2.4]) g.add(box(1.7, 1.7, 14, wire, x, 1.6, 16, .6));
  g.userData.H = H + 1.7;
  return g;
}
function propeller(p, mirror) {
  const R = p.dia * 25.4 / 2, pitch = p.pitch * 25.4, NR = 18, NC = 6, pos = [], idx = [];
  for (let b = 0; b < p.blades; b++) {
    const base = pos.length / 3, turn = b * Math.PI * 2 / p.blades;
    for (let i = 0; i <= NR; i++) {
      const t = i / NR, r = 5 + (R - 5) * t, chord = (9 + 9.5 * Math.sin(Math.PI * Math.min(1, t * 1.05 + .04) ** .85)) * (t > .86 ? Math.sqrt(Math.max(.02, 1 - ((t - .86) / .14) ** 2)) : 1);
      const tilt = Math.atan(pitch / (2 * Math.PI * Math.max(r, 11))), sweep = 7 * Math.sin(t * Math.PI) - 5 * t * t;
      for (let j = 0; j <= NC; j++) {
        const u = j / NC - .5, c = u * chord + sweep, y = -Math.sin(tilt) * u * chord + (1 - 4 * u * u) * chord * .06;
        const x = Math.cos(tilt) * u * chord + sweep;
        pos.push(r * Math.cos(turn) - x * Math.sin(turn), y, r * Math.sin(turn) + x * Math.cos(turn));
        if (i < NR && j < NC) { const a = base + i * (NC + 1) + j; idx.push(a, a + 1, a + NC + 1, a + 1, a + NC + 2, a + NC + 1); }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = mat(p.col, 0.3, 0, { side: THREE.DoubleSide, transparent: true, opacity: .9 });
  const g = group(mesh(geo, m), cyl(6.6, 6.6, 6.5, m, 0, 0, 0), cyl(2.6, 2.6, 6.8, black, 0, 0, 0, 16));
  if (mirror) g.scale.x = -1;
  return g;
}
const nut = () => group(cyl(4.6, 4.6, 5, mat('#2a2d31', .4, .6), 0, 5.6, 0, 6), cyl(2.5, 2.5, 5.4, steel, 0, 5.8, 0, 12));
function stackParts(s) {
  const big = s.mm === 30, [pcbC, accC] = s.col.split('|'), pcb = mat(pcbC, .5, .15), acc = mat(accC, .55), chip = mat('#08090a', .35), k = s.mm === 30 ? 15.25 : 10;
  const corners = (g, y, h, m) => { for (const x of [-k, k]) for (const z of [-k, k]) g.add(cyl(2.7, 2.7, h, m, x, y, z, 16)); };
  const ew = big ? 44 : 33, ed = big ? 42 : 36, fw = big ? 37 : 28;
  const cut = (w, d, c) => [[-w / 2 + c, d / 2], [w / 2 - c, d / 2], [w / 2, d / 2 - c], [w / 2, -d / 2 + c], [w / 2 - c, -d / 2], [-w / 2 + c, -d / 2], [-w / 2, -d / 2 + c], [-w / 2, d / 2 - c]];
  const esc = group(plate(cut(ew, ed, 5), 1.6, pcb)); corners(esc, 1.4, 5, acc);
  for (let i = -1; i <= 1; i++) for (const x of [-ew / 2 + 3, ew / 2 - 3]) for (const q of [-1, 1]) esc.add(box(4.6, .7, 3, gold, x, 2, q * 9.5 + i * 3.8));
  for (const x of [-ew / 2 + 9, ew / 2 - 9]) for (let z = -2; z <= 2; z++) esc.add(box(5, 1.2, 4.6, chip, x, 2.6, z * 5.6));
  if (s.sink) { esc.add(box(ew - 16, 2, ed - 12, acc, 0, 3.8, 0, .6)); for (let i = -3; i <= 3; i++) esc.add(box(1.4, 2, ed - 12, acc, i * 3.4, 5.4, 0)); }
  esc.add(box(7, .8, 5, gold, -6, 2, -ed / 2 + 3), box(7, .8, 5, gold, 6, 2, -ed / 2 + 3));
  esc.add(tube([[-6, 3, -ed / 2 + 3], [-7, 5, -ed / 2 - 10], [-3.6, 4, -46], [-3.6, 5, -54]], 1.9, wire), tube([[6, 3, -ed / 2 + 3], [7, 5, -ed / 2 - 10], [3.6, 4, -46], [3.6, 5, -54]], 1.9, red));
  const plug = xt60(); plug.position.set(0, 5, -62); plug.rotation.y = Math.PI; esc.add(plug);
  const cap = cyl(5, 5, 20, mat('#23344f', .4, .3), 0, 9, -ed / 2 - 8); cap.rotation.z = Math.PI / 2; esc.add(cap);
  const fc = group(plate(cut(fw, fw, 4), 1.6, pcb)); corners(fc, .8, 5, acc);
  fc.add(box(10, 1.4, 10, chip, 0, 2.4, 0), box(5, 1.2, 5, chip, -9, 2.3, 7), box(4, 1.1, 4, chip, 8, 2.2, 8), box(8, 3, 7, steel, 0, 3, -fw / 2 + 3, 1));
  for (const [x, z] of [[-fw / 2 + 4, 0], [fw / 2 - 4, -2]]) fc.add(box(5, 3.4, 11, mat('#e8e6df', .6), x, 3, z));
  fc.add(box(11, 3.4, 5, mat('#e8e6df', .6), 0, 3, fw / 2 - 4));
  for (let i = -5; i <= 5; i++) fc.add(box(1.4, .5, 1.6, gold, i * 2.2, 1.9, fw / 2 - .6));
  if (s.sink === 2) fc.add(plate(cut(fw, fw, 4), 5, acc, [[0, 0, 12, 18]]).translateY(3));
  return { esc, fc };
}

/* ---------- video și accesorii ---------- */
function videoParts(v) {
  const pro = v.id === 'o4pro', c = pro ? [22.5, 20, 23] : v.id === 'o4' ? [13.4, 12.4, 14] : [20, 14, 18], body = mat('#24272c', .5, .2);
  const R = Math.min(c[0], c[1]) * .4, lens = (r, l, m, z) => { const o = cyl(r, r, l, m, 0, 0, z); o.rotation.x = Math.PI / 2; return o; };
  const cam = group(box(c[0], c[1], c[2] * .7, body, 0, 0, -c[2] * .15, 2), lens(R, c[2] * .35, black, c[2] * .3), lens(R * .82, 1, glass, c[2] * .48), lens(R * .3, 1.4, mat('#31567c', .1, .5), c[2] * .48));
  if (!pro) for (const x of [-1, 1]) cam.add(box(3, 8, 9, mat('#5a6066', .7), x * (c[0] / 2 + 1.6), 0, -2, 1)); // adaptor printat 3D
  const m = pro ? group(box(33.5, 11, 33.5, body, 0, 0, 0, 2.5)) : group(box(30, 1.6, 30, mat('#16181c', .5)), box(22, 3.4, 22, steel, 0, 2.2, 0, 1));
  if (pro) for (let i = -4; i <= 4; i++) m.add(box(1.5, 2.6, 27, body, i * 3.3, 6, 0));
  const ant = new THREE.Group();
  for (const x of pro ? [-1, 1] : [0]) {
    const a = group(tube([[0, 0, 18], [0, 4, 6], [0, 2, 0]], 1, wire), cyl(3.4, 3.4, pro ? 26 : 20, black, 0, 14, -3, 20)); a.rotation.set(-.5, 0, -x * .45); a.position.x = x * 11; ant.add(a);
  }
  return { cam, mod: m, ant, front: c[2] * .5 + 1, cy: 15 };
}
function filterPart(f) {
  const ring = mesh(new THREE.TorusGeometry(9.6, 1.5, 4, 4), mat('#33373d', .35, .7)); ring.rotation.z = Math.PI / 4;
  const pane = cyl(8.4, 8.4, 1, mat(f.col, .05, .3, { transparent: true, opacity: .72 }), 0, 0, 0); pane.rotation.x = Math.PI / 2;
  return group(ring, pane);
}
function gpsPart(g) {
  const [w, d, h] = g.size;
  return group(box(w, 1.4, d, mat('#1b1d21', .5), 0, .7, 0), box(w * .82, h - 1.4, d * .82, mat('#c2a27a', .7), 0, h / 2 + .7, 0, .5), box(w * .5, .3, d * .5, steel, 0, h + .1, 0), cyl(.9, .9, .6, gold, 1.5, h + .3, 1, 12));
}
function buzzerPart(b) {
  const [l, w, h] = b.size;
  if (b.id === 'buz_5v') return group(cyl(4.5, 4.5, 4.5, black, 0, 2.2, 0), cyl(1, 1, .4, steel, 0, 4.6, 0));
  return group(box(l, h * .45, w, mat('#c6d2d8', .25, 0, { transparent: true, opacity: .75 }), 0, h * .22, 0, 1.5), cyl(w * .42, w * .42, h * .6, black, -l * .18, h * .65, 0), cyl(1.2, 1.2, .4, steel, -l * .18, h * .96, 0), box(4, 2, 3, mat('#ff8a3d', .3, 0, { emissive: '#ff6a00', emissiveIntensity: .8 }), l * .32, h * .5, 0, .6));
}
function batteryPart(b, strap = true) {
  const [L, W, H] = b.size, [c1, c2] = b.col.split('|');
  const face = (w, h) => new THREE.MeshStandardMaterial({ roughness: .45, map: canvasTexture(512, Math.round(512 * h / w), (g, cw, ch) => {
    g.fillStyle = c1; g.fillRect(0, 0, cw, ch);
    g.fillStyle = c2; g.beginPath(); g.moveTo(cw * .78, 0); g.lineTo(cw, 0); g.lineTo(cw, ch); g.lineTo(cw * .66, ch); g.fill();
    const L1 = parseInt(c1.slice(1), 16), lum = ((L1 >> 16) * 3 + (L1 >> 8 & 255) * 6 + (L1 & 255)) / 10;
    g.fillStyle = lum > 130 ? '#15171a' : '#fff'; g.font = `800 ${ch * .34}px Figtree, sans-serif`; g.textBaseline = 'middle';
    g.fillText(String(b.mah), cw * .05, ch * .42); g.font = `600 ${ch * .14}px Figtree, sans-serif`; g.fillText(`mAh  6S  ${b.c}C`, cw * .065, ch * .76);
  }) });
  const s = face(L, H), t = face(L, W), end = mat(c1, .5);
  const o = mesh(new THREE.BoxGeometry(L, H, W), [end, end, t, end, s, s], 0, H / 2, 0);
  const g = new THREE.Group(), inner = group(o); inner.rotation.y = Math.PI / 2; g.add(inner);
  g.add(tube([[-5, H * .7, -L / 2], [-6, H * .75, -L / 2 - 12], [-3.6, H * .4, -L / 2 - 20], [-3.6, H * .3, -L / 2 - 28]], 2, wire), tube([[5, H * .7, -L / 2], [6, H * .8, -L / 2 - 12], [3.6, H * .4, -L / 2 - 20], [3.6, H * .3, -L / 2 - 28]], 2, red));
  const plug = xt60(); plug.position.set(0, H * .3, -L / 2 - 34); plug.rotation.y = Math.PI; g.add(plug);
  if (strap) g.add(box(W + 2.4, H + 1.6, 18, mat('#22252a', .9), 0, H / 2 + .2, 0, 1));
  return g;
}

/* ---------- echipamentul de la sol ---------- */
function goggles(p) {
  const shell = mat('#7d848a', .5, .1), soft = mat('#2a2d31', .9), visor = mat('#15191e', .12, .5), g = new THREE.Group();
  if (p.id === 'n3') {
    g.add(box(178, 96, 78, shell, 0, 52, 0, 26), box(150, 62, 16, visor, 0, 50, 36, 8), box(160, 84, 22, soft, 0, 52, -42, 10));
    for (const s of [-1, 1]) { const a = box(15, 62, 7, shell, s * 82, 108, -6, 3); a.rotation.z = -s * .42; g.add(a); }
  } else {
    g.add(box(168, 66, 62, mat('#3b4046', .45, .15), 0, 40, 0, 22), box(120, 22, 40, mat('#8a9197', .6), 0, 84, -14, 10), box(150, 60, 18, soft, 0, 40, -36, 8));
    for (const s of [-1, 1]) {
      const l = cyl(15, 15, 6, visor, s * 40, 40, 32); l.rotation.x = Math.PI / 2; g.add(l);
      const a = tube([[s * 78, 58, 0], [s * 100, 76, 0], [s * 104, 118, 0]], 6, mat('#3b4046', .45)); g.add(a);
      const q = cyl(5, 5, 4, glass, s * 14, 26, 32); q.rotation.x = Math.PI / 2; g.add(q);
    }
  }
  const band = mesh(new THREE.TorusGeometry(74, 8, 8, 40, Math.PI), soft, 0, 48, -44); band.scale.set(1.05, 1, .5); band.rotation.x = -Math.PI / 2; g.add(band);
  return g;
}
function radio() {
  const c = mat('#a9afb4', .55, .1), pts = [[-70, 34], [-40, 44], [40, 44], [70, 34], [84, 6], [88, -46], [74, -54], [54, -26], [-54, -26], [-74, -54], [-88, -46], [-84, 6]];
  const s = new THREE.SplineCurve(pts.concat([pts[0]]).map(([x, y]) => new THREE.Vector2(x, y))).getPoints(90);
  const g = group(plate(s.map((v) => [v.x, -v.y]), 34, c));
  for (const x of [-42, 42]) g.add(cyl(19, 21, 4, black, x, 36, -10), cyl(3, 3, 20, steel, x, 46, -10, 16), cyl(6.5, 5, 6, dark, x, 57, -10, 20));
  g.add(cyl(5, 5, 3, dark, -12, 36, 6), cyl(5, 5, 3, dark, 12, 36, 6), box(20, 2, 6, mat('#e8ebed', .5), 0, 36, -28, 1));
  for (const x of [-56, 56]) g.add(box(22, 12, 14, dark, x, 24, -44, 4));
  return g;
}
function charger(p) {
  const two = p.ch === 2, w = p.id === 'ch_k4' ? 180 : two ? 112 : 106, h = p.id === 'ch_608' ? 34 : p.id === 'ch_k4' ? 58 : two ? 76 : 60, d = p.id === 'ch_k4' ? 170 : 104;
  const g = group(profile([[-d / 2, 2], [d / 2, 2], [d / 2, h * .42], [d * .12, h], [-d / 2, h]], w, mat(p.id === 'd6' || p.id === 'ch_s6' ? '#6d747b' : '#2c3035', .5, .15), 4));
  const a = Math.atan2(h * .58, d * .38), scr = mesh(new THREE.PlaneGeometry(w * .56, d * .32), new THREE.MeshStandardMaterial({ roughness: .3, emissive: '#fff', emissiveIntensity: .75, emissiveMap: canvasTexture(320, 200, (c, W, H) => {
    c.fillStyle = '#0d1b2c'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < p.ch; i++) {
      const cw = W / p.ch; c.fillStyle = i ? '#1f7a5c' : '#1f5fa8'; c.fillRect(i * cw + 8, 8, cw - 16, H - 16);
      c.fillStyle = '#fff'; c.font = '700 44px Figtree, sans-serif'; c.textAlign = 'center'; c.fillText('25,2 V', i * cw + cw / 2, 96); c.font = '600 28px Figtree, sans-serif'; c.fillText('6S LiPo', i * cw + cw / 2, 144);
    }
  }) }));
  scr.material.color.set('#000');
  const mid = V(0, (h * .42 + h) / 2, (d / 2 + d * .12) / 2), n = V(0, d * .38, h * .58).normalize();
  scr.position.copy(mid).addScaledVector(n, 4.6); scr.rotation.x = -(Math.PI / 2 - Math.atan2(h * .58, d * .38)); g.add(scr);
  for (let i = 0; i < p.ch; i++) { const q = xt60(); q.position.set((i - (p.ch - 1) / 2) * w * .34, h * .2, d / 2 + 2); g.add(q); }
  return g;
}
function saver(p) {
  const a = xt60(), b = xt60(); a.position.set(0, 6, 30); b.position.set(0, 6, -30); b.rotation.y = Math.PI;
  return group(box(30, 10, 42, mat(p.id === 'ss' ? '#23539b' : '#2a2c30', .35), 0, 6, 0, 2), box(14, 3, 14, black, 0, 12, 0, 1), cyl(2, 2, 2, mat('#7dd3ff', .3, 0, { emissive: '#49b6ff', emissiveIntensity: 1 }), 9, 12, 14, 12), a, b);
}

/* ---------- unelte ---------- */
function iron(p) {
  const pen = (c) => { const g = group(cyl(7, 8, 104, mat(c, .5, .1), 0, 0, 0, 20), cyl(4, 6.4, 14, steel, 0, 58, 0, 20), cyl(1, 2.6, 34, steel, 0, 80, 0, 16), box(9, 26, 2, mat('#bfe3f5', .2, 0, { emissive: '#4aa3d6', emissiveIntensity: .5 }), 0, 6, 7.4, 1)); g.rotation.x = Math.PI / 2; g.position.y = 8; return g; };
  if (!p.station) return group(pen({ let_si: '#d8dcdf', let_hs: '#33373c', let_b2: '#4d5358', let_ts: '#1d1f22' }[p.id]));
  const base = profile([[-50, 2], [50, 2], [50, 40], [20, 92], [-50, 92]], 90, mat('#2c3035', .5), 4), k = cyl(9, 9, 8, steel, 26, 40, 50); k.rotation.x = Math.PI / 2;
  const hand = pen('#2b7a5c'); hand.position.set(78, 14, 0);
  const scr = box(50, 32, 1, mat('#10283a', .2, 0, { emissive: '#2f86c0', emissiveIntensity: .7 }), -6, 70, 40); scr.rotation.x = -.52;
  return group(base, k, scr, hand, tube([[78, 14, -52], [70, 24, -80], [20, 20, -70], [10, 24, -48]], 3, wire));
}
function drivers(p) {
  const four = p.id !== 'sur_4' && p.id !== 'sur_rot', g = new THREE.Group(), h = mat(p.col, .4, .4), tip = p.id === 'sur_ifly' ? gold : steel;
  for (let i = 0; i < 4; i++) {
    const s = four ? group(cyl(8, 8, 62, h, 0, 0, 0, 12), cyl(9, 9, 5, h, 0, -30, 0, 12), cyl(i === 3 ? 5 : 1.6 + i * .5, i === 3 ? 5 : 1.6 + i * .5, 74, tip, 0, 66, 0, 12))
      : i ? group(cyl(1.4 + i * .4, 1.4 + i * .4, 44, steel, 0, 0, 0, 6)) : group(cyl(9, 9, 100, h, 0, 0, 0, 16), cyl(4, 6, 12, steel, 0, 55, 0, 12), cyl(1.5, 1.5, 40, steel, 0, 76, 0, 6));
    s.rotation.x = -Math.PI / 2; s.position.set((i - 1.5) * 25, 9, four ? 20 : 20 - (i ? 10 : 0)); g.add(s);
  }
  return g;
}
function solder() {
  const t = cyl(9, 9, 82, mat('#dfe9ee', .15, 0, { transparent: true, opacity: .45 }), 0, 0, 0), cap = cyl(9.6, 9.6, 14, mat('#2464c0', .5), 0, 46, 0), g = group(t, cap);
  for (let i = -8; i <= 8; i++) { const r = mesh(new THREE.TorusGeometry(6, .8, 6, 24), steel, 0, i * 4, 0); r.rotation.x = Math.PI / 2; g.add(r); }
  const o = group(g); g.rotation.x = Math.PI / 2; g.rotation.z = .5; g.position.y = 10; return o;
}
function bag(p) {
  const m = mat(p.col, p.id === 'gea_guard' ? .35 : .9, p.id === 'gea_guard' ? .35 : 0), flat = p.id === 'gea_guard', w = flat ? 190 : 200, h = flat ? 130 : 150, d = flat ? 60 : 88;
  const g = group(box(w, h, d, m, 0, h / 2, 0, 14), box(w * .97, 3, d + 1.5, mat(p.id === 'gea_tor' ? '#d6d93a' : '#15171a', .6), 0, h * .8, 0, 1));
  g.add(tube([[-34, h - 2, 0], [-30, h + 20, 0], [30, h + 20, 0], [34, h - 2, 0]], 5, dark), box(60, 26, 1.6, mat(flat ? '#c8322b' : '#e8ebed', .6), 0, h * .42, d / 2 + .6, .5));
  return g;
}

/* ---------- scena ---------- */
export const VIEWS = { drona: 0, sol: 9, unelte: 18 };
export function createScene(canvas, { onPick, onHover, onFrame }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .95;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .75;
  const sun = new THREE.DirectionalLight('#fff1dc', 2.6), rim = new THREE.DirectionalLight('#b9d3ea', 1.1);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0006;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 });
  scene.add(sun, sun.target, rim, rim.target, new THREE.HemisphereLight('#cfe2f0', '#20262c', .55));
  // atelierul: masă, covoraș gradat pentru fiecare zonă și panou perforat în spate
  scene.background = new THREE.Color('#0e1216'); scene.fog = new THREE.Fog('#0e1216', 7, 17);
  const flat = (w, h, m, x, y, z) => { const o = mesh(new THREE.PlaneGeometry(w, h), m, x, y, z); o.castShadow = false; scene.add(o); return o; };
  const lamp = (map) => new THREE.MeshLambertMaterial({ map });
  flat(60, 16, new THREE.MeshLambertMaterial({ color: '#1d242b' }), 9, -.635, 0).rotation.x = -Math.PI / 2;
  const matTex = canvasTexture(1400, 1000, (g, w, h) => {
    g.fillStyle = '#183640'; g.fillRect(0, 0, w, h);
    for (let i = 0; i <= 28; i++) for (const v of [0, 1]) {
      const p = i * 50, big = i % 4 === 0; if (v && p > h) continue;
      g.strokeStyle = big ? 'rgba(205,232,240,.26)' : 'rgba(205,232,240,.09)'; g.lineWidth = big ? 2.5 : 1.5;
      g.beginPath(); v ? (g.moveTo(0, p), g.lineTo(w, p)) : (g.moveTo(p, 0), g.lineTo(p, h)); g.stroke();
    }
    g.strokeStyle = 'rgba(205,232,240,.36)'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
  });
  for (const x of Object.values(VIEWS)) flat(5.6, 4, lamp(matTex), x, -.625, 0).rotation.x = -Math.PI / 2;
  const glowTex = canvasTexture(256, 128, (g, w, h) => { const k = g.createRadialGradient(w / 2, 0, 4, w / 2, 0, h); k.addColorStop(0, '#6b4d2c'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(0, 0, w, h); });
  const peg = canvasTexture(64, 64, (g) => { g.fillStyle = '#2b343d'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#0d1115'; g.beginPath(); g.arc(32, 32, 7, 0, 7); g.fill(); });
  peg.wrapS = peg.wrapT = THREE.RepeatWrapping; peg.repeat.set(150, 20);
  flat(60, 8, lamp(peg), 9, 3.36, -3.6);
  // raft cu cutii, bandă de lumină și scule agățate; se repetă în spatele fiecărei zone
  const bins = ['#53301f', '#23394a', '#3a4149', '#2a4238', '#4b3d22'];
  for (const x of Object.values(VIEWS)) {
    const back = new THREE.Group(); back.position.set(x, 0, -3.6); scene.add(back);
    const w = (o) => { o.castShadow = false; back.add(o); return o; };
    w(box(7.4, .07, .7, mat('#59442f', .8), 0, 1.36, .35)); w(box(7, .035, .05, mat('#fff', .5, 0, { emissive: '#ffe2b8', emissiveIntensity: 1.5 }), 0, 1.3, .62));
    for (let i = 0; i < 9; i++) { w(box(.62, .34 + (i % 3) * .05, .5, mat(bins[(i * 3 + x) % 5], .7), -3.2 + i * .8, 1.57 + (i % 3) * .025, .34, .04)); w(box(.3, .12, .01, mat('#8b949b', .8), -3.2 + i * .8, 1.56, .6)); }
    const glow = w(mesh(new THREE.PlaneGeometry(9, 2.6), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: glowTex }), 0, .3, .02)); glow.receiveShadow = false;
    for (let i = 0; i < 7; i++) {
      const long = .62 + (i % 3) * .16, tx = -2.7 + i * .9, handle = mat(['#6b3420', '#75602a', '#2c4a5e'][i % 3], .5);
      if (i % 2) { w(cyl(.035, .035, long, steel, tx, .9 - long / 2, .1, 10)); w(cyl(.075, .085, .34, handle, tx, .9 - long - .12, .1, 12)); }
      else for (const q of [-1, 1]) { const a = w(box(.06, long, .05, q > 0 ? handle : mat('#8c9298', .4, .7), tx + q * .07, .62, .1, .02)); a.rotation.z = q * .16; }
    }
  }
  const root = new THREE.Group(); root.scale.setScalar(.01); scene.add(root);
  const lineGeo = new THREE.BufferGeometry(), lines = new THREE.LineSegments(lineGeo, new THREE.LineDashedMaterial({ color: '#ffffff', transparent: true, opacity: .38, dashSize: 4, gapSize: 4 }));
  lines.frustumCulled = false; root.add(lines);
  const ctl = new OrbitControls(camera, canvas);
  Object.assign(ctl, { enableDamping: !calm, dampingFactor: .08, minDistance: 1.4, maxDistance: 14, maxPolarAngle: 1.75, enablePan: false, rotateSpeed: .8 });
  canvas.style.touchAction = 'none';

  let pieces = [], explode = 1, step = null, view = 'drona', inset = { l: 0, r: 0, t: 0, b: 0 }, size = [1, 1], dirty = 2, glide = null, picked = null;
  const kept = new Map();
  const add = (slot, key, obj, home, out, extra = {}) => {
    const holder = new THREE.Group(); holder.add(obj); holder.userData.piece = null;
    const b = new THREE.Box3().setFromObject(holder), e = kept.has(key) ? kept.get(key) : explode;
    const p = { slot, key, obj: holder, home, out, e, pop: 1, box: b, ...extra };
    holder.userData.piece = p; root.add(holder); pieces.push(p); return p;
  };
  const wake = () => { dirty = 3; };

  /** b: piesa pentru fiecare loc (sau null); n: numărul de baterii; changed: locul abia schimbat */
  function build(b, n, changed) {
    for (const p of pieces) {
      kept.set(p.key, p.e); root.remove(p.obj);
      p.obj.traverse((o) => { o.geometry?.dispose(); if (Array.isArray(o.material)) o.material.forEach((m) => { if (m.map) { m.map.dispose(); m.dispose(); } }); });
    }
    pieces = [];
    const f = b.frame, spots = motorSpots(f), fr = frameParts(f), st = stackParts(b.stack), vid = videoParts(b.video);
    add('frame', 'low', fr.low, V(0, 0, 0), V(0, 0, 0));
    add('frame', 'up', fr.up, V(0, TOP, 0), V(0, 74, 0));
    spots.forEach((s, i) => {
      const m = motor(b.motor), a = Math.atan2(s.x, s.z), dir = V(s.x, 0, s.z).normalize(); m.rotation.y = a + Math.PI;
      add('motor', 'motor' + i, m, s.clone().setY(.7), dir.clone().multiplyScalar(14).setY(34));
      const pr = propeller(b.prop, i === 0 || i === 3), y = m.userData.H + 3.4; pr.rotation.y = i * .7 + .3;
      add('prop', 'prop' + i, group(pr, nut()), s.clone().setY(.7 + y), dir.clone().multiplyScalar(14).setY(66), { spin: pr, dirn: i === 0 || i === 3 ? 1 : -1 });
    });
    add('stack', 'esc', st.esc, V(0, 5, 0), V(0, 20, 0));
    add('stack', 'fc', st.fc, V(0, 14, 0), V(0, 34, 0));
    add('video', 'mod', vid.mod, V(0, 13, -40), V(0, 30, -52));
    add('video', 'ant', vid.ant, V(0, 22, -82), V(0, 30, -66));
    add('video', 'cam', vid.cam, V(0, vid.cy, 70), V(0, 22, 46));
    if (b.filter) add('filter', 'filter', filterPart(b.filter), V(0, vid.cy, 71 + vid.front), V(0, 22, 74));
    if (b.gps) add('gps', 'gps', gpsPart(b.gps), V(0, TOP + 2.4, -66), V(0, 104, -34));
    if (b.buzzer) add('buzzer', 'buzzer', buzzerPart(b.buzzer), V(0, 4, 38), V(-62, 20, 34));
    add('battery', 'battery', batteryPart(b.battery), V(0, TOP + 2.6, 4), V(0, 126, 0));
    // la sol
    const X = VIEWS.sol * 100, none = V(0, 0, 0), y0 = -61;
    const put = (slot, key, obj, x, z, ry = 0) => { obj.rotation.y += ry; add(slot, key, obj, V(x, y0, z), V(0, 12, 0), { still: true }); };
    put('goggles', 'goggles', goggles(b.goggles), X - 34, -72, 0);
    put('radio', 'radio', radio(), X - 96, 62, .1);
    put('charger', 'charger', charger(b.charger), X + 140, 6, -.3);
    for (let i = 0; i < Math.min(n, 8); i++) put('battery', 'sol' + i, batteryPart(b.battery, false), X, 0);
    pieces.filter((p) => p.key.startsWith('sol')).forEach((p, i) => { p.home.set(X + 28 + (i % 2) * 50 - 2, y0 + Math.floor(i / 2) * (b.battery.size[2] + 1.5), 72); });
    if (b.saver) put('saver', 'saver', saver(b.saver), X - 168, -34, .5);
    // unelte
    const U = VIEWS.unelte * 100;
    if (b.iron) put('iron', 'iron', iron(b.iron), U - 62, 56, 2.5);
    if (b.driver) put('driver', 'driver', drivers(b.driver), U + 66, 46, -.3);
    if (b.solder) put('solder', 'solder', solder(), U - 128, -10, .4);
    if (b.bag) put('bag', 'bag', bag(b.bag), U + 6, -78, .12);
    if (changed) for (const p of pieces) if (p.slot === changed && !calm) p.pop = .2;
    wake();
  }

  /* camera */
  const HOME = { drona: [V(0, .55, 0), 1.92, [.62, .36]], sol: [V(9, -.1, 0), 1.75, [.12, .5]], unelte: [V(18, -.1, 0), 1.6, [.1, .5]] };
  function goal() {
    const [t, r, [az, el]] = HOME[view], free = [Math.max(80, size[0] - inset.l - inset.r), Math.max(80, size[1] - inset.t - inset.b)];
    const target = t.clone(); let rad = r;
    if (view === 'drona') { target.y = .06 + .5 * explode; rad = 1.42 + .4 * explode; }
    const half = Math.tan(camera.fov * Math.PI / 360), need = Math.max((view === 'drona' ? .84 : .9) / (half * free[1] / size[1]), 1 / (half * free[0] / size[1]));
    const d = rad * need;
    return { target, d, az, el };
  }
  function frameView(instant, keepAngle) {
    const g = goal(), off = camera.position.clone().sub(ctl.target), sph = new THREE.Spherical().setFromVector3(off);
    if (!keepAngle) { sph.theta = g.az; sph.phi = Math.PI / 2 - g.el; }
    sph.radius = g.d; ctl.maxDistance = g.d * 1.7; scene.fog.near = g.d + 1.5; scene.fog.far = g.d + 11;
    const pos = V().setFromSpherical(sph).add(g.target);
    if (instant || calm) { camera.position.copy(pos); ctl.target.copy(g.target); glide = null; } else glide = { p0: camera.position.clone(), t0: ctl.target.clone(), pos, target: g.target, k: 0 };
    wake();
  }
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    size = [w, h]; renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.setViewOffset(w, h, (inset.r - inset.l) / 2, (inset.b - inset.t) / 2, w, h); wake();
  }

  /* selecție */
  const ray = new THREE.Raycaster(), hitAt = (e) => {
    const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    for (const h of ray.intersectObjects(pieces.filter((p) => p.obj.visible).map((p) => p.obj), true)) { let o = h.object; while (o && !o.userData.piece) o = o.parent; if (o) return o.userData.piece; }
    return null;
  };
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; glide = null; wake(); });
  canvas.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) { const p = hitAt(e); picked = p?.key ?? null; onPick(p?.slot ?? null); } down = null; wake(); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) { const p = hitAt(e); canvas.style.cursor = p ? 'pointer' : 'grab'; onHover(p?.slot ?? null); } });
  canvas.addEventListener('pointerleave', () => onHover(null));
  canvas.addEventListener('wheel', () => { glide = null; wake(); }, { passive: true });
  ctl.addEventListener('change', wake);

  const corner = V();
  /** Dreptunghiul de pe ecran al piesei dintr-un loc: piesa atinsă sau cea mai apropiată de cameră. */
  function rect(slot, list = pieces) {
    const mine = list.filter((p) => p.slot === slot && p.obj.visible && Math.abs(p.obj.position.x / 100 - VIEWS[view]) < 4);
    if (!mine.length) return null;
    const lead = { video: 'cam', frame: 'low' }[slot], many = slot === 'motor' || slot === 'prop' || slot === 'battery', set = lead ? [mine.find((p) => p.key === picked) || mine.find((p) => p.key === lead)] : many ? [mine.find((p) => p.key === picked) || mine.reduce((a, b) => camera.position.distanceTo(b.obj.getWorldPosition(corner)) < camera.position.distanceTo(a.obj.getWorldPosition(corner.clone())) ? b : a)] : mine;
    const o = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    for (const p of set) { p.obj.updateWorldMatrix(true, false); for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? p.box.max.x : p.box.min.x, i & 2 ? p.box.max.y : p.box.min.y, i & 4 ? p.box.max.z : p.box.min.z).applyMatrix4(p.obj.matrixWorld).project(camera);
      const x = (corner.x + 1) / 2 * size[0], y = (1 - corner.y) / 2 * size[1]; o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); o.y0 = Math.min(o.y0, y); o.y1 = Math.max(o.y1, y);
    } }
    return o;
  }

  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    let moving = false;
    for (const p of pieces) {
      let want = p.still ? 0 : explode, show = true;
      if (step && !p.still) { show = step.done.includes(p.slot) || step.now.includes(p.slot); want = step.now.includes(p.slot) && !step.seated ? 1 : 0; if (p.key === 'up' && !step.lid) { show = false; } }
      if (p.obj.visible !== show) { p.obj.visible = show; if (show) p.e = calm ? want : 1; moving = true; }
      const k = calm ? 1 : 1 - Math.exp(-dt * 7);
      if (Math.abs(p.e - want) > .001) { p.e += (want - p.e) * k; moving = true; } else p.e = want;
      if (p.pop < 1) { p.pop = Math.min(1, p.pop + dt * 3); moving = true; }
      p.obj.position.copy(p.home).addScaledVector(p.out, p.still ? p.e : p.e); p.obj.scale.setScalar(p.pop < 1 ? 1 - Math.pow(1 - p.pop, 3) * .9 : 1);
      if (p.spin && !calm && p.e < .01 && (!step || step.fly)) { p.spin.rotation.y += p.dirn * dt * (step?.fly ? 26 : 1.4); moving = true; }
    }
    if (glide) { glide.k = Math.min(1, glide.k + dt * 1.5); const q = 1 - Math.pow(1 - glide.k, 3); camera.position.lerpVectors(glide.p0, glide.pos, q); ctl.target.lerpVectors(glide.t0, glide.target, q); if (glide.k === 1) glide = null; moving = true; }
    if (ctl.update()) moving = true;
    if (!moving && !dirty) return;
    if (dirty) dirty--;
    const pts = [];
    for (const p of pieces) if (!p.still && p.obj.visible && p.e > .04 && p.out.lengthSq()) { const h = p.home, c = p.obj.position; pts.push(h.x, h.y, h.z, c.x, c.y, c.z); }
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); lines.computeLineDistances();
    const x = VIEWS[view]; sun.position.set(x + 2.6, 6, 3.4); sun.target.position.set(x, 0, 0); rim.position.set(x - 4, 2.4, -4); rim.target.position.set(x, 0, 0);
    camera.updateMatrixWorld(); renderer.render(scene, camera); onFrame(rect);
  }
  new ResizeObserver(() => { layout(); frameView(true, true); }).observe(canvas);
  camera.position.set(3, 2, 4); layout(); frameView(true); requestAnimationFrame(tick);

  return {
    build, wake,
    explode(v) { explode = v; if (view === 'drona' && !step) frameView(false, true); wake(); },
    view(v) { view = v; picked = null; frameView(false); },
    inset(i, instant) { if (['l', 'r', 't', 'b'].every((k) => inset[k] === i[k])) return; inset = i; layout(); frameView(instant, true); },
    step(s) { step = s; wake(); },
    unpick() { picked = null; wake(); },
    reset() { frameView(false); },
  };
}
