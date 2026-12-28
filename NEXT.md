# Where the work stands, and what to do next

Written 8 December 2026, when work was paused. Read this first when picking the game up again, and keep it current.




## Bug sweep, 11 December 2026 (after 0.0.45, not released yet)
Four read-throughs (run sim, game state, town page, dungeon page) and every page opened in the app. Fixed:
- Run: a boss dodge in mid-air (dropping to a lower ledge) dropped the hero's route and left them hanging for good, a run that never ended. Poison on creatures carried over to the next floor (killed them there, split slimes onto the new floor). "Fresh from exercise" was lost at the first level-up, and power was worked out without the adventurer's own weapon levels. "Treasure found" left out the Hard pay rate and hunt/mini creatures' real worth.
- State: a run home with gems and no gold paid the gems twice. A companion who dropped out lost what they had left at the mouth last time. Clock put back: everything now moves back with it (runs and beds stood still). Sleep after a long time away counted the whole absence, even for a 90-second patch-up. Two runs ending out of order moved a dungeon's monster count back in time.
- Town: every 10 seconds the settled dungeons' decorations were taken down (and the whole shadow map redrawn), back at the next change. Replaced guards are now freed.
- Dungeon page: reopening a window one floor down slid the hero down a rope from nowhere. Right- and wheel-clicks pointed and spent the god hand. One error in a frame stopped the picture for good (dungeon and visit pages). The lights of a joined floor were looked up by walking the whole floor every frame. The browser build kept each run's 1024 shadow map. Old goats', companions' and hero sprites are freed between runs. Glows given as a colour, not a name, came out white with 11 warnings (Garnet Citadel moon windows).
Not done: freezing the town's 1,100 still objects' matrices (the reviewer's recipe: scene, town.group, inside/upper/fade/plot/secret groups matrixAutoUpdate=false, then updateMatrixWorld(true) after build and after defences/cages/flags are added). Not yet measured; worth it only if the town frame is slow on the iPad.

## PAUSED 10 December 2026: where the work stands, and the plan

Paused at the user's request, picked up again the same day for step 1 and a speed pass. Everything below is on `main` and pushed. 0.0.37 (11 December 2026) renames dungeon 20 from the Star Road to the Star Reaches, at Mirko's word (too close to Rainbow Road in Mario Kart). The release before it is 0.0.36 (10 December 2026): the Guide, the new creature art and area four, the Far Wilds (see the sections below). Before it, 0.0.35 (10 December 2026). 0.0.34 holds everything in this section; 0.0.35 followed within the hour with two things the release check of 0.0.34 turned up (see the end of the speed pass below). All checks pass (`npm test`).

### Done since 0.0.33, released in 0.0.34
- Newcomers come stronger at level 1 (`NEWCOMER_KIT`), and at higher levels only once a dungeon beyond the bridge is won (see the section below).
- The player's hand in a dungeon, with Nudges on (`src/dungeon.js`, `point`, `lift`, `setDown` in `src/sim/run.js`):
  - the pointer is an animated pink hand (`handFrames`), brighter and quicker over something it can touch (`hotFrames`, `overThing`);
  - a click points at a place (`nudge('point:x:y')`): the adventurer answers from the user's own lines (`BARKS.pointed`, `pointTrap`, `pointBoss`, `pointMob`, `pointThing`, `pointArrive`), stops a moment if nothing is pressing, sees a trap that is pointed at, and may walk over to a ladder or a chest (`goSee` in `plan`);
  - a tap on the adventurer gets a line of their own personality (`poked` in `BARKS` and in every voice of `VOICE_LINES`);
  - holding the button on them picks them up, wriggling, safe from harm, for at most 5 seconds and not again for 10; let go, they are back where they were (`lifted`, `dropped` lines). The same in the village (`lifted`, `groundAt` in `src/townwin.js`), where it is only for show.
  - The god hand, from the trader (`GOD_HAND` in `src/sim/gear.js`, `hero.hand`): a click on a creature strikes it for twice the adventurer's blow, 2 times a run at level 1 and one more for each of 5 levels (2,500 to 100,000 gold). The count is shown over the pack.
- Two windows on one dungeon now agree about its monsters (`rec.status.kills`, `monstersLeft`).
- The last monster of a dungeon ends the run there and then (`rec.left`, `popLeft`, `settledHere`), and the report card opens with DUNGEON SETTLED, fireworks, and what can now be done there. Less than one monster counts as none (`lower`).
- Building takes time (`BUILD` in `src/game/state.js`: 300 seconds with the game open, 12 times as long closed; `game.works`, `begun`, `raise`). The plot's name tag counts down, and the plot card and the Beds card say how long is left. The checks set `BUILD.seconds = 0` except for the one that tests it. Shop improvements and residents' houses still go up at once.

### Seen on screen on 10 December 2026, and what was put right (step 1 of the plan is done)
Everything in the old "not seen" list has now been looked at in a real window (the hand itself is a mouse pointer, which a screenshot cannot hold: its frames were drawn out to a picture instead). Put right:
- The notice board's ribbons were blank: the line that draws a newcomer's name and power had slipped into the comment before it (`src/townwin.js`).
- A plot being built showed no countdown unless the pointer was on it; the tag now always shows ("Library: building 2:25").
- A worn-out sleeper's time read "539:18"; times of an hour or more now read "8:59:19" (`clock`).
- The top buttons (Menu, Quests, Go to, sound) were drawn over an open card and hid its close cross; they are left out while a big card is open.
- The Kit page was cut off at the foot on a window about 825 to 1010 pixels tall; it now drops the lettering one size when it does not fit (`sheetSmall`).
- "God hand 2/3" was drawn on top of "Pack 2/3"; it sits a line higher (`src/hud.js`).
- A run that settles a dungeon graded "Monsters beaten 2/8  D"; it now reads "3, the last of them" and scores full marks. Its report card no longer offers Send again (it says "Settled: no monsters left").
- A tap on the adventurer never poked them: it lifted them and left them hanging until the next click (the tap was hung on the timer, and in a browser a timer is a number). Fixed with `holdTap`.

### The speed and tidiness pass, 10 December 2026
Measured with the new `--profile=<file>` flag of the test rig (main.js), and with `window.__gl`, `window.__scene()` in the dungeon and town pages.
- Lettering is painted once per string into a small canvas and stamped after that (`drawText` in `src/hud.js`, `inked`). Work for one frame: town 4.0 ms down to 2.2 ms, first dungeon 1.7 ms down to 1.1 ms.
- The dungeon's stone is built in pieces 16 blocks square (`CHUNK` in `src/world.js`) so only what is on screen or in the lantern's reach is drawn. The Obsidian Spire drew 3,000,000 triangles a frame; it now draws 290,000. The picture is the same to the pixel.
- The first frame of a scene draws everything, in view or not (`lens.warm()` in `src/post.js`), behind the loading screen. Before, 15 shaders were built in the first second of play in an area 3 dungeon, which was a stutter.
- See-through flat sheets (sprite glows, light rays, cobwebs, mist) are drawn in one pass, `forceSinglePass`: three.js drew each twice and re-keyed its shader each time.
- A dungeon or village shown in a frame over the town now stops listening to the desk and gives back its graphics when the frame is shut (`__bye`, `hear`; `onChange` now returns a way to stop). Before, every frame ever opened was called twice a second for as long as the town stayed open, and its scenery was never freed.
- Sprites, shadows and threads give their shapes back when a creature dies or the floor changes (`PixelSprite.dispose`).
- The title page no longer builds the whole post-processing chain, loads six sprite sheets, or carries two empty full-window canvases, none of which it used.
- Found by the packed app's smoke test, and in 0.0.35: a big dungeon opened on a black screen saying "Floor 1" for about 15 seconds. The first frame after a long load can carry a time from before the load, so the time step came out as minus 15 seconds and the fade-in veil went up to 34 (`dt` in the four frame loops is now never below 0). It had been so since the High Crags were added. Pictures of area 3 from the test rig before this fix are all black: do not trust them.
- The stored light for each brick corner asks only the lights near it (`lightsNear` in `src/world.js`). The Obsidian Spire took 16 seconds to build and now takes 4; every floor change is quicker by the same share.
Left alone on purpose, worth a look one day: the blow's held breath is counted down twice a frame (`src/dungeon.js` and `src/view.js`), so it lasts half as long as written, and mending it would change the feel; `src/gemtitle.js` is no longer used by anything (ask before deleting); a few unused imports and copied helpers (`cycle`, `shorten`, `rngOf`); the town page moves 1,100 objects' matrices each frame though most never move.

### The plan: what the user has asked for and is still to do, in the order I would do it
1. DONE 10 December: look at everything in the list above on screen, and fix what is wrong.
2. DONE (not released yet, see "The Guide" below). A game wiki that opens in a corner of the game: the settled-dungeon notes, every shop and every item with an explanation (build it from `BUILDINGS`, `WEAPONS`, `WORN`, `TONICS`, `PACKS`, `DRAUGHT`, `GOD_HAND`, `doesArm`, `doesWorn`), tiredness, morale, the hand. A "Guide" button by Menu, a card with pages; cards can already be dragged.
3. Rename "Nudges on": the user finds it makes no sense. Suggested "Step in: on/off" or "Help: on/off", with a line saying what it allows; not yet chosen by the user.
4. A ceremony stage with flags: awards for adventurers who have served so many hours, given at a small public ceremony that lifts morale. Needs hours served kept for each adventurer.
5. The Suburb of Heroes: dear houses for the player's adventurers on a path from the village, bigger than the residents' houses, with the heroes seen moving about inside; and a furniture shop there, Dioramaikea, with a joke blue-and-yellow sign of our own drawing (not a copy of the real one). A late-game money sink.
6. Town levels, the counting house and the university with spells: on the branch `work/town-levels`, brought up to 0.0.29 but not to today's `main` (shop levels, tiredness and building time have all touched the same files since). Its own plan is at the top of `NEXT.md` on that branch.
7. Smaller things said in passing: the level list in a shop can be cut off at the edge of the window when the card has been dragged there; the user sometimes needs several clicks to buy in a shop (no fault found; the wider buttons of 0.0.33 may have cured it: ask); the Kit page has no way yet to go to the next adventurer (asked for with town levels).

## The Guide (built 10 December 2026, released in 0.0.36)

A "Guide" button left of Menu on the town page opens a parchment card in the top right corner: the game's own wiki,
18 topics and about 80 pages (Back, More, the mouse wheel, Contents). It can be dragged by its paper, cannot leave
the window, and stays open over a shop or a Kit page (its buttons come first, so nothing under it is pressed; Escape
closes the card under it first, then the Guide). The user asked for it to be "fun, informative and colourful", with
"more colours and pictures" and "all the objects" shown, so:

- every topic has its own colour (header band, section ribbons, names) and its own picture on the contents page;
- every thing has its picture, all of it art the game already has: the goods sheet (everything the shops sell, finds,
  quest things), the sprite sheets (creatures, bosses, pets, shopkeepers, quest givers, heroes: these move), and the
  folk, animals and flowers of `src/folkart.js`. Nothing was drawn anew, so nothing can go stale;
- figures and telling words are picked out in colour (gains green, losses red, plain numbers blue, "Needs ..." red-brown,
  slash / bash / stab each in its own colour, the five metals in theirs);
- drawings made for it: six adventurers walking, the morale bar with its bands, the tiredness bar filling, a goat
  walking along the foot of the contents page;
- new pages: Creatures (every creature and boss, what hurts it, where it lives), Finds (what each sells for, where it
  comes from, what needs it), the whole dungeon list by area, skills, ways of working, personalities, quest givers.

- `src/guide.js`: the words. Every topic builds its entries from the game's own tables, so a price changed there is
  changed in the Guide. No drawing in it. A new feature, shop item, creature or dungeon needs nothing done if it is
  in a table the Guide already reads; a new kind of thing needs its paragraph here. The entry forms are at the top.
- `src/guide-data.js` is MADE by `node tools/guide-data.mjs`: each dungeon's floors, creatures and bosses (it builds
  every dungeon, too slow for the game). `npm test` fails if it is out of date: **run the tool after adding or
  changing a dungeon** (area 4 will need it, and `AREAS` in `src/levels.js` gives the Guide its area headings).
- `src/guidewin.js`: the card, the picture painter (`paint`), the colouring of words (`tinted`), the page layout.
- `src/personalities.js`: the personalities table, moved out of `src/hud.js` so the Guide can be read without a browser.
- `tools/guide-text.mjs` prints the whole Guide as text; `--check` (part of `npm test`) fails on "undefined", "NaN",
  a thing without a picture and the like.
- Test aids: `&guide=<topic id>&gpage=<n>` opens it (`&guide=` for the contents), `window.__guide` is its state.
- Left for later: the Guide button is hidden while a big card (shop, Kit, notice board) is open, as the other top
  buttons are, so it has to be opened first; there is no Guide in the dungeon window; buildings, defences and
  decorations have no pictures of their own (they borrow a shopkeeper, a flower or a coloured gem); the herbatorium's
  own shop text still says "draughts heal 22 / 32" (`UPGRADES.herbs[].gives`), from before draughts healed a share.

## Built 10 December 2026, after the Guide (released in 0.0.36): new enemy art, the creature note, weapons in hand, the orders mark, the belt

**Enemy art.** Every creature and boss (28 sheets) and the chest are now painted by `tools/creature-art.js` with the small
painter in `tools/paint.js`: smooth shapes shaded in five tones from the top left, coloured outlines, twice as fine as
before (`pxPerUnit: 32`; the adventurers and the folk are still 16). `npm run art` runs `make-art.js` and THEN
`creature-art.js`, so the new sheets win; the old drawings of the same creatures are still in `make-art.js` and
`tools/area3-art/` and are simply overwritten (they can be cut out one day). `node tools/creature-art.js slime bossBat`
writes only those sheets. A boss is its creature drawn large through `pen(f, ox, oy, k)` with a crown or more detail
where `g.k > 1.5`; the golem and the four lords are one posable figure, `titan(g, pose, LOOKS[id])`. Animation NAMES are
what `src/view.js` asks for and must stay; frame counts and sizes are free (the sheet's `anchorX` / `baseline` say where
the creature stands). Anything that draws a sheet in 2D must allow for `pxPerUnit` (the Guide's `paint` and the atlas do).
The mimic's first frame is the chest's own drawing, so nothing gives it away.

**The creature note.** Pointing at a creature in a dungeon (`creatureTip()` in `src/dungeon.js`, drawn by
`creatureNote` in `src/hud.js`) shows its name, health, what it is weak to, what glances off, whether the adventurer
knows it, and whether the right weapon is in hand, in the pack, or not carried. On a tablet a tap on a creature holds the
note for 3.5 seconds. A mimic that has not woken has no note.

**Weapons in hand.** Each adventurer look has two more sheets, `hero<look>_bash` and `_stab` (a club, a spear), made in
`makeHero`; `dress()` in `src/view.js` swaps the sheet on the `'equip'` event. Changing weapon is always spoken
(`weaponWords` in `src/sim/run.js` waits for a quiet moment so that it talks over nobody). They still change only for a
creature they KNOW (or after a blow glances off): that is the learning system, left as it was.

**Sticking to orders.** `run.orders = { given, kept }`. Every click of the god hand on a creature, a trap, a thing to
look at, a secret, a potion, a weapon or "retreat" is an order; it is kept when the creature dies, the thing is reached,
the secret is opened, and so on. The report card always has the row: a mark and "16 of 20 done", or "no orders given"
(which weighs nothing).

**The stout belt.** The first thing on the innkeeper's shelf from day one: 100 gold, +1 attack and +6 health, which is
1 more power; one for each adventurer (`BELT` in `src/sim/gear.js`, `hero.belt`).

## AREA 4, 10 December 2026 (released in 0.0.36): all four dungeons are built

Read `src/area4/README.md` first. It says how an outdoor dungeon is put together.

- Built: dungeon 17 (7 floors, up to 500 x 83 blocks, runs of about 35 minutes; with dark tunnels and caverns under the roots, lit by lanterns, asked for by Mirko on 10 December), creatures wolf, owl, toadstool, mossback,
  boss The Stag of the Old Wood (calls two wolves), five mini bosses (The Grey Mother, Old Lichenback, The Night Watcher,
  Redcap the Elder, The Pale Howler), outdoor look (sky, far tree lines, trees, logs, hollows, glades), area "The Far Wilds".
- Built: dungeon 18, The Wave Rock Desert (`d18.js`, `desert4.js`): scorpion, cobra, vulture, clay guardian, boss The Scorpion Queen; wave rock, clay city, buried city below.
- Built: dungeon 19, The Cloud Fields (`d19.js`, `cloud4.js`): floating land, rainbow bridges, leaps between small clouds, whirlwinds that lift, long safe falls onto deep cloud, storm floors with rain and lightning; cloud sprite, sky ray, spark, hail giant, boss The Thunder Roc (calls two sparks).
- After 0.0.37's rename (same day, at the user's asking): more creatures in the Star Reaches (30 to 40 a floor outside) and each one weaker; moon mite, star jelly and void eye drawn twice as large; new flying creature, the star moth (bat mind); hop rocks bob (`area4.bob` in the theme, `world.bobAt` for the view) and the loose rocks under them tumble; new room `rocklift` (to the game a ladder with feat `lift + ride`; `space4.js` draws a rock that carries the adventurer); brighter stars in layers that drift and shift with the camera, shooting stars (scenery frames now get `(t, cam)`); the camera's far limit grows with the zoom (black screen at full zoom out); the zoom eases fast after the player's own input (`glide` is only the opening zoom); the creature note sits above the creature and the adventurer; `level=` option for the stand-alone dungeon.
- 0.0.38 (not released), the Cloud Fields at the user's asking: creatures 30 to 40 a floor and weaker, mostly flyers, new bird the storm swift (wasp mind); rooms `cloudlift` (the rocklift, drawn as a cloud), `bounce` (a ladder with feat `bounce`: climbed four times as fast in run.js, shown as a throw in view.js, a pink cloud that squashes in cloud4.js) and `highwalk` (one-block slabs over a void, spire tops under them); `bob: 0.3`; cloud4.js has drifting cloud layers and mist (`driftBank`), light rain showers on fair floors, far peaks and spires (kept at z -11 to -20: farther off the depth blur turns them to smudges). Also 0.0.38: a clicked ladder is climbed end to end (`goVia` in run.js).
- Built: dungeon 20, The Star Reaches (`d20.js`, `space4.js`): asteroids, star trails, small planets to climb over, black holes that carry up or down, long drifts; moon mite, star jelly, void eye, drone, boss The Warden of the Ship. Floors 6 and 7 are inside the star ship: area three's rooms in a theme of their own (`ship`, a floor's own `theme`).
- All four dungeons of area 4 are built (10 December 2026). Left: a fourth island in the town; lines for the new creatures; sounds for thunder, wind and black holes.
- A critic looked at the levels and the creatures before the release (two reviewers, pictures only). Done from it: a vulture of its own (it was an owl in other colours), a drone with a round head and one red slit (it was the Warden in grey), ice spikes on the hail giant, a darker scorpion, a bigger cobra hood, a paler moon mite; the wall behind the path is darker and cooler in the wood and the desert (`area4.back`); planets are shaded and have a rim of air; black holes are bigger; stars, lightning and the black holes' rings are written to depth so the blur leaves them sharp (anything with `depthWrite: false` is blurred as if far away); warmer lamps in the star ship. Not done from it: the Scorpion Queen's frames barely differ, the four golems still share one body, the wood's soil is one flat brown.
- OLD NOTE, kept for the record. Still to do for area 4 was: dungeon 20 (space), with rooms, creatures, mini bosses, a boss and
  a look of its own; new hazards (lightning, tornadoes, black holes); a fourth island in the town; lines for the new
  creatures in barks2.js; the critic has not scored the new creatures or the wood; power and pay were set by eye
  (power 34 to 54, tough 6.6); not tried on the laptop or iPad (floors are half as big again as area three's).
- Test: `npx electron . "--shot=_shots/x.png" --solo "--query=dungeon=17&floor=3&zoom=0.6&cam=196,46&mute=1&name=Wren&kit=9,9,9" --shot-delay=24000`

## The brief for AREA 4, asked for on 10 December 2026: four outdoor dungeons (17 is built, 18 to 20 are not)

The user's brief, in their words: "4 more beautiful stunning dungeons in an area 4. This time they are going to be
outdoor dungeons." "Each one will be a different natural dungeon." "Each dungeon will have its own types of enemies
and at this stage, a boss and some mini bosses. Make them even more beautiful than the area 3 dungeons. Lavish them
with detail and beauty. This will be the last dungeons for now. They should be very large."

1. **A tangled forest.** "Pathways running through a forest, with drops to lower forest levels, vast chasms, with
   logs over them."
2. **A desert.** "Natural tunnels, wave rock formations, ancient clay city structures that the adventurers navigate
   through."
3. **The clouds.** "Long falls through the sky, clouds that serve as platforms, thunderstorm sections with lightning
   and thunder, and tornadoes."
4. **Space.** "Small floating planets, asteroids that serve as platforms and black holes to navigate through. This
   will be full of star trails that you can walk through and will end inside a big spaceship maze."

What that means for the work (my reading, not the user's words): new creature kinds for each dungeon with their own
sprite sheets, a boss each and mini bosses (a new thing: area 3 has one boss a dungeon); open sky instead of a cave
roof, so the stone-and-ceiling look of `src/world.js` needs an outdoor mode; new hazards (falls between forest
levels, lightning, tornadoes, black holes); a fourth `AREAS` entry, a "Go to" button and a fourth country map; then
`tools/guide-data.mjs`, the balance of power and pay, and the area three tests copied for area four. Area 3
(`src/area3/`, `tools/area3-test.mjs`) is the model. Pictures of area 3 from the rig before 0.0.35 are black: do not
trust them. Ask the user before starting: it is a very large job and they said "next I will get you to".

## Version 0.0.34: newcomers come stronger, not at a higher level

The user found that level 2 takes a long time to reach, so a level-2 newcomer on the notice board was worth too much. Until a dungeon beyond the bridge has been won (`far` in `fillOffers`, `src/game/state.js`), every newcomer is level 1 and the better ones bring work already done on their gear (`NEWCOMER_KIT`: up to two steps each of sharpening, jerkin and buckler; the poster shows their power). After that they come at higher levels, as before. The price goes by how good they are either way.

## Version 0.0.33: tiredness, beds one at a time, the tavern upstairs, easier clicking, cards that can be dragged (and dearer weapons, the monster box, the pack by hand, 200 monsters in Glowcap Hollow)

- Tiredness (`TIRED`, `sleepNeed`, `sleepLeft`, `Game.tire`, `Game.sleepOff` in `src/game/state.js`): four hours down the dungeons fill `hero.tired` (0 to 100). A full bar makes them `weary`: they take themselves to bed and cannot be sent until it is all slept off, which takes their own `hero.sleep` hours (7 to 9, by name), a quarter of an hour less for each level past 4, never under 5. Any time in bed before that brings it down at the same rate, and being sent to bed by the player keeps them there until fresh. Sleep is real time: what the 4-hour cap on time away leaves out still counts in bed. A standing order waits for them to wake.
- On screen (`tiredBar` in `src/townwin.js`): a sliver under each morale bar in the list, a full bar on the Kit page; pointing at either says how much longer they can go and how much sleep they need. A weary adventurer has no Send button and reads "Asleep, worn out".
- Beds: the loft is gone as a single purchase. `act('build', ['loft'])` buys the next bed (`BED_COSTS` 1,000 then 1,500; `bedsBought`; `nextBed` and `extraBeds` go to the pages). The first builds the upstairs. A loft from an older save counts as both beds.
- The tavern (`src/tavern.js`): with an upstairs the two beds in the corner of the room below give way to a staircase (`inside.upstairs(on)`), and `buildTavernUpstairs` is a room under the roof with five beds where everybody resting sleeps. In `src/townwin.js` `floor` is 0 or 1 inside the tavern; an Upstairs/Downstairs button at the top, and the staircase and the stairwell are places to click. `?place=inside&floor=1` opens it for a picture. Seen in the rig, both floors.
- Clicking: a place's name tag is now somewhere to click (`siteTags`, `siteUnder`), places reach a little beyond their edge, and every button counts for 3 lettering pixels round it (`Hud.click`), but never a button hidden behind the card the pointer is on.
- Cards can be dragged: press on any empty part of a card (a shop, the Kit page, the hall, a small card) and move it (`cardDrag`, `chosen.dx`/`dy` in `src/townwin.js`; the card is drawn shifted, the pointer shifted the other way while it draws, its buttons and its click-outside box moved after). Going from one shop to another keeps the place. `?shop=smith&dx=120&dy=-30` opens one moved, for a picture. Known flaw: near the edge of the window the levels list that follows the pointer can be cut off, and the dimming behind a shop moves with it.
- Pace with tiredness (`tools/playthrough.mjs`): alone, armourer at 6.9 hours and little more in 16; three adventurers, the whole town by 17 hours (10 without tiredness).
- The rig: the town page can take three or four minutes to give its first picture when the user's own game is running. Give `timeout` 280 seconds, not 60.

## Version 0.0.32: levels for everything in the shops

The user chose: lots of separate things, each with its own levels, dear, and slow to climb.

- Every weapon with attack or speed of its own, and everything worn that is bought, has five levels (`src/sim/gear.js`: `LEVEL_PART` 0.4, 0.6, 0.8, 1, 1.25 of what it does; `LEVEL_COST` 0.3, 0.8, 2.2, 6, 16 times its price). Buying it gives level 1. `hero.lv = { ironSword: 2 }`; whatever has no level written down is at 4, full strength, so older saves lose nothing. `armAt`/`armOf`, `wornAt`/`wornOf` give a thing at its level; `doesArm`/`doesWorn` put that in words. A plain club or spear has no levels (`levelled`). Gifts from quests have none.
- A pack grows a slot at a time (`PACKS` now has 18 entries, 3 to 20 slots; `OLD_PACKS` moves older saves across, `hero.slotPacks` marks it done). The innkeeper sells up to 5 slots.
- A healing draught gives back a tenth of full health, and a tenth more for each level an adventurer buys (`DRAUGHT`, `hero.draught`, up to 50%; the herbatorium's own level limits how far). Somebody from an older save starts at 30%. A weak draught counts for less in the power number (`draughtWorth`).
- The shop shows the next level of whatever they have, and pointing at it lists every level with what it does and costs (`steps` on each item of `shopList`; drawn in `shop` in `src/townwin.js`). Seen in the rig for the blacksmith.
- "Try again for 8 hours" is gone; four hours is the most. The loading screen says "Can take a while after updates."
- Pace, eased at the user's wish (`tools/playthrough.mjs`, which now keeps 60% of its next building's price back, or it buys cheap levels for ever). What was holding the start back was not gear but draughts: stronger ones cost up to four times as much each, and two a run ate the income. Now `DRAUGHT.price` runs 0.6 to 2.4, the first levels of everything are cheap (`LEVEL_COST` 0.2, 0.5, 1.5, 5, 16; `LEVEL_PART` 0.5, 0.7, 0.85, 1, 1.25) and the top ones dear. Alone: blacksmith at 1.8 hours (1.1 in 0.0.31), armourer 6.1 (3.0), trader 10.5 (5.5), about half the runs won. Three adventurers: blacksmith 1.0 (1.0), armourer 5.1 (3.3), trader 6.1 (4.0), whole town by 10 hours (7), first fire-steel thing at 21.7 hours (8.1).
- NOT seen on screen: the Kit page with levels (the rig hangs on `sheet=1` with a made-up save, in 0.0.31 as well, so it is the save, not the levels), the armourer, trader and herbatorium shelves, and the dungeon window's attack line.

Still waiting, not started: tiredness (a bar; 4 hours of adventuring needs about 8 hours of sleep, less for some at higher levels; each has a "sleep needed" stat), a ceremony stage that gives awards for hours served, the tavern upstairs, the Suburb of Heroes with Dioramaikea.

## Version 0.0.31: four save slots, personalities, the morale bar

Starting a new game asks which of four slots it goes in, and warns before starting over in one that holds a game; Load lists all four; Continue takes up the one last played. Slot 1 is the save there has always been (`save.json`, browser key `diorama-game`), so nobody loses a game; the others are `save2.json` to `save4.json` and `diorama-game.s2` to `.s4`, and `slot.json` / `diorama-game.slot` says which is being played. `desk.slots()`, `desk.newGame(n)`, `desk.loadSlot(n)` in `main.js`, `preload.js` and `src/webdesk.js`; the pages are `slots` and `load` in `src/title.js` (`window.__open('slots')` opens one for a test). Seen in the rig for both versions; switching slots in the Windows version (closing the other windows) has not been watched, only the browser one.

The personality chooser (`PERSONALITIES` in `src/hud.js`) says what each is like and something they might do, with no word of draughts and nothing that makes one sound worse than another. Pointing along any morale bar in the town (`moraleBar` in `src/townwin.js`) says what morale in that part of it does, and what it is doing to that adventurer now.

## Version 0.0.30 (10 December 2026): parties, and less gold while closed

- A run that ends while the game is closed brings home a fifth of its gold (`AWAY_PAY` 0.2, was 0.5).
- In a party the creatures still crowd round everybody, but the leader is hit most (`LEAD_PULL`, `LEAD_SHARE` in `src/sim/run.js`). Measured over five-person runs: the leader takes the most in every dungeon tried; win rates moved only within chance.
- Everybody in a party talks. Each companion has their own `Narrator` (`c.talker`); for general chatter (`CHATTER`) anyone may speak, the leader twice as often as any one other. Nobody speaks while another line is still being read (`hushUntil`). Who speaks is drawn from its own dice (`talkRand`), so talk never changes how a run goes. The bubble is drawn over whoever speaks. Sometimes somebody answers with a word (`BARKS.reply`, the user's own list).
- When a companion drops out the others say so by name (`{who}` in `BARKS.mateOut`, `mateMissed` a while later, `notDead` answering "is dead"), all lines the user wrote.
- Whoever drops out leaves the line-up at the foot of the window and is back in the village at once, in bed (`Game.leave`, `rec.gone`); they keep their experience and what they learned, and get no share of what the others go on to find.

The user also asked for these, not started: an upstairs for the tavern (buy extra beds, a staircase and an upper-level button, everyone who is healing shown there); and the Suburb of Heroes, a late-game money sink (dear player houses on a path from the village, heroes seen moving about inside, and a furniture shop there called Dioramaikea with a joke sign).

## Area three made tougher (released in 0.0.30)

The user: "Make sure the area 3 dungeons are nice and tough." They were softer than their ratings: steel gear (power 20) won the Garnet Citadel a third of the time.

| Id | tough was | tough now | Rated was | Rated now | Steel 20 | Fire 28 | Citrine 42 | Citrine, level 12 (60) |
|---|---|---|---|---|---|---|---|---|
| 12 | 3.4 | 5.0 | 18-24 | 20-30 | 5% | 75% | 95% | 100% |
| 13 | 4.1 | 6.3 | 20-26 | 22-32 | 0% | 70% | 93% | 98% |
| 14 | 3.5 | 5.4 | 22-28 | 24-35 | 0% | 45% | 93% | 98% |
| 15 | 3.9 | 6.5 | 24-31 | 27-40 | 0% | 20% | 93% | 100% |
| 16 | 2.92 | 5.9 | 26-34 | 28-46 | 0% | 10% | 65% | 88% |

* Wins out of 40 at the normal setting, one adventurer alone who knows every creature: `node tools/tough3.mjs <dungeon> [runs] [tough,tough,...]`.
* Pay, experience and the number of monsters are as they were. Hard, Very hard and Deadly multiply on top, so Deadly there is for parties with pets.
* `tools/area3-test.mjs` now sends the best kit there is (citrine, level 12) for "some runs are won".
* News line when released: "The five dungeons of the High Crags are much tougher: creatures and traps there hit harder and take more beating. Their ratings have gone up to match."

## The cover and the title page (0.0.29)

Released as version 0.0.29.

* The cover is a real scene: the fifth floor of the Glass Cathedral with the name built out of gem-coloured blocks. `tools/cover/scene.js`, plan G. Render with `npx electron . --shot=<png> --page=tools/cover/scene.html --width=1260 --height=1000 "--query=v=G&s=1&exposure=0.95" --shot-delay=17000`; the wide one is 1920x1080 with `&vh=48.5&by=0.2`.
* The title page shows those two pictures (`assets/title/cover.jpg`, `wide.jpg`) on a flat plane, wide one from 1.45 across, with the menu at the left in the game's letters. A tall window has the picture at the top and the menu under it. `src/gemtitle.js` is no longer used.
* `docs/cover/cover.png`, `cover-630.png` and `banner.png` are the same pictures for itch.io.
* The dungeon window's top line shows `Monsters n of m` for a dungeon that is not settled: the town's count less this run's kills (`monstersLeft` in `src/dungeon.js`).

## Dungeon folk

Released as version 0.0.28.

Two new town buildings, for settled dungeons. Code: `src/game/folk.js` (rules), `src/folkart.js` (people, animals and flowers drawn at run time), `src/folkwin.js` (the panels), plus edits in state.js, buildings.js, town.js, townwin.js, visit.js, world.js, sprite.js. Tests: the last block of `tools/game-test.mjs`. The Windows app and the itch build were not rebuilt, and the version was not bumped.

- **Dungeon Hiring Hall** (40,000 gold). Six people for hire a day, two of each kind, new ones each day. Dweller 6,000 hire / 150 a day (6 per dungeon): grows and sells flowers and herbs. Painter 8,000 / 200 (3): paints walls, floor and trim, 25% of a part per painter per day. Designer 12,000 / 300 (4): raises beauty by 6 a day each, up to 20 each plus 2 per decor level, to 100; beauty opens 9 flower kinds and brings wild animals. Each person already hired makes the next hire cost 12% more. 20 people at most. Wages come out of the pot every hour, only while the dungeon is settled; if the pot is empty the wages are owed and work stops once more than a day is owed. Monsters back: everyone waits in town, the garden freezes.
- **Creature Shop** (30,000 gold). 13 kinds, 8 of one kind and 40 in all per dungeon. Ladybug 300, butterfly 400, moth 400, bee 600, firefly 800, rabbit 1,500, hedgehog 2,000, duck 3,000, tortoise 4,000, cat 6,000, dog 8,000, goat 12,000, deer 20,000. Cats, dogs and goats get names. Letting one go gives no gold back.
- **The cycle** (`MODEL` in folk.js). Flowers grow logistically toward room (12 + 40 per dweller). Animals eat a share of the flowers; their droppings raise growth (saturating), bees and butterflies raise it too. A few animals raise the harvest, a crowd lowers it: the sweet spot is about 4 rabbits for 3 dwellers. Bounded, no runaway; tested over 1000 days with the most animals.
- **Money.** A dweller alone nets about 180 a day on the first dungeon, so a hire pays back in about a month; a full crew with 94 beauty makes several thousand a day. It is a sink early and slow to pay back, not free income.
- **Paint.** Stored per dungeon as `{from, to, p}` per part; `paintMult` multiplies the stone's per-vertex tint in `buildWorld` (world.js). Only the Visit view shows it so far (not the run view, dungeon.js).
- **Old saves.** `fitFolk` fills `game.folk` when it is missing. The two new plots are added at the end of `PLOTS`, so existing plots keep their places.
- **Testing aids.** Visit demo: `visit.html?demo=1&dungeon=3&dw=3&de=4&pa=2&decor=7&beauty=94&bought=rabbit:2,cat:1&paint=wall:%237a2a3a,floor:%23c8a870&zoom=0.85&floor=0`. Town: `?folk=hall|critters:<dungeon>|garden:<dungeon>` with `tab=`, `pick=`, and `see=hall|creatures` to look at a building. `tools/folk-sheet.html` shows every sprite.
- **Not done / ideas.** Show paint in runs (dungeon.js). The dungeon card is tall and can run off the top of a small screen (it did already). Paint is subtle on the dark stone; a stronger multiply could help.
- **news.js draft (not added):** "New: the Dungeon Hiring Hall and the Creature Shop. Hire dwellers, designers and painters for a settled dungeon, and let animals loose in it.", "Dwellers grow flowers and herbs and sell them. Designers make a dungeon more beautiful, which opens new flowers. Painters paint it in the colours you pick."
## Battle pets

Released as version 0.0.28.

Battle pets from a new Pet shop. Not released: no version bump and no `news.js` entry yet. The rules are in `src/game/pets.js`, the shop and ownership in `src/game/state.js` (`addPet`, `petwith`, `shopList` entries `pet:<kind>`, `send`, `finish`, `advance`), the fighting in `tickGoats` / `buttBy` / `petHit` in `src/sim/run.js`, the sprites in `tools/pets-art.js` (called from `make-art.js`; `tools/pets-sheet.html` draws the contact sheet), the building model `MODELS.pets` in `src/town.js`, the Kit page and shop pictures in `src/townwin.js`.

Decisions made without asking:

- The user asked for the prices to be high ("the player will have lots of money"): the shop costs 45,000 (`SHOP_COST`; the houses run 2,500 to 490,000) and pets run from 3,000 to 400,000.
- Pets ride on the existing goat code. A run's `rec.goats` holds village goats (numeric id, no `kind`) and pets (id `p1`, `p2`..., a `kind`, and `xp`). Nothing about a goat-only run changed: no extra random numbers are drawn, so old replays stay identical.
- Up to 3 companions per adventurer (`PET_LIMIT`): pets plus a tame village goat that follows them (`companionsOf`). Old saves: a goat that follows someone keeps doing so and counts as one of the 3. `game.pets` and `game.nextPet` are new and default to nothing.
- Bought for a particular adventurer (the shop's "For:" row), who needs the kind's level (`need`) and a free place. Taking one off them (Kit page, "Stable" button) puts it in the stable; "Take" puts it on another adventurer who has room. The stable holds at most 3 pets for each adventurer in town in total. No selling and no renaming (names are made from `names` per kind). Letting an adventurer go sends their pets to the stable.
- Food: each pet that goes costs its `keep` in gold from the pot when the run is sent. A pet that cannot be paid for, or that is hurt (under 60% health), stays at home. Dungeons pay a few hundred to about 2,500 gold a run, so the dear pets' food is a real cost.
- Like goats they never die. One that falls goes home at 10% health and rests at 10% a minute; it goes out again from 60%.
- Experience: 1 per run, 2 per win; every 4 is a level, to level 5; each level adds 7% to health and strength.
- Abilities (`how`): bite; poison (the bite adds a quarter of itself each second for 4 seconds); web (the creature's next attack is delayed 1 second, at most once in 3 seconds for each creature); first (owl, griffin: from further away, the first blow on each creature does double); fire (drake: breathes from where it stands, the target and creatures within 2 of it take 60%); heal (unicorn: heals the leader and companions 5% of their health every 6 seconds when hurt). Goats, boars, bears and beetles hit as "bash" (weak and resist apply); the others have no weak or resist.
- A pet takes a share of the leader's health and attack (`hp`, `might`), like a goat. It never counts as a party member, so a dungeon is no harder for it.
- Building: it is the 9th plot (`PLOTS` gets `pets` at the end). Adding a plot changes where the later random things in the town go (houses are laid out after the plots), so the town looks a little different from 0.0.27. The model is a shed with hay, a fenced yard and a trough, under a brown roof.

| Pet | Price | Needs level | Food a run | Health / strength (share of the leader) | What it does |
|---|---|---|---|---|---|
| Cat | 3,000 | 1 | 10 | 0.18 / 0.12, every 1.2 s | Quick scratches |
| Dog | 4,500 | 1 | 14 | 0.25 / 0.17, 1.6 s | Bites; gets in the way of 14% of blows |
| Goat | 3,500 | 1 | 12 | 0.45 / 0.30, 2.4 s | Butts (same as a village goat) |
| Fox | 7,000 | 2 | 22 | 0.22 / 0.14, 1.3 s | Fast, little health |
| Snake | 9,000 | 3 | 28 | 0.18 / 0.12, 1.6 s | Poison |
| Owl | 12,000 | 4 | 36 | 0.18 / 0.16, 1.5 s | Reaches 4.6, first blow doubled |
| Spider | 15,000 | 4 | 45 | 0.22 / 0.13, 1.6 s | Webs |
| Badger | 20,000 | 5 | 60 | 0.43 / 0.22, 1.8 s | Tough |
| Wolf | 30,000 | 6 | 90 | 0.32 / 0.22, 1.4 s | Fast bites |
| Boar | 38,000 | 7 | 115 | 0.40 / 0.32, 1.9 s | Charges, knocks creatures back |
| Giant beetle | 48,000 | 8 | 145 | 0.58 / 0.22, 1.6 s | Most health; takes 20% of blows |
| Bear | 80,000 | 9 | 240 | 0.45 / 0.45, 2.2 s | Slow heavy blows |
| Unicorn | 160,000 | 10 | 480 | 0.26 / 0.16, 2.0 s | Heals |
| Drake | 260,000 | 11 | 780 | 0.32 / 0.36, 2.0 s | Fire from reach 5 |
| Griffin | 400,000 | 12 | 1,200 | 0.40 / 0.43, 1.8 s | Reaches 5, first blow doubled |

(`src/game/pets.js` is the truth: the health and strength shares in this table are from before the last retune and are now about 0.7 to 0.9 times these for the top tier and 0.8 for the rest.)

Balance results (wins of 40, `node tools/pets-balance.mjs 40`; hero level in brackets):

| Dungeon | none | 1 goat | 1 bear | dog+fox+snake | unicorn+spider+owl | bear+drake+griffin | one more adventurer |
|---|---|---|---|---|---|---|---|
| 3 (2) | 14 | 23 | 19 | 30 | 27 | 26 | 24 |
| 5 (4) | 34 | 35 | 34 | 35 | 40 | 38 | 34 |
| 8 (6) | 6 | 20 | 15 | 21 | 24 | 27 | 2 |
| 11 (8) | 25 | 28 | 22 | 32 | 33 | 31 | 28 |
| 14 (10) | 25 | 32 | 30 | 33 | 39 | 36 | 37 |

Three of the strongest pets (bear, drake, griffin) land near the "one more adventurer" column; a single pet is a modest help. (d8 is an outlier: a second adventurer makes that dungeon much harder.) If it needs adjusting, scale `hp` and `might` in `PETS`. Pets are drawn in a line behind the leader (`size`, `room`, `fly` per kind in `LOOK` in pets.js; the line-up is in view.js), so they do not pile up.

Pictures: `tools/pets-sheet.html` (contact sheet); Kit page: `--page=src/town.html "--query=area=1&mute=1&sheet=<heroId>" --save=<fixture>`; shop: `shop=pets&for=<heroId>`; dungeon: `--solo "--query=dungeon=2&mute=1&nosave&pets=drake,unicorn,spider&ff=60"`. The fixture was made with a small script that makes a `Game`, builds the pets plot, `addPet`s and writes JSON (set `settings.notify = false` to avoid the question at the top).

Not done: pets are not drawn walking about the town; the Pet shop has no visit activity; no rename; the shop building has no hanging sign yet; only the dungeon report mentions pets by name.

Draft for `news.js` (do not add until released):

> You can build a Pet shop. It sells battle pets: cats, dogs, goats, foxes, snakes, owls, spiders, badgers, wolves, boars, giant beetles, bears, unicorns, drakes and griffins. Each adventurer can have up to 3 companions, set on the adventurer's Kit page. Pets fight beside them in the dungeons, never die (a badly hurt one goes home to rest), earn experience, and need feeding on every run. The stronger ones need a higher level.

## Residents' houses

Released as version 0.0.27.

A second money sink for late game gold. Bought one at a time from the pot (`game.houses`, `act('house', [], now)`); old saves have none. The rules are in `src/game/houses.js`, the drawing in `src/townhouses.js` (planning), `src/town.js` (the views) and `src/country.js` (`residence`), the card in `src/townwin.js`.

Decisions made without asking (the user was away):

- 14 houses. Prices rise by about half each time. Each house adds 2 to 5 residents and 1 to the town score. The town starts at 20 people (`BASE_POPULATION`).
- Where to buy: the "Next house" row at the top of the pot card (with a Show link), the "Next house N, price" tag in the town, and a card on the staked-out ground. Only the next house can be pointed at. A yellow ghost lights the ground when the pot can pay, as for plots.
- The island is bigger now (second pass): 168 by 106 blocks instead of 120 by 82, grown to the west, east and north; the south edge, the road and the bridge to the Painted Hills, the dungeon mouths and the old farms are where they were. The old island was full (14 farms, roads, ponds), so there was no room for houses and fields. Everything that is placed by chance across the island (trees, ponds, hills) is therefore laid out a little differently than before. The sun's shadow box was widened to match and the zoom-out limit lowered to 0.34 so the whole island still fits.
- The ground for all 14 houses is planned at once, after the old farms and before ponds and hills, so nothing else is planned onto it. House n is aimed a little further out than house n-1. It is woods until bought. Buying one fells the trees in its zone, and every house also fells the woods out to 2.4 blocks further from the town (all but about 7 percent of single trees and some copses). The woods are drawn into one heap per house and the heap is hidden when that house stands, so the same count always looks the same.
- Each house also brings up to three extra fenced fields of 4 to 10 blocks (`zone.extras`, planned by `planExtras` in `src/townhouses.js`), on whatever ground is left, nearest the town first, 42 in all; some have a hedge along one side. At 14 houses the island is mostly patchwork farms with copses and woods beyond.
- Each house is a cottage in the shop style (porch, woodshed, dormer, or bench by turn), turned to face its lane, with a garden, an apple tree, a lamp post, and a fenced field with its own crop and a gate. The first field grows with the house number (4x3 up to 10x8).
- Residents stand in their own gardens (`folk` in `town.js`) and only show once enough people live in the new houses.
- Tests: `tools/game-test.mjs`, the last section ("residents' houses"). `buildTown({ plan: true })` returns the layout without drawing it (used by the tests and by `scratchpad/map.mjs`-style ASCII viewers).
- Testing aid: `?house=N` in the town query glides the camera to house N; `choose=house:N` opens the card of the next house.

| House | Price | People | Total residents | Who moves in |
|---|---|---|---|---|
| 1 | 2,500 | 2 | 2 | |
| 2 | 3,800 | 3 | 5 | Mara, the weaver |
| 3 | 5,600 | 3 | 8 | |
| 4 | 8,400 | 3 | 11 | |
| 5 | 12,500 | 4 | 15 | Fenn, the carpenter |
| 6 | 19,000 | 4 | 19 | |
| 7 | 28,000 | 4 | 23 | |
| 8 | 43,000 | 5 | 28 | |
| 9 | 64,000 | 5 | 33 | Edith, the schoolteacher |
| 10 | 96,000 | 5 | 38 | |
| 11 | 145,000 | 4 | 42 | |
| 12 | 215,000 | 5 | 47 | Ada, the lamplighter |
| 13 | 325,000 | 5 | 52 | |
| 14 | 490,000 | 5 | 57 | |

The eight quests (two each; they use the same system, ASK_AGAIN of 8 hours, and appear in the dialogue lists like the old ones):

| Quest | Giver | Asks | Pays |
|---|---|---|---|
| Silk for the loom | Mara | 4 spider silk, Spinner's Deep (level 4) | 700 gold and the silk |
| The lost bolt of cloth | Mara | 1 bolt of cloth, level 7 | 1,100 gold, 3 gems |
| Nails for the new roofs | Fenn | 3 bundles of nails, level 9 | 1,800 gold and fire scales |
| The beam thief | Fenn | beat a stone guard (golem), level 11 | 2,600 gold, 4 gems |
| Glass for the window | Edith | 3 pieces of coloured glass, level 12 | 6,000 gold, 6 gems |
| The school tortoise | Edith | rescue a tortoise, level 13 | 8,500 gold, 8 gems |
| Oil for the lamps | Ada | 4 jars of lamp oil, level 14 | 12,000 gold, 10 gems |
| The lamp snuffer | Ada | beat a wisp, level 16 | 18,000 gold, 12 gems |

Not sure about / open:

- Pictures (same camera, 0, 4, 8 and 14 houses) were taken with the Electron harness (`--shots` with a save that has `"houses": N`, `--query="zoom=0.36"`). Early houses (1 to 4) change the town only a little; the growth shows most from about 8. Name tags of adventurers still overprint place tags at far zoom (older than this change).
- The first four houses' prices are guesses to be tuned against how fast late game gold comes in.
- The Windows app and the itch build were not rebuilt. `news.js` draft (not added yet, to go in the next version's entry as lines): "You can now build houses for new residents, one at a time. Each one adds a garden and a field to the town and brings new people.", "Four of the new residents have jobs to ask of you."

## Fields and woods

Released as version 0.0.25.

The town no longer has a ring of wedge-shaped fields inside an oval of forest. `src/town.js` now stakes out about a dozen separate plots (`farms`, placed with the seeded `frand(5151)`, before ponds, hills and trees): small ones near the houses, big ones that grow into whatever room they find further out, some with a corner left out. Each has a post-and-rail fence with a gate on the side facing the nearest trail (open too where a trail runs through it), its own crop and row direction, and a scarecrow. Hedgerows run off some fences. The trees come in copses (`copse()` noise), with single trees between, a few near the houses, and a thinner fringe at the island rim. `FIELDS` is gone; `NEAR` (14.5) is the radius of the houses. Seen in the real game at `zoom=0.6`; not played through.

## What this push holds

Everything below is in this repository. It is also on the public play copy (<https://deepspace000.github.io/diorama-dungeons-play/>) since version 0.0.4.

| New | How it works |
|---|---|
| Five adventurers at most | The tavern sleeps three; the loft (750 gold) takes it to five. The Kit sheet has **Let go...** to free a bed for someone better. |
| Carrying it to the pot | After every run, won or lost, each adventurer walks the trail back and tips what they carry into the gold pot. Only then does it count. Until then they cannot be sent out or given time off. A coin jingle plays when it goes in. |
| Town score | One point per building, the tavern included. Each new building clears the notice board and puts up three newcomers: a little higher in level, and one with a skill nobody had before. |
| Skills | Seven new ones beside the first four. The table is in `docs/progression.md`. |
| Going down together | **Send**, then pick who goes along, or pick several on a cave's card. The rating goes up by as many times as there are adventurers, with three to six times the creatures. Everyone fights for themselves; a fallen leader is helped up while anyone is fit to do it. Gold is shared. |
| Five dungeon screens | Docked runs shrink to fit down the right-hand side, two abreast on a short window. |
| Dialogue | About 1,800 lines (was about 670). An adventurer remembers which lines they have used and works through all of them before any comes round again. About a tenth less talk. |
| Silent tests | Test launches never make a sound. |

## Since then: itch.io, one place at a time, and the adventurer card

Version 0.0.2, on itch.io as a browser game and a Windows download (<https://bickering-goat.itch.io/diorama-dungeons>).

| New | How it works |
|---|---|
| Startup crash fixed | The colon in the game's name made a data folder Windows refuses. `main.js` now sets the folder itself. |
| One place at a time | An adventurer is in the tavern, or in the village, or on a run. Someone sent out leaves the village at once; someone coming back is not in the tavern until they have walked there. |
| Click an adventurer | In the village, this opens a card with what they are doing, their mood, health and last run, and **Kit**, **Feed**, **Treat...**, **Reward** and **Send**. |
| Reward | 25 gold for 15 mood, once every 10 minutes for each adventurer. These numbers are guesses. |
| `npm run itch` | Builds both itch versions into `_itch/`. The butler commands are in the README. |

**Not seen on screen yet:** the card opening at the top of the window, which it should do when it would cover the person clicked.

## Version 0.0.3: the shops, and sending several

On itch.io, browser and Windows.

| New | How it works |
|---|---|
| Shops | Click the blacksmith, armourer, trader, herbatorium or innkeeper: a shopkeeper, shelves of goods with pictures, and who you are buying for. That adventurer walks over to the shop. Goods and prices are in `docs/progression.md`. |
| Worn gear, charms, tonics, better weapons | All of it counts in power and in the runs. The Kit sheet lists it and no longer sells anything itself. |
| Several to one dungeon | A cave's card lets you pick any number, then **Send together** or **Send each alone**. |
| Cheaper loft | 750 gold, was 1,000. |

All prices and effects are first guesses. The sprite in a dungeon still shows the same sword whatever is carried.

## Version 0.0.4: updates, and better dungeon windows

On itch.io (browser and Windows) and on the GitHub play copy.

| New | How it works |
|---|---|
| The Windows version updates itself | It looks every time it starts, and when **Check for update** on the title page is pressed. A new version downloads with a progress bar, then **Restart now**, or it is used at the next start. A version that will not start is dropped and the installed one is used. Files are in `~/.diorama-dungeons/update`. |
| Report card scrolls | When the window is too short: wheel, drag, scrollbar or arrow keys. Its buttons stay in view. |
| Dungeon windows | Pull any corner or side to change the size; drag the bar to move. One docked at the side comes loose when pulled. |
| Minimised runs | A tab along the foot of the window, above everything, brings the window back. After the run it opens the report card. |

To test the updater, start the game with `DIORAMA_UPDATE_URL` set to a web server holding a copy of `_site/` with a higher version in `win.json` and `package.json`. The copy in the project folder never updates itself otherwise.

Tried on release day: a copy marked 0.0.3 updated itself to 0.0.4 from the real play copy.

## Version 0.0.5: tablets, and the Painted Hills

On itch.io (browser and Windows) and on the GitHub play copy.

| New | How it works |
|---|---|
| Touch | Tap, drag to slide the town, two fingers to zoom (town and dungeon). Every button answers as if it were at least 44 screen pixels each way. Code: `src/touch.js`, `Hud.tap`, `src/page.css`. |
| Naming the first adventurer | Tap the box for the tablet's keyboard, then **Set off**. |
| The pack | The first tap says what a thing is, the second uses it. |
| Dungeon windows | Bigger bars, buttons, tabs and corners on a touch screen. Held upright, the window opens across the foot of the page and the town is drawn lower down. |
| Sound | A dungeon window plays through the town's sound, because a tablet unlocks sound one page at a time. |
| Home-screen icon | `assets/icon/`. Opened from the home screen it fills the screen. Safari and the home-screen copy keep separate saved games. |

Tested with touch input in Chrome and in WebKit (Safari's engine) on Windows, at the sizes of both iPad Pros, both ways up. **Not tried on a real iPad:** speed, sound, the on-screen keyboard. The WebKit that Playwright installs on Windows shows any WebGL canvas black once it changes size, and has no sound: test there with `&quality=0.42` so that the size stays put.

## Area two: the Painted Hills

Part of version 0.0.5.

| New | How it works |
|---|---|
| The way there | The road runs out of the town, over a bridge, to a second island. **Go to the Painted Hills** at the top right slides the view across. The list of dungeons has a page for each area. |
| Six dungeons | Rosestone Cellars, Peachstone Steps, Turquoise Cistern, Orange Kilns, Lilac Vaults, Citrine Keep. Each has its own colours and its own size and pattern of brick. Ratings and pay are in `docs/progression.md`. |
| Layout | Floors are strings of rooms (`src/sim/rooms.js`): pits to jump, platforms, climbs, cellars, balconies. About three hidden rooms a floor. |
| Traps | Spikes, flame jets, swinging blades, falling rocks, dart plates, embers and water. Adventurers often see them in time and wait. |
| Creatures | Wasp, frog, crab, mimic, salamander, wisp, golem, and six bosses. |
| Dialogue | 965 new lines in `src/sim/barks2.js`: every personality, and the undead, orcs and goblins, on the new places, creatures, traps and jumps. |

Layouts and runs in the first five dungeons are exactly as they were.

**Not tried:** the new sounds have not been heard by anyone; speed of the bigger town on a real iPad.

## Dungeon designer

Released as version 0.0.25.

`tools/dungeon-designer.html` is a stand-alone page (no build step) for drawing a dungeon by hand. Open it from disk, or run `npm run serve` and go to <http://localhost:5179/tools/dungeon-designer.html>. It keeps its work in the browser's local storage. It is not linked from the game, and no game rule changed.

**How the user works:** set name, look (one of the existing themes), width, height and floors; paint each floor (it starts as solid rock, so carve with Open space); place Start and Way down, enemies, loot, traps, pits, springs and so on; **Export file** (downloads `<name>.dungeon.json`), **Copy JSON**, or **Import...** to load one back. Undo and redo, rectangle fill, eraser, zoom and pan, and a **Checks** list (no start, no way down, a way down the adventurer cannot walk to, things floating or inside rock, no boss or treasure on the last floor). The walking rules in the checker are a copy of `Nav` in `src/sim/grid.js`; if those change, change `class Nav` in the page too.

**File format** (also written at the top of the page): `{ format: 'diorama-dungeon-design', version: 1, name, theme, level, armour, blurb, jumps, width, height, enemies: [...], floors: [{ rows, start, things }] }`.
- `rows` is one string per row, **top row first** (as `Grid.toText()` prints). Characters are the game's own: `#` rock, `.` air, `=` half step, `H` ladder, `%` cracked wall, `-` thin platform. x counts from the left and y from the bottom (row 0 is the last string), as in `Grid.get(x, y)`.
- `start` is `{x, y}`. `things` each have `type`, `x`, `y`: `mob` (`kind`, optional `name`, `hangs`), `exit`, `chest` (`gold`), `gather` (`item`, `amount`), `fountain`, `rest`, `cocoon`, `web`, `treasure` (`gold`, `materials`), `secretChest` (`gold`, `gems`), `trap` (`kind`: spikes, flame, blade, rock, dart), `pit` (`kind`: spikes, water, embers; also `x1`, a run along row `y`), `decor` (`kind`: mushrooms or crystals, `color`, `hanging`).
- `enemies` lists only **new** creatures, with the same fields as a `MOBS` entry (`r` size, `hp`, `atk`, `speed`, `mind` behaviour, `gold`, `xp`, `flies`, `weak`, `resist`, `boss`, `brood`) plus `id`, `name`, `look` (words for the artist), `basedOn` (the nearest existing creature) and `color` (the designer's placeholder). A `mob` whose `kind` is a key of `MOBS` is pre-made; one whose `kind` is an `enemies` id is new.

**Turning a design into a level:**
1. Add the dungeon to `DUNGEONS` in `src/levels.js` with the next id, `theme`, `level`, `armour`, `blurb`, and `power`, `pop`, `par`, `walk`, `tough`, `clearXp` set afterwards from `tools/calibrate.mjs` (the design does not carry them). Put the design in a new file (for example `src/designed/<name>.js`) and make `build` return its floors.
2. Each floor is `{ grid, start, mobs, stops, secret/secrets, traps, decor }` like the output of `makeFloor` or `makeRooms`. Make the grid with `new Grid(width, height)` and set each cell from `rows` (row index `i` is y = height - 1 - i). `start` is `{x, y: height - 1}` over the ladder, or the start cell given. A thing at cell (x, y) is at game position x + 0.5; `y` is the floor height it stands on (flyers and hangers: the cell they hang in).
3. `stops` are what the adventurer walks to, in the order along the route: `chest`, `gather`, `fountain`, `rest`, `cocoon`, `web`, `exit` and `treasure`, each with `standAt` (the cell next to it on the floor, as the generators set them). Each ground creature also gets a `prowl` stop. `secretChest` becomes the floor's `secret` entry (`wall` = the `%` cells beside it, `chest`, `chestStandAt`, `gold`, `gems`). `trap` and `pit` become `traps` entries as in `src/sim/rooms.js` (`x0`, `x1`, `y`, and for roof traps `roof`, `back`, `ahead`); pits use the dungeon's pit kind. `decor` becomes `decor` entries (see `level1.js` for the fields).
4. **Pre-made:** every picture, sound and behaviour for the existing creatures, the six block kinds of each theme, chests, springs, cocoons, traps, pits and glowing decor. **New:** each `enemies` entry needs a sprite (`assets/sprites/<id>.png` and `.json`, plus `_glow.png`, via `tools/make-art.js`), a `MOBS` entry, and a name in the dungeon's lists. If its `mind` is an existing behaviour nothing else is needed; a behaviour that is not in the list means new code in `src/sim/run.js`. New `gather` items and `treasure` materials need to exist in the materials the shops and quests understand.
5. Run `npm test` and `tools/calibrate.mjs`; open the dungeon with `--solo` to see it.

## Area 3, the High Crags (all five dungeons)

Released as version 0.0.26.

The user (going to sleep): "Make a 3rd area of 5 massive dungeons, using different types of stone, glass, and combinations of colours ... chasms crossed with rope bridges, long stairs going up spires ... battlements, atriums, alcoves, labyrinths, fountain areas, cathedrals with stained glass windows, gaudi-style caves, swamps ... high level ... truly beautiful and epic and use a critic."

| Id | Name | Stone and glass | Floors | Power | Boss | tough |
|---|---|---|---|---|---|---|
| 12 | The Glass Cathedral | white marble, stained glass | 5 | 18-24 | The Glass Bishop (golem sprite still) | 3.4 |
| 13 | The Mosaic Grottoes | sandstone, trencadis tiles | 6 | 20-26 | The Tile Wyrm (new sprite) | 4.1 |
| 14 | The Obsidian Spire | black glass, gold, amber and violet glass | 6 | 22-28 | The Obsidian Gargoyle (new sprite) | 3.5 |
| 15 | The Verdigris Labyrinth | green copper, wet slate | 7 | 24-31 | The Brazen Minotaur (new sprite) | 3.9 |
| 16 | The Garnet Citadel | red granite, ruby glass | 8 | 26-34 | The Garnet King (new sprite) | 2.92 |

- Built by five agents in parallel, one module each (`src/area3/d1N.js`, notes in `src/area3/d1N.md`), plus one for the shared scenery (`src/area3/paint3.js`, `props3.js`; notes in `src/area3/polish.md`). How to add or change a dungeon: `src/area3/README.md`.
- Difficulty ladder, same hero (`node tools/sim-test.mjs N many`, level 5 kit 4): 22, 21, 18, 17, 14 wins in 40. `calibrate.mjs` stops at power 11, so the power numbers are the agents' estimates, not calibrated.
- The wide view of an area-3 floor keeps a broad sharp band (`dungeon.js`, `lens.render`), or the huge floors are a blur when zoomed right out.
- Every critic round ended "good but needs work". Open points: wide shots still rock-heavy; the throne hall has no dais; stained glass a little toy-like; tower and Gaudi cave read weakly in d16; the Glass Bishop has no sprite; the new bosses have no lines of their own in the barks.

## Notes from building area 3: foundation and dungeon 12

Area three is the High Crags: a third island past the Painted Hills, with five huge dungeons (12 to 16). This push is the foundation and the first dungeon, 12, The Glass Cathedral (level 4, rated power 18 to 24, five floors). Dungeons 13 to 16 are written by other sessions in parallel: read `src/area3/README.md`, which says exactly which file to make and which one line to add.

**What exists**

* `src/area3/pieces.js`: fourteen rooms (hall, arcade of alcoves, longstair, chasm with rope bridges in three variants, spire, battlements, atrium, cathedral, fountain court, Gaudi cave, swamp, labyrinth, trapped hall, pit). `src/area3/gen3.js` strings them into legs and stacks the legs into floors up to 170 x 125 blocks (the Hills' biggest is about 3,300 blocks; these run 8,000 to 17,000). Floors go up as well as down inside rooms. Rope bridges are rows of `-` cells with at most one block of sag a column, which the hero walks over like any other platform.
* `src/area3/props3.js` draws it: stained glass windows and a rose window (emissive panes, coloured light baked into the stone round them), rope bridges with planks and hand ropes, columns, balconies, chandeliers, fountains, the dark of a gulf, reeds and water, mosaic-covered Gaudi pillars. World.js calls `plan3` instead of `planHills` when a theme has `area3`; plan3 keeps the Hills' banners, traps and pits.
* `src/area3/island.js`: the island, five mouths (only the built ones have a door and a name; the others are boarded), a long bridge from the north end of the hills (hills.js now has a `roadnorth` site and a path to it). Town.js, townwin.js (a second "Go to" button on the hills, page 3 in the dungeon list), dressing.js and state.js (`allSettledOnce` still means the first eleven) know about area 3.
* `src/area3/index.js` lists the modules; `levels.js`, `themes.js` and the island read it. `d12.js` is the pattern. Marble pictures come from `tools/area3-art/d12.js` (make-art.js runs every file in that folder).
* `tools/area3-test.mjs` is in `npm test`: floors walkable top to exit, nobody in the rock, runs finish and replay, bigger than the Hills, and a hash check that dungeons 1 to 11 still make exactly the floors in `tools/area3-baseline.json` (made from the code before area three; do not regenerate it unless you mean to change an old dungeon).
* dungeon.js testing aids: `?floor=N` starts the run on floor N, `?cam=x,y` holds the camera there (zoom 0.05 is the whole floor). The camera far plane is 520 in area three, and the wide view is less blurred.

**Decisions made while nobody could be asked**

* Dungeon 12 reuses the Keep Warden golem sprite as its boss ("The Glass Bishop") instead of a new picture; a new boss needs a sheet in `tools/area3-art/`. The rest of its creatures are the existing ones.
* Level 4, power 18 to 24, tough 3.4, par 1,750 s (a winning run takes about 1,500 s), pop 4,200. `tools/calibrate.mjs` shows 0% at every step for every dungeon from 11 on (its ladder stops at power 11), so the numbers were set from `sim-test` against dungeon 11 instead: about 6 of 8 wins, grades A and B, the same as the Keep.
* Marble, not new stone shapes: the theme uses the `slabs` bond with a new `marble_*` set of pictures. Colour comes from stained glass light, so the stone itself is white and warm.
* Only dungeon 12's mouth is open. Slots 13 to 16 have a name and a hint in `index.js` (`SLOTS`) and a spot on the island (`SPOTS` in island.js).

**Critic (two rounds, a Sonnet reviewer looking at the pictures):** verdict both times "good but needs work". Praised: the island, the nave with its stained glass and rose window, the fountain court. Fixed after round one: each room's wall takes its own colour (green swamp, orange mosaic Gaudi cave, dark maze, slate tower), deeper gulfs with a glow far below, bigger rose window, fewer carved signs, a brighter cathedral door, darker rock so the lit rooms glow. Still said: swamp, maze, spire and bridge read weakly at a distance, and the rock mass is large and plain; a prop or two more per room type would help (fireflies and hanging vines in the swamp, a tower silhouette on the spire).

**What is left**

* Dungeons 13 to 16 (stone, rooms, boss, numbers, pictures), with their mouths' own architecture in island.js.
* A boss sprite for 12; it uses the golem.
* The wide view of a floor is mostly rock; the tilt-shift looks muddy there. A darker rock mass or a closer start would help.
* Sprite lighting on the island, walking adventurers over the long bridge (the way list is built; not watched), and the Hills' trees cover part of the new path to the bridge.
* Gaudi caves have organic pillars, benches and tiles, but their walls are the usual courses of brick; a curved wall treatment in world.js would finish them.
* Build time of a big floor's baked lighting (a few seconds); if more rooms are added per floor, consider baking by region.

## Tiers of gear, quests, a bigger town

Built on the night of 8 December 2026. Released as version 0.0.6.

| New | How it works |
|---|---|
| Five tiers of gear | Plain, iron, steel, fire-steel, citrine. Each opens at a higher level. The last two also need finds from the dungeons. A cloak is a new thing to wear: it guards against traps, fire, cold or stings. |
| Shop upgrades | Blacksmith, armourer, trader and herbatorium can each be improved twice, for gold and finds. The first sells fire-steel goods, the second citrine. |
| Four settings for each dungeon | Normal, Hard, Very hard, Deadly. Beating one opens the next. Creatures are hardier; gold and finds are higher. |
| Quests | Ten people, three quests each, four under way at once. Accepting one puts a thing, a person or a named creature into one dungeon. The reward comes when you hand it in. |
| Hidden places | Five around the town, two in the hills. Click a thicket that shows something behind it. Four of the people are only met this way. |
| Bigger islands | The town's is 120 by 82 (was 78 by 48), with fields running outwards, a windmill, a barn and more houses. The hills are 104 by 60 (was 78 by 44). Dungeons stand further out, so walks home are longer: 26 to 72 seconds. |

Numbers are in `docs/progression.md`. Code: `src/game/quests.js`, `src/sim/gear.js`, `src/game/buildings.js`, `src/country.js`, `src/sim/barks3.js`.

**Checked:** `npm test`; every quest was won with all its pieces found, six runs each, on Normal; runs in dungeons 1 to 6 go as they did in 0.0.5 (9 and 11 do not, so a run under way there when the game updates may end differently); accepting, exploring, handing in and changing the setting were pressed in the real window.

**Not tried:** speed of the bigger town on a real iPad; the prices with a person playing (see the next paragraph); the rescued brother on screen in a dungeon.

**Whole games were played by a script** (`tools/playthrough.mjs`), which sends people out the moment they are ready, so a person will take much longer. It found two faults, both mended: finds were left behind because gold filled the pack (finds from the treasure now need no pack space), and the hidden places paid enough to buy a blacksmith in the first minute. Prices of the top two tiers and of shop improvements were then raised, and gold on the harder settings lowered.

| Reached by the script | One adventurer | Three |
|---|---|---|
| First steel thing | 2.5 h | 1.7 h |
| First fire-steel thing | 3.8 h | 2.8 h |
| First citrine thing | 5.7 h | 3.8 h |
| Citrine Keep beaten on Deadly | 12.7 h | 7.8 h |

After that there is nothing left to spend gold on, and it piles up.

**My guesses, easy to change:**

| What | Where |
|---|---|
| Prices, levels and finds each item needs | `src/sim/gear.js` |
| Upgrade prices | `UPGRADES` in `src/game/buildings.js` |
| How much harder and better paid each setting is | `HARD` in `src/sim/run.js`, then check with `tools/hard.mjs` |
| Four quests at once; people ask again after 20 minutes for half the gold | `src/game/quests.js` |
| Walking times | `walk` in `src/levels.js` |


## Version 0.0.7: parties as a brawl, bosses that can win, no minimap

On itch.io and the play copy.

- The minimap in the dungeons is gone: it covered the adventurer.
- A dungeon answers a party: rating times the number going, packs of creatures, bosses that call for help three times (`CROWD` in `src/sim/run.js`; the table is in `docs/progression.md`).
- Companions leave the leader's line to fight, blows sweep through, creatures pick different people, and a count of creatures beaten in a row shows at the top right.
- Fixed: opening a run already on a later floor could fail if that floor had more hidden rooms than the first.

**Checked:** `npm test`; 110 runs alone were identical to 0.0.6 (before the boss change below); 480 party runs in the Painted Hills all came to an end; the cards and fights looked at in the real window; no slower with five than with one on this PC. **Not checked:** a real iPad. A party run under way when the game updates will end differently.

### Bosses that can win

- A boss's blow now swings between a fifth and almost twice its usual strength. About one in five is a **crushing blow**, which also takes 30% to 75% of the victim's whole health. Some days the boss is calmer or angrier for the whole fight.
- The right armour on head, hands, feet and back halves the share a crushing blow takes. It never stops it. Defence never stops an ordinary blow either: a quarter always gets through, 40% of a boss's.
- A dungeon's card says which armour its boss calls for and how many of the four pieces each adventurer picked has on.
- The numbers are `BOSS` and `THROUGH` in `src/sim/run.js`, `crush` and `among` in `MOBS`, and `armour` in `src/levels.js`. `node tools/boss.mjs` shows the risk everywhere. The table is in `docs/progression.md`.
- `node tools/playthrough.mjs 3 24`: 197 won and 144 lost (306 and 47 before), and everything beaten on Deadly after 10.8 hours (8.0 before).
- The **Turn hints off** button is gone from the opening box. Hints are turned off in Settings, on the title page. A new game now keeps what was chosen in Settings; before, it put everything back.
- `node tools/dialogue.mjs docs/dialogue/lines.json` writes out every line and who says it; `docs/dialogue/index.html` shows them.

**Checked:** `npm test`; the card, a crushing blow and the opening box in the real window. Runs under way when the game updates will end differently.

## Version 0.0.8: loading screen, and the Windows warning

On the play copy, and on itch.io since 0.0.16.

- The game opens on its name, "Loading" and a bar with a number (`src/loading.js`). The number follows the files, the pictures and the town being built. If something cannot be fetched it says so.
- `npm run itch` puts **READ ME FIRST - if Windows shows a warning.txt** beside the .exe (`tools/windows-warning.txt`). Windows shows its warning before the game can run, so the game cannot show a notice itself. Only a code-signing certificate reduces the warning.
- The text file reached itch.io with 0.0.16. **Still to do:** paste the steps into the page's install instructions.

## Version 0.0.9

On the play copy, and on itch.io since 0.0.16.

- A white name over every adventurer in town. Someone pointed at or chosen has theirs in yellow on a dark strip.
- Sending someone from the town opens the run small, docked at the side. **Watch** still opens it floating.
- **Send again** works at once for anyone with more than 25% health (`AGAIN` in `src/game/state.js`), and shows the health they would go in with. Otherwise it is grey, "needs rest". What they had found waits at the dungeon's mouth (`hero.stash`) and comes home with the next load.
- A red cross on every dialogue, and a click outside closes it (`Hud.panel` with `shut`). The box that asks for the first adventurer's name has none, as a name is needed.
- "Rest" is now "Rest: to bed!".
- The loading bar no longer keeps a slow computer waiting.

## Version 0.0.10: the dialogue editor, and what's new

On the play copy, and on itch.io since 0.0.16.

- `dialogue-editor.html` (built by `tools/make-editor.mjs`) and **Your own dialogue** in Settings. How it works is at the top of `src/game/script.js`. The changes are kept with the game's settings, on that computer or browser only.
- **What's new** on the title page, from `src/news.js`. The Windows version opens it by itself after an update.
- A quest can only be accepted once somebody has the least power its dungeon is rated for (`questNeeds` in `src/game/state.js`). Ones already accepted stay.
- The editor is also on the web: <https://deepspace000.github.io/diorama-dungeons-play/dialogue-editor.html>. `npm run site` puts it there.
- "Too dear" on the hiring posters is now "too expensive".

## Version 0.0.11: goats, gardens, turning the town

On the play copy, and on itch.io since 0.0.16.

- Goats, three at first and six since 0.0.14 (`src/game/goats.js`, sprites from `goats()` in `tools/make-art.js`). 20 gold a feed (10 until 0.0.13), 25 feeds to be ready. Then one follows an adventurer of your choosing and goes down dungeons with them. It does not count as a member of the party, so the dungeon is no harder. A trip takes 12% off its bar, being driven off another 30%; under 40% it stays at home. How good it is in a fight is `BUTT`: over 240 runs on the hard side, 15% were won alone and 28% with a goat (51% before 0.0.13).
- Gardens, vines, buckets, spades and pitchforks: `garden()` and `tools()` in `src/country.js`. They use their own random numbers, so nothing else in the town moved.
- The right mouse button turns the town (`turnTo` in `src/townwin.js`). There is no way to do it by touch yet.
- The dialogue from "My dialogue.html" is built in (`src/game/ownscript.js`).

## Version 0.0.12: how much they talk

A slider under Settings, 0 to 10, starting at 3 (`TALK`, `quietSpell` and `MUST_SAY` in `src/sim/barks.js`). At 0 nobody speaks, in the dungeons or in town.

## Version 0.0.14: a full box for everyone in a party

`partyBoxes` in `src/hud.js`. In a narrow window the boxes lose the experience numbers so that five still fit. The pack and the boss's bar sit above them.

## Version 0.0.15: light, colour and glow

`src/look.js`. Three sliders, 0 to 10, where 5 is how the dungeons were made to look. Under Settings the town behind the panel shows the change; the **Light** button in a dungeon shows it on the dungeon itself. The town is not affected while playing.

## Version 0.0.16: going to somebody, and what a treat does

- `goTo` in `src/townwin.js`: a click on a box in the list. Someone in the tavern is shown there; someone down a dungeon gets their window.
- `hero.treat` holds what a treat started from and gets to; `event` draws the card. The stories are `TALES` in `src/game/talk.js`, and are in the dialogue editor under Treats.

## Decorations inside dungeons

Released as version 0.0.26.

The user: "Can the decorations go inside the dungeons too?", then "I wanted to see the flowers in the dungeons", "big gardens and flowers everywhere", and "flowers all over a wall, make that a thing, a flower lattice".

- Same seven purchases, no new prices or score. `src/inside.js` (`dressInside`) is called at the end of `makeVillage` in `src/village.js` and merges everything into the floor's Bricks, so it is lit by the dungeon's own light. Houses' own baskets and window boxes (decoration 2) are in the house loop of `makeVillage`.
- Always, once a dungeon is settled (decoration 0): carpets of flowers in colour drifts along every floor (a strip at z 0.38 to 0.95 is left bare for the villagers), vines up walls, down ledges and from ceilings, a few small lights tinted like the drifts, and one flower lattice per floor. Palette is `PALETTE` in `src/dressing.js` (now exported) plus warm accents.
- 1 gardens: big stone-edged gardens filling the gaps between houses (tall sunflowers, foxgloves, roses, a path, a rose trellis) and vegetable patches. 2 baskets: hanging baskets, fuller window boxes, more lattices. 3 clipped bushes: hedges round the gardens and along the walkways, topiary in pots. 4 benches and lamps: benches and iron street lamps (small warm lights, added to the dungeon's glow). 5 fountain: on the floor with most houses. 6 statue: paintings, tapestries, a statue on a plinth. 7 arch: iron gates at ladders and floor ends, a flowering stone archway.
- Flower lattices (back wall, z -1.34, flush, never near ladders): diamond wood with roses, square lattice with wisteria chains, iron scroll with ivy and stars, living wall, arched doorway or window, fan trellis. Count per floor is 1 or 2 plus one for every two decorations. `?lat=<0..5>` forces a kind (testing).
- Rules: nothing stands in front of z 0.3 but flat flowers; ladders and houses are never covered; the dungeon's own plants and crystals are respected (`back` and `front` sets in `dressInside`).
- Visit view: `src/visit.js` reads `game.decor[dungeon]` (already in the state from `main.js` and `src/webdesk.js`), re-dresses the floor when it changes. Standalone: `visit.html?dungeon=3&houses=5&decor=7`; also `floor=`, `zoom=`, `atx=&aty=&atw=` (look at a place), `lat=`. Flowers only grow while the dungeon is settled.
- The dungeon card says in plain words what each decoration adds inside (`inside:` in `src/game/decor.js`).
- Tests: `tools/game-test.mjs` runs `dressInside` over five dungeons (flowers on every floor, each decoration adds pieces, no bad numbers, lamps start at decoration 4).
- Pictures need a long wait (`--shot-delay=18000`). The page logs `INSIDE ...` lines (runs, bricks, lattice places) to the console.

## Decorations for settled dungeons (step 4 of 4, the decorating part)

Released as version 0.0.25.

The user: "the player spends money adding decorations and flowers to the dungeon, which lifts the town score"; "we want the dungeons to keep their beautiful light".

- Rules in `src/game/decor.js`: seven decorations per dungeon, bought in order from the dungeon card (`act('decorate', [id])`, `game.decor[id] = how many`, saved): flower beds 300 (+1 score), hanging baskets 800 (+1), clipped bushes 2,000 (+2), benches and lamps 4,500 (+2), a fountain 9,000 (+3), a statue 18,000 (+4), a flower arch 36,000 (+5). Price x `DEAR(id)` = 1 + 0.2 per dungeon after the first (Glowcap Hollow x1, Citrine Keep x3), so a full set is 18 score and 70,600 to 211,800 gold; all eleven dungeons about 1.55 million (about 39 days at 40,000 a day). Only a settled dungeon can be decorated.
- `game.score(now)` = `buildScore()` (buildings) + decorations in dungeons that are settled right now. Overrun: they stay in the save, count for nothing, are hidden with the rest of the dressing, and cannot be added to. Who turns up at the notice board still uses `buildScore()` only (else hiring levels would run away).
- Pictures in `src/dressing.js` (`settledMark`, moved out of `src/town.js`): always wild flowers, a leafy garland on the lintel, a tall banner pole with bunting on the left, a lantern post on the right; then one thing per decoration. Per-dungeon colours in `PALETTE` (two or three blooms for the ground plus one contrasting accent; edging tinted toward the ground). Layout keeps `|u| < half door + 0.35` clear in front, for gates and walls. Big pieces (fountain, statue) pick the first spot with level ground and nothing over it. `town.setSettled(ids, decor)` rebuilds a dungeon's dressing when its count changes.
- The woods leave a wide lawn in front of every mouth (`roomFor` in `src/town.js`, `room` in `src/hills.js`): that moves some trees.
- Card: a "Decorations" block in `card()` in `src/townwin.js` (what is placed, the next one with price and score, a buy button, or how much more gold).
- Testing: screenshots of the hills need a long wait (`wait:25000`) on a busy machine, or they are still fading in.

## Monsters run out (step 1 of 4)

Released as version 0.0.24.

The user's design: each dungeon has a population; kills lower it; at none it is settled (flowers, homes, later quests, shops and decorations that lift the town score); monsters creep back unless kept out. Steps: (1) population, settling, creep-back [this]; (2) defences built per dungeon: gate, fortifications, lookout tower, traps, guards on a daily wage; (3) monster hunter shop: eradication pellets, nets, cages (caught monsters sell for more); (4) decorations, town score, quests and shops in settled dungeons. The user chose creeping back over rent: earning comes from new dungeons and clearing reinfested ones.

- `pop:` in `src/levels.js`: about 40 trips' worth of kills (Glowcap Hollow 400). 10 and 20 trips' worth stalled `tools/playthrough.mjs` with three adventurers (no Blacksmith for 11+ hours); 40 keeps the old pace.
- `popOf(game, id, now)`, `CREEP`, `creepHours` in `src/game/state.js`: monsters creep back linearly, a full dungeon in 8 hours per dungeon level (near ones fastest, so the start never stalls for long); settled until a quarter are back (overrun), then open again. `finish` takes `result.kills` off; `canSend` refuses a settled dungeon, which also ends a standing order. Stored as `game.pop[id] = { n, at, settled }`, sent to the town in the state (`main.js`, `src/webdesk.js`).
- The dungeon card says how many are left, or that it is settled and when it will be overrun. The away notice names dungeons settled while away. `town.setSettled(ids)` dresses a settled mouth (`settledMark` in `src/town.js`).
- Runs still spawn their full set of monsters; the last trip may kill more than were left (clamped at 0).
- Harder settings are locked until every dungeon has been settled at least once (`allSettledOnce`, `hardestOpen(clear, game)`; `pop[id].once`). A setting chosen before counts as Normal (`hardNow` in `send`). The user asked for this.
- Time away now counts for at most 4 hours (`AWAY_CAP`, was 8). The user chose this after seeing one absence earn 60-75% as much as with 8.
- A finished quest is asked for again only after 8 hours (`ASK_AGAIN`, per quest in `quests.back`); new quests still come at once. The user asked for this.
- Still open: with 3 adventurers `tools/playthrough.mjs` still makes about 200,000 gold from runs on Normal by hour 20 (Painted Hills pay).

## The monster hunter (step 3 of 4)

Released as version 0.0.24.

Each shop has its own roof colour (`ROOFS` in `src/town.js`, painted plaster for smith, armourer and library), and the armourer, library, Herbatorium and trader are turned a quarter round (`TURN`, `turned`).

A building (1,600 gold, the eighth plot) with its own shop tab, `Hunter`. `HUNT` in `src/game/buildings.js` holds every number.

| Thing | Rule |
|---|---|
| Eradication pellets | One per dungeon on the shelf (`pellet:<id>`), also a button on the dungeon card. Takes off 1/40 of the dungeon's full population at once (`pelletOf` in `state.js`: 10 in Glowcap Hollow, 76 in Citrine Keep). Costs that many monsters at twice an average kill's gold there (56 to 1,078). Can settle a dungeon (`once` is set). Not on a settled one. |
| Nets, cages | Bought three at a time (18 and 30 gold), up to 9 of each per adventurer, carried apart from the pack (`hero.nets`, `hero.cages`; `snap` in `send` records them). |
| Catches | Worked out in `finish` (`Game.catches`), not in the fight: each net and empty cage turns one beaten non-boss monster into a catch, dearest kind first. `run.js` only gained `result.killed` (kills by kind). Nothing is caught if the leader was carried home; the net and cage are then kept. Catches still lower the population. A net or a cage used is gone. |
| Selling | A catch is worth 5 times a kill's gold plus 10, times the setting's pay (spider 30, mimic 80). It comes home in the haul (`haul.caught`), is tipped into `game.caught` with the gold, and waits caged at the hut until `sellcaught` (a row in the shop). Up to six cages show beside the hut in town (`town.setCaught`). |

Art: three new goods icons on the end of the atlas (`net`, `cage`, `pellet`) and `keeper_hunter`, made in `tools/make-art.js`. Running `npm run art` rewrites every sprite json with LF endings: keep only the new and changed ones.

The plot loop in `src/town.js` now tries 400 spots, not 80. With 80 only six of the plots were ever staked, so the Herbatorium had none; now all eight are. Houses near the new plots may have moved.

## Villagers in settled dungeons

Released as version 0.0.25.

- Rules in `src/game/villagers.js` (`villagersOf`, `tickVillagers`, `houseCap`, `VILLAGE`): the first family moves in 10 minutes after a dungeon is settled, then one more house every 25 minutes, 2 to 4 people each, at most min(8, 2 + floors) houses; everyone leaves when it is overrun. Stored as `game.villagers[id] = { since }`.
- The card has a Visit button for a settled dungeon: `src/visit.html` / `src/visit.js` show it with no monsters, the houses (`src/village.js`) and villagers walking about, in the dungeon's own light. Standalone: `src/visit.html?dungeon=3&houses=5`.

## Defences (step 2 of 4)

Released as version 0.0.25.

Bought per dungeon, once it has been settled (`pop[id].once`), from the Defences block of its card (`src/defcard.js`; clicks are `defend:<what>:<dungeon>`, `Game.act('defend', [what, id])`). Rules in `src/game/defences.js`, stored in `game.defs[id]`; `popOf` takes them into account, so the creep stays a straight line between changes (`Game.mind` stores a fresh `{ n, at }` when something is bought, and every `advance`, also for the time the game was closed).

- Prices are base x scale, scale = 1 for the first dungeon up to 5 for the eleventh (`scaleOf`): tower 500, gate 700, fortifications 1,600 (need the gate), each of up to 3 traps 350; guards a daily wage of 100 x scale from the pot, no price to hire.
- Gate: monsters get in at 60% of the pace. With fortifications 35%. Each trap catches 10% of those getting in and pays 2 x scale gold for each. Guards stop all of them while the pot can pay them; when it runs dry they leave at that moment (`defs[id].left`) and the creep carries on from there. The tower shows the count and the time to overrun on the card (without it the card says nobody is watching), and warns (card line and a red flag and lit beacon on the tower) when it will be overrun within 3 hours.
- Pictures: `src/defmark.js` (`town.setDefences`): gate, wall and palisade, tower, trap pits, and two guards (`folk_captain` sprite, `mindGuards` in `townwin.js`). To make room the woods are kept back from in front of each mouth (`roomFor` in `town.js`, `room` in `hills.js`), which re-rolls some of the trees there.
- The tower and the wall sit to the left of the mouth as the default camera sees it, so that the mouth and its glow stay in view.
- Not decided: guards are charged also while the dungeon is full of monsters again; wages while the game is closed are not capped at 8 hours.

## Repeat keeps going after a loss

Released as version 0.0.24.

A loss (or a retreat) no longer switches Repeat off: the adventurer is patched up, rests until fit (spirits back to steady, `MORALE.steady`), and goes out again, whatever their "if it goes badly" plan says. Repeat ends only when called off, or when they cannot be sent. "Try again for" now also has 8 hours, and rests until fit before going back. Code: `onward` and `finish` in `src/game/state.js`; checks in `tools/game-test.mjs`.

## Dearer adventurers

Released as version 0.0.24.

Hiring costs three times what it did: 180 gold, plus 45 for each better skill, plus 210 for each level above the first. Posters already up keep the price they were put up with. In `tools/playthrough.mjs` (3 adventurers) the second is hired at 0.4 hours and the third at 0.8 (were 0.0 and 0.1).

Asked at the same time, and answered but not built yet: what the currencies are for (gems and fame are only counted, never spent), a higher currency that gold is changed into at a falling rate, town levels that open shops, and a university that teaches spells.

## Version 0.0.23: half pay while closed

A run that ends while the game is closed brings home half its gold (`AWAY_PAY` in `src/game/state.js`); gems, finds, experience and fame are untouched. The "While you were away" notice says so. Time away still counts for at most 8 hours (`AWAY_CAP`), which the user was told is the recommendation: a night's sleep or a working day. The notice's new line has not been looked at on screen yet.

## Version 0.0.22: dearer town and gear

The user found about 3,000 gold waiting after a few hours away. Every building now costs 1,000 to 2,200 (11,800 for the whole town, was 4,950); shop improvements 4,000 to 15,000. Gear is dearer by tier: x1.5 plain, x2 iron, x2.5 steel and fire-steel, x3 citrine; kit steps rise more the further up they go. In `tools/playthrough.mjs` the whole town now takes 8 to 10 hours with one adventurer (was 4 to 5) and about 7 with three (was 3). Still open: with three or more adventurers, gold piles up into the hundreds of thousands once they reach the Painted Hills, and there is nothing to spend it on.

## Version 0.0.21: dialogue that makes sense

The user went through 106 doubtful lines (`dialogue-check.html`); their answers are in. `misplaced` in `src/sim/barks.js` keeps talk of the hollow, caves and slimes to the dungeons that have them. The user chose to LEAVE: the way orcs, goblins and the restless dead change borrowed lines, dungeon lines said in town, and the leader speaking when a feather saves somebody else.

## Version 0.0.20: the name

The game is called Diorama Dungeons, without "Pocket Quests". On the play copy and itch.io. The itch.io banner is `docs/cover/banner.png` (`python tools/make-cover.py banner`), the cover `docs/cover/cover-630.png`.

## Version 0.0.19: plots that light up, goats that graze

- `ghosts` and `glowPlots` in `src/townwin.js`. They show while the pot's card, or an empty plot's, is open.
- A goat's health is kept (`goat.health`) and comes back by grazing: `GRAZE` in `src/game/goats.js`.

## Version 0.0.18

Goats go "baah" by themselves: `BAAH` in `src/townwin.js`, and in the dungeons in `src/view.js`.

## Version 0.0.17: the loading screen everywhere

`src/loading.js` now starts the town and dungeon pages as well as the title page. Test windows open off the screen and silent. The cover is made by `tools/make-cover.py` from a photograph of the real game.

## What was checked, and what was not

**Checked by the tests** (`npm test`, all passing): gold is not in the pot until the walk is over, also while the game is closed; score and newcomers; each new skill does something; five and no more; letting someone go; a party shares one run, replays identically, shares experience and gold; two get through where one cannot; someone who drops out comes home as if carried; no line of dialogue repeats before its pool is used up.

**Seen on screen:** the list of five adventurers; "to the pot" status and the pot filling; the companion chooser with party power; skills on the Kit sheet; the Let go question; new faces on the notice board with levels; three runs docked at once, one of them a party; a party of three in a dungeon with their health bars.

**Not seen or heard by anyone yet:**
- the jingle itself, and the moment of tipping in at the pot
- five runs docked at once
- a companion dropping out, and the report card's lines about companions
- a companion's level-up banner
- the minimised info box for a party
- most of the new dialogue: a parallel worker wrote it and only about 120 lines were read back. Every line was checked by script for length and for letters the pixel font has.

## Do next, in this order

1. **Play it.** Double-click `Play Diorama Dungeons.cmd`. Look at the items in the "not seen" list above.
2. **Put it on the play copy** once it feels right. This is also what updates the Windows version. `_site/` must be a clone of the play repository (`git clone https://github.com/Deepspace000/diorama-dungeons-play.git _site`) before `npm run site`:
   ```
   npm run site
   cd _site
   git add -A
   git commit -m "Web copy of the game"
   git push https://github.com/Deepspace000/diorama-dungeons-play.git HEAD:main
   ```
3. **Decide these**, all of which were my guesses:
   - *Parties are strong.* Three newcomers get through every dungeon of the first area. The power number says so honestly (three newcomers rate about 14), but it makes the area easy. Either leave it, or make creatures hardier for each extra member.
   - *Three beds, then the loft for five.* Or five from the start?
   - *Which skills come at which score, and how fast newcomers' levels rise.* See the tables in `docs/progression.md`.
   - *Standing orders ("Repeat") and "try again" plans only work for someone going alone.*
4. **Rough edges in parties:** companions do not speak; they overlap one another in a fight; everyone is drawn holding a sword whatever they carry.
5. **Still open from before:** the club or spear shown in the hand; a look at statues, mist, puddles and roof light on screen; the README does not yet cover the title page, buildings, pastimes or window modes; dungeons for level 4 and up; orders before a run; music.

## Sound

Sound was muted in the two copies of the game that were open in Claude's browser pane (the local one and the play copy). The ♪ button at the top right, or the M key, turns it back on.

## Testing

| Command | What it does |
|---|---|
| `npm test` | Plays every dungeon without graphics, then about 100 checks of the game outside a run |
| `node tools/playthrough.mjs 3 24` | Plays a whole game from the start with three adventurers, for 24 hours of the game's clock, and prints when each thing was reached |
| `node tools/boss.mjs 6 60 0 1` | How often the boss of dungeon 6 wins over 60 runs on setting 0 against one adventurer, with and without the right armour |
| `node tools/hard.mjs 11 12` | How often each tier of gear gets through dungeon 11 at every setting, over 12 runs |
| `node tools/calibrate.mjs 0 20 mates=1` | How often a pair gets through each dungeon (`mates=2` for three) |
| `npx electron . --shots=_shots/x --save=_shots/save7.json` | A picture of a five-adventurer town (the fixtures in `_shots/` are not in the repository) |
| `... "--do=go:1:3:5;wait:14000" --js=_shots/dockall.js` | Sends adventurer 1 to dungeon 3 with adventurer 5, then docks every run |
| `... --solo "--query=dungeon=3&ff=40&mates=5,7&mute=1"` | A stand-alone run with two companions |

## Personalities

Released as version 0.0.25.

- The player picks the first adventurer's personality after their name (`PERSONALITIES` in `src/hud.js`, `picked` in `src/dungeon.js`, `desk.begin(name, voice)`).
- With "they manage it", a healing draught is drunk below a share of health set by personality (`DRINK_AT` in `src/sim/run.js`: scared 30% down to angry 10%, every one different).
- Walking by personality (`PACE` in `src/sim/run.js`): optimistic and dark walk 12% faster; angry 14% slower and stops to sulk; depressed 20% slower; scared stops often and briefly; neurotic stops to think; chatty stops to talk to things nearby. New line kinds `startle`, `chatter`, `sulk` in `src/sim/barks.js`. `nextPause` starts at a fixed 9 s so no extra dice are drawn when a run begins (an extra draw changed every run's outcome and broke the party test).
- The report card shuts by itself after 60 seconds, counting down on its Close button; a click or scroll starts the minute again (`SHUT_AFTER` in `src/dungeon.js`).

## Jewel title screen

Released as version 0.0.27.

The title page (`src/title.js`, `src/title.html`) no longer shows the town. The name is drawn in gemstones (`src/gemtitle.js`: the game's own pixel letters, one cut stone per pixel, fixed seed `SEED`, painted once per window size onto the `#gems` canvas; the twinkling stars and the two gems beside the pointed menu item are drawn every frame on `#glints`). Behind it is the live Glass Cathedral rampart (dungeon 12, floor 5) built with `buildWorld` and the dungeon lens, drifting slowly. Building the whole floor took 5 seconds, so `cutOut()` in title.js builds only a box round the rampart (about 0.3 s; the title is ready in under a second here). `?cam=x,y,h` and `?gemseed=n` are testing aids. Not played on a real iPad.

## 28 Dec 2026: 0.0.47 and 0.0.48

- 0.0.47: god strikes and level-ups were broken in 0.0.46 by comments put in the middle of a line, which swallowed the code after them. Fixed, with checks in tools/game-test.mjs. 3 free strikes a run. The tests print FAIL (not `not ok`): look at the exit code.
- 0.0.48: adventurers can visit settled dungeons. `doing = { what: 'visit', where: <dungeon> }` in state.js (`act('visit')`, `act('visithome')`), numbers in ACTIVITIES.visit (buildings.js). What is seen: src/visitors.js, used by src/visit.js. Lines and shops: src/game/visittalk.js. The first house on each floor of a village is a shop (village.js).
- Pictures of a visit: `--page=src/visit.html "--query=demo=1&dungeon=3&houses=4&with=Bram,Wren"`.
- The shops only talk. Nothing can be bought in them yet.
