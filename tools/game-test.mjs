// Checks the game outside a run, with no windows: hiring, sending, nudges, runs finishing while
// away, the shop, packs, what adventurers learn, morale, and what they do after a bad run.
//   node tools/game-test.mjs
import fs from 'node:fs';
import { DECOR, DEAR, decorPrice, decorOf, DECOR_SCORE } from '../src/game/decor.js';
import { dressInside } from '../src/inside.js';
import { villagersOf, houseCap, VILLAGE } from '../src/game/villagers.js';
import { BUILD, TIRED, sleepNeed, sleepLeft, BED_COSTS, againWhy, startOver, Game, popOf, pelletOf, CREEP, hardestOpen, AWAY_CAP, AWAY_PAY, summarise, MORALE, PLANS, HEALTH, MAX_HEROES, shopList, shelfOf, moraleChange, moodOf, plansFor, slotsOf } from '../src/game/state.js';
import { BUILDINGS, ACTIVITIES, SHOPS, PLOTS, HUNT } from '../src/game/buildings.js';
import { DungeonRun, heroPower, heroStats, partyPower, xpForLevel, MOBS } from '../src/sim/run.js';
import { SKILLS, gearOf, KIT } from '../src/sim/gear.js';
import { DUNGEONS, getLevel } from '../src/levels.js';
import { makeFloor } from '../src/sim/gen.js';
import { tongue, misplaced, VOICES, VOICE_LINES } from '../src/sim/barks.js';
import { GIVERS, QUESTS, PLACES_HIDDEN, QUESTS_AT_ONCE, askOf, payOf } from '../src/game/quests.js';
import { UPGRADES, MATERIAL_PRICE } from '../src/game/buildings.js';
import { WEAPONS, WORN, TIERS, PACKS, DRAUGHT, draughtOf, levelCost, armAt, wornAt, armOf } from '../src/sim/gear.js';
import { HARD, ratedOf } from '../src/sim/run.js';
import { HOUSES, HOUSE_COUNT, residentsOf, populationOf, BASE_POPULATION } from '../src/game/houses.js';
import { buildTown } from '../src/town.js';
import { PETS, PET_KINDS, PET_XP, companionsOf } from '../src/game/pets.js';

let failed = 0;
const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}${detail ? '  (' + detail + ')' : ''}`); };
const T0 = 1_800_000_000_000, sec = (n) => T0 + n * 1000;
const STRONG = { atk: 2, hp: 2, def: 2 };
const play = (level, hero, seed, each) => { const run = new DungeonRun(level, hero, seed); let t = 0; const seen = []; while (!run.finished && t++ < 30 * 1800) { if (each) each(run, t); run.tick(); seen.push(...run.drain()); } return { run, r: run.result, seen }; };

// ── a first adventurer goes out and comes back ──
BUILD.seconds = 0;                                       // in these checks a building stands the moment it is paid for; building time has its own check below
let g = new Game(null, T0);
const wren = g.addHero('Wren'); wren.kit = { ...STRONG };          // well kitted, so that this part is about the plumbing
const r1 = g.send(wren.id, 1, T0);
check('send starts a run', !!r1 && wren.runId === r1.id);
check('cannot send someone who is out', g.send(wren.id, 1, T0) === null);
check('nothing finished after 30 s', g.advance(sec(30)).length === 0 && g.runs[0].status.t > 29);
const done = g.advance(sec(200));
check('run finished by 200 s', done.length === 1 && done[0].kind === 'won', JSON.stringify(done[0]));
check('anyone may be sent to any dungeon from the start', g.canSend(wren, 3, sec(201)).ok && new Game(null, T0).canSend({ runId: null, morale: 70, health: 1 }, 5, T0).ok);
check('rewards arrived', g.gold >= 40 && g.fame > 0 && g.clears[1].count === 1 && wren.runId === null, `gold ${g.gold} fame ${g.fame} last ${g.clears[1].lastTime}s`);
check('level 1 for a while', wren.level === 1 && wren.xp > 5 && wren.xp < 60, `xp ${wren.xp}`);
check('a win lifts morale', wren.morale > MORALE.start, `morale ${wren.morale}`);
check('they learned about what they fought', (wren.knows.slime || 0) >= 3 && wren.knows.boss >= 1, JSON.stringify(wren.knows));

// ── hiring ──
g.gold = 600;
check('can hire with enough gold', g.canHire().ok);
const before = g.gold, second = g.hire(sec(210), g.offers[1].id);
check('three posters are up', g.offers.length === 3 && new Set(g.offers.map((o) => o.voice)).size === 3, g.offers.map((o) => `${o.name} ${o.cost}g ${o.voice}`).join(', '));
check('hire costs gold and adds someone new', !!second && g.gold < before && g.gold >= before - 330 && second.name !== 'Wren' && second.look !== 1 && g.offers.length === 3, second && `${second.name}, look ${second.look}, ${second.traits}`);
g.gold = 600; const third = g.hire(sec(211), g.offers[0].id);
check('the tavern sleeps three', !!third && g.beds() === 3 && !g.canHire().ok, g.canHire().why);
g.act('dismiss', [third.id], sec(212));
check('someone can be let go to make room, but not the last one', g.heroes.length === 2 && g.canHire().ok && !new Game(null, T0).act('dismiss', [1], T0));
second.kit = { ...STRONG };

// ── a level gained in a run, and the god hand ──
{
  const r = new DungeonRun(getLevel(1), { name: 'Tester', level: 1, xp: 0 }, 5), h = r.hero, first = h.xpNext; let ups = 0; const say = r.emit.bind(r);
  r.emit = (kind, d) => { if (kind === 'levelUp' && ++ups > 50) throw new Error('endless level-ups'); return say(kind, d); };
  let died = null; try { r.gainXp(first - h.xp + 1); } catch (e) { died = e.message; }
  check('one level is gained once, and the next one costs more', !died && h.level === 2 && ups === 1 && h.xpNext > first, `${died || ''} level ${h.level} ups ${ups} next ${h.xpNext}`);
  check('three god strikes free in every run', h.hands === 3 && h.handsMax === 3, `${h.hands}/${h.handsMax}`);
  const hits = [];
  for (let k = 0; k < 4; k++) { const m = r.mobs.find((q) => !q.dead); m.awake = true; m.safe = 0; m.hp = m.hpMax = 9999; r.pointedAt = -9; const was = m.hp; r.point(m.x, m.span ? m.y + m.r * 0.7 : m.y); hits.push(was - m.hp); }
  check('a god strike does harm, uses one up, and they run out', hits.slice(0, 3).every((n) => n >= 2) && hits[3] === 0 && h.hands === 0, `${hits} left ${h.hands}`);
}

// ── two out at once, one of them nudged; the same record always plays out the same way ──
const a = g.send(wren.id, 1, sec(300)), b = g.send(second.id, 1, sec(305));
g.advance(sec(320));
check('nudge is recorded', g.nudge(a.id, Math.round(24 * 30), 'secret') && a.nudges.length === 1);
const once = Game.play(a, 400).run.result, twice = Game.play(a, 400).run.result;
check('a run replays identically', JSON.stringify(once) === JSON.stringify(twice) && once.nudgesUsed === 1, `secret ${once.secret}, grade ${once.letter}`);
check('repeat runs teach less', once.loot.xp < 15, `xp ${once.loot.xp}`);
const both = g.advance(sec(600));
check('both came home', both.length === 2 && g.runs.length === 0, both.map((d) => `${d.heroName} ${d.kind} ${d.letter}`).join(', '));

// ── closing the game: saved, reopened much later ──
g.advance(sec(1500));                                             // long enough for anyone to be patched up
g.send(wren.id, 1, sec(1500));
const saved = JSON.parse(JSON.stringify(g));
const later = new Game(saved, sec(1500 + 3600));
check('a run finishes while the game is closed', later.advance(sec(1500 + 3600)).length >= 1 && later.runs.length === 0);
g.advance(sec(1800)); g.send(second.id, 1, sec(1800)); g.advance(sec(1801));
const longGone = new Game(JSON.parse(JSON.stringify(g)), sec(1801 + AWAY_CAP + 5000));
check('time away is capped', Math.abs((sec(1801 + AWAY_CAP + 5000) - longGone.runs[0].startedAt) / 1000 - (AWAY_CAP + 1)) < 2);
{ // a run that ends while the game is closed brings home half its gold
  const q = new Game(null, T0), w = q.addHero('Moss'); q.send(w.id, 1, T0); const kept = JSON.stringify(q);
  let open = null; for (let t = T0; t < T0 + 900000 && !open; t += 1000) open = q.advance(t)[0] || null;
  const shut = new Game(JSON.parse(kept), open.at + 600000), back = shut.advance(open.at + 600000)[0], note = summarise([back])[0];
  check('a run that ends while the game is closed brings home a fifth of the gold', open.gold > 10 && !open.halfPay && back.gold === Math.floor(open.gold * AWAY_PAY) && back.halfPay && note.halfPay && shut.gold === back.gold && !('closed' in JSON.parse(JSON.stringify(shut))), `${open.gold} watched, ${back && back.gold} closed`); }

// ── a save from the first build ──
const old = new Game({ name: 'Pip', level: 2, xp: 37, gold: 225, gems: 1, materials: { glowcap: 6 }, runs: 2, clears: { 1: { letter: 'A', total: 86, time: 69 } }, nudges: false }, T0);
check('old save carries over', old.heroes.length === 1 && old.heroes[0].name === 'Pip' && old.gold === 225 && old.clears[1].count === 1 && old.settings.nudges === false && old.heroes[0].morale === MORALE.start && old.heroes[0].weapons[0] === 'sword');

// ── power, and dungeons that are too much for a newcomer ──
const bare = { name: 'T', level: 1, xp: 0, traits: [] }, kitted = { ...bare, kit: STRONG };
let wonBare = 0, wonKit = 0; const N = 30;
for (let s = 1; s <= N; s++) { if (play(getLevel(1), bare, s * 17).r.kind === 'won') wonBare++; if (play(getLevel(1), kitted, s * 17).r.kind === 'won') wonKit++; }
check('a newcomer rarely gets through the first dungeon first go', wonBare < N * 0.6 && wonBare > 0, `${wonBare}/${N}`);
check('kitted out for their level, they do', wonKit >= N * 0.9, `${wonKit}/${N}`);
check('power: 5 bare, more with kit, weapons and draughts', heroPower(bare) === 5 && heroPower(kitted) === 8 && heroPower({ ...kitted, weapons: ['sword', 'club'], potions: 1 }) > 8);
check('every dungeon has a rating, rising', Object.values(DUNGEONS).every((d, i, all) => d.power && d.power[0] < d.power[1] && (!i || d.power[0] >= all[i - 1].power[0])), Object.values(DUNGEONS).map((d) => d.power.join('-')).join(' '));
check('low morale weakens, high morale helps', heroPower({ ...kitted, mood: -0.25 }) < heroPower(kitted) && moodOf({ morale: 90 }) > 0 && moodOf({ morale: 50, shaken: true }) < 0);

// ── the shop ──
g = new Game(null, T0); const pim = g.addHero('Pim'); g.gold = 1000;
const price = (id) => shopList(pim, g.gold, g.built).find((i) => i.id === id);
{ const can = shopList(pim, 99999, { tavern: true }).filter((i) => i.ok).map((i) => i.id).sort().join(); check('with no shops built, the innkeeper has only a belt, draughts and a satchel', can === 'belt,draught,pack,potion' && /blacksmith/.test(price('kit:atk').why) && /armourer/.test(price('kit:hp').why) && !g.act('buy', [pim.id, 'kit:atk'], T0) && !g.act('buy', [pim.id, 'weapon:club'], T0), can); }
g.built.smith = g.built.armourer = g.built.trader = true;
check('kit can be bought up to the cap for their level', g.act('buy', [pim.id, 'kit:atk'], T0) && g.act('buy', [pim.id, 'kit:atk'], T0) && !g.act('buy', [pim.id, 'kit:atk'], T0) && pim.kit.atk === 2 && /level 2/.test(price('kit:atk').why), price('kit:atk').why);
check('buying costs gold', g.gold === 1000 - KIT.atk.costs[0] - KIT.atk.costs[1], `gold ${g.gold}`);
check('a new weapon goes in the pack if there is room', g.act('buy', [pim.id, 'weapon:club'], T0) && pim.weapons.join() === 'sword,club' && g.power(pim) > 6);
check('draughts need a free slot', g.act('buy', [pim.id, 'potion'], T0) && !g.act('buy', [pim.id, 'potion'], T0) && price('potion').why === 'Pack is full');
check('a bigger pack makes room', g.act('buy', [pim.id, 'pack'], T0) && g.act('buy', [pim.id, 'potion'], T0) && pim.potions === 2 && pim.pack === 1);
check('weapons can be left behind, but not the last one', g.act('carry', [pim.id, 'club'], T0) && pim.weapons.join() === 'sword' && !g.act('carry', [pim.id, 'sword'], T0) && g.act('carry', [pim.id, 'club'], T0));
check('the weapon in hand can be chosen', g.act('favour', [pim.id, 'club'], T0) && pim.weapons[0] === 'club');

// ── packs: no room, no keeping it ──
const hall = getLevel(1);
let goodDay = 1; while (goodDay < 40 && (play(hall, { ...kitted, slots: 3 }, goodDay).r.kind !== 'won' || play(hall, { ...kitted, slots: 8 }, goodDay).r.kind !== 'won')) goodDay++;      // any boss can win on a bad day
const small = play(hall, { ...kitted, slots: 3 }, goodDay).r, big = play(hall, { ...kitted, slots: 8 }, goodDay).r;
check('a belt pouch cannot hold a whole haul', small.kind === 'won' && small.loot.gold <= 80 && small.left.gold > 0 && small.packFull, `kept ${small.loot.gold}, left ${small.left.gold}`);
check('a backpack can', big.loot.gold > small.loot.gold && big.left.gold === 0 && Object.keys(big.loot.materials).length > 0, `kept ${big.loot.gold} and ${JSON.stringify(big.loot.materials)}`);

// ── knowledge and weapons ──
const burrow = getLevel(2), armed = { ...kitted, weapons: ['sword', 'club'], slots: 8 };
const green = play(burrow, armed, 7), wise = play(burrow, { ...armed, knows: { beetle: 3 } }, 7);
const firstClub = (p) => p.seen.find((e) => e.type === 'equip' && e.weapon === 'club');
check('not knowing beetles, they find the club by trial', firstClub(green) && firstClub(green).why === 'try', firstClub(green) && firstClub(green).why);
check('knowing beetles, they take up the club at once', firstClub(wise) && firstClub(wise).why === 'known');
check('knowledge grows with every run', (green.r.learned.beetle || 0) > 0 && (green.r.learned.slime || 0) > 0, JSON.stringify(green.r.learned));
const byHand = play(burrow, { ...armed, knows: { beetle: 3 }, auto: false }, 7);
check('with the pack in the player\'s hands, they do not change weapon themselves', !firstClub(byHand));
const told = play(burrow, { ...armed, auto: false, potions: 1 }, 7, (run, t) => { if (t === 300) run.nudge('equip:club'); if (run.hero.hp < run.hero.hpMax - 5 && run.hero.potions) run.nudge('potion'); });
check('the player can change their weapon and have them drink', told.seen.some((e) => e.type === 'equip' && e.why === 'told') && told.r.potionsUsed === 1, `potions used ${told.r.potionsUsed}`);

// ── morale, and what they do after a bad run ──
const fallNow = (game, hero, plan, at) => {                        // send them somewhere hopeless and wait for the fall
  hero.plan = plan; hero.kit = {}; game.clears[1] = { count: 1, best: null, lastTime: 60 };
  game.send(hero.id, 5, at);
  for (let t = at; t < at + 600000; t += 1000) { const d = game.advance(t); if (d.length) return { at: t, d: d[0] }; }
  return null;
};
g = new Game(null, T0); let h = g.addHero('Odile');
let f = fallNow(g, h, { fall: 'rest' }, T0);
check('a fall knocks morale down and puts them to bed', f && f.d.kind === 'failed' && h.morale < MORALE.start - 10 && h.doing && h.doing.why === 'patch' && h.health < 0.1, `morale ${Math.round(h.morale)}, health ${Math.round(h.health * 100)}%`);
const after = h.morale; g.advance(f.at + 130000);
check('plan "rest": to bed until their spirits are back', h.doing && h.doing.what === 'rest' && h.doing.why === 'plan' && h.runId === null);
g.advance(f.at + 3600000);
check('rest mends morale', h.morale > after + 10 && !h.doing, `morale ${Math.round(h.morale)}`);

g = new Game(null, T0); h = g.addHero('Fenn'); g.gold = 50;
f = fallNow(g, h, { fall: 'drink' }, T0); g.advance(f.at + 130000);
check('plan "drink": to the bar, and it costs', h.doing && h.doing.what === 'drink' && g.gold < 50 + f.d.gold, `gold ${g.gold}`);

g = new Game(null, T0); h = g.addHero('Rook');
f = fallNow(g, h, { fall: 'retry', minutes: 15 }, T0); g.advance(f.at + 130000);
check('plan "try again": back out once patched up and fit', h.runId !== null && g.runs[0].levelId === 5 && h.morale >= MORALE.steady - 1, `morale ${Math.round(h.morale)}`);
const all = g.advance(f.at + 3 * 3600000);
check('they stop trying when the time is up, or when worn out', h.runId === null && all.length >= 1 && all.length < 12, `${all.length + 1} tries, morale ${Math.round(h.morale)}`);
g = new Game(null, T0); h = g.addHero('Sable'); h.morale = 10; g.settle(h, sec(1));
check('worn out: they will not go, and see to their own rest', !g.canSend(h, 1, sec(1)).ok && h.doing && h.doing.why === 'recover');
g.advance(sec(3600));
check('and they come round', h.morale >= MORALE.steady && g.canSend(h, 1, sec(3600)).ok, `morale ${Math.round(h.morale)}`);
g = new Game(null, T0); h = g.addHero('Hale'); h.repeat = 5;
f = fallNow(g, h, { fall: 'rest' }, T0);
check('a loss does not end a standing order', f && f.d.kind === 'failed' && h.repeat === 5, f && `repeat ${h.repeat}`);
const goesOn = g.advance(f.at + 3600000);
check('they rest until fit and keep going', h.repeat === 5 && goesOn.length >= 3, `${goesOn.length} more runs`);
{ // tiredness: four hours of dungeons fill the bar, and then it is bed until it is all slept off
  const q = new Game(null, T0), w = q.addHero('Tansy'), need = sleepNeed(w);
  q.tire(w, 2 * 3600); const half = w.tired, free = q.canSend(w, 1, T0).ok; q.tire(w, 2 * 3600);
  check('four hours down the dungeons wears them out', half === 50 && free && w.tired === 100 && w.weary && !q.canSend(w, 1, T0).ok && /sleep/.test(q.canSend(w, 1, T0).why), q.canSend(w, 1, T0).why);
  q.advance(T0 + 1000); const abed = w.doing && w.doing.what === 'rest'; q.advance(T0 + need * 1800e3);
  check('they take themselves to bed, and half the sleep takes half of it off', abed && Math.abs(w.tired - 50) < 1 && w.weary && !q.canSend(w, 1, T0 + need * 1800e3).ok, `in bed: ${abed}, tired ${Math.round(w.tired)} after ${need / 2} hours`);
  q.advance(T0 + need * 3600e3 + 5000);
  check('and when they have had all their sleep they are fresh, and can go', w.tired === 0 && !w.weary && q.canSend(w, 1, T0 + need * 3600e3 + 5000).ok, `needs ${need} hours`);
  check('everybody has their own need of sleep, and the seasoned need a little less', TIRED.sleep.includes(w.sleep) && sleepNeed({ sleep: 8, level: 8 }) === 7 && sleepNeed({ sleep: 7, level: 30 }) === TIRED.least && sleepLeft({ sleep: 8, level: 1, tired: 25 }) === 2);
  const z = new Game(null, T0), y = z.addHero('Pim'); z.tire(y, 4 * 3600); z.advance(T0 + 1000); const kept = JSON.parse(JSON.stringify(z)), back = new Game(kept, T0 + 12 * 3600e3); back.advance(T0 + 12 * 3600e3);
  check('sleep counts in full while the game is closed', back.heroes[0].tired === 0 && !back.heroes[0].weary && back.canSend(back.heroes[0], 1, T0 + 12 * 3600e3).ok, `tired ${Math.round(back.heroes[0].tired)} after 12 hours away`);
  const r2 = new Game(null, T0), v = r2.addHero('Vesper'); v.kit = { ...STRONG }; const rec = r2.send(v.id, 1, T0); let done = null; for (let t = T0; t < T0 + 900000 && !done; t += 1000) done = r2.advance(t)[0] || null;
  check('a run tires them by as long as it took', done && Math.abs(v.tired - Game.play(rec, 3600).run.result.time / (TIRED.hours * 36)) < 0.01 && v.tired > 0.3, `tired ${v.tired.toFixed(2)}`); }
{ // the last monster of a dungeon ends the run there and then, and the dungeon is settled
  const q = new Game(null, T0), w = q.addHero('Tansy'); w.kit = { ...STRONG }; q.pop[1] = { n: 3, at: T0, settled: false };
  const rec = q.send(w.id, 1, T0), sim = Game.play(rec, 3600), res = sim.run.result; let done = null; for (let t = T0; t < T0 + 900000 && !done; t += 1000) done = q.advance(t)[0] || null;
  check('the run ends when the last monster of the dungeon falls, and the dungeon is settled', rec.left === 3 && res.settledHere && res.kind === 'won' && sim.run.stats.kills === 3 && done && done.settled && popOf(q, 1, done.at).settled, `${sim.run.stats.kills} kills in ${Math.round(res.time)}s`);
  const whole = Game.play({ ...rec, left: undefined }, 3600).run; check('with monsters to spare the same run goes on to the treasure', !whole.result.settledHere && whole.stats.kills > 3); }
{ // building takes five minutes with the game open, an hour with it closed
  BUILD.seconds = 300; const q = new Game(null, T0); q.addHero('Tansy'); q.gold = 9000; q.advance(T0);
  const began = q.act('build', ['smith'], T0), twice = q.act('build', ['smith'], T0); q.advance(T0 + 120e3);
  check('a building is paid for at once and stands five minutes later', began && !twice && q.gold === 9000 - BUILDINGS.smith.cost && !q.built.smith && Math.abs(q.works.smith.left - 180) < 1 && (q.advance(T0 + 301e3), q.built.smith === true && !q.works.smith));
  q.act('build', ['armourer'], T0 + 301e3); const shut = JSON.parse(JSON.stringify(q)), half = new Game(JSON.parse(JSON.stringify(shut)), T0 + 301e3 + 1800e3), whole = new Game(shut, T0 + 301e3 + 3601e3); half.advance(T0 + 301e3 + 1800e3); whole.advance(T0 + 301e3 + 3601e3);
  check('with the game closed it takes an hour', !half.built.armourer && Math.abs(half.works.armourer.left - 150) < 2 && whole.built.armourer === true);
  q.act('build', ['loft'], T0 + 302e3); check('a bed takes its time too', q.beds() === 3 && !q.nextBed() && (q.advance(T0 + 700e3), q.beds() === 4));
  BUILD.seconds = 0; }
check('try again lasts up to four hours, and no longer', PLANS.some((p) => p.fall === 'retry' && p.minutes === 240) && !PLANS.some((p) => p.minutes > 240));
check('plans are listed for the player', PLANS.length >= 4 && g.act('plan', [h.id, PLANS.findIndex((p) => p.fall === 'retry')], sec(3600)) && h.plan.fall === 'retry');

// ── health that carries over, recuperating, and drink ──
g = new Game(null, T0); h = g.addHero('Brenna'); h.kit = { ...STRONG }; g.clears[1] = { count: 1, best: null, lastTime: 60 };
g.send(h.id, 1, T0); let back = null; for (let t = T0; t < T0 + 400000 && !back; t += 1000) back = g.advance(t)[0] && t;
check('they come home as hurt as they ended', h.health > 0.05 && h.health < 1, `health ${Math.round(h.health * 100)}%`);
const hurt = h.health; g.advance(back + 90000);
check('health comes back at the tavern', h.health > hurt + 0.15, `${Math.round(hurt * 100)}% then ${Math.round(h.health * 100)}%`);
h.health = 0.2; { const g2 = new Game(JSON.parse(JSON.stringify(g)), back + 90000), sent = g2.send(h.id, 1, back + 90000), sim = Game.play(sent, 1);
  check('sent out hurt, they go in exactly as hurt: nothing tops them up', sent && Math.abs(sent.hero.health - 0.2) < 0.01 && sim.run.hero.hp <= Math.ceil(sim.run.hero.hpMax * 0.21), `${sim.run.hero.hp}/${sim.run.hero.hpMax}`); }
h.potions = 1; h.draught = 4; check('a draught or a meal in town mends them', g.act('quaff', [h.id], back + 90000) && h.health > 0.5 && h.potions === 0 && (g.gold = 20, g.act('treat', [h.id, 'meal'], back + 90000)) && (g.advance(back + 155000), h.health > 0.9));
g.advance(back + 200000); h.health = 0.3; g.gold = 50; const m0 = h.morale;
check('a drink costs gold, and makes them drunk', g.act('treat', [h.id, 'drink'], back + 200000) && g.gold === 44 && h.drunkUntil > back + 200000 && h.heard === true);
g.advance(back + 200000 + 125000);
check('a drink lifts morale a bit and health a little', h.morale > m0 + 10 && h.health > 0.5 && h.health < 0.8 && h.drunkUntil > back + 325000, `morale ${Math.round(m0)} to ${Math.round(h.morale)}, health ${Math.round(h.health * 100)}%`);
const tipsy = g.send(h.id, 1, back + 330000);
check('sent out drunk and hurt, the run starts that way', tipsy && tipsy.hero.drunk > 200 && tipsy.hero.health < 0.8);
const sober = play(getLevel(1), kitted, 21), soused = play(getLevel(1), { ...kitted, drunk: 400 }, 21);
check('drunk swings go wide, and speech slurs', soused.seen.some((e) => e.type === 'miss' && e.drunk) && !sober.seen.some((e) => e.type === 'miss' && e.drunk) && soused.seen.some((e) => e.type === 'say' && /sh|hic/.test(e.text)));
g = new Game(null, T0); h = g.addHero('Tansy'); h.health = 0.3; h.drunkUntil = sec(400); g.act('treat', [h.id, 'rest'], T0);
check('bed mends fast and sleeps off the drink', h.doing && h.doing.what === 'rest' && h.drunkUntil <= h.doing.until && (g.advance(sec(100)), h.health > 0.9), `health ${Math.round(h.health * 100)}% after 100 s`);
g = new Game(null, T0); h = g.addHero('Osric'); h.kit = { ...STRONG }; g.clears[1] = { count: 1, best: null, lastTime: 60 }; h.repeat = 1;
g.send(h.id, 1, T0); let home = null; for (let t = T0; t < T0 + 400000 && !home; t += 1000) { const d = g.advance(t)[0]; if (d) home = d; }
check('on a standing order they recuperate before going again', home && home.kind === 'won' && h.doing && h.doing.why === 'mend' && h.runId === null, h.doing && `resting ${Math.round((h.doing.until - home.at) / 1000)} s`);
g.advance(home.at + 200000);
check('and then they go', h.runId !== null || g.clears[1].count > 1);

// ── monsters in each dungeon: they run out, and creep back ──
{ const g5 = new Game(null, T0), v = g5.addHero('Pell'); v.kit = { ...STRONG }; g5.clears[1] = { count: 1, best: null, lastTime: 60 };
  const full = popOf(g5, 1, T0); g5.send(v.id, 1, T0); let back5 = null; for (let t = T0; t < T0 + 400000 && !back5; t += 1000) back5 = g5.advance(t)[0];
  const after = popOf(g5, 1, back5.at);
  check('each dungeon has monsters, and a run lowers the number', full.max === DUNGEONS[1].pop && after.n < full.max - 5, `${full.max} then ${Math.round(after.n)}`);
  g5.pop[1] = { n: 3, at: back5.at + 400000, settled: false }; g5.advance(back5.at + 400000); v.doing = null; v.morale = 70;
  g5.send(v.id, 1, back5.at + 400000); let last5 = null; for (let t = back5.at + 400000; t < back5.at + 900000 && !last5; t += 1000) last5 = g5.advance(t)[0];
  const at5 = last5.at + 1000;
  check('the last of them gone, it is settled and nobody is sent', last5.settled === true && popOf(g5, 1, at5).settled && !g5.canSend(v, 1, at5 + 300000).ok, g5.canSend(v, 1, at5 + 300000).why);
  const later5 = at5 + popOf(g5, 1, at5).hours * 3600e3 * (CREEP.overrun + 0.01);
  check('monsters creep back, and once there are enough it can be cleared again', popOf(g5, 1, at5 + 3600e3).settled && !popOf(g5, 1, later5).settled && g5.canSend(v, 1, later5).ok, `${popOf(g5, 1, later5).left} back`);
  check('harder settings stay shut until every dungeon has been settled', hardestOpen(g5.clears[1], g5) === 0 && !g5.act('hard', [1, 1], at5) && (Object.keys(DUNGEONS).forEach((id) => { g5.pop[id] = { ...(g5.pop[id] || { n: 0, at: at5, settled: true }), once: true }; }), hardestOpen(g5.clears[1], g5) === 1 && g5.act('hard', [1, 1], at5)));
  check('a settled dungeon is named in the news from away', summarise([last5])[0].settled?.[0] === DUNGEONS[1].name); }

// ── villagers move into settled dungeons, and leave when it is overrun ──
{ const gv = new Game(null, T0), S = sec(100);
  gv.pop[1] = { n: 0, at: S, settled: true, once: true }; gv.advance(S);
  check('a dungeon with no monsters left is settled, with nobody living there yet', popOf(gv, 1, S).settled && villagersOf(gv, 1, S).houses === 0 && villagersOf(gv, 1, S).people === 0 && gv.villagers[1].since === S);
  check('the first family comes ten minutes after, to one house of two to four', villagersOf(gv, 1, S + 9 * 60e3).houses === 0 && villagersOf(gv, 1, S + 10 * 60e3).houses === 1 && villagersOf(gv, 1, S + 10 * 60e3).people >= 2 && villagersOf(gv, 1, S + 10 * 60e3).people <= 4);
  check('another family comes every 25 minutes more', villagersOf(gv, 1, S + 34 * 60e3).houses === 1 && villagersOf(gv, 1, S + 35 * 60e3).houses === 2 && villagersOf(gv, 1, S + 60 * 60e3).houses === 3, JSON.stringify(villagersOf(gv, 1, S + 60 * 60e3)));
  const cap = houseCap(1), many = villagersOf(gv, 1, S + 100 * 60e3);
  check('there are only so many houses, by how many floors it has', cap === 2 + getLevel(1).floors.length && houseCap(11) === VILLAGE.most && many.houses === cap && many.people >= cap * 2, `${many.houses} houses of at most ${cap}`);
  const when = S + 40 * 60e3, kept = new Game(JSON.parse(JSON.stringify(gv)), when);
  check('they are saved with the game', villagersOf(kept, 1, when).houses === 2 && kept.villagers[1].since === S);
  const over = S + Math.ceil(popOf(gv, 1, S).hours * 3600e3 * CREEP.overrun) + 1000;
  check('the monsters creep back until it is overrun, and the villagers leave at once', popOf(gv, 1, over - 60e3).settled && !popOf(gv, 1, over).settled && villagersOf(gv, 1, over).houses === 0 && villagersOf(gv, 1, over).people === 0);
  gv.advance(over); check('and the town stops counting them', !gv.villagers[1]);
  gv.pop[1] = { n: 0, at: over + 1000, settled: true, once: true }; gv.advance(over + 1000);
  check('settled again, it begins with a first family again', villagersOf(gv, 1, over + 1000 + 5 * 60e3).houses === 0 && villagersOf(gv, 1, over + 1000 + 11 * 60e3).houses === 1);
  const shutSave = JSON.parse(JSON.stringify(gv)); shutSave.pop = { 2: { n: 0, at: S, settled: true, once: true } }; shutSave.villagers = {}; const shut = new Game(shutSave, S + 100 * 60e3);
  check('settled while the game was closed, they have moved in by the time it opens', shut.advance(S + 100 * 60e3) && villagersOf(shut, 2, S + 100 * 60e3).houses === houseCap(2) && shut.villagers[2].since === S, JSON.stringify(villagersOf(shut, 2, S + 100 * 60e3))); }

// ── buildings, and what there is to do at them ──
g = new Game(null, T0); h = g.addHero('Isolde'); const mate = g.addHero('Alban'); g.gold = 100;
check('a building costs quite a bit', !g.act('build', ['park'], T0) && (g.gold = 2000, g.act('build', ['park'], T0)) && g.gold === 2000 - BUILDINGS.park.cost && g.built.park && !g.act('build', ['park'], T0));
check('no pastime without its building', !g.act('treat', [h.id, 'read'], T0) && !g.act('treat', [h.id, 'shop'], T0) && g.act('treat', [h.id, 'walk'], T0) && h.doing.what === 'walk' && !g.canSend(h, 1, sec(5)).ok);
h.morale = 50; h.moraleAt = T0; g.advance(sec(250));
check('a walk in the park lifts morale', !h.doing && h.morale > 62, `morale ${Math.round(h.morale)}`);
g.gold = 50000; for (const id of ['library', 'green', 'trader', 'smith', 'herbs', 'loft']) g.act('build', [id], sec(250));
{ const four = g.beds(), paid = g.gold; g.act('build', ['loft'], sec(250));
  check('beds are bought one at a time: four, then five, and no more', four === 4 && g.beds() === 5 && MAX_HEROES === 5 && g.gold === paid - BED_COSTS[1] && !g.act('build', ['loft'], sec(250)) && g.canHire().ok); }
g.act('treat', [h.id, 'read'], sec(260)); g.advance(sec(600));
check('reading teaches about a creature', h.read && h.knows[h.read] >= 2, `${h.read} ${h.knows[h.read]}`);
g.act('treat', [h.id, 'sketch'], sec(610)); g.advance(sec(950));
check('a restful skill grows with practice', h.craft === 1 && g.act('treat', [h.id, 'exercise'], sec(960)) && (g.advance(sec(1300)), h.limberUntil > sec(1300)));
const purse = g.gold; g.act('treat', [h.id, 'shop'], sec(1310));
check('retail therapy costs', g.gold === purse - ACTIVITIES.shop.cost && h.doing.what === 'shop');
check('talk needs company, and they have it', g.act('treat', [mate.id, 'chat'], sec(1310)) && mate.heard);
g.advance(sec(1600)); g.materials = { glowcap: 7, 'spider silk': 2 }; const before2 = g.gold;
check('the herbatorium brews from glowcaps', g.act('brew', [h.id], sec(1600)) && h.potions === 1 && g.materials.glowcap === 4 && shopList(h, g.gold, g.built).find((i) => i.id === 'potion').cost === draughtOf(g.built, h).cost && draughtOf(g.built, h).cost < draughtOf({ tavern: true }, h).cost);
check('the trader buys finds', g.act('sellfinds', [], sec(1600)) === 4 * 4 + 2 * 12 && g.gold === before2 + 40 && Object.keys(g.materials).length === 0);
g.act('buy', [h.id, 'weapon:club'], sec(1600)); const purse2 = g.gold;
check('the blacksmith buys weapons back', g.act('sell', [h.id, 'club'], sec(1600)) && g.gold === purse2 + Math.floor(WEAPONS.club.cost / 2) && h.owned.join() === 'sword' && !g.act('sell', [h.id, 'sword'], sec(1600)));
check('new buildings give new plans', plansFor(g.built).length > PLANS.length && plansFor(g.built).some((p) => p.activity === 'walk') && g.act('plan', [h.id, plansFor(g.built).findIndex((p) => p.activity === 'walk')], sec(1600)) && h.plan.activity === 'walk');

// ── carrying it home: nothing counts until it is tipped into the pot ──
g = new Game(null, T0); h = g.addHero('Vesper'); h.kit = { ...STRONG };
g.send(h.id, 1, T0); let homeAt = null; for (let t = T0; t < T0 + 400000 && !homeAt; t += 1000) if (g.advance(t).length) homeAt = t;
const carried = h.haul ? h.haul.gold : -1;
check('what they found is not in the pot the moment the run ends', homeAt && g.gold === 0 && carried > 0 && !g.canSend(h, 2, homeAt).ok && !g.act('treat', [h.id, 'meal'], homeAt), `carrying ${carried}`);
{ // straight back down, from the report card
  const now = homeAt + 500, copy = () => { const q = new Game(JSON.parse(JSON.stringify(g)), now); return [q, q.heroes[0]]; };
  let [q, w] = copy(); w.health = 0.26; const rec = q.send(w.id, 1, now);
  check('over a quarter health they can be sent straight back, as hurt as they are', rec && Math.abs(rec.hero.health - 0.26) < 0.01 && q.gold === 0 && w.stash.gold === carried && againWhy([w], 1, now) === 'out');
  let end = null; for (let t = now; t < now + 400000 && !end; t += 1000) if (q.advance(t).length) end = t;
  const both = w.haul.gold; q.advance(end + 90000);
  check('and what they found the first time comes home with the rest', both >= carried && q.gold === both && !w.stash && !w.haul, `${carried}, then ${both} in all`);
  [q, w] = copy(); w.health = 0.25; check('at a quarter or less they must rest first', !q.send(w.id, 1, now) && againWhy([w], 1, now) === 'needs rest' && !!w.haul);
}
g.advance(homeAt + 10000);
check('nor while they are on the trail home', g.gold === 0 && !!h.haul);
g.advance(homeAt + 30000);
check('it counts once they have tipped it into the pot', g.gold === carried && !h.haul && g.canSend(h, 1, homeAt + 30000).ok && h.banked && h.banked.gold === carried, `pot ${g.gold}`);
{ const g2 = new Game(null, T0), v = g2.addHero('Ash'); v.kit = { ...STRONG }; g2.send(v.id, 1, T0); const later2 = new Game(JSON.parse(JSON.stringify(g2)), T0 + 3600000); later2.advance(T0 + 3600000);
  check('and it is carried in while the game is closed', later2.gold > 0 && !later2.heroes[0].haul); }

// ── the town's score, and who it draws ──
g = new Game(null, T0); h = g.addHero('Tansy');
const basic = ['Kind', 'Curious', 'Hasty', 'Sturdy'];
check('a tavern alone scores one, and draws beginners', g.score() === 1 && g.offers.every((o) => o.level === 1 && o.traits.every((t) => basic.includes(t))), g.offers.map((o) => `${o.name} L${o.level} ${o.traits}`).join(', '));
const first3 = g.offers.map((o) => o.id); g.gold = 5000; g.act('build', ['park'], sec(10));
check('a new building raises the score and brings new faces', g.score() === 2 && g.newFaces === 2 && g.offers.length === 3 && g.offers.every((o) => !first3.includes(o.id)));
check('one of them has a skill nobody had before, and one comes with work done on their gear, still at level 1', g.offers.some((o) => o.traits.includes('Strong')) && g.offers.every((o) => o.level === 1) && g.offers.some((o) => o.kit && o.kit.atk === 1) && g.act('seenboard', [], sec(11)) && g.newFaces === 0, g.offers.map((o) => `${o.name} L${o.level} ${o.traits} ${o.cost}g`).join(', '));
const seasoned = g.hire(sec(12), g.offers.find((o) => o.kit).id);
check('a better newcomer is still level 1, and brings the work done on their gear', seasoned && seasoned.level === 1 && seasoned.kit.atk === 1 && seasoned.kit.hp === 1 && g.power(seasoned) > 5, seasoned && `power ${g.power(seasoned)}`);
g.gold = 90000; for (const id of ['green', 'trader', 'smith', 'armourer', 'herbs', 'library', 'loft', 'loft']) g.act('build', [id], sec(20));
check('a full town scores nine, and draws the best-kitted beginners; real old hands come once a dungeon beyond the bridge is won', g.score() === 9 && g.offers.every((o) => o.level === 1 && o.kit && o.kit.atk >= 1 && o.kit.def >= 1) && g.offers.some((o) => o.kit.atk === 2) && (() => { const far = new Game(JSON.parse(JSON.stringify(g)), sec(30)); far.clears[6] = { count: 1 }; far.offers = []; far.fillOffers(sec(30)); return far.offers.length > 0 && far.offers.every((o) => o.level >= 3 && !o.kit); })() && Object.values(SKILLS).every((k) => (k.score || 1) <= 9), g.offers.map((o) => `L${o.level} ${o.traits}`).join(', '));
const base = heroStats(1, []), reader = g.addHero('Quill', { traits: ['Scholar', 'Packhorse'] });
check('the new skills do something', heroStats(1, ['Strong']).atk === base.atk + 1 && heroStats(1, ['Veteran']).def === base.def + 1 && reader.knows.slime >= 3 && !reader.knows.boss && slotsOf(reader) === 5 && shopList(reader, 0, g.built).find((i) => i.id === 'potion').ok === false);
while (g.heroes.length < 5) g.addHero('Extra' + g.heroes.length);
check('five adventurers, and no more', !g.canHire().ok && g.beds() === 5);

// ── going down together ──
g = new Game(null, T0); const lead = g.addHero('Bram'), pal = g.addHero('Hester'), third2 = g.addHero('Rook');
check('a party has the power of everyone in it, and a dungeon is rated that many times higher for it', partyPower([lead, pal]) === 2 * heroPower(lead) && ratedOf(DUNGEONS[3], 0, 2).join() === DUNGEONS[3].power.map((p) => p * 2).join() && ratedOf(DUNGEONS[3], 1, 5)[0] === 5 * ratedOf(DUNGEONS[3], 1)[0] && partyPower([lead]) === heroPower(lead), `party ${partyPower([lead, pal])}`);
const duo = g.send(lead.id, 3, T0, false, [pal.id]);
check('a party shares one run', duo && duo.party.join() === String(pal.id) && lead.runId === duo.id && pal.runId === duo.id && g.runs.length === 1 && !g.canSend(pal, 1, T0).ok && g.send(third2.id, 1, T0, false, [pal.id]) === null);
const d1 = Game.play(duo, 3600).run, d2 = Game.play(duo, 3600).run;
check('a party run replays identically', d1.finished && JSON.stringify(d1.result) === JSON.stringify(d2.result), `${d1.result.kind} in ${Math.round(d1.result.time)}s`);
check('the leader carries for those with room to spare', new DungeonRun(getLevel(3), duo.hero, 1, { mates: duo.mates }).hero.slots === 3 + 2);
let partyDone = null; for (let t = T0; t < T0 + 900000 && !partyDone; t += 1000) { const d = g.advance(t); if (d.length) partyDone = { at: t, d: d[0] }; }
const res = d1.result, shareOf = (who) => (who.haul ? who.haul.gold : 0);
check('both come out of it with experience, and both carry a share to the pot', partyDone && lead.xp > 0 && pal.xp > 0 && shareOf(lead) + shareOf(pal) === res.loot.gold && lead.runId === null && pal.runId === null && partyDone.d.heroName === 'Bram and Hester', `${res.kind}, ${shareOf(lead)} + ${shareOf(pal)} gold, xp ${Math.round(lead.xp)} and ${Math.round(pal.xp)}`);
g.advance(partyDone.at + 60000);
check('and the pot has it all once both are back', g.gold === res.loot.gold && !lead.haul && !pal.haul);
let dropped = null;
for (let s = 1; s <= 12; s++) {
  const run = new DungeonRun(getLevel(3), { name: 'A', level: 1 }, s * 17, { mates: [{ name: 'B', level: 1, health: s % 2 ? 1 : 0.15 }] }); let n = 0; while (!run.finished && n++ < 30 * 1800) { run.tick(); run.drain(); }
  if (run.result.mates[0].out) dropped = run.result;
}
{ const go = (id, save, many, s) => { const run = new DungeonRun(getLevel(id), save, s, { mates: Array.from({ length: many - 1 }, () => save) }), seen = []; let n = 0, most = 0, stray = 0; while (!run.finished && n++ < 30 * 3600) { run.tick(); for (const e of run.drain()) if (e.type === 'helpUp' || e.type === 'mateSwing') seen.push(e.type); most = Math.max(most, run.mobs.filter((m) => m.awake).length); stray += run.mates.filter((c) => !(c.x > -1 && c.x < run.grid.w + 1 && c.y > -1)).length; } return { run, seen, most, stray }; };
  const fit = { name: 'A', level: 2, xp: 0, traits: [], slots: 8, kit: { atk: 2, hp: 2, def: 2 }, weapons: ['sword', 'club', 'spear'], knows: {} }, raw = { name: 'A', level: 1, xp: 0, traits: [], slots: 4, weapons: ['sword'], knows: {} };
  const first = [1, 3, 5].map((m) => new DungeonRun(getLevel(6), fit, 1, { mates: Array.from({ length: m - 1 }, () => fit) }).mobs.length);
  check('more adventurers, many more creatures', first[1] >= 3.5 * first[0] && first[2] >= 5 * first[0], first.join(', ') + ' on the first floor for one, three, five');
  const trio = [1, 2, 3, 4, 5, 6].map((s) => go(6, fit, 3, s * 31)), one = [1, 2, 3, 4, 5, 6].map((s) => go(6, fit, 1, s * 31)), won = (l) => l.filter((r) => r.run.result && r.run.result.kind === 'won').length;
  check('a party gets to the end of a dungeon, with everyone fighting and nobody lost in the walls', trio.every((r) => r.run.finished && r.stray === 0 && r.seen.includes('mateSwing')) && Math.max(...trio.map((r) => r.most)) >= 6, `won ${won(trio)}/6, alone ${won(one)}/6, up to ${Math.max(...trio.map((r) => r.most))} creatures at once`);
  const per = (l, f) => { const w = l.filter((r) => r.run.result.kind === 'won'); return w.reduce((a, r) => a + f(r.run), 0) / Math.max(1, w.length); }, g1 = per(one, (r) => r.result.loot.gold), g3 = per(trio, (r) => r.result.loot.gold / 3), x1 = per(one, (r) => r.stats.xp), x3 = per(trio, (r) => r.stats.xp);
  check('each of them earns about what one alone would', Math.abs(g3 / g1 - 1) < 0.2 && x3 / x1 > 0.95 && x3 / x1 < 1.3, `gold ${Math.round(g1)} and ${Math.round(g3)}, experience ${Math.round(x1)} and ${Math.round(x3)}`);
  check('five newcomers no longer walk through the hardest dungeon', [1, 2, 3, 4, 5, 6].every((s) => go(11, raw, 5, s * 7).run.result.kind === 'failed'));
  check('a fallen leader is helped up by a companion', [1, 2, 3, 4, 5, 6, 7, 8].some((s) => go(3, raw, 3, s * 13).seen.includes('helpUp'))); }
{ // a party of five: who is hit, who talks, and what becomes of somebody who drops out
  const five = (i) => ({ name: ['Wren', 'Bram', 'Isolde', 'Grubnak', 'Pim'][i], level: 6, xp: 0, traits: [], slots: 8, knows: {}, look: 1 + i, voice: ['chatty', 'funny', 'angry', 'scared', 'dark'][i], kit: { atk: 6, hp: 6, def: 6 }, weapons: ['sword', 'club', 'spear'], potions: 2 });
  const taken = [0, 0, 0, 0, 0], said = [0, 0, 0, 0, 0]; let clash = 0, replies = 0;
  for (const seed of [977, 1954, 2931, 3908]) {
    const crew = [0, 1, 2, 3, 4].map(five), run = new DungeonRun(getLevel(9), crew[0], seed, { mates: crew.slice(1) }); let free = -9;
    for (let t = 0; !run.finished && t < 30 * 3600; t++) { run.tick(); for (const e of run.drain()) { if (e.type === 'hurt') taken[e.who || 0] += e.dmg; if (e.type === 'say') { said[e.who || 0]++; if (e.kind === 'reply') replies++; if (e.t < free && !['fall', 'rise', 'mateOut', 'levelUp', 'retreat', 'tooHard', 'notDead'].includes(e.kind)) clash++; free = e.t + 1.4; } } }
  }
  check('in a party everybody is hit, and the leader most of all', taken.every((n) => n > 0) && taken.slice(1).every((n) => n < taken[0]), taken.join(' '));
  check('everybody in a party talks, in turn, and now and then somebody answers', said.every((n) => n > 3) && clash === 0 && replies > 2, `lines ${said.join(' ')}, ${replies} answers, ${clash} spoken over`);
  const q = new Game(null, T0), lead = q.addHero('Ansel'), weak = q.addHero('Pim'); lead.kit = { ...STRONG }; lead.level = 4; weak.health = 0.05;
  const rec = q.send(lead.id, 3, T0, false, [weak.id]); let home = null;
  for (let t = T0; t < T0 + 900000 && !home; t += 1000) { q.advance(t); if (!weak.runId && lead.runId) home = t; }
  check('whoever drops out is back in the village at once, while the rest go on', !!home && weak.doing && weak.doing.what === 'rest' && weak.last.kind === 'failed' && !weak.haul && q.runs.length === 1 && (rec.gone || []).includes(weak.id), home ? `home after ${Math.round((home - T0) / 1000)}s` : 'never left');
  const before = q.gold; let end = null; for (let t = home; t < T0 + 3600000 && !end; t += 1000) if (q.advance(t).length) end = t;
  check('and the run ends without them', !!end && !weak.haul && weak.last.at < end); }
check('a companion who is hurt too badly drops out, and the rest go on', dropped && dropped.mates[0].hp === 0, dropped ? `run ${dropped.kind}` : 'nobody dropped out');
{ const g3 = new Game(null, T0), l3 = g3.addHero('Ansel'), m3 = g3.addHero('Pim'); m3.health = 0.05; l3.kit = { ...STRONG }; l3.repeat = 1;
  const rec3 = g3.send(l3.id, 1, T0, false, [m3.id]); const out3 = Game.play(rec3, 3600).run.result; g3.advance(T0 + 3600000);
  check('someone who dropped out comes home as if carried; a standing order is for going alone', out3.mates[0].out ? (m3.last.kind === 'failed' && m3.last.morale < 0) : m3.last.kind === out3.kind, `mate out: ${out3.mates[0].out}, last ${m3.last.kind}, leader repeat ${l3.repeat}`);
  check('a party run does not start a standing order', l3.repeat === null && g3.runs.length === 0); }

// ── the shapes of dungeons ──
const shapes = new Set(); let builtAll = true;
for (const d of Object.values(DUNGEONS)) for (const fl of getLevel(d.id).floors) shapes.add(fl.shape || 'by hand');
for (const shape of ['zigzag', 'stair', 'shaft', 'ring']) for (let s = 1; s <= 12; s++) { try { makeFloor({ seed: s * 91, shape, bands: 2, length: 44, flip: s % 2 === 0, creatures: ['slime', 'bat', 'beetle'], gather: 1, chests: 1, secret: true, webs: 1 }); } catch { builtAll = false; } }
check('dungeons come in different shapes', shapes.size >= 5 && builtAll, [...shapes].join(', '));

// ── the Painted Hills ──
{ const hills = Object.values(DUNGEONS).filter((d) => d.area === 2), near = Object.values(DUNGEONS).filter((d) => (d.area || 1) === 1), all = hills.map((d) => getLevel(d.id)), floors = all.flatMap((L) => L.floors), old = near.flatMap((d) => getLevel(d.id).floors);
  check('six dungeons in the Painted Hills, each with its own colours and its own boss', hills.length === 6 && new Set(all.map((L) => L.theme)).size === 6 && new Set(all.flatMap((L) => L.floors.at(-1).mobs.map((m) => m.kind).filter((k) => MOBS[k].rank === 'boss'))).size === 6, hills.map((d) => d.name).join(', '));
  const per = (fs, f) => fs.reduce((a, x) => a + f(x), 0) / fs.length, rooms = (f) => (f.secrets ? f.secrets.length : f.secret ? 1 : 0);
  check('more hidden rooms than before, traps and jumps on every floor, and platforms in every dungeon', per(floors, rooms) > 2 * per(old, rooms) && floors.every((f) => f.traps.length && f.grid.jumps) && all.every((L) => L.floors.some((f) => f.grid.toText().includes('-'))), `${per(floors, rooms).toFixed(1)} hidden rooms a floor against ${per(old, rooms).toFixed(1)}, ${per(floors, (f) => f.traps.length).toFixed(1)} traps and pits`);
  const strong = { name: 'Bram', level: 5, xp: 0, traits: [], slots: 12, weapons: ['sword', 'club', 'spear'], potions: 3, kit: { atk: 4, hp: 4, def: 4 }, knows: {} }, a = play(all[2], strong, 4), b = play(all[2], strong, 4);
  check('a run there replays identically, with jumps and traps', JSON.stringify(a.seen) === JSON.stringify(b.seen) && a.seen.some((e) => e.type === 'jump') && a.seen.some((e) => e.type === 'trapSeen'));
  const kinds = ['idleHills', 'trapDodge', 'jump', 'jumpMiss', 'splash', 'duck', 'blocked'], beasts = [...new Set(floors.flatMap((f) => f.mobs.map((m) => m.kind)))].filter((k) => !old.some((f) => f.mobs.some((m) => m.kind === k)));
  const lacking = Object.keys(VOICES).filter((v) => { const L = VOICE_LINES[v]; return !(kinds.every((k) => L[k] && L[k].length) && all.every((x) => L.place[x.theme]) && beasts.every((k) => L.see[k] || (v === 'depressed' && k === 'bossGolem')) && L.trapSee.any && L.trapHit.any); });
  check('every personality has its own words for the new places, creatures, traps and jumps', beasts.length === 13 && !lacking.length, lacking.join(', ') || `${beasts.length} new creatures`); }
{ const says = (id, t) => !misplaced(getLevel(id)).some((re) => re.test(t)), run = new DungeonRun(getLevel(11), { name: 'Bram', level: 5, voice: 'funny', traits: [], weapons: ['sword'] }, 1), idle = run.voice.choices('idle').map((c) => c.text);
  check('nobody talks of the hollow, caves or slimes where there are none', says(1, 'Once more into the hollow.') && !says(2, 'Once more into the hollow.') && says(5, 'Nice cave.') && !says(6, 'Nice cave.') && says(6, 'Do slimes sleep?') && !says(11, 'Do slimes sleep?') && idle.length > 20 && !idle.some((t) => /cave|slimes/i.test(t))); }
check('every creature has a weakness', Object.values(MOBS).every((m) => m.weak));

// ── a reward ──
g = new Game(null, T0); h = g.addHero('Tansy'); h.morale = 40; h.shaken = true; g.gold = 60;
check('a reward costs gold and lifts their spirits at once', g.act('reward', [h.id], T0) && g.gold === 35 && Math.round(h.morale) === 55);
check('not twice in ten minutes', !g.act('reward', [h.id], sec(300)) && g.gold === 35 && g.act('reward', [h.id], sec(601)) && g.gold === 10);
check('no reward without the gold, or while they are down a dungeon', !g.act('reward', [h.id], sec(1300)) && (g.gold = 100, g.send(h.id, 1, sec(1300)), !g.act('reward', [h.id], sec(1301))) && g.gold === 100);

// ── the shops and what they sell ──
g = new Game(null, T0); h = g.addHero('Osric'); g.gold = 5000; const second3 = g.addHero('Tobin');
const shelf = (id, who = h) => shelfOf(id, who, g.gold, g.built), ware = (shop, id) => shelf(shop).find((i) => i.id === id), buy = (id, at = T0) => g.act('buy', [h.id, id], at);
check('every shop has goods on its shelves, every one with a price, a picture and a use', Object.keys(SHOPS).every((id) => shelf(id).length >= (id === 'tavern' ? 2 : 5) && shelf(id).every((i) => i.name && i.gives && i.icon && i.cost > 0)), Object.keys(SHOPS).map((id) => `${id} ${shelf(id).length}`).join(', '));
check('you can look before it is built, but not buy', shelf('smith').every((i) => !i.ok) && !buy('weapon:mace') && !buy('worn:cap') && !buy('tonic:fire') && g.gold === 5000);
check('every building costs at least 1000 gold', Object.entries(BUILDINGS).every(([id, B]) => id === 'tavern' || B.cost >= 1000));
for (const id of ['smith', 'armourer', 'trader', 'herbs']) g.built[id] = true;
const plain = g.power(h), hpWas = g.stats(h).hpMax;
check('a cap is worn, and adds health', buy('worn:cap') && h.worn.head === 'cap' && g.stats(h).hpMax === hpWas + wornAt('cap', 1).hp && h.lv.cap === 1 && !ware('armourer', 'worn:cap').have);
{ const was = g.gold; check('another for the same place trades the old one in at half price', ware('armourer', 'worn:mask').cost === levelCost(WORN.mask.cost, 1) - Math.floor(levelCost(WORN.cap.cost, 1) / 2) && buy('worn:mask') && g.gold === was - (levelCost(WORN.mask.cost, 1) - Math.floor(levelCost(WORN.cap.cost, 1) / 2)) && h.lv.cap === undefined && h.worn.head === 'mask' && g.stats(h).hpMax === hpWas); }
check('the best things need a higher level', /level 2/.test(ware('armourer', 'worn:helm').why) && /level 3/.test(ware('smith', 'weapon:hammer').why) && !buy('worn:helm') && (h.level = 3, buy('worn:helm')) && (h.level = 1, true));
check('a better sword takes the place of the old one in the pack', buy('weapon:ironSword') && h.weapons.join() === 'ironSword' && h.owned.join() === 'sword,ironSword' && h.lv.ironSword === 1 && heroPower(h, true) > heroPower({ ...h, weapons: ['sword'] }, true), `power ${plain} to ${g.power(h)}`);
{ // levels: each one of a thing costs more and does more, a plain club has none, and things from before levels are at full strength
  const q = new Game(null, T0), w = q.addHero('Tansy'); q.gold = 1e7; w.level = 5; for (const id of ['smith', 'armourer', 'trader', 'herbs']) q.built[id] = 3;
  const item = (id) => shopList(w, q.gold, q.built, {}).find((i) => i.id === id), take = (id) => q.act('buy', [w.id, id], T0), paid = [], did = [];
  for (let l = 1; l <= 5; l++) { paid.push(item('weapon:steelSword').cost); take('weapon:steelSword'); did.push(armOf(w, 'steelSword').atk); }
  check('a weapon has five levels, each dearer and stronger than the last', w.lv.steelSword === 5 && paid.every((c, i) => !i || c > paid[i - 1] * 2) && did.every((a, i) => !i || a > did[i - 1]) && did[3] === WEAPONS.steelSword.atk && item('weapon:steelSword').have && !take('weapon:steelSword'), `${paid.join(' ')} gold for ${did.join(' ')} attack`);
  check('a plain club is bought once, with no levels', take('weapon:club') && !w.lv.club && !take('weapon:club') && item('weapon:club').why === 'Has one');
  const hp0 = q.stats(w).hpMax; take('worn:helm'); const hp1 = q.stats(w).hpMax; take('worn:helm'); take('worn:helm'); take('worn:helm');
  check('armour too: a little at first, all of it at level 4', hp1 - hp0 === wornAt('helm', 1).hp && hp1 - hp0 <= WORN.helm.hp / 2 && q.stats(w).hpMax - hp0 === WORN.helm.hp && w.lv.helm === 4);
  const s0 = slotsOf(w); take('pack'); check('a pack grows one slot at a time', slotsOf(w) === s0 + 1 && item('pack').cost > PACKS[1].cost);
  const d1 = item('potion').gives; take('draught'); check('draughts heal a tenth of full health, and a tenth more for each level', /10%/.test(d1) && /20%/.test(item('potion').gives) && w.draught === 2 && q.send(w.id, 1, T0).hero.heals === Math.round(q.stats(w).hpMax * 0.2));
  const old = new Game({ version: 2, heroes: [{ id: 1, name: 'Old', look: 1, level: 3, pack: 3, owned: ['sword', 'ironSword'], weapons: ['ironSword'], worn: { head: 'cap' } }], nextId: 2 }, T0), o = old.heroes[0];
  check('whatever was owned before there were levels is at full strength', armOf(o, 'ironSword').atk === WEAPONS.ironSword.atk && old.stats(o).hpMax === heroStats(3).hpMax + WORN.cap.hp && slotsOf(o) === 12 && o.draught === 3); }
check('two swords are not worth more than one', heroPower({ level: 1, weapons: ['sword', 'ironSword'] }) === heroPower({ level: 1, weapons: ['ironSword'] }));
check('one tonic at a time', buy('tonic:stone') && h.tonic === 'stone' && !buy('tonic:fire'));
{ const def = g.stats(h).def, rec = g.send(h.id, 1, T0), run = new DungeonRun(getLevel(1), rec.hero, rec.seed); check('a tonic is drunk on the way in, and is gone after', rec.hero.tonic === 'stone' && h.tonic === null && run.hero.def === def && g.stats(h).def === def - 1 && Math.abs(run.might(run.hero) - (run.hero.atk + armAt('ironSword', 1).atk)) < 1e-9);
  const a = Game.play(rec, 3600).run.result, b = Game.play(JSON.parse(JSON.stringify(rec)), 3600).run.result; check('a run with bought gear replays identically', JSON.stringify(a) === JSON.stringify(b)); }
h = second3; h.morale = 30; h.shaken = true; h.drunkUntil = T0 + 200000;
check('teas sober them up and calm them down, once', buy('tea:clear', T0) && h.drunkUntil === 0 && !buy('tea:clear', T0) && buy('tea:calm', T0) && h.morale === MORALE.steady && !h.shaken && !buy('tea:calm', T0));
{ g.materials = { glowcap: 2, 'bat wing': 3 }; const was = g.gold; check('finds can be sold one kind at a time', g.act('sellfinds', ['bat wing'], T0) === 30 && g.gold === was + 30 && g.materials.glowcap === 2 && !g.materials['bat wing']); }
check('charms do what they say', moraleChange({ voice: 'quiet', worn: { charm: 'scarf' } }, { kind: 'failed' }) > moraleChange({ voice: 'quiet' }, { kind: 'failed' }) && gearOf({ worn: { charm: 'purse' } }).keep === 0.75 && gearOf({}).keep === 0.5);
{ let beaten = null, same = null; for (let s = 1; s < 40 && !beaten; s++) { const r = play(getLevel(1), { ...bare, worn: { charm: 'purse' } }, s * 17).r; if (r.kind === 'failed' && r.found.gold > 8) { beaten = r; same = play(getLevel(1), bare, s * 17).r; } }
  check('a hidden purse keeps more gold when they are beaten', beaten && same.kind === 'failed' && beaten.loot.gold > same.loot.gold, beaten && `${beaten.loot.gold} against ${same.loot.gold}`); }
{ const wins = (extra) => { let n = 0; for (let s = 1; s <= 40; s++) if (play(getLevel(2), { ...bare, kit: { atk: 1, hp: 1, def: 1 }, ...extra }, s * 23).r.kind === 'won') n++; return n; }, without = wins({}), withIt = wins({ weapons: ['ironSword'], worn: { head: 'cap', hands: 'gloves' }, tonic: 'stone' });
  check('what the shops sell helps them through', withIt > without, `${without}/40 without, ${withIt}/40 with`); }
{ const g4 = new Game(null, T0), a4 = g4.addHero('Ash'), b4 = g4.addHero('Pim'), r1 = g4.send(a4.id, 2, T0), r2 = g4.send(b4.id, 2, T0 + 1); check('two can be down the same dungeon, each on their own run', r1 && r2 && r1.id !== r2.id && g4.runs.length === 2 && r1.levelId === r2.levelId); }

// ── changes to the dialogue ──
{
  const { useScript, readScript, BOOKS } = await import('../src/game/script.js'), before = JSON.stringify(BOOKS), idle = BOOKS.voice.chatty.idle, was = idle[0], gone = idle[1];
  const file = '<html><script type="application/json" id="mine">' + JSON.stringify({
    edits: [{ at: 'voice/chatty/idle', was, now: 'Changed.' }, { at: 'voice/chatty/idle', was: gone, now: null }, { at: 'quest/letters/ask', was: BOOKS.quest.letters.ask, now: 'Find my letters.' }, { at: 'quest/letters/title', was: BOOKS.quest.letters.title, now: 'x' }],
    adds: [{ at: 'voice/chatty/idle', text: 'Brand new.' }, { at: 'voice/quiet/trapSee/rock', text: 'Rock.' }, { at: 'kin/orc/idle', text: '{me} bored.' }, { at: 'voice/__proto__/idle', text: 'No.' }, { at: 'voice/chatty/idle', text: 'caf\u00e9' }],
  }) + '</' + 'script></html>';
  const got = readScript(file, (ch) => /[ -~]/.test(ch) && !'{}'.includes(ch)); useScript(got.script);
  check('a script changes, takes out and adds lines', idle[0] === 'Changed.' && !idle.includes(gone) && idle.includes('Brand new.') && BOOKS.quest.letters.ask === 'Find my letters.' && BOOKS.kin.orc.idle.includes('{me} bored.') && BOOKS.voice.quiet.trapSee.rock.includes('Rock.'));
  check('what a script may not touch is left alone', got.skipped === 1 && BOOKS.quest.letters.title === 'The lost letters' && ({}).idle === undefined, `${got.skipped} left out`);
  (await import('../src/sim/barks.js')).setTalk(10); const heard = new Set(); for (let s = 1; s < 40; s++) for (const e of play(getLevel(1), { ...kitted, kin: null, name: 'Wren', voice: 'chatty' }, s).seen) if (e.type === 'say') heard.add(e.text);
  check('the new lines are heard in a dungeon', heard.has('Brand new.') || heard.has('Changed.'));
  useScript(null); check('taking a script out puts every line back', JSON.stringify(BOOKS) === before);
  check('a file that is not a script is refused', readScript('<html>hello</html>', () => true) === null && readScript('{"a":1}', () => true) === null);
}

{ const { NEWS } = await import('../src/news.js'), fs = await import('node:fs'), now = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  check("what's new starts with this version", NEWS[0].version === now, `${NEWS[0].version}, and the game is ${now}`); }

// ── how much they talk ──
{
  const { setTalk, TALK } = await import('../src/sim/barks.js'), rate = (level) => { setTalk(level); let lines = 0, time = 0; for (const voice of ['chatty', 'quiet', 'funny', 'rigid']) for (let s = 1; s <= 3; s++) { const p = play(getLevel(3), { ...kitted, kin: null, name: 'Wren', voice }, s * 7); lines += p.seen.filter((e) => e.type === 'say').length; time += p.r.time; } return lines / time * 60; };
  const rates = [0, 1, TALK, 6, 10].map(rate); setTalk(TALK); const low = play(getLevel(3), kitted, 5).r; setTalk(10); const high = play(getLevel(3), kitted, 5).r;
  check('the slider goes from silence to a lot of talk', rates[0] === 0 && rates.every((r, i) => !i || r > rates[i - 1]) && rates[2] < rates[4] * 0.45, rates.map((r) => r.toFixed(1)).join(', ') + ' lines a minute');
  check('how much they talk changes nothing else about a run', low.time === high.time && low.total === high.total && low.loot.gold === high.loot.gold);
}

// ── what a treat does is told, and true ──
{
  const q = new Game(null, T0), h = q.addHero('Bram'); q.addHero('Pim'); q.gold = 500; h.morale = 50; h.health = 0.4; const told = [];
  for (const what of ['chat', 'meal', 'drink', 'rest']) { const at = q.lastSeen + 1000; h.morale = 50; h.health = 0.4; h.moraleAt = at; h.doing = null; q.act('treat', [h.id, what], at); const t = JSON.parse(JSON.stringify(h.treat)); q.advance(t.until); told.push(`${what} +${Math.round(t.to.morale - t.from.morale)}`); if (!(h.treat.done && Math.abs(h.morale - t.to.morale) < 0.6 && Math.abs(h.health - t.to.health) < 0.01 && t.to.morale > 50)) told.push('WRONG'); }
  check('a treat does what it said it would', !told.includes('WRONG'), told.join(', '));
  h.morale = 60; h.doing = null; q.act('treat', [h.id, 'rest'], q.lastSeen + 1000); q.send(h.id, 1, q.lastSeen + 2000); check('and is forgotten if they are sent out', h.treat === null);
}

// ── goats ──
{
  const q = new Game(null, T0), h = q.addHero('Bram'), k = q.addHero('Pim'); h.kit = { ...STRONG }; q.gold = 1000; let feeds = 0;
  check('an unfed goat follows nobody', !q.act('goatwith', [1, h.id], T0)); while (q.act('feedgoat', [1], T0)) feeds++;
  check('it takes a lot of food', feeds === 25 && q.gold === 500 && q.goats[0].tame && q.goats[0].fed === 100, `${feeds} feeds`);
  check('a ready goat takes up with whoever you say', q.act('goatwith', [1, h.id], T0) && q.goats[0].with === h.id);
  const rec = q.send(h.id, 1, T0), a = Game.play(rec, 900).run, b = Game.play(rec, 900).run, alone = new DungeonRun(getLevel(1), rec.hero, rec.seed, {});
  check('it goes down with them, and the dungeon is no harder for it', rec.goats.length === 1 && a.many === 1 && a.stats.spawned > 0 && alone.many === a.many && q.send(k.id, 1, T0).goats === undefined);
  check('it fights, and the run replays identically', a.finished && a.result.goats[0].hits > 0 && JSON.stringify(a.result) === JSON.stringify(b.result), `${a.result.goats[0].hits} butts`);
  q.advance(sec(900)); check('and comes home hungry', q.goats[0].fed <= 88 && q.goats[0].fed >= 58, `${q.goats[0].fed}%`);
  { const g = q.goats[0]; g.fed = 100; g.health = 1; h.health = 1; h.morale = 80; h.haul = null; h.doing = null; const at = q.lastSeen + 1000, r = q.send(h.id, 1, at); q.finish(r, { ...Game.play(r, 900).run.result, goats: [{ id: 1, name: 'Scratch', out: true, hits: 1, health: 0 }] }, at + 60000);
    check('a goat that is beaten does not die: it goes home hurt', q.goats.length === 6 && g.health > 0 && g.health < 0.2 && g.tame && g.with === h.id); g.fed = 100; h.haul = null; h.doing = null; h.health = 1; h.morale = 80; q.lastSeen = at + 60000;
    const r2 = q.send(h.id, 1, at + 61000); check('it will not go out again until it has grazed', r2 && !r2.goats); q.runs = []; h.runId = null; q.advance(at + 60000 + 12 * 60000); check('and grazing makes it well', g.health === 1, `${Math.round(g.health * 100)}%`); }
  q.goats[0].fed = 30; h.health = 1; h.morale = 80; h.haul = null; h.doing = null; const r2 = q.send(h.id, 1, sec(1000)); check('too hungry, it stays at home', r2 && !r2.goats);
  let ends = 0, won = [0, 0]; for (const d of [2, 4, 7, 9]) for (let s = 1; s <= 5; s++) for (const g of [0, 1]) { const run = new DungeonRun(getLevel(d), { name: 'A', level: d > 5 ? 6 : 2, kit: { ...STRONG }, slots: 12 }, s * 31, { goats: g ? [{ id: 1, name: 'B', coat: 'goat1' }] : [] }); let n = 0; while (!run.finished && n++ < 30 * 3600) { run.tick(); run.drain(); } if (run.finished) ends++; if (run.result && run.result.kind === 'won') won[g]++; }
  check('runs with goats all come to an end, and they help', ends === 40 && won[1] >= won[0], `won ${won[0]} alone, ${won[1]} with a goat, of 20`);
  const old = JSON.parse(JSON.stringify(q)); delete old.goats; check('a save from before goats gets some', new Game(old, sec(2000)).goats.length === 6);
  { const few = JSON.parse(JSON.stringify(q)); few.goats = few.goats.slice(0, 3); const up = new Game(few, sec(2000)); check('and one from when there were three keeps how they were', up.goats.length === 6 && up.goats[0].fed === q.goats[0].fed && up.goats[0].tame && up.goats[5].fed === 0); }
}

// ── other tongues ──
(await import('../src/sim/barks.js')).setTalk(10);
const said = (kin, name) => play(getLevel(1), { ...kitted, kin, name }, 9).seen.filter((e) => e.type === 'say').map((e) => e.text);
const orcTalk = said('orc', 'Morg'), gobTalk = said('goblin', 'Snik'), boneTalk = said('skeleton', 'Clatter'), plainTalk = said(null, 'Wren');
const smallWords = (lines) => lines.filter((l) => /(^|[^A-Za-z])(the|a|an|is|are|I|my)([^A-Za-z]|$)/.test(l)).length;
check('orcs speak in clipped sentences, and say "Me"', orcTalk.length > 5 && smallWords(orcTalk) === 0 && smallWords(plainTalk) > 3 && tongue('orc', 'I cannot take much more.') === 'Me no can take much more.', orcTalk.slice(0, 3).join(' | '));
check('goblins too, and call themselves by name', gobTalk.length > 5 && smallWords(gobTalk) === 0 && gobTalk.some((l) => l.includes('Snik')), gobTalk.slice(0, 3).join(' | '));
check('skeletons say everything backwards', boneTalk.length > 5 && tongue('skeleton', 'Down we go.') === 'Og ew nwod.' && tongue('skeleton', tongue('skeleton', 'mind the rungs')) === 'Mind the rungs', boneTalk.slice(0, 2).join(' | '));
const deadTalk = said('undead', 'Mort');
check('the restless dead are terribly well spoken', deadTalk.length > 5 && deadTalk.some((l) => /presume|compliments|exquisite|proprietor|forward|vulgar/.test(l)) && tongue('undead', 'Back in one piece.') === 'Back in one piece, I must confess.' && tongue('undead', 'Good stew tonight.').startsWith('Splendid bouillon') && tongue('undead', 'Ow!') === 'Upon my soul! Ow!', deadTalk.slice(0, 3).join(' | '));

// ── tiers, shops that grow, quests, hidden places, harder dungeons ──
{
  const rich = (built, materials = {}) => { const q = new Game(null, T0), h = q.addHero('Ash'); h.level = 8; q.gold = 90000; q.built = { tavern: true, ...built }; q.materials = { ...materials }; return [q, h]; };
  check('every weapon and piece of armour belongs to a tier', Object.values(WEAPONS).every((w) => TIERS[w.tier]) && Object.values(WORN).every((w) => TIERS[w.tier]));
  let [q, h] = rich({ smith: true }); const sells = () => shopList(h, q.gold, q.built, q.materials).some((i) => i.id.endsWith('fireSword'));
  check('fire-steel is not for sale until the forge is bigger', !shopList(h, q.gold, q.built, q.materials).some((i) => i.id.endsWith('fireSword') && i.ok));
  check('a shop cannot grow without the finds it needs', !q.act('build', ['smith'], T0) && q.gold === 90000);
  q.materials = Object.fromEntries(Object.keys(MATERIAL_PRICE).map((k) => [k, 99])); const was = q.materials['beetle shell'], U = UPGRADES.smith[0];
  check('with them it can, and they are used up', q.act('build', ['smith'], T0) && q.gold === 90000 - U.cost && q.materials['beetle shell'] === was - U.needs['beetle shell'] && sells());
  const item = shopList(h, q.gold, q.built, q.materials).find((i) => i.id.endsWith('fireSword')), gold = q.gold; check('and then the weapon can be bought', item.ok && q.act('buy', [h.id, item.id], T0) !== false && h.owned.includes('fireSword') && q.gold === gold - item.cost);
  { const full = { ...h, lv: null };      // each at full strength
  check('each tier is stronger than the last', heroPower({ ...full, weapons: ['sunSword'] }) > heroPower({ ...full, weapons: ['fireSword'] }) && heroPower({ ...full, weapons: ['fireSword'] }) > heroPower({ ...full, weapons: ['steelSword'] }) && heroPower({ ...full, weapons: ['steelSword'] }) > heroPower({ ...full, weapons: ['sword'] })); }

  [q, h] = rich({}); Object.assign(h, { kit: { atk: 5, hp: 5, def: 5 } });
  check('every quest has somebody to ask it and somewhere to go', Object.values(QUESTS).every((k) => GIVERS[k.by] && DUNGEONS[k.level]) && Object.values(GIVERS).every((k) => !k.place || PLACES_HIDDEN[k.place]));
  check('nobody asks from a place not found yet', askOf('orla', q.quests, q.found, T0).state === 'none' && !q.act('quest', ['accept', 'orla'], T0));
  const pot = q.gold; check('finding a place pays once, and its person speaks up', q.act('explore', ['orchard'], T0) && q.gold === pot + PLACES_HIDDEN.orchard.gold && !q.act('explore', ['orchard'], T0) && askOf('orla', q.quests, q.found, T0).state === 'offer');
  check('a quest can be accepted, once', q.act('quest', ['accept', 'jory'], T0) && !q.act('quest', ['accept', 'jory'], T0) && q.quests.active.length === 1);
  check('it cannot be handed in before it is done', !q.act('quest', ['handin', 'letters', h.id], T0));
  const other = q.addHero('Pim'); Object.assign(other, { kit: { atk: 5, hp: 5, def: 5 } }); const elsewhere = q.send(other.id, 2, T0); check('it only goes along to its own dungeon', !(elsewhere.quests || []).length);
  const rec = q.send(h.id, 1, T0); check('whoever goes there takes it with them', rec.quests.length === 1 && rec.quests[0].id === 'letters');
  const copy = JSON.parse(JSON.stringify(q)); q.advance(sec(400)); q.advance(sec(600)); const entry = q.quests.active[0]; check('and brings back what was asked for', entry && entry.got === 3, JSON.stringify(entry));
  const later = new Game(copy, sec(600)); later.advance(sec(600)); later.advance(sec(700)); check('the same if the game was closed meanwhile', later.quests.active[0].got === 3 && later.found.includes('orchard'));
  const before = q.gold; check('handing it in pays, and they ask for the next thing', q.act('quest', ['handin', 'letters', h.id], sec(700)) && q.gold === before + QUESTS.letters.gold && q.quests.done.letters === 1 && askOf('jory', q.quests, q.found, sec(700)).quest.id === 'parcel');
  check('something to wear goes to whoever you choose', (() => { q.quests.active.push({ id: 'mailbag', got: 1, at: T0 }); return q.act('quest', ['handin', 'mailbag', h.id], sec(700)) && h.worn.feet === 'pathBoots'; })());
  check('done a second time it pays half, and gives nothing to wear', payOf(QUESTS.mailbag, true).gold === QUESTS.mailbag.gold / 2 && payOf(QUESTS.mailbag, true).gift === null);
  { const weak = new Game(null, T0), w = weak.addHero('Pip'); check('a quest too hard for everybody cannot be accepted yet', !weak.act('quest', ['accept', 'celeste'], T0) && weak.quests.active.length === 0);
    w.level = 9; check('and can be once somebody is strong enough', weak.act('quest', ['accept', 'celeste'], T0) && weak.quests.active.length === 1); }
  h.level = 12; for (const id of ['dill', 'hettie', 'agnes', 'orla', 'celeste', 'rusk']) q.act('quest', ['accept', id], sec(700)); check('only so many at once', q.quests.active.length === QUESTS_AT_ONCE && q.act('quest', ['drop', q.quests.active[0].id], sec(700)) && q.quests.active.length === QUESTS_AT_ONCE - 1);

  { let r, seed = 1; do { r = new DungeonRun(getLevel(2), { name: 'A', level: 5, kit: { atk: 4, hp: 4, def: 4 }, weapons: ['sword', 'club', 'spear'], potions: 0, slots: 3, traits: [], knows: {} }, seed); let n = 0; while (!r.finished && n++ < 60000) { r.tick(); r.drain(); } } while (r.result.kind !== 'won' && seed++ < 40);
  check('finds from the treasure come home even with a full pack', r.result.kind === 'won' && r.result.loot.materials['beetle shell'] === 2, JSON.stringify(r.result.loot)); }
check('a dungeon cannot be made harder before it has been beaten', !q.act('hard', [5, 1], sec(700)));
  for (const id of Object.keys(DUNGEONS)) q.pop[id] = { n: popOf(q, id, sec(700)).max, at: sec(700), settled: false, once: true };      // as if every dungeon had been settled once
  check('once it has, it can, one step at a time', q.act('hard', [1, 1], sec(700)) && !q.act('hard', [1, 2], sec(700)) && q.hard[1] === 1);
  const hardRec = q.send(h.id, 1, sec(5000)); check('a run remembers how hard it was set', hardRec && hardRec.hard === 1);
  q.advance(sec(5400)); check('beating it opens the next', q.act('hard', [1, 2], sec(5400)), JSON.stringify(q.clears[1]));
  const goldOn = (hard) => { const run = new DungeonRun(getLevel(1), { ...h, weapons: ['steelSword'] }, 77, { hard }); while (!run.finished) { run.tick(); run.drain(); } return run.result.loot.gold; }; check('harder pays more', goldOn(2) > goldOn(1) && goldOn(1) > goldOn(0), [0, 1, 2].map(goldOn).join(', '));
  check('and is rated higher', HARD.every((k, n) => !n || ratedOf(DUNGEONS[1], n)[0] > ratedOf(DUNGEONS[1], n - 1)[0]));
  const old = JSON.parse(JSON.stringify(new Game(null, T0))); delete old.quests; delete old.found; delete old.hard; const up = new Game(old, T0); up.addHero('Pip'); check('a save from before quests still loads', up.quests.active.length === 0 && up.found.length === 0 && up.act('quest', ['accept', 'jory'], T0));
}

// ── bosses: never a sure thing, and armour softens their blows without stopping them ──
{ const strong = { name: 'A', level: 6, kit: { atk: 6, hp: 6, def: 6 }, weapons: ['steelSword', 'hammer', 'pike'], potions: 0, slots: 12, traits: [], knows: {} }, set = { head: 'steelHelm', hands: 'steelGrips', feet: 'steelBoots', back: 'waxed' }, blows = { bare: [], clad: [] }, lost = { bare: 0, clad: 0 };
  for (const [k, worn] of [['bare', {}], ['clad', set]]) for (let seed = 1; seed <= 60; seed++) { const r = new DungeonRun(getLevel(6), { ...strong, worn }, seed); let n = 0; while (!r.finished && n++ < 60000) { r.tick(); for (const e of r.drain()) if (e.type === 'hurt' && e.by === 'bossWasp') blows[k].push(e); } if (r.result.kind === 'failed') lost[k]++; }
  const sizes = blows.bare.map((e) => e.dmg), full = new DungeonRun(getLevel(6), { ...strong, worn: {} }, 1).hero.hpMax, share = (k) => { const c = blows[k].filter((e) => e.crush), max = new DungeonRun(getLevel(6), { ...strong, worn: k === 'clad' ? set : {} }, 1).hero.hpMax; return c.reduce((a, e) => a + e.dmg / max, 0) / c.length; };
  check("a boss's blows are anything from a scratch to most of somebody's health", Math.min(...sizes) <= full * 0.06 && Math.max(...sizes) >= full * 0.6, `${Math.min(...sizes)} to ${Math.max(...sizes)} of ${full}`);
  check('somebody well above the rating still loses to it now and then without armour', heroPower(strong) > ratedOf(DUNGEONS[6])[1] && lost.bare > 0 && lost.bare < 30, `power ${heroPower(strong)}, lost ${lost.bare} of 60`);
  check('the right armour makes that rarer', lost.clad < lost.bare, `lost ${lost.clad} of 60`);
  check('armour softens a crushing blow but does not stop it', share('clad') < share('bare') * 0.75 && share('clad') > share('bare') * 0.3, `${Math.round(100 * share('bare'))}% of their health, ${Math.round(100 * share('clad'))}% in armour`);
  const tank = new DungeonRun(getLevel(6), { ...strong, worn: set }, 1); tank.hero.def = 500; let most = 0; for (let i = 0; i < 60; i++) { tank.hero.hp = 9999; tank.hero.hpMax = 9999; tank.hurtHero(40, { kind: 'wasp' }, 'sting'); for (const e of tank.drain()) if (e.type === 'hurt') most = Math.max(most, e.dmg); }
  check('no amount of defence stops a blow altogether', most >= 5, `a blow of 40 still does up to ${most}`); }
{ const files = ['hud', 'dungeon', 'title'].map((f) => fs.readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8')); check('hints are turned off in Settings, and nowhere else', !/Turn hints off|hintsoff/.test(files[0] + files[1]) && /'Hints', ink, \['hints'/.test(files[2])); }
{ const was = new Game(null, T0); was.addHero('Wren'); Object.assign(was.settings, { hints: false, muted: true, toldFirst: true }); const now = startOver(was, T0); check('a new game keeps what was chosen in Settings, and nothing else', now.heroes.length === 0 && now.settings.hints === false && now.settings.muted === true && !now.settings.toldFirst); }

// ── the monster hunter: pellets, nets, cages ──
{
  const q = new Game(null, T0), v = q.addHero('Wren'); v.kit = { ...STRONG }; q.gold = 9000;
  const sold = (id) => shelfOf('hunter', v, q.gold, q.built, q.materials, { pop: q.pop, now: T0 }).find((i) => i.id === id), buyIt = (id, at = T0) => q.act('buy', [v.id, id], at);
  check('the monster hunter is a building with a plot, a shop, a keeper and goods', !!BUILDINGS.hunter && PLOTS.includes('hunter') && !!SHOPS.hunter && SHOPS.hunter.face === 'keeper_hunter' && ['net', 'cage', 'pellet:1'].every((id) => sold(id) && sold(id).icon));
  check('before it is built you can look, but not buy', !sold('net').ok && !buyIt('net') && !buyIt('pellet:1') && !q.act('pellet', [1], T0) && q.gold === 9000 && v.nets === 0);
  check('it can be built, for gold', q.act('build', ['hunter'], T0) && q.gold === 9000 - BUILDINGS.hunter.cost && q.built.hunter);
  const g0 = q.gold; check('nets and cages are bought three at a time and carried apart from the pack', buyIt('net') && buyIt('cage') && v.nets === HUNT.bundle && v.cages === HUNT.bundle && g0 - q.gold === HUNT.net * HUNT.bundle + HUNT.cage * HUNT.bundle && v.weapons.length + v.potions === 1, `${v.nets} nets, ${v.cages} cages`);
  buyIt('net'); buyIt('net'); check('nobody carries more than the most', v.nets === HUNT.max && !buyIt('net') && !sold('net').ok && v.nets === HUNT.max, sold('net').why);
  // pellets
  const P = pelletOf(1), before = popOf(q, 1, T0).left, gp = q.gold;
  check('a pellet takes off a set share of a dungeon and costs by what an average kill pays', P.amount === Math.round(DUNGEONS[1].pop * HUNT.share) && P.cost > 0 && pelletOf(11).cost > P.cost, `${P.amount} for ${P.cost}, and ${pelletOf(11).amount} for ${pelletOf(11).cost} in the Keep`);
  check('bought at the shop, pellets lower the dungeon at once', buyIt('pellet:1') && popOf(q, 1, T0).left === before - P.amount && gp - q.gold === P.cost, `${before} to ${popOf(q, 1, T0).left}`);
  check('and straight from the dungeon, too', q.act('pellet', [1], T0) && popOf(q, 1, T0).left === before - 2 * P.amount);
  q.pop[1] = { n: 3, at: T0, settled: false }; q.gold = 9000; check('the last few monsters can be pelleted away, which settles it', q.act('pellet', [1], T0) && popOf(q, 1, T0).settled && q.pop[1].once === true && popOf(q, 1, T0).left === 0);
  check('nothing can be pelleted once it is settled', !q.act('pellet', [1], T0) && !buyIt('pellet:1') && sold('pellet:1').why === 'Settled' && q.gold === 9000 - P.cost);
  check('pellets need the gold', (q.gold = P.cost - 1, !q.act('pellet', [2], T0)) && !buyIt('pellet:2'));
  // catches
  const c = new Game(null, T0), w = c.addHero('Tobin'); w.kit = { ...STRONG }; c.built.hunter = true; c.gold = 0; w.nets = 4; w.cages = 2;
  const full = popOf(c, 1, T0).max, run = c.send(w.id, 1, T0); check('nets and cages are taken along', run.hero.nets === 4 && run.hero.cages === 2);
  let end = null; for (let t = T0; t < T0 + 600000 && !end; t += 1000) end = c.advance(t)[0];
  const killed = full - popOf(c, 1, end.at).left;
  check('a net and a cage turn a kill into a catch: as many catches as the fewer of them', end.caught === 2 && w.nets === 2 && w.cages === 0 && killed >= 2, `${end.caught} caught, ${killed} beaten, ${w.nets} nets and ${w.cages} cages left`);
  const hauled = Object.values(w.haul.caught || {}); check('the catches come home in the haul and are not the town\'s yet', hauled.reduce((a, k) => a + k.n, 0) === 2 && Object.keys(c.caught).length === 0);
  check('catches still lower the dungeon: every beaten monster counts', popOf(c, 1, end.at).left === full - killed);
  c.advance(w.haul.until + 1000); const stock = Object.entries(c.caught), n = stock.reduce((a, [, k]) => a + k.n, 0), worth = stock.reduce((a, [, k]) => a + k.gold, 0);
  check('tipped into the pot, they wait caged at the hunter\'s', n === 2 && !w.haul && worth > 0, JSON.stringify(c.caught));
  check('a catch sells for much more than the gold from a kill', stock.every(([k, v]) => v.gold / v.n >= 5 * MOBS[k].gold + 10 && v.gold / v.n > MOBS[k].gold * 3), stock.map(([k, v]) => `${k} ${v.gold / v.n}`).join(', '));
  const gold = c.gold; check('the hunter buys them all', c.act('sellcaught', [], T0) === worth && c.gold === gold + worth && Object.keys(c.caught).length === 0 && !c.act('sellcaught', [], T0));
  { const d = new Game(null, T0), x = d.addHero('Mab'); x.kit = { ...STRONG }; d.built.hunter = true; x.nets = 3; x.cages = 0; d.send(x.id, 1, T0); let e = null; for (let t = T0; t < T0 + 600000 && !e; t += 1000) e = d.advance(t)[0];
    check('a net with no cage catches nothing', e.caught === undefined && x.nets === 3 && !x.haul.caught, `${x.nets} nets`); }
  { const d = new Game(null, T0), x = d.addHero('Pip'); x.nets = x.cages = 3; const rec = { hero: { nets: 3, cages: 3 }, mates: [] }, res = { kind: 'won', killed: { slime: 5, spider: 1, bat: 2 }, hero: {} };
    const out = d.catches(rec, res, [x])[0]; check('the dearest kinds are caught first', out.n === 3 && out.kinds.spider.n === 1 && out.kinds.bat.n === 2 && !out.kinds.slime, JSON.stringify(out.kinds));
    check('nothing is caught if they were carried home', d.catches(rec, { ...res, kind: 'failed' }, [x])[0] === null);
    check('with fewer kills than nets, only the kills are caught', d.catches(rec, { ...res, killed: { slime: 1 } }, [x])[0].n === 1); }
  check('a save from before the hunter still loads', (() => { const old = JSON.parse(JSON.stringify(c)); delete old.caught; old.heroes.forEach((h) => { delete h.nets; delete h.cages; }); const l = new Game(old, T0); return typeof l.caught === 'object' && l.heroes[0].nets === 0; })());
}
// ── defences: keeping monsters out of a settled dungeon ──
{ const dfn = await import('../src/game/defences.js'), HR = 3600e3, at0 = sec(100);
  const fresh = (id = 1, gold = 100000) => { const g = new Game(null, at0); g.gold = gold; g.pop[id] = { n: 0, at: at0, settled: true, once: true }; return g; };
  const back = (g, hours, id = 1) => popOf(g, id, at0 + hours * HR).n, full = DUNGEONS[1].pop, hours1 = popOf(fresh(), 1, at0).hours;
  const plain = back(fresh(), 2);
  check('with no defences monsters creep back at the plain pace', Math.abs(plain - full * 2 / hours1) < 0.01, `${plain.toFixed(1)}`);
  const gate = fresh(); check('a gate can be bought for a settled dungeon, and costs gold', gate.act('defend', ['gate', 1], at0) && gate.gold === 100000 - dfn.priceOf('gate', 1));
  check('a gate slows them to 60%', Math.abs(back(gate, 2) - plain * 0.6) < 0.01, `${back(gate, 2).toFixed(1)} against ${plain.toFixed(1)}`);
  const fort = fresh(); check('fortifications need a gate first', !fort.act('defend', ['fort', 1], at0) && fort.act('defend', ['gate', 1], at0) && fort.act('defend', ['fort', 1], at0));
  check('fortifications slow them to 35%', Math.abs(back(fort, 2) - plain * 0.35) < 0.01, `${back(fort, 2).toFixed(1)}`);
  const open = new Game(null, at0); open.gold = 99999; check('nothing can be bought for a dungeon that has never been settled', !open.act('defend', ['gate', 1], at0) && !open.act('defend', ['tower', 1], at0));
  const poor = fresh(1, 100); check('and nothing without the gold', !poor.act('defend', ['gate', 1], at0) && poor.gold === 100);
  const mid = fresh(); mid.act('defend', ['gate', 1], at0 + 1 * HR); const o = popOf(mid, 1, at0 + 3 * HR).n;      // an hour at full pace, then two with the gate
  check('buying a defence later keeps the creep so far, then slows it', Math.abs(o - full * (1 + 2 * 0.6) / hours1) < 0.01, `${o.toFixed(1)}`);
  const trap = fresh(); for (let i = 0; i < 3; i++) trap.act('defend', ['trap', 1], at0); check('up to three traps, no more', !trap.act('defend', ['trap', 1], at0) && dfn.defOf(trap, 1).traps === 3);
  const goldBefore = trap.gold; trap.advance(at0 + 4 * HR);
  check('traps catch a share of those coming and pay a little gold', Math.abs(popOf(trap, 1, at0 + 4 * HR).n - plain * 2 * 0.7) < 0.1 && trap.gold > goldBefore && trap.gold - goldBefore <= Math.round(full * 4 / hours1 * 0.3 * dfn.trapGold(1)) + 1, `${trap.gold - goldBefore} gold, ${popOf(trap, 1, at0 + 4 * HR).n.toFixed(1)} in`);
  const tow = fresh(); tow.act('defend', ['gate', 1], at0); tow.act('defend', ['fort', 1], at0); tow.act('defend', ['tower', 1], at0); const hoursTo = popOf(tow, 1, at0).eta;
  check('the lookout tower knows when it will be overrun, and warns inside 3 hours', !popOf(fresh(), 1, at0).tower && popOf(tow, 1, at0).tower && Math.abs(hoursTo - full * CREEP.overrun / (full / hours1 * 0.35)) < 0.01 && !popOf(tow, 1, at0).warn && popOf(tow, 1, at0 + (hoursTo - 2) * HR).warn && !popOf(tow, 1, at0 + (hoursTo - 4) * HR).warn, `${hoursTo.toFixed(1)} hours`);
  const gd = fresh(1, 1000), wage = dfn.wageOf(1); check('guards cost a daily wage to hire', !fresh(1, wage - 1).act('defend', ['guards', 1], at0) && gd.act('defend', ['guards', 1], at0));
  gd.advance(at0 + 12 * HR);
  check('while paid, guards let no monsters in, and the wage comes out of the pot', popOf(gd, 1, at0 + 12 * HR).n === 0 && popOf(gd, 1, at0 + 12 * HR).guarded && Math.abs(1000 - gd.gold - wage / 2) <= 1, `${1000 - gd.gold} gold for half a day`);
  const gp = fresh(1, 150); gp.act('defend', ['guards', 1], at0); gp.advance(at0 + 40 * HR); const quitAt = dfn.defOf(gp, 1).left;
  check('when the pot runs dry the guards leave', !dfn.defOf(gp, 1).guards && gp.gold <= 1 && quitAt > at0 && quitAt < at0 + 40 * HR, `left after ${((quitAt - at0) / HR).toFixed(1)} hours`);
  check('and then the monsters creep back from that moment', Math.abs(popOf(gp, 1, at0 + 41 * HR).n - full * (41 * HR - (quitAt - at0)) / HR / hours1) < 0.5, `${popOf(gp, 1, at0 + 41 * HR).n.toFixed(1)}`);
  const away = fresh(1, 1000); away.act('defend', ['guards', 1], at0); const lazy = JSON.parse(JSON.stringify(away)), back2 = new Game(lazy, at0 + 3 * HR); back2.advance(at0 + 3 * HR);
  check('wages and creep are worked out from the clock, also while the game is closed', Math.abs(1000 - back2.gold - wage * 3 / 24) <= 1 && popOf(back2, 1, at0 + 3 * HR).n === 0, `${1000 - back2.gold} gold`);
  const gd2 = fresh(1, 1000); gd2.act('defend', ['guards', 1], at0); check('guards can be sent away', gd2.act('defend', ['dismiss', 1], at0 + HR) && !dfn.defOf(gd2, 1).guards && Math.abs(popOf(gd2, 1, at0 + 3 * HR).n - plain) < 0.01);
  check('the cost grows with the dungeon', dfn.priceOf('gate', 11) > dfn.priceOf('gate', 6) && dfn.priceOf('gate', 6) > dfn.priceOf('gate', 1) && dfn.wageOf(11) > dfn.wageOf(1));
  const kept = JSON.parse(JSON.stringify(tow)); check('defences are kept in a save', dfn.defOf(new Game(kept, at0), 1).tower);
}

// ── when they drink a healing draught by themselves: by personality ──
{ const { DRINK_AT, drinkAt } = await import('../src/sim/run.js');
  check('the worried drink early and the hopeful or furious late', drinkAt('neurotic') === 0.25 && drinkAt('optimistic') === 0.12 && drinkAt('angry') === 0.1 && new Set(Object.values(DRINK_AT)).size === Object.keys(DRINK_AT).length && drinkAt('scared') > drinkAt('neurotic') && drinkAt('nobody') === 0.2 && Object.values(DRINK_AT).every((v) => v >= 0.1 && v <= 0.3)); }

// ── decorations for settled dungeons ──
{
  const d = new Game(null, T0); d.gold = 10_000_000; d.built = { tavern: true, smithy: true };
  const settle = (id, at) => { d.pop[id] = { n: 0, at, settled: true, once: true }; };
  const base = d.score(T0), days = Object.keys(DUNGEONS).reduce((t, id) => t + DECOR.reduce((a, _, n) => a + decorPrice(id, n), 0), 0) / 40000;
  check('each decoration says plainly what it adds inside the dungeon', DECOR.every((x) => typeof x.inside === 'string' && x.inside.length > 20 && x.inside.endsWith('.')));
  {                                                       // the inside of a settled dungeon (src/inside.js): flowers on every floor, more with each decoration, nothing broken
    const made = (id, fi, N, houses = []) => { let n = 0, bad = 0, lamps = 0; const put = (m, x, y, z, w, h, dd, o) => { n++; if (![x, y, z, w, h, dd].every(Number.isFinite) || (o && o.tint && !o.tint.every(Number.isFinite))) bad++; }; dressInside({ put, lamp: () => lamps++, light: () => {}, glass: [], floor: getLevel(id).floors[fi], dungeonId: id, floorIndex: fi, theme: getLevel(id).theme, houses, taken: [], N, busy: fi === 0 }); return { n, bad, lamps }; };
    let every = true, grows = true, clean = true;
    for (const id of [1, 3, 6, 9, 11]) for (let fi = 0; fi < getLevel(id).floors.length; fi++) { const a = made(id, fi, 0), b = made(id, fi, 7); every = every && a.n > 0; grows = grows && b.n > a.n; clean = clean && !a.bad && !b.bad; }
    check('flowers grow on every floor of a settled dungeon, with no decorations bought', every);
    check('each decoration adds pieces inside, and none has a broken number', grows && clean);
    check('street lamps come with the fourth decoration, not before', made(3, 0, 3).lamps === 0 && made(3, 0, 4).lamps > 0);
  }
  check('a dungeon that is not settled cannot be decorated', !d.act('decorate', [1], T0) && !(d.decor || {})[1]);
  settle(1, T0); settle(11, T0);
  check('there are seven, bought in order, each dearer than the last', DECOR.length === 7 && DECOR.every((x, n) => !n || x.cost > DECOR[n - 1].cost) && DECOR.every((x, n) => decorPrice(1, n) >= x.cost - 25));
  check('prices run from a few hundred to tens of thousands', decorPrice(1, 0) >= 300 && decorPrice(1, 0) <= 500 && decorPrice(11, 6) >= 36000 && decorPrice(11, 6) <= 150000, decorPrice(1, 0) + ' to ' + decorPrice(11, 6));
  check('dressing every dungeon fully takes weeks of late-game income', days >= 14 && days <= 120, 'about ' + Math.round(days) + ' days at 40,000 a day');
  let gold = d.gold, prev = d.score(T0), ok = true;
  for (let n = 0; n < DECOR.length; n++) {
    const price = decorPrice(1, n), bought = d.act('decorate', [1], T0), now = d.score(T0);
    ok = ok && bought && d.gold === gold - price && now === prev + DECOR[n].score && decorOf(d, 1, true).n === n + 1; gold = d.gold; prev = now;
  }
  check('each one is paid for at its price and lifts the score by its own amount, in order', ok && d.score(T0) === base + DECOR_SCORE);
  check('when all are placed there is nothing more to buy', !d.act('decorate', [1], T0) && decorOf(d, 1, true).all && d.gold === gold);
  const poor = new Game(null, T0); poor.gold = decorPrice(11, 0) - 1; poor.pop[11] = { n: 0, at: T0, settled: true }; const g0 = poor.gold;
  check('without the gold nothing is bought', !poor.act('decorate', [11], T0) && poor.gold === g0 && !(poor.decor || {})[11]);
  poor.gold += 1; check('with it, the first costs a little more in a later dungeon', poor.act('decorate', [11], T0) && poor.gold === 0 && decorPrice(11, 0) > decorPrice(1, 0));
  const over = T0 + popOf(d, 1, T0).hours * 3600e3 * (CREEP.overrun + 0.05), s0 = d.score(T0);
  check('overrun, the decorations stay but count for nothing', !popOf(d, 1, over).settled && decorOf(d, 1, false).n === 7 && decorOf(d, 1, false).score === 0 && d.score(over) === s0 - DECOR_SCORE, d.score(over) + ' vs ' + s0);
  check('and cannot be added to', !d.act('decorate', [1], over));
  check('settled again, they count again', (() => { d.pop[1] = { n: 0, at: over, settled: true, once: true }; return d.score(over) === s0; })());
  const back = new Game(JSON.parse(JSON.stringify(d)), T0); check('they are kept in the save', back.decor[1] === 7 && back.score(T0) === s0 && decorOf(back, 1, true).all);
  const bare = JSON.parse(JSON.stringify(new Game(null, T0))); delete bare.decor; check('a save from before decorations loads with none', new Game(bare, T0).score(T0) === 1);
  check('decorations do not change who turns up at the notice board', (() => { const a = new Game(null, T0), b = new Game(null, T0); b.decor = { 1: 7 }; b.pop[1] = { n: 0, at: T0, settled: true }; return a.buildScore() === b.buildScore(); })());
}

// ── residents' houses ──
{
  const prices = HOUSES.map((h) => h.price);
  check('house prices rise steeply, from a few thousand to hundreds of thousands', prices.every((p, i) => !i || p >= prices[i - 1] * 1.3) && prices[0] >= 2000 && prices[0] <= 3000 && prices[prices.length - 1] >= 300000, prices.join(' '));
  check('there are 12 to 16 houses, each bringing 2 to 5 people', HOUSE_COUNT >= 12 && HOUSE_COUNT <= 16 && HOUSES.every((h) => h.people >= 2 && h.people <= 5));
  const h = new Game(null, T0), fresh = JSON.parse(JSON.stringify(h)); delete fresh.houses;
  check('a save from before houses loads with none', new Game(fresh, T0).houses === 0 && new Game(fresh, T0).population() === BASE_POPULATION && new Game(fresh, T0).quests.people === 0);
  let ok = true, why = ''; let score = h.score(T0), pop = h.population();
  for (let i = 0; i < HOUSE_COUNT; i++) {
    h.gold = HOUSES[i].price - 1; const short = h.act('house', [], T0);
    h.gold = HOUSES[i].price; const bought = h.act('house', [], T0);
    if (short || !bought || h.gold !== 0 || h.houses !== i + 1 || h.score(T0) !== score + 1 || h.population() !== pop + HOUSES[i].people || h.quests.people !== residentsOf(i + 1)) { ok = false; why = 'house ' + (i + 1); break; }
    score = h.score(T0); pop = h.population();
  }
  check('each house costs its price, adds its people and one to the town score', ok, why);
  h.gold = 1e9; check('nothing more can be bought after the last', !h.act('house', [], T0) && h.houses === HOUSE_COUNT);
  const back = new Game(JSON.parse(JSON.stringify(h)), T0); check('houses are kept in the save', back.houses === HOUSE_COUNT && back.population() === populationOf(HOUSE_COUNT));
  const residents = Object.entries(GIVERS).filter(([, G]) => G.people);
  check('there are 4 residents who ask for things, each with 2 quests', residents.length === 4 && residents.every(([id]) => Object.values(QUESTS).filter((q) => q.by === id).length === 2));
  let gates = true;
  for (const [id, G] of residents) {
    const lo = new Game(null, T0); lo.quests.people = G.people - 1; const hi = new Game(null, T0); hi.quests.people = G.people;
    if (askOf(id, lo.quests, lo.found, sec(0)).state !== 'none' || askOf(id, hi.quests, hi.found, sec(0)).state !== 'offer') gates = false;
    const asked = askOf(id, hi.quests, hi.found, sec(0)).quest; if (!asked || !QUESTS[asked.id] || !payOf(asked)) gates = false;
  }
  check('residents offer quests only once enough people live in the new houses', gates);
  const P = buildTown({ plan: true }), cell = (x, z) => x + ',' + z, seen = new Map(); const bad = [];
  const mark = (n, x, z, what) => {
    if (!P.land(x, z) || x < P.X0 || x >= P.X1 || z < P.Z0 || z >= P.Z1) bad.push(`${what} ${n} at ${x},${z} is off the island`);
    if (P.pathCells.has(cell(x, z)) || P.laneCells.has(cell(x, z))) bad.push(`${what} ${n} is on a road at ${x},${z}`);
    if ([...P.plots, ...P.lots].some((q) => x >= q.x - 1 && x < q.x + 4 && z >= q.z - 1 && z < q.z + 4)) bad.push(`${what} ${n} is on a plot at ${x},${z}`);
    if (P.farms.some((f) => x >= f.x0 - 1 && x <= f.x1 + 1 && z >= f.z0 - 1 && z <= f.z1 + 1)) bad.push(`${what} ${n} is in a farm at ${x},${z}`);
    const o = seen.get(cell(x, z)); if (o && o !== n) bad.push(`houses ${o} and ${n} overlap at ${x},${z}`); seen.set(cell(x, z), n);
  };
  for (const Z of P.zones) {
    for (let dz = 0; dz < 3; dz++) for (let dx = 0; dx < 3; dx++) mark(Z.n, Z.px + dx, Z.pz + dz, 'house');
    for (const F of [Z.field, ...Z.extras]) for (let z = F.z0 - 1; z <= F.z1 + 1; z++) for (let x = F.x0 - 1; x <= F.x1 + 1; x++) mark(Z.n, x, z, 'field');
  }
  check('every house has its place, all ' + HOUSE_COUNT + ' of them, each with extra fields', P.zones.length === HOUSE_COUNT && P.zones.every((Z) => Z.extras.length >= 2), P.zones.map((Z) => Z.extras.length).join(' '));
  const outs = P.zones.map((Z) => P.out(Z.px + 1.5, Z.pz + 1.5)); check('the houses spread outward as they are bought', outs[HOUSE_COUNT - 1] > outs[0] + 8 && P.zones.reduce((n, Z) => n + Z.extras.length, 0) >= 30, outs.map((o) => Math.round(o)).join(' '));
  check('every dungeon mouth is clear of the houses and fields', P.field.every((f) => !P.inZone(f.x + 0.5, f.z + 0.5, 1.5)) && !P.inZone(P.hollow.x + 0.5, P.hollow.z + 0.5, 1.5));
  check('no house or field is on a road, a plot, a farm, another house, or off the island', bad.length === 0, bad.slice(0, 3).join('; '));
}

// ── dungeon folk: the Dungeon Hiring Hall, the Creature Shop, and the garden cycle (src/game/folk.js) ──
{
  const FK = await import('../src/game/folk.js'), DAYMS = 86400e3, FAR = T0 + 5000 * DAYMS;
  const settle = (game, ...ids) => { for (const id of ids) game.pop[id] = { n: 0, at: FAR, settled: true, once: true }; };
  const crew = (game, id, kind, seed) => { const p = FK.makePerson(kind, seed, game.folk.nextId++); p.at = id; game.folk.hired.push(p); return p; };
  check('the hall and the creature shop are dear buildings with a plot each', BUILDINGS.hall.cost >= 30000 && BUILDINGS.creatures.cost >= 20000 && PLOTS.includes('hall') && PLOTS.includes('creatures'));
  let k = new Game(null, T0); k.gold = 2e6; settle(k, 1, 2); k.advance(T0);
  const offers = k.folk.offers;
  check('six people for hire each day, two of each kind, each with their own name', offers.length === 6 && ['dweller', 'painter', 'designer'].every((kind) => offers.filter((o) => o.kind === kind).length === 2) && new Set(offers.map((o) => o.name)).size === 6);
  check('the offers change from one day to the next', (() => { const a = new Game(null, T0 + DAYMS); a.advance(T0 + DAYMS); return a.folk.offers.map((o) => o.name).join() !== offers.map((o) => o.name).join(); })());
  check('nobody can be hired before the hall is built', !k.act('folkhire', [offers[0].id], T0) && k.folk.hired.length === 0);
  k.built.hall = true;
  const first = offers.find((o) => o.kind === 'dweller'), was = k.gold;
  check('hiring takes the price from the pot and puts the person on the books', k.act('folkhire', [first.id], T0) && was - k.gold === FK.hirePrice('dweller', 0) && k.folk.hired.length === 1 && !k.folk.offers.some((o) => o.id === first.id));
  check('each hire makes the next cost more, and designers cost more than dwellers', FK.hirePrice('dweller', 1) > FK.hirePrice('dweller', 0) * 1.1 && FK.hirePrice('designer', 0) > FK.hirePrice('dweller', 0));
  check('hires cost thousands and have a daily wage', Object.values(FK.KINDS).every((q) => q.price >= 5000 && q.wage >= 100));
  check('somebody hired is not working until sent', k.folk.hired[0].at === null);
  check('they can be sent to a settled dungeon and back to town', k.act('folksend', [first.id, 1], T0) && k.folk.hired[0].at === 1 && k.act('folksend', [first.id, 0], T0) && k.folk.hired[0].at === null);
  check('not to a dungeon that still has monsters', !k.act('folksend', [first.id, 3], T0) && k.folk.hired[0].at === null);
  { const q = new Game(null, T0); q.gold = 1e8; q.built.hall = true; settle(q, 1); q.advance(T0); let hired = 0;
    for (let i = 0; i < 9; i++) { const o = FK.makePerson('dweller', 700 + i, 900 + i); q.folk.offers.push(o); if (q.act('folkhire', [o.id], T0)) hired++; }
    const sent = q.folk.hired.filter((p) => q.act('folksend', [p.id, 1], T0)).length; check('a dungeon takes at most ' + FK.KINDS.dweller.cap + ' dwellers', hired === 9 && sent === FK.KINDS.dweller.cap, `hired ${hired} sent ${sent}`); }
  check('letting somebody go takes them off the books', k.act('folkgo', [first.id], T0) && k.folk.hired.length === 0);

  { const q = new Game(null, T0); q.gold = 1e6; settle(q, 1, 2); crew(q, 1, 'designer', 5); q.advance(T0); q.advance(T0 + DAYMS);
    const paid = 1e6 - q.gold; check('a designer costs their wage for a day (' + FK.KINDS.designer.wage + ')', Math.abs(paid - FK.KINDS.designer.wage) < 5, 'paid ' + paid);
    const idle = new Game(null, T0); idle.gold = 1e6; settle(idle, 1); idle.folk.hired.push({ ...FK.makePerson('designer', 5, 78), at: null }); idle.advance(T0); idle.advance(T0 + DAYMS); check('nobody waiting in town is paid', idle.gold === 1e6);
    const over = new Game(null, T0); over.gold = 1e6; over.pop[1] = { n: 1e6, at: T0, settled: false, once: true }; crew(over, 1, 'dweller', 9); over.advance(T0); over.advance(T0 + DAYMS);
    check('when the monsters are back the workers wait: no wage, no garden', over.gold === 1e6 && !over.folk.gardens[1]); }
  { const q = new Game(null, T0); q.gold = 0; settle(q, 1); crew(q, 1, 'designer', 5); q.advance(T0); q.advance(T0 + 3 * DAYMS); check('an empty pot never goes below zero, and the wages are owed', q.gold >= 0 && q.folk.gardens[1].owe > 100, 'owe ' + (q.folk.gardens[1] || {}).owe); }

  { const q = new Game(null, T0); q.gold = 1e6; settle(q, 1); for (let i = 0; i < 3; i++) crew(q, 1, 'dweller', 30 + i); q.advance(T0); const v0 = FK.viewOf(q, 1, T0);
    for (let d = 1; d <= 20; d++) q.advance(T0 + d * DAYMS); const v1 = FK.viewOf(q, 1, T0 + 20 * DAYMS);
    check('dwellers grow flowers and the harvest is sold for gold', v1.flowers > v0.flowers * 3 && v1.harvest > 3 && v1.gold > 0 && q.folk.gardens[1].earned > 1000, `flowers ${Math.round(v1.flowers)}, ${Math.round(v1.gold)} gold a day, earned ${Math.round(q.folk.gardens[1].earned)}`);
    const away = new Game(JSON.parse(JSON.stringify(q)), T0 + 40 * DAYMS), e0 = away.folk.gardens[1].earned; away.advance(T0 + 40 * DAYMS);
    check('time away counts for at most ' + AWAY_CAP / 3600 + ' hours of gold', away.folk.gardens[1].earned - e0 < (v1.gold / 24) * (AWAY_CAP / 3600) * 1.5 + 5, `earned ${Math.round(away.folk.gardens[1].earned - e0)}`); }

  { const q = new Game(null, T0); q.gold = 1e6; settle(q, 1); crew(q, 1, 'dweller', 1); crew(q, 1, 'dweller', 2); for (let i = 0; i < 4; i++) crew(q, 1, 'designer', 3 + i); q.advance(T0); const a = FK.viewOf(q, 1, T0);
    for (let d = 1; d <= 30; d++) q.advance(T0 + d * DAYMS); const b = FK.viewOf(q, 1, T0 + 30 * DAYMS);
    check('designers raise beauty step by step, up to a limit set by their number', b.B > 30 && b.B > a.B && b.B <= FK.beautyCap(4, 0) + 0.01, `beauty ${b.B.toFixed(1)}`);
    check('more beauty opens more kinds of flower and brings more kinds of animal', b.kinds.length > a.kinds.length && b.kinds.length >= 4 && Object.keys(b.creatures).length >= 3 && FK.FLOWERS.length >= 8, `${b.kinds.length} kinds, ${Object.keys(b.creatures).join(',')}`); }

  { const run = (bought, days, B = 0, D = 3, S = 0) => { const f = FK.freshFolk(); f.critters[1] = bought; const g = FK.freshGarden(0); g.B = B; const rec = []; let sold = 0; for (let h = 0; h < days * 24; h++) { sold += FK.stepGarden(f, 1, g, D, S, 0, 0, true); if (h % 24 === 0) rec.push(g.F); } return { f, g, rec, sold, rate: FK.rates(f, 1, g, D, true) }; };
    const gold = (n) => run(n ? { rabbit: n } : {}, 300).rate.gold, curve = [0, 1, 2, 4, 6, 8].map((n) => [n, gold(n)]), best = curve.reduce((p, c) => (c[1] > p[1] ? c : p));
    check('a few animals raise the harvest and a crowd lowers it: there is a best number', best[0] > 0 && best[0] < 8 && best[1] > curve[0][1] * 1.05 && curve[curve.length - 1][1] < best[1], curve.map(([n, v]) => `${n}:${Math.round(v)}`).join(' '));
    const r = run({ goat: 8, deer: 8, dog: 8, rabbit: 8, duck: 8 }, 1000, 94, 6, 4);
    check('over 1000 days with a crowd of animals the flowers stay between none and the room for them', r.rec.every((v) => v >= 0 && v <= r.rate.K + 1e-6 && Number.isFinite(v)) && Object.values(r.g.wild).every((v) => v >= 0 && v < 30), `final ${Math.round(r.g.F)} of ${r.rate.K}`);
    const tail = r.rec.slice(-100), spread = Math.max(...tail) - Math.min(...tail); check('and it settles: no swings in the last 100 days', spread < 0.02 * r.rate.K + 0.5, 'spread ' + spread.toFixed(3));
    const rich = run({}, 1000, 94, 6, 4); check('the gold from a full crew is bounded and positive', rich.sold > 0 && rich.rate.gold < 60000 && Number.isFinite(rich.sold), `${Math.round(rich.rate.gold)} gold a day`);
    const one = run({}, 400, 0, 1, 0).rate.gold; check('one dweller alone takes over 25 days to pay back their hire', FK.KINDS.dweller.price / Math.max(0.01, one - FK.KINDS.dweller.wage) > 25, `${Math.round(one)} gold a day against a wage of ${FK.KINDS.dweller.wage}`); }

  { const q = new Game(null, T0); q.gold = 1e6; settle(q, 1); q.advance(T0); check('paint needs a painter', !q.act('paint', [1, 'wall', '#d8343a'], T0)); crew(q, 1, 'painter', 55); q.advance(T0);
    check('a painter can be told a colour, but not a bad one', q.act('paint', [1, 'wall', '#d8343a'], T0) && q.act('paint', [1, 'floor', '#22a89a'], T0) && !q.act('paint', [1, 'wall', 'red'], T0) && !q.act('paint', [1, 'roof', '#d8343a'], T0));
    for (let d = 1; d <= 2; d++) q.advance(T0 + d * DAYMS); const half = q.folk.paint[1].wall.p; check('it is painted gradually, a part at a time', half > 0.3 && half < 0.7 && q.folk.paint[1].floor.p === 0, 'wall at ' + half.toFixed(2));
    for (let d = 3; d <= 12; d++) q.advance(T0 + d * DAYMS); check('and finished after some days', q.folk.paint[1].wall.p === 1 && q.folk.paint[1].floor.p === 1);
    const m = FK.paintMult(q.folk, 1); check('a painted part has a colour to multiply the stone by; an unpainted part has none', m.wall && m.wall.length === 3 && m.floor && m.trim === null);
    const back = new Game(JSON.parse(JSON.stringify(q)), T0 + 12 * DAYMS); check('the paint is kept in the save', JSON.stringify(FK.paintMult(back.folk, 1)) === JSON.stringify(m) && back.folk.hired.length === 1);
    check('a part can be put back to bare stone', q.act('paint', [1, 'wall', 'none'], T0 + 12 * DAYMS) && (() => { for (let d = 13; d <= 24; d++) q.advance(T0 + d * DAYMS); return FK.paintMult(q.folk, 1).wall === null; })()); }

  { const q = new Game(null, T0); q.gold = 1e6; settle(q, 1); q.advance(T0);
    check('creatures cannot be bought before the shop is built', !q.act('critter', ['rabbit', 1], T0)); q.built.creatures = true;
    check('the shelf holds the creatures asked for, from hundreds to tens of thousands', FK.SHELF.length >= 13 && ['butterfly', 'moth', 'deer', 'goat', 'cat', 'dog', 'ladybug'].every((x) => FK.SHELF.includes(x)) && FK.SPECIES[FK.SHELF[0]].price >= 200 && FK.SPECIES.deer.price >= 10000);
    const before = q.gold; check('a creature is paid for from the pot and let loose in that dungeon', q.act('critter', ['rabbit', 1], T0) && before - q.gold === FK.SPECIES.rabbit.price && q.folk.critters[1].rabbit === 1);
    check('not in a dungeon that still has monsters', !q.act('critter', ['rabbit', 3], T0));
    q.act('critter', ['cat', 1], T0); q.act('critter', ['cat', 1], T0); q.act('critter', ['dog', 1], T0);
    const pets = q.folk.pets[1]; check('cats and dogs have names, all different', pets.length === 3 && new Set(pets.map((p) => p.name)).size === 3 && pets.every((p) => p.name));
    check('bought creatures join the garden cycle', FK.viewOf(q, 1, T0).animals >= 4 && FK.viewOf(q, 1, T0).bought.rabbit === 1);
    check('a creature can be let go, and its name goes with it', q.act('release', ['cat', 1], T0) && q.folk.critters[1].cat === 1 && q.folk.pets[1].filter((p) => p.kind === 'cat').length === 1 && !q.act('release', ['deer', 1], T0));
    let n = 0; while (q.act('critter', ['ladybug', 1], T0)) n++; check('only so many of one kind in a dungeon', q.folk.critters[1].ladybug === FK.MOST_EACH, 'bought ' + n);
    const poor = new Game(null, T0); poor.gold = 100; poor.built.creatures = true; settle(poor, 1); check('not without the gold', !poor.act('critter', ['ladybug', 1], T0));
    const crowd = new Game(null, T0); crowd.gold = 1e10; crowd.built.creatures = true; settle(crowd, 1); crew(crowd, 1, 'dweller', 4); for (const kind of FK.SHELF) for (let i = 0; i < 8; i++) crowd.act('critter', [kind, 1], T0);
    check('at most ' + FK.MOST_ALL + ' bought creatures in one dungeon', FK.boughtCount(crowd.folk, 1) === FK.MOST_ALL);
    crowd.advance(T0); for (let d = 1; d <= 400; d++) crowd.advance(T0 + d * DAYMS); const cv = FK.viewOf(crowd, 1, T0 + 400 * DAYMS); check('a dungeon full of bought creatures stays within bounds', cv.flowers >= 0 && cv.flowers <= cv.K && Number.isFinite(cv.gold) && crowd.gold >= 0, `${Math.round(cv.flowers)} flowers of ${cv.K}, ${Math.round(cv.animals)} animals`); }

  { const old = new Game({ version: 2, gold: 55, built: { tavern: true }, heroes: [], runs: [], clears: {} }, T0); old.advance(T0 + 1000);
    check('an old save with no dungeon folk loads and carries on', old.folk && old.folk.hired.length === 0 && old.gold === 55 && FK.viewOf(old, 1, T0).people.length === 0);
    const k2 = new Game(JSON.parse(JSON.stringify(k)), T0); check('offers and gardens come back from a save', JSON.stringify(k2.folk.offers) === JSON.stringify(k.folk.offers));
    check('the folk are in what is shared with the windows', !!new Game(null, T0).shared().folk); }
}

// ── the Pet shop: battle pets, up to three companions for each adventurer ──
{
  const cost = (k) => PETS[k].price, q = new Game(null, T0), h = q.addHero('Bram'), k = q.addHero('Pim'); h.kit = { ...STRONG }; h.level = 12; k.level = 12; q.gold = 2_000_000;
  const buy = (hero, kind, at = T0) => q.act('buy', [hero.id, 'pet:' + kind], at);
  check('the Pet shop is a building with a plot, a shop and a keeper, and costs tens of thousands', !!BUILDINGS.pets && PLOTS.includes('pets') && SHOPS.pets.face === 'keeper_pets' && BUILDINGS.pets.cost >= 40000, `${BUILDINGS.pets.cost}`);
  check('every kind has a sprite, a price, a level to unlock and food money', PET_KINDS.every((kind) => (kind === 'goat' || fs.existsSync(new URL(`../assets/sprites/pet_${kind}.png`, import.meta.url))) && PETS[kind].price >= 3000 && PETS[kind].need >= 1 && PETS[kind].keep > 0 && PETS[kind].says.length > 10) && PET_KINDS.length >= 14, `${PET_KINDS.length} kinds`);
  check('the dearest cost hundreds of thousands, and the cheapest a few thousand', cost('griffin') >= 300000 && cost('drake') >= 200000 && cost('unicorn') >= 100000 && cost('cat') <= 5000 && cost('dog') <= 5000 && cost('goat') <= 5000);
  check('nothing can be bought before the shop is built', !buy(h, 'cat') && q.pets.length === 0);
  const before = q.gold; check('it can be built, for gold', q.act('build', ['pets'], T0) && q.built.pets && q.gold === before - BUILDINGS.pets.cost);
  const gold0 = q.gold; check('a pet is bought for an adventurer, who takes it along', buy(h, 'cat') && q.gold === gold0 - cost('cat') && q.pets.length === 1 && q.pets[0].with === h.id && !!q.pets[0].name, q.pets[0].name);
  { const low = shelfOf('pets', q.addHero('Tam'), q.gold, q.built).find((i) => i.id === 'pet:griffin'); check('the stronger kinds need a higher level', !low.ok && low.why === `Needs level ${PETS.griffin.need}`); q.heroes.pop(); }
  check('and the pets they have are counted', companionsOf(q, h.id).length === 1);
  check('a second and third can be had', buy(h, 'dog') && buy(h, 'fox') && companionsOf(q, h.id).length === 3);
  const gold1 = q.gold; check('but not a fourth: three is the most for one adventurer', !buy(h, 'cat') && q.gold === gold1 && q.pets.length === 3, shelfOf('pets', h, q.gold, q.built, {}, { have: 3 }).find((i) => i.id === 'pet:cat').why);
  check('one can be taken off them, to the pens', q.act('petwith', ['p1', 0], T0) && q.pets[0].with === null && companionsOf(q, h.id).length === 2);
  check('and given to someone else', q.act('petwith', ['p1', k.id], T0) && q.pets[0].with === k.id);
  check('but not to someone who has three already', buy(k, 'badger') && buy(k, 'snake') && !q.act('petwith', ['p2', k.id], T0) && q.pets[1].with === h.id);
  q.pets.push({ id: 'px', kind: 'cat', name: 'X', with: null, health: 1, xp: 0 }); q.pets.push({ id: 'py', kind: 'cat', name: 'Y', with: null, health: 1, xp: 0 });
  check('the pens hold three for each adventurer: none can be bought once they are full', q.pets.length >= 3 * q.heroes.length && !shelfOf('pets', k, q.gold, q.built, {}, { owned: q.pets.length, heroes: q.heroes.length, have: 0 }).find((i) => i.id === 'pet:cat').ok);
  // goats: a village goat that follows an adventurer is one of their three
  const r = new Game(null, T0), a = r.addHero('Ann'); r.gold = 1_000_000; r.built.pets = true; a.level = 12; r.goats[0].fed = 100; r.goats[0].tame = true; r.goats[0].with = a.id;
  check('a village goat that follows someone counts as one of their three', companionsOf(r, a.id).length === 1 && r.act('buy', [a.id, 'pet:cat'], T0) && r.act('buy', [a.id, 'pet:dog'], T0) && !r.act('buy', [a.id, 'pet:fox'], T0));
  const old = new Game(JSON.parse(JSON.stringify(r)), sec(5)); check('an old save with a goat following someone keeps it', old.goats[0].with === a.id && old.goats[0].tame && companionsOf(old, a.id).length === 3);
  { const t = new Game(null, T0), b = t.addHero('Bea'); t.gold = 1_000_000; t.built.pets = true; b.level = 12; t.act('buy', [b.id, 'pet:cat'], T0); t.act('buy', [b.id, 'pet:dog'], T0); t.act('buy', [b.id, 'pet:fox'], T0); t.goats[2].fed = 100; t.goats[2].tame = true;
    check('a goat cannot be sent to follow someone who has three companions', !t.act('goatwith', [3, b.id], T0) && t.goats[2].with === null); t.act('petwith', ['p3', 0], T0); check('but can when there is room', t.act('goatwith', [3, b.id], T0) && t.goats[2].with === b.id); }
  { const json = JSON.parse(JSON.stringify(new Game(null, T0))); delete json.pets; delete json.nextPet; const u = new Game(json, T0); check('a save from before pets loads, with none', Array.isArray(u.pets) && u.pets.length === 0 && u.nextPet === 1); }
  // in a run
  const w = new Game(null, T0), x = w.addHero('Wyn'); x.kit = { ...STRONG }; x.level = 4; w.gold = 100000; w.built.pets = true; w.act('buy', [x.id, 'pet:dog'], T0); w.act('buy', [x.id, 'pet:snake'], T0); w.act('buy', [x.id, 'pet:spider'], T0);
  const g1 = w.gold, rec = w.send(x.id, 1, T0), P1 = Game.play(rec, 900).run, P2 = Game.play(rec, 900).run, alone = new DungeonRun(getLevel(1), rec.hero, rec.seed, {});
  check('they go down with them, are written into the run, and the dungeon is no harder', rec.goats.length === 3 && rec.goats.every((p) => PETS[p.kind]) && P1.many === 1 && alone.many === P1.many);
  check('and they eat: each costs its upkeep for the run', g1 - w.gold === PETS.dog.keep + PETS.snake.keep + PETS.spider.keep, `${g1 - w.gold} gold`);
  check('they fight, and the run replays identically', P1.finished && P1.result.goats.reduce((n, p) => n + p.hits, 0) > 0 && JSON.stringify(P1.result) === JSON.stringify(P2.result), P1.result.goats.map((p) => `${p.kind} ${p.hits}`).join(', '));
  const at = w.lastSeen + 1000; w.finish(rec, { ...P1.result, kind: 'won', goats: [{ id: 'p1', name: 'x', kind: 'dog', out: true, hits: 2, health: 0 }, { id: 'p2', name: 'y', kind: 'snake', out: false, hits: 5, health: 0.7 }, { id: 'p3', name: 'z', kind: 'spider', out: false, hits: 5, health: 1 }] }, at);
  const dog = w.pets[0], snake = w.pets[1];
  check('a pet that is beaten does not die: it goes home hurt, and is kept', w.pets.length === 3 && dog.health > 0 && dog.health < 0.2 && dog.with === x.id);
  check('another comes home as hurt as it was, and every one earns experience', Math.abs(snake.health - 0.7) < 1e-9 && w.pets.every((p) => p.xp >= 1) && w.pets[0].xp === PET_XP.win, `xp ${w.pets.map((p) => p.xp)}`);
  x.health = 1; x.morale = 80; x.haul = null; x.doing = null; x.runId = null; w.runs = []; const gold2 = w.gold, r2 = w.send(x.id, 1, at + 61000);
  check('a hurt pet stays at home, and eats nothing', r2 && r2.goats.length === 2 && !r2.goats.some((p) => p.kind === 'dog') && gold2 - w.gold === PETS.snake.keep + PETS.spider.keep);
  w.runs = []; x.runId = null; w.advance(at + 61000 + 12 * 60000); check('resting makes it well again', dog.health === 1, `${dog.health}`);
  { x.health = 1; x.morale = 80; x.haul = null; x.doing = null; w.runs = []; x.runId = null; w.gold = PETS.dog.keep + 5; const r3 = w.send(x.id, 1, at + 20 * 60000); check('a pet that cannot be fed stays at home', r3 && r3.goats && r3.goats.length === 1 && r3.goats[0].kind === 'dog' && w.gold === 5, `${(r3.goats || []).map((p) => p.kind)}`); }
  { const y = new Game(null, T0), z = y.addHero('Zed'); y.gold = 1_000_000; y.built.pets = true; z.level = 12; y.act('buy', [z.id, 'pet:cat'], T0); y.act('buy', [z.id, 'pet:wolf'], T0); y.act('buy', [z.id, 'pet:owl'], T0); y.addHero('Other');
    check('letting an adventurer go sends their pets to the pens', y.act('dismiss', [z.id], T0) && y.pets.length === 3 && y.pets.every((p) => p.with === null)); }
  // balance: pets help, but three of them are not three adventurers
  const mine = { name: 'A', level: 5, kit: { atk: 2, hp: 2, def: 2 }, slots: 12, weapons: ['sword'], potions: 2 };
  const rate = (opts) => { let won = 0; for (let s = 1; s <= 24; s++) { const run = new DungeonRun(getLevel(8), structuredClone(mine), s * 17, opts); let t = 0; while (!run.finished && t++ < 30 * 3600) run.tick(); if (run.result && run.result.kind === 'won') won++; } return won; };
  const one = rate({ goats: [{ id: 'p9', name: 'c', coat: 'pet_cat', kind: 'cat', health: 1, xp: 0 }] }), none = rate({}), three = rate({ goats: ['bear', 'drake', 'griffin'].map((kind, i) => ({ id: 'p' + i, name: kind, coat: 'pet_' + kind, kind, health: 1, xp: 0 })) }), mate = rate({ mates: [{ name: 'M', level: 5, look: 2, weapons: ['sword'], health: 1 }] });
  check('three strong pets help a lone hero, and one cat helps less than three strong ones (the win-rate table is tools/pets-balance.mjs)', three > none && one <= three, `won of 24: none ${none}, one cat ${one}, three pets ${three}, one more adventurer ${mate}`);
  const every = PET_KINDS; let ended = 0;
  for (const kind of every) { const run = new DungeonRun(getLevel(2), { name: 'A', level: 6, kit: { ...STRONG }, slots: 12 }, 5, { goats: [{ id: 'p1', name: kind, coat: 'pet_' + kind, kind, health: 1, xp: 0 }] }); let t = 0; while (!run.finished && t++ < 30 * 3600) run.tick(); if (run.finished) ended++; }
  check('a run with each kind of pet comes to an end', ended === every.length, `${ended} of ${every.length}`);
}

// ── a visit to a settled dungeon ──
{
  const make = () => { const g = new Game(null, T0), h = g.addHero('Vee'); g.pop = { ...(g.pop || {}), 1: { n: 0, at: T0, settled: true, once: true } }; h.moraleAt = T0; h.health = 0.3; h.morale = 50; h.doing = null; return [g, h]; };
  const [g, h] = make(); g.heroes[0].doing = null;
  check('nobody can visit a dungeon that still has monsters', !g.act('visit', [h.id, 2], T0) && !h.doing);
  check('an adventurer can visit a settled dungeon', g.act('visit', [h.id, 1], T0) && h.doing.what === 'visit' && h.doing.where === 1);
  const [b, n] = make(); b.bed(n, T0, 90, 'treat', null); b.settle(n, T0 + 30000); g.settle(h, T0 + 30000);
  check('health comes back faster on a visit than in bed', h.health > n.health && n.health > 0.3, `${h.health.toFixed(2)} against ${n.health.toFixed(2)} after half a minute`);
  g.settle(h, T0 + 299000); check('and morale goes up a little', h.morale > 58 && h.morale < 66 && h.doing, h.morale.toFixed(1));
  const kept = new Game(JSON.parse(JSON.stringify(g)), T0 + 299000), k = kept.heroes.find((q) => q.id === h.id); check('a visit is kept in the save', k.doing && k.doing.what === 'visit' && k.doing.where === 1);
  g.settle(h, T0 + 301000); check('a visit ends by itself', !h.doing || h.doing.what !== 'visit');
  { const [v, w] = make(); v.act('visit', [w.id, 1], T0); check('they can be sent home early', v.act('visithome', [w.id], T0 + 5000) && !w.doing); }
  { const [v, w] = make(); w.health = 1; w.morale = 80; v.act('visit', [w.id, 1], T0); check('or straight out to a dungeon', v.canSend(w, 2, T0 + 1000).ok && !!v.send(w.id, 2, T0 + 1000) && !w.doing && !v.act('visit', [w.id, 1], T0 + 2000)); }
  { const [v, w] = make(); v.act('visit', [w.id, 1], T0); v.pop[1] = { n: 10, at: T0, settled: false, once: true }; v.settle(w, T0 + 5000); check('everybody leaves if the monsters come back', !w.doing || w.doing.what !== 'visit'); }
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
