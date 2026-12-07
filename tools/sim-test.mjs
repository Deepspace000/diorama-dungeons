// Plays dungeon runs with no graphics and prints what happened. A quick check that the hero
// gets through and that timing and grades are sensible.
//   node tools/sim-test.mjs            ten seeds, one line each
//   node tools/sim-test.mjs 3 -v       seed 3 with every event
//   node tools/sim-test.mjs 3 -v weak  the same with an underpowered hero
import { level1 } from '../src/level1.js';
import { DungeonRun, TICK } from '../src/sim/run.js';

const args = process.argv.slice(2), verbose = args.includes('-v'), weak = args.includes('weak'), nudge = args.includes('nudge');
const only = args.find((a) => /^\d+$/.test(a));
const seeds = only ? [Number(only)] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
if (args.includes('map')) console.log(level1().grid.toText());

for (const seed of seeds) {
  const run = new DungeonRun(level1(), { name: 'Tester', level: 1, xp: 0 }, seed, { weak });
  let ticks = 0, said = 0;
  while (!run.finished && ticks < 30 * 600) {
    run.tick(); ticks++;
    if (nudge && Math.abs(run.t - 22) < TICK / 2) console.log('  nudge secret →', run.nudge('secret'));
    for (const e of run.drain()) {
      if (e.type === 'say') said++;
      if (!verbose || e.type === 'step' || e.type === 'spawn') continue;
      const { type, t, result, ...rest } = e;
      console.log(`${t.toFixed(1).padStart(6)}  ${type.padEnd(9)} ${type === 'say' ? '"' + rest.text + '"' : JSON.stringify(rest)}`);
    }
  }
  const r = run.result;
  if (!r) { console.log(`seed ${seed}: DID NOT FINISH after ${run.t.toFixed(0)}s, hero at ${run.hero.x.toFixed(1)},${run.hero.y.toFixed(1)} state ${run.hero.state}, goal ${run.goals[run.goalAt]}`); continue; }
  console.log(`seed ${String(seed).padStart(2)}: ${r.kind.padEnd(7)} ${r.letter} (${r.total})  time ${r.time.toFixed(0)}s  hp ${r.hero.hp}/${r.hero.hpMax}  L${r.hero.level}  gold ${r.loot.gold} gems ${r.loot.gems}  secret ${r.secret}  lines ${said}  | ` +
    r.rows.map((x) => `${x.name.split(' ')[0]} ${x.letter}`).join(' '));
}
