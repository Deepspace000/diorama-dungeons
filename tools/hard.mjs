// How five typical adventurers, one to each tier of gear, do in every dungeon at each setting (normal, hard, very hard).
// Prints the power each needs on paper and how often they get through.   node tools/hard.mjs [dungeon] [runs]
import { DUNGEONS, getLevel } from '../src/levels.js';
import { DungeonRun, heroPower, HARD, ratedOf, MOBS } from '../src/sim/run.js';
const only = Number(process.argv[2] || 0), N = Number(process.argv[3] || 12), all = Object.fromEntries(Object.keys(MOBS).map((k) => [k, 9]));
const crew = [
  { name: 'plain', level: 2, kit: { atk: 1, hp: 1, def: 1 }, weapons: ['sword', 'club'], worn: { head: 'cap' } },
  { name: 'iron', level: 3, kit: { atk: 2, hp: 2, def: 2 }, weapons: ['ironSword', 'mace', 'boarSpear'], worn: { head: 'cap' }, potions: 1 },
  { name: 'steel', level: 4, kit: { atk: 3, hp: 3, def: 3 }, weapons: ['steelSword', 'hammer', 'pike'], worn: { head: 'steelHelm', hands: 'steelGrips', feet: 'steelBoots' }, potions: 2 },
  { name: 'fire', level: 6, kit: { atk: 4, hp: 4, def: 4 }, weapons: ['fireSword', 'fireMaul', 'fireLance'], worn: { head: 'fireHelm', hands: 'fireGrips', feet: 'fireBoots', charm: 'locket' }, potions: 3 },
  { name: 'citrine', level: 8, kit: { atk: 5, hp: 5, def: 5 }, weapons: ['sunSword', 'sunHammer', 'sunLance'], worn: { head: 'sunHelm', hands: 'sunGrips', feet: 'sunBoots', charm: 'ring' }, potions: 4 },
].map((h) => ({ xp: 0, traits: [], slots: 12, knows: all, owned: h.weapons, auto: true, ...h }));
console.log('power:', crew.map((h) => `${h.name} ${heroPower(h)}`).join('  '));
for (const d of Object.values(DUNGEONS)) {
  if (only && d.id !== only) continue;
  for (let hard = 0; hard < HARD.length; hard++) {
    const cells = crew.map((h) => { let won = 0; for (let s = 1; s <= N; s++) { const run = new DungeonRun(getLevel(d.id), h, s * 13 + d.id, { hard, mates: [], quests: [] }); let t = 0; while (!run.finished && t++ < 30 * 4000) { run.tick(); run.drain(); } if (run.result && run.result.kind === 'won') won++; } return `${h.name} ${String(Math.round(100 * won / N)).padStart(3)}%`; });
    console.log(`${String(d.id).padStart(2)} ${HARD[hard].name.padEnd(9)} rated ${ratedOf(d, hard).join('-').padEnd(6)} ${cells.join('  ')}`);
  }
}
