'use strict';
// Builds the two versions that go on itch.io into _itch/:
//   _itch/html      the browser version
//   _itch/windows   the Windows version: a folder with "Diorama Dungeons.exe" in it
// Run with:  npm run itch
// Then upload each folder with butler (see README.md).
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, '_itch'), { gather, WEB, APP } = require('./gather.js');
fs.rmSync(OUT, { recursive: true, force: true });

// the browser version: three.js goes in lib/, as web hosts may refuse a folder called node_modules
const html = path.join(OUT, 'html');
gather(WEB, html, (rel) => rel.replace(/^node_modules\//, 'lib/'));
for (const name of fs.readdirSync(path.join(html, 'src')).filter((n) => n.endsWith('.html'))) {
  const file = path.join(html, 'src', name);
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replaceAll('../node_modules/three/', '../lib/three/'));
}
fs.writeFileSync(path.join(html, 'index.html'), '<!doctype html>\n<meta charset="utf-8">\n<title>Diorama Dungeons</title>\n<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">\n<style>html, body { margin: 0; height: 100%; background: #000; }</style>\n<script>location.replace(\'src/index.html\');</script>\n');

require('./bundle-web.js').bundleWeb(html);           // far fewer files: itch.io refuses a web zip of more than 1000 entries
{ // itch.io refuses a web zip of more than 1000 entries, folders counted
  let n = 0; const count = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { n++; if (e.isDirectory()) count(path.join(d, e.name)); } }; count(html);
  if (n > 1000) throw new Error(`the web version has ${n} files and folders; itch.io takes at most 1000`);
  console.log(`web version: ${n} files and folders (itch.io takes up to 1000)`);
}
// the Windows version: the same files the game runs from here, put together with Electron
const app = path.join(OUT, 'app');
gather(APP, app);
const electron = require('electron/package.json').version;
execSync(`npx --yes @electron/packager@20.3.1 "${app}" "Diorama Dungeons" --platform=win32 --arch=x64 --electron-version=${electron} --no-prune --overwrite --out="${path.join(OUT, 'packed')}" --win32metadata.CompanyName="Bickering Goat" --icon="${path.join(__dirname, 'icon.ico')}"`, { stdio: 'inherit', cwd: ROOT });
fs.renameSync(path.join(OUT, 'packed', 'Diorama Dungeons-win32-x64'), path.join(OUT, 'windows'));
// Windows warns about the game before any of it can run, so what to do about that is in a file beside it
fs.writeFileSync(path.join(OUT, 'windows', 'READ ME FIRST - if Windows shows a warning.txt'), fs.readFileSync(path.join(__dirname, 'windows-warning.txt'), 'utf8').replace(/\r?\n/g, '\r\n'));
for (const dir of ['packed', 'app']) fs.rmSync(path.join(OUT, dir), { recursive: true, force: true });
console.log(`Both versions are in ${OUT}`);
