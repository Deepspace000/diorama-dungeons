// One adventurer's run through one dungeon, worked out step by step with no drawing at all.
// Whatever shows the run reads this.hero, this.mobs and the list of this.events.
// The same level, hero and seed always play out the same way.
import { Nav } from './grid.js';
import { rng } from './rng.js';
import { Narrator } from './barks.js';

export const TICK = 1 / 30;
const WALK = 1.9, CLIMB = 1.9, GRAVITY = 22, ATTACK_CD = 0.72;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Levels are slow and each one matters: about a fifth more health and attack per level.
// Experience needed: about an hour of level 1 dungeons for level 2, each level after that about
// 30% longer than the last up to level 8, then a steady amount. (docs/progression.md has the table.)
export function xpToNext(level) { return Math.round(500 * Math.pow(1.6, Math.min(level, 8) - 1) / 10) * 10; }
export function xpForLevel(level) { let total = 0; for (let l = 1; l < level; l++) total += xpToNext(l); return total; }   // total needed to reach a level
export function heroStats(level, traits = []) {
  const L = Math.max(1, level), grow = Math.pow(1.2, L - 1);
  return { hpMax: Math.round(30 * grow) + (traits.includes('Sturdy') ? 4 : 0), atk: Math.round(4 * grow * 10) / 10, def: 1 + Math.floor((L - 1) / 2), xpNext: xpForLevel(L + 1), xpFrom: xpForLevel(L) };
}

// Creatures of the first dungeon. weak / resist name a kind of blow: slash, bash or stab.
export const MOBS = {
  slime:    { hp: 8,  atk: 2, r: 0.45, xp: 1,  gold: 2,  weak: 'slash', resist: 'stab', speed: 1.3, period: 0.75, atkCd: 1.3 },
  slimelet: { hp: 3,  atk: 1, r: 0.28, xp: 1,  gold: 1,  weak: 'slash', resist: 'stab', speed: 1.8, period: 0.55, atkCd: 1.1 },
  bat:      { hp: 5,  atk: 2, r: 0.35, xp: 1,  gold: 3,  weak: 'stab', atkCd: 1.6 },
  spider:   { hp: 7,  atk: 3, r: 0.4,  xp: 2,  gold: 4,  weak: 'bash', atkCd: 1.5 },
  boss:     { hp: 45, atk: 4, r: 1.1,  xp: 6,  gold: 20, weak: 'slash', resist: 'bash', speed: 0.8, period: 1.0, atkCd: 2.9, rank: 'boss' },
};

export class DungeonRun {
  constructor(level, heroSave, seed = 1, opts = {}) {
    this.level = level; this.grid = level.grid.clone(); this.nav = new Nav(this.grid);
    this.rand = rng(seed); this.voice = new Narrator(seed, heroSave.voice);
    this.t = 0; this.events = []; this.finished = false; this.result = null; this.ending = null;
    this.allowNudges = opts.nudges !== false; this.nudgesUsed = 0; this.repeat = !!opts.repeat;
    this.timers = []; this.nextId = 1;

    const traits = heroSave.traits || ['Kind', 'Curious'], s = heroStats(heroSave.level || 1, traits);
    this.hero = {
      name: heroSave.name || 'Adventurer', x: level.start.x + 0.5, y: this.grid.h + 2.4, px: 0, py: 0, face: 1,
      hp: s.hpMax, hpMax: s.hpMax, atk: s.atk, def: s.def, level: heroSave.level || 1, xp: Math.max(heroSave.xp || 0, s.xpFrom), xpNext: s.xpNext, xpFrom: s.xpFrom,
      gold: 0, gems: 0, materials: {}, weapon: 'slash', traits, look: heroSave.look || 1, voice: this.voice.voice, speed: traits.includes('Hasty') ? 1.08 : 1,
      state: 'climb', node: null, vy: 0, falling: false, cd: 0.4, hurt: 0, web: 0, act: null, attack: null, dodge: null, guard: 0, stepT: 0,
    };
    if (opts.weak) { this.hero.hp = this.hero.hpMax = 9; this.hero.atk = 2; }      // testing aid: an underpowered hero
    this.startHp = this.hero.hpMax;
    this.hero.px = this.hero.x; this.hero.py = this.hero.y;

    this.stats = { taken: 0, kills: 0, spawned: 0, weakHits: 0, crits: 0, dodges: 0, cleanFights: 0, deeds: 0, goldPossible: 0, xp: 0, levels: 0 };
    this.mobs = [];
    for (const m of level.mobs) this.spawn(m.kind, m.x, m.y, m);
    this.secret = { state: 'hidden', rolled: false };       // hidden → wanted → open → looted, or lost
    this.flags = { cocoon: false, fountain: false, treasure: false, arrived: false, stairs: false, bossHalf: false };
    this.goals = ['cocoon', 'fountain', 'treasure']; this.goalAt = 0;
    this.fight = null; this.route = null; this.seg = 0; this.arriveDo = null; this.replan = false;
    this.nextIdle = 9;
    this.say(this.repeat ? 'startAgain' : 'start');
  }

  // ── small helpers ──
  emit(type, data = {}) { this.events.push({ type, t: this.t, ...data }); }
  say(kind, about) { const text = this.voice.line(kind, this.t, about); if (text) this.emit('say', { text, kind }); return !!text; }
  after(sec, fn) { this.timers.push({ at: this.t + sec, fn }); }
  drain() { const e = this.events; this.events = []; return e; }

  spawn(kind, x, y, extra = {}) {
    const d = MOBS[kind], ground = kind === 'bat' || kind === 'spider' ? null : this.nav.nearestFloor(x, y);
    const span = ground ? this.nav.span(ground) : null;
    const m = {
      id: this.nextId++, kind, name: extra.name || kind, rank: d.rank || 'normal', x, y, px: x, py: y, homeX: x, homeY: y, ground: ground ? ground.h : y,
      hp: d.hp, hpMax: d.hp, r: d.r, face: -1, awake: !!extra.awake, state: { bat: 'sleep', spider: 'lurk', boss: 'sleep' }[kind] || 'idle',
      t: 0, cd: extra.awake ? 0.5 : 0, flash: 0, vx: extra.vx || 0, cycle: this.rand(), hop: 0, timer: 0, side: 1, dead: false, safe: extra.awake ? 0.25 : 0,
      span: span ? [span[0] - 0.5 + d.r * 0.7, span[1] + 0.5 - d.r * 0.7] : null,
    };
    this.mobs.push(m); this.stats.spawned++; this.stats.goldPossible += d.gold;
    this.emit('spawn', { id: m.id, kind });
    return m;
  }

  // ── nudges from the player ──
  nudge(kind) {
    if (!this.allowNudges || this.finished || this.ending) return false;
    if (kind === 'retreat') { this.retreat(); return true; }
    if (kind === 'secret') {
      if (this.secret.state !== 'hidden') return false;
      const S = this.level.secret, h = this.hero;
      if (!h.node || !this.nav.path(h.node, this.nav.node(S.standAt[0], S.standAt[1]))) { this.say('noReach'); return false; }
      this.secret.state = 'wanted'; this.nudgesUsed++; this.replan = true; this.say('secretNudge');
      return true;
    }
    return false;
  }
  retreat() {
    if (this.finished || this.ending) return;
    this.nudgesUsed++; this.say('retreat');
    this.ending = { t: 0, kind: 'retreat', dur: 2.2 };
  }

  // ── one step of time ──
  tick() {
    if (this.finished) return;
    const dt = TICK; this.t += dt;
    for (let i = this.timers.length - 1; i >= 0; i--) if (this.timers[i].at <= this.t) this.timers.splice(i, 1)[0].fn();
    const h = this.hero; h.px = h.x; h.py = h.y;
    for (const m of this.mobs) { m.px = m.x; m.py = m.y; }

    if (this.ending) {
      this.ending.t += dt;
      h.state = { won: 'cheer', failed: 'down', retreat: 'retreat' }[this.ending.kind];
      if (this.ending.kind === 'retreat') h.x -= h.face * 0 + 0;      // stands their ground a moment, then the picture fades
      if (this.ending.t >= this.ending.dur) { this.finished = true; this.result = this.grade(this.ending.kind); this.emit('done', { result: this.result }); }
      return;
    }
    this.tickHero(dt);
    for (const m of this.mobs) if (!m.dead) this.tickMob(m, dt);
    this.mobs = this.mobs.filter((m) => !m.dead);
  }

  // ── the adventurer ──
  tickHero(dt) {
    const h = this.hero;
    h.cd = Math.max(0, h.cd - dt); h.hurt = Math.max(0, h.hurt - dt);
    if (h.web > 0) { h.web = Math.max(0, h.web - dt); }

    if (h.dodge) {                                   // hopping clear of a blow
      const d = h.dodge; d.t += dt; const f = Math.min(1, d.t / d.dur);
      h.x = d.from + (d.to - d.from) * f; h.y = d.y + Math.sin(Math.PI * f) * 0.6; h.state = 'fall';
      if (f >= 1) { h.y = d.y; h.dodge = null; h.node = this.nav.nearestFloor(h.x, h.y); this.dropRoute(); }
      return;
    }
    if (h.falling) { this.follow(dt); return; }
    if (h.attack) {
      const a = h.attack; a.t += dt; h.state = 'attack';
      if (!a.hit && a.t >= 0.13) { a.hit = true; this.strike(a.target); }
      if (a.t >= 0.36) h.attack = null;
      return;
    }
    if (h.act) {
      h.act.t += dt; h.state = h.act.anim;
      if (h.act.t >= h.act.dur) { const a = h.act; h.act = null; a.done(); }
      return;
    }

    const onLadder = this.route && this.route[this.seg] && this.route[this.seg].kind === 'climb';
    const foe = onLadder ? null : this.nearestThreat();
    if (foe) {
      if (!this.fight) this.fight = { taken: 0, kills: 0 };
      h.face = Math.sign(foe.x - h.x) || h.face;
      if (h.cd <= 0 && h.hurt <= 0 && this.inReach(foe, 1)) {
        h.attack = { t: 0, target: foe, hit: false }; h.cd = ATTACK_CD * (h.web > 0 ? 1.7 : 1); h.guard = 0; h.state = 'attack';
        this.emit('swing', { x: h.x, y: h.y, face: h.face });
      } else {
        h.state = 'guard'; h.guard += dt;
        // nothing coming into reach? close the distance a little
        if (h.guard > 1.6 && !this.inReach(foe, 1) && Math.abs(foe.y - h.y) < 2.6 && h.node) {
          const span = this.nav.span(this.nav.nearestFloor(h.x, h.y));
          const nx = clamp(h.x + h.face * WALK * 0.7 * dt, span[0], span[1]);
          if (Math.abs(nx - h.x) > 1e-4) { h.x = nx; h.state = 'walk'; h.node = this.nav.nearestFloor(h.x, h.y); h.y = h.node.h; this.dropRoute(); }
        }
      }
      return;
    }
    h.guard = 0;
    if (this.fight && !this.mobs.some((m) => m.awake && Math.abs(m.x - h.x) < 7 && Math.abs(m.y - h.y) < 4)) {
      if (this.fight.kills > 0 && this.fight.taken === 0) { this.stats.cleanFights++; this.say('cleanFight'); }
      this.fight = null;
    }

    this.watchSecret();
    if (this.replan) { this.replan = false; this.dropRoute(); }
    if (!this.route || this.seg >= this.route.length) {
      if (this.arriveDo) { const f = this.arriveDo; this.arriveDo = null; this.route = null; h.state = 'idle'; f(); return; }
      this.plan();
      if (!this.route) { h.state = 'idle'; return; }
    }
    this.follow(dt);
    if (this.t > this.nextIdle && h.state === 'walk') { this.nextIdle = this.t + 14 + this.rand() * 10; this.say('idle'); }      // how often this really comes out depends on their voice
  }

  nearestThreat() {
    const h = this.hero; let best = null, bd = Infinity;
    for (const m of this.mobs) {
      if (m.dead || !m.awake) continue;
      const dx = Math.abs(m.x - h.x) - m.r, dy = Math.abs(m.y - h.y);
      if (dx < 2.6 && dy < 3.6 && dx + dy * 0.3 < bd) { bd = dx + dy * 0.3; best = m; }
    }
    return best;
  }
  inReach(m, slack) {
    const h = this.hero, dx = Math.abs(m.x - h.x) - m.r, cy = (m.span ? m.y + m.r * 0.8 : m.y) - h.y;
    if (m.kind === 'boss' && m.y - m.ground > 0.9) return false;
    return dx <= 0.8 * slack && cy > -0.5 && cy < 2.35 * slack;
  }
  strike(m) {
    const h = this.hero;
    if (m.dead || m.safe > 0 || !this.inReach(m, 1.3)) { this.emit('miss', { x: h.x + h.face * 0.9, y: h.y + 0.9 }); return; }
    const d = MOBS[m.kind], weak = d.weak === h.weapon, resist = d.resist === h.weapon, crit = this.rand() < 0.1;
    const raw = h.atk * (weak ? 1.5 : resist ? 0.5 : 1) * (0.88 + this.rand() * 0.24) * (crit ? 1.5 : 1);
    const dmg = Math.max(1, Math.round(raw));
    m.hp -= dmg; m.flash = 0.12; m.vx = (Math.sign(m.x - h.x) || h.face) * (m.kind === 'boss' ? 0.5 : m.span ? 3.0 : 1.2);
    if (weak) { this.stats.weakHits++; if (this.stats.weakHits === 1) this.say('weakHit'); }
    if (crit) { this.stats.crits++; this.say('crit'); }
    this.emit('hit', { id: m.id, kind: m.kind, x: m.x, y: m.span ? m.y + m.r : m.y, dmg, weak, resist, crit });
    if (m.kind === 'boss' && !this.flags.bossHalf && m.hp > 0 && m.hp <= m.hpMax / 2) { this.flags.bossHalf = true; this.say('bossHalf'); }
    if (m.hp <= 0) this.kill(m);
  }
  kill(m) {
    const h = this.hero, d = MOBS[m.kind];
    m.dead = true; this.stats.kills++; if (this.fight) this.fight.kills++;
    h.gold += d.gold;
    this.emit('die', { id: m.id, kind: m.kind, x: m.x, y: m.span ? m.y + m.r * 0.6 : m.y, gold: d.gold, xp: d.xp * (this.repeat ? 0.6 : 1) });
    if (m.kind === 'slime') {
      for (const s of [-1, 1]) this.spawn('slimelet', clamp(m.x + s * 0.35, m.span[0], m.span[1]), m.ground, { awake: true, vx: s * 2.2 });
      this.say('see', 'slimelet');
    } else this.say('kill', m.kind);
    this.gainXp(d.xp);
  }
  gainXp(n) {
    const h = this.hero, got = n * (this.repeat ? 0.6 : 1);        // a dungeon already beaten teaches less
    h.xp += got; this.stats.xp += got;
    while (h.xp >= h.xpNext) {
      h.level++; this.stats.levels++;
      const s = heroStats(h.level, h.traits);
      h.hpMax = s.hpMax; h.hp = s.hpMax; h.atk = s.atk; h.def = s.def; h.xpNext = s.xpNext; h.xpFrom = s.xpFrom;      // a new level also restores health
      this.emit('levelUp', { level: h.level, x: h.x, y: h.y }); this.say('levelUp');
    }
  }
  hurtHero(atk, from, how) {
    const h = this.hero;
    if (h.dodge || this.ending) return false;
    const dmg = Math.max(1, atk - h.def);
    h.hp -= dmg; h.hurt = 0.24; this.stats.taken += dmg; if (this.fight) this.fight.taken += dmg; else this.fight = { taken: dmg, kills: 0 };
    this.emit('hurt', { x: h.x, y: h.y + 1.2, dmg, by: from.kind, how });
    if (h.hp <= 0) { h.hp = 0; this.say('fall'); this.ending = { t: 0, kind: 'failed', dur: 2.6 }; return true; }
    if (h.hp / h.hpMax < 0.35) this.say('lowHealth'); else if (how === 'slam') this.say('slammed'); else this.say('hurt');
    return true;
  }

  // ── where to go next ──
  plan() {
    const h = this.hero, nav = this.nav, L = this.level;
    if (!h.node) { this.route = [{ node: nav.node(L.start.x, L.start.y), kind: 'climb' }]; this.seg = 0; return; }
    const at = (xy) => nav.node(xy[0], xy[1]);
    let target = null, act = null;
    if (this.secret.state === 'wanted') { target = at(L.secret.standAt); act = () => { h.face = -1; this.doAct('bash', 1.1, () => this.openSecret()); }; }
    else if (this.secret.state === 'open') { target = at(L.secret.chestStandAt); act = () => { h.face = -1; this.doAct('loot', 0.9, () => this.lootSecret()); }; }
    else {
      const goal = this.goals[this.goalAt];
      if (!goal) return;
      target = at(L[goal].standAt);
      act = () => this['at_' + goal]();
    }
    const path = nav.path(h.node, target);
    if (!path) { if (this.secret.state === 'wanted' || this.secret.state === 'open') this.secret.state = 'lost'; else this.goalAt++; return; }
    this.route = path; this.seg = 0; this.arriveDo = act;
  }
  dropRoute() { this.route = null; this.arriveDo = null; }      // forget the current way; a new one is planned next step
  doAct(anim, dur, done) { this.hero.act = { anim, t: 0, dur, done }; this.emit('act', { anim }); }

  watchSecret() {
    const h = this.hero, s = this.secret;
    if (s.state !== 'hidden' || !h.node) return;
    if (h.node.y < 9) { s.state = 'lost'; return; }
    if (!s.rolled && h.node.y === 12 && h.node.x <= 28) {
      s.rolled = true;
      if (h.traits.includes('Curious') && this.rand() < 0.5) { s.state = 'wanted'; this.replan = true; this.say('secretNotice'); }
    }
  }
  openSecret() {
    for (const [x, y] of this.level.secret.wall) this.grid.set(x, y, '.');
    this.nav.build(); this.hero.node = this.nav.node(this.hero.node.x, this.hero.node.y);
    this.secret.state = 'open'; this.emit('crumble', { cells: this.level.secret.wall }); this.say('secretOpen');
  }
  lootSecret() {
    const S = this.level.secret, h = this.hero;
    h.gold += S.gold; h.gems += S.gems; this.secret.state = 'looted';
    this.emit('chest', { which: 'secret', x: S.chest.x, y: S.chest.y, gold: S.gold, gems: S.gems }); this.say('secretLoot');
  }
  at_cocoon() {
    const h = this.hero, C = this.level.cocoon; this.goalAt++;
    if (this.flags.cocoon || !h.traits.includes('Kind') || this.mobs.some((m) => m.kind === 'spider')) return;
    this.doAct('reach', 1.1, () => { this.flags.cocoon = true; this.stats.deeds++; this.emit('freed', { x: C.x, y: C.y }); this.say('cocoon'); });
  }
  at_fountain() {
    const h = this.hero, F = this.level.fountain; this.goalAt++; h.face = Math.sign(F.x - h.x) || h.face;
    if (h.hp >= h.hpMax) { this.say('springSkip'); return; }
    this.doAct('drink', 1.3, () => { const n = h.hpMax - h.hp; h.hp = h.hpMax; this.flags.fountain = true; this.emit('heal', { x: h.x, y: h.y, amount: n }); this.say('drink'); });
  }
  at_treasure() {
    const h = this.hero, T = this.level.treasure;
    if (this.mobs.some((m) => m.kind === 'boss')) return;       // the boss stands in the way; the fight comes first
    this.goalAt++; h.face = Math.sign(T.x - h.x) || h.face;
    this.doAct('loot', 1.0, () => {
      const gold = Math.round(T.gold * (this.repeat ? 0.5 : 1));
      h.gold += gold; this.flags.treasure = true;
      for (const [k, v] of Object.entries(T.materials)) h.materials[k] = (h.materials[k] || 0) + v;
      this.emit('chest', { which: 'treasure', x: T.x, y: T.y, gold, materials: T.materials }); this.say('treasure');
      this.ending = { t: 0, kind: 'won', dur: 2.8 };
    });
  }

  // ── moving along the planned way ──
  follow(dt) {
    const h = this.hero, step = this.route && this.route[this.seg];
    if (!step) return;
    const B = step.node, A = h.node, bx = B.x + 0.5, slow = h.web > 0 ? 0.5 : 1;
    if (step.kind === 'climb') {
      h.state = 'climb'; h.x += (bx - h.x) * Math.min(1, dt * 12);
      const d = B.h - h.y, mv = CLIMB * slow * dt;
      if (Math.abs(d) <= mv) { h.y = B.h; h.x = bx; this.arrive(B); } else h.y += Math.sign(d) * mv;
      return;
    }
    const ax = A.x + 0.5, dir = Math.sign(bx - ax) || h.face, mv = WALK * h.speed * slow * dt;
    h.face = dir;
    if (step.kind === 'drop') {
      const edge = (ax + bx) / 2;
      if (!h.falling) {
        if (!step.warned) { step.warned = true; if (step.fall >= 3) this.say('hole'); }
        h.state = 'walk'; h.x += dir * mv; h.y = A.h;
        if ((h.x - edge) * dir >= 0) { h.falling = true; h.vy = 0; }
        return;
      }
      h.state = 'fall';
      h.x = Math.abs(bx - h.x) > mv ? h.x + dir * mv : bx;
      h.vy -= GRAVITY * dt; h.y += h.vy * dt;
      if (h.y <= B.h) {
        h.y = B.h; h.falling = false; h.vy = 0;
        this.emit('land', { x: h.x, y: h.y, fall: step.fall });
        this.arrive(B);
        if (step.fall >= 3) this.say('drop');
      }
      return;
    }
    h.state = 'walk'; h.stepT += dt;
    if (h.stepT > 0.3) { h.stepT = 0; this.emit('step', { x: h.x, y: h.y }); }
    if (Math.abs(bx - h.x) <= mv) { h.x = bx; h.y = B.h; this.arrive(B); return; }
    h.x += dir * mv;
    const f = clamp((h.x - ax) / (bx - ax), 0, 1);
    h.y = A.h + (B.h - A.h) * f + (step.kind === 'hop' ? Math.sin(Math.PI * f) * 0.45 : 0);
  }
  arrive(node) {
    const h = this.hero, first = !h.node;
    h.node = node; this.seg++;
    if (first) return;
    if (!this.flags.arrived && node.floor && !node.ladder) { this.flags.arrived = true; this.say('arrive'); }
    if (!this.flags.stairs && node.h % 1 !== 0) { this.flags.stairs = true; this.say('stairs'); }
  }

  // ── creatures ──
  wake(m) {
    const h = this.hero, d = MOBS[m.kind];
    m.awake = true;
    this.emit('wake', { id: m.id, kind: m.kind, x: m.x, y: m.y, name: m.name, rank: m.rank });
    const text = this.voice.meet(m.kind, d.weak, h.weapon, this.t);
    if (text) this.emit('say', { text, kind: 'see' });
    // is this more than the adventurer can handle?
    const perHit = Math.max(1, Math.round(h.atk * (d.weak === h.weapon ? 1.5 : d.resist === h.weapon ? 0.5 : 1)));
    const seconds = Math.ceil(m.hp / perHit) * ATTACK_CD + 1.5;
    const expected = seconds / d.atkCd * Math.max(1, d.atk - h.def);
    if (expected >= h.hp * 0.85) this.after(2.0, () => { if (!this.ending && this.say('tooHard')) this.emit('warn', { id: m.id }); });
  }
  tickMob(m, dt) {
    m.t += dt; m.flash = Math.max(0, m.flash - dt); m.cd = Math.max(0, m.cd - dt); m.safe = Math.max(0, m.safe - dt);
    if (m.vx) {
      m.x += m.vx * dt; m.vx *= Math.pow(0.004, dt); if (Math.abs(m.vx) < 0.05) m.vx = 0;
      if (m.span) m.x = clamp(m.x, m.span[0], m.span[1]);
    }
    this['ai_' + m.kind](m, dt);
  }
  ai_slime(m, dt) {
    const h = this.hero, d = MOBS[m.kind], dx = h.x - m.x, adx = Math.abs(dx), dy = Math.abs(h.y - m.y);
    if (!m.awake) { m.hop = 0; if (adx < 5.5 && dy < 1.6 && h.state !== 'climb' && !h.falling) this.wake(m); return; }
    m.face = Math.sign(dx) || m.face;
    m.cycle = (m.cycle + dt / d.period) % 1;
    const moving = m.cycle < 0.6, touch = m.r + 0.42;
    m.hop = moving ? m.cycle / 0.6 : 0;
    if (moving && adx > touch * 0.85 && dy < 2.2) m.x = clamp(m.x + m.face * d.speed * dt, m.span[0], m.span[1]);
    if (adx <= touch && dy < 1.0 && m.cd <= 0) { m.cd = d.atkCd; this.emit('lunge', { id: m.id }); this.hurtHero(d.atk, m, 'bump'); }
  }
  ai_slimelet(m, dt) { this.ai_slime(m, dt); }
  ai_bat(m, dt) {
    const h = this.hero, d = MOBS.bat, chest = { x: h.x, y: h.y + 0.9 };
    const toward = (tx, ty, speed) => { const ex = tx - m.x, ey = ty - m.y, l = Math.hypot(ex, ey) || 1, mv = Math.min(l, speed * dt); m.x += ex / l * mv; m.y += ey / l * mv; return l; };
    if (m.state === 'sleep') {
      if (Math.abs(h.x - m.x) < 3.4 && h.y < m.y && m.y - h.y < 5 && !h.falling && h.state !== 'climb') { this.wake(m); m.state = 'hover'; m.side = Math.sign(m.x - h.x) || 1; m.timer = 0.6 + this.rand() * 0.5; }
      return;
    }
    m.face = Math.sign(h.x - m.x) || m.face;
    if (m.state === 'hover') {
      const left = toward(h.x + m.side * 1.1, Math.min(h.y + 2.0, m.homeY - 0.3) + Math.sin(m.t * 7) * 0.1, 3.6);
      m.timer -= dt;
      if (m.timer <= 0 && left < 0.5) { m.state = 'dive'; m.timer = 0; m.bit = false; const l = Math.hypot(chest.x - m.x, chest.y - m.y) || 1; m.dirX = (chest.x - m.x) / l; m.dirY = (chest.y - m.y) / l; this.emit('swoop', { id: m.id }); }
    } else if (m.state === 'dive') {
      m.x += m.dirX * 6 * dt; m.y += m.dirY * 6 * dt; m.timer += dt;
      if (!m.bit && Math.hypot(chest.x - m.x, chest.y - m.y) < 0.5) { m.bit = true; this.hurtHero(d.atk, m, 'bite'); }
      if (m.timer > 0.5 || m.y < h.y + 0.35) { m.state = 'hover'; m.side = -m.side; m.timer = 0.8 + this.rand() * 0.6; }
    }
  }
  ai_spider(m, dt) {
    const h = this.hero, d = MOBS.spider;
    if (m.state === 'lurk') {
      if (Math.abs(h.x - m.x) < 1.1 && h.y < m.y && m.y - h.y < 4 && !h.falling) { this.wake(m); m.state = 'drop'; m.dropTo = h.y + 1.15; }
      return;
    }
    m.face = Math.sign(h.x - m.x) || m.face;
    if (m.state === 'drop') {
      m.y = Math.max(m.dropTo, m.y - 7 * dt);
      if (m.y <= m.dropTo) { m.state = 'web'; m.timer = 0.3; }
    } else if (m.state === 'web') {
      m.timer -= dt;
      if (m.timer <= 0) { h.web = 2.6; m.state = 'hang'; m.cd = 0.9; this.emit('web', { x: h.x, y: h.y + 1 }); this.say('web'); }
    } else {
      m.y = m.dropTo + Math.sin(m.t * 3) * 0.06;
      if (Math.abs(h.x - m.x) < 1.25 && m.cd <= 0) { m.cd = d.atkCd; this.emit('lunge', { id: m.id }); this.hurtHero(d.atk, m, 'bite'); }
    }
  }
  ai_boss(m, dt) {
    const h = this.hero, d = MOBS.boss, dx = h.x - m.x, adx = Math.abs(dx);
    if (m.state === 'sleep') { m.hop = 0; if (adx < 6.5 && Math.abs(h.y - m.y) < 3) { this.wake(m); m.state = 'roar'; m.timer = 0.9; } return; }
    if (m.state !== 'leap') m.face = Math.sign(dx) || m.face;
    if (!m.split && m.hp <= m.hpMax / 2) {
      m.split = true;
      for (const s of [-1, 1]) this.spawn('slimelet', clamp(m.x + s * 1.0, m.span[0] - 0.5, m.span[1] + 0.5), m.ground, { awake: true, vx: s * 2.6 });
      this.emit('bossSplit', { x: m.x, y: m.y }); this.say('bossSplit');
    }
    if (m.state === 'roar') { m.timer -= dt; if (m.timer <= 0) { m.state = 'chase'; m.cd = 0.8; } return; }
    if (m.state === 'chase') {
      m.cycle = (m.cycle + dt / d.period) % 1; const moving = m.cycle < 0.55; m.hop = moving ? m.cycle / 0.55 : 0;
      if (moving && adx > m.r + 0.55) m.x = clamp(m.x + m.face * d.speed * dt, m.span[0], m.span[1]);
      if (m.cd <= 0 && adx < 4.4 && m.hop === 0) { m.state = 'windup'; m.timer = 0.55; m.hop = 0; this.emit('windup', { id: m.id }); }
      return;
    }
    if (m.state === 'windup') {
      m.timer -= dt;
      if (m.timer <= 0) {
        m.state = 'leap'; m.timer = 0; m.fromX = m.x; m.toX = clamp(h.x - m.face * 1.15, m.span[0], m.span[1]);
        this.emit('leap', { id: m.id });
        if (!h.attack && !h.act && h.web <= 0 && h.hurt <= 0 && this.rand() < 0.4) {       // the adventurer sees it coming
          const span = this.nav.span(this.nav.nearestFloor(h.x, h.y));
          const to = clamp(h.x - m.face * 1.9, span[0], span[1]);
          if (Math.abs(to - m.toX) > 1.6) h.dodge = { t: 0, dur: 0.4, from: h.x, to, y: h.y };
        }
      }
      return;
    }
    if (m.state === 'leap') {
      m.timer += dt; const f = Math.min(1, m.timer / 0.62);
      m.x = m.fromX + (m.toX - m.fromX) * f; m.y = m.ground + Math.sin(Math.PI * f) * 1.7;
      if (f >= 1) {
        m.y = m.ground; m.state = 'recover'; m.timer = 0.75;
        this.emit('slam', { id: m.id, x: m.x, y: m.y });
        const hit = Math.abs(h.x - m.x) < m.r + 0.4 && !h.dodge && this.hurtHero(d.atk, m, 'slam');
        if (!hit) { this.stats.dodges++; this.say('dodge'); }
      }
      return;
    }
    if (m.state === 'recover') { m.timer -= dt; if (m.timer <= 0) { m.state = 'chase'; m.cd = 1.4; } }
  }

  // ── the report card ──
  grade(kind) {
    const h = this.hero, s = this.stats, L = this.level;
    const score = (v) => Math.max(0, Math.min(100, Math.round(v)));
    const letter = (v) => (v >= 92 ? 'S' : v >= 80 ? 'A' : v >= 65 ? 'B' : v >= 50 ? 'C' : 'D');
    const mm = Math.floor(this.t / 60), ss = String(Math.floor(this.t % 60)).padStart(2, '0');
    const possible = s.goldPossible + L.treasure.gold * (this.repeat ? 0.5 : 1) + L.secret.gold + L.secret.gems * 15;
    const found = h.gold + h.gems * 15;
    const rows = [
      { name: 'Speed', weight: 20, score: kind === 'won' ? score(100 - Math.max(0, this.t - L.par * 0.9) / (L.par * 0.6) * 60) : null, note: kind === 'won' ? `${mm}:${ss}` : 'not finished' },
      { name: 'Health kept', weight: 20, score: score(105 - 70 * s.taken / this.startHp), note: `${s.taken} lost` },
      { name: 'Treasure found', weight: 20, score: score(100 * found / possible), note: this.secret.state === 'looted' ? 'secret found' : '' },
      { name: 'Monsters beaten', weight: 15, score: score(100 * s.kills / Math.max(1, s.spawned)), note: `${s.kills}/${s.spawned}` },
      { name: 'Style and flair', weight: 15, score: score(100 * (s.weakHits * 3 + s.crits * 4 + s.cleanFights * 6 + s.dodges * 8) / 80), note: '' },
      { name: 'Good deeds', weight: 10, score: score(s.deeds > 0 ? 100 : 30), note: s.deeds > 0 ? 'moth freed' : '' },
      { name: 'Sticking to orders', weight: 0, score: null, note: 'no orders yet' },
    ];
    for (const r of rows) r.letter = r.score === null ? '-' : letter(r.score);
    const graded = rows.filter((r) => r.score !== null);
    const handsOff = this.nudgesUsed === 0 ? 4 : 0;
    const total = score(graded.reduce((a, r) => a + r.score * r.weight, 0) / graded.reduce((a, r) => a + r.weight, 0) + handsOff);
    const keep = kind === 'failed' ? 0.5 : 1;                        // limping home costs half the gold
    return {
      kind, time: this.t, rows, handsOff, total,
      letter: kind === 'won' ? letter(total) : kind === 'failed' ? 'D' : '-',
      loot: { gold: Math.round(h.gold * keep), gems: kind === 'failed' ? 0 : h.gems, materials: kind === 'won' ? { ...h.materials } : {}, xp: Math.round(s.xp * 10) / 10 },
      hero: { name: h.name, level: h.level, xp: h.xp, xpFrom: h.xpFrom, xpNext: h.xpNext, levelsGained: s.levels, hp: h.hp, hpMax: h.hpMax },
      level: { id: L.id, name: L.name }, secret: this.secret.state, nudgesUsed: this.nudgesUsed,
    };
  }
}
