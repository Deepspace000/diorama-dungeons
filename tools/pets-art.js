'use strict';
// The battle pets sold at the Pet shop (src/game/pets.js), drawn in code like the goats are: round shaded lumps, four legs, a head
// that is held up, lowered or thrown forward. Every pet faces right and has six frames:
//   0 standing, 1 and 2 walking, 3 head down ready to strike, 4 the strike, 5 up on its toes
// and the same animations as a goat (idle, walk, attack, hurt, fall, climb, cheer). Sprites are assets/sprites/pet_<kind>.png.
// make-art.js calls this once with its toolbox. The village goats stay in make-art.js; the Pet shop's goats use their sheets.
module.exports = function (A) {
  const { hex, newFrame, outline, saveSheet } = A;
  const col = (h) => hex(h);
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const tones = (base) => { const m = col(base); return { l: mix(m, [255, 255, 255], 0.38), m, d: mix(m, [20, 10, 40], 0.42), dd: mix(m, [10, 5, 25], 0.62) }; };
  const BLACK = col('#1a1420'), WHITE = col('#fffdf4');
  function put(f, x, y, c, glow = 0) {
    x = Math.round(x); y = Math.round(y); if (!c || x < 0 || y < 0 || x >= f.w || y >= f.h) return;
    const i = (y * f.w + x) * 4; f.rgba[i] = c[0]; f.rgba[i + 1] = c[1]; f.rgba[i + 2] = c[2]; f.rgba[i + 3] = 255;
    f.glow[i] = c[0] * glow; f.glow[i + 1] = c[1] * glow; f.glow[i + 2] = c[2] * glow; f.glow[i + 3] = 255;
  }
  const rect = (f, x, y, w, h, c, g) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(f, x + i, y + j, c, g); };
  function line(f, x0, y0, x1, y1, c, th = 1, g = 0) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let k = 0; k < th; k++) put(f, x, y + k, c, g); }
  }
  // a rounded lump lit from the upper left, in three tones (and a belly colour if it has one)
  function ell(f, cx, cy, rx, ry, p, belly) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const u = (x + 0.5 - cx) / rx, v = (cy - (y + 0.5)) / ry; if (u * u + v * v > 1) continue;
      const n = -u * 0.55 + v * 0.8;
      put(f, x, y, belly && v < -0.5 ? belly : n > 0.5 ? p.l : n > -0.3 ? p.m : p.d);
    }
  }
  const tri = (f, pts, c) => { const ys = pts.map((p) => p[1]), xs = pts.map((p) => p[0]); for (let y = Math.min(...ys); y <= Math.max(...ys); y++) for (let x = Math.min(...xs); x <= Math.max(...xs); x++) { const [a, b, d] = pts; const s = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]); const t = [x, y], d1 = s(t, a, b), d2 = s(t, b, d), d3 = s(t, d, a); if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) put(f, x, y, c); } };

  // ── the four-legged shape: cats, dogs, foxes, wolves, boars, badgers, bears, unicorns, drakes and griffins ──
  // sp: W H cx, body {rx, ry}, leg {h, w, long}, head {rx, ry, dx, dy}, snout {len, h, c}, ears, tail, plus colours
  function quad(sp, pose) {
    const f = newFrame(sp.W, sp.H), G = sp.H - 3, P = sp.pal, B = sp.body, L = sp.leg, Hd = sp.head, bob = pose.bob || 0, low = pose.low || 0;
    const cx = sp.W / 2 - 2 + (pose.shift || 0), cy = G - L.h - B.ry + 2 + bob + low, fx = cx + Math.round(B.rx * 0.55), bx = cx - Math.round(B.rx * 0.55);
    const swing = [0, 2, -2][pose.leg || 0], paw = sp.paw || P.d;
    const leg = (x, dark, sw) => { const c = dark ? P.d : P.m, top = cy + 1; rect(f, x + sw, top, L.w, G - top + 1, dark ? P.d : P.m); if (sw) line(f, x, top, x + sw, top + 2, c); put(f, x + sw + L.w, G, paw); rect(f, x + sw, G, L.w + 1, 1, paw); rect(f, x + sw, G - 1, L.w, 1, paw); };
    if (sp.wings && !sp.wingsFront) wing(f, sp, cx - 1, cy - B.ry + 2, pose, true);
    // tail behind the body
    const tx = cx - B.rx + 1, ty = cy - 1;
    if (sp.tail === 'curl') { line(f, tx, ty, tx - 3, ty - 3, P.m, 2); line(f, tx - 3, ty - 3, tx - 3, ty - 6, P.m, 2); put(f, tx - 3, ty - 7, P.m); }
    else if (sp.tail === 'up') { line(f, tx, ty, tx - 2, ty - 4, P.m, 2); line(f, tx - 2, ty - 4, tx - 2, ty - 6, sp.tip || P.m, 2); }
    else if (sp.tail === 'bush') { ell(f, tx - 3, ty + 1, 4, 2.4, P, null); if (sp.tip) ell(f, tx - 6, ty + 2, 1.6, 1.6, tones('#fffdf4')); }
    else if (sp.tail === 'stub') { rect(f, tx - 2, ty, 3, 3, P.d); }
    else if (sp.tail === 'long') { line(f, tx, ty + 1, tx - 5, ty + 3 + (pose.leg ? 1 : 0), P.d, 2); line(f, tx - 5, ty + 3, tx - 8, ty + 1, P.d, 2); }
    else if (sp.tail === 'drake') { line(f, tx, ty + 1, tx - 5, ty + 4, P.m, 3); line(f, tx - 5, ty + 4, tx - 9, ty + 3 + (pose.leg ? 1 : 0), P.d, 2); line(f, tx - 9, ty + 3, tx - 11, ty + 1, P.d, 1); tri(f, [[tx - 12, ty - 1], [tx - 10, ty + 4], [tx - 8, ty + 1]], sp.horn || P.l); }
    else if (sp.tail === 'tuft') { line(f, tx, ty + 1, tx - 4, ty + 4, P.d, 2); ell(f, tx - 5, ty + 5, 2.2, 2.6, tones(sp.mane || '#c08ae8')); }
    else if (sp.tail === 'lion') { line(f, tx, ty + 1, tx - 4, ty + 3, P.d, 2); line(f, tx - 4, ty + 3, tx - 6, ty, P.d, 1); ell(f, tx - 6, ty - 1, 2, 2.4, tones(sp.mane || '#8a5a28')); }
    // far legs, the body, near legs
    leg(bx - 2, true, -swing); leg(fx - 2, true, swing);
    ell(f, cx, cy, B.rx, B.ry, P, sp.belly);
    if (sp.stripes) for (let k = 0; k < sp.stripes; k++) { const x = Math.round(cx - B.rx + 3 + k * (B.rx * 2 - 6) / Math.max(1, sp.stripes - 1)); for (let y = Math.round(cy - B.ry + 1); y < cy - 1; y++) put(f, x, y, sp.stripeCol || P.dd); }
    if (sp.back) for (let x = Math.round(cx - B.rx + 2); x < cx + B.rx - 1; x++) { const u = (x - cx) / B.rx; put(f, x, Math.round(cy - B.ry * Math.sqrt(Math.max(0, 1 - u * u))) + 1, sp.back); }
    if (sp.saddle) { rect(f, cx - 1, Math.round(cy - B.ry), 3, 3, sp.saddle); }
    leg(bx + 1, false, swing); leg(fx + 1, false, -swing);
    if (sp.wings && sp.wingsFront) wing(f, sp, cx, cy - B.ry + 2, pose, false);
    // a mane or ruff behind the head
    const hx = cx + B.rx - 1 + Hd.dx + (pose.hx || 0), hy = cy - Math.round(B.ry * 0.55) + Hd.dy + (pose.hy || 0);
    if (sp.neck) { const x0 = cx + B.rx - 4, y0 = cy - 1; for (let i = 0; i <= 6; i++) { const t = i / 6; ell(f, x0 + (hx - 1 - x0) * t, y0 + (hy + 2 - y0) * t, sp.neck, sp.neck, P); } }
    if (sp.mane && sp.maneAt !== 'none') { ell(f, hx - 3, hy + 2, Hd.ry + 2, Hd.ry + 3, tones(sp.mane)); if (sp.ridge) for (let x = cx - B.rx + 3; x < hx - 3; x += 2) { put(f, x, Math.round(cy - B.ry) - 1, tones(sp.mane).m); put(f, x, Math.round(cy - B.ry), tones(sp.mane).d); } }
    // ears behind the head, then the head, snout and face
    const ear = (dx, back) => {
      const ex = hx + dx, ey = hy - Hd.ry;
      if (sp.ears === 'point') tri(f, [[ex - 2, ey + 2], [ex + 1, ey - (sp.earH || 4)], [ex + 3, ey + 2]], back ? P.d : P.m);
      else if (sp.ears === 'round') ell(f, ex + 1, ey + 1, 2.2, 2.2, back ? tones('#5a3a24') : P);
      else if (sp.ears === 'floppy') { rect(f, ex - 1, ey + 1, 4, 7, back ? P.dd : tones('#5a3a22').m); rect(f, ex, ey + 8, 2, 1, tones('#5a3a22').d); }
      else if (sp.ears === 'tall') tri(f, [[ex - 1, ey + 2], [ex + 1, ey - (sp.earH || 6)], [ex + 3, ey + 2]], back ? P.dd : sp.earTip && !back ? P.dd : P.m);
    };
    ear(-3, true); ear(0, false);
    ell(f, hx, hy, Hd.rx, Hd.ry, Hd.pal || P, null);
    if (sp.snout) { const S = sp.snout, sx = hx + Hd.rx + S.len / 2 - 2 + (pose.open ? 0 : 0); ell(f, sx, hy + 1 + (S.dy || 0), S.len / 2 + 1, S.h, S.c ? tones(S.c) : P, null); put(f, Math.round(sx + S.len / 2 + 0.5), hy + (S.dy || 0), sp.nose || BLACK); if (pose.open) { rect(f, Math.round(sx - S.len / 2), hy + 2 + (S.dy || 0) + (S.h > 2 ? 1 : 0), Math.round(S.len) + 1, 2, col('#6a1f2a')); put(f, Math.round(sx), hy + 2 + (S.dy || 0), WHITE); put(f, Math.round(sx + S.len / 2), hy + 2 + (S.dy || 0), WHITE); } }
    if (sp.horn) { const hh = sp.hornH || 7; line(f, hx + 1, hy - Hd.ry + 1, hx + 4, hy - Hd.ry - hh + 1, sp.horn, 2, sp.hornGlow || 0); put(f, hx + 4, hy - Hd.ry - hh, sp.hornTip || WHITE, sp.hornGlow || 0); }
    if (sp.hornsBack) { line(f, hx - 2, hy - Hd.ry + 1, hx - 6, hy - Hd.ry - 3, sp.hornsBack, 2); line(f, hx - 1, hy - Hd.ry + 1, hx - 4, hy - Hd.ry - 4, sp.hornsBack, 1); }
    if (sp.tusks) { for (const [dx, dy] of [[0, 3], [1, 3], [2, 2], [3, 1], [3, 0], [0, 4]]) put(f, hx + Hd.rx + dx, hy + dy, WHITE); }
    if (sp.mask) { rect(f, hx - Hd.rx + 1, hy - 3, Hd.rx * 2 - 1, 2, sp.mask); rect(f, hx - Hd.rx + 2, hy + 1, Hd.rx * 2 - 3, 1, sp.mask); }
    put(f, hx + Math.round(Hd.rx * 0.45), hy - 1, sp.eye || BLACK, sp.eyeGlow || 0); if (sp.eyeLit) put(f, hx + Math.round(Hd.rx * 0.45) + 1, hy - 2, WHITE);
    if (sp.whiskers) { line(f, hx + Hd.rx + 1, hy + 2, hx + Hd.rx + 4, hy + 1, WHITE); line(f, hx + Hd.rx + 1, hy + 3, hx + Hd.rx + 4, hy + 4, WHITE); }
    if (sp.collar) rect(f, hx - Hd.rx + 1, hy + Hd.ry - 1, 3, 2, sp.collar);
    if (sp.breath && pose.open) fire(f, hx + Hd.rx + (sp.snout ? sp.snout.len : 0) + 1, hy + 1);
    return f;
  }
  function fire(f, x, y) { for (let k = 0; k < 9; k++) { const w = 1 + Math.floor(k / 3); for (let j = -w; j <= w; j++) put(f, x + k, y + j + (k % 2 ? 0 : 0), j * j > w * w * 0.5 ? col('#ff6a1a') : col(k < 5 ? '#ffd060' : '#ff9a30'), 1); } put(f, x + 9, y, col('#ffe9a0'), 1); }
  function wing(f, sp, x, y, pose, back) {
    const up = pose.wing === undefined ? (pose.leg === 1 ? 1 : pose.leg === 2 ? 0 : 0.5) : pose.wing, W = sp.wings, big = W.size || 12;
    const tipx = x - 2 - Math.round(big * 0.5), tipy = y - 4 - Math.round(big * (0.5 + up * 0.6));
    const pal = tones(back ? W.back : W.front);
    for (let k = 0; k <= big; k++) { const a = k / big, bx = x - Math.round(a * 3), by = y + 2, ex = x - 3 - Math.round(big * 0.7 * Math.sin(a * 1.4)) - (k > big / 2 ? 2 : 0), ey = tipy + Math.round(a * big * 0.9) * (up > 0.3 ? 0.6 : 1) + Math.round(big * 0.25 * (1 - up)); line(f, bx, by, ex, ey, k % 3 === 0 ? pal.dd : pal.m); }
    line(f, x, y + 2, tipx, tipy, pal.dd, 1); line(f, x, y + 3, tipx + 2, tipy + 3, pal.l, 1);
  }

  // poses shared by the four-legged ones
  const POSES = [{ leg: 0 }, { leg: 1, bob: 0 }, { leg: 2, bob: -1 }, { leg: 1, low: 2, hx: -1, hy: 3, shift: -1, bob: 0 }, { leg: 2, hx: 5, hy: 2, shift: 3, open: true }, { leg: 0, bob: -1 }];
  const ANIMS = { idle: { frames: [0, 0, 0, 5, 0, 0], fps: 2 }, walk: { frames: [0, 1, 0, 2], fps: 7 }, attack: { frames: [3, 3, 4, 4, 0], fps: 14, once: true }, hurt: { frames: [3], fps: 1 }, fall: { frames: [1], fps: 1 }, climb: { frames: [1, 2], fps: 5 }, cheer: { frames: [0, 5], fps: 6 } };
  const save = (kind, frames, W, H) => saveSheet('pet_' + kind, frames, { anchorX: Math.round(W / 2), baseline: H - 3, anims: ANIMS });

  const KINDS = {};
  KINDS.cat = () => { const P = tones('#e0a050'); return { W: 28, H: 22, pal: P, belly: col('#fff0d0'), body: { rx: 7, ry: 4 }, leg: { h: 4, w: 2 }, head: { rx: 4, ry: 3.4, dx: 0, dy: 0 }, snout: { len: 1, h: 1.2 }, nose: col('#f08a8a'), ears: 'point', earH: 3, tail: 'curl', stripes: 4, stripeCol: tones('#e0a050').dd, whiskers: true, eye: col('#2a6a2a'), eyeLit: false }; };
  KINDS.dog = () => { const P = tones('#b88a58'); return { W: 32, H: 24, pal: P, belly: col('#f0e0c0'), body: { rx: 8, ry: 4.6 }, leg: { h: 5, w: 2 }, head: { rx: 4.4, ry: 3.8, dx: 0, dy: 0 }, snout: { len: 5, h: 2, c: '#e8d4b0' }, ears: 'floppy', earBig: 1, tail: 'up', collar: col('#d83a3a'), eye: BLACK }; };
  KINDS.fox = () => { const P = tones('#e8782a'); return { W: 32, H: 24, pal: P, belly: col('#fff4e0'), body: { rx: 7.5, ry: 3.8 }, leg: { h: 5, w: 2 }, paw: tones('#3a2a2a').m, head: { rx: 4, ry: 3.4, dx: 0, dy: 0 }, snout: { len: 5, h: 1.6, c: '#fff0dc' }, ears: 'tall', earH: 6, earTip: true, tail: 'bush', tip: true, eye: BLACK }; };
  KINDS.wolf = () => { const P = tones('#7d8496'); return { W: 36, H: 28, pal: P, belly: col('#d4d8e4'), body: { rx: 10, ry: 5.5 }, leg: { h: 7, w: 3 }, head: { rx: 5, ry: 4.4, dx: 0, dy: 0 }, snout: { len: 6, h: 2.2, c: '#a8aebc' }, ears: 'point', earH: 5, tail: 'long', ridge: false, mane: '#9aa2b4', eye: col('#ffd060'), eyeGlow: 0.6 }; };
  KINDS.boar = () => { const P = tones('#6a4630'); return { W: 34, H: 24, pal: P, body: { rx: 9.5, ry: 5.8 }, leg: { h: 4, w: 3 }, head: { rx: 5.5, ry: 4.6, dx: 0, dy: 1 }, neck: 3.5, snout: { len: 4, h: 2.6, c: '#c8908a', dy: 1 }, ears: 'point', earH: 3, tail: 'stub', mane: '#3a2418', ridge: true, tusks: true, eye: col('#ff8a4a'), eyeGlow: 0.5, paw: col('#2a1a10') }; };
  KINDS.badger = () => { const P = tones('#8e8e9a'); return { faceW: 1, W: 32, H: 22, pal: P, body: { rx: 9, ry: 5.2 }, leg: { h: 3, w: 3 }, paw: col('#1a1a22'), head: { rx: 4.6, ry: 3.8, dx: 0, dy: 1, pal: tones('#f2f2fa') }, snout: { len: 5, h: 2, c: '#f2f2fa', dy: 1 }, nose: BLACK, ears: 'round', tail: 'stub', mask: col('#1a1a22'), eye: col('#ffffff'), back: col('#d8d8e4') }; };
  KINDS.bear = () => { const P = tones('#7a4e30'); return { W: 40, H: 32, pal: P, belly: null, body: { rx: 12, ry: 8 }, leg: { h: 6, w: 4 }, paw: col('#3a2214'), head: { rx: 6, ry: 5.2, dx: 0, dy: -3 }, neck: 4.5, snout: { len: 4, h: 2.6, c: '#c8a070', dy: 1 }, ears: 'round', tail: 'stub', eye: BLACK, eyeLit: true }; };
  KINDS.unicorn = () => { const P = tones('#f6f2ff'); return { neck: 3.4, W: 40, H: 36, pal: P, body: { rx: 10, ry: 5.2 }, leg: { h: 12, w: 2 }, paw: col('#d8c8f0'), head: { rx: 4, ry: 3.8, dx: 2, dy: -6 }, snout: { len: 5, h: 2.2, c: '#ece4fa', dy: 2 }, nose: col('#c89ab8'), ears: 'point', earH: 3, tail: 'tuft', mane: '#c08ae8', ridge: true, horn: col('#ffd870'), hornTip: col('#fffbe0'), hornH: 8, hornGlow: 1, eye: col('#5a3a9a'), eyeLit: true }; };
  KINDS.drake = () => { const P = tones('#c8503a'); return { neck: 3.6, W: 48, H: 36, pal: P, belly: col('#f2c872'), body: { rx: 11, ry: 6.5 }, leg: { h: 6, w: 3 }, paw: col('#5a2018'), head: { rx: 5, ry: 4.4, dx: 1, dy: -3 }, snout: { len: 6, h: 2.4, c: '#d86a4a', dy: 1 }, nose: col('#5a2018'), ears: 'none', hornsBack: col('#f2e4c0'), horn: null, tail: 'drake', horn2: null, wings: { size: 13, back: '#8a2a2a', front: '#a83a32' }, wingsFront: false, ridge: true, mane: '#8a2a2a', breath: true, eye: col('#ffe36a'), eyeGlow: 1, back: tones('#8a2a2a').m }; };
  KINDS.griffin = () => { const P = tones('#d8a040'); return { neck: 3.6, W: 48, H: 36, pal: P, belly: col('#f6dc98'), body: { rx: 11, ry: 6 }, leg: { h: 6, w: 3 }, paw: col('#e8c860'), head: { rx: 4.6, ry: 4.2, dx: 1, dy: -4 }, faceLow: null, snout: { len: 4, h: 2.4, c: '#ffd23a', dy: 2 }, nose: col('#a87a10'), ears: 'tall', earH: 4, tail: 'lion', mane: '#8a5a28', wings: { size: 14, back: '#e8e2d4', front: '#f6f0e4' }, wingsFront: false, eye: col('#ff8a1a'), eyeGlow: 0.5, eyeLit: false, headCol: '#f6f0e4' }; };

  for (const k of ['cat', 'dog', 'fox', 'wolf', 'boar', 'badger', 'bear', 'unicorn', 'drake', 'griffin']) {
    const sp = KINDS[k]();
    if (k === 'griffin') sp.head.pal = tones('#f6f0e4');
    const frames = POSES.map((p) => { const f = quad(sp, p); outline(f); return f; });
    save(k, frames, sp.W, sp.H);
  }

  // ── the others, each their own shape ──
  { // snake: a coil of rounded segments, the head up
    const W = 32, H = 24, P = tones('#4aa04a'), belly = col('#f2e070'), dark = tones('#2a6a3a');
    const make = (pose) => {
      const f = newFrame(W, H), base = H - 5; const sway = pose.sway || 0, raise = pose.raise ?? 9, fwd = pose.fwd || 0;
      for (let i = 0; i < 18; i++) { const t = i / 17, x = 4 + t * 17 + fwd * t, y = base - 1 + Math.sin(t * 7 + sway) * 2.4 - Math.max(0, 1 - Math.abs(t - 0.75) * 4) * 0; ell(f, x, y, 2.6 - t * 0.6, 2.4 - t * 0.5, i % 4 < 2 ? P : dark, belly); }
      const hx = 23 + fwd, hy = base - raise;
      for (let i = 0; i < 6; i++) ell(f, 21 + fwd - Math.sin(i / 5 * 1.1) * 1, base - 1 - i * (raise / 5.5), 2.6, 2.4, P, null);
      ell(f, hx + 1, hy, 4, 3, P, null); ell(f, hx + 4, hy + 1, 2.6, 1.8, tones('#6ac45a'), null);
      put(f, hx + 2, hy - 1, col('#ffe040'), 0.8); put(f, hx + 2, hy, BLACK);
      for (let i = 0; i < 4; i++) put(f, hx + 6 + i, hy + 2 + (i > 1 ? (i === 2 ? -1 : 1) : 0), col('#e83a4a'));
      if (pose.open) { rect(f, hx + 3, hy + 2, 4, 2, col('#6a1f2a')); put(f, hx + 4, hy + 4, WHITE); put(f, hx + 6, hy + 4, WHITE); }
      for (let k = 0; k < 5; k++) put(f, 7 + k * 3, base - 3 + Math.round(Math.sin((k * 3 + 3) / 17 * 7 + sway) * 2.4), tones('#f2e070').m);
      return f;
    };
    const frames = [{ sway: 0 }, { sway: 1.2 }, { sway: -1.2 }, { sway: 0, raise: 6, fwd: -2 }, { sway: 0, raise: 4, fwd: 4, open: true }, { sway: 0.5, raise: 11 }].map((p) => { const f = make(p); outline(f); return f; });
    save('snake', frames, W, H);
  }
  { // spider: eight jointed legs, a round body with a mark on its back
    const W = 32, H = 22, P = tones('#5a4a78'), legc = col('#7a68a8'), eyes = col('#ff4a6a');
    const make = (pose) => {
      const f = newFrame(W, H), cx = 15 + (pose.shift || 0), cy = 9 + (pose.bob || 0) + (pose.low || 0), g = H - 3, st = pose.step || 0;
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) {
        const j = (i + (st ? 1 : 0)) % 2, base = cx + (i - 1.5) * 2.4, kx = cx + s * (6 + (i % 2) * 2) + (i - 1.5) * 1.2, ky = cy - 5 + (j ? 1 : -1) - (pose.low ? -1 : 0), fx = cx + s * (9 + i * 1.6) + (i - 1.5) * 2, fy = g - (j && st ? 1 : 0);
        line(f, Math.round(cx + s * 2), cy - 1, Math.round(kx), Math.round(ky), legc); line(f, Math.round(kx), Math.round(ky), Math.round(fx), Math.round(fy), legc);
      }
      ell(f, cx - 3, cy + 1, 5.2, 4.4, P); ell(f, cx + 3.5, cy, 3.2, 2.8, tones('#7a68a0'));
      tri(f, [[cx - 5, cy - 1], [cx - 3, cy + 3], [cx - 1, cy - 1]], col('#ff9a2a')); put(f, cx - 3, cy + 1, col('#ffd060'), 1);
      for (const [dx, dy] of [[4, -1], [5, 0], [4, 1], [6, -1]]) put(f, cx + dx, cy + dy, eyes, 1);
      if (pose.open) { rect(f, cx + 6, cy + 2, 3, 2, col('#6a1f2a')); put(f, cx + 6, cy + 4, WHITE); put(f, cx + 8, cy + 4, WHITE); } else { put(f, cx + 6, cy + 3, WHITE); put(f, cx + 5, cy + 3, WHITE); }
      return f;
    };
    const frames = [{}, { step: 1 }, { step: 0, bob: -1 }, { low: 2, shift: -1, step: 1 }, { shift: 3, open: true, bob: -1 }, { bob: -1 }].map((p) => { const f = make(p); outline(f); return f; });
    save('spider', frames, W, H);
  }
  { // owl: upright, ear tufts, big round eyes, folded wings; the strike is a swoop with the wings spread
    const W = 28, H = 28, P = tones('#9a7a58'), face = tones('#e8d8b8');
    const make = (pose) => {
      const f = newFrame(W, H), cx = 14 + (pose.shift || 0), g = H - 3, bob = pose.bob || 0, spread = pose.spread;
      if (spread) { for (const s of [-1, 1]) { const wp = tones(s < 0 ? '#6a5238' : '#8a6a48'); for (let k = 0; k < 7; k++) line(f, cx + s * 3, 12 + bob, cx + s * (7 + k * 1.6), 6 + k * 1.2 + bob - (pose.up ? 3 : 0), k % 2 ? wp.m : wp.d, 2); } }
      line(f, cx - 2, g, cx - 2, g - 2, col('#e8a830')); line(f, cx + 2, g, cx + 2, g - 2, col('#e8a830')); for (const dx of [-3, -2, 1, 2]) put(f, cx + dx, g, col('#e8a830'));
      ell(f, cx, 15 + bob, 6.5, 7.6, P, null); ell(f, cx, 18 + bob, 3.6, 4.6, face, null);
      for (let k = 0; k < 5; k++) { put(f, cx - 2 + (k % 3) * 2, 16 + bob + (k % 2) * 2, tones('#9a7a58').d); }
      if (!spread) { ell(f, cx - 4.5, 16 + bob, 2.2, 5, tones('#7a5a3a')); ell(f, cx + 4.5, 16 + bob, 2.2, 5, tones('#7a5a3a')); }
      tri(f, [[cx - 7, 9 + bob], [cx - 5, 3 + bob], [cx - 2, 8 + bob]], P.d); tri(f, [[cx + 7, 9 + bob], [cx + 5, 3 + bob], [cx + 2, 8 + bob]], P.m);
      ell(f, cx - 3, 10 + bob, 3, 3.2, face); ell(f, cx + 3, 10 + bob, 3, 3.2, face); rect(f, cx - 4, 9 + bob, 2, 2, col('#ffcc30'), 0.8); rect(f, cx + 3, 9 + bob, 2, 2, col('#ffcc30'), 0.8); put(f, cx - 3, 10 + bob, BLACK); put(f, cx + 4, 10 + bob, BLACK);
      tri(f, [[cx - 1, 11 + bob], [cx + 1, 11 + bob], [cx, pose.open ? 15 + bob : 14 + bob]], col('#e8a830')); if (pose.open) rect(f, cx - 1, 14 + bob, 3, 1, col('#6a1f2a'));
      return f;
    };
    const frames = [{}, { bob: -1 }, { bob: 0, shift: 1 }, { bob: 2 }, { spread: true, up: true, shift: 3, open: true, bob: -2 }, { bob: -2 }].map((p) => { const f = make(p); outline(f); return f; });
    save('owl', frames, W, H);
  }
  { // giant beetle: a high domed shell, a horn, six legs
    const W = 36, H = 29, P = tones('#3f9a6a'), gold = tones('#e8c060'), dark = tones('#24402f');
    const make = (pose) => {
      const f = newFrame(W, H), g = H - 3, cx = 16 + (pose.shift || 0), st = pose.step || 0, low = pose.low || 0;
      for (let i = 0; i < 3; i++) for (const far of [true, false]) { const x = cx - 7 + i * 6 + (far ? 2 : 0), sw = ((i + (far ? 1 : 0) + st) % 2) * 2 - 1, c = far ? col('#7a5a3a') : col('#4a3020'); line(f, x, g - 6, x + 2 + sw, g - 1, c); line(f, x + 2 + sw, g - 2, x + 2 + sw * 2, g, c); }
      ell(f, cx, g - 12 + low, 11.5, 8.5, P, null); for (let y = g - 20 + low; y < g - 5 + low; y++) put(f, cx + 1, y, dark.d);
      for (const [dx, dy] of [[-6, -9], [-3, -12], [5, -9], [7, -6]]) { put(f, cx + dx, g - 4 + dy + low, gold.l); put(f, cx + dx + 1, g - 4 + dy + low, gold.m); }
      for (let x = cx - 10; x <= cx + 10; x++) { const u = (x - cx) / 11.5, y = Math.round(g - 12 + low - 8.5 * Math.sqrt(Math.max(0, 1 - u * u))) + 1; put(f, x, y, gold.m); }
      const hx = cx + 12 + (pose.hx || 0), hy = g - 11 + low + (pose.hy || 0); ell(f, hx, hy, 4.4, 3.6, tones('#2a6a48'));
      const hl = pose.open ? 9 : 7; line(f, hx + 2, hy - 3, hx + 6, hy - hl - 2, col('#f2e4c0'), 2); put(f, hx + 6, hy - hl - 3, WHITE);
      put(f, hx + 2, hy - 1, col('#ffd060'), 1); put(f, hx + 3, hy - 1, BLACK); line(f, hx + 3, hy + 2, hx + 6, hy + 4 - (pose.open ? 1 : 0), col('#f2e4c0')); line(f, hx - 1, hy + 3, hx + 2, hy + 5, col('#f2e4c0'));
      return f;
    };
    const frames = [{}, { step: 1 }, { step: 0 }, { low: 2, hx: -1, hy: 2, shift: -1 }, { shift: 3, hx: 3, hy: 1, open: true }, { low: -1 }].map((p) => { const f = make(p); outline(f); return f; });
    save('beetle', frames, W, H);
  }
};
