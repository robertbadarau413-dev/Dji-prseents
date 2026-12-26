// Strânge tot atelierul (cod, three.js, fonturi, poze, prețuri) într-un singur .html care se deschide cu dublu clic, fără internet.
import fs from 'node:fs'; import path from 'node:path'; import { build } from 'esbuild';
const here = import.meta.dirname, app = path.join(here, 'app'), b64 = (f, t) => `data:${t};base64,${fs.readFileSync(path.join(app, f)).toString('base64')}`;
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error(`Lipsește din cod: ${a}`); return s.replaceAll(a, () => b); };
const poze = Object.fromEntries(fs.readdirSync(path.join(app, 'img')).map((f) => [path.basename(f, '.webp'), b64(`img/${f}`, 'image/webp')]));
const out = await build({
  entryPoints: [path.join(app, 'app.js')], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8', legalComments: 'inline',
  plugins: [{ name: 'atelier', setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(app, 'three/build/three.module.min.js') }));
    b.onResolve({ filter: /^three\/addons\// }, (a) => ({ path: path.join(app, 'three/examples/jsm', a.path.slice(13)) }));
    b.onLoad({ filter: /[\\/]app[\\/]app\.js$/ }, (a) => ({ loader: 'js', contents: `const PIESE = ${fs.readFileSync(path.join(app, 'piese.json'), 'utf8')};\nconst POZE = ${JSON.stringify(poze)};\n` + swap(swap(fs.readFileSync(a.path, 'utf8'), 'src="img/${esc(p.id)}.webp"', 'src="${POZE[p.id]}"'), "await (await fetch('piese.json')).json()", 'PIESE') }));
  } }],
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const css = fs.readFileSync(path.join(app, 'fonturi/fonturi.css'), 'utf8').replace(/url\((\d+\.woff2)\)/g, (_, f) => `url(${b64(`fonturi/${f}`, 'font/woff2')})`);
const csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src data: blob:";
let html = fs.readFileSync(path.join(app, 'index.html'), 'utf8');
html = swap(html, '<link href="fonturi/fonturi.css" rel="stylesheet">', `<meta http-equiv="Content-Security-Policy" content="${csp}"><link rel="icon" href="${b64('icon.png', 'image/png')}"><style>${css}</style>`);
html = html.replace(/<script type="importmap">.*?<\/script>\s*/s, ''); html = swap(html, '<script type="module" src="app.js"></script>', `<script>${js}</script>`);
fs.mkdirSync(path.join(here, 'dist'), { recursive: true }); fs.writeFileSync(path.join(here, 'dist/Atelier-FPV.html'), html); console.log(`gata: ${(html.length / 1e6).toFixed(1)} MB, ${Object.keys(poze).length} poze`);
