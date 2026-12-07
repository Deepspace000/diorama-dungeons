'use strict';
// Draws every texture and sprite in code and saves them as PNG files in assets/.
// Run with:  npm run art
// Any PNG it writes can be repainted or replaced by hand; the game only reads the files.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'assets');
const PREVIEW = path.join(__dirname, '_preview');

// ───────────────────────── helpers ─────────────────────────

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })), pngChunk('IEND', Buffer.alloc(0)),
  ]);
}
function savePNG(file, w, h, rgba) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, encodePNG(w, h, rgba));
}
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const clamp8 = (v) => Math.max(0, Math.min(255, Math.round(v)));

// nearest-neighbour enlargement, for the preview sheets only
function upscale(w, h, rgba, k, bg) {
  const W = w * k, H = h * k, out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = ((y / k | 0) * w + (x / k | 0)) * 4, d = (y * W + x) * 4, a = rgba[s + 3] / 255;
    out[d] = rgba[s] * a + bg[0] * (1 - a); out[d + 1] = rgba[s + 1] * a + bg[1] * (1 - a); out[d + 2] = rgba[s + 2] * a + bg[2] * (1 - a); out[d + 3] = 255;
  }
  return { w: W, h: H, rgba: out };
}

// ───────────────────────── stone surfaces ─────────────────────────
// Seamless 64×64 surfaces at 16 pixels per block. Bricks get their shape from real bevelled
// geometry in the game, so these are only the face of the stone: dithered tone, moss, cracks.

const S = 64;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const STONE = ['#c3bed0', '#aaa6bb', '#8f8ca6', '#72708d', '#565571'].map(hex);
const MOSSC = ['#93cf6e', '#69aa56', '#447f4a'].map(hex);

function tileNoise(period, seed) {
  const r = rng(seed), g = new Float32Array(period * period);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const out = new Float32Array(S * S), cell = S / period, sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
    const a = g[(iy % period) * period + (ix % period)], b = g[(iy % period) * period + ((ix + 1) % period)];
    const c = g[((iy + 1) % period) * period + (ix % period)], d = g[((iy + 1) % period) * period + ((ix + 1) % period)];
    out[y * S + x] = (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  }
  return out;
}
function fbm(seed) {
  const a = tileNoise(4, seed), b = tileNoise(8, seed + 1), c = tileNoise(16, seed + 2), out = new Float32Array(S * S);
  let lo = 1, hi = 0;
  for (let i = 0; i < out.length; i++) { out[i] = a[i] * 0.5 + b[i] * 0.32 + c[i] * 0.18; lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]); }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  return out;
}

function makeSurface(name, seed, o) {
  const r = rng(seed), tone = fbm(seed + 10), moss = fbm(seed + 70);
  const col = new Uint8Array(S * S * 4), hgt = new Float32Array(S * S), emi = new Uint8Array(S * S * 4);
  const put = (i, c) => { col[i * 4] = c[0]; col[i * 4 + 1] = c[1]; col[i * 4 + 2] = c[2]; col[i * 4 + 3] = 255; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, bay = BAYER[(y & 3) * 4 + (x & 3)];
    let lv = (o.level ?? 1.2) + (tone[i] - 0.5) * 2.6 + (bay - 0.5) * 0.3;
    if (r() < 0.008) lv += 1.4;                      // pits
    const idx = Math.max(0, Math.min(4, Math.round(lv)));
    put(i, STONE[idx]); hgt[i] = 1 - idx * 0.13;
    const mv = moss[i] + (bay - 0.5) * 0.08 - (o.mossAt ?? 0.75);
    if (mv > 0) { put(i, MOSSC[mv > 0.17 ? 0 : mv > 0.07 ? 1 : 2]); hgt[i] = 1.12 + Math.min(0.2, mv); }
    emi[i * 4 + 3] = 255;
  }
  for (let c = 0; c < (o.cracks ?? 5); c++) {      // cracks: short dark wandering lines
    let x = Math.floor(r() * S), y = Math.floor(r() * S);
    const len = 5 + Math.floor(r() * 10), dir = r() < 0.5 ? 1 : -1;
    for (let k = 0; k < len; k++) {
      const i = y * S + x; put(i, STONE[4]); hgt[i] = 0.25;
      y = (y + 1) % S; if (r() < 0.55) x = (x + dir + S) % S;
    }
  }
  let hasEmi = false;
  if (o.lichen) {
    for (let c = 0; c < 16; c++) {
      let x = Math.floor(r() * S), y = Math.floor(r() * S);
      const tint = o.lichen[Math.floor(r() * o.lichen.length)], n = 1 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) {
        const i = y * S + x; put(i, [tint[0] * 0.3, tint[1] * 0.3, tint[2] * 0.3]);
        emi[i * 4] = tint[0]; emi[i * 4 + 1] = tint[1]; emi[i * 4 + 2] = tint[2]; hasEmi = true;
        if (r() < 0.5) x = (x + (r() < 0.5 ? 1 : S - 1)) % S; else y = (y + (r() < 0.5 ? 1 : S - 1)) % S;
      }
    }
  }
  const nrm = new Uint8Array(S * S * 4), H = (x, y) => hgt[((y + S) % S) * S + ((x + S) % S)], k = o.bump ?? 1.6;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let nx = (H(x - 1, y) - H(x + 1, y)) * k, ny = (H(x, y + 1) - H(x, y - 1)) * k, nz = 1;
    const l = Math.hypot(nx, ny, nz), i = (y * S + x) * 4;
    nrm[i] = clamp8((nx / l * 0.5 + 0.5) * 255); nrm[i + 1] = clamp8((ny / l * 0.5 + 0.5) * 255); nrm[i + 2] = clamp8((nz / l * 0.5 + 0.5) * 255); nrm[i + 3] = 255;
  }
  savePNG(path.join(OUT, 'blocks', name + '.png'), S, S, col);
  savePNG(path.join(OUT, 'blocks', name + '_n.png'), S, S, nrm);
  if (hasEmi) savePNG(path.join(OUT, 'blocks', name + '_e.png'), S, S, emi);
  return [col, nrm, hasEmi ? emi : null];
}

function makeBlocks() {
  const made = [
    makeSurface('rock', 101, { mossAt: 0.8 }),
    makeSurface('rock_moss', 202, { mossAt: 0.52 }),
    makeSurface('rock_top', 303, { mossAt: 0.44, level: 0.9, bump: 1.2 }),
    makeSurface('rock_lichen', 404, { mossAt: 0.78, lichen: [[70, 255, 214], [255, 96, 190], [120, 170, 255]] }),
  ];

  // mushroom cap: pale spots on a mid-grey cap; the game tints it with the glow colour
  {
    const r = rng(5), C = 16, d = new Uint8Array(C * C * 4);
    for (let i = 0; i < C * C; i++) { const v = (i % C + (i / C | 0)) % 2 ? 132 : 120; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    for (let s = 0; s < 9; s++) {
      const cx = Math.floor(r() * C), cy = Math.floor(r() * C), big = r() < 0.45;
      for (let y = 0; y <= (big ? 1 : 0); y++) for (let x = 0; x <= (big ? 1 : 0); x++) {
        const i = (((cy + y) % C) * C + ((cx + x) % C)) * 4; d[i] = d[i + 1] = d[i + 2] = 255;
      }
    }
    savePNG(path.join(OUT, 'props', 'cap.png'), C, C, d);
  }

  const k = 4, pad = 8, W = made.length * (S * k + pad) + pad, Hh = 3 * (S * k + pad) + pad, sheet = new Uint8Array(W * Hh * 4);
  for (let i = 0; i < W * Hh; i++) { sheet[i * 4] = 24; sheet[i * 4 + 1] = 20; sheet[i * 4 + 2] = 31; sheet[i * 4 + 3] = 255; }
  made.forEach((set, c) => set.forEach((buf, row) => {
    if (!buf) return;
    const up = upscale(S, S, buf, k, [0, 0, 0]);
    for (let y = 0; y < up.h; y++) sheet.set(up.rgba.subarray(y * up.w * 4, (y + 1) * up.w * 4), ((pad + row * (S * k + pad) + y) * W + pad + c * (S * k + pad)) * 4);
  }));
  savePNG(path.join(PREVIEW, 'blocks.png'), W, Hh, sheet);
}

// ───────────────────────── soft light textures ─────────────────────────

function makeFx() {
  const radial = (name, N, pow, rgb = [255, 255, 255]) => {
    const d = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dist = Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2), a = Math.pow(Math.max(0, 1 - dist), pow), i = (y * N + x) * 4;
      d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = clamp8(a * 255);
    }
    savePNG(path.join(OUT, 'fx', name + '.png'), N, N, d);
  };
  radial('halo', 128, 2.4);
  radial('spark', 32, 1.6);
  radial('blob', 64, 1.3, [0, 0, 0]);

  // a shaft of light: bright at the top, fading down, soft at the sides, faintly streaked
  const W = 64, Hh = 256, d = new Uint8Array(W * Hh * 4), r = rng(9), streak = new Float32Array(W);
  let s = 0.8;
  for (let x = 0; x < W; x++) { s = Math.max(0.55, Math.min(1, s + (r() - 0.5) * 0.25)); streak[x] = s; }
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const a = Math.pow(Math.sin(Math.PI * (x + 0.5) / W), 1.6) * Math.pow(1 - (y + 0.5) / Hh, 1.3) * streak[x], i = (y * W + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = clamp8(a * 255);
  }
  savePNG(path.join(OUT, 'fx', 'ray.png'), W, Hh, d);
}

// ───────────────────────── pixel sprites ─────────────────────────
// Sprites are typed as small grids, one letter per pixel, and put together frame by frame
// from separate pieces that move by whole pixels. 16 pixels make one block, same as the stone.

const OUTLINE = hex('#17111f');
const PAL = {
  j: '#57270f', h: '#8a4220', H: '#b8642c',                 // hair
  s: '#e2a878', S: '#f4c99a', d: '#b97a52', e: '#1d1420',   // skin, eyes
  q: '#8e2620', r: '#c93c2c', R: '#ee6a4e',                 // scarf
  u: '#a06c20', t: '#d19430', T: '#f2c052',                 // tunic
  b: '#3a2620', g: '#f7d560',                               // belt, brass
  p: '#3c4468', P: '#566392',                               // trousers
  o: '#5e3c26', O: '#84583a',                               // boots
  w: '#9c9aa6', W: '#d6d4dc', x: '#b05a28', X: '#7a3a1c',   // blade, rust
  i: '#342e3e', I: '#5a5266', y: '#ffc85a', Y: '#fff0b8', f: '#ff8a2a', // lantern
  m: '#4f8060', M: '#7fb58a', n: '#7c5030', N: '#a47044',   // bedroll, pack
  A: '#52e0b2', a: '#2aa98c', c: '#1b7f70', L: '#d8fff0', E: '#0f2f2c', // slime
};
const RGB = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, hex(v)]));
const GLOW = { y: 1, Y: 1, f: 1 };                // letters that give off light

function newFrame(w, h) { return { w, h, rgba: new Uint8Array(w * h * 4), glow: new Uint8Array(w * h * 4) }; }
function px(f, x, y, ch, o = {}) {
  if (ch === '.' || x < 0 || y < 0 || x >= f.w || y >= f.h) return;
  const c = RGB[ch], k = o.dark ? 0.7 : 1, i = (y * f.w + x) * 4;
  f.rgba[i] = c[0] * k; f.rgba[i + 1] = c[1] * k; f.rgba[i + 2] = c[2] * k; f.rgba[i + 3] = 255;
  const gl = o.glowAll ? 0.55 : GLOW[ch] ? 1 : 0;
  f.glow[i] = c[0] * gl; f.glow[i + 1] = c[1] * gl; f.glow[i + 2] = c[2] * gl; f.glow[i + 3] = 255;
}
function stamp(f, grid, x, y, o = {}) {
  grid.forEach((row, r) => { const dx = o.rowShift ? o.rowShift[r] || 0 : 0; for (let c = 0; c < row.length; c++) px(f, x + c + dx, y + r, row[c], o); });
}
function dots(f, list, dx, dy, o) { for (const [x, y, ch] of list) px(f, x + dx, y + dy, ch, o); }
function outline(f) {
  const solid = (x, y) => x >= 0 && y >= 0 && x < f.w && y < f.h && f.rgba[(y * f.w + x) * 4 + 3] === 255;
  const add = [];
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++)
    if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) add.push(y * f.w + x);
  for (const i of add) { f.rgba[i * 4] = OUTLINE[0]; f.rgba[i * 4 + 1] = OUTLINE[1]; f.rgba[i * 4 + 2] = OUTLINE[2]; f.rgba[i * 4 + 3] = 254; f.glow[i * 4 + 3] = 255; }
  for (const i of add) f.rgba[i * 4 + 3] = 255;
}
function saveSheet(id, frames, meta) {
  const w = frames[0].w, h = frames[0].h, W = w * frames.length, sheet = new Uint8Array(W * h * 4), glow = new Uint8Array(W * h * 4);
  frames.forEach((f, n) => { for (let y = 0; y < h; y++) {
    sheet.set(f.rgba.subarray(y * w * 4, (y + 1) * w * 4), (y * W + n * w) * 4);
    glow.set(f.glow.subarray(y * w * 4, (y + 1) * w * 4), (y * W + n * w) * 4);
  } });
  for (let i = 0; i < W * h; i++) glow[i * 4 + 3] = 255;
  savePNG(path.join(OUT, 'sprites', id + '.png'), W, h, sheet);
  savePNG(path.join(OUT, 'sprites', id + '_glow.png'), W, h, glow);
  fs.writeFileSync(path.join(OUT, 'sprites', id + '.json'), JSON.stringify({ frameW: w, frameH: h, count: frames.length, pxPerUnit: 16, ...meta }, null, 2));
  const up = upscale(W, h, sheet, 8, [34, 26, 51]);
  savePNG(path.join(PREVIEW, id + '.png'), up.w, up.h, up.rgba);
}

// ── the first adventurer: 28×32 frames, facing right, soles on row 29 ──
const HEAD = ['..hHHh..', '.hhHHHh.', 'jhhhHHhh', 'jhhhhsSS', 'jhhseSeS', 'jhdsSSSS', '.jhsSSSs', '..jdsss.'];
const TORSO = ['qrRRRr', 'utTTtt', 'utTTtt', 'utTTtt', 'bbbbbg', 'utTTtt', 'utTTtt', '.uttt.'];
const NEAR_ARM = ['uTt', 'uTt', 'uTt', 'uTt', 'utt', '.Ss', '.sd'];
const PACK = ['.MM.', 'mMMm', 'nNNn', 'nNnn', 'nnbn', 'nnnn', '.nn.'];
const LANTERN = ['..i..', '.iIi.', 'iIIIi', 'iyYyi', 'iYfYi', 'iyYyi', 'iIIIi'];
const LEG = ['pPp.', 'pPp.', 'pPp.', 'pPp.', 'pPp.', 'pPp.', 'oOo.', 'oOo.', 'oOo.', 'oOoo', 'bbbb'];
const LEG_POSE = {
  stand: { dy: 0, shift: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  fwd:   { dy: 0, shift: [0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 2] },
  back:  { dy: 0, shift: [0, 0, 0, 0, -1, -1, -1, -2, -2, -2, -2] },
  lift:  { dy: -1, shift: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1] },
};
const FAR_ARM = [[16, 13, 'u'], [17, 13, 'u'], [17, 12, 'u'], [18, 12, 't'], [19, 12, 'u'], [19, 11, 't'], [20, 11, 'u'], [21, 11, 's'], [21, 12, 'd']];
const SWORD = [[16, 19, 'g'], [15, 20, 'g'], [14, 21, 'g'],
  [16, 21, 'w'], [17, 21, 'W'], [17, 22, 'w'], [18, 22, 'W'], [18, 23, 'x'], [19, 23, 'W'], [19, 24, 'w'], [20, 24, 'x'],
  [20, 25, 'w'], [21, 25, 'W'], [21, 26, 'X'], [22, 26, 'W'], [22, 27, 'w']];
const SCARF = [
  [[9, 12, 'r'], [8, 11, 'R'], [7, 11, 'r'], [6, 10, 'q']],
  [[9, 12, 'r'], [8, 12, 'R'], [7, 12, 'r'], [6, 11, 'q']],
];

function heroFrame({ dy = 0, scarf = 0, near = 'stand', far = 'stand', arm = 0 }) {
  const f = newFrame(28, 32), leg = (x, pose, dark) => stamp(f, LEG, x, 19 + LEG_POSE[pose].dy, { rowShift: LEG_POSE[pose].shift, dark });
  dots(f, FAR_ARM, 0, dy, { dark: true });
  stamp(f, LANTERN, 19, 13 + dy);
  stamp(f, PACK, 6, 12 + dy);
  leg(13, far, true); leg(10, near, false);
  stamp(f, TORSO, 10, 12 + dy);
  dots(f, SCARF[scarf], 0, dy);
  stamp(f, HEAD, 10, 4 + dy);
  dots(f, SWORD, arm, dy);
  stamp(f, NEAR_ARM, 12 + arm, 13 + dy);
  outline(f);
  return f;
}
function makeHero() {
  const frames = [
    heroFrame({ dy: 0, scarf: 0 }), heroFrame({ dy: 0, scarf: 1 }), heroFrame({ dy: 1, scarf: 0 }), heroFrame({ dy: 1, scarf: 1 }),
    heroFrame({ dy: 0, scarf: 0, near: 'fwd', far: 'back', arm: -1 }), heroFrame({ dy: -1, scarf: 1, near: 'stand', far: 'lift' }),
    heroFrame({ dy: 0, scarf: 0, near: 'back', far: 'fwd', arm: 1 }), heroFrame({ dy: -1, scarf: 1, near: 'lift', far: 'stand' }),
  ];
  saveSheet('hero', frames, {
    anchorX: 13, baseline: 30, light: [21, 17],
    anims: { idle: { frames: [0, 1, 0, 1, 2, 3, 2, 3], fps: 4 }, walk: { frames: [4, 5, 6, 7], fps: 7 } },
  });
}

// ── a slime, to show how creatures look: 18×14 frames ──
const SLIME = [
  ['................', '................', '.....aAAAAa.....', '...aAALLAAAAa...', '..aALLAAAAAAAa..', '..AALAAAAAAAAa..', '.aAAAEAAAAEAAAa.', '.aAAAEAAAAEAAaa.', '.aAAAAAAAAAAAaa.', '.caAAAAAAAAAaac.', '..ccaaaaaaaacc..'],
  ['................', '................', '................', '....aAAAAAAa....', '..aAALLAAAAAAa..', '.aAALAAAAAAAAAa.', '.AAAAEAAAAEAAAa.', 'aAAAAEAAAAEAAAaa', 'aAAAAAAAAAAAAAaa', 'caAAAAAAAAAAAaac', '.ccaaaaaaaaaacc.'],
  ['................', '......aAAa......', '....aAALAAAa....', '...aALLAAAAAa...', '...AALAAAAAAa...', '..aAAEAAAEAAAa..', '..aAAEAAAEAAaa..', '..aAAAAAAAAAaa..', '..aAAAAAAAAAaa..', '..caAAAAAAAaac..', '...ccaaaaaacc...'],
];
function makeSlime() {
  const frames = SLIME.map((grid) => { const f = newFrame(18, 14); stamp(f, grid, 1, 1, { glowAll: true }); outline(f); return f; });
  saveSheet('slime', frames, { anchorX: 9, baseline: 12, anims: { idle: { frames: [0, 0, 1, 0, 2, 0], fps: 5 } } });
}

// ───────────────────────── run ─────────────────────────

makeBlocks();
makeFx();
makeHero();
makeSlime();
console.log('Art written to', OUT);
