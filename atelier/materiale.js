// Materiale procedurale: fiecare textură pornește dintr-o hartă de înălțimi făcută din zgomot,
// din care rezultă relieful (normal map) și rugozitatea (roughness map). Nicio imagine nu e descărcată.
import * as THREE from 'three';

const N = 256;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const lattice = Array.from({ length: 65536 }, rnd);
const smooth = (t) => t * t * (3 - 2 * t);
/** Zgomot de valoare care se repetă fără cusur la fiecare `per` celule. */
function noise(x, y, per, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
  const at = (i, j) => lattice[((((i % per) + per) % per) + (((j % per) + per) % per) * 251 + s * 7919) & 65535];
  const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(u, v, per, oct = 4, s = 0) {
  let a = .5, r = 0;
  for (let o = 0; o < oct; o++) { r += a * noise(u * per, v * per, per, s + o); per *= 2; a *= .5; }
  return r / (1 - Math.pow(.5, oct));
}
export function canvasTexture(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function pixels(fn) {
  return canvasTexture(N, N, (g) => { const im = g.createImageData(N, N); for (let i = 0; i < N * N; i++) { const p = fn(i % N, (i / N) | 0); im.data.set([p[0], p[1], p[2], 255], i * 4); } g.putImageData(im, 0, 0); }, false);
}
/** f(u, v) → [înălțime 0…1, rugozitate relativă 0…1, culoare opțională]. mm = latura plăcii de textură. */
function surface(mm, depth, f) {
  const H = new Float32Array(N * N), R = new Float32Array(N * N), C = []; let tint = false;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const s = f(x / N, y / N), i = y * N + x; H[i] = s[0]; R[i] = s[1]; if (s[2]) { C[i] = s[2]; tint = true; } }
  const at = (x, y) => H[((y + N) % N) * N + ((x + N) % N)];
  const normalMap = pixels((x, y) => {
    const dx = (at(x - 1, y) - at(x + 1, y)) * depth, dy = (at(x, y + 1) - at(x, y - 1)) * depth, l = Math.hypot(dx, dy, 1);
    return [(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255];
  });
  const roughnessMap = pixels((x, y) => [255, R[y * N + x] * 255, 255]);
  const out = { normalMap, roughnessMap }; if (tint) { out.map = pixels((x, y) => C[y * N + x]); out.map.colorSpace = THREE.SRGBColorSpace; }
  for (const t of Object.values(out)) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / mm, 1 / mm); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
  return out;
}
const wave = (x) => .5 + .5 * Math.sin(x * Math.PI * 2);
const RECIPES = {
  // plastic turnat, cu granulația fină a carcaselor DJI
  plastic: () => surface(6, 1.1, (u, v) => { const g = fbm(u, v, 48, 2), l = fbm(u, v, 4, 3, 9); return [g, .72 + g * .2 + (l - .5) * .22]; }),
  // aluminiu anodizat: sablat mărunt, cu urme de atingere
  anod: () => surface(7, .3, (u, v) => { const g = fbm(u, v, 64, 2), l = fbm(u, v, 5, 4, 3); return [g, .62 + (l - .5) * .6 + g * .12]; }),
  // metal strunjit: linii fine într-o singură direcție
  brushed: () => surface(12, 3, (u, v) => { const g = noise(u * 3, v * 128, 128, 5) * .6 + noise(u * 6, v * 64, 64, 6) * .4; return [g, .55 + g * .4]; }),
  // carbon twill 2×2: patru fire pe placă, fiecare rotunjit, cu fibre și rășină
  carbon: () => surface(8.4, 3.4, (u, v) => {
    const a = u * 4, b = v * 4, i = Math.floor(a), j = Math.floor(b), warp = (((i - j) % 4) + 4) % 4 < 2, w = warp ? a - i : b - j;
    const fib = warp ? noise(u * 96, v * 6, 96, 2) : noise(u * 6, v * 96, 96, 4), h = Math.sin(w * Math.PI) * .75 + fib * .16;
    const k = (warp ? 50 : 30) + fib * 14 + Math.sin(w * Math.PI) * 7; return [h, .5 + (warp ? 0 : .22) + fib * .2, [k, k * 1.03, k * 1.08]];
  }),
  // TPU printat 3D: straturi vizibile
  tpu: () => surface(3.2, 2.6, (u, v) => { const l = Math.pow(Math.abs(Math.sin(v * Math.PI * 8)), .6), g = fbm(u, v, 24, 2); return [l * .7 + g * .25, .8 + g * .2]; }),
  rubber: () => surface(6, 1, (u, v) => { const g = fbm(u, v, 40, 3, 2); return [g, .85 + g * .15]; }),
  // folia termocontractabilă a bateriei: cute lungi
  wrap: () => surface(60, 7, (u, v) => { const x = fbm(u, v, 3, 4, 1), r = 1 - Math.abs(fbm(u, v, 4, 3, 8) * 2 - 1); return [x * .5 + r * r * .4, .5 + x * .35]; }),
  fabric: () => surface(5, 5, (u, v) => { const a = wave(u * 8), b = wave(v * 8), over = (Math.floor(u * 8) + Math.floor(v * 8)) % 2, g = fbm(u, v, 48, 2); return [(over ? a : b) * .7 + g * .3, .9 + g * .1]; }),
  foam: () => surface(10, 3.5, (u, v) => { const g = fbm(u, v, 48, 3, 6); return [g * g, .95]; }),
  wood: () => surface(900, 5, (u, v) => { const r = wave(v * 5 + fbm(u, v, 3, 4) * 1.6), f = noise(u * 8, v * 128, 128, 3), k = .62 + r * .22 + f * .16; return [f * .5 + r * .3, .7 + f * .3, [118 * k, 84 * k, 55 * k]]; }),
  // covoraș de tăiat și masă: granulație mare, cu zgârieturi fine
  bench: () => surface(1, .55, (u, v) => { const g = fbm(u, v, 64, 2), l = fbm(u, v, 5, 5, 11), s = noise(u * 2 + v * 40, v * 3, 128, 7); return [g * .8 + (s > .93 ? -.4 : 0), .62 + l * .36]; }),
  // panou perforat: găuri la fiecare 25 mm
  peg: () => surface(25, 10, (u, v) => { const d = Math.hypot(u - .5, v - .5), h = Math.min(1, Math.max(0, (d - .11) * 22)), g = fbm(u, v, 40, 3, 4), k = (.1 + .9 * h) * (225 + g * 30); return [h * .9 + g * .1, .7 + g * .3, [k, k, k]]; }),
  ceramic: () => surface(5, .8, (u, v) => { const g = fbm(u, v, 32, 3, 12); return [g, .6 + g * .3]; }),
};
const made = {};
export const maps = (name) => (made[name] ??= RECIPES[name]());

/* ---------- lumină pe contur (Fresnel) și translucență (subsurface scattering), în shader ---------- */
export const FX = { rim: { value: 1 }, sss: { value: 1 } };
const HEAD = 'uniform float uRim; uniform float uSss; uniform float mSss; uniform float mRim;\nvoid main() {';
const GLOW = `
  float fres = pow(1. - saturate(dot(normal, geometryViewDir)), 3.2);
  outgoingLight += uRim * mRim * fres * mix(vec3(.10, .145, .19), diffuseColor.rgb * .8 + .04, .4) * (.35 + .65 * saturate(normal.y * .6 + .5));
  #if NUM_DIR_LIGHTS > 0
    if (mSss * uSss > 0.) {
      vec3 sl = directionalLights[0].direction;
      float thru = pow(saturate(dot(geometryViewDir, -normalize(sl + normal * .3))), 2.);
      float wrapL = saturate((dot(normal, sl) + .6) / 1.6) - saturate(dot(normal, sl));
      vec3 deep = pow(diffuseColor.rgb + .02, vec3(.75));
      outgoingLight += uSss * mSss * deep * directionalLights[0].color * (thru * .55 + wrapL * .3 + fres * .12);
    }
  #endif
  #include <opaque_fragment>`;
function patch(shader) {
  shader.uniforms.uRim = FX.rim; shader.uniforms.uSss = FX.sss; shader.uniforms.mSss = { value: this.userData.sss || 0 }; shader.uniforms.mRim = { value: this.userData.rim ?? 1 };
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', HEAD).replace('#include <opaque_fragment>', GLOW);
}
const store = new Map(); let textured = true;
/**
 * Material refolosibil. tex = rețeta de suprafață, rough = rugozitatea medie, sss = cât de mult trece lumina prin el.
 * Materialele cu `coat` au un strat lucios deasupra (lentile, folie, lac).
 */
export function mat(color, tex = 'plastic', rough = .6, metal = 0, o = {}) {
  const key = [color, tex, rough, metal, JSON.stringify(o)].join('|'); if (store.has(key)) return store.get(key);
  const { sss, rim, coat, bump = 1, ...rest } = o, m = new THREE[coat ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ color, metalness: metal, roughness: Math.min(1, tex ? rough / .78 : rough), ...rest });
  if (coat) { m.clearcoat = coat; m.clearcoatRoughness = .12; }
  m.userData = { sss, rim, tex, bump, rough, plain: !coat && !Object.keys(rest).length }; finish(m); store.set(key, m); return m;
}
/** Leagă un material făcut din afară (etichete, ecrane) la aceleași efecte. */
export function finish(m) {
  m.onBeforeCompile = patch; m.customProgramCacheKey = () => 'atelier'; m.userData.tex ??= null; store.set(m.uuid, m); dress(m); return m;
}
function dress(m) {
  const { tex, bump = 1, rough } = m.userData; if (!tex) return;
  const t = maps(tex); m.normalMap = textured ? t.normalMap : null; m.roughnessMap = textured ? t.roughnessMap : null; if (t.map) m.map = t.map;
  if (textured) m.normalScale.set(bump, bump); m.roughness = textured ? Math.min(1, rough / .78) : rough; m.needsUpdate = true;
}
export function setTextures(on) { if (textured !== on) { textured = on; GAIN.value = on ? 1 / .78 : 1; store.forEach(dress); } }

/* ---------- piese unite: materialele care diferă doar prin culoare și luciu se desenează dintr-o dată ----------
   Fiecare vârf ține numărul materialului lui, iar shaderul ia culoarea, rugozitatea, metalul și lumina dintr-un tabel. */
const SIZE = 1024, table = new Float32Array(SIZE * 8), TABLE = new THREE.DataTexture(table, SIZE, 2, THREE.RGBAFormat, THREE.FloatType), rows = new Map(), joined = new Map(), GAIN = { value: 1 / .78 }, ONE = { value: 1 };
/** Întoarce materialul comun și rândul din tabel, sau null dacă materialul trebuie să rămână separat. */
export function join(m) {
  const u = m.userData; if (!u.plain) return null;
  const row = [m.color.r, m.color.g, m.color.b, u.rough, m.metalness, u.sss || 0, u.rim ?? 1, u.tex ? u.bump : 1], key = row.join(); let id = rows.get(key);
  if (id === undefined) { id = rows.size; if (id >= SIZE) return null; rows.set(key, id); table.set(row.slice(0, 4), id * 4); table.set(row.slice(4), (SIZE + id) * 4); TABLE.needsUpdate = true; }
  const k = [u.tex, m.envMap?.uuid, m.envMapIntensity].join(); let j = joined.get(k);
  if (!j) {
    j = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMap: m.envMap, envMapIntensity: m.envMapIntensity }); j.userData = { tex: u.tex, rough: 1, bump: 1, joined: true }; finish(j);
    j.onBeforeCompile = patchJoined; j.customProgramCacheKey = () => 'atelier-unit'; joined.set(k, j);
  }
  return { id, m: j };
}
function patchJoined(shader) {
  const swap = (chunk, a, b) => THREE.ShaderChunk[chunk].replace(a, b);
  Object.assign(shader.uniforms, { uRim: FX.rim, uSss: FX.sss, uTable: { value: TABLE }, uGain: this.userData.tex ? GAIN : ONE });
  shader.vertexShader = shader.vertexShader.replace('void main() {', `attribute float aRow; uniform highp sampler2D uTable; flat varying vec4 vA; flat varying vec4 vB;
void main() { vA = texelFetch(uTable, ivec2(int(aRow + .5), 0), 0); vB = texelFetch(uTable, ivec2(int(aRow + .5), 1), 0);`);
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform float uRim; uniform float uSss; uniform float uGain; flat varying vec4 vA; flat varying vec4 vB;\n#define mSss vB.y\n#define mRim vB.z\nvoid main() {')
    .replace('#include <color_fragment>', 'diffuseColor.rgb *= vA.rgb;').replace('#include <roughnessmap_fragment>', swap('roughnessmap_fragment', '= roughness;', '= min(1., vA.w * uGain);'))
    .replace('#include <metalnessmap_fragment>', swap('metalnessmap_fragment', '= metalness;', '= vB.x;')).replace('#include <normal_fragment_maps>', swap('normal_fragment_maps', '*= normalScale;', '*= vB.w;')).replace('#include <opaque_fragment>', GLOW);
}

/* ---------- umbre moi: penumbra crește cu distanța dintre obiect și masă ---------- */
const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
THREE.ShaderChunk.shadowmap_pars_fragment = chunk.replace('#if defined( SHADOWMAP_TYPE_PCF )', `#if defined( SHADOWMAP_TYPE_PCF )
      float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853;
      float sum = 0., n = 0.;
      for (int i = 0; i < 10; i++) { float a = float(i) * 2.399963 + ign, r = sqrt((float(i) + .5) / 10.) * .02; float d = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r)); if (d < shadowCoord.z) { sum += d; n += 1.; } }
      if (n < .5) return 1.;
      float pen = clamp((shadowCoord.z - sum / n) * .19 * shadowRadius, .0011, .021), lit = 0.;
      for (int i = 0; i < 22; i++) { float a = float(i) * 2.399963 + ign, r = sqrt((float(i) + .5) / 22.) * pen; lit += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(a), sin(a)) * r, shadowCoord.z - r * .12); }
      return mix(1., lit / 22., shadowIntensity);
    #elif defined( SHADOWMAP_TYPE_NEVER )`);
