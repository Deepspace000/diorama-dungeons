// Prints floors of the Painted Hills, to check them by eye.   node tools/rooms-test.mjs [dungeon 6-11] [floor]
import { getLevel } from '../src/levels.js';
const id = Number(process.argv[2] || 6), only = process.argv[3], L = getLevel(id);
L.floors.forEach((f, n) => {
  if (only && Number(only) !== n + 1) return;
  const rows = f.grid.toText().split('\n').map((row) => row.split('')), mark = (x, y, ch) => { const ry = f.grid.h - 1 - Math.floor(y), rx = Math.floor(x); if (rows[ry] && rows[ry][rx] !== undefined) rows[ry][rx] = ch; };
  for (const t of f.traps) for (let x = t.x0; x <= t.x1; x++) mark(x, t.y, { spikes: '^', flame: 'f', blade: 'b', rock: 'v', dart: '>', water: '~', embers: '*' }[t.kind] || '^');
  for (const s of f.stops) mark(s.x - 0.5, s.type === 'exit' ? 0 : s.y, { fountain: 'F', gather: 'g', chest: 'c', exit: 'X', treasure: 'T', rest: 'r', cocoon: 'o', prowl: ' ' }[s.type] || '?');
  for (const m of f.mobs) mark(m.x - 0.5, m.y, m.kind.startsWith('boss') ? 'B' : 'm');
  for (const s of f.secrets) mark(s.chest.x - 0.5, s.chest.y, 'S');
  console.log(`\n== ${L.name}, floor ${n + 1}: ${f.grid.w}x${f.grid.h}, ${f.mobs.length} creatures, ${f.traps.length} traps and pits, ${f.secrets.length} hidden rooms, ${f.decor.length} lamps, on the way: ${JSON.stringify(f.moves)}`);
  console.log(rows.map((row) => row.join('').replace(/#/g, '█').replace(/\./g, ' ')).join('\n'));
});
