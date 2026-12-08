// How risky the bosses are. For each dungeon: how often one adventurer is beaten by the boss, at the dungeon's
// comfortable power and well above it, with no armour on and with the whole set the boss calls for.
// Both are given the same power, so the difference is the armour alone.
//   node tools/boss.mjs [dungeon] [runs] [setting 0-3] [how many go together]
import { DUNGEONS, getLevel } from '../src/levels.js';
import { DungeonRun, heroPower, ratedOf, MOBS } from '../src/sim/run.js';
import { armourFor } from '../src/sim/gear.js';
const only = Number(process.argv[2] || 0), N = Number(process.argv[3] || 60), hard = Number(process.argv[4] || 0), many = Number(process.argv[5] || 1), all = Object.fromEntries(Object.keys(MOBS).map((k) => [k, 9]));
const SETS = [{}, { head: 'cap', hands: 'gloves', feet: 'boots', back: 'cloak' }, { head: 'helm', hands: 'gauntlets', feet: 'softBoots', back: 'quilt' }, { head: 'steelHelm', hands: 'steelGrips', feet: 'steelBoots', back: 'waxed' }, { head: 'fireHelm', hands: 'fireGrips', feet: 'fireBoots', back: 'lampCloak' }, { head: 'sunHelm', hands: 'sunGrips', feet: 'sunBoots', back: 'sunCloak' }];
const ARMS = [['sword', 'club', 'spear'], ['ironSword', 'mace', 'boarSpear'], ['steelSword', 'hammer', 'pike'], ['fireSword', 'fireMaul', 'fireLance'], ['sunSword', 'sunHammer', 'sunLance']];
function someone(power, worn) {                        // the least gear that comes to this power
  let best = null; for (let i = 0; i <= 45; i++) { const c = (k) => Math.max(0, Math.ceil((i - k) / 3)), h = { name: 'A', xp: 0, traits: [], slots: 12, knows: all, level: 1 + Math.floor(i / 5), kit: { atk: Math.min(7, c(0)), hp: Math.min(7, c(1)), def: Math.min(7, c(2)) }, weapons: ARMS[Math.min(4, Math.floor(i / 7))], worn }; best = h; if (heroPower(h) >= power) break; }
  return best;
}
for (const d of Object.values(DUNGEONS)) {
  if (only && d.id !== only) continue;
  const L = getLevel(d.id), [, hi] = ratedOf(L, hard), want = armourFor(L, hard), cells = [];
  for (const p of [hi, Math.round(hi * 1.35), Math.round(hi * 1.8)]) for (const worn of [{}, SETS[want]]) {
    const h = someone(p, worn); let boss = 0, way = 0, crush = 0, hits = 0;
    for (let s = 1; s <= N; s++) { const run = new DungeonRun(L, h, s * 613 + d.id, { hard, mates: Array.from({ length: many - 1 }, () => h) }); let t = 0; while (!run.finished && t++ < 30 * 3600) { run.tick(); for (const e of run.drain()) if (e.type === 'hurt' && (MOBS[e.by] || {}).rank === 'boss') { hits++; if (e.crush) crush++; } } if (run.result && run.result.kind === 'failed') { if (run.mobs.some((m) => m.rank === 'boss' && m.awake)) boss++; else way++; } }
    cells.push(`${worn.head ? 'armour' : 'none'} ${heroPower(h)}: ${Math.round(100 * boss / N)}%${way ? `+${Math.round(100 * way / N)}` : ''} (${(hits / N).toFixed(0)})`);
  }
  console.log(`${d.name.padEnd(18)} tier ${want} | ${cells.join(' | ')}`);
}
