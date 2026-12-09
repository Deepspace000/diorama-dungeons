# Progression: how long things take

A working plan for how an adventurer grows and how the world opens up. Times are **hours one adventurer spends inside dungeons**, moving on to new dungeons at a sensible pace. Two adventurers out at once halve the clock time.

## What is decided

- The first dungeon (Glowcap Hollow) is short on purpose: about a minute.
- After it, the village opens a **level 1 area** of longer dungeons (about 2, 5, 10 and 15 minutes), re-run as needed.
- **Level 2 takes about an hour** of level 1 dungeons.
- Each level after that takes **about 30% longer** than the one before.
- Re-running a dungeon gives **less experience as well as less gold** (60% of the experience, half the chest gold).
- A level gives **strength plus access**: about a fifth more health and attack, and it opens new dungeons and, later, better gear and a class.
- An area holds **an assortment of levels**. Each level reached opens tougher dungeons nearby. Area 2 is much higher than area 1.
- Areas are about **20 hours** apart.

## Assumed, because not yet answered

1. **The 30% growth stops at level 8.** Left running, levels would outpace areas (about 8 levels in area 1, 2 in area 2, then 1 per area). From level 8 each level takes a steady 6.3 hours, so every later area is worth about 3 levels.
2. **Area 2 opens by beating area 1's final dungeon**, a long boss dungeon needing a level 8 adventurer. The numbers put that near 20 hours.
3. **The 20 hours are one adventurer's dungeon time**, not clock time.
4. **Standing orders.** A simple "Repeat" switch is built: the adventurer rests at the tavern until fit and goes out again until called off. A loss does not end it.

## Level table

| Level | Time for this level | Reached at | Experience for this level | Health | Attack |
|---|---|---|---|---|---|
| 1 | 1.0 h | start | 500 | 30 | 4 |
| 2 | 1.3 h | 1.0 h | 800 | 36 | 4.8 |
| 3 | 1.7 h | 2.3 h | 1,280 | 43 | 5.8 |
| 4 | 2.2 h | 4.0 h | 2,050 | 52 | 6.9 |
| 5 | 2.9 h | 6.2 h | 3,280 | 62 | 8.3 |
| 6 | 3.7 h | 9.0 h | 5,240 | 75 | 10 |
| 7 | 4.8 h | 12.8 h | 8,390 | 90 | 11.9 |
| 8 | 6.3 h | 17.6 h | 13,420 | 107 | 14.3 |
| 9 | 6.3 h | 23.9 h | 13,420 | 129 | 17.2 |
| 10 | 6.3 h | 30.1 h | 13,420 | 155 | 20.6 |
| 11 | 6.3 h | 36.4 h | 13,420 | 186 | 24.8 |
| 12 | 6.3 h | 42.7 h | 13,420 | 223 | 29.7 |

To hold these times, a dungeon of level L should pay about **8 experience a minute at level 1, rising about 23% per level** (10 at level 2, 12.5 at level 3, 35 at level 8) on a first clear.

## Areas

| Area | Opens at | Adventurer levels | Dungeons |
|---|---|---|---|
| 1: around the village | start | 1 to 8 | The tutorial cave, then about four per level, from 2 minutes up to about an hour, and a final boss dungeon of about two hours |
| 2: the Painted Hills | first six built, open from the start | 2 to 5 for these six | 5 to 22 minutes each. The plan of one to three hours each is for later ones |
| 3 | about 40 h | 12 to 14 | Several hours each |
| 4 and on | every 20 h | three levels each | Longer still |

### Area 1 in detail

| Level | Hours | Dungeons open | Typical length |
|---|---|---|---|
| 1 | 0 to 1 | Glowcap Hollow (tutorial), plus four | 1, 2, 5, 10, 15 min |
| 2 | 1 to 2.3 | three or four | 10 to 20 min |
| 3 | 2.3 to 4 | three or four | 15 to 30 min |
| 4 | 4 to 6.2 | three or four | 20 to 40 min |
| 5 | 6.2 to 9 | three or four | 30 to 45 min |
| 6 | 9 to 12.8 | three or four | 40 to 60 min |
| 7 | 12.8 to 17.6 | three or four | 45 to 75 min |
| 8 | 17.6 to 20 | the area's final dungeon | about 2 h |

That is roughly 25 to 30 dungeons for area 1. Each is a fixed, hand-made layout, so building them one by one as the first was would be slow; they will need to be assembled from reusable room pieces.

## Power, and getting through a dungeon

An adventurer rarely gets through a dungeon on the first go. They need to be kitted out for their level first.

**Power** is one number for how much dungeon an adventurer can take: `(health / 10 + attack + defence) x 0.62`, plus 0.8 for each spare weapon and 0.6 for each healing draught, rounded. Low morale lowers it.

| Adventurer at level 1 | Power |
|---|---|
| A newcomer: sword, nothing else | 5 |
| One step of sharpening | 6 |
| All three kinds of kit, two steps each (the most level 1 allows) | 8 |
| The same, with a club and a spear | 10 |
| The same, with two healing draughts | 11 |

Each **dungeon is rated** with two numbers. Under the first, an adventurer will almost surely be carried home (they say so on the way in, and can be called back). At the second, they should get through. These are measured, not guessed: `node tools/calibrate.mjs` plays each dungeon many times at each step of kit, and the dungeon's creatures are made hardier until the numbers fall where they should.

| Dungeon | Rated | Creatures' health and attack | Shape | Chance at the first number | at the second |
|---|---|---|---|---|---|
| Glowcap Hollow | 5-7 | x1.9 | laid out by hand | about 3 in 10 | nearly always |
| Mossback Burrow | 6-8 | x1.75 | long level halls | 1 or 2 in 10 | nearly always |
| Dusk Depths | 7-9 | x2.0 | a shaft with ledges | 2 in 10 | nearly always |
| Spinner's Deep | 8-10 | x1.9 | loops round a middle room | 1 to 5 in 10 | 9 in 10 |
| Sporefall | 8-11 | x2.45 | long stairs and drops | up to 3 in 10 | 8 in 10 |

The Painted Hills, measured the same way with the three plain weapons:

| Dungeon | Rated | Creatures' health and attack | Floors | Typical time | Gold in one slot | Colours |
|---|---|---|---|---|---|---|
| Rosestone Cellars | 9-12 | x2.2 | 3 | 5 min | 60 | rose and blush, with mint |
| Peachstone Steps | 10-13 | x2.3 | 4 | 7 min | 70 | peach, with sky blue |
| Turquoise Cistern | 11-14 | x2.5 | 5 | 10 min | 85 | turquoise, with coral |
| Orange Kilns | 12-15 | x2.75 | 6 | 12 min | 105 | orange and amber, with deep blue |
| Lilac Vaults | 13-17 | x2.95 | 7 | 15 min | 135 | lilac and plum, with lemon |
| Citrine Keep | 14-18 | x3.2 | 9 | 22 min | 190 | golden yellow, with violet |

Gold there comes in bars, so more fits in a slot. Without that, a full pack made the longest dungeon pay no more than the shortest.

Every run also has a good or bad day behind it (each blow up to 14% stronger or weaker), so a dungeon near the edge of an adventurer's reach can go either way. That is what makes trying again worth it.

### Harder settings

Beating a dungeon opens the next setting for it, one at a time.

| Setting | Creatures' health and attack | Rating | Gold | Experience | Finds in the treasure |
|---|---|---|---|---|---|
| Normal | x1 | x1 | x1 | x1 | x1 |
| Hard | x1.4 | x1.4 | x1.3 | x1.7 | x2 |
| Very hard | x1.9 | x1.85 | x1.7 | x2.6 | x3 |
| Deadly | x2.75 | x2.6 | x2.2 | x4 | x4 |

How often a typical adventurer of each tier gets through, 12 runs each (`node tools/hard.mjs`):

| Dungeon and setting | Rated | Plain (power 8) | Iron (14) | Steel (20) | Fire-steel (28) | Citrine (42) |
|---|---|---|---|---|---|---|
| Sporefall, Normal | 8-11 | 42% | 100% | 100% | 100% | 100% |
| Sporefall, Deadly | 21-29 | 0% | 0% | 8% | 100% | 100% |
| Turquoise Cistern, Normal | 11-14 | 0% | 100% | 100% | 100% | 100% |
| Turquoise Cistern, Deadly | 29-36 | 0% | 0% | 0% | 42% | 100% |
| Citrine Keep, Normal | 14-18 | 0% | 8% | 100% | 100% | 100% |
| Citrine Keep, Hard | 20-25 | 0% | 0% | 25% | 100% | 100% |
| Citrine Keep, Very hard | 26-33 | 0% | 0% | 0% | 100% | 100% |
| Citrine Keep, Deadly | 36-47 | 0% | 0% | 0% | 0% | 83% |

**Kit** is bought in steps, and the number of steps of each kind is capped at level + 1. So a new level opens up more kit as well as more health and attack.

| | Step 1 | Step 2 | Step 3 | Step 4 | Step 5 | Step 6 | Step 7 |
|---|---|---|---|---|---|---|---|
| Sharpening (+1 attack) | 45 | 95 | 180 | 320 | 500 | 770 | 1,150 |
| Padded jerkin (+6 health) | 45 | 95 | 180 | 320 | 500 | 770 | 1,150 |
| Buckler (+1 defence) | 70 | 140 | 260 | 450 | 720 | 1,100 | 1,600 |

Oak club 55, short spear 55, healing draught 18.

**Packs** limit what comes home. A slot holds 40 coins, 5 gems, or 5 of one find; each weapon and each draught takes a slot too. Finds from the treasure at the end need no slot, so gold cannot crowd them out.

| Pack | Slots | Price | Most gold home with one weapon |
|---|---|---|---|
| Belt pouch | 3 | given | 80 |
| Satchel | 5 | 60 | 160 |
| Backpack | 8 | 280 | 280 |
| Explorer's pack | 12 | 700 | 440 |
| Carrying frame | 16 | 1,600 and 3 spider silk (trader improved once) | 600 |
| Travelling trunk | 20 | 3,250 and 5 frog skin (trader improved twice) | 760 |

**Morale** runs from 0 to 100 and starts at 70.

| What happens | Morale |
|---|---|
| Carried home | -22 (less for an optimist, more for a worrier) |
| Called back | -6 |
| A win | +8, or +18 the first time a dungeon is beaten |
| A new level | +20 |
| In bed | +6 a minute |
| A drink at the bar (6 gold, two minutes) | +22 |
| Idle at the tavern | drifts towards 70 at 1.5 a minute |

Under 45 they are shaken: 12% weaker until back up to 60. Under 20 they are worn out: 25% weaker, will not go, and see to their own rest. At 85 and over they hit 5% harder.

## What buildings cost

Buildings are dear on purpose: each is several good runs' worth of gold, and none costs under 1,000 (since 0.0.22: before that, a few hours away paid for several at once). With one adventurer the whole town takes 8 to 10 hours of play; with three, about 7. A run of the first dungeon brings home at most 80 gold with a belt pouch; the long dungeons bring 300 or more once the pack is big enough.

| Building | Cost | What it gives |
|---|---|---|
| Outdoor area | 1,000 | Sketching: a restful skill that improves with practice and leaves them calmer for good |
| Blacksmith | 1,000 | Sharpening past the first step; nine weapons, bought back at half price |
| Armourer | 1,200 | Padded jerkin and buckler past the first step; helmets, gloves and boots |
| Park | 1,200 | A walk (morale, a little health), exercise (limber for 20 minutes), the park cat (morale) |
| Trader | 1,400 | Buys finds; sells the backpack, explorer's pack and charms; retail therapy |
| Herbatorium | 1,800 | Draughts for 12 gold instead of 18; brews one from 3 glowcaps; tonics and teas |
| Tavern loft | 2,000 | Two more beds, so two more adventurers |
| Library | 2,200 | Reading: knowledge of a creature without fighting it |
| **Everything** | **11,800** | |

The tavern itself is there from the start: bed (free), a hot meal (8 gold), a drink (6), an evening of talk (free). The innkeeper sells draughts and the satchel (until 0.0.19 also the first step of each kind of kit, which now needs the blacksmith or armourer).

What the trader pays for finds: glowcap 4, crystal shard 8, beetle shell 10, bat wing 10, spider silk 12, spore cap 12, wasp wing 16, frog skin 18, crab claw 20, fire scale 24, lamp glass 28, golem brick 34.

## What the shops sell

The lists are in `src/sim/gear.js` (`WEAPONS`, `WORN`, `TONICS`) and `src/game/buildings.js` (`TEAS`, `SHOPS`).

| Shop | Goods |
|---|---|
| Blacksmith | Oak club, short spear 80. Iron sword 240, iron mace and boar spear 300 (+1 attack). Quick dagger 400 (swings 19% faster, level 2). Steel sword 850, war hammer and long pike 950 (+2 attack, level 3) |
| Armourer | Leather cap 70 (+3 health), spore mask 135 (spores do no harm), iron helm 320 (+8 health, level 2). Grip gloves 120 (swings 6% faster), iron gauntlets 340 (+1 defence, level 2). Walking boots 90 (8% faster), studded boots 110 (webs hold half as long) |
| Trader | One charm each: lucky coin 165, spyglass 135, warm scarf 105, field guide 150, hidden purse 130 |
| Herbatorium | Tonics for one run: stone, fire, bear 25, swift 15. Clear-head tea 5 (sobers), calming tea 18 (low mood up to 60) |

Weapons and armour by tier:

| Tier | Level | Shop must be | Weapons | Armour |
|---|---|---|---|---|
| I Plain | 1 | built | club, spear 80 | cap 70, gloves 120, boots 90, wool cloak 75 |
| II Iron | 1 or 2 | built | 240 to 400, +1 attack | helm 320, gauntlets 340, soft boots 300, quilted cloak 340 |
| III Steel | 3 or 4 | built | 850 to 1,200, +2 attack | helm 750, gauntlets 820, boots 780, waxed cloak 780 |
| IV Fire-steel | 4 | improved once | 3,400 to 3,600 and finds, +3.5 attack | 2,900 to 3,250 and finds |
| V Citrine | 5 | improved twice | 13,500 to 14,400 and finds, +5.5 attack | 10,800 to 11,700 and finds |

| Shop | First improvement | Second improvement |
|---|---|---|
| Blacksmith | 4,500, 4 beetle shell, 6 crystal shard: fire-steel weapons | 15,000, 4 golem brick, 4 fire scale: citrine weapons |
| Armourer | 4,500, 4 spider silk, 4 beetle shell: fire-steel armour | 15,000, 4 golem brick, 4 crab claw: citrine armour |
| Trader | 4,000, 4 bat wing, 3 wasp wing: 16-slot pack, better charms | 12,500, 3 lamp glass, 4 frog skin: 20-slot pack, phoenix feather |
| Herbatorium | 4,000, 4 spore cap, 8 glowcap: draughts heal 22, strong tonics | 12,500, 3 lamp glass, 4 wasp wing: draughts heal 32, hero's tonic |

Five things to wear are only given for quests: the beekeeper's hat, wayfarer's boots, patchwork cloak, little brass bell, and ring of the seven hills.

Worn things go on head, hands, feet, back, or as the one charm, and take no pack slots. A new one for the same place trades the old one in at half its price. A weapon's attack counts only while it is in hand; a better one takes the pack place of a lesser one that deals the same blow.

Measured at level 1 with all the kit that level allows, knowing the creatures, 20 runs each: changing the three plain weapons for iron ones takes Sporefall from 65% to 95% and Spinner's Deep from 80% to 85%. Adding cap, gloves, boots and coin takes Spinner's Deep to 100%.

## Quests and hidden places

Ten people have three quests each, given in order. Four can be under way at once. Each belongs to one dungeon: things to find, somebody to bring home, or a named creature half as big again as its kind. Things found count only if the adventurer gets out. Rewards run from 70 gold in Glowcap Hollow to 1,300 gold and 4 golem bricks in Citrine Keep. Once all three are done, that person asks for them again after 20 minutes, for half the gold and nothing to wear.

| Who | Where | Dungeons |
|---|---|---|
| Jory, Farmer Dill, Hettie, Agnes | the town and its fields | 1 to 8 |
| Orla, Brother Moss, Nan Pike, Ivo | the old orchard, the hidden shrine, Nan's cove, the stone circle | 1 to 11 |
| Celeste, Captain Rusk | the Painted Hills | 6 to 11 |

The other hidden places are the quiet meadow, the glass lake and the painters' garden. Each place pays 10 to 50 gold, most with gems or finds, the first time it is explored.

## Town score, and who it draws

The town scores one point for every building standing, the tavern included (so 1 to 9). Each new building clears the notice board and puts up three newcomers. Their levels rise slowly with the score, and one of them always has the skill that score brings.

| Score | Newcomers' levels | Skill that first turns up | What it does |
|---|---|---|---|
| 1 | 1, 1, 1 | Gentle soul, Sharp eyes, Fast feet, Tough as oak | frees moths; learns twice as fast and spots cracked walls; walks faster; +4 health |
| 2 | 1, 1, 2 | Strong arm | +1 attack |
| 3 | 1, 2, 2 | Born lucky | twice the lucky blows |
| 4 | 2, 2, 2 | Light on the toes | slips one blow in six |
| 5 | 2, 2, 3 | Carries plenty | +2 pack slots |
| 6 | 2, 3, 3 | Knows wounds | twice the mending between floors, for the whole party |
| 7 | 3, 3, 3 | Well read | already knows the common creatures |
| 8 | 3, 3, 4 | Old hand | +1 defence |
| 9 | 3, 4, 4 | | |

A newcomer costs 180 gold, plus 45 for each of the better skills, plus 210 for each level above the first (three times the old price since 0.0.24). There are five adventurers at most: the tavern sleeps three and the loft adds two.

## Going down together

Whoever is sent leads; others at a loose end can go along. Companions walk in the leader's steps until there is a fight. Then each picks a creature of their own and goes for it, and a blow carries on through up to two more behind it. Creatures spread out over the party. A companion at no health drops out. A leader at no health is helped up by the fittest companion, who gives half of the health they have left; the run is lost when nobody is fit to do that.

| Going in | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| The dungeon's rating | x1 | x2 | x3 | x4 | x5 |
| Creatures | x1 | x3 | x4 | x5 | x6 |
| Each one's health and attack | 100% | 90% | 90% | 90% | 85% |
| The boss's health (a few bosses differ: `among` in `MOBS`) | x1 | x2 | x3 | x4 | x5 |

| | |
|---|---|
| Party power | Everyone's power added up, against the rating for that many |
| The boss | Calls for help three times, as many each time as there are adventurers |
| Experience | Each earns about a tenth more than going alone |
| Gold, gems, finds | As many shares as there are adventurers. Gold is split for the walk to the pot; gems and finds go with the leader |
| Pack | The leader carries for everyone: their own slots plus each companion's free ones |
| Measured | `node tools/party.mjs`: at the same power each, parties win about as often as one alone, or somewhat more, and take about as long |

The numbers are `CROWD` in `src/sim/run.js`. A run alone is not touched by any of it.

## Bosses and armour

Any boss can win on a bad day. Its blows vary widely, and some are crushing blows that take a share of the victim's whole health, however strong they are. Armour of the right tier on head, hands, feet and back halves that share. Lower tiers and missing pieces count for part. A harder setting asks for one tier more.

| Dungeons | Armour the boss calls for |
|---|---|
| Glowcap Hollow, Mossback Burrow | Plain |
| Dusk Depths, Spinner's Deep, Sporefall | Iron |
| Rosestone Cellars, Peachstone Steps, Turquoise Cistern | Steel |
| Orange Kilns, Lilac Vaults, Citrine Keep | Fire-steel |

How often the boss beats somebody going alone on Normal (`node tools/boss.mjs 0 80`). Both columns have the same power, so the difference is the armour alone.

| Power, against the top of the rating | No armour | The whole set |
|---|---|---|
| The same | 24% to 65% | 4% to 50% |
| A third more | 6% to 33% | 0% to 14% |
| Four fifths more | 1% to 21% | 0% to 3% |

## The walk to the pot

When a run ends, won or lost, nothing is in the pot yet. Each adventurer walks back along the trail (26 to 72 seconds, by dungeon) and tips their share in; that is when it counts. On the trail they cannot be sent or given time off, and nothing mends. It happens whether the game is open or not.

## What is built so far

- The level curve and the health and attack growth above (`src/sim/run.js`).
- The five dungeons of level 1: Glowcap Hollow (about 1 minute), Mossback Burrow (2), Dusk Depths (5), Spinner's Deep (10) and Sporefall (15), each with its own shape, look and rating.
- Power, kit, weapons, packs, knowledge of creatures, working styles, morale and plans, as described above.
- A level and gauge in the dungeon window and in the town's roster, and fireworks on a new level.
- The Painted Hills: six dungeons for levels 2 and 3, with jumps, traps and hidden rooms.
- Five tiers of gear, shop improvements, harder settings, quests and hidden places.
- Not yet: dungeons for level 4 and up, the map of the continent.
