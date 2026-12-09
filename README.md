# Diorama Dungeons

An idle game for Windows: send adventurers into pocket-sized dungeons, get their runs graded, and build a town from a tiny tavern.

This build has **the town, the five dungeons around it, and six more in the Painted Hills**, over a bridge at the end of the road. On first launch you name an adventurer and watch them through Glowcap Hollow. After the report card they arrive at the tavern, and from then on the game opens on the town.

## Run it

```
npm install
npm start
```

If `Play Diorama Dungeons.cmd` says the game is not set up, also run `npx install-electron`: `npm install` alone does not fetch Electron.

To play it in a browser instead, run `npm run serve` and open <http://localhost:5179/>. There, a dungeon run opens in a frame that floats over the town: drag it by its bar, pull its corner to resize it.

## How it plays

**An adventurer rarely gets through a dungeon on the first go.** Every adventurer has a *power* number and every dungeon a rating such as 6-8: under the first number they will almost surely be carried home, at the second they should manage. A newcomer has power 5.

| | |
|---|---|
| **Kit** | Sharpening (+1 attack), a padded jerkin (+6 health) and a buckler (+1 defence) are bought a step at a time from the innkeeper's shelf. Their level limits how many steps. |
| **Bosses** | Any boss can win on a bad day: its blows vary widely, and some are crushing. The right armour softens them, and never stops them. The dungeon's card says which tier is called for. |
| **Tiers** | Weapons and armour come in plain, iron, steel, fire-steel and citrine. The last two need the shop improved, and finds from the dungeons as well as gold. |
| **Quests** | People in the country have jobs. Accept one and what they want turns up in one dungeon. Hand it in for gold, finds or something to wear. |
| **Settings** | Beat a dungeon and it can be set to Hard, then Very hard, then Deadly. Each pays more. |
| **Weapons** | Sword (slash), club (bash), spear (stab). Creatures are weak to one kind of blow and may shrug off another. |
| **Knowledge** | An adventurer learns what hurts a creature by beating it (three of a kind, or one meeting with a boss), and from then on takes up the right weapon if they carry it. Until then they find out by trial. |
| **Pack** | Everything carried takes a slot: each weapon, each healing draught, coins (40 to a slot, more in the Painted Hills), gems and finds. They start with a three-slot belt pouch. What does not fit is left behind. |
| **Morale** | A fall knocks it down; rest, a drink and winning mend it. Low morale weakens them until they are steady again. Worn out, they will not go at all. |
| **Plan** | What they do after a fall with nobody watching: rest, have a drink, or patch up and try again for 15 minutes, an hour or four. |
| **Style** | Brisk, plodding, fussy, overthinker, reckless, dreamy or steady. It changes how fast they get through a dungeon and what it costs them. |
| **Kind** | Most are human; there are also an orc, a goblin, a skeleton and one of the restless dead, each with a small quirk. |
| **Skills** | Each adventurer has two, from a list that grows with the town. |
| **Together** | Up to five adventurers. Several can be sent into one dungeon: the first leads, the rest fight alongside, and there are three to six times the creatures. |
| **The pot** | After a run each one walks back and tips what they carry into the gold pot. Only then can it be spent. |
| **Town score** | A point for every building. Each new one brings better newcomers to the notice board. |

**The town window** is the hub.

| Control | What it does |
|---|---|
| Mouse wheel, drag | Zoom and slide the view |
| Click an adventurer | Their card: what they are doing, mood, health and last run. Open their Kit, **Feed** them (a meal, 8 gold), **Treat** them to time off, or **Reward** them (25 gold, mood up 15 at once, every ten minutes at most) |
| Click the tavern | Go inside. The notice board has a poster for each adventurer looking for work |
| Click somebody with a mark over them | Their quest. **!** has a job for you, **...** is waiting, a green star is ready to hand in. The quest list is at the top |
| Click a thicket with something behind it | Explore it. There are seven hidden places |
| Click a cave | What lives there, what it holds, how hard it is set, and who goes. With two or more: **Send together** as one party, or **Send each alone** on a run of their own |
| **Send** | Pick a dungeon for one adventurer, and anyone to send with them |
| Click a shop, or the innkeeper | The blacksmith, armourer, trader and herbatorium each have their own goods. Pick who you are buying for. An empty plot shows what its shop would sell |
| **Kit** | The adventurer's sheet: power, morale, pack, weapons, gear, what they know, their plan, and the way to each shop |
| **Watch** | Reopen the window for a run in progress |
| **Repeat** | A standing order: after a win or a loss, rest until fit and go out again, until called off |

**A dungeon window** shows one run. It can be closed at any time: the run carries on, and carries on while the game itself is closed (up to 8 hours).

| Control | What it does |
|---|---|
| Mouse wheel | Zoom between the whole cross-section and a close view of the adventurer |
| Click a weapon or draught in the pack | Take that weapon in hand, or drink. **auto / by hand** says who manages the pack |
| Click the cracked wall | Nudge the adventurer to look at it (there is a secret behind it) |
| **Call back** | Cancel the run and bring the adventurer home |
| **Nudges on/off** | Off is pure idle: no help from you, and a small bonus on the report card |
| **M** | Sound on or off |

The small map in the corner fills in as they explore, with the floors already behind them stacked above it.

`npm run itch` builds the browser and Windows versions for itch.io into `_itch/`. Upload them with `butler push _itch/html bickering-goat/diorama-dungeons:html5 --userversion X` and `butler push _itch/windows bickering-goat/diorama-dungeons:windows --userversion X`.

The Windows version updates itself from the public play copy: every time it starts it reads `win.json` there, downloads the files that changed, and uses them from the next start. So **every release also needs `npm run site` and a push of `_site/`** (see NEXT.md), or players of the Windows version will not get it. Raise `shell` in `package.json` only when Electron or `boot.js` changes: the game then asks players to download it again from itch.io.

Windows may warn players the first time they start the download, before any of the game can run. What to do is in `tools/windows-warning.txt`, which `npm run itch` puts beside the .exe; the same words belong in the itch.io page's install instructions.

`dialogue-editor.html` holds every line in the game, to change, take out or add to. **Save file** makes a copy with the changes inside, which the game loads on the title page under Settings. To give a saved copy to everybody: `node tools/use-script.mjs "My dialogue.html"`. After changing any dialogue in the code, run `node tools/make-editor.mjs` to bring the editor up to date.

Every release needs an entry at the top of `src/news.js`: it is what players see under "What's new".

`NEXT.md` says where the work stands and what is still to be checked.

Progress is saved in `.diorama-dungeons/save.json` in your home folder. Delete that file to start over.

## How it is put together

A run is never played by the window that shows it. It is fully decided by its level, the adventurer, a seed and any nudges, so its state at any moment can be worked out from the time it started. What adventurers do between runs is worked out from the clock in the same way. The desktop shell keeps the game; windows only show it.

| Path | What it is |
|---|---|
| `src/touch.js`, `src/page.css` | Playing with fingers on a tablet: pinching, and what every page shares. |
| `boot.js`, `updater.js` | What the Windows version starts with (it picks the installed copy of the game or a newer downloaded one), and the part that looks for and downloads a new version. |
| `main.js`, `preload.js` | The desktop shell (Electron): keeps and saves the game, opens the town and run windows, sends notices. |
| `src/webdesk.js`, `src/index.html` | The same game kept in the browser, for playing without the desktop shell. |
| `src/game/state.js` | The game outside a run: adventurers, hiring, the shop, sending, rewards, morale, plans, runs finishing while away. |
| `src/game/quests.js` | The people, their quests, and the hidden places. |
| `src/sim/run.js` | One run: the adventurer, the creatures, fights, the pack, what they learn, grading. |
| `src/sim/gear.js` | Weapons, packs, kit, working styles, the cast of looks and kinds. |
| `src/sim/gen.js` | Builds a floor from a recipe, in one of four shapes: halls joined by ladders, long stairs, a shaft with ledges, a loop round a middle room. |
| `src/sim/grid.js` | The dungeon as a grid of blocks, and route-finding through it. |
| `src/sim/rooms.js` | Builds the floors of the Painted Hills from rooms: halls, pits, platforms, climbs, traps and hidden rooms. `node tools/rooms-test.mjs 8` prints them. |
| `src/sim/barks2.js` | What adventurers say in the Painted Hills. Added to the lines below when the game loads. |
| `src/sim/barks3.js` | What they say about quests. |
| `src/sim/barks.js` | What adventurers say: lines by moment, ten kinds of talker, and the rules that keep it from repeating. |
| `src/level1.js`, `src/levels.js` | The hand-made first dungeon, and the list of dungeons with their ratings. |
| `src/themes.js` | What each kind of dungeon looks like: stone, brick shapes, carved signs, statues, growths, webs, mist, wet patches, light through the roof. |
| `src/dungeon.js`, `src/view.js`, `src/world.js` | A dungeon window: the scene built from the layout, and the sprites and effects that follow the run. |
| `src/townwin.js`, `src/town.js`, `src/tavern.js` | The town window: the wooded island, the inside of the tavern, the roster, the sheet. |
| `src/masonry.js`, `src/hillprops.js`, `src/trapview.js` | The Painted Hills' six ways of laying bricks; their pillars, lamps, banners and platforms; their moving traps. |
| `src/country.js` | Fields, cottages, windmill, barn and the hidden places. |
| `src/hills.js` | The bridge and the second island. |
| `src/hud.js` | Pixel font, stat block, pack bar, speech bubbles, report card. |
| `src/atlas.html` | A reference page: every floor of every dungeon drawn as a map, and every creature. |
| `tools/make-art.js` | Draws every texture and sprite in code and writes the PNG files in `assets/`. |
| `docs/progression.md` | How long levels and areas take, and how power and ratings are set. |

## Art and music

All art is generated by `npm run art` (`tools/make-art.js`, and `tools/art-hills.js` for the Painted Hills) and saved as ordinary PNG files in `assets/`. Any of them can be repainted or replaced by hand. Sprites and stone share one scale: 16 pixels to a block. Adventurers are put together from a head, a body and a pair of legs; `tools/_preview/cast.png` shows them all.

Music is not generated. Put your own tracks in `assets/music/` under the names listed in the README there.

## Testing

```
npm test
```

plays every dungeon with no graphics, then checks hiring, the shop, packs, knowledge, morale, plans, away-time and old saves.

| Command | What it does |
|---|---|
| `node tools/sim-test.mjs 3 7 -v` | Dungeon 3, seed 7, every event. Add `bare` for a newcomer with no kit, `map` to print the floors |
| `node tools/calibrate.mjs 2 30` | How often each strength of adventurer gets through dungeon 2, over 30 runs. This is what the ratings are set from |
| `node tools/playthrough.mjs 3 24` | Plays a whole game from the start and prints when each thing was reached |
| `node tools/hard.mjs 11 12` | How often each tier of gear gets through dungeon 11 at every setting, over 12 runs |
| `node tools/shape-test.mjs ring` | Prints a floor of one shape as text |
| `npx electron . --shots=_shots/x --save=fixture.json` | Opens the game on a saved fixture, takes a picture of every window, and quits |

In a browser, `/src/dungeon.html?solo=1&dungeon=4&ff=30&kit=2,2,2&weapons=sword,club&slots=8&knows=all` jumps 30 seconds into a stand-alone run with a chosen adventurer, and `/src/town.html?slot=test` keeps a separate test game.
