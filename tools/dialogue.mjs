// Everything anybody says in the game, and who says it, as one list of records: { who, group, when, about, text }.
//   node tools/dialogue.mjs [file.json]      without a file, only the count for each speaker
import fs from 'node:fs';
import { BARKS, VOICE_LINES, KIN_LINES, WEAKNESS_LINES, tongue, slur } from '../src/sim/barks.js';
import { GIVERS, QUESTS, PLACES_HIDDEN } from '../src/game/quests.js';
import { PITCHES } from '../src/game/posters.js';
import { SHOPS } from '../src/game/buildings.js';
import { WENT, STYLE, VOICE, KIN } from '../src/game/conduct.js';
import { VISIT_TALK, VISIT_VOICE, VILLAGER_TALK } from '../src/game/visittalk.js';
import { TAVERN_TALK, HOME_AGAIN, AT_PLACE, THANKS, SAYINGS } from '../src/game/talk.js';
import { DUNGEONS } from '../src/levels.js';
import { MOMENTS, THINGS } from './moments.mjs';
const cap = (s) => s[0].toUpperCase() + s.slice(1), out = [], add = (group, who, when, about, texts) => { for (const text of [texts].flat()) out.push({ group, who, when, about: about || '', text }); };
function dungeon(group, who, set) {
  for (const k of Object.keys(set)) if (!MOMENTS[k]) throw new Error(`no description of the moment "${k}"`);
  for (const [k, when] of Object.entries(MOMENTS)) { const v = set[k]; if (!v) continue; if (Array.isArray(v)) add(group, who, when, '', v); else for (const [a, list] of Object.entries(v)) { if (!THINGS[a]) throw new Error(`no name for "${a}"`); add(group, who, when, THINGS[a], list); } }
}
const hints = { fits: {}, lacks: {} }; for (const [w, h] of Object.entries(WEAKNESS_LINES)) { hints.fits[w] = h.fits; hints.lacks[w] = h.lacks; }
dungeon('Adventurers', 'Any adventurer', { ...BARKS, ...hints });
const town = (when, about, texts) => add('Adventurers', 'Any adventurer', when, about, texts);
town('In town: sitting about', '', TAVERN_TALK); town('In town: home after a win', '', HOME_AGAIN.won); town('In town: home after being beaten', '', HOME_AGAIN.failed); town('In town: home after being called back', '', HOME_AGAIN.retreat); town('In town: home with nothing', '', SAYINGS.empty);
for (const [p, list] of Object.entries(AT_PLACE)) town('In town: out for a walk', (PLACES_HIDDEN[p] || { name: { armourer: 'the armourer', trader: 'the trader', smith: 'the blacksmith', mine: 'the boarded-up mine' }[p] || `the ${p}` }).name, list);
for (const [k, l] of Object.entries(VISIT_TALK)) town('Visiting a settled dungeon', k, l); for (const [k, l] of Object.entries(VISIT_VOICE)) add('Personalities', cap(k), 'Visiting a settled dungeon', '', l); for (const [k, l] of Object.entries(VILLAGER_TALK)) add('Townsfolk', 'People in settled dungeons', 'Talking to a visitor', k, l);
town('In town: given a meal', '', THANKS.feed); town('In town: given time off', '', THANKS.treat); town('In town: given gold', '', THANKS.reward);
for (const [v, set] of Object.entries(VOICE_LINES)) { dungeon('Personalities', cap(v), set); for (const p of PITCHES[v] || []) add('Personalities', cap(v), 'On their hiring poster', '', `${p.head} ${p.body}`); }
for (const [k, set] of Object.entries(KIN_LINES)) dungeon('Peoples', { undead: 'Restless dead', orc: 'Orc', goblin: 'Goblin' }[k], JSON.parse(JSON.stringify(set).replaceAll('{me}', { orc: 'Thokk', goblin: 'Snik' }[k] || 'Me')));      // they use their own names; these stand in for them
// the peoples also say everybody else's lines in their own way; a few are shown
const SHOWN = [BARKS.start[0], BARKS.start[4], BARKS.see.slime[2], BARKS.hurt[0], BARKS.lowHealth[0], BARKS.treasure[0], BARKS.rest[1], TAVERN_TALK[0], TAVERN_TALK[4]];
for (const [k, who] of [['undead', 'Restless dead'], ['orc', 'Orc'], ['goblin', 'Goblin'], ['skeleton', 'Skeleton']]) for (const t of SHOWN) add('Peoples', who, "Saying everybody else's lines in their own way (examples)", t, tongue(k, t, k === 'goblin' ? 'Snik' : 'Me'));
for (const t of SHOWN) add('Adventurers', 'Any adventurer', 'After a drink (examples)', t, slur(t));
for (const [id, G] of Object.entries(GIVERS)) { for (const q of Object.values(QUESTS)) if (q.by === id) { add('Townsfolk', G.name, `Asking: ${q.title}`, DUNGEONS[q.level].name, q.ask); add('Townsfolk', G.name, `Thanks: ${q.title}`, '', q.thanks); } add('Townsfolk', G.name, 'Nothing to ask', '', G.none); add('Townsfolk', G.name, 'When a quest is done', '', 'You have done it!'); }
for (const S of Object.values(SHOPS)) { add('Shopkeepers', S.name === "Innkeeper's shelf" ? 'Innkeeper' : S.name, 'Opening the shop', '', S.hello); add('Shopkeepers', S.name === "Innkeeper's shelf" ? 'Innkeeper' : S.name, 'After a sale', '', S.sold); }
add('The game itself', 'Hints', 'Before the very first run', '', SAYINGS.first); add('The game itself', 'Hints', 'A little way into the first run', '', SAYINGS.second);
const card = (when, set) => { for (const [k, list] of Object.entries(set)) add('The game itself', 'Report card', when, k, list.map((t) => `... ${t}`)); };
card('How it went', Object.fromEntries(Object.entries(WENT).map(([k, v]) => [{ top: 'grade S or A', good: 'grade B', fair: 'grade C or lower', failed: 'beaten', retreat: 'called back' }[k], v]))); card('How they work', STYLE); card('How they talk', VOICE); card('What they are', Object.fromEntries(Object.entries(KIN).map(([k, v]) => [{ undead: 'restless dead' }[k] || k, v])));
const n = {}; for (const r of out) n[r.who] = (n[r.who] || 0) + 1;
if (process.argv[2]) fs.writeFileSync(process.argv[2], '[\n' + out.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(`${out.length} lines. ` + Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', '));
