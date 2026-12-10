'use strict';
// Copies the files the game runs from into a folder, for tools/make-itch.js and tools/make-site.js.
// Both must come out the same to the byte, because the Windows version compares them to find what an
// update has changed. So line ends are always written the same way, whatever this computer uses.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..'), pkg = require('../package.json');
// only the add-ons the game imports, and what they import: itch.io takes at most 1000 files in a web zip, folders counted
const THREE = ['build/three.module.js', 'build/three.core.js', 'LICENSE', ...['postprocessing/EffectComposer.js', 'postprocessing/Pass.js', 'postprocessing/MaskPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/OutputPass.js', 'postprocessing/TexturePass.js', 'postprocessing/UnrealBloomPass.js', 'shaders/CopyShader.js', 'shaders/OutputShader.js', 'shaders/LuminosityHighPassShader.js', 'utils/BufferGeometryUtils.js'].map((p) => 'examples/jsm/' + p)].map((p) => 'node_modules/three/' + p);
const WEB = ['src', 'assets', ...THREE], APP = ['boot.js', 'main.js', 'preload.js', 'updater.js', ...WEB];

function gather(parts, out, rename = (rel) => rel) {
  const made = [];
  const put = (rel, data) => { const to = rename(rel), file = path.join(out, to); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, data); made.push([to, data]); };
  const take = (rel) => {
    const from = path.join(ROOT, rel);
    if (fs.statSync(from).isDirectory()) { for (const name of fs.readdirSync(from).sort()) take(rel + '/' + name); return; }
    const data = fs.readFileSync(from);
    put(rel, /\.(js|json|html|css|md|webmanifest)$|LICENSE$/.test(rel) ? Buffer.from(data.toString('utf8').replaceAll('\r\n', '\n')) : data);
  };
  parts.forEach(take);
  if (parts === APP) put('package.json', Buffer.from(JSON.stringify({ name: pkg.name, productName: 'Diorama Dungeons', version: pkg.version, shell: pkg.shell, description: pkg.description, main: pkg.main }, null, 2)));
  return made;
}
// what the updater reads: every file with its sha256 and size
const list = (made) => ({ version: pkg.version, shell: pkg.shell, files: Object.fromEntries(made.map(([rel, data]) => [rel, [crypto.createHash('sha256').update(data).digest('hex'), data.length]])) });

module.exports = { gather, list, WEB, APP };
