// Checks the game outside a run, with no windows: hiring, sending, nudges, runs finishing while
// away, and carrying over a save from the first build.   node tools/game-test.mjs
import { Game, HIRE_COST, AWAY_CAP } from '../src/game/state.js';

let failed = 0;
const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}${detail ? '  (' + detail + ')' : ''}`); };
const T0 = 1_800_000_000_000, sec = (n) => T0 + n * 1000;

// a first adventurer goes out and comes back
let g = new Game(null, T0);
const wren = g.addHero('Wren');
const r1 = g.send(wren.id, 1, T0);
check('send starts a run', !!r1 && wren.runId === r1.id);
check('cannot send someone who is out', g.send(wren.id, 1, T0) === null);
check('nothing finished after 30 s', g.advance(sec(30)).length === 0 && g.runs[0].status.t > 29);
const done = g.advance(sec(200));
check('run finished by 200 s', done.length === 1 && done[0].kind === 'won', JSON.stringify(done[0]));
check('other dungeons open after the first', g.canSend(wren, 3, sec(201)).ok && !new Game(null, T0).canSend({ runId: null, restUntil: 0 }, 3, T0).ok);
check('rewards arrived', g.gold >= 100 && g.fame > 0 && g.clears[1].count === 1 && wren.runId === null, `gold ${g.gold} fame ${g.fame} last ${g.clears[1].lastTime}s`);
check('level 1 for a while', wren.level === 1 && wren.xp > 5 && wren.xp < 60, `xp ${wren.xp}`);

// hiring
check('can hire with enough gold', g.canHire().ok);
const before = g.gold, second = g.hire(sec(210), g.offers[1].id);
check('three posters are up', g.offers.length === 3 && new Set(g.offers.map((o) => o.voice)).size === 3, g.offers.map((o) => `${o.name} ${o.cost}g ${o.voice}`).join(', '));
check('hire costs gold and adds someone new', !!second && g.gold < before && g.gold >= before - 110 && second.name !== 'Wren' && second.look !== 1 && g.offers.length === 3, second && `${second.name}, look ${second.look}, ${second.traits}`);
check('tavern is full at two', !g.canHire().ok, g.canHire().why);

// two out at once, one of them nudged; the same record always plays out the same way
const a = g.send(wren.id, 1, sec(300)), b = g.send(second.id, 1, sec(305));
g.advance(sec(320));
check('nudge is recorded', g.nudge(a.id, Math.round(24 * 30), 'secret') && a.nudges.length === 1);
const once = Game.play(a, 400).run.result, twice = Game.play(a, 400).run.result;
check('a run replays identically', JSON.stringify(once) === JSON.stringify(twice) && once.nudgesUsed === 1, `secret ${once.secret}, grade ${once.letter}`);
check('repeat runs teach less', once.loot.xp < 15, `xp ${once.loot.xp}`);
const both = g.advance(sec(600));
check('both came home', both.length === 2 && g.runs.length === 0, both.map((d) => `${d.heroName} ${d.letter}`).join(', '));

// closing the game: saved, reopened much later
g.send(wren.id, 1, sec(700));
const saved = JSON.parse(JSON.stringify(g));
const later = new Game(saved, sec(700 + 3600));
check('a run finishes while the game is closed', later.advance(sec(700 + 3600)).length === 1 && later.runs.length === 0);
g.send(second.id, 1, sec(800)); g.advance(sec(801));
const longGone = new Game(JSON.parse(JSON.stringify(g)), sec(801 + AWAY_CAP + 5000));
check('time away is capped', Math.abs((sec(801 + AWAY_CAP + 5000) - longGone.runs[0].startedAt) / 1000 - (AWAY_CAP + 1)) < 2);

// a save from the first build
const old = new Game({ name: 'Pip', level: 2, xp: 37, gold: 225, gems: 1, materials: { glowcap: 6 }, runs: 2, clears: { 1: { letter: 'A', total: 86, time: 69 } }, nudges: false }, T0);
check('old save carries over', old.heroes.length === 1 && old.heroes[0].name === 'Pip' && old.gold === 225 && old.clears[1].count === 1 && old.settings.nudges === false);

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
