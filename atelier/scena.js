// Scena 3D: atelierul, lumina, efectele, piesele desfăcute, selecția și contururile pieselor scoase.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FX, mat, maps, canvasTexture, setTextures } from './materiale.js';
import { model, bake, motorSpots, TOP } from './modele.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const VIEWS = { drona: 0, sol: 9, unelte: 18 };
const TABLE = -.635;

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

export function createScene(canvas, { onPick, onHover, onFrame, onSlow }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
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
  flat(60, 16, dim(mat('#2a2f34', 'bench', .62)), 9, TABLE, 0, .55).rotation.x = -Math.PI / 2;
  const cut = canvasTexture(1400, 1000, (g, w, h) => {
    g.fillStyle = '#16343c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i <= 28; i++) for (const v of [0, 1]) { const p = i * 50, big = i % 4 === 0; if (v && p > h) continue; g.strokeStyle = big ? 'rgba(205,232,240,.24)' : 'rgba(205,232,240,.08)'; g.lineWidth = big ? 2.5 : 1.5; g.beginPath(); v ? (g.moveTo(0, p), g.lineTo(w, p)) : (g.moveTo(p, 0), g.lineTo(p, h)); g.stroke(); }
    g.strokeStyle = 'rgba(205,232,240,.34)'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
  });
  const rubberN = maps('bench').normalMap.clone(), rubberR = maps('bench').roughnessMap.clone(); rubberN.repeat.set(7, 5); rubberR.repeat.set(3, 2);
  const matM = dim(new THREE.MeshStandardMaterial({ map: cut, roughness: .95, normalMap: rubberN, roughnessMap: rubberR, normalScale: new THREE.Vector2(.5, .5) }));
  for (const x of Object.values(VIEWS)) flat(5.6, 4, matM, x, -.625, 0).rotation.x = -Math.PI / 2;
  const mirror = new Reflector(new THREE.PlaneGeometry(9.6, 7), { shader: MIRROR, textureWidth: 512, textureHeight: 512, multisample: 0 });
  Object.assign(mirror.material, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); mirror.material.uniforms.tRough.value = maps('bench').roughnessMap; mirror.rotation.x = -Math.PI / 2; mirror.renderOrder = -1; scene.add(mirror);
  const reflect = mirror.onBeforeRender; mirror.onBeforeRender = (r, s, c) => { if (!s.overrideMaterial) reflect(r, s, c); };
  // panoul perforat, raftul cu cutii, banda de lumină și sculele agățate: construite în mm, topite, apoi repetate în spatele fiecărei zone
  const B = (g, w, h, d, m, x, y, z, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); return o; };
  const C = (g, r1, r2, h, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 16), m); o.position.set(x, y, z); g.add(o); return o; };
  const back = new THREE.Group(), wood = dim(mat('#ffffff', 'wood', .75)), steel = mat('#a9adb1', 'brushed', .4, 1), hook = dim(mat('#34383c', 'anod', .5, .7));
  B(back, 900, 800, 2, dim(mat('#39434c', 'peg', .8)), 0, 336, -1); B(back, 740, 7, 70, wood, 0, 136, 35); B(back, 700, 3.4, 4, mat('#fff', null, .5, 0, { emissive: '#ffdcae', emissiveIntensity: 3.4 }), 0, 131, 62); B(back, 706, 2, 8, hook, 0, 133.6, 62);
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
  for (const x of [-9, 0, 9, 18, 27]) { const s = shelf.clone(); s.position.set(x, 0, -3.6); s.traverse((o) => { o.castShadow = false; }); scene.add(s); const g = flat(9, 2.6, spill, x, 0, -3.57); g.receiveShadow = false; spills.push(g); }

  const root = new THREE.Group(); root.scale.setScalar(.01); scene.add(root);
  const lineGeo = new THREE.BufferGeometry(), lines = new THREE.LineSegments(lineGeo, new THREE.LineDashedMaterial({ color: '#ffffff', transparent: true, opacity: .34, dashSize: 4, gapSize: 4 }));
  lines.frustumCulled = false; root.add(lines);
  const ctl = new OrbitControls(camera, canvas);
  Object.assign(ctl, { enableDamping: !calm, dampingFactor: .08, minDistance: .5, maxDistance: 14, maxPolarAngle: 1.75, enablePan: false, rotateSpeed: .8 });
  canvas.style.touchAction = 'none';

  /* ---------- efecte ---------- */
  let fx = { tex: 1, ao: 1, shadow: 1, mirror: 1, rim: 1, sss: 1, bloom: 1, aces: 1, px: 2 }, composer = null, built = '', ao, bloom;
  function chain() {
    composer?.dispose(); composer = null; if (!fx.ao && !fx.bloom) return;
    const [w, h] = size, pr = renderer.getPixelRatio();
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 })); composer.setPixelRatio(pr); composer.addPass(new RenderPass(scene, camera));
    if (fx.ao) { ao = new GTAOPass(scene, camera, w, h); ao.updateGtaoMaterial({ radius: .16, distanceExponent: 1.4, thickness: .5, scale: 1.25, samples: 12, distanceFallOff: 1 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 }); const r = ao.render.bind(ao); ao.render = (...a) => { const hide = [mirror, ...spills]; for (const o of hide) o.visible = false; r(...a); for (const o of hide) o.visible = true; mirror.visible = !!fx.mirror; }; composer.addPass(ao); }
    if (fx.bloom) { bloom = new UnrealBloomPass(new THREE.Vector2(w, h), .32, .5, 1.7); composer.addPass(bloom); }
    composer.addPass(new OutputPass()); composer.setSize(w, h);
  }
  function setFx(next) {
    fx = { ...fx, ...next }; FX.rim.value = fx.rim ? 1 : 0; FX.sss.value = fx.sss ? 1 : 0; setTextures(!!fx.tex); mirror.visible = !!fx.mirror; sun.castShadow = !!fx.shadow;
    renderer.toneMapping = fx.aces ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping; renderer.toneMappingExposure = fx.aces ? .82 : .7; renderer.setPixelRatio(Math.min(devicePixelRatio, fx.px)); warm = 0; layout();
  }

  /* ---------- piesele ---------- */
  let pieces = [], explode = 1, step = null, view = 'drona', inset = { l: 0, r: 0, t: 0, b: 0 }, size = [1, 1], dirty = 2, glide = null, picked = null, close = null, warm = 0, slow = 0;
  const kept = new Map(), clouds = new Map();
  const wake = () => { dirty = 3; };
  /** Câteva sute de puncte de pe suprafața piesei: din ele se desenează conturul când piesa lipsește. */
  function cloud(id, obj) {
    if (clouds.has(id)) return clouds.get(id); const pts = []; obj.updateMatrixWorld(true); let n = 0; obj.traverse((o) => { if (o.isMesh) n += o.geometry.attributes.position.count; });
    const every = Math.max(1, Math.floor(n / 700)); obj.traverse((o) => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += every) pts.push(V().fromBufferAttribute(p, i).applyMatrix4(o.matrix)); } }); clouds.set(id, pts); return pts;
  }
  /** b: loc → { p: piesa, ghost: lipsește din build }; n: numărul de baterii; changed: locul abia schimbat */
  function build(b, n, changed) {
    for (const p of pieces) { kept.set(p.key, p.e); root.remove(p.obj); } pieces = [];
    const add = (slot, key, obj, home, out, extra = {}) => {
      const holder = new THREE.Group(), g = b[slot].ghost; holder.add(obj); const box = new THREE.Box3().setFromObject(holder), pts = g ? cloud(b[slot].p.id + (key.match(/^\D+/)[0]), obj) : null; if (g) obj.visible = false;
      const p = { slot, key, obj: holder, inner: obj, home, out, e: kept.has(key) ? kept.get(key) : explode, pop: 1, box, ghost: g, pts, show: true, ...extra }; holder.userData.piece = p; root.add(holder); pieces.push(p); return p;
    };
    const get = (s, v) => model(s, b[s].p, v), f = b.frame.p, spots = motorSpots(f), fr = get('frame'), st = get('stack'), vid = get('video');
    add('frame', 'low', fr.low, V(0, 0, 0), V(0, 0, 0)); add('frame', 'up', fr.up, V(0, TOP, 0), V(0, 74, 0));
    spots.forEach((s, i) => {
      const m = get('motor'), a = Math.atan2(s.x, s.z), dir = V(s.x, 0, s.z).normalize(), H = m.one.userData.H, cw = i === 0 || i === 3; m.one.rotation.y = a + Math.PI;
      add('motor', 'motor' + i, m.one, s.clone(), dir.clone().multiplyScalar(14).setY(34));
      const q = get('prop'), pr = cw ? q.cw : q.ccw, g = new THREE.Group(); pr.rotation.y = i * .7 + .3; g.add(pr, m.nut);
      add('prop', 'prop' + i, g, s.clone().setY(H + 3.3), dir.clone().multiplyScalar(14).setY(66), { spin: pr, dirn: cw ? 1 : -1 });
    });
    add('stack', 'esc', st.esc, V(0, 5, 0), V(0, 20, 0)); add('stack', 'fc', st.fc, V(0, 14, 0), V(0, 34, 0));
    add('video', 'mod', vid.mod, V(0, 13, -40), V(0, 30, -52)); add('video', 'ant', vid.ant, V(0, 22, -86), V(0, 34, -66)); add('video', 'cam', vid.cam, V(0, 15, 70), V(0, 22, 46));
    add('filter', 'filter', get('filter').one, V(0, 15, 71 + vid.front), V(0, 22, 76)); add('gps', 'gps', get('gps').one, V(0, TOP + 2.4, -66), V(0, 104, -34)); add('buzzer', 'buzzer', get('buzzer').one, V(0, 4, 38), V(-62, 20, 34));
    add('battery', 'battery', get('battery').one, V(0, TOP + 3.6, 4), V(0, 126, 0));
    const X = VIEWS.sol * 100, U = VIEWS.unelte * 100, y0 = -62.2, put = (slot, key, x, z, ry = 0, v) => { const o = get(slot, v).one; o.rotation.y += ry; return add(slot, key, o, V(x, y0, z), V(0, 12, 0), { still: true }); };
    put('goggles', 'goggles', X - 34, -66); put('radio', 'radio', X - 92, 62, .1); put('charger', 'charger', X + 156, -34, -.3); put('saver', 'saver', X - 168, -34, .5);
    const Lz = b.battery.p.size, many = b.battery.ghost ? 1 : Math.min(n, 8); for (let i = 0; i < many; i++) put('battery', 'sol' + i, X + 58 + (i % 2) * (Lz[1] + 8), 70, 0, 'x').home.y = y0 + Math.floor(i / 2) * (Lz[2] + .8);
    put('iron', 'iron', U - 62, 56, b.iron.p.station ? .3 : 2.5); put('driver', 'driver', U + 66, 46, -.3); put('solder', 'solder', U - 128, -10, .4); put('bag', 'bag', U + 10, -84, .12);
    if (changed) for (const p of pieces) if (p.slot === changed && !calm) p.pop = .2;
    wake();
  }

  /* ---------- camera ---------- */
  const HOME = { drona: [V(0, .55, 0), 1.92, [.62, .36]], sol: [V(9, -.1, 0), 1.75, [.12, .5]], unelte: [V(18, -.1, 0), 1.6, [.1, .5]] }, AIM = { video: [.5, .38], motor: [.6, .3], stack: [.5, .75], frame: [.62, .6], filter: [.3, .1], battery: [1.1, .4] };
  function goal() {
    const [t, r, [az, el]] = HOME[view], free = [Math.max(80, size[0] - inset.l - inset.r), Math.max(80, size[1] - inset.t - inset.b)], half = Math.tan(camera.fov * Math.PI / 360), fill = (k) => Math.max(k / (half * free[1] / size[1]), 1 / (half * free[0] / size[1]));
    if (close) {
      let mine = pieces.filter((p) => p.slot === close && p.still === (view === 'drona' ? undefined : true)); const one = { motor: 'motor1', prop: 'prop1', video: 'mod' }[close]; if (one) mine = mine.filter((p) => p.key === picked).concat(mine.filter((p) => p.key === one)).slice(0, 1); if (mine.length) {
        const box = new THREE.Box3(), e = V(), s = V(); for (const p of mine) box.union(p.box.clone().translate(p.home.clone().addScaledVector(p.out, p.still ? 0 : explode))); box.getCenter(e).multiplyScalar(.01); box.getSize(s).multiplyScalar(.01);
        const a = close === 'motor' || close === 'prop' ? [Math.atan2(mine[0].home.x, mine[0].home.z), .3] : mine[0].key === 'mod' ? [.45, .7] : AIM[close] || [.45, .5]; return { target: e, d: Math.max(.5, s.length() * .56 * fill(1)), az: a[0], el: a[1] };
      }
    }
    const target = t.clone(); let rad = r; if (view === 'drona') { target.y = .06 + .5 * explode; rad = 1.42 + .4 * explode; }
    return { target, d: rad * fill(view === 'drona' ? .84 : .9), az, el };
  }
  function frameView(instant, keepAngle) {
    const g = goal(), off = camera.position.clone().sub(ctl.target), sph = new THREE.Spherical().setFromVector3(off);
    if (!keepAngle) { sph.theta = g.az; sph.phi = Math.PI / 2 - g.el; }
    sph.radius = g.d; ctl.maxDistance = Math.max(g.d * 1.7, 9); scene.fog.near = g.d + 2.4; scene.fog.far = g.d + 12;
    const pos = V().setFromSpherical(sph).add(g.target);
    if (instant || calm) { camera.position.copy(pos); ctl.target.copy(g.target); glide = null; } else glide = { p0: camera.position.clone(), t0: ctl.target.clone(), pos, target: g.target, k: 0 };
    wake();
  }
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const key = [w, h, renderer.getPixelRatio(), fx.ao, fx.bloom].join(); size = [w, h]; if (key !== built) renderer.setSize(w, h, false); camera.aspect = w / h; const pr = renderer.getPixelRatio(); mirror.getRenderTarget().setSize(Math.round(w * pr * .5), Math.round(h * pr * .5));
    camera.setViewOffset(w, h, (inset.r - inset.l) / 2, (inset.b - inset.t) / 2, w, h); if (key !== built) { built = key; chain(); } wake();
  }

  /* ---------- selecție ---------- */
  const ray = new THREE.Raycaster(), hitAt = (e) => {
    const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    const hits = ray.intersectObjects(pieces.filter((p) => p.show).map((p) => p.obj), true).map((h) => { let o = h.object; while (o && !o.userData.piece) o = o.parent; return o?.userData.piece; }).filter(Boolean); return hits.find((p) => !p.ghost) || hits[0] || null;
  };
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; glide = null; wake(); });
  canvas.addEventListener('pointerup', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) { const p = hitAt(e); picked = p?.key ?? null; onPick(p?.slot ?? null); if (close && p?.slot === close) frameView(false); } down = null; wake(); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) { const p = hitAt(e); canvas.style.cursor = p ? 'pointer' : 'grab'; onHover(p?.slot ?? null); } });
  canvas.addEventListener('pointerleave', () => onHover(null));
  canvas.addEventListener('wheel', () => { glide = null; wake(); }, { passive: true });
  ctl.addEventListener('change', wake);

  const corner = V(), here = (p) => p.show && Math.abs(p.obj.position.x / 100 - VIEWS[view]) < 4;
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

  let last = performance.now(), drew = false;
  function tick(now) {
    requestAnimationFrame(tick);
    const raw = now - last, dt = Math.min(.05, raw / 1000); last = now; let moving = false;
    if (drew && ++warm > 10) { slow = slow * .85 + raw * .15; if (slow > 42 && warm > 24) { warm = 0; slow = 0; onSlow?.(); } } else if (!drew) slow = Math.min(slow, 20); drew = false;
    for (const p of pieces) {
      let want = p.still ? 0 : explode, show = true;
      if (step && !p.still) { show = step.done.includes(p.slot) || step.now.includes(p.slot); want = step.now.includes(p.slot) && !step.seated ? 1 : 0; if (p.key === 'up' && !step.lid) show = false; if (p.ghost) show = false; }
      if (p.show !== show) { p.show = p.obj.visible = show; if (show) p.e = calm ? want : 1; moving = true; }
      const k = calm ? 1 : 1 - Math.exp(-dt * 7);
      if (Math.abs(p.e - want) > .001) { p.e += (want - p.e) * k; moving = true; } else p.e = want;
      if (p.pop < 1) { p.pop = Math.min(1, p.pop + dt * 3); moving = true; }
      p.obj.position.copy(p.home).addScaledVector(p.out, p.e); p.obj.scale.setScalar(p.pop < 1 ? 1 - Math.pow(1 - p.pop, 3) * .9 : 1);
      if (p.spin && !p.ghost && !calm && p.e < .01 && (!step || step.fly) && view === 'drona') { p.spin.rotation.y += p.dirn * dt * (step?.fly ? 26 : 1.4); moving = true; }
    }
    if (glide) { glide.k = Math.min(1, glide.k + dt * 1.5); const q = 1 - Math.pow(1 - glide.k, 3); camera.position.lerpVectors(glide.p0, glide.pos, q); ctl.target.lerpVectors(glide.t0, glide.target, q); if (glide.k === 1) glide = null; moving = true; }
    if (ctl.update()) moving = true;
    if (!moving && !dirty) return;
    if (dirty) dirty--; drew = true;
    const pts = [];
    for (const p of pieces) if (!p.still && p.show && !p.ghost && p.e > .04 && p.out.lengthSq()) { const h = p.home, c = p.obj.position; pts.push(h.x, h.y, h.z, c.x, c.y, c.z); }
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); lines.computeLineDistances();
    const x = VIEWS[view]; sun.position.set(x + 2.6, 6, 3.4); sun.target.position.set(x, .2, 0); rim.position.set(x - 4, 2.4, -4); rim.target.position.set(x, 0, 0); mirror.position.set(x, -.6215, 0); mirror.material.uniforms.uX.value = x;
    camera.updateMatrixWorld(); composer ? composer.render(dt) : renderer.render(scene, camera); onFrame(rect, ghosts);
  }
  new ResizeObserver(() => { layout(); frameView(true, true); }).observe(canvas);
  camera.position.set(3, 2, 4); setFx({}); frameView(true); requestAnimationFrame(tick);

  return {
    build, wake, fx: setFx,
    explode(v) { explode = v; if (view === 'drona' && !step) frameView(false, true); wake(); },
    view(v, near) { view = v; picked = null; close = near || null; frameView(false); },
    inset(i, instant) { if (['l', 'r', 't', 'b'].every((k) => inset[k] === i[k])) return; inset = i; layout(); frameView(instant, true); },
    step(s) { step = s; wake(); },
    unpick() { picked = null; if (close) { close = null; frameView(false); } wake(); },
    close(slot) { close = slot; frameView(false); },
    get closed() { return close; },
    reset() { close = null; frameView(false); },
  };
}
