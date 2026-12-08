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
4. **Standing orders.** A simple "Repeat" switch is built: the adventurer rests 8 seconds at the tavern and goes out again until called off or beaten.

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
| 2 | about 20 h | 9 to 11 | One to three hours each |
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

## What is built so far

- The level curve and the health and attack growth above (`src/sim/run.js`).
- Glowcap Hollow, paying 18 experience on a first clear and 10.8 on a repeat.
- A level and gauge in the dungeon window and in the town's roster, and fireworks on a new level.
- None of the level 1 area's longer dungeons yet. Until they exist, reaching level 2 means about 45 repeats of the tutorial cave.
