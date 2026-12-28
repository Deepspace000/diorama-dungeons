// Builds dialogue-editor.html: every line in the game, to change, take out or add to, in one file that the game can load.
//   node tools/make-editor.mjs
import fs from 'node:fs';
import { BOOKS as B, longest } from '../src/game/script.js';
import OWN from '../src/game/ownscript.js';
import { ACTIVITIES } from '../src/game/buildings.js';
import { POSTER_STYLE } from '../src/game/posters.js';
import { PLACES_HIDDEN } from '../src/game/quests.js';
import { DUNGEONS } from '../src/levels.js';
import { MOMENTS, THINGS } from './moments.mjs';
import { letters } from './letters.mjs';

const cap = (s) => s[0].toUpperCase() + s.slice(1), people = [];
const person = (group, who, note, color) => { const p = { group, who, note, color, parts: [] }; people.push(p); return p; };
const part = (p, at, when, about, v) => p.parts.push({ at, when, about: about || '', max: longest(at), ...(typeof v === 'string' ? { one: 1, lines: [v] } : { lines: v }) });
// Every moment, with the lines there are. all: a personality or a people also gets the moments they have nothing for yet.
function run(p, at, set, all) {
  for (const [k, when] of Object.entries(MOMENTS)) {
    const v = set[k], shape = v || (all && B.barks[k]);
    if (!shape) continue;
    if (Array.isArray(shape)) { part(p, `${at}/${k}`, when, '', v || []); continue; }
    for (const a of new Set([...Object.keys(v || {}), ...(all ? Object.keys(B.barks[k] || {}) : [])])) part(p, `${at}/${k}/${a}`, when, THINGS[a] || a, (v || {})[a] || []);
  }
}

for (const v of Object.keys(B.voice)) {
  const p = person('Personalities', cap(v), v === 'quiet' ? 'A quiet one uses only these lines wherever there are any, so one line alone will be heard often.' : 'On top of the lines for any adventurer. Their own come up about two and a half times as often.', POSTER_STYLE[v].rays[0]);
  run(p, 'voice/' + v, B.voice[v], true);
  B.poster[v].forEach((q, i) => { part(p, `poster/${v}/${i}/head`, `Hiring poster ${i + 1}`, 'heading', q.head); part(p, `poster/${v}/${i}/body`, `Hiring poster ${i + 1}`, 'words', q.body); });
  part(p, 'manner/' + v, 'Report card: how they talk', 'ends the sentence "Bram muddled through, ..."', B.manner[v]);
}

const any = person('Everyone', 'Any adventurer', 'Everybody can say these, whatever their personality, except that a quiet one keeps to their own lines wherever they have some.', '#ffab45');
run(any, 'barks', B.barks);
for (const [w, n] of [['slash', 'blades'], ['bash', 'clubs'], ['stab', 'spears']]) for (const k of ['fits', 'lacks']) part(any, `weak/${w}/${k}`, MOMENTS[k], n, B.weak[w][k]);
part(any, 'town/talk', 'In town: sitting about', '', B.town.talk);
for (const [k, n] of [['won', 'after a win'], ['failed', 'after being beaten'], ['retreat', 'after being called back']]) part(any, 'home/' + k, 'In town: home again', n, B.home[k]);
part(any, 'say/empty', 'In town: home again', 'with nothing for the pot', B.say.empty);
for (const [k, l] of Object.entries(B.place)) part(any, 'place/' + k, 'In town: out for a walk', (PLACES_HIDDEN[k] || { name: 'the ' + k }).name, l);
const ABOUT = { hello: 'arriving', going: 'on the way to what you pointed at', far: 'cannot get to it', poked: 'when you click them', bye: 'about to go home', nothing: 'nothing much', villager: 'a villager', worker: 'a painter, dweller or designer', stonework: 'pillars, altars and bridges' }, WHOSE = { villager: 'any villager', bakery: 'the baker', hats: 'the hat seller', lamps: 'the lamp seller', greens: 'the greengrocer', curios: 'the curio seller' };
for (const [k, l] of Object.entries(B.visit)) part(any, 'visit/' + k, 'Visiting a settled dungeon', ABOUT[k] || k, l);
for (const [k, l] of Object.entries(B.visitvoice)) part(any, 'visitvoice/' + k, 'Visiting a settled dungeon', `only a ${k} one`, l);
{ const p = person('Townsfolk', 'People in settled dungeons', 'What they answer when an adventurer stops to talk.', '#9fd08a'); for (const [k, l] of Object.entries(B.dungeonfolk)) part(p, 'dungeonfolk/' + k, 'Talking to a visitor', WHOSE[k] || `a ${k}`, l); }
for (const [k, n] of [['feed', 'a meal'], ['treat', 'time off'], ['reward', 'gold']]) part(any, 'thanks/' + k, 'In town: being given something', n, B.thanks[k]);

for (const [k, n, note] of [['orc', 'Orc', 'Only for orcs. Short, with the small words left out. {me} becomes their name.'], ['goblin', 'Goblin', 'Only for goblins. Short and clipped. {me} becomes their name.'], ['undead', 'Restless dead', 'Only for the restless dead. Very fancy.']]) {
  const p = person('Peoples', n, note, '#7fae5a');
  run(p, 'kin/' + k, B.kin[k], true);
  part(p, 'folk/' + k, 'Report card: how they are', 'ends the sentence', B.folk[k]);
}
part(person('Peoples', 'Skeleton', "Skeletons say everybody else's lines backwards, so only their report card is here.", '#d9d6cc'), 'folk/skeleton', 'Report card: how they are', 'ends the sentence', B.folk.skeleton);

for (const [id, G] of Object.entries(B.giver)) {
  const p = person('Townsfolk', G.name, '', '#c9b8ff');
  for (const [q, Q] of Object.entries(B.quest)) if (Q.by === id) { part(p, `quest/${q}/ask`, `Quest: ${Q.title}`, `asking, ${DUNGEONS[Q.level].name}`, Q.ask); part(p, `quest/${q}/thanks`, `Quest: ${Q.title}`, 'thanks', Q.thanks); }
  part(p, `giver/${id}/none`, 'Nothing to ask', '', G.none);
}
for (const [id, S] of Object.entries(B.shop)) {
  const p = person('Shopkeepers', id === 'tavern' ? 'Innkeeper' : S.name, '', '#e0a860');
  part(p, `shop/${id}/hello`, 'Opening the shop', '', S.hello); part(p, `shop/${id}/sold`, 'After a sale', '', S.sold);
}
const hints = person('The game', 'Hints', 'Told to a new player, unless hints are turned off in Settings.', '#eadfc4');
part(hints, 'say/first', 'Before the very first run', '', B.say.first); part(hints, 'say/second', 'A little way into the first run', '', B.say.second);
const treats = person('The game', 'Treats', 'What happened on a treat, told when you give it. {name} becomes whoever it is for.', '#e8a82a');
for (const [k, l] of Object.entries(B.tale)) part(treats, 'tale/' + k, ACTIVITIES[k].name, '', l);
const card = person('The game', 'Report card', 'A report is put together from two parts, such as: Bram muddled through, but jumped at every shadow.', '#a8322a');
for (const [k, n] of [['top', 'grade S or A'], ['good', 'grade B'], ['fair', 'grade C or lower'], ['failed', 'beaten'], ['retreat', 'called back']]) part(card, 'went/' + k, 'How it went', n, B.went[k]);
for (const k of Object.keys(B.style)) part(card, 'style/' + k, 'How they work', k, B.style[k]);

const json = (v) => JSON.stringify(v).replaceAll('<', '\\u003c');
const page = fs.readFileSync(new URL('./editor-page.html', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
  .replace('"GAME"', () => json({ letters: letters.join(''), people })).replace('"MINE"', () => json(OWN || { edits: [], adds: [] }));
fs.writeFileSync(new URL('../dialogue-editor.html', import.meta.url), page);
console.log(`dialogue-editor.html: ${people.length} speakers, ${people.reduce((a, p) => a + p.parts.reduce((b, q) => b + q.lines.length, 0), 0)} lines, ${Math.round(page.length / 1024)} KB`);
