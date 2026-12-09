// Plays dungeon runs with no graphics and prints what happened. A quick check that adventurers
// get through and that timing and grades are sensible.
//   node tools/sim-test.mjs              every dungeon, eight seeds each, one summary line per dungeon
//   node tools/sim-test.mjs 3            dungeon 3, one line per seed
//   node tools/sim-test.mjs 3 7 -v       dungeon 3, seed 7, every event
//   add: bare (a newcomer with nothing; otherwise they are fully kitted for level 1), weak (hopeless),
//        nudge (ask for the secret), map (print the floors), level=2 (hero level), pets=drake,unicorn,spider (battle pets that come along)
import { DUNGEONS, getLevel } from '../src/levels.js';
import { DungeonRun, TICK, MOBS } from '../src/sim/run.js';

const args = process.argv.slice(2), verbose = args.includes('-v'), weak = args.includes('weak'), nudge = args.includes('nudge');
const nums = args.filter((a) => /^\d+$/.test(a)).map(Number), heroLevel = Number((args.find((a) => a.startsWith('level=')) || 'level=1').slice(6));
const ids = nums.length ? [nums[0]] : Object.keys(DUNGEONS).map(Number), seeds = nums.length > 1 ? [nums[1]] : Array.from({ length: args.includes('many') ? 40 : 8 }, (_, i) => i + 1);
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const kitted = args.includes('bare') ? {} : { kit: { atk: 2, hp: 2, def: 2 }, weapons: ['sword', 'club', 'spear'], potions: 2, slots: 12, knows: Object.fromEntries(Object.keys(MOBS).map((k) => [k, 9])) };
const hills = { ...kitted, level: 5, kit: { atk: 4, hp: 4, def: 4 }, potions: 3 };       // the Painted Hills are for seasoned adventurers
const pets = ((args.find((a) => a.startsWith('pets=')) || 'pets=').slice(5).split(',').filter(Boolean)).map((kind, i) => ({ id: 'p' + (i + 1), name: kind, coat: 'pet_' + kind, kind, health: 1, xp: 0 }));
let bad = 0;

for (const id of ids) {
  const level = getLevel(id);
  if (args.includes('map')) level.floors.forEach((f, i) => console.log(`-- floor ${i + 1}\n${f.grid.toText()}`));
  const rows = [];
  for (const seed of seeds) {
    const run = new DungeonRun(level, { name: 'Tester', level: heroLevel, xp: 0, ...(level.area && !args.includes('bare') ? hills : kitted) }, seed, { weak, goats: pets });
    let ticks = 0, said = 0;
    while (!run.finished && ticks < 30 * 3600) {
      run.tick(); ticks++;
      if (nudge && Math.abs(run.t - 22) < TICK / 2) console.log('  nudge secret →', run.nudge('secret'));
      for (const e of run.drain()) {
        if (e.type === 'say') said++;
        if (!verbose || e.type === 'step' || e.type === 'spawn' || e.type === 'swing' || e.type === 'lunge') continue;
        const { type, t, result, ...rest } = e;
        console.log(`${t.toFixed(1).padStart(6)}  ${type.padEnd(9)} ${type === 'say' ? '"' + rest.text + '"' : JSON.stringify(rest)}`);
      }
    }
    const r = run.result;
    if (!r) { bad++; console.log(`dungeon ${id} seed ${seed}: DID NOT FINISH after ${clock(run.t)}, floor ${run.floorIndex + 1}, hero at ${run.hero.x.toFixed(1)},${run.hero.y.toFixed(1)} ${run.hero.state}, stop ${run.stopAt}`); continue; }
    rows.push({ r, said });
    if (nums.length && !args.includes('many')) console.log(`seed ${String(seed).padStart(2)}: ${r.kind.padEnd(7)} ${r.letter} (${r.total})  ${clock(r.time)}  floor ${r.floor}/${r.floors}  hp ${r.hero.hp}/${r.hero.hpMax}  gold ${r.loot.gold}  xp ${r.loot.xp}  lines ${said}  | ` + r.rows.map((x) => `${x.name.split(' ')[0]} ${x.letter}`).join(' '));
  }
  const won = rows.filter((x) => x.r.kind === 'won'), avg = (f) => (won.reduce((a, x) => a + f(x), 0) / Math.max(1, won.length));
  console.log(`${String(id).padStart(2)} ${level.name.padEnd(16)} ${level.floors.length} floors  won ${won.length}/${seeds.length}  time ${clock(avg((x) => x.r.time))} (par ${clock(level.par)})  hp left ${avg((x) => x.r.hero.hp).toFixed(0)}  gold ${avg((x) => x.r.loot.gold).toFixed(0)}  xp ${avg((x) => x.r.loot.xp).toFixed(1)}  lines ${avg((x) => x.said).toFixed(0)}  grades ${won.map((x) => x.r.letter).join('')}`);
}
process.exit(bad ? 1 : 0);
