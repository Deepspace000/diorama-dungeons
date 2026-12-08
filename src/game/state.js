// The whole game outside a single run: who you have hired, what you own, and who is out where.
// No drawing and no windows here, so it can be tested on its own.
//
// A run is never "played" by the window that shows it. It is fully decided by its level, the
// adventurer, a seed and any nudges, so anyone can work out where it has got to from the time
// it started. That is what lets a run carry on with its window closed, or with the game closed.
import { DungeonRun, TICK } from '../sim/run.js';
import { DUNGEONS, getLevel } from '../levels.js';
import { VOICES } from '../sim/barks.js';

export const HIRE_COST = 80;               // a typical price; each poster names its own
export const LOOKS = 6;                    // how many different-looking adventurers there are sprites for
export const BEDS = 2;                       // a tiny tavern sleeps two
export const AWAY_CAP = 8 * 3600;            // runs make at most this many seconds of progress while the game is closed
const REST_AFTER_FAILING = 90;
const NAMES = ['Bram', 'Odile', 'Fenn', 'Marigold', 'Tobin', 'Sable', 'Quill', 'Hester', 'Rook', 'Ansel', 'Pim', 'Vesper'];
const TRAITS = ['Kind', 'Curious', 'Hasty', 'Sturdy'];
const FAME = { S: 5, A: 4, B: 3, C: 2, D: 1 };
const REST_BETWEEN_REPEATS = 8;              // seconds at the tavern before going out again on a standing order
const VOICE_NAMES = Object.keys(VOICES);
const nameNumber = (name) => [...name].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;

export function levelName(id) { return DUNGEONS[id] ? DUNGEONS[id].name : 'somewhere'; }
// Several returns boiled down to one line per adventurer, for the "while you were away" notice.
export function summarise(done) {
  const by = new Map();
  for (const d of done) {
    const s = by.get(d.heroId) || { heroName: d.heroName, levelName: d.levelName, trips: 0, gold: 0, fame: 0, best: null, failed: 0, level: d.level, levelUp: false };
    s.trips++; s.gold += d.gold; s.fame += d.fame; s.level = d.level; s.levelUp = s.levelUp || d.levelUp;
    if (d.kind === 'failed') s.failed++;
    if (d.kind === 'won' && (!s.best || 'SABCD'.indexOf(d.letter) < 'SABCD'.indexOf(s.best))) s.best = d.letter;
    by.set(d.heroId, s);
  }
  return [...by.values()];
}

export class Game {
  constructor(save, now) {
    const s = save && save.version === 2 ? save : Game.fromOldSave(save);
    Object.assign(this, { gold: 0, gems: 0, fame: 0, materials: {}, heroes: [], runs: [], clears: {}, nextId: 1, away: [], settings: { nudges: true, notify: null, muted: false }, lastSeen: now }, s);
    this.sims = new Map();                   // run id → the worked-out run so far (not saved)
    for (const h of this.heroes) if (!VOICES[h.voice]) h.voice = VOICE_NAMES[nameNumber(h.name) % VOICE_NAMES.length];
    // time away from the game counts, but only up to a limit
    if (!this.offers) this.offers = [];
    this.fillOffers(now);
    const gone = (now - this.lastSeen) / 1000;
    if (gone > AWAY_CAP) for (const r of this.runs) r.startedAt += (gone - AWAY_CAP) * 1000;
    this.lastSeen = now;
  }
  // The first build kept a single adventurer in a flat file; carry that over.
  static fromOldSave(old) {
    if (!old || !old.name) return {};
    const c = old.clears && old.clears[1];
    return {
      gold: old.gold || 0, gems: old.gems || 0, materials: old.materials || {}, nextId: 2,
      heroes: [{ id: 1, name: old.name, look: 1, traits: ['Kind', 'Curious'], level: old.level || 1, xp: old.xp || 0, runId: null, restUntil: 0, last: null }],
      clears: c ? { 1: { best: { letter: c.letter, total: c.total }, count: 1, lastTime: c.time, bestTime: c.time } } : {},
      settings: { nudges: old.nudges !== false, notify: null, muted: false },
    };
  }
  toJSON() { const { sims, ...rest } = this; return { version: 2, ...rest }; }
  hero(id) { return this.heroes.find((h) => h.id === id); }
  run(id) { return this.runs.find((r) => r.id === id); }

  // ── adventurers ──
  addHero(name, opts = {}) {
    const hero = { id: this.nextId++, name, look: opts.look || 1, traits: opts.traits || ['Kind', 'Curious'], voice: opts.voice || VOICE_NAMES[nameNumber(name) % VOICE_NAMES.length], level: 1, xp: 0, runId: null, restUntil: 0, repeat: null, last: null };
    this.heroes.push(hero); return hero;
  }
  // Three adventurers looking for work, each with a poster on the tavern's notice board.
  // What kind of talker each one is stays unsaid; the wording of the poster gives it away.
  fillOffers(now) {
    let k = (Math.floor(now) % 9973) + this.offers.length * 131 + this.nextId * 17;
    const pick = (list) => list[(k = (k * 31 + 7) % 9973) % list.length];
    const taken = (key) => [...this.heroes, ...this.offers].map((p) => p[key]);
    for (let guard = 0; this.offers.length < 3 && guard < 50; guard++) {
      const names = NAMES.filter((n) => !taken('name').includes(n)), voices = VOICE_NAMES.filter((v) => !taken('voice').includes(v));
      const looks = Array.from({ length: LOOKS }, (_, i) => i + 1).filter((l) => !taken('look').includes(l));
      const a = pick(TRAITS); let b = pick(TRAITS); while (b === a) b = pick(TRAITS);
      const cost = 60 + ([a, b].includes('Sturdy') ? 15 : 0) + ([a, b].includes('Hasty') ? 15 : 0) + pick([0, 5, 10, 15]);
      this.offers.push({ id: this.nextId++, name: pick(names.length ? names : NAMES), look: pick(looks.length ? looks : [2, 3, 4, 5, 6]), traits: [a, b], voice: pick(voices.length ? voices : VOICE_NAMES), cost, pitch: pick([0, 1]) });
    }
  }
  canHire(offerId) {
    const offer = this.offers.find((o) => o.id === offerId) || this.offers[0];
    if (this.heroes.length >= BEDS) return { ok: false, why: `The tavern only has ${BEDS} beds.` };
    if (!offer) return { ok: false, why: 'Nobody is looking for work today.' };
    if (this.gold < offer.cost) return { ok: false, why: `${offer.name} wants ${offer.cost} gold.` };
    return { ok: true, why: '' };
  }
  hire(now, offerId) {
    const offer = this.offers.find((o) => o.id === offerId) || this.offers[0];
    if (!this.canHire(offer && offer.id).ok) return null;
    this.gold -= offer.cost;
    this.offers = this.offers.filter((o) => o !== offer);
    const hero = this.addHero(offer.name, { look: offer.look, traits: offer.traits, voice: offer.voice });
    this.fillOffers(now);                    // a new poster goes up in the gap
    return hero;
  }

  // ── sending someone out ──
  canSend(hero, levelId, now) {
    if (!hero || !DUNGEONS[levelId]) return { ok: false, why: 'No such place.' };
    if (DUNGEONS[levelId].needs && !this.clears[DUNGEONS[levelId].needs]) return { ok: false, why: 'Nobody knows the way there yet.' };
    if (hero.runId) return { ok: false, why: `${hero.name} is already out.` };
    if (hero.restUntil > now) return { ok: false, why: `${hero.name} is resting.` };
    return { ok: true, why: '' };
  }
  send(heroId, levelId, now) {
    const hero = this.hero(heroId);
    if (!this.canSend(hero, levelId, now).ok) return null;
    const rec = {
      id: this.nextId++, heroId, levelId, seed: (Math.floor(now) % 1000003) + heroId * 7919, startedAt: now, nudges: [],
      repeat: !!this.clears[levelId], hero: { name: hero.name, level: hero.level, xp: hero.xp, traits: hero.traits, look: hero.look, voice: hero.voice, voiceKnown: !!hero.last || hero.id === this.heroes[0].id },
    };
    this.runs.push(rec); hero.runId = rec.id;
    return rec;
  }
  // A nudge the player gave, noted by the step of the run it landed on, so it replays exactly.
  nudge(runId, step, kind) {
    const rec = this.run(runId); if (!rec) return false;
    rec.nudges.push({ step, kind }); rec.nudges.sort((a, b) => a.step - b.step);
    this.sims.delete(runId);                 // work the run out afresh with the nudge in place
    return true;
  }

  // ── working out where a run has got to ──
  static play(rec, seconds, from) {
    const sim = from || { run: new DungeonRun(getLevel(rec.levelId), rec.hero, rec.seed, { repeat: rec.repeat }), step: 0 };
    while (!sim.run.finished && (sim.step + 1) * TICK <= seconds) {
      for (const n of rec.nudges) if (n.step === sim.step) sim.run.nudge(n.kind);
      sim.run.tick(); sim.step++; sim.run.drain();
    }
    return sim;
  }
  // Bring every run up to the present. Returns the ones that finished since last time.
  advance(now) {
    const done = [];
    for (let again = true, guard = 0; again && guard < 20000; guard++) {      // someone on repeat may fit in many trips
      again = false;
      for (const rec of [...this.runs]) {
        const sim = Game.play(rec, (now - rec.startedAt) / 1000, this.sims.get(rec.id));
        this.sims.set(rec.id, sim);
        rec.status = { t: sim.run.t, hp: sim.run.hero.hp, hpMax: sim.run.hero.hpMax, state: sim.run.hero.state, floor: sim.run.floorIndex + 1, floors: sim.run.level.floors.length };
        if (sim.run.finished) { done.push(this.finish(rec, sim.run.result, rec.startedAt + sim.run.t * 1000)); again = true; }
      }
    }
    this.lastSeen = now;
    return done;
  }
  finish(rec, result, at) {
    const hero = this.hero(rec.heroId), L = result.level.id;
    this.gold += result.loot.gold; this.gems += result.loot.gems;
    for (const [k, v] of Object.entries(result.loot.materials)) this.materials[k] = (this.materials[k] || 0) + v;
    let fame = 0;
    if (result.kind === 'won') {
      const c = this.clears[L] || (this.clears[L] = { best: null, count: 0, lastTime: 0, bestTime: Infinity });
      fame = FAME[result.letter] * (c.count === 0 ? 2 : 1);
      c.count++; c.lastTime = Math.round(result.time); c.bestTime = Math.min(c.bestTime ?? Infinity, c.lastTime);
      if (!c.best || result.total > c.best.total) c.best = { letter: result.letter, total: result.total };
    }
    this.fame += fame;
    if (hero) {
      hero.level = result.hero.level; hero.xp = result.hero.xp; hero.runId = null;
      hero.restUntil = result.kind === 'failed' ? at + REST_AFTER_FAILING * 1000 : 0;
      hero.last = { levelId: L, kind: result.kind, letter: result.letter, at };
    }
    this.runs = this.runs.filter((r) => r.id !== rec.id); this.sims.delete(rec.id);
    // a standing order: rest a moment, then out again. A failure ends it.
    let again = false;
    if (hero && hero.repeat) { if (result.kind === 'won') again = !!this.send(hero.id, hero.repeat, at + REST_BETWEEN_REPEATS * 1000); else hero.repeat = null; }
    return { runId: rec.id, heroId: rec.heroId, heroName: rec.hero.name, levelName: result.level.name, kind: result.kind, letter: result.letter, gold: result.loot.gold, fame, at,
      level: result.hero.level, levelUp: result.hero.levelsGained > 0, again };
  }
}
