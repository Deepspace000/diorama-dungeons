'use strict';
// Every creature of the dungeons, painted with tools/paint.js at 32 pixels to a block.
// Run with:  node tools/creature-art.js [id ...]     (npm run art runs it too; with ids, only those sheets are written)
// Each sheet keeps the animation names the game asks for (src/view.js): only the drawing is this file's business.
// Creatures face right. The ground is at "base"; the sheet's baseline is the row under it.
const P = require('./paint.js');
const { ramp, frame, put, dot, dots, line, tint, eye, ell, limb, chain, poly, any, cut, both, below, above, squash, turn, save, clamp, EYE_DARK, EYE_WHITE, GLINT } = P;
const only = process.argv.slice(2), want = (id) => !only.length || only.includes(id);
const lerp = (a, b, t) => a + (b - a) * t, lp = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
const TAU = Math.PI * 2;

// ── colours shared by several ──
const WHITE = ramp(['#b8b4cc', '#e8e6f4', '#ffffff']), TOOTH = ramp(['#a89c8a', '#e8dcc0', '#fffbe8']), BLACK = ramp(['#120c1c', '#241a30']);
const PINK = ramp(['#8a2a4a', '#d8506a', '#ff7a9a', '#ffb0c0']), GOLD = ramp(['#7a4a0c', '#b87a1a', '#f0b83a', '#ffe07a', '#fff8d0'], { spec: '#ffffff', gloss: 0.95 });
const WOOD = ramp(['#2e180c', '#5a3214', '#8a5224', '#b87a38', '#e0a858']), IRON = ramp(['#22222e', '#44465a', '#6e7288', '#a4a8bc', '#e0e4f0']);
const glowing = (cols, g = 1) => ramp(cols, { glow: g });

// ═════════ slimes ═════════
const JELLY = ramp(['#0f4a4a', '#1b7a6c', '#2fb596', '#5fe0b0', '#b8ffd8'], { glow: 0.42, spec: '#f6fff0', gloss: 0.972 });
// A dome of jelly sitting on the floor. w, h: its width and height. q: pressed flat (+) or drawn up (-).
function jelly(f, cx, base, w, h, q, R, o = {}) {
  const W = w * (1 + q), H = h * (1 - q * 0.9);
  const body = both(any(ell(cx, base - H * 0.5, W * 0.43, H * 0.5), ell(cx, base - H * 0.2, W * 0.5, H * 0.27)), above(base));
  put(f, body, R, { cast: false });
  put(f, both(ell(cx - W * 0.03, base - H * 0.3, W * 0.3, H * 0.22), body), R, { flat: 1, same: true });                  // the darker heart of it
  put(f, both(ell(cx - W * 0.2, base - H * 0.77, W * 0.13, H * 0.075, -0.45), body), R, { flat: 4, same: true });          // the shine across its top
  dot(f, cx - W * 0.25, base - H * 0.8, R, 5);
  for (const [bx, by, big] of o.bubbles || []) { const x = cx + bx * W, y = base - by * H; dot(f, x, y, R, 4); if (big) { dot(f, x + 1, y, R, 3); dot(f, x, y + 1, R, 3); dot(f, x + 1, y + 1, R, 2); } }
  return { W, H, body };
}
function slimeFace(f, cx, base, W, H, o = {}) {
  const ey = base - H * (o.high || 0.4), r = o.r || 1.7, gap = o.gap || W * 0.26, x0 = cx + W * 0.04;
  for (const ex of [x0, x0 + gap]) {
    if (o.shut) { line(f, ex - r, ey, ex + r, ey, EYE_DARK, 0); continue; }
    put(f, ell(ex, ey, r, r * 1.45), EYE_DARK, { flat: 0, cast: false }); dot(f, ex - r * 0.4, ey - r * 0.75, GLINT, 0); if (r > 1.5) dot(f, ex - r * 0.4 + 1, ey - r * 0.75, GLINT, 0);
  }
  if (o.mouth !== false) { const mx = x0 + gap / 2, my = ey + r * 1.5 + 0.5; dots(f, o.open ? [[mx - 1, my], [mx, my], [mx - 1, my + 1], [mx, my + 1]] : [[mx - 1.5, my], [mx - 0.5, my + 1], [mx + 0.5, my + 1], [mx + 1.5, my]], EYE_DARK, 0); }
}
function slimes() {
  if (want('slime')) {
    const one = (q, o = {}) => { const f = frame(36, 28), b = jelly(f, 18, 24, 27, 18, q, JELLY, { bubbles: [[-0.2, 0.3 + (o.rise || 0), 1], [0.24, 0.2, 0], [-0.05, 0.55 + (o.rise || 0) * 0.5, 0]] }); slimeFace(f, 18, 24, b.W, b.H, o); return f; };
    save('slime', [one(0), one(0.05, { rise: 0.06 }), one(0.1, { rise: 0.12 }), one(0.22, { shut: true }), one(-0.2, { open: true }), one(-0.1, { open: true }), one(0.28)],
      { anchorX: 18, baseline: 24, anims: { idle: { frames: [0, 1, 2, 1], fps: 5 }, hop: { frames: [3, 4, 5, 6], fps: 8 } } });
  }
  if (want('slimelet')) {
    const one = (q, o = {}) => { const f = frame(24, 16), b = jelly(f, 12, 14, 17, 11, q, JELLY, { bubbles: [[-0.22, 0.32, 0]] }); slimeFace(f, 11.5, 14, b.W, b.H, { r: 1.4, gap: b.W * 0.3, high: 0.45, mouth: false, ...o }); return f; };
    save('slimelet', [one(0), one(0.1), one(-0.18), one(0.24, { shut: true })], { anchorX: 12, baseline: 14, anims: { idle: { frames: [0, 1], fps: 5 }, hop: { frames: [3, 2, 2, 1], fps: 8 } } });
  }
}

// ═════════ the chest, and the mimic that looks just like it ═════════
// open: how far the lid has come up, in pixels. The same drawing serves both, so that nothing gives a mimic away.
function chest(f, cx, base, open = 0, inside = null) {
  const top = base - 11, lidAt = top - open;
  if (open > 0) put(f, poly([[cx - 12, lidAt], [cx + 12, lidAt], [cx + 12, top + 1], [cx - 12, top + 1]], 0), BLACK, { flat: 0, cast: false });      // the dark inside
  if (inside) inside(top, lidAt);
  put(f, poly([[cx - 13, top], [cx + 13, top], [cx + 13, base], [cx - 13, base]], 2.2), WOOD, { cast: false });
  for (const x of [cx - 5, cx + 5]) line(f, x, top + 2, x, base - 1, WOOD, 1);                       // the joints between the planks
  for (const y of [top, base - 2]) put(f, poly([[cx - 13, y], [cx + 13, y], [cx + 13, y + 2], [cx - 13, y + 2]], 1), GOLD, { round: 0.5, cast: false });
  const lid = both(ell(cx, lidAt, 13.4, 8.4), above(lidAt));
  put(f, lid, WOOD, { cast: false, bias: 0.05 });
  for (const x of [cx - 8, cx + 7]) put(f, both(poly([[x, lidAt - 9], [x + 2, lidAt - 9], [x + 2, lidAt], [x, lidAt]], 0), lid), GOLD, { round: 0.3, cast: false });      // straps over the lid
  put(f, both(poly([[cx - 14, lidAt - 2], [cx + 14, lidAt - 2], [cx + 14, lidAt], [cx - 14, lidAt]], 1), lid), GOLD, { round: 0.5, cast: false });
  put(f, poly([[cx - 2, lidAt - 3], [cx + 2, lidAt - 3], [cx + 2, lidAt + 3], [cx - 2, lidAt + 3]], 1), GOLD, { bias: 0.15 }); dot(f, cx - 0.5, lidAt, EYE_DARK, 0); dot(f, cx - 0.5, lidAt + 1, EYE_DARK, 0);      // the lock
}
const EMBER = glowing(['#a01c1c', '#ff3a3a', '#ffb0a0']), TONGUE = ramp(['#8a2244', '#d84a70', '#ff7a9a', '#ffb8c8']), TREASURE = ramp(['#b87a1a', '#f0b83a', '#ffe07a', '#fff8d0'], { glow: 0.7 });
function chests() {
  if (want('chest')) {
    const shut = frame(32, 24); chest(shut, 16, 22);
    const open = frame(32, 24); chest(open, 16, 22, 5, (top, lidAt) => { put(open, both(any(ell(10, top + 1, 5, 4), ell(17, top, 6, 5), ell(23, top + 1, 4, 3.5)), above(top + 1)), TREASURE, { cast: false }); dots(open, [[9, top - 2], [18, top - 4], [22, top - 1]], GLINT, 0); });
    save('chest', [shut, open], { anchorX: 16, baseline: 22, anims: { shut: { frames: [0], fps: 1 }, open: { frames: [1], fps: 1 } } });
  }
  if (want('mimic')) {
    const one = (open, tongue = 0) => {
      const f = frame(36, 36), cx = 18, base = 34, hop = open > 8 ? 2 : 0;
      if (open) for (const x of [cx - 9, cx + 8]) put(f, limb(x, base - 2, x + 1, base, 2.2, 2.6), WOOD, { cast: false, hi: 2 });      // stubby feet, once it stops pretending
      chest(f, cx, base - (open ? 2 : 0) - hop, open, (top, lidAt) => {
        const gap = top - lidAt;
        for (const ex of [cx - 5, cx + 6]) { put(f, ell(ex, lidAt + Math.min(3, gap * 0.4), 1.8, Math.min(1.8, gap * 0.3)), EMBER, { flat: 1, cast: false }); dot(f, ex, lidAt + Math.min(3, gap * 0.4), EMBER, 2); }
        for (let x = cx - 11; x <= cx + 9; x += 4) put(f, poly([[x, lidAt], [x + 3.4, lidAt], [x + 1.7, lidAt + Math.min(4, gap * 0.45)]], 0), TOOTH, { flat: 2, cast: false });      // upper teeth
        for (let x = cx - 9; x <= cx + 7; x += 4) put(f, poly([[x, top + 1], [x + 3.4, top + 1], [x + 1.7, top + 1 - Math.min(4, gap * 0.45)]], 0), TOOTH, { flat: 1, cast: false });   // lower teeth
        if (tongue) put(f, chain([[cx - 2, top - 1, 2.6], [cx + 5, top - 2 - tongue * 0.3, 2.4], [cx + 11, top + 1, 2.1], [cx + 14, top + 5 + tongue * 0.4, 1.7]]), TONGUE, { cast: false });
      });
      return f;
    };
    const box = frame(36, 36); chest(box, 18, 34);
    save('mimic', [box, one(4), one(6, 1), one(13, 4), one(9, 2)], { anchorX: 18, baseline: 34, anims: { box: { frames: [0], fps: 1 }, idle: { frames: [1, 1, 2, 1], fps: 5 }, bite: { frames: [3, 4, 2, 4], fps: 9 } } });
  }
}

// ═════════ bats ═════════
const FUR = ramp(['#1a1030', '#3a2468', '#6a46a8', '#9a78d8', '#d6bcff']), MEMBRANE = ramp(['#1c1038', '#3a2270', '#5c3ea0', '#8262c8']), BAT_EYE = glowing(['#c8308a', '#ff5fb0', '#ffc0e4']);
// One wing, spread from the shoulder: a from 0 (raised) to 1 (down). k: how big.
function batWing(f, sx, sy, side, a, k = 1) {
  const at = (up, down) => { const p = lp(up, down, a); return [sx + side * p[0] * k, sy + p[1] * k]; };
  const W = at([7, -6], [7, 2]), T = at([14, -3], [13, 8]), F1 = at([12, 2], [9, 9]), F2 = at([8, 4], [5, 8]), B = [sx - side * 1 * k, sy + 4 * k], S = [sx - side * 1 * k, sy - 1 * k];
  const mid = (A, Bp, pull) => { const m = lp(A, Bp, 0.5); return [lerp(m[0], W[0], pull), lerp(m[1], W[1], pull)]; };
  put(f, poly([S, W, T, mid(T, F1, 0.34), F1, mid(F1, F2, 0.36), F2, mid(F2, B, 0.3), B], 1.5 * k), MEMBRANE, { cast: false, round: 0.7 });
  for (const E of [T, F1, F2]) line(f, W[0], W[1], E[0], E[1], FUR, 0, k > 1.5 ? 2 : 1);                               // the finger bones
  line(f, S[0], S[1], W[0], W[1], FUR, 3, k > 1.5 ? 2 : 1); dot(f, W[0], W[1], FUR, 4);
  return W;
}
function batBody(f, cx, cy, k = 1, o = {}) {
  for (const s of [-1, 1]) put(f, poly([[cx + s * 1.4 * k, cy - 4 * k], [cx + s * 5.2 * k, cy - 9 * k], [cx + s * 5 * k, cy - 2.8 * k]], 1), FUR, { cast: false, bias: -0.1 });      // ears
  put(f, ell(cx, cy + 3 * k, 3.3 * k, 3.6 * k), FUR, { cast: false, bias: -0.15 }); put(f, ell(cx, cy + 3.8 * k, 1.9 * k, 2.3 * k), FUR, { flat: 3, cast: false, same: true });
  for (const s of [-1, 0, 1]) put(f, poly([[cx + s * 1.9 * k - 1.2 * k, cy + 1.6 * k], [cx + s * 1.9 * k + 1.2 * k, cy + 1.6 * k], [cx + s * 1.9 * k, cy + (s ? 4.2 : 5) * k]], 0), FUR, { flat: 3, cast: false });      // a pale ruff at its throat
  put(f, ell(cx, cy - 1.7 * k, 5.2 * k, 4.5 * k), FUR, { cast: [0, 1.5 * k] });
  for (const s of [-1, 1]) { put(f, ell(cx + s * 2.3 * k, cy - 1.9 * k, 1.5 * k, o.angry ? 1.1 * k : 1.5 * k), BAT_EYE, { flat: 1, cast: false }); put(f, ell(cx + s * 2.3 * k - 0.4 * k, cy - 2.3 * k, 0.5 * k, 0.5 * k), BAT_EYE, { flat: 2, cast: false, same: true }); if (o.angry) put(f, limb(cx + s * 0.8 * k, cy - 2.9 * k, cx + s * 4 * k, cy - 4 * k, 0.45 * k), FUR, { flat: 0, cast: false }); }
  put(f, ell(cx, cy + 1.2 * k, 1.7 * k, 0.9 * k), EYE_DARK, { flat: 0, cast: false });                   // its mouth, and two fangs
  for (const s of [-1, 1]) put(f, poly([[cx + s * 1.05 * k - 0.45 * k, cy + 0.7 * k], [cx + s * 1.05 * k + 0.45 * k, cy + 0.7 * k], [cx + s * 1.05 * k, cy + 2.3 * k]], 0), TOOTH, { flat: 2, cast: false });
}
// asleep on the roof: wrapped in its wings, head down
function batHang(f, cx, top, k = 1) {
  for (const s of [-1, 1]) line(f, cx + s * 1.5 * k, top, cx + s * 1.5 * k, top + 2.5 * k, FUR, 1);     // feet on the rock
  put(f, any(ell(cx, top + 8 * k, 4.6 * k, 6.5 * k), ell(cx, top + 4 * k, 3 * k, 3 * k)), MEMBRANE, { cast: false });
  line(f, cx, top + 3 * k, cx - 0.5 * k, top + 13 * k, FUR, 1); line(f, cx - 3 * k, top + 6 * k, cx - 2 * k, top + 12 * k, FUR, 2);
  put(f, ell(cx, top + 14.5 * k, 3.4 * k, 3 * k), FUR, {});
  for (const s of [-1, 1]) { put(f, poly([[cx + s * 1 * k, top + 16 * k], [cx + s * 3.6 * k, top + 19.5 * k], [cx + s * 3.4 * k, top + 15 * k]], 1), FUR, { cast: false, bias: -0.1 }); line(f, cx + s * 1.9 * k - 0.6, top + 14.4 * k, cx + s * 1.9 * k + 0.8, top + 14.4 * k, BAT_EYE, 0); }
}
function bats() {
  if (want('bat')) {
    const fly = (a, bob) => { const f = frame(36, 28), cy = 13 + bob; for (const s of [-1, 1]) batWing(f, 18 + s * 3.5, cy - 1, s, a); batBody(f, 18, cy); return f; };
    const hang = frame(36, 28); batHang(hang, 18, 3);
    save('bat', [hang, fly(0, 1), fly(0.35, 0.4), fly(0.75, -0.5), fly(1, -1), fly(0.6, 0)], { anchorX: 18, baseline: 15, anims: { hang: { frames: [0], fps: 1 }, fly: { frames: [1, 2, 3, 4, 5, 2], fps: 16 } } });
  }
}

// ── a pen: draws about a point (the creature's middle, on the ground) at any size, so that a boss is its creature drawn large ──
function pen(f, ox, oy, k = 1) {
  const X = (x) => ox + x * k, Y = (y) => oy + y * k;
  const g = {
    f, k, X, Y,
    ell: (x, y, rx, ry, rot) => ell(X(x), Y(y), rx * k, ry * k, rot),
    limb: (x0, y0, x1, y1, r0, r1 = r0) => limb(X(x0), Y(y0), X(x1), Y(y1), r0 * k, r1 * k),
    chain: (pts) => chain(pts.map(([x, y, r]) => [X(x), Y(y), r * k])),
    poly: (pts, bevel = 2) => poly(pts.map(([x, y]) => [X(x), Y(y)]), bevel * k),
    above: (y) => above(Y(y)), below: (y) => below(Y(y)),
    put: (shape, R, o = {}) => put(f, shape, R, { ...o, cast: o.cast === false || o.same ? false : (o.cast || [1, 2]).map((v) => v * k) }),
    spot: (x, y, R, t, r = 0.5) => (r * k <= 0.75 ? dot(f, X(x) - 0.5, Y(y) - 0.5, R, t) : put(f, ell(X(x), Y(y), r * k, r * k), R, { flat: t, cast: false, same: true })),
    line: (x0, y0, x1, y1, R, t = 0, w = 0.5) => (w * k <= 0.75 ? line(f, X(x0) - 0.5, Y(y0) - 0.5, X(x1) - 0.5, Y(y1) - 0.5, R, t) : put(f, limb(X(x0), Y(y0), X(x1), Y(y1), w * k), R, { flat: t, cast: false })),
  };
  return g;
}
const sheet = (id, w, h, ox, oy, k, poses, draw, anims, thick = k > 1.5 ? 3 : 2) => { if (!want(id)) return; save(id, poses.map((p) => { const f = frame(w, h); draw(pen(f, ox, oy, k), p); return f; }), { anchorX: Math.round(ox), baseline: Math.round(oy), anims }, { thick }); };
const A = (frames, fps = 1) => ({ frames, fps });
// a crown, for whoever rules: w wide, standing on (x, y)
function crown(g, x, y, w = 6, gem = PINK) {
  const h = w * 0.62, pts = [[x - w / 2, y], [x - w / 2 - w * 0.08, y - h], [x - w * 0.25, y - h * 0.5], [x, y - h * 1.15], [x + w * 0.25, y - h * 0.5], [x + w / 2 + w * 0.08, y - h], [x + w / 2, y]];
  g.put(g.poly(pts, w * 0.12), GOLD, { round: 0.6 });
  g.put(g.poly([[x - w / 2, y - h * 0.3], [x + w / 2, y - h * 0.3], [x + w / 2, y], [x - w / 2, y]], w * 0.1), GOLD, { bias: 0.2, same: true });
  g.spot(x, y - h * 0.52, gem, 2, w * 0.09); for (const s of [-1, 1]) g.spot(x + s * w * 0.3, y - h * 0.16, gem, 1, w * 0.06);
}

// ═════════ the slime king ═════════
const KING = ramp(['#0c3f48', '#177068', '#28a890', '#55d8ac', '#b0ffd4'], { glow: 0.4, spec: '#f6fff0', gloss: 0.975 }), BONE = ramp(['#4aa890', '#8adcc0']);
function slimeKing() {
  if (!want('boss')) return;
  const one = (q, o = {}) => {
    const f = frame(104, 80), cx = 52, base = 77, g = pen(f, cx, base, 1);
    const b = jelly(f, cx, base, 80, 56, q, KING, { bubbles: [[-0.3, 0.3 + (o.rise || 0), 1], [0.3, 0.2, 1], [-0.1, 0.62, 1], [0.2, 0.5 + (o.rise || 0), 0], [-0.36, 0.5, 0], [0.38, 0.38, 0]] }), W = b.W, H = b.H;
    // what it has swallowed, hanging in the jelly
    put(f, both(any(limb(cx - W * 0.3, base - H * 0.2, cx - W * 0.16, base - H * 0.3, 1.6), ell(cx - W * 0.31, base - H * 0.19, 2.6, 2.2), ell(cx - W * 0.15, base - H * 0.31, 2.6, 2.2)), b.body), BONE, { flat: 0, cast: false });
    put(f, both(any(ell(cx + W * 0.3, base - H * 0.14, 3, 3), ell(cx + W * 0.22, base - H * 0.1, 2.4, 2.4)), b.body), GOLD, { hi: 2, cast: false });
    // the face
    const ey = base - H * 0.47, r = 5.2, gap = W * 0.25, x0 = cx + W * 0.02;
    for (const [i, ex] of [x0, x0 + gap].entries()) {
      if (o.shut) { put(f, limb(ex - r, ey + 1, ex + r, ey + 1, 1.3), EYE_DARK, { flat: 0, cast: false }); continue; }
      put(f, ell(ex, ey, r, r * 1.3), EYE_DARK, { flat: 0, cast: false }); put(f, ell(ex - r * 0.3, ey - r * 0.55, r * 0.34, r * 0.34), GLINT, { flat: 0, cast: false, same: true }); dot(f, ex + r * 0.35, ey + r * 0.5, KING, 3);
      put(f, limb(ex + (i ? r * 1.1 : -r * 1.1), ey - r * 1.9, ex + (i ? -r * 0.9 : r * 0.9), ey - r * 1.3, 1.8), KING, { flat: 0, cast: false });      // a heavy brow
    }
    const mx = x0 + gap / 2, my = ey + r * 2;
    if (o.open) { put(f, ell(mx, my + 2, 7, 5), EYE_DARK, { flat: 0, cast: false }); put(f, both(ell(mx, my + 5.5, 5, 3), ell(mx, my + 2, 7, 5)), PINK, { flat: 1, cast: false, same: true }); for (const s of [-1, 1]) put(f, poly([[mx + s * 4 - 1.5, my - 2.4], [mx + s * 4 + 1.5, my - 2.4], [mx + s * 4, my + 1]], 0), TOOTH, { flat: 2, cast: false }); }
    else { put(f, chain([[mx - 7, my, 0.9], [mx - 3, my + 2.4, 0.9], [mx + 3, my + 2.4, 0.9], [mx + 7, my, 0.9]]), EYE_DARK, { flat: 0, cast: false }); for (const s of [-1, 1]) put(f, poly([[mx + s * 4 - 1.3, my + 0.6], [mx + s * 4 + 1.3, my + 0.6], [mx + s * 4, my + 3.6]], 0), TOOTH, { flat: 2, cast: false }); }
    crown(pen(f, cx, base - H * 0.97, 1), 0, 0, 25);
    return f;
  };
  save('boss', [one(0), one(0.04, { rise: 0.04 }), one(0.08, { rise: 0.08 }), one(0.24, { shut: true }), one(0.3, { shut: true }), one(-0.2, { open: true }), one(-0.12, { open: true }), one(0.34), one(0.2)],
    { anchorX: 52, baseline: 77, anims: { idle: A([0, 1, 2, 1], 4), windup: A([3, 4], 6), leap: A([5, 6], 6), slam: A([7, 8], 5) } }, { thick: 3 });
}

// ═════════ spiders ═════════
const SPIDER = ramp(['#1c1430', '#3a2c5c', '#5e4a8c', '#8e78be', '#c8b4f0'], { spec: '#e8dcff', gloss: 0.96, line: '#0c0818' }), SPIDER_EYE = glowing(['#a01828', '#ff3a4a', '#ffc0b8']), MARK = glowing(['#a01828', '#ff3a4a', '#ff8a70'], 0.8);
function spider(g, p) {
  const big = g.k > 1.5, t = p.t || 0, th = big ? 1.15 : 1;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const a = 1.5 - Math.abs(i - 1.5), flex = Math.sin(t * TAU + i * 1.4 + (s > 0 ? 0.7 : 0)) * 0.7;
    const hip = [s * 2.4, 1.6 + i * 0.8], knee = [s * (6.8 + a * 1.8), -5 + i * 2.6 + flex], foot = [s * (10.6 + a * 1.2), -1.6 + i * 2.5 + flex * 1.7];
    g.put(g.limb(hip[0], hip[1], knee[0], knee[1], 0.95 * th, 0.8 * th), SPIDER, { cast: false, lo: 3, hi: 4 });
    g.put(g.limb(knee[0], knee[1], foot[0], foot[1], 0.8 * th, 0.4 * th), SPIDER, { cast: false, lo: 2, hi: 3 });
    g.spot(knee[0], knee[1], SPIDER, 4, 0.55);
    if (big) { const m = lp(knee, foot, 0.45); g.spot(m[0], m[1], GOLD, 2, 0.7); g.put(g.limb(foot[0], foot[1], foot[0] + s * 0.7, foot[1] + 1.5, 0.4, 0.1), TOOTH, { cast: false, flat: 1 }); }      // gold rings, and a claw on every foot
  }
  const ab = g.ell(0, -2.9, 5.7, 5);
  g.put(ab, SPIDER, { shade: (u, v) => (Math.abs(Math.abs(u) - 0.6) < 0.1 && Math.abs(((v + 1) * 2.2) % 1 - 0.5) < 0.3 ? 1 : 0) });      // pale dashes down either side of its back
  for (const d of [-1, 1]) g.put(both(g.poly([[-1.9, -3 + d * 2.3], [1.9, -3 + d * 2.3], [0, -3]], 0), ab), MARK, { flat: 1, cast: false });      // the hourglass on its back
  if (big) for (let i = -2; i <= 2; i++) g.put(g.poly([[i * 2 - 0.7, -7.4 + Math.abs(i) * 0.5], [i * 2 + 0.7, -7.4 + Math.abs(i) * 0.5], [i * 2.3, -9.6 + Math.abs(i) * 0.7]], 0), SPIDER, { cast: false, flat: 3 });      // bristles
  g.put(g.ell(0, 3.9, 3.5, 2.9), SPIDER, { bias: 0.28 });
  for (const s of [-1, 1]) { g.put(g.ell(s * 1.45, 4.5, 1.05, 1.05), SPIDER_EYE, { flat: 1, cast: false }); g.spot(s * 1.45 - 0.3, 4.2, SPIDER_EYE, 2, 0.3); g.put(g.ell(s * 2.75, 3.3, 0.7, 0.7), SPIDER_EYE, { flat: 1, cast: false }); if (big) { g.spot(s * 1.1, 2.5, SPIDER_EYE, 1, 0.34); g.line(s * 0.5, 3.4, s * 2.6, 2.4, EYE_DARK, 0, 0.3); } }
  for (const s of [-1, 1]) g.put(g.poly([[s * 0.4, 6.2], [s * 1.8, 6.2], [s * 0.8, (big ? 8.6 : 8) + (p.bite || 0)]], 0), TOOTH, { flat: 2, cast: false });
}
function spiders() {
  const poses = [0, 0.25, 0.5, 0.75].map((t) => ({ t }));
  sheet('spider', 36, 24, 18, 12, 1.12, poses, spider, { idle: A([0, 1, 2, 3], 6) });
  sheet('bossSpider', 110, 76, 55, 37, 3.2, poses, spider, { idle: A([0, 1, 2, 3], 5) });
}

// ═════════ beetles ═════════
const SHELL = ramp(['#0c1a30', '#1b3558', '#2f5c8c', '#5a92c4', '#bfe0ff'], { spec: '#d8f0ff', gloss: 0.975 }), CHITIN = ramp(['#070c1a', '#111e36', '#1e3858', '#35608c', '#6a9ccc']), AMBER = glowing(['#b86a10', '#ffb23a', '#fff0b0']);
function beetle(g, p) {
  const big = g.k > 1.5, bob = p.bob || 0, low = p.low || 0;
  [[-8, -2.6, -3.4], [-1.5, -2.6, -3], [5.5, 2.6, 3.6]].forEach(([x, kx, fx], i) => {
    const ph = (p.step ?? 0.25) + (i % 2) * 0.5, sw = p.step != null ? Math.sin(ph * TAU) * 2.2 : 0, lift = p.step != null ? Math.max(0, Math.cos(ph * TAU)) * 1.6 : 0;
    g.put(g.limb(x, -3.6 + bob, x + kx, -2.4, 1.25, 1), CHITIN, { cast: false, lo: 2 }); g.put(g.limb(x + kx, -2.4, x + fx + sw, -0.7 - lift, 1, 0.55), CHITIN, { cast: false, lo: 2 });
  });
  g.put(g.ell(-1.5, -3.7 + bob, 10.6, 2.5), CHITIN, { flat: 0, cast: false });
  const hx = 9.6, hy = -5.2 + bob + low * 2.6;
  const horn = big ? [[hx + 2, hy - 2, 2.8], [hx + 5.6, hy - 4.6 + low * 3, 2.3], [hx + 6.6 + low * 1.5, hy - 9 + low * 5, 1.6], [hx + 4.4 + low * 2.5, hy - 12.6 + low * 5.5, 0.6]] : [[hx + 2, hy - 2, 2.7], [hx + 5.8, hy - 4.6 + low * 3, 2.1], [hx + 7.2 + low * 1.5, hy - 9 + low * 6, 1.1]];
  g.put(g.chain(horn), CHITIN, { cast: false, bias: 0.3 });
  { const T = horn[big ? 2 : 2]; g.put(g.limb(T[0], T[1], T[0] + 2.6 + low, T[1] - (big ? 2.6 : 1.8) + low, big ? 1.3 : 0.9, 0.35), CHITIN, { cast: false, bias: 0.3 }); if (!big) g.put(g.limb(T[0], T[1], T[0] - 1.4, T[1] - 2.4, 0.9, 0.3), CHITIN, { cast: false, bias: 0.3 }); }      // the fork at its tip
  g.put(g.ell(hx + 0.8, hy - 0.2, 5.8, 4.8), CHITIN, { bias: 0.3 });
  g.put(g.ell(hx + 2.8, hy - 0.8, 1.6, 1.6), AMBER, { flat: 1, cast: false }); g.spot(hx + 2.4, hy - 1.3, AMBER, 2, 0.4); if (big) g.line(hx + 0.8, hy - 3.2, hx + 4.8, hy - 2, CHITIN, 0, 0.42);
  g.put(g.limb(hx + 3, hy + 2.1, hx + 5.6, hy + 3, 0.85, 0.35), CHITIN, { cast: false, flat: 3 });
  const floor = -2.7 + bob, wings = both(g.ell(-3.4, -6 + bob, 11.4, 9), g.above(floor));
  g.put(wings, SHELL, { bias: -0.06, shade: (u, v) => (Math.abs(v + 0.42) < 0.06 ? -2 : Math.abs(v - 0.15) < 0.05 ? -1 : big && (Math.hypot(u + 0.35, v + 0.02) < 0.11 || Math.hypot(u - 0.2, v + 0.02) < 0.09 || Math.hypot(u + 0.62, v + 0.05) < 0.07) ? 1 : 0) });
  g.put(both(g.ell(5.4, -6.6 + bob + low * 1.2, 5.3, 6.6), g.above(floor)), SHELL, { bias: -0.04, cast: [-1.6, 0.6] });
  if (big) g.put(both(both(g.ell(5.4, -6.6 + bob + low * 1.2, 5.3, 6.6), g.above(floor)), g.ell(1.6, -6.6 + bob + low * 1.2, 1.5, 7)), GOLD, { cast: false, same: true });      // a gold collar
}
function beetles() {
  const poses = [{}, { bob: 0.5 }, { step: 0 }, { step: 0.25, bob: 0.4 }, { step: 0.5 }, { step: 0.75, bob: 0.4 }, { step: 0, low: 1 }, { step: 0.5, low: 1, bob: 0.5 }, { low: 0.7, bob: 1 }];
  const anims = { idle: A([0, 0, 1, 1], 3), walk: A([2, 3, 4, 5], 9), charge: A([6, 7], 16), windup: A([8], 1) };
  sheet('beetle', 40, 26, 17, 24, 1, poses, beetle, anims);
  sheet('bossBeetle', 120, 76, 52, 72, 3, poses, beetle, { ...anims, walk: A([2, 3, 4, 5], 7), charge: A([6, 7], 12) });
}

// ═════════ sporelings ═════════
const CAP0 = ramp(['#5a1a58', '#9a2c88', '#d65cb4', '#ff9ad8', '#ffe0f4']), STALK0 = ramp(['#6a5a70', '#a89aa0', '#e0d4cc', '#fff8ec']), SPORE = glowing(['#d65cb4', '#ffb8e8', '#fff0fa'], 0.9);
function sporeling(g, p, L = {}) {
  const CAP = L.cap || CAP0, STALK = L.stalk || STALK0, DOTS = L.dots || CAP, big = g.k > 1.5, sq = p.puff || 0, bob = p.bob || 0, sway = p.sway || 0;
  for (const s of [-1, 1]) { const ph = (p.step ?? 0) + (s > 0 ? 0.5 : 0), lift = p.step != null ? Math.max(0, Math.sin(ph * TAU)) * 1.5 : 0; g.put(g.ell(s * 3 + (p.step != null ? Math.cos(ph * TAU) * 1.2 : 0), -1.1 - lift, 2.5, 1.45), STALK, { cast: false, hi: 1 }); }
  g.put(any(g.ell(sway * 0.5, -6.4 + bob + sq, 4.8, 5.6 - sq), g.ell(sway * 0.3, -3.6 + bob * 0.5, 5.5, 3.2)), STALK, {});
  for (const s of [-1, 1]) g.put(g.limb(s * 4.7 + sway * 0.4, -5.4 + bob, s * 6.9, -3.5 + bob - sq * 3, 1.15, 0.9), STALK, { cast: false, hi: 2 });
  const fy = -6.2 + bob + sq * 0.8;
  for (const ex of [-0.4 + sway, 3.5 + sway]) {
    if (sq > 0.5) { g.line(ex - 1.2, fy - 0.9, ex + 0.9, fy, EYE_DARK, 0, 0.4); g.line(ex + 0.9, fy, ex - 1.2, fy + 0.9, EYE_DARK, 0, 0.4); }
    else { g.put(g.ell(ex, fy, 1.3, big ? 1.5 : 1.75), EYE_DARK, { flat: 0, cast: false }); g.spot(ex - 0.45, fy - 0.75, GLINT, 0, 0.36); if (big) g.line(ex - 1.7, fy - 2.6, ex + 1.5, fy - 2, EYE_DARK, 0, 0.42); }
  }
  for (const x of [-2.4 + sway, 5.3 + sway]) g.spot(x, fy + 2, PINK, 2, 0.62);
  if (sq > 0.5 || big) g.put(g.ell(1.5 + sway, fy + 2.5, 0.9, sq > 0.5 ? 1.1 : 0.5), EYE_DARK, { flat: 0, cast: false }); else g.spot(1.5 + sway, fy + 2.2, EYE_DARK, 0, 0.4);
  const cy = -10.8 + bob + sq * 1.8, rx = 11.2 + sq * 1.3, ry = 9.4 - sq * 2.6;
  g.put(g.ell(sway, cy + 0.5, rx - 0.8, 2), CAP, { flat: 0, cast: false });
  const cap = both(g.ell(sway, cy, rx, ry), g.above(cy + 0.7));
  g.put(cap, CAP, { cast: [0, 2.4], bias: -0.14 });
  for (const [x, y, a, b, t] of [[-5, -0.68, 2.7, 2, 4], [3.2, -0.86, 2, 1.4, 4], [7.4, -0.4, 2.1, 1.7, 3], [-9, -0.3, 1.2, 1, 3], [-0.6, -0.42, 1.1, 0.9, 3], [-3, -0.2, 0.8, 0.7, 3], [4, -0.17, 0.9, 0.7, 3]]) g.put(both(g.ell(sway + x * rx / 11.2, cy + y * ry, a, b), cap), DOTS, { flat: Math.min(t, DOTS.length - 1) - (L.dots ? 2 : 0) < 0 ? 0 : L.dots ? t - 2 : t, cast: false, same: true });
  if (big) for (const [x, h] of [[-7, 2.4], [6.5, 2]]) { const top = cy - ry * 0.74; g.put(g.limb(x, top + 1.5, x, top - h + 1, 1.15), STALK, { cast: false }); g.put(both(g.ell(x, top - h + 1, 3.3, 2.7), g.above(top - h + 1.6)), CAP, { cast: false }); g.spot(x - 1, top - h - 0.6, CAP, 4, 0.5); }      // little ones growing on its cap
  if (sq > 0.5) for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + 0.105 * i), d = 1.12 + ((i * 7) % 3) * 0.13; g.spot(sway + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d * 1.05, SPORE, 1 + (i % 2), i % 3 ? 0.5 : 0.75); }
}
function sporelings() {
  const poses = [{}, { bob: 0.5, sway: 0.3 }, { step: 0, sway: -0.5 }, { step: 0.25, bob: 0.5 }, { step: 0.5, sway: 0.5 }, { step: 0.75, bob: 0.5 }, { puff: 0.4 }, { puff: 1 }];
  const anims = { idle: A([0, 0, 1, 1], 3), walk: A([2, 3, 4, 5], 6), puff: A([6, 7, 7, 7], 8) };
  sheet('sporeling', 28, 28, 14, 26, 1, poses, sporeling, anims);
  sheet('bossSpore', 104, 88, 52, 84, 3.3, poses, sporeling, { ...anims, walk: A([2, 3, 4, 5], 4) });
  sheet('toadstool', 28, 28, 14, 26, 1, poses, (g, p) => sporeling(g, p, TOADSTOOL), anims);
}

// ═════════ wasps ═════════
const WASP = ramp(['#5a3008', '#b87a10', '#f0b020', '#ffd84a', '#fff4b0'], { spec: '#fffbe0', gloss: 0.96 }), WASP_DARK = ramp(['#0e0808', '#1e1210', '#342018', '#4e3020']), WING = ramp(['#7a98b8', '#b0d0ea', '#d8f0ff', '#f6fdff']), WASP_EYE = ramp(['#7a1810', '#c8301a', '#ff4a2a', '#ff9a70'], { spec: '#ffffff', gloss: 0.9, glow: 0.35 });
function wasp(g, p) {
  const big = g.k > 1.5, st = p.sting || 0, bob = p.bob || 0, wing = p.wing ?? 0.5;
  const wingAt = (th, R, o) => { const ax = 0.6, ay = -3.4 + bob, c = Math.cos(th), s = Math.sin(th), w = g.ell(ax - c * 5.2, ay - s * 5.2, 5.6, 2.3, th); g.put(w, R, { cast: false, round: 0.5, ...o }); g.line(ax, ay, ax - c * 9.6, ay - s * 9.6, R, 0, 0.3); };
  wingAt(lerp(1.05, 0.2, wing) + 0.3, WING, { hi: 1 });
  for (let i = 0; i < 3; i++) g.line(-1 + i * 2, 2.6 + bob, -2.4 + i * 2.2 - st, 6 + bob - (i === 2 ? 0.6 : 0), WASP_DARK, 2, 0.36);      // legs, tucked up
  const al = lerp(0.22, 1.85, st), d = [-Math.cos(al), Math.sin(al)], wx = -2.6, wy = 0.6 + bob, tip = [wx + d[0] * 14, wy + d[1] * 14];
  g.put(g.limb(wx + d[0] * 12, wy + d[1] * 12, tip[0] + d[0] * (big ? 3.4 : 2.4), tip[1] + d[1] * (big ? 3.4 : 2.4), big ? 1.2 : 0.9, 0.2), IRON, { cast: false, hi: 2 });      // the sting
  g.put(g.limb(wx, wy, wx + d[0] * 2.4, wy + d[1] * 2.4, 1.2), WASP_DARK, { cast: false, hi: 2 });      // its narrow waist
  g.put(g.ell(wx + d[0] * 8, wy + d[1] * 8, 6.6, 4.4, Math.atan2(d[1], d[0])), (u) => (Math.floor((u + 1) * 2.75) % 2 === 1 ? WASP_DARK : WASP), {});
  g.put(g.ell(0.6, -0.5 + bob, 3.7, 3.6), WASP_DARK, { bias: 0.3 });
  g.put(both(g.ell(0.6, -0.5 + bob, 3.7, 3.6), g.ell(3.2, -1.4 + bob, 1.4, 3.2)), WASP, { cast: false, same: true, hi: 3 });      // a yellow collar
  for (const [ex, ey] of [[11, -7], [12.2, -5.2]]) g.line(7.6, -3.6 + bob, ex, ey + bob, WASP_DARK, 2, 0.34);
  g.put(g.ell(6.8, -0.4 + bob, 4.1, 3.9), WASP, {});
  g.put(g.ell(8.2, -1.1 + bob, 2.3, 2.7), WASP_EYE, { cast: false }); g.spot(7.4, -2.3 + bob, GLINT, 0, 0.42);
  if (big) g.line(6.2, -4.4 + bob, 10.4, -2.9 + bob, WASP_DARK, 0, 0.42);
  g.put(g.limb(9.4, 2.4 + bob, 10.6, 4 + bob, 0.8, 0.3), WASP_DARK, { cast: false, flat: 2 });
  if (big) crown(g, 5.4, -3.9 + bob, 4.2);
  wingAt(lerp(1.05, 0.2, wing), WING, {});
}
function wasps() {
  const poses = [{ wing: 0, bob: 0.4 }, { wing: 1, bob: -0.4 }, { wing: 0.5 }, { wing: 0, sting: 0.5, bob: -1 }, { wing: 1, sting: 1 }, { wing: 0, sting: 1, bob: 0.5 }];
  const anims = { idle: A([0, 2, 1, 2], 22), sting: A([3, 4, 5, 4], 14) };
  sheet('wasp', 40, 30, 20, 16, 1, poses, wasp, anims);
  sheet('bossWasp', 136, 104, 70, 56, 3.4, poses, wasp, anims);
}

// ═════════ the bat king ═════════
function batKing() {
  if (!want('bossBat')) return;
  const k = 3.3, fly = (a, bob) => { const f = frame(128, 76), cy = 40 + bob * k; for (const s of [-1, 1]) batWing(f, 64 + s * 3.5 * k, cy - k, s, a, k); batBody(f, 64, cy, k, { angry: true }); crown(pen(f, 64, cy - 5.9 * k, k), 0, 0, 4.2); return f; };
  const hang = frame(128, 76); batHang(hang, 64, 5, k);
  save('bossBat', [fly(0, 1), hang, fly(0.35, 0.4), fly(0.75, -0.5), fly(1, -1), fly(0.6, 0)], { anchorX: 64, baseline: 40, anims: { hang: A([1]), fly: A([0, 2, 3, 4, 5, 2], 11) } }, { thick: 3 });
}

// ═════════ frogs ═════════
const FROG = ramp(['#0c2a5a', '#1b5aa0', '#2f8ad8', '#6ac0f0', '#c8f0ff'], { spec: '#e0f8ff', gloss: 0.96 }), FROG_EYE = glowing(['#b89010', '#ffe040', '#fff8b0'], 0.5), FROG_BELLY = ramp(['#3a78b0', '#9ad0ec', '#e4faff']);
const FROG_POSE = {
  sit: { body: [-1, -6.4, 8.6, 5.6, -0.25], head: [6, -9.4], thigh: [-6, -4.2, 5.3, 3.9, 0.5], shin: [[-9.4, -1.4, 1.5], [-1.5, -1.1, 1.1]], arm: [[4, -5, 1.7], [5.6, -1.4, 1.3]], hand: [6.8, -1] },
  crouch: { body: [-1, -4.9, 9.4, 4.7, -0.1], head: [6.6, -7], thigh: [-6, -3.6, 5.8, 3.4, 0.3], shin: [[-9.8, -1.4, 1.5], [-1.5, -1.1, 1.1]], arm: [[4.6, -4, 1.7], [6.2, -1.4, 1.3]], hand: [7.4, -1] },
  leap: { body: [-1, -12, 9.2, 4.6, -0.5], head: [6.8, -17], leg: [[-6, -9.6, 3.4], [-11.4, -8.4, 2.4], [-12.4, -4, 1.6], [-15, -1.8, 1.2]], foot: [-16, -1.4], arm: [[4, -10, 1.6], [7.4, -7.4, 1.1]], hand: [8.2, -7] },
};
function frog(g, p) {
  const big = g.k > 1.5, P = FROG_POSE[p.pose || 'sit'], [hx, hy] = P.head, th = p.throat || 0;
  if (P.leg) { g.put(g.chain(P.leg), FROG, { cast: false }); g.put(g.ell(P.foot[0], P.foot[1], 2.4, 1.1, -0.5), FROG, { cast: false, bias: 0.1 }); }
  const body = g.ell(...P.body);
  g.put(body, FROG, { bias: -0.12, shade: (u, v) => (v < 0.2 && [[-0.45, -0.35, 0.17], [0.05, -0.5, 0.13], [-0.1, -0.05, 0.1], [0.42, -0.2, 0.11], [-0.7, 0, 0.08]].some(([a, b, r]) => Math.hypot(u - a, (v - b) * 0.75) < r) ? -2 : 0) });
  g.put(both(g.ell(P.body[0] + 1.5, P.body[1] + 3.6, 6.5, 2.6, P.body[4]), body), FROG_BELLY, { cast: false, same: true, hi: 1 });
  if (P.thigh) { g.put(g.ell(...P.thigh), FROG, { bias: 0.1, shade: (u, v) => (Math.hypot(u + 0.1, v + 0.2) < 0.3 ? -2 : 0) }); g.put(g.chain(P.shin), FROG, { cast: false, bias: -0.1 }); for (const d of [0, 1.3]) g.spot(P.shin[1][0] + 0.6 + d, -0.5, FROG, 3, 0.55); }
  g.put(g.chain(P.arm), FROG, { cast: false }); g.put(g.ell(P.hand[0], P.hand[1], 2.3, 1.05), FROG, { cast: false, bias: 0.15 });
  g.put(g.ell(hx + 0.6, hy + 2.6 + th * 0.5, 4.2, 2.9 + th), FROG_BELLY, { cast: false });      // the throat, which swells
  const head = g.ell(hx, hy, 5.3, 4.5);
  g.put(head, FROG, { bias: -0.08 });
  if (p.tongue) {
    g.put(both(g.ell(hx + 3.6, hy + 1.9, 2.6, 1.9), head), EYE_DARK, { flat: 0, cast: false });
    g.put(g.chain([[hx + 3.4, hy + 2.2, 1.2], [hx + 7, hy + 1.2, 1.05], [hx + 10.2, hy + 1.8, 1]]), TONGUE, { cast: false }); g.put(g.ell(hx + 11, hy + 1.9, 1.9, 1.7), TONGUE, { cast: false, bias: 0.15 });
  } else g.line(hx + 1.2, hy + 2, hx + 4.9, hy + 1.2, FROG, 0, 0.36);
  g.spot(hx + 4.4, hy - 0.9, FROG, 0, 0.36);                                                   // a nostril
  g.put(g.ell(hx - 0.6, hy - 4, 3.4, 3.2), FROG, { cast: false, bias: 0.12 });
  if (p.blink) g.line(hx - 2.2, hy - 3.8, hx + 1.2, hy - 3.8, FROG, 0, 0.4);
  else { g.put(g.ell(hx - 0.3, hy - 4.2, 2.4, 2.4), FROG_EYE, { flat: 1, cast: false }); g.put(g.ell(hx + 0.3, hy - 4.2, 1.05, 1.5), EYE_DARK, { flat: 0, cast: false, same: true }); g.spot(hx - 1.2, hy - 5.3, GLINT, 0, 0.4); if (big) g.line(hx - 3, hy - 7, hx + 2.4, hy - 5.8, FROG, 0, 0.42); }
  if (big) crown(g, hx - 0.8, hy - 7.2, 4.6);
}
function frogs() {
  const poses = [{}, { throat: 0.7 }, { throat: 1.3 }, { blink: 1 }, { pose: 'crouch' }, { pose: 'crouch', throat: 0.8 }, { pose: 'leap' }, { tongue: 1 }];
  const anims = { idle: A([0, 1, 2, 1, 0, 3], 4), crouch: A([4, 5], 6), leap: A([6]), tongue: A([7]) };
  sheet('frog', 40, 30, 20, 28, 1, poses, frog, anims);
  sheet('bossFrog', 124, 104, 60, 99, 3.05, poses, frog, anims);
}

// ═════════ crabs ═════════
const CRAB = ramp(['#5a1420', '#a02a30', '#e05a48', '#ff8a68', '#ffd0b0'], { spec: '#ffe0c8', gloss: 0.96 }), CRAB_BELLY = ramp(['#8a5448', '#d8a48c', '#ffe4d0']);
function crab(g, p) {
  const big = g.k > 1.5, sh = p.shut || 0, bob = (p.bob || 0) + sh * 2.4, snap = p.snap || 0;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const ph = (p.step ?? 0) + i * 0.33 + (s > 0 ? 0.5 : 0), sw = p.step != null ? Math.sin(ph * TAU) * 1.5 : 0, lift = p.step != null ? Math.max(0, Math.cos(ph * TAU)) * 1.4 : 0;
    const hip = [s * (6 + i * 1.4), -4.6 + bob], knee = [s * (10.6 + i * 1.9 - sh * 2.4), -7 + i * 1.7 + bob * 0.6 - lift], foot = [s * (12.6 + i * 2.2 - sh * 3.4) + sw, -0.5 - lift * 1.2];
    g.put(g.limb(hip[0], hip[1], knee[0], knee[1], 1.2, 1), CRAB, { cast: false, lo: 1, hi: 3 }); g.put(g.limb(knee[0], knee[1], foot[0], foot[1], 1, 0.3), CRAB, { cast: false, lo: 1, hi: 2 });
  }
  g.put(g.ell(0, -4 + bob, 9, 3.2), CRAB_BELLY, { cast: false });
  if (big) { g.put(g.ell(0, -3.4 + bob, 3.6, 1.5), EYE_DARK, { flat: 0, cast: false }); for (let i = -2; i <= 2; i++) g.put(g.poly([[i * 1.3 - 0.5, -4.6 + bob], [i * 1.3 + 0.5, -4.6 + bob], [i * 1.3, -3.2 + bob]], 0), TOOTH, { flat: 2, cast: false }); } else g.line(-1.6, -3 + bob, 1.6, -3 + bob, CRAB, 0, 0.36);
  for (const s of [-1, 1]) {                                                                    // eyes on stalks, drawn down when it shuts
    const ex = s * 3.3, ey = lerp(-16.4, -11.6, sh) + bob;
    g.put(g.limb(s * 2.8, -11 + bob, ex, ey + 1, 0.85), CRAB, { cast: false, hi: 3 });
    g.put(g.ell(ex, ey, 1.75, 1.75), EYE_WHITE, { flat: 1, cast: false }); g.put(g.ell(ex + 0.3, ey + (sh ? 0.5 : 0.1), 0.95, 0.95), EYE_DARK, { flat: 0, cast: false, same: true }); g.spot(ex - 0.5, ey - 0.7, GLINT, 0, 0.3);
  }
  const shell = both(g.ell(0, -7.4 + bob, 11.6, 6.6), g.above(-3.6 + bob));
  g.put(shell, CRAB, { cast: [0, 1.6], shade: (u, v) => ([[-0.5, -0.4, 0.14], [0.28, -0.55, 0.12], [0.62, -0.15, 0.1], [-0.12, -0.2, 0.08], [-0.78, -0.05, 0.07], [0.1, 0.1, 0.07]].some(([a, b, r]) => Math.hypot(u - a, v - b) < r) ? 1 : 0) });
  for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * 0.36, x = Math.cos(a) * 11.4, y = -7.4 + bob + Math.sin(a) * 6.5; g.put(g.poly([[x - 0.9, y + 0.6], [x + 0.9, y + 0.6], [x + Math.cos(a) * 1.9, y + Math.sin(a) * 1.9]], 0), CRAB, { flat: 3, cast: false }); }      // little spikes along the rim
  if (big) crown(g, 0, -13.2 + bob, 5.4);
  for (const s of [-1, 1]) {                                                                    // the claws: raised, or shut in front of its face
    const S = [s * 9, -7 + bob], E = lp([s * 14.2, -10.6 + bob], [s * 10.6, -3.6 + bob], sh), C = lp([s * 14.4, -16.2 + bob], [s * 4.6, -6.2 + bob], sh), open = lerp(lerp(1.5, 0.25, snap), 0.15, sh);
    g.put(g.limb(S[0], S[1], E[0], E[1], 1.7, 1.5), CRAB, { cast: false, lo: 1 }); g.put(g.limb(E[0], E[1], C[0], C[1] + 2, 1.5, 1.9), CRAB, { cast: false, lo: 1 });
    const claw = g.ell(C[0], C[1], 4.5, 3.9), up = lerp(-1, 0.3, sh), gap = g.poly([[C[0] + s * 0.4, C[1] + up * 0.4], [C[0] - s * 6, C[1] + up * 6 - open * 1.6], [C[0] - s * 6 + open * 2.6 * s, C[1] + up * 6 + open * 2.4]], 0);
    g.put(cut(claw, gap), CRAB, { bias: 0.1 }); g.put(both(claw, gap), EYE_DARK, { flat: 0, cast: false, same: true });
  }
}
function crabs() {
  const poses = [{}, { bob: 0.6, snap: 1 }, { step: 0 }, { step: 0.25, bob: 0.5 }, { step: 0.5 }, { step: 0.75, bob: 0.5 }, { shut: 0.5 }, { shut: 1 }];
  const anims = { idle: A([0, 0, 1, 0], 4), walk: A([2, 3, 4, 5], 10), shut: A([6, 7, 7, 7], 10) };
  sheet('crab', 44, 26, 22, 24, 1, poses, crab, anims);
  sheet('bossCrab', 152, 90, 76, 86, 3.4, poses, crab, { ...anims, walk: A([2, 3, 4, 5], 7) });
}

// ═════════ salamanders, and the wyrm of the tiled halls ═════════
const NEWT = { R: ramp(['#0a1038', '#1a2a78', '#2f4ec0', '#5a86f0', '#a8c8ff'], { spec: '#d0e4ff', gloss: 0.965 }), spot: glowing(['#c85a10', '#ff8a20', '#ffc860'], 0.5), belly: ramp(['#3a4a98', '#8aa0e4', '#d4e2ff']), eye: glowing(['#b89010', '#ffe040', '#fff8b0'], 0.7) };
const WYRM = { R: ramp(['#0c2a50', '#1a5a90', '#20a8b0', '#70d8c8', '#d0fff0'], { spec: '#ffffff', gloss: 0.96 }), spot: glowing(['#c85a10', '#ff8a20', '#ffc860'], 0.6), belly: ramp(['#b8a070', '#e8d8a0', '#fff6d0']), eye: glowing(['#c85a10', '#ffb030', '#fff0b0'], 0.8), tiles: true };
const FLAME = glowing(['#ff5a10', '#ffb030', '#ffe880', '#fffbe0'], 1);
function newt(g, p, L = NEWT) {
  const big = g.k > 1.5, R = L.R, w = p.w || 0, sp = p.spit || 0, amp = p.amp ?? 0.7, wave = (x) => Math.sin(w * TAU + x * 0.3) * amp * clamp(-x / 12, 0.2, 1.6);
  const leg = (x, far, ph) => { const sw = p.step != null ? Math.sin((p.step + ph) * TAU) * 2.4 : 0, lift = p.step != null ? Math.max(0, Math.cos((p.step + ph) * TAU)) * 1.4 : 0, o = { cast: false, bias: far ? -0.4 : 0, hi: far ? 2 : 4 };
    g.put(g.limb(x, -5, x - 2.6, -2.8 - lift, 2.2, 1.6), R, o); g.put(g.limb(x - 2.6, -2.8 - lift, x + 1.2 + sw, -1.1 - lift, 1.6, 1.2), R, o); g.put(g.ell(x + 2.4 + sw, -0.9 - lift, 2.4, 1.05), R, o); for (const d of [0.6, 2.2, 3.8]) g.spot(x + d + sw, -0.4 - lift, R, far ? 1 : 3, 0.4); };
  leg(-3.4, true, 0.5); leg(11.4, true, 0);
  const hy = -7.8 - sp * 2.8, pts = [[-23.5, -1.6 + wave(-23), 0.6], [-18, -2.8 + wave(-18), 1.9], [-12, -4.8 + wave(-12), 3.6], [-5, -6.4 + wave(-5), 5], [3.5, -6.8, 5.4], [9.5, -7.2 - sp * 1.6, 4.5]], body = g.chain(pts);
  const top = (x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const t = clamp((x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return lerp(pts[i - 1][1] - pts[i - 1][2], pts[i][1] - pts[i][2], t); } return pts[pts.length - 1][1] - pts[pts.length - 1][2]; };
  if (big || L.tiles) for (let i = 0; i < 9; i++) { const x = -18 + i * 3.3, h = (L.tiles ? 4.4 : 3.4) * (0.5 + Math.sin((i + 1) / 10 * Math.PI) * 0.7); g.put(g.poly([[x - 1.6, top(x) + 1.8], [x + 1.6, top(x + 1.6) + 1.8], [x - 1.2, top(x) - h]], 0.4), L.spot, { cast: false }); }      // a crest down its back
  g.put(body, R, { shade: L.tiles ? (u, v, x, y) => ((Math.floor((x + y) / (2.4 * g.k)) + Math.floor((x - y) / (2.4 * g.k))) % 2 ? 0 : -1) : null });
  g.put(both(g.chain(pts.slice(2).map(([x, y, r]) => [x + 0.5, y + r * 0.62, r * 0.6])), body), L.belly, { cast: false, same: true, hi: 1 });
  if (!L.tiles) for (const [x, d, r] of [[-16, 1.4, 1.1], [-11.5, 1.6, 1.6], [-7.5, 4.4, 1.1], [-4, 1.8, 2], [1.6, 4.6, 1.3], [4.4, 1.8, 1.8], [8.6, 2.4, 1.2], [-0.6, 7, 0.9]]) g.put(both(g.ell(x, top(x) + d, r, r * 0.85), body), L.spot, { cast: false, same: true, hi: 1 });
  for (let i = 0; i < 3; i++) { const a = 2.5 + i * 0.42 - sp * 0.3, len = 4.4 + sp * 1.6 + (i === 1 ? 1 : 0); g.put(g.limb(10.6, hy - 1.4 + i * 0.7, 10.6 + Math.cos(a) * len, hy - 1.4 + i * 0.7 - Math.sin(a) * len, 1.2, 0.3), L.spot, { cast: false }); }      // frilled gills
  const head = any(g.ell(14.6, hy, 5.2, 4.4, -sp * 0.3), g.ell(18.6, hy + 0.9 - sp * 1.2, 3.4, 2.7, -sp * 0.3));
  g.put(head, R, {});
  if (sp > 0.5) { const m = g.poly([[15, hy + 1], [23.4, hy - 2.6], [23.4, hy + 4.6]], 0); g.put(both(head, m), EYE_DARK, { flat: 0, cast: false, same: true }); g.put(both(g.ell(18.4, hy + 1, 2.3, 1.7), m), FLAME, { cast: false, same: true }); g.put(g.ell(23.2, hy + 0.6, 2, 1.7), FLAME, { cast: false }); g.spot(25.6, hy, FLAME, 1, 0.6); }
  else { g.line(16, hy + 2.6, 21.6, hy + 1.9, R, 0, 0.36); if (big) for (const x of [17.4, 19.2, 20.8]) g.put(g.poly([[x - 0.5, hy + 2.3], [x + 0.5, hy + 2.2], [x, hy + 3.5]], 0), TOOTH, { flat: 2, cast: false }); }
  g.spot(20.6, hy - 0.4, R, 0, 0.36);
  g.put(g.ell(14.4, hy - 2.9, 2.7, 2.5), R, { cast: false, bias: 0.12 }); g.put(g.ell(14.6, hy - 3, 1.85, 1.85), L.eye, { flat: 1, cast: false }); g.put(g.ell(15, hy - 3, 0.6, 1.5), EYE_DARK, { flat: 0, cast: false, same: true }); g.spot(13.9, hy - 3.8, GLINT, 0, 0.34);
  if (big) g.line(12.6, hy - 5.6, 16.8, hy - 4.6, R, 0, 0.42);                                   // a hard brow
  if (L.tiles) for (const s of [0, 1]) g.put(g.chain([[12.6 + s * 1.6, hy - 4, 1], [9.6 + s * 1.6, hy - 6.6, 0.7], [5.2 + s * 1.6, hy - 7.6, 0.2]]), TOOTH, { cast: false });      // horns
  else if (big) crown(g, 12.2, hy - 4.6, 5.4);
  leg(-8.4, false, 0); leg(6.4, false, 0.5);
}
function newts() {
  const poses = [{ w: 0 }, { w: 0.25 }, { w: 0.5 }, { w: 0.75 }, { w: 0, step: 0, amp: 1.1 }, { w: 0.25, step: 0.25, amp: 1.1 }, { w: 0.5, step: 0.5, amp: 1.1 }, { w: 0.75, step: 0.75, amp: 1.1 }, { spit: 0.5, w: 0.2 }, { spit: 1, w: 0.4 }];
  const anims = { idle: A([0, 1, 2, 3], 4), walk: A([4, 5, 6, 7], 8), spit: A([8, 9, 9, 9], 10) };
  sheet('salamander', 56, 30, 27, 27, 1, poses, newt, anims);
  sheet('bossSalamander', 176, 100, 86, 95, 3.1, poses, newt, { ...anims, walk: A([4, 5, 6, 7], 6) });
  sheet('bossTile', 192, 108, 96, 102, 3.4, poses, (g, p) => newt(g, p, WYRM), { ...anims, walk: A([4, 5, 6, 7], 6) });
}

// ═════════ wisps ═════════
const WISP = ramp(['#3a2a70', '#6a56b0', '#a898e8', '#e0d8ff'], { glow: 0.75 }), WISP_CORE = glowing(['#ffd030', '#fff090', '#fffbe0'], 1), WISP_DIM = ramp(['#1a1038', '#2c2058', '#463880', '#6456a8'], { glow: 0.1 }), CORE_DIM = ramp(['#4a3c88', '#6a5cb0', '#8a7cc8'], { glow: 0.18 });
function wisp(g, p) {
  const big = g.k > 1.5, R = p.dim ? WISP_DIM : WISP, C = p.dim ? CORE_DIM : WISP_CORE, t = p.t || 0, s1 = Math.sin(t * TAU), c1 = Math.cos(t * TAU), o = { cast: false };
  g.put(g.chain([[-3, 5, 2.7], [-4 + s1 * 1.2, 9.5, 1.5], [-3 + s1 * 2, 13, 0.4]]), R, { ...o, hi: 2 });
  g.put(g.chain([[3, 5, 2.5], [4.4 - c1 * 1.2, 9, 1.3], [3.4 - c1 * 2, 12, 0.35]]), R, { ...o, hi: 2 });
  g.put(any(g.ell(0, 1.5, 7, 7), g.chain([[0, -2, 5.4], [1 + s1 * 0.8, -8, 3], [-0.5 + s1 * 1.8, -12, 1.1], [0.5 + s1 * 2.4, -14.4, 0.3]]), g.chain([[-5, -1, 2.5], [-7.3, -5 + c1, 1.2], [-6.9, -8 + c1 * 1.5, 0.3]]), g.chain([[5, -1, 2.3], [7, -4.5 - c1, 1.1], [6.5, -7.4 - c1 * 1.5, 0.3]])), R, o);
  g.put(g.ell(0, 1.8, 4.7 + s1 * 0.25, 4.9 - s1 * 0.25), C, { ...o, round: 0.85 });
  for (const ex of [-1.5, 2.1]) { if (p.dim) g.line(ex - 0.9, 1.4, ex + 0.9, 1.4, EYE_DARK, 0, 0.36); else g.put(g.ell(ex, 1, 0.95, 1.5), EYE_DARK, { flat: 0, cast: false }); }
  if (!p.dim) { g.put(g.ell(0.3, 4.1, 0.9, 0.75), EYE_DARK, { flat: 0, cast: false }); for (const [a, d] of [[t * TAU, 10], [t * TAU + 2.2, 11.5], [t * TAU + 4.3, 9.6]]) g.spot(Math.cos(a) * d * 0.8, 0.5 + Math.sin(a) * d, C, 1, 0.5); }
  if (big) { for (const [ex, s] of [[-1.5, 1], [2.1, -1]]) g.line(ex - 1.4, -1 - s * 0.6, ex + 1.4, -1 + s * 0.6, EYE_DARK, 0, 0.42); crown(g, 0.3, -4.6, 6.4, glowing(['#7a40e0', '#b060ff', '#e0b8ff'])); }
}
function wisps() {
  const poses = [0, 0.25, 0.5, 0.75].flatMap((t) => [{ t }]).concat([0, 0.25, 0.5, 0.75].map((t) => ({ t, dim: 1 })));
  const anims = { bright: A([0, 1, 2, 3], 8), faint: A([4, 5, 6, 7], 5) };
  sheet('wisp', 28, 32, 14, 16, 1, poses, wisp, anims);
  sheet('bossWisp', 88, 116, 44, 55, 3.2, poses, wisp, anims);
}

// ═════════ the big ones on two legs: the golem, and the lords of the deep halls ═════════
const MOSS = ramp(['#24503a', '#3e8a52', '#6cc070', '#b0e890']), STONE = ramp(['#2a2440', '#4e4670', '#7a72a0', '#aaa4d0', '#e0dcf8']), VIOLET = ['#7a30d0', '#b060ff', '#ecd0ff'], RUNE = ['#c88a1a', '#ffc84a', '#fff4c0'], IVORY = ramp(['#8a7a60', '#d8c8a0', '#fff8e0']);
const LOOKS = {
  golem: { R: STONE, eye: VIOLET, head: 'rock', rune: true },
  bossGolem: { R: STONE, eye: VIOLET, head: 'rock', rune: true, crown: true, bands: true },
  bossGargoyle: { R: ramp(['#141030', '#2e2658', '#50468a', '#7c70b8', '#b4a4ea']), eye: ['#c840c0', '#ff80f0', '#ffd8fa'], head: 'horned', headK: 1.25, headUp: 1.5, wings: true, gem: true, bands: true },
  bossMinotaur: { R: ramp(['#2a1608', '#5a3414', '#9a5c24', '#d08c40', '#ffd890']), eye: ['#c02020', '#ff5040', '#ffc8a8'], head: 'bull', headK: 1.4, headUp: 4.5, cloth: ramp(['#3e100c', '#7a2418', '#b04428', '#e08850']), weapon: 'axe', bands: true },
  bossGarnet: { R: ramp(['#2a0814', '#5a1428', '#a02848', '#d8506a', '#ffa0a8'], { spec: '#fff0f0', gloss: 0.955 }), eye: ['#c01838', '#ff3a5a', '#ffb8c4'], head: 'helm', leg: 24, bands: true, gem: true, weapon: 'sword', armour: true },
};
function titan(g, p, L) {
  const R = L.R, leg = L.leg || 14, cr = p.crouch || 0, sink = cr * (leg - 4) + (p.bob || 0), lean = p.lean || 0, dim = cr > 0.5, EYE = glowing(L.eye, dim ? 0.15 : 1);
  const U = (x, y) => [x + lean * clamp((-y - 14) / 30, 0, 1.3), y - (leg - 14) + sink], at = (q) => U(q[0], q[1]);
  if (L.wings) for (const s of [-1, 1]) {                                                       // stone wings, behind everything
    const sp = (p.spread || 0) * 4, a = U(s * 9, -38), pts = [a, U(s * (24 + sp), -56), U(s * (28 + sp), -42), U(s * (22 + sp), -34), U(s * (25 + sp), -24), U(s * 12, -25)];
    g.put(g.poly(pts, 1.6), R, { cast: false, bias: -0.3, round: 0.6 }); for (const e of [1, 2, 4]) g.line(a[0], a[1], pts[e][0], pts[e][1], R, 3, 0.5);
  }
  const arm = (s, E, F, far) => {
    const S = U(s * 13.5, -35.5), b = far ? -0.28 : 0, o = { cast: far ? false : [1, 2], bias: b }, fore = g.limb(E[0], E[1], F[0], F[1], 4.2, 4.8), d = [F[0] - E[0], F[1] - E[1]], l = Math.hypot(d[0], d[1]) || 1, ux = d[0] / l, uy = d[1] / l, m = lp(E, F, 0.5);
    g.put(g.limb(S[0], S[1], E[0], E[1], 4.7, 4.2), R, o); g.put(fore, R, o);
    if (L.bands) g.put(both(fore, g.poly([[m[0] - ux * 1.3 - uy * 7, m[1] - uy * 1.3 + ux * 7], [m[0] + ux * 1.3 - uy * 7, m[1] + uy * 1.3 + ux * 7], [m[0] + ux * 1.3 + uy * 7, m[1] + uy * 1.3 - ux * 7], [m[0] - ux * 1.3 + uy * 7, m[1] - uy * 1.3 - ux * 7]], 0)), GOLD, { cast: false, same: true, bias: b, round: 0.5 });
    g.put(g.ell(F[0], F[1], 5.6, 5.2), R, { ...o, bias: b + 0.08 }); for (const i of [-1, 0, 1]) g.spot(F[0] + i * 2.6 + 0.6, F[1] + 2.8, R, far ? 0 : 1, 0.45);
  };
  const farE = at(p.far ? p.far[0] : [-17, -24 + (p.swing || 0) * 0.3]), farF = at(p.far ? p.far[1] : [-17.5 + (p.swing || 0), -11]), nearE = at(p.near ? p.near[0] : [17, -24 - (p.swing || 0) * 0.3]), nearF = at(p.near ? p.near[1] : [17.5 - (p.swing || 0), -11]);
  arm(-1, farE, farF, true);
  for (const s of [-1, 1]) {
    const ph = (p.step ?? 0) + (s > 0 ? 0.5 : 0), sx = p.step != null ? Math.sin(ph * TAU) * 4 : 0, lift = p.step != null ? Math.max(0, Math.cos(ph * TAU)) * 2.2 : 0, fx = s * 7 + sx, o = { cast: false, bias: s < 0 ? -0.2 : 0 };
    g.put(g.limb(s * 6, Math.min(-3, -leg + sink), fx, -3.4 - lift, 5.3, 4.7), R, o);
    g.put(both(g.ell(fx + 1.4, -2.4 - lift, 5.9, 2.9), g.above(0.3 - lift)), R, { ...o, bias: o.bias + 0.08 });
  }
  g.put(g.ell(...U(-14, -36.5), 6.6, 6.1), R, { cast: false, bias: -0.15 });
  const chest = U(0, -30), belly = U(0, -19), torso = any(g.ell(chest[0], chest[1], 14, 12.5), g.ell(belly[0], belly[1], 10.6, 8.2));
  g.put(torso, R, {});
  if (L.head === 'rock') { for (const [a, b] of [[[-8, -38], [-4, -31]], [[-4, -31], [-7.5, -25]], [[7, -23], [4, -17]], [[9, -33], [11.5, -28]]]) g.line(...at(a), ...at(b), R, 1, 0.42); }
  if (L.head === 'bull') g.put(both(torso, g.ell(chest[0] + 1.5, chest[1] + 1, 7, 8)), R, { cast: false, same: true, bias: 0.3 });      // a paler chest
  if (L.cloth) { g.put(g.poly([U(-10, -16.5), U(10, -16.5), U(7, -7), U(0, -4.4), U(-7, -7)], 1.4), L.cloth, {}); g.put(g.poly([U(-10.4, -18), U(10.4, -18), U(10.4, -15.4), U(-10.4, -15.4)], 0.8), GOLD, { cast: false }); }
  if (L.armour) {
    for (const x of [-6.2, 6.2]) { const c = U(x, -11.6), plate = g.ell(c[0], c[1], 6.6, 7); g.put(plate, R, {}); g.put(both(plate, cut(g.ell(c[0], c[1] + 2, 7, 6.4), g.ell(c[0], c[1] + 0.4, 7, 6.4))), GOLD, { cast: false, same: true, round: 0.5 }); }      // two big rounded plates over the hips
    g.put(both(torso, g.poly([U(-12, -18.6), U(12, -18.6), U(12, -15.6), U(-12, -15.6)], 0)), GOLD, { cast: false, same: true, round: 0.5 });
    g.put(both(torso, cut(g.ell(chest[0], chest[1] - 7, 10, 7.4), g.ell(chest[0], chest[1] - 8.6, 10, 7.4))), GOLD, { cast: false, same: true, round: 0.5 });      // a gold collar
  }
  const mark = U(1.5, -29);
  if (L.rune) { g.put(g.poly([[mark[0], mark[1] - 4], [mark[0] + 3, mark[1]], [mark[0], mark[1] + 4], [mark[0] - 3, mark[1]]], 0.8), glowing(RUNE, dim ? 0.12 : 0.9), { cast: false, lo: dim ? 0 : 1, hi: dim ? 0 : 2 }); if (!dim) g.spot(mark[0], mark[1], GLINT, 0, 0.6); }
  if (L.gem) { g.put(g.ell(mark[0], mark[1], 4.3, 4.3), GOLD, { cast: false }); g.put(g.ell(mark[0], mark[1], 2.9, 2.9), EYE, { cast: false }); g.spot(mark[0] - 0.9, mark[1] - 1, GLINT, 0, 0.5); }
  // what it carries, then the arm that carries it
  if (L.weapon) {
    const a = p.wa ?? -0.8, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], F = nearF, q = (along, side = 0) => [F[0] + d[0] * along + n[0] * side, F[1] + d[1] * along + n[1] * side];
    if (L.weapon === 'axe') {
      g.put(g.limb(...q(-6), ...q(20), 1.15), WOOD, { cast: false });
      for (const s of [-1, 1]) g.put(g.poly([q(16.5, s * 1), q(11.6, s * 7.6), q(16.5, s * 9.4), q(21.4, s * 7.6)], 1.5), IRON, { cast: false });
      g.put(g.ell(...q(16.5), 1.9, 1.9), GOLD, { cast: false }); g.put(g.limb(...q(20), ...q(23.4), 1, 0.3), IRON, { cast: false });
    } else {
      g.put(g.poly([q(3, 3.6), q(23, 3.3), q(29.5, 0), q(23, -3.3), q(3, -3.6)], 2), IRON, { cast: false }); g.line(...q(4), ...q(24), IRON, 1, 0.3);
      g.put(g.limb(...q(3, -5), ...q(3, 5), 1.4), GOLD, { cast: false }); g.put(g.limb(...q(-6), ...q(2), 1.1), GOLD, { cast: false, hi: 2 }); g.put(g.ell(...q(-6.6), 1.8, 1.8), EYE, { flat: 1, cast: false });
    }
  }
  arm(1, nearE, nearF, false);
  g.put(g.ell(...U(14, -36.5), 6.8, 6.3), R, { bias: 0.1 });
  if (L.head === 'rock') for (const [x, y, a, b] of L.moss ? [[12.6, -41, 6, 3], [-13, -40.6, 5.4, 2.8], [-2, -42.6, 5, 2.4], [-6, -24, 3.4, 2], [8, -20, 3, 1.8]] : [[12.6, -41, 4.6, 2.2], [-13, -40.6, 3.6, 1.8], [-3, -41.6, 3, 1.4]]) { const c = U(x, y); g.put(g.ell(c[0], c[1], a, b), L.cap || MOSS, { cast: false, hi: 2 }); }      // moss on its shoulders (or snow: L.cap)
  if (L.spikes) for (const [x, y, w, h, t] of [[13.6, -42, 2, 7.5, 2.4], [9.4, -43, 1.5, 5, 0.6], [-13, -41.6, 1.9, 6.6, -2.2], [-9.2, -42.6, 1.4, 4.4, -0.6]]) { const a = U(x - w, y), b = U(x + w, y), c = U(x + t, y - h); g.put(g.poly([a, b, c], 0.4), L.spikes, { cast: false }); }      // spikes of ice on its shoulders
  // the head, which some have bigger: drawn with a pen of its own
  const whole = g, hat = U(2, -45 - (L.headUp || 0) + cr * 7), hx = 0, hy = 0; g = pen(whole.f, whole.X(hat[0]), whole.Y(hat[1]), whole.k * (L.headK || 1));
  if (L.head === 'horned' || L.head === 'bull') for (const s of [-1, 1]) g.put(g.chain(L.head === 'bull' ? [[hx + s * 5, hy - 2.6, 2], [hx + s * 10, hy - 4.6, 1.5], [hx + s * 11.6, hy - 10.4, 0.4]] : [[hx + s * 4, hy - 3.4, 1.8], [hx + s * 7.8, hy - 7, 1.25], [hx + s * 7, hy - 12, 0.4]]), L.head === 'bull' ? IVORY : R, { cast: false, bias: L.head === 'bull' ? 0 : 0.2 });
  if (L.head === 'horned') for (const s of [-1, 1]) g.put(g.poly([[hx + s * 4.6, hy - 1], [hx + s * 9.6, hy - 3.6], [hx + s * 5.6, hy + 2.4]], 0.8), R, { cast: false, bias: -0.1 });      // pointed ears
  if (L.head === 'bull') for (const s of [-1, 1]) g.put(g.ell(hx + s * 6.8, hy + 0.2, 2.6, 1.6, s * 0.4), R, { cast: false, bias: -0.1 });
  if (L.head === 'helm' && L.plume !== false) g.put(g.chain([[hx, hy - 6.6, 1.7], [hx - 3.4, hy - 11.4, 2.4], [hx - 8.4, hy - 9.6, 1.8], [hx - 11.6, hy - 4.6, 0.6]]), GOLD, { cast: false });      // a plume
  const head = g.ell(hx, hy, L.head === 'helm' ? 7.1 : L.head === 'dome' ? 7.8 : 6.6, L.head === 'helm' ? 7.3 : L.head === 'dome' ? 5.6 : 5.9);
  if (L.head === 'dome') { g.line(hx - 1, hy - 5, hx - 3, hy - 10.6, R, 1, 0.45); g.spot(hx - 3, hy - 11, EYE, dim ? 0 : 2, 1); }      // an aerial with a light on it
  if (L.spikes) for (const [x, w, h] of [[-3.6, 1.5, 4.6], [0.6, 1.8, 7], [4.4, 1.4, 4.2]]) g.put(g.poly([[hx + x - w, hy - 4], [hx + x + w, hy - 4], [hx + x + 0.3, hy - 4 - h]], 0.4), L.spikes, { cast: false });      // a crown of ice
  g.put(head, R, { bias: 0.05 });
  if (L.head === 'helm') {
    g.put(both(head, g.poly([[hx - 8, hy + 4.6], [hx + 8, hy + 4.6], [hx + 8, hy + 8], [hx - 8, hy + 8]], 0)), GOLD, { cast: false, same: true, round: 0.5 });
    g.put(both(head, g.poly([[hx + 0.8, hy - 8], [hx + 3, hy - 8], [hx + 3, hy + 5], [hx + 0.8, hy + 5]], 0)), GOLD, { cast: false, same: true, round: 0.5 });
    g.put(both(head, g.poly([[hx - 4.6, hy - 1.3], [hx + 8, hy - 1.3], [hx + 8, hy + 1.7], [hx - 4.6, hy + 1.7]], 0)), EYE_DARK, { flat: 0, cast: false, same: true });
    for (const dx of [-1.6, 4.6]) g.put(g.ell(hx + dx, hy + 0.2, 1.5, 1), EYE, { flat: dim ? 0 : 1, cast: false }), dim || g.spot(hx + dx, hy + 0.2, EYE, 2, 0.4);
  } else if (L.head === 'dome') {                           // a round steel head with one long lit slit
    g.put(both(head, g.poly([[hx - 9, hy - 2.4], [hx + 9, hy - 2.4], [hx + 9, hy + 2.2], [hx - 9, hy + 2.2]], 0)), EYE_DARK, { flat: 0, cast: false, same: true });
    g.put(both(head, g.poly([[hx - 3.4, hy - 1.1], [hx + 9, hy - 1.1], [hx + 9, hy + 1], [hx - 3.4, hy + 1]], 0)), EYE, { flat: dim ? 0 : 1, cast: false, same: true }); if (!dim) g.spot(hx + 3.6, hy - 0.1, EYE, 2, 0.7);
    g.put(both(head, g.poly([[hx - 9, hy + 3.6], [hx + 9, hy + 3.6], [hx + 9, hy + 4.6], [hx - 9, hy + 4.6]], 0)), GOLD, { cast: false, same: true, round: 0.5 });
  } else {
    g.put(both(head, g.ell(hx + 0.6, hy - 3.4, 7, 2.6)), R, { cast: false, same: true, hi: 2, bias: -0.1 });                // a heavy brow
    for (const dx of [-1.9, 3.3]) { g.put(g.ell(hx + dx, hy + 0.6, 2.1, 1.6), EYE, { flat: dim ? 0 : 1, cast: false }); if (!dim) g.spot(hx + dx + 0.3, hy + 0.4, EYE, 2, 0.6); }
    if (L.head === 'bull') {
      g.put(g.ell(hx + 3.4, hy + 4, 5.4, 3.5), ramp(['#7a5238', '#c89a70', '#f4dcb4']), {}); for (const dx of [2, 5.6]) g.spot(hx + dx, hy + 3.4, EYE_DARK, 0, 0.6); for (const dx of [-3.4, 1.6]) g.line(hx + dx, hy - 2.6 + (dx > 0 ? -0.8 : 0), hx + dx + 3.4, hy - 1.6 + (dx > 0 ? 0.8 : -0.2), EYE_DARK, 0, 0.36);
      g.put(cut(g.ell(hx + 3.6, hy + 7, 1.9, 1.9), g.ell(hx + 3.6, hy + 6.8, 0.9, 0.9)), GOLD, { cast: false, hi: 3 });      // a ring through its nose
    } else if (L.head === 'horned') { g.put(g.ell(hx + 0.8, hy + 3.6, 3, 1.1), EYE_DARK, { flat: 0, cast: false }); for (const dx of [-0.8, 2.4]) g.put(g.poly([[hx + dx - 0.7, hy + 2.9], [hx + dx + 0.7, hy + 2.9], [hx + dx, hy + 5]], 0), TOOTH, { flat: 2, cast: false }); }
    else g.line(hx - 2, hy + 3.5, hx + 4.4, hy + 3.5, R, 0, 0.42);
  }
  if (L.crown) crown(g, hx, hy - 5.2, 8.4, glowing(VIOLET));
  g = whole;
  if (L.armour || L.bands) { const sh = g.ell(...U(14, -36.5), 6.8, 6.3), c = U(14, -36.5); g.put(both(sh, cut(g.ell(c[0], c[1] + 3.6, 8, 5), g.ell(c[0], c[1] + 2, 8, 5))), GOLD, { cast: false, same: true, round: 0.5 }); }
}
function titans() {
  const swing = (s) => ({ step: s, swing: Math.sin(s * TAU) * 3, bob: s % 0.5 ? 0.8 : 0 });
  const poses = (w) => [{}, { bob: 0.7 }, { crouch: 1, near: [[16.5, -27], [15.5, -15.4]], far: [[-16.5, -27], [-15.5, -15.4]], wa: -0.12 }, swing(0), swing(0.25), swing(0.5), swing(0.75),
    { lean: -3, near: [[19.5, -42], [12.5, -49]], far: [[-15, -25], [-10.5, -15]], wa: -2.55, spread: 1 }, { lean: 6, bob: 2, near: w ? [[20.5, -30], [23, -21]] : [[21, -25], [25, -7.6]], far: [[-17, -28], [-19, -17]], wa: 1.02 }];
  const anims = { idle: A([0, 0, 1, 1], 3), rise: A([2]), walk: A([3, 4, 5, 6], 5), windup: A([7]), recover: A([8]) };
  const make = (id, w, h, ox, oy, k) => sheet(id, w, h, ox, oy, k, poses(!!LOOKS[id].weapon), (g, p) => titan(g, p, LOOKS[id]), anims);
  make('golem', 64, 60, 30, 58, 1);
  LOOKS.mossback = MOSSY; make('mossback', 64, 60, 30, 58, 1);
  LOOKS.clayman = CLAY; LOOKS.hailman = HAIL; make('clayman', 64, 60, 30, 58, 1); make('hailman', 64, 60, 30, 58, 1);
  LOOKS.drone = S_DRONE; LOOKS.bossWarden = S_WARDEN; make('drone', 64, 60, 30, 58, 1); make('bossWarden', 158, 184, 68, 180, 2.1);
  make('bossGolem', 128, 118, 60, 115, 1.95);
  make('bossGargoyle', 140, 120, 68, 116, 1.95);
  make('bossMinotaur', 156, 160, 66, 156, 2.1);
  make('bossGarnet', 158, 184, 68, 180, 2.1);
}

// ═════════ area four, the Tangled Wood: wolves, owls, toadstools, mossbacks, and the stag ═════════
const WOLF = { R: ramp(['#1c2230', '#3a4658', '#647488', '#98a8b8', '#d8e4ee']), belly: ramp(['#7a8898', '#b8c6d2', '#eef4f8']), eye: glowing(['#b89010', '#ffd030', '#fff4a0'], 0.9) };
const STAG = { R: ramp(['#2a1c14', '#5a3c24', '#8e623a', '#c08e58', '#ecc890']), belly: ramp(['#8a7458', '#cdb894', '#f6ecd4']), eye: glowing(['#1a9a70', '#40e8a8', '#c0ffe4'], 1), stag: true };
const LEAF = ramp(['#1c4a2c', '#2e7a3e', '#52ac52', '#8cd870', '#d0f4a0']), ANTLER = ramp(['#6a5a48', '#a89878', '#dcd0b0', '#fffbe8']);
function beast(g, p, L) {
  const R = L.R, big = !!L.stag, low = p.low || 0, cr = p.crouch || 0, bob = (p.bob || 0) + cr * 1.6, run = p.run, hi = big ? 5.5 : 0;      // a stag stands taller on its legs
  const leg = (hx, hind, far, ph) => {
    const top = -8.4 - hi + bob, o = { cast: false, bias: far ? -0.35 : 0, hi: far ? 2 : 4 }; let fx, lift = 0;
    if (run != null) { const s = Math.cos(run * TAU); fx = hx + (hind ? -1 : 1) * (2.2 + s * 3.6) + (hind ? 1.5 : 0); lift = (1 - s) * 1.1 + (far ? 0.5 : 0); }
    else if (p.step != null) { fx = hx + Math.sin((p.step + ph) * TAU) * 2.6; lift = Math.max(0, Math.cos((p.step + ph) * TAU)) * 1.6; }
    else fx = hx + (hind ? -0.6 : 0.6);
    const kx = lerp(hx, fx, 0.5) + (hind ? -1.5 : 1.1), ky = lerp(top, -lift, 0.52);
    g.put(g.limb(hx, top, kx, ky, hind ? 2.3 : 1.9, 1.35), R, o); g.put(g.limb(kx, ky, fx, -1.2 - lift, 1.35, 1.05), R, o);
    g.put(g.ell(fx + 0.8, -0.9 - lift, 1.9, 1.05), big ? ANTLER : R, { ...o, hi: far ? 1 : 3 });
  };
  leg(-5, true, true, 0.5); leg(6.4, false, true, 0);
  const by = -10.2 - hi + bob, body = g.chain(big ? [[-7, by + 0.4, 4.3], [-1, by, 4.5], [5, by - 0.6 + cr * 0.6, 5.3]] : [[-7, by + 0.6, 3.5], [-1, by + 0.2, 3.9], [5, by - 0.2 + cr * 0.6, 4.3]]);
  if (big) g.put(g.chain([[-10, by - 0.6, 1.5], [-12.4, by + 1.6, 1.1]]), L.belly, { cast: false });
  else g.put(g.chain([[-9.6, by - 0.4, 1.7], [-13.6, by + 1.6 - (run != null ? 2.6 : 0), 1.9], [-16.2, by + 3.6 - (run != null ? 5 : 0), 0.7]]), R, { cast: false, bias: 0.1 });      // a brush of a tail
  g.put(body, R, {});
  g.put(both(g.chain([[-6, by + 2.8, 2], [0, by + 2.9, 2.3], [5, by + 2.4, 2.4]]), body), L.belly, { cast: false, same: true, hi: 1 });
  if (big) for (const [x, y, a, b] of [[-5.5, by - 2.6, 3.2, 1.3], [0.5, by - 3.1, 3.4, 1.4], [5.4, by - 3.3, 2.6, 1.3]]) g.put(g.ell(x, y, a, b), LEAF, { cast: false, hi: 3 });      // moss and leaves along its back
  // the neck and the head
  const nk = big ? [[5.6, by - 1.6, 4.2], [8.2, by - 7 + low * 5, 3.3], [10, by - 11.4 + low * 9.6, 2.6]] : [[6.4, by - 1, 3.4], [9.2, by - 2.6 + low * 2.4, 3]], H = big ? [11.4, by - 12.6 + low * 10.6] : [10.8, by - 3.2 + low * 3 + cr * 0.8];
  g.put(g.chain(nk), R, { cast: false });
  if (big) { g.put(g.chain([[6.6, by + 1.2, 3.4], [9.2, by - 4.4 + low * 4.6, 2.3]]), L.belly, { cast: false, hi: 2 }); for (const [x, y] of [[5.4, by + 4.2], [7.2, by + 4.8], [9, by + 3.6]]) g.put(g.poly([[x - 1, y - 1.4], [x + 1, y - 1.4], [x + 0.2, y + 1.4]], 0.4), L.belly, { cast: false, hi: 2 }); }      // a pale ruff down the chest
  const [hx, hy] = H;
  for (const s of [0, 1]) g.put(g.poly(big ? [[hx - 2.8 - s * 1.2, hy - 1.6], [hx - 5.8 - s, hy - 3.6], [hx - 2.4 - s, hy - 3.2]] : [[hx - 2.4 + s * 1.9, hy - 2], [hx - 2.1 + s * 1.9, hy - 6], [hx + 0.2 + s * 1.9, hy - 2.7]], 0.6), R, { cast: false, bias: s ? 0.1 : -0.2 });      // ears
  if (big) for (const s of [0, 1]) {                                                            // antlers, with a green glow at every tip
    const bx = hx - 1.6 + s * 2, o = { cast: false, bias: s ? 0 : -0.2 }, tine = (x0, y0, x1, y1, r) => { g.put(g.limb(x0, y0, x1, y1, r, 0.35), ANTLER, o); g.spot(x1, y1, L.eye, 1, 0.55); };
    g.put(g.chain([[bx, hy - 2.4, 1.3], [bx - 2.6, hy - 8, 1.15], [bx - 1.8, hy - 14, 1], [bx + 1.6, hy - 19, 0.7]]), ANTLER, o);
    tine(bx - 2.6, hy - 8, bx - 7, hy - 11, 0.85); tine(bx - 2.2, hy - 12, bx - 6.4, hy - 17, 0.8); tine(bx - 1.8, hy - 14, bx + 3.4, hy - 13.4, 0.8); tine(bx + 1.6, hy - 19, bx + 2, hy - 22.4, 0.6); tine(bx - 1.6, hy - 5.4, bx + 3.4, hy - 7.4, 0.8); tine(bx - 0.4, hy - 16.6, bx - 3.6, hy - 21, 0.65);
  }
  const snout = big ? [hx + 4.6, hy + 1.5] : [hx + 4.4, hy + 1.1];
  g.put(any(g.ell(hx, hy, big ? 3.3 : 3.6, big ? 2.9 : 3.2), g.limb(hx + 1, hy + 0.6, snout[0], snout[1], big ? 2.1 : 2, big ? 1.5 : 1.3)), R, {});
  g.spot(snout[0] + 0.9, snout[1] - 0.3, EYE_DARK, 0, 0.75);
  if (p.snarl) { g.put(g.limb(hx + 1.4, hy + 2, snout[0] + 0.2, snout[1] + 1.5, 0.75), EYE_DARK, { flat: 0, cast: false }); for (const d of [0.25, 0.7]) { const q = lp([hx + 1.4, hy + 1.5], [snout[0], snout[1] + 1], d); g.put(g.poly([[q[0] - 0.45, q[1]], [q[0] + 0.45, q[1]], [q[0], q[1] + 1.5]], 0), TOOTH, { flat: 2, cast: false }); } }
  else g.line(hx + 1.8, hy + 2.2, snout[0], snout[1] + 1.3, R, 0, 0.32);
  g.put(g.ell(hx + 0.9, hy - 0.8, big ? 1.15 : 1.05, big ? 1.15 : 0.85), L.eye, { flat: 1, cast: false }); g.spot(hx + 0.7, hy - 1.1, L.eye, 2, 0.32);
  if (!big || p.snarl) g.line(hx - 0.6, hy - 2.3, hx + 2.4, hy - 1.5, R, 0, 0.34);              // a hard brow
  leg(-7.4, true, false, 0); leg(4.2, false, false, 0.5);
}
function beasts() {
  const poses = [{}, { bob: 0.5 }, { step: 0 }, { step: 0.25, bob: 0.4 }, { step: 0.5 }, { step: 0.75, bob: 0.4 }, { run: 0, low: 0.6, snarl: 1 }, { run: 0.5, low: 0.6, snarl: 1, bob: 0.8 }, { crouch: 1, low: 0.9, snarl: 1 }];
  const anims = { idle: A([0, 0, 1, 1], 3), walk: A([2, 3, 4, 5], 9), charge: A([6, 7], 12), windup: A([8]) };
  sheet('wolf', 46, 28, 24, 26, 1, poses, (g, p) => beast(g, p, WOLF), anims);
  sheet('bossStag', 148, 150, 70, 146, 2.9, poses, (g, p) => beast(g, p, STAG), { ...anims, walk: A([2, 3, 4, 5], 7) });
}
// An owl: asleep upright on its perch, or on the wing.
const OWL = ramp(['#2a1e16', '#5a4430', '#8e7250', '#c4a678', '#f0dcb4']), OWL_FACE = ramp(['#b89e78', '#e8d8b4', '#fffaea']), OWL_EYE = glowing(['#c87a10', '#ffb820', '#fff0a0'], 0.9);
function owl(g, p, L = {}) {
  const O_ = L.R || OWL, F_ = L.face || OWL_FACE, EY_ = L.eye || OWL_EYE;
  const fl = p.flap, y0 = p.bob || 0;
  if (fl != null) for (const s of [-1, 1]) {                                                    // wings: a broad arm and three flight feathers
    const a = lerp(-0.75, 0.55, fl), c = Math.cos(a), q = Math.sin(a), sx = s * 3.4, sy = -1.6 + y0, wing = (d, off, r0, r1, o) => g.put(g.limb(sx, sy + off, sx + s * c * d, sy + off + q * d, r0, r1), O_, { cast: false, ...o });
    wing(9.4, 0, 2.6, 1.5, {}); for (let i = 0; i < 4; i++) { const d = 4 + i * 2.2; g.put(g.limb(sx + s * c * d, sy + q * d, sx + s * (c * d + 0.9), sy + q * d + 3.6 - i * 0.3, 1.25, 0.5), O_, { cast: false, bias: -0.15, shade: (u) => (u > 0.75 ? 2 : 0) }); }
  }
  g.put(g.ell(0, 1.6 + y0, 4.3, 5), O_, { shade: (u, v) => (v > -0.2 && Math.abs(((v + 1) * 3) % 1 - 0.5) < 0.16 && Math.abs(u) < 0.7 ? -1 : 0) });
  g.put(g.ell(0, 2.6 + y0, 2.7, 3.5), F_, { cast: false, hi: 1, shade: (u, v) => (Math.abs(((v + 1) * 2.6) % 1 - 0.5) < 0.18 ? -1 : 0) });      // a barred breast
  if (fl == null) for (const s of [-1, 1]) g.put(g.ell(s * 3.6, 2.2 + y0, 1.7, 4.2, s * 0.12), O_, { cast: false, bias: -0.15 });      // wings folded
  for (const s of [-1, 1]) { g.put(g.limb(s * 1.3, 6.2 + y0, s * 1.5, 7.4 + y0, 0.6), ANTLER, { cast: false, flat: 1 }); }
  if (L.bald) g.put(g.ell(0, -0.4 + y0, 4.4, 1.7), WHITE, { cast: false, hi: 2 });                // a ruff of white feathers
  if (!L.bald) for (const s of [-1, 1]) g.put(g.poly([[s * 1.6, -6.6 + y0], [s * 4.3, -9.6 + y0], [s * 4.2, -5 + y0]], 0.6), O_, { cast: false, bias: -0.1 });      // ear tufts
  g.put(g.ell(0, -3.6 + y0, 4.7, 4.1), O_, { cast: [0, 1.4] });
  for (const s of [-1, 1]) {
    g.put(g.ell(s * 2.05, -3.4 + y0, 2.15, 2.25), F_, { cast: false, hi: 2 });
    if (fl == null) g.line(s * 2.05 - 1.2, -3.2 + y0, s * 2.05 + 1.2, -3.2 + y0, EYE_DARK, 0, 0.36);
    else { g.put(g.ell(s * 2.05, -3.4 + y0, 1.5, 1.5), EY_, { flat: 1, cast: false }); g.put(g.ell(s * 2.05, -3.4 + y0, 0.75, 0.75), EYE_DARK, { flat: 0, cast: false, same: true }); g.spot(s * 2.05 - 0.5, -4 + y0, GLINT, 0, 0.3); g.line(s * 0.6, -5.4 + y0, s * 3.4, -5.9 + y0, O_, 0, 0.36); }
  }
  g.put(g.poly([[-0.8, -2.6 + y0], [0.8, -2.6 + y0], [0, -0.6 + y0]], 0.3), GOLD, { cast: false, hi: 3 });
}
function owls() {
  sheet('owl', 40, 30, 20, 15, 1, [{}, { flap: 0, bob: 0.8 }, { flap: 0.33, bob: 0.3 }, { flap: 0.66, bob: -0.4 }, { flap: 1, bob: -0.8 }, { flap: 0.5 }], owl, { hang: A([0]), fly: A([1, 2, 3, 4, 5, 2], 13) });
}
const TOADSTOOL = { cap: ramp(['#5a1010', '#a01c1c', '#d83a2a', '#ff7a50', '#ffd0b0']), stalk: ramp(['#6a5a48', '#b0a088', '#e8dcc4', '#fffaec']), dots: ramp(['#c8c0b0', '#f0ece0', '#ffffff']) };
const MOSSY = { R: ramp(['#1e2a24', '#3a4e40', '#62786a', '#94a898', '#ccdcc8']), eye: ['#b87a10', '#ffb830', '#fff0b0'], head: 'rock', rune: false, moss: 2 };

// ═════════ area four, the Wave Rock Desert: scorpions, cobras, vultures, clay guardians, and the Scorpion Queen ═════════
const SCORP = { R: ramp(['#1e0806', '#4a140c', '#7e2a14', '#b85424', '#f09c58'], { spec: '#fff4d0', gloss: 0.96 }), dark: ramp(['#240c06', '#4e1c0c', '#7a3414', '#a85a24']), sting: glowing(['#a01860', '#ff4a9a', '#ffd0e8'], 1), eye: glowing(['#b89010', '#ffd030', '#fff4a0'], 0.9) };
const QUEEN = { R: ramp(['#1a1030', '#3a2462', '#6a44a0', '#a478d8', '#e0c4ff'], { spec: '#ffffff', gloss: 0.955 }), dark: ramp(['#100a20', '#241840', '#422c6a', '#6a4a9a']), sting: glowing(['#b87a10', '#ffc030', '#fff4b0'], 1), eye: glowing(['#c02040', '#ff5070', '#ffd0d8'], 1), queen: true };
function scorpion(g, p, L = SCORP) {
  const R = L.R, bob = p.bob || 0, cr = p.crouch || 0, strike = p.snarl ? 1 : 0, by = -4.8 + bob + cr * 0.9, ph = p.step != null ? p.step : p.run != null ? p.run : null, fast = p.run != null ? 1.5 : 1;
  const leg = (hx, k, far) => {
    const t = ph == null ? null : (ph + k * 0.25 + (far ? 0.5 : 0)) * TAU, s = t == null ? 0 : Math.sin(t), lift = t == null ? 0 : Math.max(0, Math.cos(t)) * 1.3, fx = hx + (k - 1.5) * 1.5 + s * 1.5 * fast, kx = (hx + fx) / 2 + (k - 1.5) * 0.9, ky = far ? by - 3.6 : by + 0.4, M = far ? L.dark : R, o = { cast: false, bias: far ? -0.3 : 0 };
    g.put(g.limb(hx, far ? by : by + 1.6, kx, ky, 0.9, 0.75), M, o); g.put(g.limb(kx, ky, fx, -0.5 - lift, 0.75, 0.36), M, o);
  };
  const claw = (far) => {                                                                    // an arm of two joints and a pincer that opens
    const M = far ? L.dark : R, o = { cast: false, bias: far ? -0.3 : 0 }, up = far ? -2.4 : 0, open = 0.5 + strike * 1.3 + cr * 0.6, ex = 10.4 + (far ? -0.6 : 0), ey = by - 2.4 + up - strike * 2.2 - cr, cx = ex + 3.4 + strike * 1.6, cy = ey - 0.8 - strike;
    g.put(g.limb(6.4, by + 0.4 + up * 0.3, ex, ey, 1.15, 0.95), M, o); g.put(g.limb(ex, ey, cx - 1, cy, 0.95, 1.2), M, o);
    g.put(g.ell(cx, cy, 2.9, 2.3), M, { ...o, hi: far ? 2 : 4 });
    g.put(g.limb(cx + 1.4, cy - 1.3, cx + 6, cy - 1.2 - open, 1.25, 0.4), M, o); g.put(g.limb(cx + 1.4, cy + 1.3, cx + 5.6, cy + 0.9 + open * 0.6, 1.1, 0.4), M, o);
  };
  for (let k = 0; k < 4; k++) leg(-5.4 + k * 2.7, k, true);
  claw(true);
  // the tail: beads arching up from the back and over, with a sting that glows
  const curl = strike ? 0.6 : cr ? -0.3 : Math.sin((ph || 0) * TAU) * 0.06, T = [[-8.2, by - 1, 2.2], [-11.6, by - 4, 2.0], [-12.8, by - 8.2, 1.85], [-11 + curl * 6, by - 12.2 + curl, 1.7], [-7.2 + curl * 11, by - 14 + curl * 5, 1.55]];
  T.forEach(([x, y, rr], i) => g.put(g.ell(x, y, rr * 1.18, rr), R, { cast: false, hi: 3, bias: i % 2 ? -0.08 : 0 }));
  const [lx, ly] = T[4], tx = lx + 3.6 + curl * 2, ty = ly + 3.4 + curl * 2.4;
  g.put(g.ell(lx + 1.3, ly + 0.9, 1.6, 1.35), L.sting, { cast: false }); g.put(g.limb(lx + 1.8, ly + 1.4, tx, ty, 0.95, 0.22), L.sting, { cast: false }); g.spot(tx, ty, L.sting, 2, 0.55);
  if (strike) g.spot(tx + 0.9, ty + 1.3, L.sting, 2, 0.4);
  // the body: plates along the back, a head with eyes in a row
  const body = g.chain([[-7.2, by, 2.7], [-2.4, by - 0.5, 3.3], [2.6, by - 0.2, 3.1]]);
  g.put(body, R, {});
  for (const x of [-6.4, -4, -1.6, 0.8, 3.2]) g.line(x, by - 3.2, x + 0.5, by + 1.6, L.dark, 2, 0.36);
  g.put(both(g.chain([[-7, by + 2.2, 1.5], [-2, by + 2.6, 1.7], [3, by + 2.4, 1.6]]), body), L.dark, { cast: false, same: true });
  g.put(g.ell(6, by + 0.1, 2.9, 2.5), R, { hi: 4 });
  if (L.queen) { crown(g, 5.6, by - 2.6, 5.2, L.sting); for (const x of [-5, -0.4, 4]) g.spot(x, by - 2.2, L.sting, 1, 0.5); }
  for (const [ex, ey, rr] of [[7.6, by - 0.9, 0.62], [6.2, by - 1.5, 0.5], [4.9, by - 1.6, 0.4]]) g.spot(ex, ey, L.eye, 1, rr);
  g.line(7.6, by + 1.4, 8.8, by + 2.2, L.dark, 0, 0.4); g.line(6.6, by + 1.7, 7.4, by + 2.6, L.dark, 0, 0.4);                                // mouth parts
  for (let k = 0; k < 4; k++) leg(-6.6 + k * 2.7, k, false);
  claw(false);
}
function scorpions() {
  const poses = [{}, { bob: 0.5 }, { step: 0 }, { step: 0.25, bob: 0.4 }, { step: 0.5 }, { step: 0.75, bob: 0.4 }, { run: 0, snarl: 1 }, { run: 0.5, snarl: 1, bob: 0.6 }, { crouch: 1 }];
  const anims = { idle: A([0, 0, 1, 1], 3), walk: A([2, 3, 4, 5], 9), charge: A([6, 7], 12), windup: A([8]) };
  sheet('scorpion', 56, 32, 22, 30, 1, poses, scorpion, anims);
  sheet('bossScorpion', 176, 104, 70, 98, 3.1, poses, (g, p) => scorpion(g, p, QUEEN), { ...anims, walk: A([2, 3, 4, 5], 7) });
}
const COBRA = { R: ramp(['#1c2410', '#3a4a1c', '#627a2c', '#94aa48', '#cce088'], { spec: '#fffbe0', gloss: 0.95 }), belly: ramp(['#8a7a50', '#c8b880', '#f4ecc0']), hood: ramp(['#6a4a18', '#b08a38', '#e8c878', '#fff0c0']), mark: ramp(['#5a1010', '#a01c1c', '#d83a2a']), eye: glowing(['#b01830', '#ff4a5a', '#ffd0d0'], 1), venom: glowing(['#3a9a20', '#8aff40', '#e0ffc0'], 1) };
function cobra(g, p, L = COBRA) {
  const R = L.R, sway = (p.sway || 0) * 2, bob = p.bob || 0, puff = p.puff || 0, st = p.step != null ? Math.sin(p.step * TAU) : 0;
  g.put(g.chain([[6.6 + st, -1.3, 1.3], [9.6 + st * 1.6, -1.0 - Math.abs(st) * 0.8, 0.5]]), R, { cast: false });                               // the tip of the tail
  g.put(g.chain([[-6.4 - st * 0.7, -2, 2.1], [-1, -2.5, 2.7], [5.4 + st * 0.7, -2.1, 2.3]]), R, {});                                           // coils on the ground
  for (const x of [-5, -2.4, 0.4, 3.2]) g.line(x, -4.4, x + 0.8, -0.6, L.hood, 2, 0.42);
  const top = g.chain([[-3.8, -5.2, 2.2], [0.6, -5.7, 2.5], [4, -5, 2]]); g.put(top, R, { cast: false }); for (const x of [-3, -0.4, 2.2]) g.line(x, -7.2, x + 0.7, -3.6, L.hood, 2, 0.42);
  const hx = 0.6 + sway + puff * 4.2, hy = -18.4 + bob + puff * 3.6;
  g.put(g.ell(hx - 1.2, hy + 3.6, 6.3 + puff * 0.9, 5.4), L.hood, { cast: false, bias: -0.15, hi: 3 });                                          // the hood, spread
  for (const s of [-1, 1]) g.put(g.ell(hx - 1.2 + s * 3.2, hy + 3.2, 1.3, 1.9), L.mark, { cast: false, flat: 1 });                           // the mark on it
  const neck = g.chain([[0.4, -6.4, 2.4], [-2.2 + sway * 0.4, -10.4, 2.15], [hx - 1.6, hy + 4, 2.2], [hx, hy, 2.4]]);
  g.put(neck, R, {});
  g.put(both(g.chain([[1.6, -6.4, 1.2], [-1 + sway * 0.4, -10.4, 1.1], [hx - 0.4, hy + 4, 1.15], [hx + 1.2, hy + 1.6, 1.1]]), neck), L.belly, { cast: false, same: true, hi: 1 });
  for (const t of [0.25, 0.45, 0.65, 0.85]) { const y = lerp(-6.4, hy + 3, t), x = lerp(1.6, hx + 0.6, t) + Math.sin(t * 3) * -1.6; g.line(x - 0.9, y, x + 0.9, y - 0.2, L.belly, 0, 0.3); }
  g.put(any(g.ell(hx + 0.9, hy, 3, 2.3), g.limb(hx + 1, hy + 0.4, hx + 4.4, hy + 1 + puff * 0.4, 1.8, 1.15)), R, { hi: 4 });
  g.put(g.ell(hx + 1.7, hy - 0.6, 0.9, 0.9), L.eye, { flat: 1, cast: false }); g.spot(hx + 1.5, hy - 0.9, L.eye, 2, 0.3); g.line(hx + 0.4, hy - 1.9, hx + 2.9, hy - 1.3, R, 0, 0.36);
  if (puff) {
    g.put(g.poly([[hx + 1.4, hy + 1.3], [hx + 5.2, hy + 1.3 + puff * 0.6], [hx + 2.4, hy + 2.9 + puff]], 0.3), EYE_DARK, { flat: 0, cast: false });
    for (const fx of [3.2, 4.3]) g.line(hx + fx, hy + 1.4, hx + fx + 0.1, hy + 2.7, TOOTH, 2, 0.36);
    g.spot(hx + 6.4 + puff * 2.4, hy + 2 + puff, L.venom, 1, 0.5 + puff * 0.4); if (puff > 0.8) { g.spot(hx + 10, hy + 3.4, L.venom, 2, 0.5); g.spot(hx + 8, hy + 4.4, L.venom, 1, 0.36); }
  } else { g.line(hx + 4.8, hy + 1.5, hx + 6.8, hy + 1.9 + bob, PINK, 1, 0.3); g.line(hx + 6.8, hy + 1.9 + bob, hx + 7.6, hy + 1.3 + bob, PINK, 1, 0.26); g.line(hx + 6.8, hy + 1.9 + bob, hx + 7.6, hy + 2.6 + bob, PINK, 1, 0.26); }
}
function cobras() {
  const poses = [{}, { bob: 0.5, sway: 0.3 }, { step: 0, sway: -0.5 }, { step: 0.25, bob: 0.5 }, { step: 0.5, sway: 0.5 }, { step: 0.75, bob: 0.5 }, { puff: 0.4 }, { puff: 1 }];
  sheet('cobra', 36, 36, 14, 34, 1, poses, cobra, { idle: A([0, 0, 1, 1], 3), walk: A([2, 3, 4, 5], 6), puff: A([6, 7, 7, 7], 8) });
}
const VULTURE = { R: ramp(['#14101c', '#2c2436', '#4a3e54', '#6e607a', '#a090a8']), face: ramp(['#a03a3a', '#d86a5a', '#ffb0a0']), eye: glowing(['#b89010', '#ffe040', '#ffffd0'], 1), bald: true };
const CLAY = { R: ramp(['#4a1e10', '#8a3c1e', '#c0623a', '#e89464', '#ffd0a8']), eye: ['#10a098', '#40f0e0', '#d0fffa'], head: 'helm', rune: true, bands: true };
// A vulture: long broad wings with spread tips, a white ruff, and a bald pink head on a bent neck with a hooked beak
function vulture(g, p, L = VULTURE) {
  const R = L.R, fl = p.flap, y0 = p.bob || 0;
  if (fl != null) for (const s of [-1, 1]) {
    const a = lerp(-0.7, 0.5, fl), c = Math.cos(a), q = Math.sin(a), sx = s * 3, sy = -1 + y0;
    g.put(g.limb(sx, sy, sx + s * c * 13, sy + q * 13, 3, 1.8), R, { cast: false });
    for (let i = 0; i < 5; i++) { const d = 4.5 + i * 2.2; g.put(g.limb(sx + s * c * d, sy + q * d, sx + s * (c * d + 1.2), sy + q * d + 4.4 - i * 0.3, 1.4, 0.5), R, { cast: false, bias: -0.2, shade: (u) => (u > 0.75 ? 2 : 0) }); }
    for (let i = 0; i < 3; i++) { const t = (i - 1) * 0.3; g.put(g.limb(sx + s * c * 12, sy + q * 12, sx + s * (c * 12 + Math.cos(a + t) * 4.4), sy + q * 12 + Math.sin(a + t) * 4.4 + 0.6, 0.8, 0.35), R, { cast: false, bias: -0.1 }); }
  }
  g.put(g.ell(0, 2 + y0, 4.2, 5), R, {});
  if (fl == null) for (const s of [-1, 1]) g.put(g.ell(s * 3.6, 2.6 + y0, 2, 4.6, s * 0.12), R, { cast: false, bias: -0.2 });      // wings folded
  for (const s of [-1, 1]) g.put(g.limb(s * 1.4, 6.4 + y0, s * 1.7, 7.6 + y0, 0.6), ANTLER, { cast: false, flat: 1 });
  g.put(g.ell(0.4, -2.2 + y0, 4.2, 2), WHITE, { cast: false, hi: 2 });                             // a ruff of white feathers
  g.put(g.chain([[0.6, -2.6 + y0, 1.5], [1.8, -5.4 + y0, 1.3], [3.6, -6.8 + y0, 1.2]]), L.face, { cast: false });
  g.put(g.ell(4.4, -7.2 + y0, 2.5, 2.2), L.face, { cast: false, hi: 2 });
  g.put(g.chain([[6.2, -7 + y0, 1.1], [7.8, -6.4 + y0, 0.8], [8, -5 + y0, 0.4]]), GOLD, { cast: false });
  if (fl == null) g.line(3.6, -7.4 + y0, 5.4, -7.2 + y0, EYE_DARK, 0, 0.36); else { g.put(g.ell(4.8, -7.6 + y0, 0.95, 0.95), L.eye, { flat: 1, cast: false }); g.spot(5, -7.6 + y0, EYE_DARK, 0, 0.4); }
}
function desertFolk() {
  sheet('vulture', 56, 36, 28, 18, 1, [{}, { flap: 0, bob: 0.8 }, { flap: 0.33, bob: 0.3 }, { flap: 0.66, bob: -0.4 }, { flap: 1, bob: -0.8 }, { flap: 0.5 }], vulture, { hang: A([0]), fly: A([1, 2, 3, 4, 5, 2], 11) });
}

// ═════════ area four, the Cloud Fields: cloud sprites, sky rays, sparks, hail giants, and the Thunder Roc ═════════
const CLOUDY = { R: ramp(['#4a5c94', '#8ea6d8', '#c8dcf8', '#f0f7ff', '#ffffff']), dark: ramp(['#1c2244', '#343c6a', '#565e90', '#8088b4', '#b0b8d8']), cheek: ramp(['#ff8aa8', '#ffb8c8']), bolt: glowing(['#c8a010', '#ffe84a', '#ffffe0'], 1) };
function puffling(g, p, L = CLOUDY) {
  const angry = p.snarl ? 1 : 0, R = angry ? L.dark : L.R, bob = p.bob || 0, cr = p.crouch || 0, ph = p.step != null ? p.step : p.run != null ? p.run : null, hop = ph == null ? 0 : Math.abs(Math.sin(ph * TAU)) * (p.run != null ? 2.6 : 1.5);
  const y = -7.4 + bob - hop + cr * 1.6, sq = 1 + cr * 0.18;
  for (const s of [-1, 1]) g.put(g.ell(s * 3 + (ph == null ? 0 : Math.sin(ph * TAU + (s > 0 ? 0 : Math.PI)) * 1.4), -1.2 - hop * 0.3, 1.9, 1.3), R, { cast: false, bias: -0.2 });      // feet
  const body = any(g.ell(0, y, 7.2 * sq, 5.4 / sq), g.ell(-5.4, y + 1.6, 3.6, 3.2), g.ell(5.6, y + 1.4, 3.4, 3), g.ell(-2.8, y - 4.2, 3.6, 3.2), g.ell(2.6, y - 4.8, 4, 3.4), g.ell(6.2, y - 1.8, 2.6, 2.4));
  g.put(body, R, { hi: 4, round: 0.8 });
  g.put(both(body, g.ell(0, y + 5, 9, 2.6)), R, { cast: false, same: true, bias: -0.35 });       // the shaded belly
  for (const ex of [0.6, 4.6]) { g.put(g.ell(ex, y - 0.4, 1.05, angry ? 1.2 : 1.6), EYE_DARK, { flat: 0, cast: false }); g.spot(ex - 0.3, y - 1, WHITE, 2, 0.34); if (angry) g.line(ex - 1.5, y - 2.6 + (ex > 2 ? 0.9 : 0), ex + 1.5, y - 1.7 - (ex > 2 ? 0.9 : 0), EYE_DARK, 0, 0.42); }
  if (!angry) for (const ex of [-1.4, 6.2]) g.put(g.ell(ex, y + 1.6, 1.1, 0.7), L.cheek, { flat: 1, cast: false });
  g.put(g.ell(2.7, y + 2.2, angry ? 1.5 : 0.8, angry ? 1 : 0.5), EYE_DARK, { flat: 0, cast: false });
  if (angry) { const bx = -1, by = y + 5; g.put(g.poly([[bx, by], [bx + 2.2, by], [bx + 0.8, by + 2.6], [bx + 2.6, by + 2.6], [bx - 0.6, by + 6.6], [bx + 0.2, by + 3.6], [bx - 1.4, by + 3.6]], 0.2), L.bolt, { flat: 2, cast: false }); }
  if (cr) for (const s of [-1, 1]) g.spot(s * 8.6, y - 4.4, L.bolt, 2, 0.5);
}
const RAY = { R: ramp(['#141a48', '#2a3a86', '#4a68c4', '#7aa0f0', '#c0dcff'], { spec: '#ffffff', gloss: 0.95 }), belly: ramp(['#a8b8e0', '#e0ecff', '#ffffff']), spot: glowing(['#20a0b8', '#60f0ff', '#e0ffff'], 1), eye: glowing(['#b89010', '#ffe040', '#ffffd0'], 1) };
function skyray(g, p, L = RAY) {
  const fl = p.flap, y0 = p.bob || 0, a = fl == null ? 0.95 : lerp(-0.6, 0.5, fl), c = Math.cos(a), q = Math.sin(a), R = L.R;
  g.put(g.chain([[0, 3 + y0, 1.3], [0.8, 8 + y0, 0.7], [-0.6, 12 + y0, 0.4], [0.6, 14.4 + y0, 0.25]]), R, { cast: false, bias: -0.2 });      // the tail
  for (const s of [-1, 1]) {                                                                      // wings: a broad blade that curls at the tip
    const sx = s * 2.6, sy = y0, mx = sx + s * c * 8, my = sy + q * 8, tx = mx + s * Math.cos(a * 1.7) * 7, ty = my + Math.sin(a * 1.7) * 7;
    g.put(any(g.limb(sx, sy - 0.6, mx, my, 4.2, 2.6), g.limb(mx, my, tx, ty, 2.6, 0.5)), R, { cast: false, hi: 3 });
    g.put(g.limb(sx, sy + 1.2, mx, my + 1.2, 2.2, 1), L.belly, { cast: false, bias: -0.1 });
    for (const t of [0.45, 0.75]) g.spot(lerp(sx, mx, t) + s * 0.6, lerp(sy, my, t) - 1.6, L.spot, 2, 0.6);
  }
  g.put(g.ell(0, y0 - 0.4, 3.9, 5.2), R, { hi: 4 });
  g.put(g.ell(0, y0 + 1.6, 2.4, 3), L.belly, { cast: false, hi: 2 });
  for (const s of [-1, 1]) { g.put(g.limb(s * 1.5, y0 - 4.6, s * 2.3, y0 - 7.4, 0.9, 0.45), R, { cast: false }); if (fl == null) g.line(s * 1.7 - 0.8, y0 - 2.6, s * 1.7 + 0.8, y0 - 2.6, EYE_DARK, 0, 0.36); else { g.put(g.ell(s * 1.7, y0 - 2.6, 0.95, 0.95), L.eye, { flat: 1, cast: false }); g.spot(s * 1.7, y0 - 2.6, EYE_DARK, 0, 0.36); } }
  for (const s of [-1, 0, 1]) g.line(s * 0.9 - 0.3, y0 + 0.8, s * 0.9 + 0.3, y0 + 0.8, R, 1, 0.26);      // gills
}
const SPARK_R = { arc: glowing(['#6a80ff', '#b0c8ff', '#ffffff'], 1), core: glowing(['#ffc020', '#fff080', '#ffffff'], 1), halo: ramp(['#3040a0', '#6880e0', '#a8c0ff', '#e8f0ff'], { glow: 0.8 }), dim: ramp(['#141a40', '#2a3470', '#4a58a0', '#7080c0'], { glow: 0.15 }), dimCore: ramp(['#3a4690', '#5a68b8', '#8090d8'], { glow: 0.2 }) };
function spark(g, p, L = SPARK_R) {
  const t = p.t || 0, dim = !!p.dim, o = { cast: false }, zig = (ang, len, seed) => { const pts = []; for (let k = 0; k <= 4; k++) { const d = 4.5 + (len - 4.5) * k / 4, w = k === 0 || k === 4 ? 0 : (((seed * 7 + k * 13) % 5) - 2) * 0.55; pts.push([Math.cos(ang) * d - Math.sin(ang) * w, Math.sin(ang) * d + Math.cos(ang) * w]); } for (let k = 0; k < 4; k++) g.line(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], L.arc, k < 2 ? 2 : 1, k < 2 ? 0.6 : 0.4); };
  g.put(g.ell(0, 0, dim ? 5.4 : 6.6, dim ? 5.4 : 6.6), dim ? L.dim : L.halo, { ...o, round: 0.9 });
  if (!dim) for (let k = 0; k < 6; k++) zig(t * TAU * 0.25 + k * TAU / 6 + (k % 2) * 0.3, 9 + ((k * 5 + Math.round(t * 4) * 3) % 4), k + Math.round(t * 4));
  g.put(g.ell(0, 0, 4.2 + Math.sin(t * TAU) * 0.3, 4.2 - Math.sin(t * TAU) * 0.3), dim ? L.dimCore : L.core, { ...o, round: 0.85 });
  for (const ex of [-1.5, 1.7]) { if (dim) g.line(ex - 0.8, -0.2, ex + 0.8, -0.2, EYE_DARK, 0, 0.36); else { g.put(g.ell(ex, -0.5, 0.85, 1.25), EYE_DARK, { flat: 0, cast: false }); g.line(ex - 1.2, -2.5 + (ex > 0 ? 0.7 : 0), ex + 1.2, -1.8 - (ex > 0 ? 0.7 : 0), EYE_DARK, 0, 0.36); } }
  if (!dim) g.put(g.ell(0.1, 2, 1.1, 0.6), EYE_DARK, { flat: 0, cast: false });
}
const ROC = { R: ramp(['#0c1230', '#1e2c68', '#3a52a8', '#6888e0', '#b4ccff']), tip: ramp(['#7890c8', '#c8dcff', '#ffffff']), chest: ramp(['#5a6aa8', '#a8b8e8', '#e8f0ff']), bolt: glowing(['#c8a010', '#ffe84a', '#ffffe0'], 1), eye: glowing(['#c8a010', '#fff04a', '#ffffff'], 1), arc: glowing(['#6a80ff', '#b0c8ff', '#ffffff'], 1) };
function roc(g, p, L = ROC) {
  const fl = p.flap, y0 = p.bob || 0, R = L.R;
  for (const [dx, len] of [[-3.4, 12], [0, 15], [3.4, 12], [-1.7, 13.6], [1.7, 13.6]]) { g.put(g.limb(dx * 0.4, 5 + y0, dx * 1.5, 5 + len + y0, 1.7, 1.1), R, { cast: false, bias: -0.15 }); g.put(g.ell(dx * 1.5, 5 + len + y0, 1.3, 1.6), L.bolt, { cast: false, flat: 1 }); }      // tail feathers, tipped with gold
  if (fl != null) for (const s of [-1, 1]) {                                                    // wings: an arm of two parts, and a row of long flight feathers under it
    const a = lerp(-0.8, 0.45, fl), sx = s * 4, sy = -3 + y0, ex = sx + s * Math.cos(a) * 11, ey = sy + Math.sin(a) * 11, a2 = a * 0.55 + 0.1, tx = ex + s * Math.cos(a2) * 11, ty = ey + Math.sin(a2) * 11;
    for (let i = 0; i < 9; i++) { const t = i / 8, bx = t < 0.5 ? lerp(sx, ex, t * 2) : lerp(ex, tx, t * 2 - 1), by = t < 0.5 ? lerp(sy, ey, t * 2) : lerp(ey, ty, t * 2 - 1), len = lerp(9, 6.5, t) + (i % 2), lean = s * lerp(0.6, 3.6, t); g.put(g.limb(bx, by, bx + lean, by + len, 1.7, 0.7), R, { cast: false, bias: -0.2 + (i % 2) * 0.12 }); g.put(g.limb(bx + lean * 0.75, by + len * 0.75, bx + lean, by + len, 1, 0.6), L.tip, { cast: false }); }
    g.put(any(g.limb(sx, sy, ex, ey, 3.2, 2.4), g.limb(ex, ey, tx, ty, 2.4, 1.1)), R, { cast: false, hi: 3 });
    for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, bx = t < 0.5 ? lerp(sx, ex, t * 2) : lerp(ex, tx, t * 2 - 1), by = t < 0.5 ? lerp(sy, ey, t * 2) : lerp(ey, ty, t * 2 - 1); g.put(g.ell(bx, by + 2.4, 1.7, 2.2), L.chest, { cast: false, bias: -0.25 }); }      // pale coverts
    if (fl > 0.4) { let x = tx, y = ty; for (let k = 0; k < 4; k++) { const nx = x + s * (1.2 + (k % 2) * 1.6), ny = y + 2.4 - (k % 2) * 1.2; g.line(x, y, nx, ny, L.arc, 2, 0.5); x = nx; y = ny; } }      // lightning off the wing tips
  }
  for (const s of [-1, 1]) { g.put(g.limb(s * 2.2, 5.4 + y0, s * 2.8, 8.6 + y0, 1.2, 0.8), GOLD, { cast: false }); for (const d of [-1.1, 0, 1.1]) g.line(s * 2.8, 8.6 + y0, s * 2.8 + d, 10.4 + y0, GOLD, 3, 0.4); }      // talons
  g.put(g.ell(0, 0.6 + y0, 5.6, 7), R, { hi: 4 });
  g.put(g.ell(0, 1.8 + y0, 3.6, 5), L.chest, { cast: false, hi: 2, shade: (u, v) => (Math.abs(((v + 1) * 3) % 1 - 0.5) < 0.15 ? -1 : 0) });
  g.put(g.poly([[-0.4, -1.6 + y0], [1.8, -1.6 + y0], [0.5, 1 + y0], [2.2, 1 + y0], [-1, 5.4 + y0], [-0.2, 2.2 + y0], [-1.8, 2.2 + y0]], 0.2), L.bolt, { flat: 2, cast: false });      // the bolt on its breast
  if (fl == null) for (const s of [-1, 1]) g.put(g.ell(s * 5, 1.4 + y0, 2.6, 7, s * 0.14), R, { cast: false, bias: -0.15 });      // wings folded
  const hy = -8.6 + y0;
  for (const [dx, h, lean] of [[-2.2, 5, -2], [0, 7, 0.6], [2.2, 5.4, 2.4]]) g.put(g.poly([[dx - 1, hy - 2.4], [dx + 1, hy - 2.4], [dx + lean * 0.5 + 0.9, hy - 2.4 - h * 0.5], [dx + lean, hy - 2.4 - h]], 0.3), L.bolt, { cast: false, flat: 2 });      // a crest like forked lightning
  g.put(g.ell(0, hy, 4.5, 4), R, { cast: [0, 1.4], hi: 4 });
  for (const s of [-1, 1]) { if (fl == null) g.line(s * 2 - 1.1, hy - 0.4, s * 2 + 1.1, hy - 0.4, EYE_DARK, 0, 0.4); else { g.put(g.ell(s * 2, hy - 0.6, 1.3, 1.1), L.eye, { flat: 2, cast: false }); g.spot(s * 2, hy - 0.6, EYE_DARK, 0, 0.42); g.line(s * 0.6, hy - 1.4, s * 3.6, hy - 2.6, R, 0, 0.5); } }
  g.put(g.poly([[-1.3, hy + 0.8], [1.3, hy + 0.8], [0.5, hy + 2.6], [0, hy + 4.2], [-0.5, hy + 2.6]], 0.3), GOLD, { cast: false, hi: 3 });      // a hooked beak
}
const HAIL = { R: ramp(['#16304e', '#3a6e9e', '#78b4de', '#bce0f8', '#ffffff'], { spec: '#ffffff', gloss: 0.95 }), eye: ['#b87a10', '#ffc030', '#fff4b0'], head: 'rock', rune: false, bands: true, cap: WHITE, spikes: ramp(['#4a8ac8', '#9ad0f8', '#e4f6ff', '#ffffff']) };
function skyFolk() {
  const pp = [{}, { bob: 0.5 }, { step: 0 }, { step: 0.25, bob: 0.4 }, { step: 0.5 }, { step: 0.75, bob: 0.4 }, { run: 0, snarl: 1 }, { run: 0.25, snarl: 1, bob: 0.6 }, { crouch: 1, snarl: 1 }];
  sheet('puffling', 36, 32, 16, 30, 1, pp, puffling, { idle: A([0, 0, 1, 1], 3), walk: A([2, 3, 4, 5], 8), charge: A([6, 7], 10), windup: A([8]) });
  const fly = [{}, { flap: 0, bob: 0.8 }, { flap: 0.33, bob: 0.3 }, { flap: 0.66, bob: -0.4 }, { flap: 1, bob: -0.8 }, { flap: 0.5 }];
  sheet('skyray', 56, 40, 28, 20, 1, fly, skyray, { hang: A([0]), fly: A([1, 2, 3, 4, 5, 2], 9) });
  const sp = [0, 0.25, 0.5, 0.75].map((t) => ({ t })).concat([0, 0.25, 0.5, 0.75].map((t) => ({ t, dim: 1 })));
  sheet('spark', 34, 34, 17, 17, 1, sp, spark, { bright: A([0, 1, 2, 3], 10), faint: A([4, 5, 6, 7], 5) });
  sheet('bossRoc', 224, 124, 112, 56, 3, fly, roc, { hang: A([0]), fly: A([1, 2, 3, 4, 5, 2], 9) });
}

// ═════════ area four, the Star Reaches: moon mites, star jellies, void eyes, the ship's drones, and the Warden ═════════
const S_MITE = { R: ramp(['#1e1840', '#443a86', '#7468c0', '#a8a0ec', '#e6e2ff'], { spec: '#ffffff', gloss: 0.95 }), dark: ramp(['#0c0a1c', '#1c183a', '#342e5e', '#504a86']), gem: glowing(['#1890a8', '#40e8ff', '#d0ffff'], 1), eye: glowing(['#c02060', '#ff50a0', '#ffd0e8'], 1) };
function moonmite(g, p, L = S_MITE) {
  const R = L.R, bob = p.bob || 0, cr = p.crouch || 0, ang = p.snarl ? 1 : 0, by = -5.4 + bob + cr * 1.1, ph = p.step != null ? p.step : p.run != null ? p.run : null, fast = p.run != null ? 1.5 : 1;
  const leg = (hx, k, far) => { const t = ph == null ? null : (ph + k * 0.33 + (far ? 0.5 : 0)) * TAU, s = t == null ? 0 : Math.sin(t), lift = t == null ? 0 : Math.max(0, Math.cos(t)) * 1.3, fx = hx + (k - 1) * 2.2 + s * 1.5 * fast, kx = (hx + fx) / 2 + (k - 1) * 1.1, ky = far ? by - 2.2 : by + 1.2, M = far ? L.dark : R, o = { cast: false, bias: far ? -0.3 : 0 };
    g.put(g.limb(hx, by + (far ? 0.6 : 1.8), kx, ky, 0.95, 0.8), M, o); g.put(g.limb(kx, ky, fx, -0.5 - lift, 0.8, 0.36), M, o); };
  for (let k = 0; k < 3; k++) leg(-4 + k * 3.6, k, true);
  for (const [x, h, lean] of [[-4.6, 5.4, -1.6], [-0.6, 7.4, 0.2], [3, 5, 1.6]]) g.put(g.poly([[x - 1.5, by - 2.6], [x + 1.5, by - 2.6], [x + lean, by - 3 - h - ang * 1.2]], 0.3), L.gem, { cast: false, flat: ang ? 2 : 1 });      // crystals on its back
  const shell = both(g.ell(-0.6, by + 1.4, 8.6, 6.2), g.poly([[-10, by + 2.2], [10, by + 2.2], [10, by - 8], [-10, by - 8]], 0));
  g.put(shell, R, { hi: 4, shade: (u, v) => (Math.abs(((u + 1) * 2.5) % 1 - 0.5) < 0.09 ? -1 : 0) });       // a plated shell
  g.put(g.ell(-0.6, by + 2.2, 7.4, 1.5), L.dark, { cast: false });
  g.put(g.ell(7.4, by + 0.8, 3.1, 2.7), R, { hi: 3 });
  for (const [ex, ey] of [[8.2, by - 0.2], [9.6, by + 0.9]]) { g.put(g.ell(ex, ey, 0.95 + ang * 0.25, 0.95 + ang * 0.25), L.eye, { flat: 1, cast: false }); g.spot(ex - 0.2, ey - 0.3, L.eye, 2, 0.3); }
  for (const s of [-1, 1]) g.put(g.limb(9.6, by + 2.2, 12 + ang * 1.2, by + 2.4 + s * (0.8 + ang * 1.3 + cr * 0.6), 0.75, 0.3), L.dark, { cast: false });       // jaws
  for (let k = 0; k < 3; k++) leg(-4 + k * 3.6, k, false);
}
const S_JELLY = { R: ramp(['#5a1c80', '#a040c8', '#e078f0', '#ffc0ff', '#ffffff'], { glow: 0.55 }), core: glowing(['#ffb020', '#ffe880', '#ffffff'], 1), arm: ramp(['#3a88c0', '#70d0f0', '#d0f8ff'], { glow: 0.7 }), sting: glowing(['#20c0a0', '#70ffd8', '#e8fff8'], 1) };
function starjelly(g, p, L = S_JELLY) {
  const w = p.wing || 0, bob = p.bob || 0, st = p.sting || 0, o = { cast: false }, y = -1 + bob, bw = 7.2 - w * 1.2, bh = 5.4 + w * 1.1;
  for (let k = 0; k < 5; k++) { const x0 = -5 + k * 2.5, sw = Math.sin(w * Math.PI + k * 1.3) * 1.4, reach = st * (3 + k * 0.6), len = (k % 2 ? 10.5 : 8) - w * 1.5;
    g.put(g.chain([[x0, y + 1.5, 0.75], [x0 + sw + reach * 0.4, y + 1.5 + len * 0.45, 0.6], [x0 - sw * 0.6 + reach, y + 1.5 + len * (1 - st * 0.35), 0.3]]), st && k > 2 ? L.sting : L.arm, o); }
  const bell = both(g.ell(0, y, bw, bh), g.poly([[-10, y + 1.6], [10, y + 1.6], [10, y - 9], [-10, y - 9]], 0));
  g.put(bell, L.R, { ...o, hi: 4, round: 0.8 });
  g.put(g.ell(0, y + 1.6, bw - 0.2, 1.3), L.R, { ...o, bias: -0.3 });
  g.put(g.ell(0, y - 1.8, 2.5, 1.9), L.core, { ...o, round: 0.85 });
  for (const ex of [-3.4, 3.6]) g.put(g.ell(ex, y - 0.4, 0.8, 1.15), EYE_DARK, { flat: 0, cast: false });
  for (const [sx, sy] of [[-4.2, -3.4], [3.2, -4], [0, -5]]) g.spot(sx * bw / 7.2, y + sy * bh / 5.4 + 0.6, WHITE, 2, 0.36);       // stars in its bell
}
const S_VOID = { R: ramp(['#04030c', '#100a26', '#221648', '#3c2a70', '#6a50a8'], { spec: '#c0a8ff', gloss: 0.95 }), iris: glowing(['#b01060', '#ff3090', '#ffc0e0'], 1), ring: glowing(['#5a30d0', '#a070ff', '#e8d8ff'], 1), dim: ramp(['#06050e', '#0e0a1e', '#181230', '#261c48'], { glow: 0.05 }) };
function voideye(g, p, L = S_VOID) {
  const t = p.t || 0, dim = !!p.dim, o = { cast: false };
  if (!dim) for (let k = 0; k < 7; k++) { const a = t * TAU * 0.5 + k * TAU / 7, r0 = 6.6, r1 = 9.6 + (k % 2) * 1.6; g.put(g.chain([[Math.cos(a) * r0, Math.sin(a) * r0, 1], [Math.cos(a + 0.35) * (r0 + r1) / 2, Math.sin(a + 0.35) * (r0 + r1) / 2, 0.7], [Math.cos(a + 0.8) * r1, Math.sin(a + 0.8) * r1, 0.3]]), L.R, o); }      // arms that turn about it
  g.put(g.ell(0, 0, 7, 7), dim ? L.dim : L.R, { ...o, hi: 4, round: 0.9 });
  if (dim) { g.line(-4, 0.4, 4, 0.4, L.R, 3, 0.5); return; }
  g.put(g.ell(0, 0, 4.9, 4.9), L.ring, { ...o, flat: 0 }); g.put(g.ell(0, 0, 4.1, 4.1), L.iris, { ...o, round: 0.8 });
  const lx = Math.cos(t * TAU) * 0.9, ly = Math.sin(t * TAU) * 0.6;
  g.put(g.ell(lx, ly, 1.3, 2.9), EYE_DARK, { flat: 0, cast: false }); g.spot(lx - 1.5, ly - 1.7, WHITE, 2, 0.5);
}
const S_DRONE = { R: ramp(['#0e1220', '#262e44', '#444e6c', '#6c7a9c', '#aab8d4'], { spec: '#ffffff', gloss: 0.95 }), eye: ['#c01818', '#ff4030', '#ffc0b0'], head: 'dome', headK: 1.1, gem: true, bands: true };
const S_WARDEN = { R: ramp(['#0a1420', '#1c3448', '#34607a', '#5a98b0', '#a8e0f0'], { spec: '#ffffff', gloss: 0.955 }), eye: ['#10a0c0', '#40e8ff', '#d0ffff'], head: 'helm', leg: 24, bands: true, gem: true, weapon: 'sword', armour: true };
// A star moth: broad wings that glow, each with a gold eye spot; it hangs in the air with its wings shut, then flies
const S_MOTH = { R: ramp(['#1a1440', '#3a2c80', '#6a54c0', '#a48cf0', '#e0d4ff']), wing: ramp(['#0c3050', '#14688a', '#20a8c0', '#70e0e8', '#d8ffff'], { glow: 0.35 }), spot: glowing(['#c08010', '#ffd040', '#fff8c0'], 1), eye: glowing(['#c02060', '#ff50a0', '#ffd0e8'], 1) };
function starmoth(g, p, L = S_MOTH) {
  const fl = p.flap, y0 = p.bob || 0;
  if (fl != null) for (const s of [-1, 1]) {
    const a = lerp(-0.85, 0.45, fl), c = Math.cos(a), q = Math.sin(a);
    g.put(g.poly([[s * 1.2, -2.4 + y0], [s * (1.5 + c * 5.5), -1.5 + y0 + q * 5.5 - 3.2 * c], [s * (1.5 + c * 9), -1.5 + y0 + q * 9], [s * (1.5 + c * 6), 2 + y0 + q * 6], [s * 1.2, 0.6 + y0]], 1.2), L.wing, { cast: false });
    g.put(g.ell(s * (1.5 + c * 6.2), -1.2 + y0 + q * 6.2, 1.5, 1.5), L.spot, { cast: false, flat: 1 });
    g.put(g.poly([[s * 1.1, 0.4 + y0], [s * (1.2 + c * 5.5), 2.2 + y0 + q * 4], [s * (1.2 + c * 3.6), 5.4 + y0 + q * 2], [s * 0.9, 3.4 + y0]], 1), L.wing, { cast: false, bias: -0.15 });
    g.put(g.ell(s * (1.2 + c * 3.4), 2.8 + y0 + q * 2.4, 0.9, 0.9), L.spot, { cast: false, flat: 1 });
  } else for (const s of [-1, 1]) g.put(g.poly([[s * 0.6, -2.6 + y0], [s * 3.4, -0.6 + y0], [s * 3, 5.6 + y0], [s * 0.6, 4.4 + y0]], 1), L.wing, { cast: false, bias: -0.1 });      // wings shut
  g.put(g.chain([[0, -2.4 + y0, 1.5], [0, 0.6 + y0, 1.3], [0, 3.6 + y0, 0.9]]), L.R, {});
  g.put(g.ell(0, -3.8 + y0, 1.7, 1.5), L.R, { cast: false, bias: 0.1 });
  for (const s of [-1, 1]) { g.line(s * 0.7, -4.8 + y0, s * 2.6, -7.6 + y0, L.R, 3, 0.36); g.spot(s * 2.7, -7.8 + y0, L.spot, 2, 0.45); if (fl == null) g.line(s * 0.4, -3.8 + y0, s * 1.3, -3.7 + y0, EYE_DARK, 0, 0.36); else g.spot(s * 0.8, -3.9 + y0, L.eye, 1, 0.6); }
}
const SWIFT = { R: ramp(['#0c1430', '#1e3260', '#38589c', '#6a90d8', '#bcd8ff']), belly: ramp(['#8a9cc0', '#d0dcf4', '#ffffff']), beak: ramp(['#a05c10', '#ffc030', '#fff0a0']), eye: glowing(['#c09a20', '#fff060', '#ffffff'], 1) };
function swift(g, p, L = SWIFT) {      // a small bird seen from the side, facing right: scythe wings, a forked tail
  const y0 = p.bob || 0, d = p.sting || 0, up = lerp(1, -0.75, p.wing ?? 0.5);
  const wing = (dx, bias) => g.put(g.poly([[1.8 + dx, y0 - 0.7], [0.2 + dx, y0 - 0.6 - 6 * up], [-5.4 + dx, y0 - 0.5 - 10.5 * up], [-2.4 + dx, y0 - 0.4 - 4 * up], [-2.2 + dx, y0 + 0.3]], 0.8), L.R, { cast: false, bias });
  wing(1.2, -0.25);
  for (const sd of [-1, 1]) g.put(g.poly([[-2.6, y0 - 0.2], [-9 - d, y0 + sd * 1.9 - 0.3], [-8 - d, y0 + sd * 0.5], [-2.6, y0 + 0.9]], 0.6), L.R, { cast: false, bias: -0.15 });
  g.put(g.chain([[-3.4, y0 + 0.2, 0.9], [0, y0, 1.7], [3 + d, y0 - 0.3, 1.3]]), L.R, {});
  g.put(g.ell(1.8 + d * 0.5, y0 + 0.8, 1.9, 0.6), L.belly, { cast: false, flat: 1 });
  g.put(g.ell(4.2 + d, y0 - 0.9, 1.5, 1.4), L.R, { cast: false, bias: 0.1 });
  g.put(g.poly([[5.4 + d, y0 - 1.2], [7.4 + d * 1.5, y0 - 0.7], [5.4 + d, y0 - 0.3]], 0.3), L.beak, { cast: false });
  g.spot(4.6 + d, y0 - 1.3, L.eye, 2, 0.5);
  wing(0, 0);
}
function starFolk() {
  const bp = [{ wing: 0, bob: 0.5 }, { wing: 0.5 }, { wing: 1, bob: -0.5 }, { wing: 0.1, sting: 0.6, bob: -0.6 }, { wing: 0.9, sting: 1.4 }, { wing: 0.4, sting: 1, bob: 0.4 }];
  sheet('swift', 72, 64, 34, 32, 2.4, bp, swift, { idle: A([0, 1, 2, 1], 11), sting: A([3, 4, 5, 4], 14) });
  sheet('starmoth', 70, 58, 35, 30, 2.5, [{}, { flap: 0, bob: 0.8 }, { flap: 0.33, bob: 0.3 }, { flap: 0.66, bob: -0.4 }, { flap: 1, bob: -0.8 }, { flap: 0.5 }], starmoth, { hang: A([0]), fly: A([1, 2, 3, 4, 5, 2], 13) });
  const pp = [{}, { bob: 0.5 }, { step: 0 }, { step: 0.25, bob: 0.4 }, { step: 0.5 }, { step: 0.75, bob: 0.4 }, { run: 0, snarl: 1 }, { run: 0.5, snarl: 1, bob: 0.6 }, { crouch: 1, snarl: 1 }];
  sheet('moonmite', 96, 64, 40, 60, 2, pp, moonmite, { idle: A([0, 0, 1, 1], 3), walk: A([2, 3, 4, 5], 9), charge: A([6, 7], 12), windup: A([8]) });
  const jp = [{ wing: 0, bob: 0.4 }, { wing: 1, bob: -0.4 }, { wing: 0.5 }, { wing: 0, sting: 0.5, bob: -1 }, { wing: 1, sting: 1 }, { wing: 0, sting: 1, bob: 0.5 }];
  sheet('starjelly', 80, 88, 36, 36, 2, jp, starjelly, { idle: A([0, 2, 1, 2], 6), sting: A([3, 4, 5, 4], 12) });
  const sp = [0, 0.25, 0.5, 0.75].map((t) => ({ t })).concat([0, 0.25, 0.5, 0.75].map((t) => ({ t, dim: 1 })));
  sheet('voideye', 80, 80, 40, 40, 2, sp, voideye, { bright: A([0, 1, 2, 3], 8), faint: A([4, 5, 6, 7], 5) });
}

const ALL = [slimes, chests, bats, slimeKing, spiders, beetles, sporelings, wasps, batKing, frogs, crabs, newts, wisps, titans, beasts, owls, scorpions, cobras, desertFolk, skyFolk, starFolk];
function run() { for (const make of ALL) make(); }
if (require.main === module) { run(); console.log('creatures painted'); }
module.exports = { run };
