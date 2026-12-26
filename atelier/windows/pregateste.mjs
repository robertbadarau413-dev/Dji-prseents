// Adună atelierul în folderul app/, cu three.js și fonturile incluse, ca programul să meargă fără internet.
import fs from 'node:fs'; import path from 'node:path';
const here = import.meta.dirname, src = path.dirname(here), out = path.join(here, 'app'), three = path.join(here, 'node_modules/three');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'fonturi'), { recursive: true });
for (const f of ['app.js', 'reguli.js', 'kituri.js', 'texte.js', 'salvari.js', 'scena.js', 'modele.js', 'materiale.js', 'piese.json']) fs.copyFileSync(path.join(src, f), path.join(out, f));
fs.cpSync(path.join(src, 'img'), path.join(out, 'img'), { recursive: true, filter: (f) => !f.endsWith('.png') });

// three.js: doar modulele folosite, cu tot ce importă ele
const done = new Set();
function take(rel) {
  if (done.has(rel)) return; done.add(rel); const to = path.join(out, 'three', rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(three, rel), to);
  for (const [, dep] of fs.readFileSync(to, 'utf8').matchAll(/from\s*['"](\.[^'"]+)['"]/g)) take(path.join(path.dirname(rel), dep));
}
take('build/three.module.min.js');
for (const f of ['scena.js', 'modele.js']) for (const [, dep] of fs.readFileSync(path.join(src, f), 'utf8').matchAll(/'three\/addons\/([^']+)'/g)) take(`examples/jsm/${dep}`);
fs.copyFileSync(path.join(three, 'LICENSE'), path.join(out, 'three/LICENSE'));

// fonturile din pagină, doar alfabetul latin cu diacritice
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
const link = html.match(/<link href="(https:\/\/fonts\.googleapis\.com[^"]+)"[^>]*>/), css = await (await fetch(link[1].replaceAll('&amp;', '&'), { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36' } })).text();
let sheet = '', files = new Map();
for (const [, name, rule] of css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[^}]+\})/g)) {
  if (!name.startsWith('latin')) continue; const url = rule.match(/url\((https:[^)]+)\)/)[1];
  if (!files.has(url)) { files.set(url, `${files.size}.woff2`); fs.writeFileSync(path.join(out, 'fonturi', files.get(url)), Buffer.from(await (await fetch(url)).arrayBuffer())); }
  sheet += rule.replace(url, files.get(url)) + '\n';
}
if (!files.size) throw new Error('Fonturile nu s-au descărcat.');
fs.writeFileSync(path.join(out, 'fonturi/fonturi.css'), sheet);
fs.copyFileSync(path.join(here, 'icon.png'), path.join(out, 'icon.png'));
html = html.replace(link[0], '<link href="fonturi/fonturi.css" rel="stylesheet">').replace(/<link rel="(?:preconnect|artifact-thumbnail)"[^>]*>\s*/g, '').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[\d.]+\//g, './three/');
fs.writeFileSync(path.join(out, 'index.html'), html);
const rest = html.match(/(?:src|href)="https?:[^"]+"/g); if (rest) throw new Error(`Au rămas adrese externe: ${rest}`);
console.log(`gata: ${done.size} fișiere three.js, ${files.size} fonturi`);
