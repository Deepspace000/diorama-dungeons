// The game kept in the browser itself, for when there is no desktop app behind the page: the
// preview, and later a phone. It offers the same calls as the desktop app (see preload.js).
// There is one window, so "watching" a run means going to its page, and progress is saved in
// the browser's own storage. Runs are worked out from the clock, so they carry on whichever
// page is open, and while none is.
import { Game, HIRE_COST, BEDS, summarise } from './game/state.js';

const KEY = 'diorama-game';
let made = null;

export function webDesk() {
  if (made) return made;
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* start fresh */ }
  const game = new Game(saved, Date.now()), listeners = [];
  const missed = game.advance(Date.now());
  if (missed.length) game.away = [...game.away, ...summarise(missed)];
  const save = () => localStorage.setItem(KEY, JSON.stringify(game));
  const copy = (v) => JSON.parse(JSON.stringify(v));
  const snapshot = () => copy({
    now: Date.now(), gold: game.gold, gems: game.gems, fame: game.fame, materials: game.materials, heroes: game.heroes, runs: game.runs,
    clears: game.clears, settings: game.settings, away: game.away, hire: { cost: HIRE_COST, beds: BEDS, ...game.canHire() }, watching: [], offers: game.offers || [],
  });
  const changed = () => { save(); const s = snapshot(); for (const fn of listeners) fn(s); };
  const page = (name) => { location.href = new URL(name, import.meta.url).href.replace('/webdesk.js', '/'); };
  const go = (file) => { location.href = new URL('./' + file, location.href).href; };
  save();
  setInterval(() => { const done = game.advance(Date.now()); if (done.length) save(); const s = snapshot(); for (const fn of listeners) fn(s); }, 500);
  void page;

  made = {
    state: async () => snapshot(),
    run: async (id) => { const rec = game.run(id); return rec ? { rec: copy(rec), now: Date.now() } : null; },
    begin: async (name) => {
      const hero = game.heroes[0] || game.addHero(String(name).slice(0, 12) || 'Wren');
      const rec = game.send(hero.id, 1, Date.now()) || game.run(hero.runId);
      changed(); return { rec: copy(rec), now: Date.now() };
    },
    send: async (heroId, levelId, watch) => {
      const rec = game.send(heroId, levelId, Date.now());
      if (!rec) return null;
      changed();
      if (watch && watch !== 'here') go('dungeon.html?run=' + rec.id);
      return { rec: copy(rec), now: Date.now() };
    },
    watch: async (id) => { if (game.run(id)) go('dungeon.html?run=' + id); return true; },
    nudge: async (id, step, kind) => { const ok = game.nudge(id, step, kind); if (ok) save(); return ok; },
    hire: async (offerId) => { const h = game.hire(Date.now(), offerId); if (h) changed(); return h ? copy(h) : null; },
    repeat: async (heroId, levelId) => { const h = game.hero(heroId); if (h) { h.repeat = levelId || null; changed(); } return true; },
    setting: async (key, value) => { game.settings[key] = value; changed(); return true; },
    awaySeen: async () => { game.away = []; changed(); return true; },
    town: async () => { go('town.html'); return true; },
    music: async () => [],
    onChange: (fn) => listeners.push(fn),
    reset: () => { localStorage.removeItem(KEY); },
  };
  return made;
}
