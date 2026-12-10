// Area three: prints floors and checks them.
//   node tools/area3-test.mjs                  the checks (part of npm test)
//   node tools/area3-test.mjs 12 [floor]       print the floors of a dungeon as text (then also checks)
//   node tools/area3-test.mjs --hash           print a hash of every floor of dungeons 1 to 11 (how tools/area3-baseline.json was made)
import fs from 'fs';
import crypto from 'crypto';
import { getLevel, DUNGEONS } from '../src/levels.js';
import { Nav } from '../src/sim/grid.js';
import { DungeonRun, MOBS } from '../src/sim/run.js';

const args = process.argv.slice(2), nums = args.filter((a) => /^\d+$/.test(a)).map(Number);
const hashOf = (id) => crypto.createHash('sha1').update(JSON.stringify(getLevel(id).floors.map((f) => [f.grid.toText(), f.start, f.mobs, f.stops, f.secrets || f.secret, f.traps, f.decor]))).digest('hex').slice(0, 16);
if (args.includes('--hash')) { console.log(JSON.stringify(Object.fromEntries(Object.values(DUNGEONS).filter((d) => (d.area || 1) < 3).map((d) => [d.id, hashOf(d.id)])), null, 1)); process.exit(0); }

if (nums.length) {
  const L = getLevel(nums[0]);
  L.floors.forEach((f, n) => {
    if (nums[1] && nums[1] !== n + 1) return;
    const g = f.grid, rows = g.toText().split('\n').map((row) => row.split('')), mark = (x, y, ch) => { const ry = g.h - 1 - Math.floor(y), rx = Math.floor(x); if (rows[ry] && rows[ry][rx] !== undefined) rows[ry][rx] = ch; };
    for (const t of f.traps) for (let x = t.x0; x <= t.x1; x++) mark(x, t.y, { spikes: '^', flame: 'f', blade: 'b', rock: 'v', dart: '>', water: '~', embers: '*' }[t.kind] || '^');
    for (const s of f.stops) mark(s.x - 0.5, s.type === 'exit' ? s.standAt[1] : s.y, { fountain: 'F', gather: 'g', chest: 'c', exit: 'X', treasure: 'T', rest: 'r', cocoon: 'o', prowl: ' ' }[s.type] || '?');
    for (const m of f.mobs) mark(m.x - 0.5, m.y, MOBS[m.kind].rank === 'boss' ? 'B' : 'm');
    for (const s of f.secrets) mark(s.chest.x - 0.5, s.chest.y, 'S');
    console.log(`\n== ${L.name}, floor ${n + 1}: ${g.w}x${g.h}`);
    console.log(rows.map((row) => row.join('').replace(/#/g, '█').replace(/\./g, ' ')).join('\n'));
  });
}

let failed = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'ok    ' : 'FAIL  ') + name + (extra ? `  (${extra})` : '')); if (!ok) failed++; };
const three = Object.values(DUNGEONS).filter((d) => d.area >= 3);                 // area four is built the same way, so the same checks cover it
check('area three has dungeons', three.length >= 1, three.map((d) => d.name).join(', '));

// the old dungeons are exactly as they were: same floors, same creatures, same traps
const base = JSON.parse(fs.readFileSync(new URL('./area3-baseline.json', import.meta.url), 'utf8'));
const changed = Object.keys(base).filter((id) => hashOf(Number(id)) !== base[id]);
check('dungeons 1 to 11 are unchanged', !changed.length, changed.length ? 'changed: ' + changed.join(', ') : `${Object.keys(base).length} dungeons`);

for (const d of three) {
  const L = getLevel(d.id);
  // every floor can be walked through from the ladder at the top, stop by stop, to the exit
  const bad = []; let biggest = 0;
  L.floors.forEach((f, i) => {
    const nav = new Nav(f.grid); let at = nav.node(f.start.x, f.grid.h - 1), ok = !!at; biggest = Math.max(biggest, f.grid.w * f.grid.h);
    for (const s of f.stops) { const to = nav.node(s.standAt[0], s.standAt[1]); if (ok && !(to && nav.path(at, to))) ok = false; at = to; }
    const over = (m) => f.openAir && [0, 1, 2, 3, 4, 5, 6, 7, 8].some((d) => { const n = nav.node(Math.floor(m.x), Math.floor(m.y) - d); return n && n.floor; });      // floating land: a flier in the open air over ground
    for (const m of f.mobs) { const q = nav.nearestFloor(m.x, m.y); if ((!q || Math.abs(q.x + 0.5 - m.x) > 4) && !over(m)) ok = false; }
    if (!ok) bad.push(i + 1);
  });
  check(`${d.name}: every floor can be walked from top to exit, and no creature is in the rock`, !bad.length, bad.length ? 'floors ' + bad.join(', ') : `${L.floors.length} floors, up to ${biggest} blocks`);
  check(`${d.name}: floors are much bigger than the Painted Hills' (${Math.max(...Object.values(DUNGEONS).filter((x) => x.area === 2).map((x) => Math.max(...getLevel(x.id).floors.map((f) => f.grid.w * f.grid.h))))})`, biggest > 8000);
  const kinds = L.floors.flatMap((f) => f.grid.toText().split('')); check(`${d.name}: it has rope bridges, ladders and half-steps`, kinds.includes('-') && kinds.includes('H') && kinds.includes('='));
  // runs finish, win or lose, and nobody is stuck
  const hero = { name: 'Tester', level: 12, xp: 0, traits: [], kit: { atk: 5, hp: 5, def: 5 }, weapons: ['sunSword', 'sunHammer', 'sunLance'], owned: ['sunSword', 'sunHammer', 'sunLance'], worn: { head: 'sunHelm', hands: 'sunGrips', feet: 'sunBoots', charm: 'ring' }, auto: true, potions: 4, slots: 12,      // the best kit there is: area three is meant to be hard (tools/tough3.mjs)
    knows: Object.fromEntries(Object.keys(MOBS).map((k) => [k, 9])) };
  let done = 0, won = 0; const times = [];
  for (let seed = 1; seed <= 4; seed++) { const run = new DungeonRun(L, structuredClone(hero), seed); let t = 0; while (!run.finished && t++ < 30 * 3600) { run.tick(); run.drain(); } if (run.finished) done++; if (run.result && run.result.kind === 'won') { won++; times.push(Math.round(run.result.time)); } }
  check(`${d.name}: runs finish, and some are won`, done === 4 && won >= 1, `${done}/4 finished, ${won}/4 won, ${times.join('s, ')}s`);
  const a = new DungeonRun(L, structuredClone(hero), 3), b = new DungeonRun(L, structuredClone(hero), 3); let ta = 0; while (!a.finished && ta++ < 30 * 3600) { a.tick(); a.drain(); } let tb = 0; while (!b.finished && tb++ < 30 * 3600) { b.tick(); b.drain(); }
  check(`${d.name}: a run replays identically`, ta === tb && JSON.stringify(a.result) === JSON.stringify(b.result));
}
if (failed) { console.log(`\n${failed} check(s) failed`); process.exit(1); }
console.log('\nall area three checks passed');
