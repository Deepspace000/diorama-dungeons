// The Guide: the game's own wiki, opened from the Guide button on the town page (drawn by src/guidewin.js).
// Each topic is a list of entries, made afresh from the game's own tables, so that a price or a rule changed
// there is changed here too. Nothing in this file draws anything: tools/guide-text.mjs prints it all as text.
//   { h: 'A heading' }                                a heading inside a topic
//   { t: 'A paragraph.' }                             plain words
//   { n: 'A thing', d: 'what it does', c: '120' }     a thing with a name, what it does, and what it costs in gold
// Write plainly and say exactly what happens. Numbers come from the tables, never typed in here.
import { WEAPONS, WORN, TONICS, PACKS, DRAUGHT, POTION, GOD_HAND, KIT, TIERS, ITEM_LEVELS, LEVEL_PART, SKILLS, KNOW_AT, PLACES, STACK, doesArm, doesWorn } from './sim/gear.js';
import { HARD } from './sim/run.js';
import { BUILDINGS, UPGRADES, TEAS, ACTIVITIES, HUNT, BREW, PLOTS, needsList } from './game/buildings.js';
import { MORALE, TIRED, HEALTH, REWARD, BEDS, BED_COSTS, BUILD, CREEP, AWAY_CAP, AWAY_PAY, MAX_HEROES, AGAIN } from './game/state.js';
import { DEF, TRAP, WARN_HOURS } from './game/defences.js';
import { DECOR } from './game/decor.js';
import { HOUSES, BASE_POPULATION } from './game/houses.js';
import { PETS, PET_TAGS, PET_LIMIT } from './game/pets.js';
import { KINDS, SPECIES, SHELF, FLOWERS, HALL_SEATS, MOST_EACH, MOST_ALL } from './game/folk.js';
import { QUESTS_AT_ONCE } from './game/quests.js';

const gp = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const pc = (v) => `${Math.round(v * 100)}%`;
const mins = (sec) => (sec % 60 ? `${Math.round(sec / 6) / 10} minutes` : sec === 60 ? '1 minute' : `${sec / 60} minutes`);
const up = (s) => s[0].toUpperCase() + s.slice(1);
const needs = (o) => [o.need ? `adventurer level ${o.need}` : '', o.needs ? needsList(o.needs) : ''].filter(Boolean).join(', ');
// a thing on a shop's shelf: what it does, then what it takes to buy besides gold
const shelf = (o, does, shop) => ({ n: o.name, d: does + (needs(o) ? `. Needs ${needs(o)}` : '') + (o.shop > 1 && shop ? `. Needs the ${UPGRADES[shop][o.shop - 2].name.toLowerCase()}` : '') + '.', c: gp(o.cost) });
const upgrades = (shop, gives = (u) => u.gives) => UPGRADES[shop].map((u, i) => ({ n: u.name, d: `Makes the shop bigger: ${gives(u, i)}. Needs ${needsList(u.needs)}.`, c: gp(u.cost) }));
const levels = () => ({ t: `Everything here has ${ITEM_LEVELS} levels. The price shown is for level 4, its full strength. Level 1 gives ${pc(LEVEL_PART[1])} of the strength, level 2 ${pc(LEVEL_PART[2])}, level 3 ${pc(LEVEL_PART[3])}, level 4 ${pc(LEVEL_PART[4])} and level 5 ${pc(LEVEL_PART[5])}. The first levels are cheap and the last one is very dear. Point at a thing in the shop to see what each level costs.` });

export const TOPICS = [
  { id: 'game', name: 'How the game goes', build: () => [
    { t: 'You look after a village beside some dungeons. Adventurers come to the tavern looking for work. You hire them and send them down the dungeons. They fight the monsters there by themselves and bring gold home.' },
    { t: 'Gold goes into the pot in the village square. You spend it on buildings, on gear for the adventurers and on beds.' },
    { t: 'Every dungeon holds a number of monsters. Each one beaten lowers it. When none are left the dungeon is settled: villagers move in and you can make it beautiful.' },
    { h: 'While the game is closed' },
    { t: `Runs go on for up to ${AWAY_CAP / 3600} hours. A run that ends while the game is closed brings home ${pc(AWAY_PAY)} of its gold. Sleep counts in full. Building takes ${BUILD.away} times as long.` },
  ] },
  { id: 'heroes', name: 'Adventurers', build: () => [
    { t: `New adventurers are on the notice board inside the tavern. Each needs a free bed. You can have ${MAX_HEROES} at most.` },
    { t: 'Power is one number for how strong an adventurer is: level, weapon, armour and mood together. Every dungeon shows the power it is rated for. Send somebody whose power is inside that range, or above it.' },
    { t: 'Send: choose a dungeon, and who goes along. Others can go with the leader as a party. The gold is shared between them.' },
    { t: 'Repeat: when it is on, the adventurer goes back to the same dungeon by themselves after each run, once they are fit.' },
    { t: `Health is kept from one run to the next. It comes back slowly about the village, faster in bed, and with a meal or a healing draught. Straight after a run they can be sent again only with more than ${pc(AGAIN)} of their health.` },
    { t: `An adventurer who loses all their health is carried home with ${pc(HEALTH.carried)} of it, and their morale falls.` },
    { h: 'Skills' },
    { t: 'Every adventurer has two skills. More kinds turn up as the town score grows.' },
    ...Object.values(SKILLS).map((s) => ({ n: s.label, d: s.does[0].toUpperCase() + s.does.slice(1) + '.' + (s.score ? ` Comes at town score ${s.score}.` : '') })),
    { h: 'Knowing creatures' },
    { t: `Each kind of creature is hurt more by one kind of blow (slash, bash or stab: it does 1.5 times the damage) and less by another (half the damage). An adventurer learns this after beating ${KNOW_AT.normal} of that creature, or a boss once. The library teaches it without a fight.` },
  ] },
  { id: 'morale', name: 'Morale', build: () => [
    { t: `Morale goes from 0 to 100. A newcomer starts at ${MORALE.start}.` },
    { n: `Under ${MORALE.spent}: worn out`, d: 'Hits 25% weaker, and will not go out at all.' },
    { n: `${MORALE.spent} to ${MORALE.low - 1}: shaken`, d: `Hits 12% weaker, and stays shaken until morale is back up to ${MORALE.steady}.` },
    { n: `${MORALE.low} to ${MORALE.well - 1}: uneasy, then steady`, d: 'Nothing lost, unless still shaken.' },
    { n: `${MORALE.well} and over: high spirits`, d: 'Hits 5% harder.' },
    { h: 'What moves it' },
    { n: 'Carried home beaten', d: `${MORALE.fall}. Some personalities take it harder or lighter.` },
    { n: 'Called back by you', d: `${MORALE.calledBack}.` },
    { n: 'A dungeon won', d: `+${MORALE.win}, and +${MORALE.firstClear} the first time that dungeon is won.` },
    { n: 'A new level', d: `+${MORALE.levelUp}.` },
    { n: 'Time in the village', d: `Morale drifts towards ${MORALE.calm}, ${MORALE.driftPerMin} a minute. In bed it rises ${MORALE.bedPerMin} a minute.` },
    { n: 'A purse of gold', d: `+${REWARD.morale}. The Reward button is on the adventurer's own card: click them in the village. Not again for ${mins(REWARD.every)}.`, c: gp(REWARD.cost) },
    { h: 'Things to do in the village' },
    ...Object.values(ACTIVITIES).filter((a) => a.morale && BUILDINGS[a.at]).map((a) => ({ n: a.name, d: `At the ${BUILDINGS[a.at].name.replace(/^The /, '').toLowerCase()}. Morale +${a.morale}` + (a.health ? `, health +${pc(a.health)}` : '') + `. Takes ${mins(a.seconds)}.`, c: a.cost ? gp(a.cost) : 'free' })),
  ] },
  { id: 'tired', name: 'Tiredness and beds', build: () => [
    { t: `Time down the dungeons makes an adventurer tired. ${TIRED.hours} hours of it fills the bar under their morale.` },
    { t: `When the bar is full they finish the run they are on, go to bed, and will not go out until they have slept it all off. That takes ${TIRED.sleep[0]} to ${TIRED.sleep[TIRED.sleep.length - 1]} hours, different for each adventurer, and a little less for each level past ${TIRED.from}.` },
    { t: 'A rest in bed before the bar is full brings it down at the same pace. Sleep is counted in real time, also while the game is closed.' },
    { h: 'Beds' },
    { t: `The tavern has ${BEDS} beds. Every adventurer needs one. More beds are bought one at a time at the tavern: the first costs ${gp(BED_COSTS[0])} gold and builds an upstairs, the next ${gp(BED_COSTS[1])}.` },
  ] },
  { id: 'hand', name: 'Your hand', build: () => [
    { t: 'The Nudges button in a dungeon window turns your hand on and off. With it on, the pointer is a pink hand. It turns brighter over something it can touch.' },
    { n: 'Click a place', d: 'The adventurer looks there and answers. They may walk over to a ladder or a chest. Click a trap and they see it.' },
    { n: 'Tap the adventurer', d: 'They say something.' },
    { n: 'Hold the button on the adventurer', d: 'They are lifted out of harm, for 5 seconds at most, and not again for 10 seconds. Let go and they are back where they were.' },
    { n: 'Click a cracked wall', d: 'They break it down and find the hidden room.' },
    { t: 'A run finished without any help from your hand gets a hands-off bonus of 4 points on its report card.' },
    { h: 'God hand' },
    { t: `Bought for one adventurer from the trader. Click a creature to strike it for ${GOD_HAND.hit} times the adventurer's own blow. The count of strikes left is shown over the pack.` },
    ...GOD_HAND.costs.slice(1).map((cost, i) => ({ n: `God hand level ${i + 1}`, d: `${GOD_HAND.strikes(i + 1)} strikes in each run.`, c: gp(cost) })),
  ] },
  { id: 'dungeons', name: 'Dungeons', build: () => [
    { t: 'A dungeon has several floors. The last one has a boss and the dungeon\'s treasure. Reaching the treasure wins the run.' },
    { t: 'The top line of the dungeon window shows how many monsters are left in the whole dungeon. When the last one is beaten the run ends at once and the dungeon is settled.' },
    { t: 'The report card grades the run from S down to D: speed, health kept, treasure found, monsters beaten, style, good deeds, and sticking to orders.' },
    { h: 'How hard' },
    { t: 'Once every dungeon has been settled at least once, you can choose how hard a dungeon is when you send somebody. Each setting opens when the one before it has been won there.' },
    ...HARD.map((h) => ({ n: h.name, d: h.tough === 1 ? 'As the dungeon is rated.' : `Monsters ${h.tough} times as tough. Gold ${h.pay} times, experience ${h.xp} times, finds ${h.finds} times.` })),
    { h: 'The pack' },
    { t: `What they pick up goes in the pack, one slot for each ${STACK.gold} gold, ${STACK.gems} gems or ${STACK.material} of one find. When the pack is full the rest is left behind. A bigger pack comes from the trader.` },
  ] },
  { id: 'settled', name: 'Settled dungeons', build: () => [
    { t: 'A dungeon with no monsters left is settled. Nobody can be sent there. Villagers move in: press Visit on its card to see them at home.' },
    { t: `Monsters creep back in. Without defences a dungeon fills again in ${CREEP.perLevel} hours for each of its levels. Once ${pc(CREEP.overrun)} of them are back it is overrun and open again.` },
    { h: 'Defences' },
    { t: 'Bought on the dungeon\'s card. Dearer for the deeper dungeons.' },
    ...Object.values(DEF).map((d) => ({ n: d.name, d: d.does, c: d.wage ? `from ${gp(d.wage)} a day` : `from ${gp(d.base)}` })),
    { h: 'Decorations' },
    { t: 'Bought on the dungeon\'s card, in this order. Each one lifts the town score. Dearer for the deeper dungeons.' },
    ...DECOR.map((d) => ({ n: d.name, d: `${d.blurb} Town score +${d.score}.`, c: `from ${gp(d.cost)}` })),
  ] },
  { id: 'buildings', name: 'Buildings', build: () => [
    { t: `Click an empty plot in the village to build. A building takes ${mins(BUILD.seconds)} to go up with the game open, and ${mins(BUILD.seconds * BUILD.away)} with it closed. The plot shows the time left.` },
    ...['tavern', ...PLOTS].map((id) => ({ n: BUILDINGS[id].name, d: BUILDINGS[id].blurb, c: BUILDINGS[id].cost ? gp(BUILDINGS[id].cost) : 'yours' })),
    { h: 'Houses for residents' },
    { t: `${BASE_POPULATION} people live in the village at the start. Houses are built one at a time from the Next house sign. Each brings 2 to 5 people, a garden and a field, and lifts the town score. The first costs ${gp(HOUSES[0].price)} gold and the last of the ${HOUSES.length} costs ${gp(HOUSES[HOUSES.length - 1].price)}.` },
  ] },
  { id: 'smith', name: 'Blacksmith', build: () => [
    { t: 'Sells weapons, and buys old ones back. An adventurer can carry more than one: each takes a slot of the pack. Against a creature they know, they use the one that hurts it most.' },
    { t: 'Swords slash. Clubs, maces, hammers and mauls bash. Spears, pikes, lances, daggers and rapiers stab.' },
    levels(),
    { h: 'Weapons' },
    ...Object.values(WEAPONS).filter((w) => w.cost).map((w) => shelf(w, `${TIERS[w.tier].name}. ${up(doesArm(w))}`, 'smith')),
    { h: 'Work on the kit' },
    { n: KIT.atk.name, d: `${KIT.atk.gives} for each step, ${KIT.atk.costs.length} steps. Later steps need a higher level.`, c: `${gp(KIT.atk.costs[0])} to ${gp(KIT.atk.costs[KIT.atk.costs.length - 1])}` },
    { h: 'A bigger shop' },
    ...upgrades('smith'),
  ] },
  { id: 'armourer', name: 'Armourer', build: () => [
    { t: 'Sells things to wear on the head, hands, feet and back, and takes old pieces in trade at half price. One thing can be worn in each place.' },
    levels(),
    ...['head', 'hands', 'feet', 'back'].flatMap((place) => { const list = Object.values(WORN).filter((w) => w.at === 'armourer' && w.place === place); return list.length ? [{ h: PLACES[place] }, ...list.map((w) => shelf(w, `${TIERS[w.tier].name}. ${up(doesWorn(w))}`, 'armourer'))] : []; }),
    { h: 'Work on the kit' },
    { n: KIT.hp.name, d: `${KIT.hp.gives} for each step, ${KIT.hp.costs.length} steps. Later steps need a higher level.`, c: `${gp(KIT.hp.costs[0])} to ${gp(KIT.hp.costs[KIT.hp.costs.length - 1])}` },
    { n: KIT.def.name, d: `${KIT.def.gives} for each step, ${KIT.def.costs.length} steps. Later steps need a higher level.`, c: `${gp(KIT.def.costs[0])} to ${gp(KIT.def.costs[KIT.def.costs.length - 1])}` },
    { h: 'A bigger shop' },
    ...upgrades('armourer'),
  ] },
  { id: 'trader', name: 'Trader', build: () => [
    { t: 'Sells packs, charms and the god hand, and buys what your adventurers find.' },
    { h: 'Packs' },
    { t: `A pack grows one slot at a time, from ${PACKS[0].slots} slots to ${PACKS[PACKS.length - 1].slots}. The next slot costs ${gp(PACKS[1].cost)} gold at first and ${gp(PACKS[PACKS.length - 1].cost)} for the last.` },
    { h: 'Charms' },
    { t: 'An adventurer wears one charm.' },
    ...Object.values(WORN).filter((w) => w.at === 'trader').map((w) => shelf(w, up(doesWorn(w)), 'trader')),
    { h: 'God hand' },
    { t: `Lets you strike creatures yourself. Level 1 costs ${gp(GOD_HAND.costs[1])} gold. See the page Your hand.` },
    { h: 'A bigger shop' },
    ...upgrades('trader'),
  ] },
  { id: 'herbs', name: 'Herbatorium', build: () => [
    { t: 'Sells healing draughts, tonics and teas.' },
    { h: 'Healing draughts' },
    { t: `Carried in the pack and drunk in the dungeon when health is low. A draught gives back ${pc(DRAUGHT.share)} of full health. Each adventurer can pay once for stronger ones, a step at a time. The innkeeper goes up to ${pc(DRAUGHT.share * DRAUGHT.reach[0])}, the herbatorium to ${pc(DRAUGHT.share * DRAUGHT.reach[1])}, and a bigger herbatorium further. The herbatorium also brews a draught from ${BREW.amount} glowcaps.` },
    { h: 'Tonics' },
    { t: 'A tonic lasts for the next run only.' },
    ...Object.values(TONICS).map((t) => shelf(t, t.does[0].toUpperCase() + t.does.slice(1), 'herbs')),
    { h: 'Teas' },
    ...Object.values(TEAS).map((t) => ({ n: t.name, d: t.does[0].toUpperCase() + t.does.slice(1) + '.', c: gp(t.cost) })),
    { h: 'A bigger shop' },
    ...upgrades('herbs', (u, i) => `stronger draughts, up to ${pc(DRAUGHT.share * DRAUGHT.reach[i + 2])} of health, and ${i ? "the hero's tonic" : 'the strong tonics'}`),
  ] },
  { id: 'hunter', name: 'Monster hunter', build: () => [
    { t: 'Sells eradication pellets, nets and cages, and buys the monsters your adventurers catch.' },
    { n: 'Eradication pellet', d: `Takes one in ${Math.round(1 / HUNT.share)} of a dungeon's monsters off its count at once. The price goes by the dungeon.` },
    { n: 'Nets and cages', d: `A net catches a beaten monster and a cage holds it: one of each brings one monster home alive. The hunter pays ${HUNT.catchTimes} times the gold a kill pays, and ${HUNT.catchPlus} more. Sold in bundles of ${HUNT.bundle} and carried apart from the pack, ${HUNT.max} of each at most.`, c: `${gp(HUNT.net)} and ${gp(HUNT.cage)} each` },
  ] },
  { id: 'pets', name: 'Pet shop', build: () => [
    { t: `Battle pets go down the dungeons with their adventurer and fight beside them. Each adventurer can have ${PET_LIMIT}. A pet eats on every run, and one that is badly hurt goes home to rest until it is better. Pets get stronger with the runs they go on.` },
    ...Object.entries(PETS).map(([kind, p]) => ({ n: `${p.name}: ${(PET_TAGS[kind] || 'Bites').toLowerCase()}`, d: `${p.says} Eats ${gp(p.keep)} gold a run.` + (p.need > 1 ? ` Needs adventurer level ${p.need}.` : ''), c: gp(p.price) })),
  ] },
  { id: 'folk', name: 'Dungeon folk', build: () => [
    { t: `The Dungeon Hiring Hall hires people to live and work in a settled dungeon. Each has a price to hire and a wage every day. The hall keeps ${HALL_SEATS} people at most.` },
    { t: 'Each one already hired makes the next of that kind cost 12% more. Wages are paid only while their dungeon is settled.' },
    ...Object.values(KINDS).map((k) => ({ n: k.name, d: `${k.job} ${k.wage} gold a day. Up to ${k.cap} in one dungeon.`, c: `from ${gp(k.price)}` })),
    { h: 'Flowers and herbs' },
    { t: 'Dwellers grow these and sell them each day. Better kinds open as designers make the dungeon more beautiful.' },
    { t: FLOWERS.map((f) => `${f.name} (${gp(f.price)})`).join(', ') + '.' },
    { h: 'Creature Shop' },
    { t: `Peaceful animals to let loose in a settled dungeon: up to ${MOST_EACH} of one kind and ${MOST_ALL} in all. They eat some of the flowers and their droppings feed the beds. A few animals raise the harvest, a crowd lowers it.` },
    { t: SHELF.map((k) => `${SPECIES[k].name} (${gp(SPECIES[k].price)})`).join(', ') + '.' },
  ] },
  { id: 'quests', name: 'Quests and score', build: () => [
    { t: `People in the village with a mark over their head have a job for you. Click them to hear it. You can have ${QUESTS_AT_ONCE} quests at once. The Quests button lists them.` },
    { t: 'A quest names a dungeon and something to find or beat there. Send somebody to that dungeon. When it is done, go back to the person for the pay.' },
    { h: 'Town score' },
    { t: 'The town score is shown over the list of adventurers. Buildings, houses and decorations in settled dungeons lift it. A higher score brings better newcomers to the notice board, with new skills.' },
  ] },
];
export const topicOf = (id) => TOPICS.find((t) => t.id === id) || null;
