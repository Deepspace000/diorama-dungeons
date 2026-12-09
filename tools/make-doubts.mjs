// Builds dialogue-check.html: lines that may not make sense, each to be kept, changed or taken out.
//   node tools/make-doubts.mjs
// Every line is checked against the game's own, so a line that has been changed since is reported and left out.
import fs from 'node:fs';
import { BOOKS as B, useScript, longest } from '../src/game/script.js';
import { tongue } from '../src/sim/barks.js';
import { MOMENTS, THINGS } from './moments.mjs';
useScript(null);

// Faults in the game rather than in a line. Each is one decision.
const T = (kin, text, name) => [text, tongue(kin, text, name)];
const RULES = [
  { id: 'orcs', title: 'Orcs and goblins garble everybody else\'s lines',
    why: 'Orcs and goblins have lines of their own, and those are good. But they also borrow the ordinary lines, and the game strips out the small words. Often the meaning goes with them.',
    pairs: [T('orc', 'Too strong for me. Just saying.'), T('orc', 'The feather is gone, but I am not.'), T('orc', 'That was the other one I meant.'), T('orc', 'It wants a spear, and mine is at home.'), T('goblin', 'I needed this.', 'Pibble'), T('goblin', 'Told you I would be back.', 'Pibble')],
    fix: 'They use only their own lines wherever they have some, and I write new ones for the moments they have none.' },
  { id: 'dead', title: 'The restless dead swap in posh words that do not fit',
    why: 'The same happens to the restless dead. The game swaps plain words for grand ones without reading the sentence.',
    pairs: [T('undead', 'Good riddance.'), T('undead', 'Grounded for good.'), T('undead', 'No need. Save it for later.'), T('undead', 'Somebody will want these.'), T('undead', 'My boots are wet. Again.'), T('undead', 'No good. Something different.')],
    fix: 'The same: only their own lines wherever they have some, with new ones for the gaps.' },
  { id: 'town', title: 'People in town talk as if they were in a dungeon',
    why: 'When somebody sits about in town, the game often uses the lines meant for walking through a dungeon.',
    list: ['Nice cave. Needs a window.', 'Twelve rocks so far. All of them rocks.', 'Somebody died down here. Probably several.', 'Who leaves a cave this untidy?', 'Ninety steps since the ladder. Ninety-one.', 'I think the cave likes me.', 'The mushrooms glow. I do not.'],
    fix: 'Each personality gets a few lines of their own for the town, and the dungeon ones stay in the dungeon.' },
  { id: 'where', title: 'Lines about one dungeon turn up in others',
    why: 'These are said in any dungeon, even a dry brick castle with no mushrooms in it.',
    list: ['Mushrooms taller than me.', 'Look at them glow...', 'Once more into the hollow.', 'I wonder who lit these mushrooms.', 'The mushrooms glow. I do not.', 'Do slimes sleep? I hope so.'],
    fix: 'Lines about mushrooms, slimes and the hollow are only said where those are.' },
  { id: 'feather', title: 'The wrong person says they are back on their feet',
    why: 'When a feather saves somebody else in the party, the leader is the one who speaks.',
    list: ['I am up! I am up!', 'Back on my feet. Somehow.', 'I thought that was it! I really thought that was it!'],
    fix: 'The leader says something about their friend instead, such as "Up you get!"' },
];

// [where it lives, the line, why it may not make sense, what it could be ('' for: take it out)]
const GROUPS = [
  ['Said at the wrong moment, or not true', [
    ['barks/drop', 'Looks dangerous.', 'It sounds like looking over the edge, but it is said after landing.', 'That was as bad as it looked.'],
    ['barks/drop', 'Long way down.', 'The same: they have already landed.', 'That was a long way down.'],
    ['barks/drop', 'Knees, do not fail me now.', 'The same: they have already landed.', 'My knees felt that.'],
    ['voice/optimistic/see/bossGolem', 'Top floor! Last one! I can do this!', 'The floors of the keep go down, so this is the bottom one.', 'Bottom floor! Last one! I can do this!'],
    ['voice/depressed/see/bossGolem', 'Nine floors up, and this is what is waiting. Yes.', 'The floors go down, not up.', 'Nine floors down, and this is what is waiting. Yes.'],
    ['voice/scared/idleHills', 'I can see the bridge from up here. I miss the bridge.', 'They are indoors and underground.', 'I keep thinking about the bridge. I miss the bridge.'],
    ['voice/optimistic/kill/any', 'Well fought, little one.', 'Also said to bosses as big as a house.', 'Well fought, you.'],
    ['voice/optimistic/kill/any', 'We are making great time!', 'Often there is nobody else there.', 'I am making great time!'],
    ['voice/optimistic/fall', 'Good try... everyone...', 'Often there is nobody else there.', 'Good try... me...'],
    ['voice/dark/questStart', 'Another errand. They never ask for flowers.', 'The painter does ask for roses.', 'Another errand. It is never a nice one.'],
    ['voice/funny/see/wasp', 'A giant wasp. I had honey on toast this morning. I hope it does not know.', 'Wasps do not make honey. Bees do.', 'A giant wasp. And me with jam on my sleeve.'],
    ['barks/secretNotice', 'Why is there mortar down here?', 'In the Painted Hills every wall has mortar.', 'That mortar looks newer than the rest.'],
    ['barks/gather', 'Careful with the roots.', 'Half the time they are picking up crystals.', 'Careful. Do not break it.'],
    ['barks/noRoom', 'No space. Leave it growing.', 'Half the time it is a crystal.', 'No space. Leave it there.'],
    ['weak/bash/lacks', 'I am only scratching the shell.', 'Also said about spiders, golems and biting chests, which have no shell.', 'I am only scratching it.'],
    ['weak/stab/fits', 'Good thing I brought the spear.', 'They may be carrying a dagger or a rapier.', 'Good thing I brought something pointed.'],
    ['weak/stab/fits', 'Keep it on the end of the spear.', 'They may be carrying a dagger or a rapier.', 'One good poke should do it.'],
    ['barks/equip/club', 'Oak for this one.', 'It may be an iron mace or a war hammer.', 'A heavy one for this.'],
    ['giver/ivo/none', 'The stones are all here tonight.', 'Until his three quests are done, three stones are missing.', 'The stones are quiet tonight.'],
    ['poster/optimistic/1/head', 'BEST FRIENDS FOR HIRE!', 'Only one person is for hire.', 'BEST FRIEND FOR HIRE!'],
    ['voice/quiet/hurt', 'That\'s gotta hurt', 'You say this about somebody else, but they are the one who was hit.', 'That hurt more than I expected.'],
  ]],
  ['Report card sentences that do not join up', [
    ['went/top', 'that was impressive', 'It follows a name: "Bram that was impressive, and wasted no time about it."', 'was really impressive'],
    ['went/fair', 'well, kind of ok', '"Bram well, kind of ok, but rushed at everything."', 'did kind of ok'],
    ['went/failed', 'yeah, not so great', '"Bram yeah, not so great, but rushed at everything."', 'did not do so great'],
    ['went/failed', 'ba-bow!', '"Bram ba-bow!, but rushed at everything."', 'went ba-bow'],
    ['went/failed', 'tried, but um, failed', '"Bram tried, but um, failed, but rushed at everything." Two buts.', 'tried and, um, failed'],
    ['went/good', 'followed instructions mostly', 'It reads better the other way round.', 'mostly followed instructions'],
  ]],
  ['The meaning is hard to get', [
    ['barks/start', 'If I shout, pretend you heard nothing.', 'Why would they want that?', 'If I scream, it was the echo.'],
    ['barks/start', 'Here goes nothing. Or something.', 'The second half adds nothing.', 'Here goes nothing.'],
    ['barks/arrive', 'Not a soul. Good. Or bad.', 'Vague.', 'Not a soul. I hope that is good.'],
    ['barks/see/bat', 'Eyes on the ceiling.', 'Are there eyes up there, or should somebody look up?', 'There are eyes on the ceiling.'],
    ['barks/see/bossBat', 'The big one. The others wait on it.', '"Wait on" is an old way to say "serve".', 'The big one. The others do as it says.'],
    ['barks/see/bossBeetle', 'That shell could stop a ballista.', 'Not everybody knows what a ballista is.', 'That shell could stop a cannonball.'],
    ['barks/kill/any', 'No trouble at all. Some trouble.', 'The joke is too short to land.', 'No trouble at all. Well, some trouble.'],
    ['barks/kill/any', 'And stay there.', 'The saying is "stay down".', 'And stay down.'],
    ['barks/kill/frog', 'That is one hop too many.', 'It should be in the past.', 'That was one hop too many.'],
    ['barks/kill/spider', 'That is one thread cut.', 'What was cut?', 'One spider fewer.'],
    ['barks/crit', 'By the book.', 'Which book?', 'Just like I practised.'],
    ['barks/hurt', 'Hss. That bit.', 'It reads like "that piece".', 'Hss! It bit me!'],
    ['barks/slammed', 'Ugh. Is that everything?', 'Is that a taunt, or are they counting bones?', 'Ugh. Is that all you have?'],
    ['barks/stairs', 'Worn smooth. Old feet.', 'Whose feet?', 'Worn smooth by a lot of feet.'],
    ['barks/secretNudge', 'If you insist. It is your wall.', 'It is not the player\'s wall.', 'If you insist. I will hit the wall.'],
    ['barks/secretOpen', 'Ha! Through it goes.', 'They are the one going through.', 'Ha! Straight through!'],
    ['barks/levelUp', 'New tricks. Old me.', 'Half a saying.', 'An old dog with a new trick.'],
    ['barks/retreat', 'Discretion it is.', 'It needs the old saying about valour to make sense.', 'Better safe than sorry.'],
    ['barks/tipped', 'Out go the leftovers. Gold weighs the same.', 'The same as what?', 'Out go the mushrooms. Gold is worth more.'],
    ['barks/tipped', 'Coins over cuttings.', 'Cuttings?', 'Coins before plants.'],
    ['barks/tipped', 'That can stay. This cannot.', 'It is not clear which is which.', 'The gold comes with me. That stays here.'],
    ['barks/tipped', 'Shame to waste it. Still.', 'It stops halfway.', 'It is a shame to waste it, but gold is gold.'],
    ['barks/idle', 'Walk, fight, walk. A living.', 'Very clipped.', 'Walk, fight, walk. Well, it is a living.'],
    ['barks/idle', 'If I get lost, I was never here.', 'The two halves do not go together.', 'If I get lost, I am blaming the map.'],
    ['barks/idle', 'I keep thinking I hear footsteps. Mine.', 'The joke is too short to land.', 'I keep hearing footsteps. Oh. They are mine.'],
    ['barks/idle', 'My lantern likes it here.', 'Likes it how?', 'My lantern is burning nicely here.'],
    ['barks/mateOut', 'Wait at the mouth. We will fetch you.', 'The mouth of the cave is meant.', 'Wait at the entrance. We will fetch you.'],
    ['barks/mateOut', 'One short. Tighten up!', 'It sounds like a belt.', 'One of us is out. Stay close!'],
    ['barks/together', 'Nobody gets left behind. Much.', '"Much" does not fit.', 'Nobody gets left behind. Not for long, anyway.'],
    ['barks/equip/any', 'Better suited, this.', 'Yoda.', 'This one will work better.'],
    ['weak/stab/lacks', 'No point to stick it with.', '"No point" reads as "it is useless".', 'I have nothing pointed to stick it with.'],
    ['weak/stab/lacks', 'Hard to pin without a point.', 'Hard to follow.', 'This would be easier with a spear.'],
    ['voice/funny/idle', 'Note to self: bring a snack. And a self.', '"And a self" means nothing.', 'Note to self: bring a snack. And a friend.'],
    ['voice/funny/secretOpen', 'A hidden room. I do love an old trick.', 'What is the trick?', 'A hidden room. And I did not even knock.'],
    ['voice/chatty/drop', 'That was further than it looked. They always are.', '"That" becomes "they" halfway.', 'That was further than it looked. It always is.'],
    ['voice/angry/idle', 'Whose idea was this? Mine. Still.', '"Still" what?', 'Whose idea was this? Mine. SHUT UP.'],
    ['voice/dark/idle', 'Cold. Like a held breath.', 'A held breath is warm.', 'Cold. Like a hand on my neck.'],
    ['voice/neurotic/see/wasp', 'Am I allergic to wasps? I have never found out. Not today!', 'The end does not follow.', 'Am I allergic to wasps? I do not want to find out today!'],
    ['voice/rigid/idleHills', 'On schedule. Slightly.', 'You cannot be slightly on schedule.', 'Slightly behind schedule.'],
    ['kin/undead/muse', 'How time does not fly.', 'Hard to follow.', 'Time flies. I used to have some.'],
    ['kin/undead/gather', 'For the pressing book.', 'A book for pressing flowers. Few will know that.', 'I shall press this in a book.'],
    ['kin/undead/startAgain', 'Once more, with feeling. Or without.', 'The joke is that the dead cannot feel. It may be missed.', 'Once more, with feeling. If I had any.'],
    ['kin/orc/arrive', 'Glow. Pretty. No tell.', 'Meant: do not tell anyone I said so.', 'Glow. Pretty. No tell other orcs.'],
    ['kin/orc/seeAgain/any', 'Again hit.', 'Odd even for an orc.', 'Hit again.'],
    ['kin/orc/tooHard', 'Too strong. Me say true.', 'Odd even for an orc.', 'Too strong. Me no lie.'],
    ['kin/orc/mateOut', 'One down. Go up. Wait.', 'Three orders, and it is not clear who they are for.', 'Friend hurt. Friend go home.'],
    ['kin/orc/idleHills', 'Where hide treasure?', 'Who is hiding it?', 'Where treasure hide?'],
    ['kin/goblin/hurt', '{me} telling!', 'Meant: I am telling on you.', '{me} tell on you!'],
    ['place/smith', 'That edge wants work.', 'An old way to say a blade is blunt.', 'This sword needs sharpening.'],
    ['place/cove', 'I saw nothing.', 'A joke about smugglers. It may puzzle people.', 'Smugglers? I saw nothing.'],
    ['place/green', 'The light is good here.', 'Good for what?', 'It is nice and sunny here.'],
    ['quest/mailbag/thanks', 'Thirty years late. I will start tonight.', 'Start what?', 'Thirty years late. I will start delivering them tonight.'],
    ['quest/hen/thanks', 'There she is! She has laid an egg on the way.', 'The grammar is off.', 'There she is! And she laid an egg on the way.'],
    ['quest/book/thanks', 'He has folded the corners down.', 'It does not say they are cross about it, or of what.', 'He has folded down the corners of the pages. Monster.'],
  ]],
  ['Lines you added, where I am not sure what you meant', [
    ['voice/quiet/see/wasp', 'Stingy', 'Stingy means mean with money.', 'Ouch. It stings.'],
    ['voice/quiet/see/frog', 'ferg', 'A joke spelling? Most people will take it for a mistake.', ''],
    ['voice/quiet/see/frog', 'forg', 'The same.', 'Forg. I mean frog.'],
    ['voice/quiet/treasure', 'Dear treasure, you are in me.', 'I do not follow this one.', 'Dear treasure, you are mine.'],
    ['voice/quiet/lowHealth', 'Ok, show off.', 'Said when they are nearly beaten. It is to the monster, I think.', 'Ok, you win. Show-off.'],
    ['voice/quiet/place/lilac', 'Can\'t wait.', 'Said on arriving, so there is nothing to wait for.', 'Can\'t wait to look around.'],
    ['voice/quiet/place/rose', 'Dungeons used to be ugly. What happened?', 'A good joke, but long for a quiet one.', 'Prettier than most dungeons.'],
    ['voice/quiet/arrive', 'Ladies and Gents, are we ready?', 'Odd from a quiet one who may be alone.', 'Ok. Ready.'],
    ['voice/quiet/start', 'Yeah, I thought so.', 'It is the first thing they say, so what did they think?', 'Yeah, looks dark.'],
    ['voice/quiet/dodge', 'Dodged a bullet there.', 'There are no guns here.', 'Dodged that one.'],
    ['voice/quiet/blocked', 'Bonk to you too, sir.', 'Said when a crab shuts its shell. Nobody else said bonk.', 'Bonk. Nobody home.'],
    ['voice/quiet/jump', 'What am I mario now?', 'It names another game\'s hero, which is risky in a game you publish.', 'What am I, a frog now?'],
    ['voice/quiet/web', 'Oh no, just like shelob', 'It names the spider from The Lord of the Rings.', 'Oh no. Where there is a web...'],
  ]],
  ['Quiet ones: perhaps too short to understand', [
    ['voice/quiet/trapSee/dart', 'Plate.', 'A plate in the floor that fires darts. On its own it sounds like dinner.', 'Trick floor.'],
    ['voice/quiet/trapHit/spikes', 'Foot.', 'Hurt foot.', 'Ow. Foot.'],
    ['voice/quiet/trapHit/rock', 'Head.', 'Hurt head.', 'Ow. Head.'],
    ['voice/quiet/jumpMiss', 'Short.', 'The jump was too short.', 'Too short.'],
    ['voice/quiet/duck', 'Low.', 'They ducked.', 'Duck.'],
    ['voice/quiet/see/any', 'One.', 'One monster.', 'One of them.'],
    ['voice/quiet/kill/any', 'So.', 'So what?', 'So there.'],
    ['voice/quiet/jump', 'Up.', 'Often the jump is across, not up.', 'Jump.'],
    ['voice/quiet/trapDodge', 'Now.', 'Said when already past the trap.', 'Made it.'],
  ]],
  ['It makes sense, but is it too dark?', [
    ['voice/depressed/rise', 'Even that did not work.', 'It sounds as if they wanted to die.', 'Even falling over did not work out.'],
    ['voice/depressed/trapSee/dart', 'I would normally step on that. Not today.', 'It sounds like hurting themselves on purpose.', 'I always step on those. Not today.'],
    ['voice/depressed/dodge', 'Missed. Pity.', 'It sounds as if they wanted to be hit.', 'Missed. That makes a change.'],
  ]],
];

const PEOPLE = { barks: 'Any adventurer', weak: 'Any adventurer', place: 'Anybody out for a walk', went: 'Report card' };
const name = (s) => s[0].toUpperCase() + s.slice(1);
function where(at) {
  const [book, a, b, c] = at.split('/'), thing = (t) => (t && t !== 'any' ? `: ${THINGS[t] || t}` : '');
  if (book === 'barks') return [PEOPLE.barks, MOMENTS[a] + thing(b)];
  if (book === 'weak') return [PEOPLE.weak, MOMENTS[b]];
  if (book === 'voice') return [name(a) + ' ones', MOMENTS[b] + thing(c)];
  if (book === 'kin') return [{ orc: 'Orcs', goblin: 'Goblins', undead: 'The restless dead' }[a], MOMENTS[b] + thing(c)];
  if (book === 'place') return [PEOPLE.place, { smith: 'At the blacksmith', cove: 'At the cove', green: 'By the painter' }[a]];
  if (book === 'went') return [PEOPLE.went, { top: 'After a very good run', good: 'After a good run', fair: 'After a fair run', failed: 'After being beaten' }[a]];
  if (book === 'quest') return [B.giver[B.quest[a].by].name, `Thanks for the quest "${B.quest[a].title}"`];
  if (book === 'giver') return [B.giver[a].name, 'With nothing to ask'];
  return [name(a) + ' ones', 'On their hiring poster'];
}
const get = (at) => at.split('/').reduce((o, k) => (o == null ? o : o[k]), B);
let bad = 0; const seen = new Set();
const groups = GROUPS.map(([title, list]) => ({ title, lines: list.filter(([at, was, , now]) => {
  const v = get(at), there = Array.isArray(v) ? v.includes(was) : v === was, long = now.length > longest(at), twice = seen.has(at + was); seen.add(at + was);
  if (!there || long || twice) { bad++; console.log(!there ? 'not in the game:' : long ? 'too long:' : 'twice:', at, was); }
  return there && !twice;
}).map(([at, was, why, now]) => { const [who, when] = where(at); if (!who || !when) { bad++; console.log('no name for', at); } return { at, was, why, now, who, when, max: longest(at) }; }) }));
const data = JSON.stringify({ rules: RULES, groups }).replace(/</g, '\\u003c');
fs.writeFileSync('dialogue-check.html', fs.readFileSync('tools/doubts-page.html', 'utf8').replace('/*DATA*/null', () => data));
console.log(groups.reduce((n, g) => n + g.lines.length, 0), 'lines and', RULES.length, 'faults in dialogue-check.html;', bad, 'problems');
if (process.argv[2] === '--pairs') for (const r of RULES) if (r.pairs) for (const p of r.pairs) console.log(p.join('  ->  '));
