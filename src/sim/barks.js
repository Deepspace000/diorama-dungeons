// What adventurers say as they go: a small database of lines, and the rules that keep them
// fitting the moment and not repeating. Add lines freely; nothing else needs to change.
import { rng } from './rng.js';

// How each kind of weakness is talked about. "fits" is said when the adventurer's own weapon
// matches the weakness, "lacks" when it does not.
export const WEAKNESS_LINES = {
  slash: { fits: ['A blade will work well here.', 'This is sword work.', 'Cut it and it comes apart.'], lacks: ['A blade would part it. I have none.', 'Wish I had an edge for this.'] },
  bash:  { fits: ['Crushing will work well here.', 'A good thump should do it.'], lacks: ['Crushing would work well here. I only have a sword.', 'A club would serve better than this blade.'] },
  stab:  { fits: ['A quick thrust will do it.', 'Stick it and it drops.'], lacks: ['A spear would skewer it. I will have to swing.', 'Hard to pin with a slashing blade.'] },
};

// Lines by moment. Entries under "see" and "kill" are per creature; "any" is the fallback.
export const BARKS = {
  start: ['Down we go.', 'Mind the rungs...', 'Deep breath. In I go.', 'Smells of moss and trouble.'],
  startAgain: ['Back again.', 'I know this ladder well.', 'Once more into the hollow.'],
  arrive: ['Look at them glow...', 'Pretty. Probably poisonous.', 'Mushrooms taller than me.'],
  see: {
    slime: ['A slime...', 'Slime ahead.', 'Something is wobbling over there.'],
    slimelet: ['Now there are two!', 'It split. Of course it split.', 'Little ones. Wonderful.'],
    bat: ['Bats. Keep your head down.', 'Wings in the dark...', 'Eyes on the ceiling.'],
    spider: ['Spider! Above me!', 'Urgh. Legs. So many legs.'],
    boss: ['That is a very large slime.', 'So you are the one in charge.', 'Those crystals look sharp.'],
    any: ['Something moved.', 'Not alone down here.'],
  },
  seeAgain: {
    slime: ['Another slime.', 'More jelly.'], bat: ['More bats.', 'Flapping again.'], spider: ['Not another one.'],
    any: ['Here comes another.', 'Again?'],
  },
  kill: {
    slime: ['Sticky.', 'I will be scraping that off for days.'], slimelet: ['Pop.', 'Squish.'],
    bat: ['Got you.', 'Back to roost. For good.'], spider: ['Never liked spiders.', 'Eight legs, no luck.'],
    boss: ['It is done. It is really done!', 'Old Shardback, shattered.'],
    any: ['That is that.', 'One less.', 'Down you go.', 'Next.'],
  },
  weakHit: ['It felt that!', 'Right where it is soft.', 'That is the way.'],
  crit: ['Ha!', 'Clean hit!', 'That is the stuff.'],
  hurt: ['Ow!', 'Ngh!', 'Careless...', 'That stung.'],
  lowHealth: ['I cannot take much more.', 'Getting dizzy...', 'I need a rest. Badly.'],
  cleanFight: ['Not a scratch.', 'Too easy.', 'Barely broke a sweat.'],
  web: ['Urk! Sticky!', 'Get... off... me!', 'I can barely lift my arm.'],
  dodge: ['Too slow!', 'Missed me!', 'Whoa. Close.'],
  slammed: ['Oof. Heavy.', 'My ribs...', 'It hits like a cart.'],
  bossSplit: ['It is shedding little ones!', 'More of them? Really?'],
  bossHalf: ['It is weakening!', 'Keep at it!'],
  hole: ['A hole. Here goes.', 'Only way on is down.'],
  drop: ['Looks dangerous.', 'Long way down.', 'Knees, do not fail me now.', 'No climbing back up that.'],
  stairs: ['Stairs. Somebody built these.', 'Who carves steps down here?', 'Careful. They are slick.'],
  drink: ['Cold and sweet. Much better.', 'Ahh. I needed that.'],
  springSkip: ['A spring. I am fine for now.'],
  secretNotice: ['Hm? That wall looks cracked.', 'There is a draught from that wall.'],
  secretNudge: ['You think so? I will have a look.', 'That wall? If you say so.'],
  secretOpen: ['I knew it!', 'A hidden room!'],
  secretLoot: ['Somebody stashed this. Mine now.', 'Finders keepers.'],
  cocoon: ['Hold still, little one.', 'There. Off you fly.'],
  treasure: ['There it is!', 'Gold! Actual gold!', 'Worth every bruise.'],
  levelUp: ['I feel stronger!', 'Now we are getting somewhere.'],
  tooHard: ['This looks too hard for me.', 'I do not like my chances here.', 'That thing could flatten me.'],
  retreat: ['Right. Back to the tavern.', 'Understood. Pulling out.', 'Discretion it is.'],
  noReach: ['I cannot get back there now.'],
  idle: ['Quiet down here.', 'Should have packed more bread.', 'I wonder who lit these mushrooms.', 'Drip. Drip. Drip.', 'The tavern feels far away.', 'My lantern likes it here.'],
  fall: ['Too... much...'],
};

// How often each kind of line may come up: seconds before the same kind can be said again,
// and the chance it is said at all when its moment arrives. Urgent lines skip the general pause.
const RULES = {
  start: { urgent: true }, startAgain: { urgent: true }, arrive: { wait: 999 },
  see: { urgent: true }, seeAgain: { chance: 0.5, wait: 9 },
  kill: { chance: 0.45, wait: 7 }, weakHit: { chance: 0.6, wait: 25 }, crit: { chance: 0.5, wait: 12 },
  hurt: { chance: 0.3, wait: 9 }, lowHealth: { wait: 16, urgent: true }, cleanFight: { chance: 0.45, wait: 20 },
  web: { urgent: true }, dodge: { chance: 0.8, wait: 5 }, slammed: { chance: 0.7, wait: 6 },
  bossSplit: { urgent: true }, bossHalf: { wait: 999 }, hole: {}, drop: { chance: 0.9, wait: 4 }, stairs: { wait: 999 },
  drink: { urgent: true }, springSkip: {}, secretNotice: { urgent: true }, secretNudge: { urgent: true },
  secretOpen: { urgent: true }, secretLoot: {}, cocoon: { urgent: true }, treasure: { urgent: true },
  levelUp: { urgent: true }, tooHard: { urgent: true, wait: 12 }, retreat: { urgent: true }, noReach: { urgent: true },
  idle: { chance: 1, wait: 17 }, fall: { urgent: true },
};
const PAUSE = 3.4;        // seconds of quiet after any line before an ordinary one may follow

export class Narrator {
  constructor(seed) { this.rand = rng(seed * 7919 + 13); this.quietUntil = 0; this.last = {}; this.used = {}; this.seen = {}; }
  // Returns a line for this moment, or null if staying quiet is better.
  line(kind, t, about) {
    const rule = RULES[kind] || {};
    if (!rule.urgent && t < this.quietUntil) return null;
    if (t < (this.last[kind] ?? -999) + (rule.wait ?? 0)) return null;
    if (rule.chance !== undefined && this.rand() > rule.chance) return null;
    let pool = BARKS[kind];
    if (pool && !Array.isArray(pool)) pool = pool[about] || pool.any;
    if (!pool || !pool.length) return null;
    // work through every line of a pool before any is heard twice
    const tag = kind + ':' + (about || '');
    let left = pool.filter((s) => !(this.used[tag] || []).includes(s));
    if (!left.length) { this.used[tag] = []; left = pool; }
    const text = left[Math.floor(this.rand() * left.length)];
    (this.used[tag] ||= []).push(text);
    this.last[kind] = t; this.quietUntil = t + PAUSE + text.length * 0.03;
    return text;
  }
  // First meeting with a kind of creature: name it, and say how its weakness sits with the weapon in hand.
  meet(mobKind, weakness, weapon, t) {
    const first = !this.seen[mobKind]; this.seen[mobKind] = true;
    if (!first) return this.line('seeAgain', t, mobKind);
    const opener = this.line('see', t, mobKind);
    const hints = WEAKNESS_LINES[weakness];
    if (!opener || !hints || mobKind === 'slimelet') return opener;
    const pool = weapon === weakness ? hints.fits : hints.lacks;
    return opener + ' ' + pool[Math.floor(this.rand() * pool.length)];
  }
}
