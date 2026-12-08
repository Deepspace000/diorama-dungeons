// Everything anybody says in the game, and who says it, as one list of records: { who, group, when, about, text }.
//   node tools/dialogue.mjs [file.json]      without a file, only the count for each speaker
import fs from 'node:fs';
import { BARKS, VOICE_LINES, KIN_LINES, WEAKNESS_LINES, tongue, slur } from '../src/sim/barks.js';
import { GIVERS, QUESTS, PLACES_HIDDEN } from '../src/game/quests.js';
import { PITCHES } from '../src/game/posters.js';
import { SHOPS } from '../src/game/buildings.js';
import { WENT, STYLE, VOICE, KIN } from '../src/game/conduct.js';
import { TAVERN_TALK, HOME_AGAIN, EMPTY_HANDED, AT_PLACE, THANKS, FIRST_HINT, SECOND_HINT } from '../src/game/talk.js';
import { DUNGEONS } from '../src/levels.js';
const MOMENTS = {                                     // in the order they come up on a run
  start: 'Climbing down on a first visit', startAgain: 'Climbing down on a later visit', together: 'Setting out with others', questStart: 'Setting out with a quest to do', formLow: 'Having an off day', formHigh: 'Having a good day', arrive: 'Stepping off the first ladder', place: 'First look at a Painted Hills dungeon',
  idle: 'Walking along', idleHills: 'Walking along in the Painted Hills', muse: 'Daydreaming', see: 'Meeting a creature for the first time', unknown: 'Not knowing its weakness', fits: 'Knowing its weakness and carrying the right weapon', lacks: 'Knowing its weakness without the right weapon', seeAgain: 'Meeting another of the same', think: 'Thinking before a fight',
  equip: 'Changing weapon', tryOther: 'Trying another weapon', learned: 'Learning a weakness', weakHit: 'Hitting its weak spot', crit: 'Landing a very good hit', blocked: 'Hitting a closed shell', drunkMiss: 'Missing while drunk', dodge: 'Dodging', duck: 'Ducking a shot', hurt: 'Being hit', slammed: 'Being hit by something heavy', web: 'Caught in a web', webCut: 'Cutting through a web', spores: 'Breathing spores', lowHealth: 'Nearly beaten', potion: 'Drinking a healing draught', kill: 'Beating a creature', cleanFight: 'Winning without a scratch',
  bossSplit: 'The boss splits', bossHalf: 'The boss is at half health', trapSee: 'Seeing a trap', trapDodge: 'Getting past a trap', trapHit: 'Caught by a trap', jump: 'Jumping a gap', jumpMiss: 'Missing the jump', splash: 'Falling in water', hole: 'Going down a hole', drop: 'Looking over a drop', stairs: 'Finding stairs', deeper: 'Going down to the next floor', drink: 'Drinking from a spring', springSkip: 'Passing a spring', rest: 'Resting at a fire', gather: 'Picking something up', cocoon: 'Opening a cocoon',
  secretNotice: 'Noticing a hidden room', secretNudge: 'Being pointed to a hidden room', secretOpen: 'Breaking into a hidden room', secretLoot: 'Emptying a hidden room', packFull: 'The pack is full', noRoom: 'Leaving something behind', tipped: 'Tipping things out to make room', questFind: 'Finding a quest item', questRescue: 'Rescuing somebody', questHunt: 'Beating a quest creature', levelUp: 'Gaining a level', treasure: 'Opening the treasure', questWon: 'A quest is done',
  mateOut: 'A companion drops out', noReach: 'Asked to go back when there is no way', tooHard: 'The dungeon is too hard', retreat: 'Called back', rise: 'Saved by the feather', fall: 'Being beaten',
};
const THINGS = { any: 'any', slime: 'slime', slimelet: 'small slime', bat: 'bat', spider: 'spider', beetle: 'beetle', sporeling: 'sporeling', wasp: 'wasp', frog: 'frog', crab: 'crab', mimic: 'mimic', salamander: 'salamander', wisp: 'wisp', golem: 'golem', boss: 'slime boss', bossBeetle: 'Old Ironshell', bossBat: 'The Dusk Mother', bossSpider: 'The Broodweaver', bossSpore: 'The Bloom', bossWasp: 'The Rose Queen', bossFrog: 'Old Gulper', bossCrab: 'The Cistern King', bossSalamander: 'The Kilnmother', bossWisp: 'The Pale Lamp', bossGolem: 'The Keep Warden',
  sword: 'sword', club: 'club', spear: 'spear', rose: 'Rosestone Cellars', peach: 'Peachstone Steps', cistern: 'Turquoise Cistern', kiln: 'Orange Kilns', lilac: 'Lilac Vaults', citrine: 'Citrine Keep', spikes: 'spikes', flame: 'flame jet', blade: 'blade', rock: 'falling rock', dart: 'dart', embers: 'ember pit', slash: 'weak to blades', bash: 'weak to blunt weapons', stab: 'weak to points' };
const cap = (s) => s[0].toUpperCase() + s.slice(1), out = [], add = (group, who, when, about, texts) => { for (const text of [texts].flat()) out.push({ group, who, when, about: about || '', text }); };
function dungeon(group, who, set) {
  for (const k of Object.keys(set)) if (!MOMENTS[k]) throw new Error(`no description of the moment "${k}"`);
  for (const [k, when] of Object.entries(MOMENTS)) { const v = set[k]; if (!v) continue; if (Array.isArray(v)) add(group, who, when, '', v); else for (const [a, list] of Object.entries(v)) { if (!THINGS[a]) throw new Error(`no name for "${a}"`); add(group, who, when, THINGS[a], list); } }
}
const hints = { fits: {}, lacks: {} }; for (const [w, h] of Object.entries(WEAKNESS_LINES)) { hints.fits[w] = h.fits; hints.lacks[w] = h.lacks; }
dungeon('Adventurers', 'Any adventurer', { ...BARKS, ...hints });
const town = (when, about, texts) => add('Adventurers', 'Any adventurer', when, about, texts);
town('In town: sitting about', '', TAVERN_TALK); town('In town: home after a win', '', HOME_AGAIN.won); town('In town: home after being beaten', '', HOME_AGAIN.failed); town('In town: home after being called back', '', HOME_AGAIN.retreat); town('In town: home with nothing', '', EMPTY_HANDED);
for (const [p, list] of Object.entries(AT_PLACE)) town('In town: out for a walk', (PLACES_HIDDEN[p] || { name: { armourer: 'the armourer', trader: 'the trader', smith: 'the blacksmith', mine: 'the boarded-up mine' }[p] || `the ${p}` }).name, list);
town('In town: given a meal', '', THANKS.feed); town('In town: given time off', '', THANKS.treat); town('In town: given gold', '', THANKS.reward);
for (const [v, set] of Object.entries(VOICE_LINES)) { dungeon('Personalities', cap(v), set); for (const p of PITCHES[v] || []) add('Personalities', cap(v), 'On their hiring poster', '', `${p.head} ${p.body}`); }
for (const [k, set] of Object.entries(KIN_LINES)) dungeon('Peoples', { undead: 'Restless dead', orc: 'Orc', goblin: 'Goblin' }[k], JSON.parse(JSON.stringify(set).replaceAll('{me}', { orc: 'Thokk', goblin: 'Snik' }[k] || 'Me')));      // they use their own names; these stand in for them
// the peoples also say everybody else's lines in their own way; a few are shown
const SHOWN = [BARKS.start[0], BARKS.start[4], BARKS.see.slime[2], BARKS.hurt[0], BARKS.lowHealth[0], BARKS.treasure[0], BARKS.rest[1], TAVERN_TALK[0], TAVERN_TALK[4]];
for (const [k, who] of [['undead', 'Restless dead'], ['orc', 'Orc'], ['goblin', 'Goblin'], ['skeleton', 'Skeleton']]) for (const t of SHOWN) add('Peoples', who, "Saying everybody else's lines in their own way (examples)", t, tongue(k, t, k === 'goblin' ? 'Snik' : 'Me'));
for (const t of SHOWN) add('Adventurers', 'Any adventurer', 'After a drink (examples)', t, slur(t));
for (const [id, G] of Object.entries(GIVERS)) { for (const q of Object.values(QUESTS)) if (q.by === id) { add('Townsfolk', G.name, `Asking: ${q.title}`, DUNGEONS[q.level].name, q.ask); add('Townsfolk', G.name, `Thanks: ${q.title}`, '', q.thanks); } add('Townsfolk', G.name, 'Nothing to ask', '', G.none); add('Townsfolk', G.name, 'When a quest is done', '', 'You have done it!'); }
for (const S of Object.values(SHOPS)) { add('Shopkeepers', S.name === "Innkeeper's shelf" ? 'Innkeeper' : S.name, 'Opening the shop', '', S.hello); add('Shopkeepers', S.name === "Innkeeper's shelf" ? 'Innkeeper' : S.name, 'After a sale', '', S.sold); }
add('The game itself', 'Hints', 'Before the very first run', '', FIRST_HINT); add('The game itself', 'Hints', 'A little way into the first run', '', SECOND_HINT);
const card = (when, set) => { for (const [k, list] of Object.entries(set)) add('The game itself', 'Report card', when, k, list.map((t) => `... ${t}`)); };
card('How it went', Object.fromEntries(Object.entries(WENT).map(([k, v]) => [{ top: 'grade S or A', good: 'grade B', fair: 'grade C or lower', failed: 'beaten', retreat: 'called back' }[k], v]))); card('How they work', STYLE); card('How they talk', VOICE); card('What they are', Object.fromEntries(Object.entries(KIN).map(([k, v]) => [{ undead: 'restless dead' }[k] || k, v])));
const n = {}; for (const r of out) n[r.who] = (n[r.who] || 0) + 1;
if (process.argv[2]) fs.writeFileSync(process.argv[2], '[\n' + out.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(`${out.length} lines. ` + Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', '));
