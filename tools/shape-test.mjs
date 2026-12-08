// Prints a floor of each shape, to check the generator by eye.   node tools/shape-test.mjs [shape] [seed]
import { makeFloor } from '../src/sim/gen.js';
const base = { creatures: ['slime', 'bat', 'beetle', 'spider'], gather: 1, chests: 1, fountain: true, secret: true };
const all = {
  hall: { shape: 'zigzag', bands: 1, length: 44, entry: 0.4 },
  hallBoss: { shape: 'zigzag', bands: 1, length: 40, flip: true, boss: { kind: 'bossBeetle', name: 'x', gold: 1 } },
  funnel: { shape: 'zigzag', lengths: [26, 18, 12] },
  stair: { shape: 'stair', length: 40, fall: 9, drops: 0.35 },
  shaft: { shape: 'shaft', ledges: 6, reach: 8 },
  shaftBoss: { shape: 'shaft', ledges: 4, reach: 8, flip: true, boss: { kind: 'bossBat', hangs: true, name: 'x', gold: 1 } },
  ring: { shape: 'ring' },
  ringBoss: { shape: 'ring', flip: true, boss: { kind: 'bossSpider', hangs: true, name: 'x', gold: 1 } },
};
const want = process.argv[2], seed = Number(process.argv[3] || 5);
for (const [name, o] of Object.entries(all)) {
  if (want && want !== name) continue;
  let ok = 0, fail = 0;
  for (let s = 1; s <= 30; s++) { try { makeFloor({ ...base, ...o, seed: s * 37 }); ok++; } catch (e) { fail++; } }
  const f = makeFloor({ ...base, ...o, seed });
  console.log(`\n== ${name}: ${f.grid.w}x${f.grid.h}, ${f.mobs.length} creatures, ${f.stops.length} stops, secret ${f.secret ? 'yes' : 'no'}, built ${ok}/30`);
  const rows = f.grid.toText().split('\n').map((row) => row.split(''));
  const mark = (x, y, ch) => { const ry = f.grid.h - 1 - Math.floor(y), rx = Math.floor(x); if (rows[ry] && rows[ry][rx] !== undefined) rows[ry][rx] = ch; };
  for (const s of f.stops) mark(s.x - 0.5, s.type === 'exit' ? 0 : s.y, { fountain: 'F', gather: 'g', chest: 'c', exit: 'X', treasure: 'T', rest: 'r', cocoon: 'o', prowl: ' ' }[s.type] || '?');
  for (const m of f.mobs) mark(m.x - 0.5, m.y, m.kind.startsWith('boss') ? 'B' : 'm');
  if (f.secret) mark(f.secret.chest.x - 0.5, f.secret.chest.y, 'S');
  mark(f.start.x, f.grid.h - 1, 'v');
  console.log(rows.map((row) => row.join('').replace(/#/g, '█').replace(/\./g, ' ')).join('\n'));
}
