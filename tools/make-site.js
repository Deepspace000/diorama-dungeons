'use strict';
// Gathers what a browser needs to play the game into _site/, ready to put on a web host:
// the pages and code in src/, the art in assets/, and the parts of three.js they load.
// It also holds the few files only the Windows version needs, and win.json, which lists them all: the
// Windows version reads that every time it starts, and updates itself from here (see updater.js).
// Run with:  npm run site
const fs = require('fs');
const path = require('path');
const { gather, list, APP } = require('./gather.js');

const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, '_site');
for (const name of fs.existsSync(OUT) ? fs.readdirSync(OUT) : []) if (name !== '.git') fs.rmSync(path.join(OUT, name), { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'win.json'), JSON.stringify(list(gather(APP, OUT)), null, 1));
fs.copyFileSync(path.join(ROOT, 'dialogue-editor.html'), path.join(OUT, 'dialogue-editor.html'));      // a page of its own, not part of the game
fs.writeFileSync(path.join(OUT, '.gitattributes'), '* -text\n');      // git must not touch line ends, or the files would not match the list
fs.writeFileSync(path.join(OUT, 'index.html'), '<!doctype html>\n<meta charset="utf-8">\n<title>Diorama Dungeons: Pocket Quests</title>\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="apple-mobile-web-app-title" content="Diorama">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<link rel="apple-touch-icon" href="assets/icon/apple-touch-icon.png">\n<link rel="manifest" href="assets/icon/manifest.webmanifest">\n<meta http-equiv="refresh" content="0; url=src/index.html">\n<a href="src/index.html">Play Diorama Dungeons</a>\n');
fs.writeFileSync(path.join(OUT, 'README.md'), ['# Diorama Dungeons: Pocket Quests', '', 'The playable web copy of the game. Play it at <https://deepspace000.github.io/diorama-dungeons-play/>.', '', 'Progress is saved in your own browser. This repository is written by a tool; the game is developed elsewhere.', ''].join('\n'));
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');       // so the host serves the node_modules folder as it is
let files = 0, bytes = 0;
const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { if (e.name === '.git') continue; const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else { files++; bytes += fs.statSync(p).size; } } };
walk(OUT);
console.log(`Web copy written to ${OUT}: ${files} files, ${(bytes / 1048576).toFixed(1)} MB`);
