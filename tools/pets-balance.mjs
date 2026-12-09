// How much do battle pets help? Wins out of N runs (default 40) for a few dungeons and hero levels, played through the game itself
// (Game.send), with no pets, one goat, various pets, and one more adventurer of the same kind for comparison.
//   node tools/pets-balance.mjs            the usual table
//   node tools/pets-balance.mjs 60 bear,wolf,boar   60 runs, and one more column
import { Game } from '../src/game/state.js';
import { PETS } from '../src/game/pets.js';

const n = Number(process.argv[2]) || 40, extra = process.argv.slice(3).map((a) => a.split(','));
const cases = [[3, 2], [5, 4], [8, 6], [11, 8], [14, 10]];
const sets = [[], ['goat'], ['bear'], ['dog', 'fox', 'snake'], ['unicorn', 'spider', 'owl'], ['bear', 'drake', 'griffin'], ['mate'], ...extra];
const T0 = 1_800_000_000_000;
console.log('dungeon/level'.padEnd(14) + sets.map((s) => (s.join('+') === 'mate' ? 'one more adventurer' : s.join('+') || 'none').padStart(22)).join(''));
for (const [id, level] of cases) {
  let row = `d${id} lvl ${level}`.padEnd(14);
  for (const set of sets) {
    let won = 0;
    for (let seed = 1; seed <= n; seed++) {
      const g = new Game(null, T0), a = g.addHero('A'), b = g.addHero('B'); for (const h of [a, b]) { h.level = level; h.kit = { atk: Math.min(4, level), hp: Math.min(4, level), def: Math.min(4, level) }; }
      const rec = g.send(a.id, id, T0, false, set[0] === 'mate' ? [b.id] : []); rec.seed = seed * 7919 + 13;
      if (set[0] !== 'mate' && set.length) rec.goats = set.map((kind, i) => ({ id: 'p' + (i + 1), name: kind, coat: 'pet_' + kind, kind, health: 1, xp: 0 }));
      const r = Game.play(rec, 7200).run; if (r.result && r.result.kind === 'won') won++;
    }
    row += `${won}/${n}`.padStart(22);
  }
  console.log(row);
}
void PETS;
