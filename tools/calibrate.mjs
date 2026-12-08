// Works out how strong an adventurer has to be for each dungeon. Plays many runs at each step up a
// ladder of gear, once knowing nothing about the creatures and once knowing them all, and prints
// how often they get through.
//   node tools/calibrate.mjs [dungeon] [runs] [tough=1.3] [mates=1]      mates: that many more of the same adventurer go along
import { DUNGEONS, getLevel } from '../src/levels.js';
import { DungeonRun, heroPower, partyPower, MOBS } from '../src/sim/run.js';

const args = process.argv.slice(2), nums = args.filter((a) => /^\d+$/.test(a)).map(Number);
const only = nums[0] || 0, N = nums[1] || 24, tough = Number((args.find((a) => a.startsWith('tough=')) || '=0').split('=')[1]), mates = Number((args.find((a) => a.startsWith('mates=')) || '=0').split('=')[1]);
// gear bought a step at a time, in an order a sensible player might choose
const ladder = [
  { kit: {} }, { kit: { atk: 1 } }, { kit: { atk: 1, hp: 1 } }, { kit: { atk: 1, hp: 1, def: 1 } }, { kit: { atk: 2, hp: 1, def: 1 } }, { kit: { atk: 2, hp: 2, def: 1 } }, { kit: { atk: 2, hp: 2, def: 2 } },
  { kit: { atk: 2, hp: 2, def: 2 }, weapons: ['sword', 'club'] }, { kit: { atk: 2, hp: 2, def: 2 }, weapons: ['sword', 'club', 'spear'] },
  { kit: { atk: 2, hp: 2, def: 2 }, weapons: ['sword', 'club', 'spear'], potions: 2 },
];
const all = Object.fromEntries(Object.keys(MOBS).map((k) => [k, 9]));
for (const d of Object.values(DUNGEONS)) {
  if (only && d.id !== only) continue;
  const level = { ...getLevel(d.id) }; if (tough) level.tough = tough;
  for (const knows of [{}, all]) {
    const cells = []; let time = 0, wins = 0;
    for (const step of ladder) {
      const hero = { name: 'T', level: 1, xp: 0, traits: [], slots: 12, weapons: ['sword'], knows, ...step }, crew = Array.from({ length: mates }, () => hero), power = mates ? partyPower([hero, ...crew]) : heroPower(hero);
      let won = 0;
      for (let seed = 1; seed <= N; seed++) {
        const run = new DungeonRun(level, hero, seed * 13 + d.id, { mates: crew }); let t = 0;
        while (!run.finished && t++ < 30 * 3600) { run.tick(); run.drain(); }
        if (run.result && run.result.kind === 'won') { won++; wins++; time += run.result.time; }
      }
      cells.push(`P${power}:${String(Math.round(100 * won / N)).padStart(3)}%`);
    }
    console.log(`${String(d.id).padStart(2)} ${d.name.padEnd(16)} tough ${String(level.tough || 1).padEnd(4)} rated ${(d.power || []).join('-').padEnd(5)} ${knows === all ? 'knows all' : 'knows 0  '} | ${cells.join(' ')} | ${wins ? Math.round(time / wins) + 's' : ''}`);
  }
}
