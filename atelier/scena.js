// Scena 3D: atelierul, lumina, efectele, piesele desfăcute, peretele cu builduri salvate, camera și mișcarea.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FX, mat, maps, canvasTexture, setTextures } from './materiale.js';
import { model, bake, motorSpots, TOP, FIT } from './modele.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const VIEWS = { perete: -9, drona: 0, sol: 9, unelte: 18 };
const TABLE = -.635, WALL = -4.4;
// Mișcarea: orice drum durează 0,8 s, pornește și se oprește lin și nu e întrerupt. Ce ceri între timp așteaptă la rând.
const DUR = .8, ease = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;

/** Reflexia mesei: scena oglindită, încețoșată după rugozitatea mesei și mai puternică la unghi mic (Fresnel). */
const MIRROR = {
  name: 'Reflexie', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tRough: { value: null }, uX: { value: 0 }, uK: { value: 1 } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
    void main() { vUv = textureMatrix * vec4(position, 1.); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform sampler2D tDiffuse, tRough; uniform float uX, uK; varying vec4 vUv; varying vec3 vW;
    void main() {
      vec2 uv = vUv.xy / vUv.w; float r = texture2D(tRough, vW.xz * .55).g, a0 = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283;
      vec3 s = vec3(0.); float wide = mix(.003, .02, r);
      for (int i = 0; i < 14; i++) { float a = a0 + float(i) * 2.39996, d = sqrt((float(i) + .5) / 14.) * wide; s += min(texture2D(tDiffuse, uv + vec2(cos(a) * .7, sin(a) * 1.5) * d).rgb, vec3(3.)); }
      vec3 v = normalize(cameraPosition - vW); float f = .055 + .6 * pow(1. - clamp(v.y, 0., 1.), 4.);
      float fade = smoothstep(4.6, 1.4, length(vec2((vW.x - uX) * .8, vW.z)));
      gl_FragColor = vec4(s / 14. * f * fade * uK * (1.35 - r * .6), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function createScene(canvas, { onPick, onHover, onFrame, onSlow, onWall }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; // umbrele se refac doar când se mișcă ceva: vezi moved()
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .04, 60);
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environment = env; scene.environmentIntensity = .5;
  const sun = new THREE.DirectionalLight('#fff0da', 2.7), rim = new THREE.DirectionalLight('#bdd2e4', 1.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 1; sun.shadow.bias = -.0004; sun.shadow.normalBias = .004;
  Object.assign(sun.shadow.camera, { left: -2.7, right: 2.7, top: 2.7, bottom: -2.7, near: 1, far: 14 });
  scene.add(sun, sun.target, rim, rim.target, new THREE.HemisphereLight('#cbd8e2', '#1a1d20', .45));
  scene.background = new THREE.Color('#0b0f12'); scene.fog = new THREE.Fog('#0b0f12', 7, 17);

  /* ---------- atelierul ---------- */
  const dim = (m) => { m.envMap = env; m.envMapIntensity = .16; m.userData.rim = 0; return m; };
  const flat = (w, h, m, x, y, z, k = 1) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; if (k !== 1) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * k, uv.getY(i) * h * k); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; scene.add(o); return o; };
  flat(80, 24, dim(mat('#2a2f34', 'bench', .62)), 4.5, TABLE, 3, .55).rotation.x = -Math.PI / 2;
  const cut = canvasTexture(1400, 1000, (g, w, h) => {
    g.fillStyle = '#16343c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i <= 28; i++) for (const v of [0, 1]) { const p = i * 50, big = i % 4 === 0; if (v && p > h) continue; g.strokeStyle = big ? 'rgba(205,232,240,.24)' : 'rgba(205,232,240,.08)'; g.lineWidth = big ? 2.5 : 1.5; g.beginPath(); v ? (g.moveTo(0, p), g.lineTo(w, p)) : (g.moveTo(p, 0), g.lineTo(p, h)); g.stroke(); }
    g.strokeStyle = 'rgba(205,232,240,.34)'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
  });
  const rubberN = maps('bench').normalMap.clone(), rubberR = maps('bench').roughnessMap.clone(); rubberN.repeat.set(7, 5); rubberR.repeat.set(3, 2);
  const matM = dim(new THREE.MeshStandardMaterial({ map: cut, roughness: .95, normalMap: rubberN, roughnessMap: rubberR, normalScale: new THREE.Vector2(.5, .5) }));
  for (const x of [VIEWS.drona, VIEWS.sol, VIEWS.unelte]) flat(5.6, 4, matM, x, -.625, 0).rotation.x = -Math.PI / 2;
  const mirror = new Reflector(new THREE.PlaneGeometry(9.6, 7), { shader: MIRROR, textureWidth: 512, textureHeight: 512, multisample: 0 });
  Object.assign(mirror.material, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mirror.material.uniforms.tRough.value = maps('bench').roughnessMap; mirror.rotation.x = -Math.PI / 2; mirror.renderOrder = -1; scene.add(mirror);
  const reflect = mirror.onBeforeRender; mirror.onBeforeRender = (r, s, c) => { if (s.overrideMaterial) return; outline(false); reflect(r, s, c); outline(true); };
  // panoul perforat, raftul cu cutii, banda de lumină și sculele agățate: construite în mm, topite, apoi repetate în spatele fiecărei zone
  const B = (g, w, h, d, m, x, y, z, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); return o; };
  const C = (g, r1, r2, h, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 16), m); o.position.set(x, y, z); g.add(o); return o; };
  const back = new THREE.Group(), wood = dim(mat('#ffffff', 'wood', .75)), steel = mat('#a9adb1', 'brushed', .4, 1), hook = dim(mat('#34383c', 'anod', .5, .7));
  const peg = dim(mat('#39434c', 'peg', .8)); B(back, 900, 800, 2, peg, 0, 336, -1); B(back, 740, 7, 70, wood, 0, 136, 35); B(back, 700, 3.4, 4, mat('#fff', null, .5, 0, { emissive: '#ffdcae', emissiveIntensity: 3.4 }), 0, 131, 62); B(back, 706, 2, 8, hook, 0, 133.6, 62);
  ['#6a3b26', '#2a4659', '#474f57', '#33513f', '#5f4d2a', '#2a4659', '#6a3b26', '#33513f', '#474f57'].forEach((c, i) => {
    const m = dim(mat(c, 'plastic', .6)), h = 34 + (i % 3) * 5, x = -320 + i * 80; B(back, 62, h, 3, m, x, 139.5 + h / 2, 57); B(back, 62, h + 8, 3, m, x, 143.5 + h / 2, 12); for (const s of [-30, 30]) B(back, 3, h, 46, m, x + s, 139.5 + h / 2, 34); B(back, 56, 5, 44, hook, x, 139.5 + h * .6, 34); B(back, 30, 12, 1, dim(mat('#aab2b8', 'plastic', .8)), x, 156, 59);
  });
  for (let i = 0; i < 7; i++) {
    const long = 62 + (i % 3) * 16, x = -270 + i * 90, h = dim(mat(['#8a4226', '#94762f', '#2f5570'][i % 3], 'rubber', .55)); C(back, 1.6, 1.6, 12, hook, x, 92, 6).rotation.x = Math.PI / 2;
    if (i % 2) { C(back, 3.2, 3.2, long, steel, x, 90 - long / 2, 10); C(back, 7, 8.6, 34, h, x, 78 - long, 10); C(back, 8.8, 7.4, 6, h, x, 58 - long, 10); }
    else for (const q of [-1, 1]) { B(back, 6, long * .55, 6, h, x + q * 10, 46, 10, q * .16); B(back, 5, long * .4, 5, steel, x - q * 3, 46 + long * .42, 10, q * .12); }
  }
  const shelf = bake(back); shelf.scale.setScalar(.01);
  const glowTex = canvasTexture(256, 128, (g, w, h) => { const k = g.createRadialGradient(w / 2, 0, 4, w / 2, 0, h); k.addColorStop(0, '#7a5429'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(0, 0, w, h); });
  const spill = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: glowTex }), spills = [];
  // peretele cu builduri: același panou, cu o bandă de lumină sus și cuie pentru drone
  const rack = new THREE.Group(), pegs = []; B(rack, 900, 800, 2, peg, 0, 336, -1); B(rack, 720, 8, 26, wood, 0, 432, 13); B(rack, 700, 3.4, 4, mat('#fff', null, .5, 0, { emissive: '#ffdcae', emissiveIntensity: 3.4 }), 0, 426, 20);
  for (const x of [-18, -9, 0, 9, 18, 27]) {
    const wall = x === VIEWS.perete, s = wall ? bake(rack) : shelf.clone(); s.scale.setScalar(.01); s.position.set(x, 0, WALL); s.traverse((o) => { o.castShadow = false; }); scene.add(s);
    const g = flat(9, wall ? 5 : 2.6, spill, x, wall ? 1.75 : 0, WALL + .03); g.receiveShadow = false; spills.push(g);
  }
  // ceilalți pereți: camera rămâne mereu în încăpere
  const plain = dim(mat('#20262b', 'plastic', .9)); flat(80, 9, plain, 4.5, 3.4, 15).rotation.y = Math.PI; for (const q of [-1, 1]) flat(24, 9, plain, 4.5 - q * 26.9, 3.4, 5).rotation.y = q * Math.PI / 2;
  const ROOM = { x: [-21.8, 30.8], y: [TABLE + .14, 7], z: [WALL + .85, 14] };

  const root = new THREE.Group(); root.scale.setScalar(.01); scene.add(root);
  const lineGeo = new THREE.BufferGeometry(), lines = new THREE.LineSegments(lineGeo, new THREE.LineDashedMaterial({ color: '#ffffff', transparent: true, opacity: .34, dashSize: 4, gapSize: 4 }));
  lines.frustumCulled = false; root.add(lines);
  canvas.style.touchAction = 'none';

  /* ---------- efecte ---------- */
  let fx = { tex: 1, ao: 1, shadow: 1, mirror: 1, rim: 1, sss: 1, bloom: 1, aces: 1, px: 2 }, composer = null, built = '', ao, bloom;
  function chain() {
    composer?.dispose(); composer = null; if (!fx.ao && !fx.bloom) return;
    const [w, h] = size, pr = renderer.getPixelRatio();
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4, stencilBuffer: true })); composer.setPixelRatio(pr); composer.addPass(new RenderPass(scene, camera));
    if (fx.ao) { ao = new GTAOPass(scene, camera, w, h); ao.updateGtaoMaterial({ radius: .16, distanceExponent: 1.4, thickness: .5, scale: 1.25, samples: 12, distanceFallOff: 1 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 }); const r = ao.render.bind(ao); ao.render = (...a) => { const hide = [mirror, ...spills]; outline(false); for (const o of hide) o.visible = false; r(...a); outline(true); for (const o of hide) o.visible = true; mirror.visible = !!fx.mirror; }; composer.addPass(ao); }
    if (fx.bloom) { bloom = new UnrealBloomPass(new THREE.Vector2(w, h), .32, .5, 1.7); composer.addPass(bloom); }
    composer.addPass(new OutputPass()); composer.setSize(w, h);
  }
  function setFx(next) {
    fx = { ...fx, ...next }; FX.rim.value = fx.rim ? 1 : 0; FX.sss.value = fx.sss ? 1 : 0; setTextures(!!fx.tex); mirror.visible = !!fx.mirror; sun.castShadow = !!fx.shadow;
    renderer.toneMapping = fx.aces ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping; renderer.toneMappingExposure = fx.aces ? .82 : .7; renderer.setPixelRatio(Math.min(devicePixelRatio, fx.px)); warm = 0; stamp = []; layout();
  }

  /* ---------- conturul piesei alese: o siluetă puțin mai mare, desenată doar în afara piesei ---------- */
  const hullOn = [], hullW = { value: 0 }, hullS = { value: new THREE.Vector2(1, 1) };
  const maskM = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }), hullM = new THREE.ShaderMaterial({
    uniforms: { uW: hullW, uS: hullS }, depthWrite: false, depthTest: false, transparent: true, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc,
    vertexShader: 'uniform float uW; uniform vec2 uS; void main() { vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); vec2 n = (projectionMatrix * vec4(normalMatrix * normal, 0.)).xy; p.xy += normalize(n + 1e-5) * uW * 2. / uS * p.w; gl_Position = p; }',
    fragmentShader: 'void main() { gl_FragColor = vec4(1., .54, .24, 1.); }',
  });
  function outline(on) { for (const h of hullOn) h.visible = on; }
  function setHulls(slot) {
    for (const h of hullOn) h.removeFromParent(); hullOn.length = 0;
    for (const p of pieces) if (p.slot === slot && !p.ghost && !p.dying) { const h = new THREE.Group(); p.inner.updateMatrixWorld(true); p.inner.traverse((o) => { if (o.isMesh) for (const [m, n] of [[maskM, 50], [hullM, 51]]) { const c = new THREE.Mesh(o.geometry, m); c.renderOrder = n; c.matrixAutoUpdate = false; o.updateWorldMatrix(true, false); c.matrix.copy(p.obj.matrixWorld.clone().invert().multiply(o.matrixWorld)); h.add(c); } }); p.obj.add(h); hullOn.push(h); }
  }

  /* ---------- piesele ---------- */
  let pieces = [], explode = 1, ex = calm ? 1 : 0, exV = 0, step = null, view = 'drona', inset = { l: 0, r: 0, t: 0, b: 0 }, size = [1, 1], dirty = 2, picked = null, close = null, warm = 0, slow = 0, busy = 0, later = null, sel = null, hot = null, probe = null, first = true;
  const clouds = new Map();
  const wake = () => { dirty = 3; };

  /* ---------- ce se repetă (motoare, elice, baterii) se desenează dintr-o singură comandă ---------- */
  const crowds = new THREE.Group(); let stamp = [], hold = true, veil = true; scene.add(crowds);
  function gather() {
    for (const c of crowds.children) c.dispose(); crowds.clear(); const by = new Map(); stamp = [];
    for (const p of pieces) if (!p.ghost) p.inner.traverse((o) => { if (!o.isMesh || o.material.transparent) return; o.layers.set(0); const k = o.geometry.id + '|' + o.material.id; (by.get(k) || by.set(k, []).get(k)).push([o, p]); });
    for (const list of by.values()) if (list.length > 1) {
      const [o] = list[0], c = new THREE.InstancedMesh(o.geometry, o.material, list.length); c.castShadow = o.castShadow; c.receiveShadow = o.receiveShadow; c.userData.list = list; crowds.add(c);
      for (const [q] of list) q.layers.set(1); // originalul rămâne pentru atingeri și contur, dar nu se mai desenează
    }
  }
  /** Adevărat dacă s-a mișcat ceva ce lasă umbră, sau lumina. Rotirea camerei nu schimbă umbrele. */
  function moved(lit) {
    const now = [lit, sun.position.x, sun.position.y, sun.position.z, sun.target.position.x, sun.target.position.y, sun.target.position.z];
    for (const p of pieces) now.push(p.obj.visible ? 1 : 0, p.obj.position.x, p.obj.position.y, p.obj.position.z, p.obj.scale.x, p.spin ? p.spin.rotation.y : 0);
    for (const h of hung.values()) now.push(h.g.position.x, h.g.position.y, h.g.scale.x);
    if (now.length === stamp.length && now.every((v, i) => v === stamp[i])) return false; stamp = now; return true;
  }
  function settle() {
    root.updateMatrixWorld(true);
    for (const c of crowds.children) { let n = 0; for (const [o, p] of c.userData.list) if (p.obj.visible) c.setMatrixAt(n++, o.matrixWorld); c.count = n; c.visible = n > 0; c.instanceMatrix.needsUpdate = true; if (n) c.computeBoundingSphere(); }
  }
  /** Înainte de primul cadru: compilează toate materialele și trimite plăcii video toate piesele, în spatele ecranului de pornire. */
  async function ready() {
    try {
      for (const t of [composer ? composer.readBuffer : null, fx.mirror ? mirror.getRenderTarget() : undefined]) if (t !== undefined) { renderer.setRenderTarget(t); await Promise.race([renderer.compileAsync(scene, camera), new Promise((ok) => setTimeout(ok, 8000))]); }
      renderer.setRenderTarget(null); const cut = []; scene.traverse((o) => { if (o.frustumCulled) { cut.push(o); o.frustumCulled = false; } });
      setHulls('frame'); aim(); settle(); renderer.shadowMap.needsUpdate = true; camera.updateMatrixWorld(); composer ? composer.render(0) : renderer.render(scene, camera);
      for (const o of cut) o.frustumCulled = true; setHulls(sel);
    } catch (e) { console.warn(e); renderer.setRenderTarget(null); }
    stamp = []; hold = false; last = performance.now(); wake();
  }
  // piesele pe care e probabil să le alegi se construiesc din timp, câte una, când atelierul stă pe loc
  let plans = [], planned = false; const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 60));
  function plan() { planned = false; if (!plans.length) return; if (!hold && busy <= 0 && !glide && !ask && !fingers.size) { const [slot, p] = plans.shift(); for (const o of Object.values(model(slot, p))) o?.traverse?.((m) => m.material?.map && renderer.initTexture(m.material.map)); } if (plans.length) { planned = true; idle(plan); } }
  function prepare(list, now) { plans = now ? [...list, ...plans] : [...list]; if (!planned && plans.length) { planned = true; idle(plan); } }
  /** Câteva sute de puncte de pe suprafața piesei: din ele se desenează conturul când piesa lipsește. */
  function cloud(id, obj) {
    if (clouds.has(id)) return clouds.get(id); const pts = []; obj.updateMatrixWorld(true); let n = 0; obj.traverse((o) => { if (o.isMesh) n += o.geometry.attributes.position.count; });
    const every = Math.max(1, Math.floor(n / 700)); obj.traverse((o) => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += every) pts.push(V().fromBufferAttribute(p, i).applyMatrix4(o.matrix)); } }); clouds.set(id, pts); return pts;
  }
  /** Unde stă fiecare piesă: home = montată, out = cât se depărtează când drona e desfăcută. */
  function spec(b, n) {
    const L = [], f = b.frame.p, F = FIT[f.size], Y = TOP * F.y, wide = f.size === 7 ? 1.15 : f.size === 5 ? 1 : .85;
    const has = (s) => !!b[s], got = {}, get = (s, v) => (got[s] ??= model(s, b[s].p, v)), fresh = (s, v) => model(s, b[s].p, v);
    const add = (slot, key, make, home, out, extra = {}) => { if (make && b[slot] && !b[slot].skip) L.push({ slot, key, make, home, out, ghost: !!b[slot].ghost, id: `${b[slot].p.id}|${b[slot].p.col || ''}|${b[slot].ghost ? 1 : 0}`, extra }); };
    const fr = get('frame'), st = has('stack') ? get('stack') : {}, vid = has('video') ? get('video') : {}, w = (o) => o && (() => o);
    add('frame', 'low', w(fr.low), V(0, 0, 0), V(0, 0, 0)); add('frame', 'up', w(fr.up), V(0, Y, 0), V(0, 74, 0));
    motorSpots(f).forEach((s, i) => {
      const a = Math.atan2(s.x, s.z), dir = V(s.x, 0, s.z).normalize().multiplyScalar(14 * wide), cw = i === 0 || i === 3, H = has('motor') ? get('motor').one.userData.H : 17;
      add('motor', 'motor' + i, () => { const m = fresh('motor').one; m.rotation.y = a + Math.PI; return m; }, s.clone(), dir.clone().setY(34));
      add('prop', 'prop' + i, (x) => { const q = fresh('prop'), pr = cw ? q.cw : q.ccw, g = new THREE.Group(); pr.rotation.y = i * .7 + .3; g.add(pr); if (has('motor')) g.add(fresh('motor').nut); if (x) { x.spin = pr; x.dirn = cw ? 1 : -1; } return g; }, s.clone().setY(H + 3.3), dir.clone().setY(66));
    });
    add('stack', 'esc', w(st.esc), V(0, 5, 0), V(0, 20, 0)); add('stack', 'fc', w(st.fc), V(0, 14 * F.y, 0), V(0, 34, 0));
    if (has('video')) { add('video', 'mod', w(vid.mod), V(0, 13 * F.y, -40 * F.z), V(0, 30, -52)); add('video', 'ant', w(vid.ant), V(0, 22 * F.y, -86 * F.z), V(0, 34, -66)); add('video', 'cam', w(vid.cam), V(0, 15 * F.y, 70 * F.z), V(0, 22, 46)); }
    const front = has('fcam') ? get('fcam') : vid; if (has('fcam')) add('fcam', 'fcam', w(front.one), V(0, 15 * F.y, 70 * F.z), V(0, 22, 46));
    if (has('ant')) add('ant', 'ant', w(get('ant').one), V(0, 22 * F.y, -86 * F.z), V(0, 34, -66)); if (has('rx')) add('rx', 'rx', w(get('rx').one), V(0, 9 * F.y, -24 * F.z), V(66, 22, -22));
    if (has('filter')) add('filter', 'filter', w(get('filter').one), V(0, 15 * F.y, 71 * F.z + (front.front || 12)), V(0, 22, 76)); if (has('gps')) add('gps', 'gps', w(get('gps').one), V(0, Y + 2.4, -66 * F.z), V(0, 104, -34)); if (has('buzzer')) add('buzzer', 'buzzer', w(get('buzzer').one), V(0, 4, 38 * F.z), V(-62, 20, 34));
    if (has('act')) add('act', 'act', w(get('act').one), V(0, Y + 2.4, 64 * F.z), V(0, 112, 44)); if (has('battery')) add('battery', 'battery', w(get('battery').one), V(0, Y + 3.6, (has('act') ? -8 : 4) * F.z), V(0, 126, 0));
    if (n === undefined) return L;
    const X = VIEWS.sol * 100, U = VIEWS.unelte * 100, y0 = -62.2, put = (slot, key, x, z, ry = 0, v, y = 0) => has(slot) && add(slot, key, () => { const o = fresh(slot, v).one; o.rotation.y += ry; return o; }, V(x, y0 + y, z), V(0, 0, 0), { still: true });
    put('goggles', 'goggles', X - 34, -66); put('radio', 'radio', X - 92, 62, .1); put('charger', 'charger', X + 156, -34, -.3); put('saver', 'saver', X - 168, -34, .5);
    if (has('battery')) { const Lz = b.battery.p.size, many = b.battery.ghost ? 1 : Math.min(n, 8); for (let i = 0; i < many; i++) put('battery', 'sol' + i, X + 58 + (i % 2) * (Lz[1] + 8), 70, 0, 'x', Math.floor(i / 2) * (Lz[2] + .8)); }
    put('iron', 'iron', U - 62, 56, b.iron.p.station ? .3 : 2.5); put('driver', 'driver', U + 66, 46, -.3); put('solder', 'solder', U - 128, -10, .4); put('bag', 'bag', U + 10, -84, .12); put('meter', 'meter', U + 150, 8, -.25); put('hand', 'hand', U - 20, 0, .2); put('ruck', 'ruck', U - 215, -185, .3);
    return L;
  }
  /** b: loc → { p: piesa, ghost: lipsește din build }; n: numărul de baterii. Piesele neschimbate rămân, cele noi cresc după ce pleacă cele vechi. */
  function build(b, n) {
    if (busy > 0) { later = [b, n]; return; }
    const old = new Map(pieces.filter((p) => !p.dying).map((p) => [p.key, p])), next = []; let i = 0, change = false;
    for (const s of spec(b, n)) {
      const was = old.get(s.key); old.delete(s.key);
      if (was && was.id === s.id) { if (!was.home.equals(s.home) || !was.out.equals(s.out)) { was.mv = { h: was.at.clone(), o: was.off.clone(), k: calm ? 1 : 0 }; was.home = s.home; was.out = s.out; change = true; } next.push(was); continue; }
      const holder = new THREE.Group(), x = { ...s.extra }, obj = s.make(x); holder.add(obj); const box = new THREE.Box3().setFromObject(holder), pts = s.ghost ? cloud(s.id + s.key.replace(/\d+$/, ''), obj) : null; if (s.ghost) obj.visible = false;
      const p = { slot: s.slot, key: s.key, id: s.id, obj: holder, inner: obj, home: s.home, out: s.out, at: s.home.clone(), off: s.out.clone(), e: was ? was.e : ex, ap: calm ? 1 : 0, wait: first ? Math.min(.45, i++ * .018) : was && !was.ghost ? DUR / 2 : 0, rate: first || (was && !was.ghost) ? 2 / DUR : 1 / DUR, hv: 0, box, ghost: s.ghost, pts, show: true, aim: null, ...x };
      if (was) { p.off = was.off.clone(); p.at = was.at.clone(); p.mv = was.home.equals(s.home) ? null : { h: p.at.clone(), o: p.off.clone(), k: calm ? 1 : 0 }; die(was); next.push(was); } holder.userData.piece = p; root.add(holder); next.push(p); change = true;
    }
    for (const p of old.values()) { die(p); next.push(p); change = true; }
    pieces = next.filter((p) => p.obj.parent); if (change && !calm) busy = first ? DUR * 1.1 : DUR; first = false; gather(); setHulls(sel); wake();
  }
  function die(p) { p.dying = true; p.rate = 2 / DUR; p.wait = 0; if (calm || p.ghost) root.remove(p.obj); }

  /* ---------- peretele: fiecare build salvat devine o dronă întreagă, prinsă pe panou ---------- */
  const hung = new Map(), wallG = new THREE.Group(); let wallList = [], wallJobs = []; scene.add(wallG);
  const cols = () => (size[0] - inset.l - inset.r < (size[1] - inset.t - inset.b) * 1.05 ? 2 : 4), rows = () => Math.max(1, Math.ceil(wallList.length / cols()));
  const spot = (i) => { const c = cols(), k = Math.min(wallList.length, c); return V(VIEWS.perete + ((i % c) - (k - 1) / 2) * 1.75, 3.35 - Math.floor(i / c) * 1.95, WALL + .1); };
  function plate(t, sub, w = 1.36, h = .36) {
    const tex = canvasTexture(680, 180, (g, W, H) => { g.fillStyle = '#e9e2d4'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b1f23'; g.textAlign = 'center'; let f = 64; do g.font = `700 ${f}px Figtree, sans-serif`; while (g.measureText(t).width > W - 50 && (f -= 3) > 26); let q = t; while (g.measureText(q).width > W - 40) q = q.slice(0, -2).trimEnd() + '…'; g.fillText(q, W / 2, 82); g.font = '600 48px Figtree, sans-serif'; g.fillStyle = '#8a3d08'; g.fillText(sub, W / 2, 146); });
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, .02), [0, 1, 2, 3, 4, 5].map((i) => dim(new THREE.MeshStandardMaterial(i === 4 ? { map: tex, roughness: .8 } : { color: '#b9b09c', roughness: .8 })))); o.castShadow = o.receiveShadow = true; return o;
  }
  function hang(x) {
    const g = new THREE.Group(); for (const s of spec(x.b)) { const o = new THREE.Group(); o.add(s.make()); o.position.copy(s.home); g.add(o); }
    const body = bake(g), box = new THREE.Box3().setFromObject(body), w = Math.max(box.max.x - box.min.x, box.max.z - box.min.z); body.position.set(0, -box.min.y, 0); const drone = new THREE.Group(); drone.add(body); drone.rotation.x = Math.PI / 2; drone.scale.setScalar(1.34 / w);
    const h = new THREE.Group(); h.add(drone); const pl = plate(x.name, x.price); pl.position.set(0, -.87, 0); h.add(pl); h.userData.wall = x.id; h.scale.setScalar(calm ? 1 : .001); return h;
  }
  function setWall(list) {
    wallList = list; const ids = new Set(list.map((x) => x.id + x.hash)); wallJobs = list.filter((x) => !hung.has(x.id + x.hash));
    for (const [k, h] of hung) if (!ids.has(k)) { h.dying = true; } place(); if (view === 'perete') frameView(false, true); wake();
  }
  function place() { wallList.forEach((x, i) => { const h = hung.get(x.id + x.hash); if (!h) return; h.i = i; const to = spot(i); if (h.to && !h.to.equals(to)) { h.from = h.g.position.clone(); h.mv = calm ? 1 : 0; } else if (!h.to) h.g.position.copy(to); h.to = to; }); }

  /* ---------- camera: un punct țintă și trei unghiuri; privirea ta se adaugă peste drumul camerei ---------- */
  const HOME = { sol: [V(9, -.1, 0), 1.75, [.12, .5]], unelte: [V(18, -.1, 0), 1.6, [.1, .5]] }, AIM = { video: [.5, .38], motor: [.6, .3], stack: [.5, .75], frame: [.62, .6], filter: [.3, .1], battery: [1.1, .4], act: [.5, .3] };
  const cam = { t: V(0, .55, 0), th: 1.15, ph: 1.25, r: 6 }, me = { th: 0, ph: 0, z: 1 }, want = { th: 0, ph: 0, z: 1 }; let glide = null, ask = null, maxR = 9;
  const eye = () => ({ t: cam.t.clone(), th: cam.th + me.th, ph: clamp(cam.ph + me.ph, .16, 1.64), r: cam.r * me.z });
  function goal() {
    const free = [Math.max(80, size[0] - inset.l - inset.r), Math.max(80, size[1] - inset.t - inset.b)], half = Math.tan(camera.fov * Math.PI / 360), fill = (k, w = 1) => Math.max(k * size[1] / (half * free[1]), w * size[1] / (half * free[0]));
    if (view === 'perete') { const n = rows(), W = Math.min(cols(), Math.max(2, wallList.length)) * 1.75; return { target: V(VIEWS.perete, 3.35 - (n - 1) * .975 - .12, WALL), d: Math.max(5.4, fill(n * .975 + .12, W / 2)), az: 0, el: .02 }; }
    if (close) {
      let mine = pieces.filter((p) => !p.dying && p.slot === close && p.still === (view === 'drona' ? undefined : true)); const one = { motor: 'motor1', prop: 'prop1', video: 'mod' }[close]; if (one) mine = mine.filter((p) => p.key === picked).concat(mine.filter((p) => p.key === one)).slice(0, 1); if (mine.length) {
        const box = new THREE.Box3(), e = V(), s = V(); for (const p of mine) box.union(p.box.clone().translate(p.home.clone().addScaledVector(p.out, p.still ? 0 : explode))); box.getCenter(e).multiplyScalar(.01); box.getSize(s).multiplyScalar(.01);
        const a = close === 'motor' || close === 'prop' ? [Math.atan2(mine[0].home.x, mine[0].home.z), .3] : mine[0].key === 'mod' ? [.45, .7] : AIM[close] || [.45, .5]; return { target: e, d: Math.max(.5, s.length() * .56 * fill(1)), az: a[0], el: a[1] };
      }
    }
    if (view === 'drona') { const big = { 3.5: .82, 5: 1, 7: 1.22 }[sizeNow]; return { target: V(0, .06 + .5 * ex, 0), d: (1.42 * big + .4 * ex) * fill(.84), az: .62, el: .36 }; }
    const [t, r, [az, el]] = HOME[view], far = view === 'unelte' && pieces.some((p) => p.key === 'ruck' && !p.dying); return { target: far ? t.clone().add(V(-.75, .75, -.3)) : t.clone(), d: r * (far ? 1.55 : 1) * fill(.9), az, el };
  }
  let sizeNow = 5;
  /** Cere un drum nou al camerei. Dacă unul e în curs, îl lasă să se termine și îl face pe ultimul cerut. */
  function frameView(instant, keep) { if (instant || calm) { ask = null; glide = null; start(keep); Object.assign(cam, { ...glide.b, t: glide.b.t.clone() }); glide = null; wake(); return; } ask = { keep: ask ? ask.keep && keep : keep, wait: 2 }; wake(); }
  function start(keep) {
    const g = goal(), a = eye(), turn = (x) => a.th + Math.atan2(Math.sin(x - a.th), Math.cos(x - a.th)); want.th -= me.th; want.ph -= me.ph; want.z /= me.z; me.th = me.ph = 0; me.z = 1; want.z = clamp(want.z, .3, 1.7);
    Object.assign(cam, a); glide = { a, b: { t: g.target, r: g.d, th: keep ? a.th : turn(g.az), ph: keep ? a.ph : Math.PI / 2 - g.el }, k: 0 }; maxR = Math.max(g.d * 1.7, 9);
  }
  function aim() {
    if (view === 'perete') { want.th = clamp(cam.th + want.th, -.75, .75) - cam.th; want.ph = clamp(cam.ph + want.ph, 1.1, 1.62) - cam.ph; }
    want.ph = clamp(cam.ph + want.ph, .16, 1.64) - cam.ph; want.z = clamp(want.z, .5 / cam.r, maxR / cam.r);
    const e = eye(), d = V().setFromSphericalCoords(1, e.ph, e.th); let r = e.r; for (const k of ['x', 'y', 'z']) { const lim = d[k] > 0 ? (ROOM[k][1] - e.t[k]) / d[k] : d[k] < 0 ? (ROOM[k][0] - e.t[k]) / d[k] : Infinity; if (lim > .2) r = Math.min(r, lim); }
    camera.position.copy(e.t).addScaledVector(d, r); camera.lookAt(e.t); scene.fog.near = r + 2.6 + Math.max(0, -e.t.x / 9) * 3; scene.fog.far = r + 13; return e.t;
  }
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const key = [w, h, renderer.getPixelRatio(), fx.ao, fx.bloom].join(); size = [w, h]; hullS.value.set(w, h); if (key !== built) renderer.setSize(w, h, false); camera.aspect = w / h; const pr = renderer.getPixelRatio(); mirror.getRenderTarget().setSize(Math.round(w * pr * .5), Math.round(h * pr * .5));
    shift(); if (key !== built) { built = key; chain(); } place(); wake();
  }
  // mijlocul liber al ecranului se mută odată cu panoul, tot în 0,8 s
  const off = { x: 0, y: 0, a: [0, 0], k: 1 };
  function shift(go) { const x = (inset.r - inset.l) / 2, y = (inset.b - inset.t) / 2; if (go && !calm) Object.assign(off, { a: [off.x, off.y], k: 0 }); else Object.assign(off, { x, y, k: 1 }); camera.setViewOffset(size[0], size[1], off.x, off.y, size[0], size[1]); }

  /* ---------- atingeri ---------- */
  const ray = new THREE.Raycaster(); ray.layers.enable(1); const hitAt = (e) => {
    const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    const up = (h, k) => { let o = h.object; while (o && !o.userData[k]) o = o.parent; return o?.userData[k]; };
    if (view === 'perete') { const h = ray.intersectObjects(wallG.children, true)[0]; return h ? { wall: up(h, 'wall') } : null; }
    const hits = ray.intersectObjects(pieces.filter((p) => p.show && !p.dying && (veil || !p.ghost)).map((p) => p.obj), true).filter((h) => h.object.material !== maskM && h.object.material !== hullM).map((h) => up(h, 'piece')).filter(Boolean), one = hits.find((p) => !p.ghost) || hits[0];
    if (one) return one; const h = ray.intersectObjects(wallG.children, true)[0]; return h ? { wall: up(h, 'wall') } : null;
  };
  const fingers = new Map(); let down = null, pinch = 0;
  canvas.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch { /* degetul a plecat deja */ } down = fingers.size === 1 ? [e.clientX, e.clientY] : null; pinch = 0; wake(); });
  canvas.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId); if (!f) { if (e.pointerType === 'mouse' && !e.buttons) probe = e; return; }
    const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY;
    if (fingers.size === 1) { const k = 5 / size[1]; want.th -= dx * k; want.ph -= dy * k; } else { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) want.z *= pinch / d; pinch = d; } wake();
  });
  const lift = (e, pick) => { if (pick && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) { const p = hitAt(e); if (p?.wall) onWall?.(p.wall); else { picked = p?.key ?? null; onPick(p?.slot ?? null); if (close && p?.slot === close) frameView(false); } } fingers.delete(e.pointerId); down = null; pinch = 0; wake(); };
  canvas.addEventListener('pointerup', (e) => lift(e, true)); canvas.addEventListener('pointercancel', (e) => lift(e, false));
  canvas.addEventListener('pointerleave', () => { probe = null; hot = null; onHover(null); wake(); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); want.z *= Math.exp(clamp(e.deltaY * (e.deltaMode ? 18 : 1), -160, 160) * .0014); wake(); }, { passive: false });

  const corner = V(), here = (p) => p.show && !p.dying && (veil || !p.ghost) && Math.abs(p.obj.position.x / 100 - VIEWS[view]) < 4;
  /** Dreptunghiul de pe ecran al piesei dintr-un loc: piesa atinsă sau cea mai apropiată de cameră. */
  function rect(slot, list = pieces) {
    const mine = list.filter((p) => p.slot === slot && here(p)); if (!mine.length) return null;
    const lead = { video: 'cam', frame: 'low' }[slot], many = slot === 'motor' || slot === 'prop' || slot === 'battery', far = (p) => camera.position.distanceTo(p.obj.getWorldPosition(V())), set = lead ? [mine.find((p) => p.key === picked) || mine.find((p) => p.key === lead) || mine[0]] : many ? [mine.find((p) => p.key === picked) || mine.reduce((a, b) => (far(b) < far(a) ? b : a))] : mine;
    const o = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    for (const p of set) { p.obj.updateWorldMatrix(true, false); for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? p.box.max.x : p.box.min.x, i & 2 ? p.box.max.y : p.box.min.y, i & 4 ? p.box.max.z : p.box.min.z).applyMatrix4(p.obj.matrixWorld).project(camera);
      const x = (corner.x + 1) / 2 * size[0], y = (1 - corner.y) / 2 * size[1]; o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); o.y0 = Math.min(o.y0, y); o.y1 = Math.max(o.y1, y);
    } }
    return o;
  }
  /** Conturul de pe ecran al fiecărei piese scoase: cel mai depărtat punct pe fiecare direcție, din centru. */
  function ghosts() {
    const K = 64, out = [];
    for (const p of pieces) {
      if (!p.ghost || !here(p)) continue; p.obj.updateWorldMatrix(true, false); const P = p.pts.map((v) => { corner.copy(v).applyMatrix4(p.obj.matrixWorld).project(camera); return [(corner.x + 1) / 2 * size[0], (1 - corner.y) / 2 * size[1]]; });
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = new Float32Array(K).fill(-1);
      for (const [x, y] of P) { const k = Math.floor((Math.atan2(y - cy, x - cx) / (Math.PI * 2) + 1) * K) % K; r[k] = Math.max(r[k], Math.hypot(x - cx, y - cy)); }
      for (let i = 0; i < K; i++) if (r[i] < 0) { let a = 1, b = 1; while (r[(i - a + K) % K] < 0 && a < K) a++; while (r[(i + b) % K] < 0 && b < K) b++; r[i] = -(Math.abs(r[(i - a + K) % K]) * b + Math.abs(r[(i + b) % K]) * a) / (a + b) - .001; }
      const q = Array.from(r, (_, i) => { const m = (Math.abs(r[(i + K - 1) % K]) + Math.abs(r[i]) * 2 + Math.abs(r[(i + 1) % K])) / 4 + 4, a = (i + .5) / K * Math.PI * 2; return [cx + Math.cos(a) * m, cy + Math.sin(a) * m]; });
      out.push({ slot: p.slot, key: p.key, x: cx, y: cy, w: x1 - x0, h: y1 - y0, pts: q });
    }
    return out;
  }

  let last = performance.now(), drew = false, hullK = 0;
  function tick(now) {
    requestAnimationFrame(tick); if (hold) return;
    const raw = now - last, dt = Math.min(.05, raw / 1000), soft = (r) => (calm ? 1 : 1 - Math.exp(-dt * r)); last = now; let moving = false;
    if (drew && ++warm > 10) { slow = slow * .85 + raw * .15; if (slow > 42 && warm > 24) { warm = 0; slow = 0; onSlow?.(); } } else if (!drew) slow = Math.min(slow, 20); drew = false;
    if (probe) { const p = hitAt(probe); probe = null; canvas.style.cursor = p ? 'pointer' : 'grab'; const was = hot; hot = p?.wall ? 'wall:' + p.wall : p?.slot ?? null; if (hot !== was) { onHover(p?.slot ?? null); moving = true; } }
    if (busy > 0) { busy -= dt; moving = true; if (busy <= 0 && later) { const a = later; later = null; build(...a); } }
    // desfacerea dronei: arc fără balans, urmărește cursorul din bara de jos
    if (Math.abs(explode - ex) > .0004 || Math.abs(exV) > .001) { if (calm) ex = explode; else { exV += (72 * (explode - ex) - 17 * exV) * dt; ex += exV * dt; } moving = true; if (view === 'drona' && !close) { const g = goal(), b = glide ? glide.b : cam; b.t.copy(g.target); b.r = g.d; } } else { ex = explode; exV = 0; }
    for (const p of pieces) {
      let fixed = p.still ? 0 : null, show = true;
      if (step && !p.still) { show = step.done.includes(p.slot) || step.now.includes(p.slot); fixed = step.now.includes(p.slot) && !step.seated ? 1 : 0; if (p.key === 'up' && !step.lid) show = false; if (p.ghost) show = false; }
      if (p.aim !== fixed) { if (p.aim !== null || fixed !== null) p.tw = p.ap < .02 && step ? null : { a: p.e, k: calm ? 1 : 0 }; p.aim = fixed; }
      const to = fixed ?? ex; if (p.tw) { p.tw.k = Math.min(1, p.tw.k + dt / DUR); p.e = mix(p.tw.a, to, ease(p.tw.k)); if (p.tw.k === 1) p.tw = null; moving = true; } else p.e = to;
      if (p.mv) { p.mv.k = Math.min(1, p.mv.k + dt / DUR); const q = ease(p.mv.k); p.at.lerpVectors(p.mv.h, p.home, q); p.off.lerpVectors(p.mv.o, p.out, q); if (p.mv.k === 1) p.mv = null; moving = true; } else { p.at.copy(p.home); p.off.copy(p.out); }
      const goalAp = show && !p.dying ? 1 : 0; if (p.wait > 0) { p.wait -= dt; moving = true; } else if (p.ap !== goalAp) { p.ap = calm ? goalAp : clamp(p.ap + Math.sign(goalAp - p.ap) * dt * p.rate, 0, 1); moving = true; if (p.ap === 1) p.rate = 2 / DUR; }
      p.show = show; p.obj.visible = p.ap > 0; const hv = (hot === p.slot || sel === p.slot) && !step ? 1 : 0; if (Math.abs(p.hv - hv) > .004) { p.hv += (hv - p.hv) * soft(9); moving = true; } else p.hv = hv;
      p.obj.position.copy(p.at).addScaledVector(p.off, p.e); if (p.dying) p.obj.position.y += (1 - p.ap) * 14; p.obj.scale.setScalar(Math.max(.001, ease(p.ap)) * (1 + p.hv * (p.key === 'low' || p.key === 'up' ? .025 : .07)));
      if (p.spin && !p.ghost && !calm && p.e < .01 && step?.fly && view === 'drona') { p.sp = (p.sp || 0) + (26 - (p.sp || 0)) * soft(2.5); p.spin.rotation.y += p.dirn * dt * p.sp; moving = true; } else p.sp = 0;
    }
    if (pieces.some((p) => p.dying && p.ap === 0)) { pieces = pieces.filter((p) => !(p.dying && p.ap === 0 && (root.remove(p.obj), true))); gather(); }
    const hk = sel && !step ? 1 : 0; if (Math.abs(hullK - hk) > .004) { hullK += (hk - hullK) * soft(8); moving = true; } hullW.value = 3 * hullK;
    // peretele: câte o dronă nouă pe cadru, ca să nu se oprească imaginea
    if (wallJobs.length && busy <= 0 && !glide) { const x = wallJobs.shift(), g = hang(x); wallG.add(g); hung.set(x.id + x.hash, { g, id: x.id, k: calm ? 1 : 0, hv: 0 }); place(); moving = true; warm = 0; }
    for (const [k, h] of hung) {
      const on = h.dying ? 0 : 1, hv = hot === 'wall:' + h.id ? 1 : 0; if (h.k !== on) { h.k = calm ? on : clamp(h.k + (on - h.k > 0 ? 1 : -1) * dt / DUR, 0, 1); moving = true; } if (Math.abs(h.hv - hv) > .004) { h.hv += (hv - h.hv) * soft(9); moving = true; }
      if (h.mv !== undefined) { h.mv = Math.min(1, h.mv + dt / DUR); h.g.position.lerpVectors(h.from, h.to, ease(h.mv)); if (h.mv === 1) h.mv = undefined; moving = true; }
      h.g.scale.setScalar(Math.max(.001, ease(h.k)) * (1 + h.hv * .06)); if (h.dying && h.k === 0) { wallG.remove(h.g); h.g.traverse((o) => o.isMesh && o.geometry.dispose()); hung.delete(k); }
    }
    // camera
    if (ask && !glide && --ask.wait <= 0) { const a = ask; ask = null; start(a.keep); }
    if (glide) { glide.k = Math.min(1, glide.k + dt / DUR); const q = ease(glide.k), { a, b } = glide; cam.t.lerpVectors(a.t, b.t, q); cam.th = mix(a.th, b.th, q); cam.ph = mix(a.ph, b.ph, q); cam.r = mix(a.r, b.r, q); if (glide.k === 1) glide = null; moving = true; } else if (ask) moving = true;
    if (off.k < 1) { off.k = Math.min(1, off.k + dt / DUR); const q = ease(off.k); off.x = mix(off.a[0], (inset.r - inset.l) / 2, q); off.y = mix(off.a[1], (inset.b - inset.t) / 2, q); camera.setViewOffset(size[0], size[1], off.x, off.y, size[0], size[1]); moving = true; }
    const eyeT = aim(), rot = soft(11); for (const k of ['th', 'ph', 'z']) if (Math.abs(want[k] - me[k]) > .0004) { me[k] += (want[k] - me[k]) * rot; moving = true; }
    if (!moving && !dirty) return;
    if (dirty) dirty--; drew = true;
    const pts = [];
    for (const p of pieces) if (!p.still && p.show && !p.ghost && !p.dying && p.ap > .5 && p.e > .04 && p.off.lengthSq()) { const h = p.at, c = p.obj.position; pts.push(h.x, h.y, h.z, c.x, c.y, c.z); }
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); lines.computeLineDistances();
    const x = eyeT.x, w = clamp(-x / 9, 0, 1), z = WALL * w, lit = mix(2.7, 4.4, w); sun.position.set(x + 2.6, 6 + w, 3.4 + z + w * 2); sun.target.position.set(x, .2 + w * 2.2, z); rim.position.set(x - 4, 2.4, -4); rim.target.position.set(x, 0, 0);
    if (Math.abs(sun.shadow.camera.right - lit) > .01) { Object.assign(sun.shadow.camera, { left: -lit, right: lit, top: lit, bottom: -lit }); sun.shadow.camera.updateProjectionMatrix(); }
    mirror.position.set(x, -.6215, 0); mirror.visible = !!fx.mirror && w < .9; mirror.material.uniforms.uX.value = x;
    if (moved(lit)) { settle(); renderer.shadowMap.needsUpdate = true; }
    camera.updateMatrixWorld(); composer ? composer.render(dt) : renderer.render(scene, camera); onFrame(rect, ghosts, !!glide && Math.abs(glide.a.t.x - glide.b.t.x) > 1 || !!ask);
  }
  new ResizeObserver(() => { const was = size.join(); layout(); if (size.join() !== was) frameView(true, true); }).observe(canvas);
  setFx({}); requestAnimationFrame(tick);

  return {
    build(b, n) { sizeNow = b.frame.p.size; const was = build.size; build.size = sizeNow; build(b, n); if (was && was !== sizeNow && view === 'drona') frameView(false, true); },
    wake, fx: setFx, wall: setWall, ready, prepare,
    ghosts(on) { if (veil !== on) { veil = on; wake(); } },
    explode(v) { explode = v; wake(); },
    view(v, near) { if (view === v && !near && !close) return frameView(false); view = v; picked = null; close = near || null; hot = null; frameView(false); },
    inset(i, instant) { if (['l', 'r', 't', 'b'].every((k) => inset[k] === i[k])) return; inset = i; if (instant) layout(); else { shift(true); place(); } frameView(instant, true); },
    step(s) { step = s; wake(); },
    select(slot) { if (sel === slot) return; sel = slot; if (slot) { setHulls(slot); hullK = 0; } wake(); },
    unpick() { picked = null; if (close) { close = null; frameView(false); } wake(); },
    close(slot) { close = slot; frameView(false); },
    get closed() { return close; }, get busy() { return busy > 0 || !!glide || !!ask; },
    reset(instant) { close = null; want.th = want.ph = 0; want.z = 1; frameView(instant); },
    camera: () => camera.position.toArray(),
  };
}
