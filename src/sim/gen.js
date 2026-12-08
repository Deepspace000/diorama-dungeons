// Builds one floor of a dungeon from a recipe. The same recipe always gives the same floor, so
// a dungeon's layout is fixed even though nobody drew it block by block.
//
// A floor is a stack of passages ("bands") running alternately right and left, joined by ladders:
// in at the top by ladder, along the first band, down a ladder, back along the next, and so on.
// The last band ends either in a ladder down to the next floor or in the boss's chamber.
import { Grid, Nav } from './grid.js';
import { rng } from './rng.js';

const MARGIN = 8, SPACING = 7, BASE = 3;

// recipe: { seed, bands, length, creatures: [kinds in order met], gather, chests, fountain, rest, cocoon, secret,
//           boss: { kind, name } or null, glow: [colours] }
export function makeFloor(recipe) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const floor = tryFloor({ ...recipe, seed: recipe.seed + attempt * 101 });
    if (floor) return floor;
  }
  throw new Error('no workable floor for seed ' + recipe.seed);
}

function tryFloor(o) {
  const r = rng(o.seed), pick = (list) => list[Math.floor(r() * list.length)];
  const bands = o.bands, W = o.length + MARGIN * 2, H = BASE + SPACING * (bands - 1) + 9;
  const g = new Grid(W, H), layout = [];

  // ── carve the bands ──
  for (let b = 0; b < bands; b++) {
    const y0 = BASE + SPACING * (bands - 1 - b), dir = b % 2 === 0 ? 1 : -1;
    const xs = dir > 0 ? MARGIN : W - 1 - MARGIN, xe = dir > 0 ? W - 1 - MARGIN : MARGIN;
    const height = {}, roof = {}, last = b === bands - 1, chamber = last && o.boss ? 13 : 0;
    let h = y0, x = xs, left = 4, slope = 0;
    while (x !== xe + dir) {
      const toGo = Math.abs(xe - x);
      if (left <= 0) {
        // choose what comes next: level ground, or a flight of steps up or down
        const options = ['flat', 'flat'];
        if (toGo > 8 + chamber && h + 1 <= y0 + 1) options.push('up');
        if (toGo > 8 + chamber && h - 1 >= y0 - 1) options.push('down');
        const next = toGo <= 5 + chamber ? 'flat' : pick(options);
        slope = next === 'up' ? 0.5 : next === 'down' ? -0.5 : 0;
        left = slope ? 2 * (1 + (r() < 0.3 && Math.abs(h + slope * 4 - y0) <= 1 ? 1 : 0)) : 3 + Math.floor(r() * 5);
        if (toGo <= 5 + chamber) left = 99;
      }
      h += slope; height[x] = h; left--; x += dir;
    }
    // an uneven roof, higher over the boss
    let lift = 0;
    for (let xx = Math.min(xs, xe); xx <= Math.max(xs, xe); xx++) {
      if (r() < 0.3) lift = Math.floor(r() * 3);
      const inChamber = chamber && Math.abs(xe - xx) < chamber;
      roof[xx] = Math.min(y0 + 4, Math.ceil(height[xx]) + 2 + (inChamber ? 2 : lift));
    }
    for (let xx = Math.min(xs, xe); xx <= Math.max(xs, xe); xx++) {
      const hh = height[xx], whole = Number.isInteger(hh);
      if (!whole) g.set(xx, Math.floor(hh), '=');
      for (let y = Math.ceil(hh); y <= roof[xx]; y++) g.set(xx, y, '.');
    }
    layout.push({ b, y0, dir, xs, xe, height, roof, chamber });
  }

  // ── ladders: in from the top, between bands, and out at the bottom ──
  const column = (x, from, to, headroom) => { for (let y = from; y <= to; y++) g.set(x, y, 'H'); for (let y = to + 1; y <= to + headroom; y++) if (g.solid(x, y)) g.set(x, y, '.'); };
  const first = layout[0], bottom = layout[bands - 1];
  const inX = first.xs - first.dir;
  column(inX, first.height[first.xs], H - 1, 0);
  for (let b = 0; b < bands - 1; b++) {
    const A = layout[b], B = layout[b + 1], lx = A.xe + A.dir;
    column(lx, B.height[B.xs], A.height[A.xe], 2);
  }
  let exit = null;
  if (!o.boss) { const lx = bottom.xe + bottom.dir; column(lx, 0, bottom.height[bottom.xe], 2); exit = { x: lx, top: bottom.height[bottom.xe] }; }

  // ── places along the way where something can stand ──
  // level ground with level ground on both sides, in the order the adventurer passes it
  const places = [];
  for (const L of layout) for (let x = L.xs + L.dir * 3; x !== L.xe - L.dir * (L.chamber ? L.chamber : 2); x += L.dir) {
    const h = L.height[x];
    if (Number.isInteger(h) && L.height[x - 1] === h && L.height[x + 1] === h) places.push({ x, h, roof: L.roof[x], dir: L.dir, band: L.b, used: false });
  }
  if (places.length < o.creatures.length + (o.gather || 0) + (o.chests || 0) + 3) return null;
  const take = (from, to, gap) => {                          // a free place in a stretch of the way, clear of its neighbours
    for (let tries = 0; tries < 40; tries++) {
      const i = Math.floor((from + r() * (to - from)) * places.length), p = places[Math.min(places.length - 1, i)];
      if (p.used) continue;
      if (places.some((q) => q.used && q.band === p.band && Math.abs(q.x - p.x) < gap)) continue;
      p.used = true; return p;
    }
    // no luck at random: take the free place nearest the middle of the stretch, with less elbow room if need be
    for (const room of [gap, 2, 1]) {
      const mid = (from + to) / 2 * places.length;
      const free = places.filter((p) => !p.used && !places.some((q) => q.used && q.band === p.band && Math.abs(q.x - p.x) < room));
      if (free.length) { const p = free.reduce((a, c) => (Math.abs(places.indexOf(c) - mid) < Math.abs(places.indexOf(a) - mid) ? c : a)); p.used = true; return p; }
    }
    return null;
  };

  // the spring comes first so there is always room for it; on a boss's floor it is the last thing before the chamber
  const stops = [], order = (p) => p.band * 1000 + (p.dir > 0 ? p.x : W - p.x);
  const add = (type, from, to, extra) => { const p = take(from, to, 3); if (p) stops.push({ type, x: p.x + 0.5, y: p.h, standAt: [p.x - p.dir, p.h], at: order(p), roof: p.roof, ...extra }); };
  if (o.fountain) add('fountain', o.boss ? 0.86 : 0.5, o.boss ? 1 : 0.9, {});

  // creatures, spread along the whole way in the order given
  const mobs = [];
  o.creatures.forEach((kind, i) => {
    const p = take(i / o.creatures.length, (i + 1) / o.creatures.length, 3); if (!p) return;
    const high = p.roof + 1;
    if (kind === 'bat') mobs.push({ kind, x: p.x + 0.5, y: high - 0.25 });
    else if (kind === 'spider') mobs.push({ kind, x: p.x + 0.5, y: high - 0.2 });
    else mobs.push({ kind, x: p.x + 0.5, y: p.h });
  });

  // other things to stop at
  for (let i = 0; i < (o.gather || 0); i++) add('gather', i / o.gather, (i + 1) / o.gather, r() < 0.5 ? { item: 'glowcap', amount: 1 + Math.floor(r() * 2) } : { item: 'crystal shard', amount: 1 });
  for (let i = 0; i < (o.chests || 0); i++) add('chest', 0.15 + 0.7 * i / o.chests, 0.15 + 0.7 * (i + 1) / o.chests, { gold: 8 + Math.floor(r() * 9) });
  if (o.rest) add('rest', 0.3, 0.7, {});
  if (o.cocoon) add('cocoon', 0.2, 0.9, {});
  for (const s of stops) if (s.type === 'cocoon') s.y = s.roof + 1 - 0.8;        // it hangs from the roof
  stops.sort((a, b) => a.at - b.at);

  // the end of the floor: a way down, or the boss and the treasure behind it
  if (exit) stops.push({ type: 'exit', x: exit.x + 0.5, y: exit.top, standAt: [exit.x, 0] });
  else {
    const bx = bottom.xe - bottom.dir * 5, h = bottom.height[bottom.xe];
    mobs.push({ kind: o.boss.kind, x: bx + 0.5, y: o.boss.hangs ? bottom.roof[bx] + 1 - 0.3 : h, name: o.boss.name });        // some bosses wait on the roof
    stops.push({ type: 'treasure', x: bottom.xe + 0.5, y: h, standAt: [bottom.xe - bottom.dir, h], gold: o.boss.gold, materials: o.boss.materials || {} });
  }

  // a secret room behind the ladder that arrives at the second band
  let secret = null;
  if (o.secret && bands > 1) {
    const B = layout[1], ax = B.xs - B.dir, h = B.height[B.xs];
    g.set(ax - B.dir, h, '%'); g.set(ax - B.dir, h + 1, '%');
    g.fill(Math.min(ax - B.dir * 2, ax - B.dir * 5), h, Math.max(ax - B.dir * 2, ax - B.dir * 5), h + 2);
    secret = { wall: [[ax - B.dir, h], [ax - B.dir, h + 1]], standAt: [ax, h], noticeAt: [ax, h], chest: { x: ax - B.dir * 4 + 0.5, y: h }, chestStandAt: [ax - B.dir * 3, h], gold: 20 + Math.floor(r() * 15), gems: r() < 0.5 ? 1 : 0 };
  }

  // glowing things, each a lamp
  const decor = [], glow = o.glow || ['teal', 'violet', 'pink'];
  for (const L of layout) {
    let n = Math.floor(r() * 3);
    for (let x = Math.min(L.xs, L.xe) + 1 + Math.floor(r() * 3); x < Math.max(L.xs, L.xe); x += 4 + Math.floor(r() * 4)) {
      const h = L.height[x], color = glow[n++ % glow.length];
      if (!Number.isInteger(h)) continue;
      if (r() < 0.3) decor.push({ kind: 'crystals', color: r() < 0.5 ? 'cyan' : 'magenta', x: x + 0.5, y: L.roof[x] + 1, z: -0.2 - r() * 0.7, count: 4 + Math.floor(r() * 3), size: 0.8 + r() * 0.4, light: 3.4, hanging: true });
      else if (r() < 0.25) decor.push({ kind: 'crystals', color: 'cyan', x: x + 0.5, y: h, z: -1.0, count: 4 + Math.floor(r() * 3), size: 0.9 + r() * 0.3, light: 4 });
      else decor.push({ kind: 'mushrooms', color, x: x + 0.5, y: h, z: -0.9 - r() * 0.2, count: 3 + Math.floor(r() * 3), size: 1.0 + r() * 0.5, light: 3.4 + r() * 1.6 });
      if (r() < 0.45) decor.push({ kind: 'mushrooms', color: glow[n % glow.length], x: x + 2.3, y: L.height[x + 2] === h ? h : -99, z: 1.15, count: 3, size: 0.8, light: 1.3 });
    }
  }
  const floor = { grid: g, start: { x: inX, y: H - 1 }, mobs, stops, secret, decor: decor.filter((d) => d.y > -50) };

  // make sure the whole way can actually be walked
  const nav = new Nav(g); let at = nav.node(inX, H - 1);
  for (const s of stops) { const to = nav.node(s.standAt[0], s.standAt[1]); if (!at || !to || !nav.path(at, to)) return null; at = to; }
  return floor;
}
