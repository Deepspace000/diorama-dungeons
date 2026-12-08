// Every dungeon the game knows. Each has a level (how strong an adventurer it is meant for),
// a rough length, and a recipe for its floors. Layouts are fixed: the recipes never change, so
// a dungeon is the same every time it is entered.
import { level1 } from './level1.js';
import { makeFloor } from './sim/gen.js';

// A dungeon of several floors: ordinary floors ending in a ladder down, then the boss's floor.
function floors(seed, count, shape, boss) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const lastOne = i === count - 1, s = shape(i, lastOne);
    list.push(makeFloor({ seed: seed + i * 977, boss: lastOne ? boss : null, ...s }));
  }
  return list;
}
const cycle = (list, n, from = 0) => Array.from({ length: n }, (_, i) => list[(from + i) % list.length]);

export const DUNGEONS = {
  1: {
    id: 1, level: 1, name: 'Glowcap Hollow', par: 70, clearXp: 0,
    blurb: 'A cave mouth that breathes cool, damp air. Pale lights drift somewhere inside.',
    build: level1,
  },
  2: {
    id: 2, level: 1, name: 'Mossback Burrow', par: 125, clearXp: 3, needs: 1,
    blurb: 'A low tunnel scraped smooth by something with a hard shell. The moss is worn in tracks.',
    build: () => floors(2100, 2, (i, last) => ({
      bands: 2, length: last ? 24 : 22, creatures: last ? ['slime', 'beetle', 'slime'] : ['slime', 'beetle', 'bat', 'slime'],
      gather: 1, chests: last ? 0 : 1, fountain: last, glow: ['teal', 'violet'],
    }), { kind: 'bossBeetle', name: 'Old Ironshell', gold: 80, materials: { glowcap: 2, 'beetle shell': 2 } }),
  },
  3: {
    id: 3, level: 1, name: 'Dusk Gallery', par: 300, clearXp: 6, needs: 1,
    blurb: 'Tall, narrow halls. The roof is too dark to see, and it rustles.',
    build: () => floors(3100, 4, (i, last) => ({
      bands: 2 + (i % 2), length: 25, creatures: cycle(['bat', 'slime', 'bat', 'spider', 'beetle', 'bat'], last ? 4 : 5 + (i % 2), i * 2),
      gather: 1 + (i % 2), chests: 1, fountain: i === 1 || last, rest: i === 2, cocoon: i === 1, secret: i === 2, glow: ['violet', 'pink'],
    }), { kind: 'bossBat', hangs: true, name: 'The Dusk Mother', gold: 150, materials: { 'crystal shard': 3, 'bat wing': 2 } }),
  },
  4: {
    id: 4, level: 1, name: "Spinner's Deep", par: 600, clearXp: 12, needs: 1,
    blurb: 'Threads across the entrance, thick as rope. Deep inside, something plucks them.',
    build: () => floors(4100, 8, (i, last) => ({
      bands: 2 + (i % 2), length: 25, creatures: cycle(['spider', 'slime', 'beetle', 'spider', 'bat', 'sporeling', 'spider'], last ? 4 : 5 + (i % 3 === 0 ? 1 : 0), i * 3),
      gather: 1 + (i % 2), chests: 1, fountain: i % 3 === 1 || last, rest: i % 3 === 2, cocoon: i === 2 || i === 4, secret: i === 3, glow: ['pink', 'teal', 'violet'],
    }), { kind: 'bossSpider', hangs: true, name: 'The Broodweaver', gold: 260, materials: { 'crystal shard': 4, 'spider silk': 3 } }),
  },
  5: {
    id: 5, level: 1, name: 'Sporefall', par: 900, clearXp: 20, needs: 1,
    blurb: 'A crack in the hillside, breathing out slow green dust. It goes down a very long way.',
    build: () => floors(5100, 12, (i, last) => ({
      bands: 2 + (i % 2), length: 25, creatures: cycle(['sporeling', 'slime', 'bat', 'sporeling', 'beetle', 'spider', 'sporeling', 'bat'], last ? 4 : 5 + (i % 3 === 1 ? 1 : 0), i * 3),
      gather: 1 + (i % 2), chests: 1, fountain: i % 3 === 1 || last, rest: i % 3 === 2 || i === 6, cocoon: i === 3 || i === 8, secret: i === 2 || i === 7, glow: ['teal', 'pink', 'violet'],
    }), { kind: 'bossSpore', name: 'The Bloom', gold: 380, materials: { glowcap: 6, 'spore cap': 3 } }),
  },
};

const built = new Map();
// The whole dungeon: its details plus its floors. Built once and kept, since it never changes.
export function getLevel(id) {
  if (!built.has(id)) { const d = DUNGEONS[id]; built.set(id, { ...d, floors: d.build() }); }
  return built.get(id);
}

// A feel for a dungeon's size, as an adventurer would put it at the entrance.
// The real time is only learned by finishing it.
export function sizeFeel(parSeconds) {
  if (parSeconds < 100) return 'It looks quaint. A minute or two of work.';
  if (parSeconds < 240) return 'It looks small. A few minutes, no more.';
  if (parSeconds < 480) return 'It looks a fair size. Not a quick job.';
  if (parSeconds < 780) return 'It looks quite large. This could take a good while.';
  if (parSeconds < 5400) return 'It feels deep. Do not expect them back soon.';
  if (parSeconds < 6 * 3600) return 'It looks very large and could take several hours.';
  return 'Wow, it feels vast. This might take a long while.';
}
