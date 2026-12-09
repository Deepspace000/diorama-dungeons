// How the area three dungeons stand up to steel, fire and citrine gear at a chosen toughness.
//   node tools/tough3.mjs <dungeon> [runs] [tough,tough,...]      no toughness given: the dungeon's own
import { getLevel } from '../src/levels.js';
import { DungeonRun, heroPower, MOBS } from '../src/sim/run.js';
const id = Number(process.argv[2]), N = Number(process.argv[3] || 20), all = Object.fromEntries(Object.keys(MOBS).map((k) => [k, 9]));
const crew = [
  { name: 'steel', level: 4, kit: { atk: 3, hp: 3, def: 3 }, weapons: ['steelSword', 'hammer', 'pike'], worn: { head: 'steelHelm', hands: 'steelGrips', feet: 'steelBoots' }, potions: 2 },
  { name: 'fire', level: 6, kit: { atk: 4, hp: 4, def: 4 }, weapons: ['fireSword', 'fireMaul', 'fireLance'], worn: { head: 'fireHelm', hands: 'fireGrips', feet: 'fireBoots', charm: 'locket' }, potions: 3 },
  { name: 'citrine', level: 8, kit: { atk: 5, hp: 5, def: 5 }, weapons: ['sunSword', 'sunHammer', 'sunLance'], worn: { head: 'sunHelm', hands: 'sunGrips', feet: 'sunBoots', charm: 'ring' }, potions: 4 },
  { name: 'citrine12', level: 12, kit: { atk: 5, hp: 5, def: 5 }, weapons: ['sunSword', 'sunHammer', 'sunLance'], worn: { head: 'sunHelm', hands: 'sunGrips', feet: 'sunBoots', charm: 'ring' }, potions: 4 },
].map((h) => ({ xp: 0, traits: [], slots: 12, knows: all, owned: h.weapons, auto: true, ...h }));
const own = getLevel(id).tough, list = process.argv[4] ? process.argv[4].split(',').map(Number) : [own];
for (const tough of list) {
  const level = { ...getLevel(id), tough };
  const cells = crew.map((h) => { let won = 0; for (let s = 1; s <= N; s++) { const run = new DungeonRun(level, h, s * 13 + id, { hard: 0, mates: [], quests: [] }); let t = 0; while (!run.finished && t++ < 30 * 4000) { run.tick(); run.drain(); } if (run.result && run.result.kind === 'won') won++; } return `${h.name} ${heroPower(h)}: ${String(Math.round(100 * won / N)).padStart(3)}%`; });
  console.log(`${id} tough ${tough}${tough === own ? ' (now)' : ''}  ${cells.join('  ')}`);
}
