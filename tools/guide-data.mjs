// Works out, for the Guide, what cannot be read straight from a table: how many floors each dungeon has and
// which creatures live in it. That means building every dungeon, which is too slow to do while the game runs,
// so it is done here and kept in src/guide-data.js.
//   node tools/guide-data.mjs            writes src/guide-data.js
//   node tools/guide-data.mjs --check    fails if that file is out of date (part of npm test)
import fs from 'node:fs';
import { DUNGEONS, getLevel } from '../src/levels.js';
import { MOBS } from '../src/sim/run.js';
import { CREATURE } from '../src/sim/gear.js';

const facts = {};
for (const id of Object.keys(DUNGEONS)) {
  const level = getLevel(Number(id)), seen = new Set();
  JSON.stringify(level, (k, v) => { if (k === 'kind' && typeof v === 'string' && MOBS[v] && CREATURE[v]) seen.add(v); return typeof v === 'function' ? undefined : v; });
  const kinds = Object.keys(MOBS).filter((k) => seen.has(k));          // in the order of the table, so the file does not change for nothing
  facts[id] = { floors: level.floors.length, kinds: kinds.filter((k) => !k.startsWith('boss')), bosses: kinds.filter((k) => k.startsWith('boss')) };
}
const text = `// Made by tools/guide-data.mjs: do not edit by hand. Each dungeon's floors, creatures and bosses, for the Guide.\nexport const DUNGEON_FACTS = {\n${Object.entries(facts).map(([id, f]) => `  ${id}: ${JSON.stringify(f)},`).join('\n')}\n};\n`;
const file = new URL('../src/guide-data.js', import.meta.url);
if (process.argv.includes('--check')) {
  const have = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : '';
  if (have !== text) { console.log('src/guide-data.js is out of date: run node tools/guide-data.mjs'); process.exit(1); }
  console.log('the guide\'s dungeon facts are up to date');
} else { fs.writeFileSync(file, text); console.log('wrote src/guide-data.js'); }
