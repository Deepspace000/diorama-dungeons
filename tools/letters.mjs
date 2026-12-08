// The letters the game's own lettering has, read out of src/hud.js (which needs a browser to run).
import fs from 'node:fs';
const body = /const GLYPHS = \{([\s\S]*?)\n\};/.exec(fs.readFileSync(new URL('../src/hud.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n'))[1];
export const letters = Object.keys(Function(`return {${body}\n}`)());
