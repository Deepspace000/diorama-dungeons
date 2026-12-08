// How parties do against going alone. For every dungeon it finds the gear one adventurer wins with about
// half the time or a bit more, then sends one to five of that same adventurer in together.
// Prints how often they win, how long it takes, how many creatures fall, and what each one earns.
//   node tools/party.mjs [dungeon] [runs] [setting 0-3]
import { DUNGEONS, getLevel } from '../src/levels.js';
import { DungeonRun, heroPower, MOBS } from '../src/sim/run.js';
const only = Number(process.argv[2] || 0), N = Number(process.argv[3] || 20), hard = Number(process.argv[4] || 0), all = Object.fromEntries(Object.keys(MOBS).map((k) => [k, 9]));
const steps = []; for (let i = 0; i <= 24; i++) { const a = Math.ceil(i / 3), b = Math.ceil((i - 1) / 3), c = Math.ceil((i - 2) / 3); steps.push({ level: 1 + Math.floor(i / 4), kit: { atk: Math.max(0, a), hp: Math.max(0, b), def: Math.max(0, Math.min(5, c)) }, weapons: i > 3 ? ['sword', 'club', 'spear'] : ['sword'] }); }
const who = (st, i) => ({ name: 'A' + i, xp: 0, traits: [], slots: 8, knows: all, look: 1, ...st });
function tally(L, st, many, n) {
  const o = { won: 0, time: 0, kills: 0, most: 0, gold: 0, xp: 0, stuck: 0, out: 0 };
  for (let s = 1; s <= n; s++) {
    const crew = Array.from({ length: many }, (_, i) => who(st, i)), run = new DungeonRun(L, crew[0], s * 977 + L.id, { mates: crew.slice(1), hard }); let t = 0;
    while (!run.finished && t++ < 30 * 3600) { run.tick(); run.drain(); if (t % 15 === 0) o.most = Math.max(o.most, run.mobs.filter((m) => m.awake).length); }
    if (!run.finished) { o.stuck++; continue; }
    if (run.result.kind === 'won') { o.won++; o.time += run.t; o.kills += run.stats.kills; o.gold += run.result.loot.gold / many; o.xp += run.stats.xp; o.out += run.mates.filter((c) => c.out).length; }
  }
  return o;
}
const sum = [0, 0, 0, 0, 0]; let rows = 0;
for (const d of Object.values(DUNGEONS)) {
  if (only && d.id !== only) continue;
  const L = getLevel(d.id), st = steps.find((q) => tally(L, q, 1, N).won >= N * 0.55) || steps.at(-1); rows++;
  console.log(`${d.name}, one of power ${heroPower(who(st, 0))}`);
  for (let many = 1; many <= 5; many++) { const o = tally(L, st, many, N), w = o.won || 1; sum[many - 1] += 100 * o.won / N; console.log(`  ${many}: won ${String(Math.round(100 * o.won / N)).padStart(3)}%  ${Math.round(o.time / w)}s  ${Math.round(o.kills / w)} beaten, up to ${o.most} at once  each: ${Math.round(o.gold / w)} gold ${Math.round(o.xp / w)} xp  ${(o.out / w).toFixed(1)} dropped out${o.stuck ? `  STUCK ${o.stuck}` : ''}`); }
}
console.log('average won, one to five:', sum.map((v) => Math.round(v / rows) + '%').join('  '));
