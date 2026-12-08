'use strict';
// Gathers what a browser needs to play the game into _site/, ready to put on a web host:
// the pages and code in src/, the art in assets/, and the parts of three.js they load.
// Run with:  npm run site
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, '_site');
for (const name of fs.existsSync(OUT) ? fs.readdirSync(OUT) : []) if (name !== '.git') fs.rmSync(path.join(OUT, name), { recursive: true, force: true });
const copy = (rel) => fs.cpSync(path.join(ROOT, rel), path.join(OUT, rel), { recursive: true });
copy('src'); copy('assets');
for (const part of ['build/three.module.js', 'build/three.core.js', 'examples/jsm/postprocessing', 'examples/jsm/shaders', 'examples/jsm/utils', 'LICENSE']) copy('node_modules/three/' + part);
fs.writeFileSync(path.join(OUT, 'index.html'), '<!doctype html>\n<meta charset="utf-8">\n<title>Diorama Dungeons: Pocket Quests</title>\n<meta http-equiv="refresh" content="0; url=src/index.html">\n<a href="src/index.html">Play Diorama Dungeons</a>\n');
fs.writeFileSync(path.join(OUT, 'README.md'), ['# Diorama Dungeons: Pocket Quests', '', 'The playable web copy of the game. Play it at <https://deepspace000.github.io/diorama-dungeons-play/>.', '', 'Progress is saved in your own browser. This repository is written by a tool; the game is developed elsewhere.', ''].join('\n'));
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');       // so the host serves the node_modules folder as it is
let files = 0, bytes = 0;
const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { if (e.name === '.git') continue; const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else { files++; bytes += fs.statSync(p).size; } } };
walk(OUT);
console.log(`Web copy written to ${OUT}: ${files} files, ${(bytes / 1048576).toFixed(1)} MB`);
