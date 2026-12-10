'use strict';
// Packs the browser version that goes on itch.io into far fewer files, because itch.io takes at most 1000
// files and folders in a web zip. Only tools/make-itch.js uses it: the Windows version and the GitHub
// play page keep the files as they are (the Windows updater compares those two file by file).
//   - The code: each page's own script and everything it imports, three.js too, go into a handful of files in src/.
//   - The sprites' .json files: all in assets/sprites/all.json. A small script on each page (src/sprites.js)
//     answers the game's requests for one of them out of that file, so the game itself needs no change.
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

const ROOT = path.join(__dirname, '..');
const PAGES = ['loading', 'title', 'townwin', 'dungeon', 'visit', 'atlas'];      // loading.js starts every page and fetches the page's own script by name

const SHIM = `// Answers the game's requests for a sprite's .json file out of assets/sprites/all.json (see tools/bundle-web.js).
(() => {
  const real = window.fetch.bind(window); let all = null;
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input && input.url;
    const hit = url && /\\/assets\\/sprites\\/([^/?#]+)\\.json(?:[?#].*)?$/.exec(url), name = hit && decodeURIComponent(hit[1]);
    if (!hit || name === 'all') return real(input, init);
    all = all || real(new URL('../assets/sprites/all.json', location.href)).then((r) => r.json());
    return all.then((a) => (a[name] !== undefined ? new Response(JSON.stringify(a[name]), { headers: { 'Content-Type': 'application/json' } }) : real(input, init)), () => real(input, init));
  };
})();
`;

function removeJs(dir) {      // and the notes beside the code
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { removeJs(p); if (!fs.readdirSync(p).length) fs.rmdirSync(p); } else if (/\.(js|md)$/.test(e.name)) fs.unlinkSync(p);      // the code is in the bundle now; notes are not needed to play
  }
}

function bundleWeb(html) {
  const src = path.join(html, 'src'), tmp = path.join(ROOT, '_itch', 'bundle-tmp');
  fs.rmSync(tmp, { recursive: true, force: true });
  esbuild.buildSync({
    absWorkingDir: ROOT, entryPoints: PAGES.map((p) => `src/${p}.js`), outdir: tmp, entryNames: '[name]', chunkNames: 'part-[hash]',
    bundle: true, splitting: true, format: 'esm', target: 'es2022', charset: 'utf8', legalComments: 'eof', logLevel: 'warning',
  });
  removeJs(src);
  fs.rmSync(path.join(html, 'lib'), { recursive: true, force: true });
  for (const name of fs.readdirSync(tmp)) fs.copyFileSync(path.join(tmp, name), path.join(src, name));
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.writeFileSync(path.join(src, 'sprites.js'), SHIM);
  // every page: no import map (nothing is imported by bare name any more), and the sprite script before anything else
  for (const name of fs.readdirSync(src).filter((n) => n.endsWith('.html'))) {
    const file = path.join(src, name); let text = fs.readFileSync(file, 'utf8');
    text = text.replace(/[ \t]*<script type="importmap">[\s\S]*?<\/script>\r?\n?/, '');
    text = text.replace(/<script type="module"/, '<script src="./sprites.js"></script>\n  <script type="module"');
    fs.writeFileSync(file, text);
  }
  // the sprites' .json files, all in one
  const sprites = path.join(html, 'assets', 'sprites'), all = {};
  for (const name of fs.readdirSync(sprites).filter((n) => n.endsWith('.json')).sort()) { all[name.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(sprites, name), 'utf8')); fs.unlinkSync(path.join(sprites, name)); }
  fs.writeFileSync(path.join(sprites, 'all.json'), JSON.stringify(all));
}

module.exports = { bundleWeb };
