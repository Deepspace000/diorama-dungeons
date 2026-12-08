'use strict';
// Builds the two versions that go on itch.io into _itch/:
//   _itch/html      the browser version
//   _itch/windows   the Windows version: a folder with "Diorama Dungeons.exe" in it
// Run with:  npm run itch
// Then upload each folder with butler (see README.md).
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, '_itch'), pkg = require('../package.json');
const THREE = ['build/three.module.js', 'build/three.core.js', 'examples/jsm/postprocessing', 'examples/jsm/shaders', 'examples/jsm/utils', 'LICENSE'];
const copy = (rel, dir, to = rel) => fs.cpSync(path.join(ROOT, rel), path.join(dir, to), { recursive: true });
fs.rmSync(OUT, { recursive: true, force: true });

// the browser version: three.js goes in lib/, as web hosts may refuse a folder called node_modules
const html = path.join(OUT, 'html');
copy('src', html); copy('assets', html);
for (const part of THREE) copy('node_modules/three/' + part, html, 'lib/three/' + part);
for (const name of fs.readdirSync(path.join(html, 'src')).filter((n) => n.endsWith('.html'))) {
  const file = path.join(html, 'src', name);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replaceAll('../node_modules/three/', '../lib/three/'));
}
fs.writeFileSync(path.join(html, 'index.html'), '<!doctype html>\n<meta charset="utf-8">\n<title>Diorama Dungeons: Pocket Quests</title>\n<style>html, body { margin: 0; height: 100%; background: #000; }</style>\n<script>location.replace(\'src/index.html\');</script>\n');

// the Windows version: the same files the game runs from here, put together with Electron
const app = path.join(OUT, 'app');
for (const rel of ['main.js', 'preload.js', 'src', 'assets']) copy(rel, app);
for (const part of THREE) copy('node_modules/three/' + part, app);
fs.writeFileSync(path.join(app, 'package.json'), JSON.stringify({ name: pkg.name, productName: 'Diorama Dungeons', version: pkg.version, description: pkg.description, main: pkg.main }, null, 2));
const electron = require('electron/package.json').version;
execSync(`npx --yes @electron/packager@20.3.1 "${app}" "Diorama Dungeons" --platform=win32 --arch=x64 --electron-version=${electron} --no-prune --overwrite --out="${path.join(OUT, 'packed')}" --win32metadata.CompanyName="Bickering Goat" --icon="${path.join(__dirname, 'icon.ico')}"`, { stdio: 'inherit', cwd: ROOT });
fs.renameSync(path.join(OUT, 'packed', 'Diorama Dungeons-win32-x64'), path.join(OUT, 'windows'));
for (const dir of ['packed', 'app']) fs.rmSync(path.join(OUT, dir), { recursive: true, force: true });
console.log(`Both versions are in ${OUT}`);
