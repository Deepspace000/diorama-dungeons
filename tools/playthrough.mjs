// Plays the whole game from the start with a simple, sensible player, and prints when each thing was reached.
// Times are hours of the game's own clock with somebody there to send people out at once.
//   node tools/playthrough.mjs [adventurers 1-5] [hours] [seed] [late]      late: hidden places are only explored after 3 hours
import { Game, shopList, hardestOpen, popOf, giveTo } from '../src/game/state.js';
import { BUILDINGS, UPGRADES, MATERIAL_PRICE, FOUND_AT, upgradeOf } from '../src/game/buildings.js';
import { GIVERS, QUESTS, PLACES_HIDDEN, askOf } from '../src/game/quests.js';
import { WORN, WEAPONS, TIERS } from '../src/sim/gear.js';
import { HARD, ratedOf, heroPower } from '../src/sim/run.js';
import { DUNGEONS } from '../src/levels.js';

const want = Number(process.argv[2] || 3), hours = Number(process.argv[3] || 40), seed = Number(process.argv[4] || 1), late = process.argv[5] === 'late';
const T0 = 1_800_000_000_000 + seed * 977_000, g = new Game(null, T0), seen = new Set(), tally = { won: 0, failed: 0, gold: 0, quests: 0 };
const pays = {}; let now = T0; const at = () => ((now - T0) / 3600e3).toFixed(1).padStart(5) + ' h', note = (key, text) => { if (!seen.has(key)) { seen.add(key); console.log(at(), ' ', text); } };
g.addHero('Wren');
const reserve = () => {                                   // finds still needed for upgrades and gear are kept, the rest is sold
  const keep = {}; const add = (n) => { for (const [k, v] of Object.entries(n || {})) keep[k] = (keep[k] || 0) + v; };
  for (const id of Object.keys(UPGRADES)) for (const U of UPGRADES[id]) add(U.needs);
  for (const it of [...Object.values(WEAPONS), ...Object.values(WORN)]) if (it.needs) for (let i = 0; i < want; i++) add(it.needs);
  return keep;
};
const KEEP = reserve(), first = ['smith', 'armourer', 'trader', 'herbs', 'loft'], order = [...first, ...Object.keys(BUILDINGS).filter((id) => id !== 'tavern' && !first.includes(id))];
const worth = (hero, id) => { const c = JSON.parse(JSON.stringify(hero)); giveTo(c, id); return heroPower(c, true) - heroPower(hero, true); };      // what the next level, or the new thing, adds

while (now - T0 < hours * 3600e3) {
  for (const d of g.advance(now)) { tally[d.kind] = (tally[d.kind] || 0) + 1; tally.gold += d.gold || 0; if (process.env.PAY) { const k = `${d.levelId ?? d.levelName} ${d.hard || 0}`; (pays[k] = pays[k] || []).push(d.gold || 0); } if (d.level) note('lv' + d.level, `an adventurer is level ${d.level}`); }
  for (const id of Object.keys(DUNGEONS)) { const c = g.clears[id]; if (c && c.count) for (let h = 0; h <= (c.hard || 0); h++) note(`c${id}.${h}`, `beat ${DUNGEONS[id].name} on ${HARD[h].name}`); }
  if (!late || now - T0 > 3 * 3600e3) for (const p of Object.keys(PLACES_HIDDEN)) g.act('explore', [p], now);
  for (const e of [...g.quests.active]) if (e.got >= QUESTS[e.id].n && g.act('quest', ['handin', e.id, g.heroes[0].id], now)) { tally.quests++; if (tally.quests === 1 || tally.quests === 10 || tally.quests === 20 || tally.quests === 30) note('q' + tally.quests, `${tally.quests} quests handed in`); }
  const best = Math.max(...g.heroes.map((h) => g.power(h)));
  for (const by of Object.keys(GIVERS)) { const a = askOf(by, g.quests, g.found, now); if (a.state === 'offer' && best >= DUNGEONS[a.quest.level].power[0]) g.act('quest', ['accept', by], now); }
  // the town first needs a smith and an armourer, then people, then the rest
  const goal = order.find((id) => !g.built[id]);
  if (g.heroes.length < want && g.heroes.length < g.beds()) { const o = g.offers.find((x) => g.canHire(x.id).ok); if (o && g.gold > 500) { g.hire(now, o.id); note('h' + g.heroes.length, `${g.heroes.length} adventurers`); } }
  for (const hero of g.heroes) {
    if (hero.runId || hero.haul) continue;
    for (let n = 0; n < 20; n++) {                        // whatever gives most power for its price
      const spare = g.gold - (goal ? BUILDINGS[goal].cost * 0.6 : 0);      // half the next building's price is kept back: there is always another level of something to buy
      const list = shopList(hero, g.gold, g.built, g.materials).filter((i) => i.ok && !i.have && (i.cost <= spare || (i.id === 'draught' && i.to <= 3) || (i.id === 'pack' && i.to <= 2)) && /^(kit|weapon|worn|pack|draught)/.test(i.id)).map((i) => ({ ...i, v: i.id === 'pack' ? 1 : i.id === 'draught' ? 0.6 : worth(hero, i.id) })).filter((i) => i.v > 0).sort((a, b) => b.v / (b.cost + 20) - a.v / (a.cost + 20));
      if (!list.length || !g.act('buy', [hero.id, list[0].id], now)) break;
      const T = (WEAPONS[list[0].id.split(':')[1]] || WORN[list[0].id.split(':')[1]] || {}).tier; if (T > 1) note('t' + T, `first ${TIERS[T].name.toLowerCase()} thing bought: ${list[0].name}`);
    }
    while (hero.potions < 2 && g.gold > 60 && g.act('buy', [hero.id, 'potion'], now)) { /* two draughts */ }
  }
  if (goal && g.gold >= BUILDINGS[goal].cost && g.act('build', [goal], now)) note('b' + goal, `built: ${BUILDINGS[goal].name}`);
  for (const id of Object.keys(UPGRADES)) { const U = g.built[id] && upgradeOf(g.built, id); if (U && g.act('build', [id], now)) note('u' + U.name, `improved: ${U.name}`); }
  if (g.built.trader) for (const [k, v] of Object.entries(g.materials)) if (!KEEP[k] && MATERIAL_PRICE[k]) g.act('sellfinds', [k], now);
  const lack = new Set();                                 // finds the next improvement or the next better thing is waiting for
  const need = (n) => { for (const [k, v] of Object.entries(n || {})) if ((g.materials[k] || 0) < v) lack.add(k); };
  for (const id of Object.keys(UPGRADES)) { const U = g.built[id] && upgradeOf(g.built, id); if (U) need(U.needs); }
  for (const h of g.heroes) for (const i of shopList(h, 1e9, g.built, g.materials)) if (i.short && !i.past) need(i.needs);
  const holds = new Set([...lack].flatMap((k) => FOUND_AT[k] || []));
  for (const hero of g.heroes) {
    if (hero.runId || hero.haul) continue; g.settle(hero, now);
    if (hero.doing && hero.doing.until > now) continue;
    if (hero.health < 0.75 || hero.morale < 45) { if (!(hero.health < 0.75 && g.act('treat', [hero.id, 'meal'], now))) g.act('treat', [hero.id, 'rest'], now); continue; }
    const p = g.power(hero); let pick = null;
    const busy = new Set(g.runs.map((r) => r.levelId));
    let easy = null;                                      // if nothing is comfortable, the easiest place that is not hopeless
    for (const d of Object.values(DUNGEONS)) for (let h = 0; h <= hardestOpen(g.clears[d.id], g); h++) {
      if (popOf(g, d.id, now).settled) continue;
      const [lo, hi] = ratedOf(d, h); if (p >= lo && (!easy || hi < easy.hi)) easy = { id: d.id, h, hi }; if (p < (lo + hi) / 2) continue;
      const fresh = !g.clears[d.id] || !g.clears[d.id].count || (g.clears[d.id].hard || 0) < h, job = g.quests.active.some((e) => QUESTS[e.id].level === d.id && e.got < QUESTS[e.id].n);
      const score = hi * (busy.has(d.id) ? 0.5 : 1) + (fresh ? 12 : 0) + (job && !busy.has(d.id) ? 15 : 0) + (holds.has(d.id) && !busy.has(d.id) ? 25 : 0); if (!pick || score > pick.score) pick = { id: d.id, h, score };
    }
    pick = pick || easy; if (!pick) continue; g.act('hard', [pick.id, pick.h], now); g.send(hero.id, pick.id, now);
  }
  now += 10e3; if ((now - T0) % 3600e3 === 0 && [1, 2, 3, 5, 8, 12, 20].includes((now - T0) / 3600e3)) console.log(at(), `  -- ${tally.gold} gold from dungeons so far, ${g.gold} in the pot`);
}
console.log(`\nafter ${hours} hours: ${tally.won} won, ${tally.failed} lost, ${tally.quests} quests, ${g.gold} gold in the pot, power ${g.heroes.map((h) => g.power(h)).join(' ')}, levels ${g.heroes.map((h) => h.level).join(' ')}`);
for (const h of g.heroes) console.log(h.name, [...h.weapons, ...Object.values(h.worn)].join(' '));
console.log('kept:', JSON.stringify(g.materials));
if (process.env.PAY) for (const [k, v] of Object.entries(pays)) console.log(k, v.length, Math.round(v.reduce((a, b) => a + b) / v.length));
