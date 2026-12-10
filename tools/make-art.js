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
// Reads back a PNG this tool wrote itself (8-bit RGBA, no filtering).
function decodePNG(buf) {
  let at = 8, w = 0, h = 0; const parts = [];
  while (at < buf.length) { const len = buf.readUInt32BE(at), type = buf.toString('ascii', at + 4, at + 8), data = buf.subarray(at + 8, at + 8 + len); if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); } if (type === 'IDAT') parts.push(data); at += 12 + len; }
  const raw = zlib.inflateSync(Buffer.concat(parts)), rgba = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) raw.copy(rgba, y * w * 4, y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1));
  return { w, h, rgba };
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
const STONE_PLAIN = ['#c3bed0', '#aaa6bb', '#8f8ca6', '#72708d', '#565571'].map(hex), STONE = STONE_PLAIN;
const MOSS_PLAIN = ['#93cf6e', '#69aa56', '#447f4a'].map(hex), MOSSC = MOSS_PLAIN;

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

// Carved signs, one per kind of dungeon: each is cut into a stone block inside a square groove.
const MOTIFS = {
  rune:   ['....##....', '...#..#...', '..#....#..', '.#..##..#.', '.#.#..#.#.', '.#..##..#.', '..#....#..', '...#..#...', '....##....', '..........'],
  beetle: ['..#....#..', '...#..#...', '..######..', '.########.', '##.####.##', '.########.', '##.####.##', '.########.', '..######..', '.#......#.'],
  moon:   ['...####...', '..##......', '.##.......', '.##....#..', '.##...###.', '.##....#..', '.##.......', '..##......', '...####...', '..........'],
  spiral: ['.########.', '#........#', '#.######.#', '#.#....#.#', '#.#.##.#.#', '#.#.#..#.#', '#.#.####.#', '#.#......#', '#.########', '..........'],
  cap:    ['...####...', '.########.', '##########', '##.####.##', '....##....', '....##....', '....##....', '...####...', '..........', '..........'],
};
// o.stone / o.mossc: the five stone shades and three growth shades, if not the usual ones. o.motif: a carved sign on every block.
function makeSurface(name, seed, o) {
  const r = rng(seed), tone = fbm(seed + 10), moss = fbm(seed + 70), STONE = o.stone || STONE_PLAIN, MOSSC = o.mossc || MOSS_PLAIN;
  const col = new Uint8Array(S * S * 4), hgt = new Float32Array(S * S), emi = new Uint8Array(S * S * 4);
  const put = (i, c) => { col[i * 4] = c[0]; col[i * 4 + 1] = c[1]; col[i * 4 + 2] = c[2]; col[i * 4 + 3] = 255; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, bay = BAYER[(y & 3) * 4 + (x & 3)];
    let lv = (o.level ?? 1.2) + (tone[i] - 0.5) * 2.6 + (bay - 0.5) * 0.3;
    if (r() < 0.008) lv += 1.4;                      // pits
    const idx = Math.max(0, Math.min(4, Math.round(lv)));
    // `bands`: layers of rock of different colours, one above the other with a slow wave in them (a list of palettes like `stone`)
    const ST = o.bands ? o.bands[(((Math.floor(y / S * o.bands.length * (o.bandRepeat || 1) + Math.sin(x / S * Math.PI * 2 + (o.phase || 0)) * (o.wave ?? 0.4) + (tone[i] - 0.5) * (o.bandNoise ?? 0.3))) % o.bands.length) + o.bands.length) % o.bands.length] : STONE;
    put(i, ST[idx]); hgt[i] = 1 - idx * 0.13;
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
  if (o.motif) {                                   // the same sign on each block: a square groove with the sign inside
    const m = MOTIFS[o.motif];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const lx = x % 16, ly = y % 16, frame = (lx === 1 || lx === 14 || ly === 1 || ly === 14) && lx >= 1 && lx <= 14 && ly >= 1 && ly <= 14;
      const cut = frame || (lx >= 3 && lx < 13 && ly >= 3 && ly < 13 && m[ly - 3][lx - 3] === '#');
      if (cut) { const i = y * S + x; put(i, STONE[4]); hgt[i] = 0.15; }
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
    makeSurface('rock_cracked', 505, { mossAt: 0.9, level: 1.7, cracks: 46 }),
    makeSurface('rock_carved', 606, { mossAt: 2, level: 1.1, motif: 'rune', cracks: 2 }),
  ];
  // each kind of dungeon has stone of its own
  const kinds = {
    burrow:  { stone: ['#b08c66', '#96744f', '#7b5d40', '#614832', '#493626'], mossc: ['#b7b45a', '#8d8f45', '#666c38'], motif: 'beetle', lichen: [[255, 170, 70], [140, 255, 150]] },
    gallery: { stone: ['#aeb4d0', '#9096b8', '#73799d', '#585d80', '#404462'], mossc: ['#6aa8a0', '#4c8480', '#356462'], motif: 'moon', lichen: [[150, 190, 255], [200, 150, 255]] },
    web:     { stone: ['#cfc4c8', '#b1a6ae', '#928893', '#746b78', '#57505d'], mossc: ['#efeaf4', '#d6cfe0', '#b9b1c8'], motif: 'spiral', lichen: [[255, 110, 200], [255, 160, 230]] },
    spore:   { stone: ['#8fae96', '#73927c', '#587564', '#40594e', '#2c403a'], mossc: ['#c6e052', '#8fc04a', '#5a9444'], motif: 'cap', lichen: [[170, 255, 80], [255, 230, 90], [70, 255, 200]] },
  };
  Object.entries(kinds).forEach(([t, k], n) => {
    const base = { stone: k.stone.map(hex), mossc: k.mossc.map(hex) }, seed = 1000 + n * 100;
    made.push(makeSurface(`${t}_rock`, seed + 1, { ...base, mossAt: t === 'burrow' ? 0.86 : 0.8 }));
    makeSurface(`${t}_moss`, seed + 2, { ...base, mossAt: t === 'spore' ? 0.45 : 0.54 });
    makeSurface(`${t}_top`, seed + 3, { ...base, mossAt: t === 'gallery' ? 0.6 : 0.46, level: 0.9, bump: 1.2 });
    makeSurface(`${t}_lichen`, seed + 4, { ...base, mossAt: 0.78, lichen: k.lichen });
    makeSurface(`${t}_cracked`, seed + 5, { ...base, mossAt: 0.9, level: 1.7, cracks: 46 });
    made.push(makeSurface(`${t}_carved`, seed + 6, { ...base, mossAt: 2, level: 1.1, motif: k.motif, cracks: 2 }));
  });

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
  '<': '#4e3220', '=': '#7a5030', '>': '#a87444',           // the wood of a club or a spear shaft
  i: '#342e3e', I: '#5a5266', y: '#ffc85a', Y: '#fff0b8', f: '#ff8a2a', // lantern
  m: '#4f8060', M: '#7fb58a', n: '#7c5030', N: '#a47044',   // bedroll, pack
  A: '#52e0b2', a: '#2aa98c', c: '#1b7f70', L: '#d8fff0', E: '#0f2f2c', // slime
  B: '#5b3a7a', D: '#3d2756', F: '#7a4fa0', G: '#563672', K: '#ff5ad0', // bat: body, wings, eyes
  k: '#2a2433', J: '#45395a', Z: '#ff4a4a',                             // spider, eyes
  1: '#6f6c84', 2: '#9a97ad', 3: '#c4c1d2', 4: '#2ad6e8', 5: '#9ff4ff', // spring: stone, water
  6: '#c9c6d6', 7: '#f2f0f8',                                           // web
  C: '#2f9c9a', Q: '#5fd0c0', l: '#1d6a78', z: '#14485a',               // boss jelly
  8: '#8fe8ff', 9: '#2a9fd8', 0: '#ff8ade', '@': '#c23aa0',             // boss crystals
  U: '#3f5f8a', V: '#7096c8', v: '#26384f',                             // beetle shell
  '$': '#c44fa0', '%': '#f08ad0', '^': '#8a2f72',                       // sporeling cap
  '&': '#c8546a', '~': '#ffe36a', '*': '#f4f0dc',                       // lips, a glowing eye, a tooth or tusk
};
const RGB = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, hex(v)]));
const GLOW = { '~': 1, y: 1, Y: 1, f: 1, K: 1, Z: 1, 4: 0.9, 5: 1, 8: 1, 9: 0.9, 0: 1, '@': 0.9, '%': 0.7 };   // letters that give off light

function newFrame(w, h) { return { w, h, rgba: new Uint8Array(w * h * 4), glow: new Uint8Array(w * h * 4) }; }
let SWAP = null;          // letter → colour, while drawing a recoloured version of a sprite
function px(f, x, y, ch, o = {}) {
  if (ch === '.' || x < 0 || y < 0 || x >= f.w || y >= f.h) return;
  const c = (SWAP && SWAP[ch]) || RGB[ch], k = o.dark ? 0.7 : 1, i = (y * f.w + x) * 4;
  f.rgba[i] = c[0] * k; f.rgba[i + 1] = c[1] * k; f.rgba[i + 2] = c[2] * k; f.rgba[i + 3] = 255;
  const gl = GLOW[ch] || (o.glow ?? (o.glowAll ? 0.55 : 0));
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

// ── the first adventurer: 32×32 frames, facing right, soles on row 29 ──
const HEAD = ['..hHHh..', '.hhHHHh.', 'jhhhHHhh', 'jhhhhsSS', 'jhhseSeS', 'jhdsSSSS', '.jhsSSSs', '..jdsss.'];
const HEAD_HURT = ['..hHHh..', '.hhHHHh.', 'jhhhHHhh', 'jhhhhsSS', 'jhhsdSdS', 'jhdsSSSS', '.jhsSdSs', '..jdsss.'];
const HEAD_BACK = ['..hHHh..', '.hhHHHh.', 'jhhHHhhj', 'jhhhhhhj', 'jhhhhhhj', 'jjhhhhjj', '.jjhhjj.', '..dssd..'];
const TORSO = ['qrRRRr', 'utTTtt', 'utTTtt', 'utTTtt', 'bbbbbg', 'utTTtt', 'utTTtt', '.uttt.'];
const TORSO_BACK = ['rRRRRr', 'tTTTTt', 'tTTTTt', 'tTTTTt', 'bbbbbb', 'tTTTTt', 'tTTTTt', '.tttt.'];
const NEAR_ARM = ['uTt', 'uTt', 'uTt', 'uTt', 'utt', '.Ss', '.sd'];
const PACK = ['.MM.', 'mMMm', 'nNNn', 'nNnn', 'nnbn', 'nnnn', '.nn.'];
const LANTERN = ['..i..', '.iIi.', 'iIIIi', 'iyYyi', 'iYfYi', 'iyYyi', 'iIIIi'];
const LEG = ['pPp.', 'pPp.', 'pPp.', 'pPp.', 'pPp.', 'pPp.', 'oOo.', 'oOo.', 'oOo.', 'oOoo', 'bbbb'];
const LEG_BACK = ['pPp', 'pPp', 'pPp', 'pPp', 'pPp', 'pPp', 'oOo', 'oOo', 'oOo', 'ooo', 'bbb'];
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
// sword arm raised for the wind-up, and for cheering
const ARM_UP = [[12, 13, 'u'], [13, 13, 'T'], [11, 12, 'u'], [12, 12, 'T'], [10, 11, 'u'], [11, 11, 'T'], [9, 10, 'u'], [10, 10, 't'], [9, 9, 'S'], [10, 9, 's'],
  [8, 8, 'g'], [9, 8, 'g'], [10, 8, 'g'], [11, 8, 'g'],
  [9, 7, 'W'], [10, 7, 'w'], [9, 6, 'W'], [10, 6, 'x'], [9, 5, 'W'], [10, 5, 'w'], [9, 4, 'x'], [10, 4, 'w'], [9, 3, 'W'], [10, 3, 'w'], [9, 2, 'W'], [10, 2, 'X'], [9, 1, 'W']];
// sword arm at the end of the cut: low and well forward, under the lantern
const ARM_STRIKE = [[13, 14, 'u'], [14, 14, 'T'], [13, 15, 'u'], [14, 15, 'T'], [14, 16, 'u'], [15, 16, 'T'], [14, 17, 'u'], [15, 17, 'T'], [15, 18, 'u'], [16, 18, 'T'], [15, 19, 'u'], [16, 19, 't'],
  [16, 20, 'S'], [17, 20, 's'], [16, 21, 's'], [17, 21, 'd'],
  [18, 19, 'g'], [18, 20, 'g'], [18, 21, 'g'], [18, 22, 'g'],
  [19, 20, 'W'], [20, 20, 'W'], [21, 20, 'x'], [22, 20, 'W'], [23, 20, 'W'], [24, 20, 'W'], [25, 20, 'x'], [26, 20, 'W'], [27, 20, 'W'],
  [19, 21, 'w'], [20, 21, 'x'], [21, 21, 'w'], [22, 21, 'w'], [23, 21, 'X'], [24, 21, 'w'], [25, 21, 'w'], [26, 21, 'w'], [28, 20, 'w']];
const SCARF = [
  [[9, 12, 'r'], [8, 11, 'R'], [7, 11, 'r'], [6, 10, 'q']],
  [[9, 12, 'r'], [8, 12, 'R'], [7, 12, 'r'], [6, 11, 'q']],
];

// What is in the sword hand when it is not a sword: a studded club for the weapons that bash, a spear for those that stab.
// Each has the same three poses as the sword: carried, raised, and at the end of the blow.
let HELD = 'slash';
const HELD_PIX = {
  bash: {
    carry: [[15, 20, '<'], [16, 21, '='], [17, 21, '>'], [17, 22, '='], [18, 22, '>'], [18, 23, '='], [19, 23, '>'],
      [18, 24, '<'], [19, 24, '='], [20, 24, '>'], [21, 24, '>'], [19, 25, '<'], [20, 25, 'w'], [21, 25, '>'], [22, 25, '>'], [20, 26, '<'], [21, 26, '='], [22, 26, '>'], [23, 26, 'w'],
      [21, 27, '<'], [22, 27, '='], [23, 27, '>'], [24, 27, '>'], [22, 28, '<'], [23, 28, '=']],
    up: [[9, 8, '='], [10, 8, '>'], [9, 7, '='], [10, 7, '>'], [9, 6, '='], [10, 6, '>'],
      [8, 5, '<'], [9, 5, '='], [10, 5, '>'], [11, 5, '>'], [8, 4, '<'], [9, 4, 'w'], [10, 4, '>'], [11, 4, '>'], [8, 3, '<'], [9, 3, '='], [10, 3, '>'], [11, 3, '>'],
      [8, 2, '<'], [9, 2, '='], [10, 2, 'w'], [11, 2, '>'], [8, 1, '<'], [9, 1, '='], [10, 1, '>'], [11, 1, '>'], [9, 0, '='], [10, 0, '=']],
    strike: [[18, 20, '>'], [19, 20, '>'], [20, 20, '>'], [21, 20, '>'], [18, 21, '='], [19, 21, '='], [20, 21, '='], [21, 21, '='],
      ...[22, 23, 24, 25, 26, 27].flatMap((x) => [[x, 19, '>'], [x, 20, x === 23 ? 'w' : '>'], [x, 21, x === 26 ? 'w' : '='], [x, 22, '<']]), [28, 20, '='], [28, 21, '=']],
  },
  stab: {
    carry: [[8, 13, '<'], [9, 14, '='], [10, 15, '='], [11, 16, '='], [12, 17, '='], [13, 18, '='], [14, 19, '='], [15, 20, '='], [16, 21, '='], [17, 22, '='], [18, 23, '='], [19, 24, '='], [20, 25, '='],
      [21, 26, 'W'], [22, 26, 'w'], [21, 25, 'w'], [22, 27, 'W'], [23, 27, 'w'], [23, 28, 'W']],
    up: [[10, 13, '='], [10, 12, '='], [10, 11, '='], [10, 10, '='], [10, 9, '='], [10, 8, '='], [10, 7, '='], [10, 6, '='], [10, 5, '='], [10, 4, '='], [10, 3, '='],
      [9, 2, 'w'], [10, 2, 'W'], [11, 2, 'w'], [10, 1, 'W'], [10, 0, 'W']],
    strike: [...Array.from({ length: 16 }, (_, k) => [10 + k, 20, '=']), [26, 19, 'w'], [26, 20, 'W'], [26, 21, 'w'], [27, 19, 'w'], [27, 20, 'W'], [27, 21, 'w'], [28, 20, 'W'], [29, 20, 'W'], [30, 20, 'w']],
  },
};
const ARM_ONLY = (list) => list.filter(([, , ch]) => 'uTtSsd'.includes(ch));      // the arm of a pose, without the sword that is typed in with it

// ── heads, ten pixels square, facing right: hair j h H, skin d s S, eye e, lips &, tooth * ──
// Each adventurer is put together from a head, a body and a pair of legs, then coloured.
const HEADS = {
  plain:  ['..........', '..........', '...hHHh...', '..hhHHHh..', '.jhhhHHhh.', '.jhhhhsSS.', '.jhhseSeS.', '.jhdsSSSS.', '..jhsSSSs.', '...jdsss..'],
  quiff:  ['.....hHHH.', '...jhHHHHH', '..jhhhHHHH', '.jhhhhhHHh', '.jhhhhhhh.', '.jhhjhsSS.', '.jhjseSeS.', '.jjjsSSSS.', '..jjsSSSd.', '...jdssd..'],        // a rock-and-roll pompadour, with sideburns
  frizz:  ['..hHhHhH..', '.HhHhHhHh.', 'hHhhHHHhHh', 'HhhhHHHhhH', 'hHhhhhsSSh', 'HhhhseSeS.', 'hHhdsSSSS.', 'HhhhsS&Ss.', 'hHhHdsss..', 'HhHhh.....'],        // a great cloud of frizz
  bald:   ['..........', '..........', '...sSSSs..', '..sSSSSSs.', '.dsSSSSSS.', '.dssSSSSS.', '.ddsseSeS.', '.ddssSSSS.', '..dshhHHHh', '...dsss...'],        // bald, with a moustache that arrives first
  pony:   ['..........', '..........', '...hHHh...', '..hhHHHh..', 'hhjhhHHhh.', 'hHjhhhsSS.', '.hjhseSeS.', 'h.jdsSSSS.', 'h..jsS&Ss.', 'hh.jdsss..'],
  mohawk: ['...hH.....', '..hHHh....', '..jhHHh...', '..djhHHs..', '.ddsjhSSs.', '.ddsssSSS.', '.ddsseSeS.', '.dddsSSSS.', '..ddsSSSs.', '...ddsss..'],
  hood:   ['..........', '....tTt...', '...tTTTt..', '..utTTTTt.', '.utTTTTTt.', '.utTtdsSt.', '.uttdeSeS.', '.uttddSSS.', '..utdsSSs.', '...udsss..'],
  old:    ['..........', '..........', '...sSSs...', '..sSSSSs..', '.hsSSSSSs.', '.HhsSHHSS.', '.hHsseSeS.', '.hHdsSSSS.', '..hHhHHHH.', '...hHHHHh.'],        // bald on top, brows like hedges, and a beard
  elf:    ['..........', '..........', '...hHHh...', '..hHHHHh..', '.jhHHHHhh.', '.jhhhhsSS.', 'sShhseSeS.', '.jShsSSSS.', '.jhhsS&Ss.', '.jh.dsss..'],        // a pointed ear through long straight hair
  bob:    ['..........', '..........', '...hHHHh..', '..hHHHHHh.', '.jhhHHHHHh', '.jhhhHhSSS', '.jhhseSeS.', '.jhhsSSSS.', '.jjhsS&Ss.', '..jjdsss..'],
  beard:  ['..........', '..........', '...hHHh...', '..hhHHHh..', '.jhhhHHhh.', '.jhhhhsSS.', '.jhhseSeS.', '.jhhhSSSS.', '..jhHHHHH.', '...hHHHHh.'],
  orc:    ['..........', '....jh....', '...djhd...', '..dsSSSsd.', '.ddsSSSSs.', '.ddjjjjjS.', '.ddsseSeSs', '.dddsS*S*s', '..ddsSSSSS', '...ddsssS.'],        // heavy brow, heavy jaw, two tusks
  goblin: ['..........', '..........', 'S...sSs...', 'sS.sSSSs..', '.sSsSSSSs.', '..ssSSSSS.', '..dsseSeSs', '..ddsSSSSS', '...dsS*Ss.', '....dss...'],        // ears like sails and a nose to match
  skull:  ['..........', '..........', '...sSSs...', '..sSSSSs..', '.sSSSSSSs.', '.sSSeeSeS.', '.dSSeeSeS.', '.dsSSSeSS.', '..dSsSsSs.', '...sSsSs..'],
  ghoul:  ['..........', '..........', '...h.Hs...', '..hsSSSs..', '.jssSSSSs.', '.jdsSSSSS.', '.ddse~Se~.', '.dddsSSSS.', '..ddsSeSe.', '...ddsss..'],        // patchy hair, lit eyes, a stitched mouth
};
const MANE = { frizz: ['hHhH', '.HhHh', '..hH'], elf: ['jh', 'jh', '.j'], pony: ['h', 'hh', '.h'] };      // hair hanging down the back
const BEARD = { old: ['....HHHh', '.....Hh.'], beard: ['....hHHh', '.....hH.'] };                           // and down the front
const TORSO_SLIM = ['qrRRRr', '.tTTtt', '.tTTt.', '.uTTt.', 'bbbbbg', 'utTTtt', 'utTTTt', 'uttttt'];
const TORSO_BROAD = ['qqrRRRr', 'uutTTtt', 'uutTTTt', 'uutTTtt', 'bbbbbbg', 'uutTTtt', '.utTTtt', '..uttt.'];
const TORSO_RIBS = ['qrRRRr', 'tTeTet', 'tTTTTt', 'tTeTet', 'bbbbbg', '.tTTt.', '..Tt..', '..tt..'];
const ROBE = ['utTTtt', 'utTTtt', 'utTTttt', 'uutTttt'];                                                    // a long hem over the tops of the legs
const LEG_SHORT = ['pPp.', 'pPp.', 'pPp.', 'oOo.', 'oOo.', 'oOo.', 'oOoo', 'bbbb'];
const LEG_BONE = ['.S..', '.S..', '.S..', '.s..', 'sSs.', '.S..', '.S..', '.S..', '.s..', 'sSss', 'ssss'];
const LEG_THICK = ['pPPp', 'pPPp', 'pPPp', 'pPPp', 'pPPp', 'pPPp', 'oOOo', 'oOOo', 'oOOo', 'oOOoo', 'bbbbb'];
const hurtOf = (head) => head.map((row, r) => { let out = row.replace(/e/g, 'd'); if (r === 8) out = out.slice(0, 6) + (/[sS]/.test(out[6]) ? 'd' : out[6]) + out.slice(7); return out; });
// the same head from behind: the back half of it, doubled
const backOf = (head, bare) => head.map((row, r) => {
  const half = [...row.slice(0, 5)].map((ch) => (ch === '.' ? '.' : 'jhHutT'.includes(ch) ? ch : bare ? (ch === 'e' ? 's' : 'dsS'.includes(ch) ? ch : 's') : 'h'));
  const all = [...half, ...half.slice().reverse()];
  if (r === 9) { all[3] = 'd'; all[4] = 's'; all[5] = 's'; all[6] = 'd'; }
  return all.join('');
});
let LOOK = { head: 'plain' };         // which adventurer is being drawn

function heroFrame({ dy = 0, dx = 0, scarf = 0, near = 'stand', far = 'stand', arm = 0, pose = 'carry', hurt = false }) {
  const L = LOOK, head = HEADS[L.head], legs = L.leg || LEG, drop = 11 - legs.length, uy = dy + drop;      // short legs: everything above them sits lower
  const f = newFrame(32, 32), leg = (x, p, dark) => stamp(f, legs, x, 19 + drop + LEG_POSE[p].dy, { rowShift: LEG_POSE[p].shift.slice(drop), dark });
  dots(f, FAR_ARM, dx, uy, { dark: true });
  stamp(f, LANTERN, 19 + dx, 13 + uy);
  stamp(f, PACK, 6 + dx, 12 + uy);
  leg(13, far, true); leg(10, near, false);
  stamp(f, L.torso || TORSO, 10 + dx - (L.torso === TORSO_BROAD ? 1 : 0), 12 + uy);
  if (L.robe) stamp(f, ROBE, 10 + dx, 20 + uy);
  dots(f, SCARF[scarf], dx, uy);
  if (MANE[L.head]) stamp(f, MANE[L.head], 8 + dx, 12 + uy);
  stamp(f, hurt ? hurtOf(head) : head, 9 + dx, 2 + uy);
  if (BEARD[L.head]) stamp(f, BEARD[L.head], 9 + dx, 12 + uy);
  const held = HELD_PIX[HELD];                                // null for a sword: the poses below have one typed in
  if (pose === 'up') { if (held) dots(f, held.up, dx, uy); dots(f, held ? ARM_ONLY(ARM_UP) : ARM_UP, dx, uy); }
  else if (pose === 'strike') { if (held) dots(f, held.strike, dx, uy); dots(f, held ? ARM_ONLY(ARM_STRIKE) : ARM_STRIKE, dx, uy); }
  else { dots(f, held ? held.carry : SWORD, arm + dx, uy); stamp(f, NEAR_ARM, 12 + arm + dx, 13 + uy); }
  outline(f);
  return f;
}
// seen from behind, on the ladder: a = which hand is reaching up
function climbFrame(a) {
  const f = newFrame(32, 32), L = LOOK, legs = L.leg || LEG, drop = 11 - legs.length, back = L.leg === LEG_BONE ? LEG_BONE.map((r) => r.slice(0, 3)) : LEG_BACK.slice(drop);
  const arm = (x, top) => { for (let y = top + 2; y <= 13 + drop; y++) { px(f, x, y, 'u'); px(f, x + 1, y, 't'); } px(f, x, top, 's'); px(f, x + 1, top, 'S'); px(f, x, top + 1, 's'); px(f, x + 1, top + 1, 's'); };
  stamp(f, back, 10, (a ? 17 : 19) + drop); stamp(f, back, 13, (a ? 19 : 17) + drop);
  stamp(f, LANTERN, 17, 15 + drop);
  stamp(f, TORSO_BACK, 10, 12 + drop);
  if (L.robe) stamp(f, ROBE, 10, 20 + drop);
  stamp(f, PACK, 11, 12 + drop);
  arm(8, (a ? 5 : 8) + drop); arm(16, (a ? 8 : 5) + drop);
  stamp(f, backOf(HEADS[L.head], L.bare), 8, 2 + drop);
  dots(f, [[9, 11, 'g'], [9, 10, 'g'], [8, 9, 'n']], 0, drop);        // sword hilt over the shoulder
  outline(f);
  return f;
}
// The innkeeper and the shopkeepers: the same build as an adventurer, in an apron, with empty hands.
// hats, drawn over the head: 1 to 3 from dark to light, 4 the band, 5 a veil or a badge
const HATS = {
  straw: ['....2333....', '...233332...', '...444444...', '.2233333322.', '112222222211'],
  veil: ['....2333....', '...233332...', '...444444...', '.2233333322.', '112222222211', '.5.5.5.5.5..', '..5.5.5.5.5.', '.5.5.5.5.5..', '..5.5.5.5.5.', '.5.5.5.5.5..'],
  post: ['............', '...2223322..', '..222533322.', '..444444444.', '..11....1111'],
  beret: ['.....1......', '..22333332..', '.2223333332.', '..222222222.', '............'],
  hood: ['....2222....', '..22333332..', '.2233333332.', '.223222222..', '.232........', '.232........', '.232........', '.2322.......', '..2232......'],
  tricorn: ['.3........3.', '.23..22..32.', '.2233553322.', '..24444442..', '...111111...'],
  bandana: ['............', '...222222...', '..23253253..', '.2222222222.', '12..........', '.12.........'],
};
// look: { head, torso, leg, moustache, apron: [edge, middle], hat: [which, colours 1 to 5] }
function makeKeeper(id = 'keeper', colours = { j: '#4c4c58', h: '#8a8a96', H: '#b4b4c0', u: '#5a4030', t: '#7a5638', T: '#96704a', q: '#5a4030', r: '#7a5638', R: '#96704a', p: '#4a4038', P: '#665a4e' }, look = { moustache: true }) {
  SWAP = Object.fromEntries(Object.entries({ ...colours, ...(look.apron ? { 6: look.apron[0], 7: look.apron[1] } : {}), ...(look.hat ? Object.fromEntries(look.hat[1].map((v, i) => [i + 1, v])) : {}) }).map(([k, v]) => [k, hex(v)]));
  const broad = look.torso === TORSO_BROAD, head = HEADS[look.head || 'plain'];
  const frames = [0, 1].map((dy) => {
    const f = newFrame(32, 32);
    for (let y = 13; y <= 18; y++) { px(f, 16, y + dy, 'u', { dark: true }); px(f, 17, y + dy, 't', { dark: true }); }
    px(f, 16, 19 + dy, 's', { dark: true }); px(f, 17, 19 + dy, 'd', { dark: true });
    stamp(f, look.leg || LEG, 13, 19, { dark: true }); stamp(f, look.leg || LEG, 10, 19);
    stamp(f, look.torso || TORSO, broad ? 9 : 10, 12 + dy);
    if (look.apron || !look.hat) for (let y = 14; y <= 20; y++) for (let x = 11; x <= 14; x++) px(f, x, y + dy, y === 14 || x === 11 ? '6' : '7');      // apron
    if (MANE[look.head]) stamp(f, MANE[look.head], 8, 12 + dy);
    stamp(f, head, 9, 2 + dy);
    if (BEARD[look.head]) stamp(f, BEARD[look.head], 9, 12 + dy);
    if (look.moustache) dots(f, [[13, 10, 'h'], [14, 10, 'H'], [15, 10, 'h'], [14, 11, 'h']], 0, dy);
    if (look.hat) stamp(f, HATS[look.hat[0]], 8, dy);
    if (look.extra) look.extra(f, dy);
    stamp(f, NEAR_ARM, 12, 13 + dy);
    outline(f); return f;
  });
  SWAP = null;
  saveSheet(id, frames, { anchorX: 13, baseline: 30, anims: { idle: { frames: [0, 0, 1, 1], fps: 3 } } });
}
// ── things for sale: one 16×16 picture each, side by side in sprites/goods.png ──
// Shapes are typed with a few letters: 1 2 3 the main material from dark to light, 4 5 6 a second
// one, 7 a bright spot. Each item then names its shape and its colours.
const GOODS_SHAPE = {
  net: ['........6666....', '......666.3655..', '.....663.3.3.5..', '.....63.3.3.3.5.', '....66.3.3.3.34.', '....6.3.3.3.3.44', '....63.3.3.3.344', '....663.3.3.3.4.', '.....5.3.3.3.44.', '....654.3.3.44..', '...6545544444...', '..654...444.....', '.654............', '654.............', '.5..............', '4...............'],
  cage: ['......3333......', '.....3....3.....', '.....2....2.....', '.33333333333333.', '.22222222222222.', '.2..3..3..3...2.', '.2..3..3..3...2.', '.2..3663663...2.', '.2..35535535..2.', '.2..35735735..2.', '.2..35435435..2.', '.2..34434434..2.', '.2..3443443...2.', '.22222222222222.', '.11111111111111.', '................'],
  pellet: ['................', '................', '............7...', '...........777..', '.....333....7...', '..7.37322.......', '....33222.......', '....22221.......', '.....111........', '...333..333.....', '..3732237322....', '..3322233222....', '..2222122221....', '...111..111.....', '................', '................'],
  sword: ['..............33', '.............323', '............323.', '...........323..', '..........323...', '.........323....', '........323.....', '.......323......', '..4...323.......', '..54.323........', '...5432.........', '....45..........', '...5.54.........', '..45..54........', '.64.............', '.6..............'],
  dagger: ['................', '................', '...........33...', '..........323...', '.........323....', '........323.....', '.......323......', '..4...323.......', '..54.323........', '...5432.........', '....45..........', '...5454.........', '..45..54........', '.64.............', '.6..............', '................'],
  club: ['.........22222..', '........2333322.', '.......223333322', '.......233333322', '.......223332221', '......2233322211', '......223222211.', '.....22222111...', '.....22211......', '....2211........', '...2221.........', '...221..........', '..221...........', '.4454...........', '.454............', '.44.............'],
  mace: ['........3..3....', '.......3222223..', '........233322..', '......322333223.', '.......2233222..', '.......122222113', '......3.122211..', '.......4311113..', '......454..3....', '.....454........', '....454.........', '...454..........', '..454...........', '.6664...........', '.666............', '.66.............'],
  hammer: ['.......333......', '......33222.....', '.....3322222....', '....332222222...', '....122222222233', '.....12222222223', '......1222222221', '.......42222221.', '......454122211.', '.....454..1211..', '....454....11...', '...454..........', '..454...........', '.6664...........', '.666............', '.66.............'],
  spear: ['.............333', '............3323', '...........33223', '..........33222.', '..........3222..', '.........4621...', '........4566....', '.......454......', '......454.......', '.....454........', '....454.........', '...454..........', '..454...........', '.454............', '454.............', '44..............'],
  pike: ['..............33', '............3332', '.......33..3323.', '.......323.323..', '........322323..', '.........3222...', '........462233..', '.......456.3223.', '......454...33..', '.....454........', '....454.........', '...454..........', '..454...........', '.454............', '454.............', '44..............'],
  stone: ['................', '................', '................', '................', '...........3333.', '........3333222.', '.....3333222211.', '..33332222211...', '.3322222211.....', '.22222211.......', '.222211.........', '.1111...........', '................', '................', '................', '................'],
  jerkin: ['................', '...222....222...', '..23322..22322..', '.2333322223332..', '.23323333332332.', '.22.2323323.22..', '....2333332.....', '....2323323.....', '....2333332.....', '....4456544.....', '....2333332.....', '....2323323.....', '....2333332.....', '....1222221.....', '................', '................'],
  shield: ['................', '....444444......', '..4433333344....', '.443332233344...', '.433322223334...', '4433222222334...', '4332224622233...', '4322246662223...', '4322246662223...', '4332224622233...', '4433222222334...', '.433322223334...', '.443332233344...', '..4433333344....', '....444444......', '................'],
  cap: ['................', '................', '................', '................', '......2222......', '....22333322....', '...2333333322...', '...2333222332...', '..23332222233...', '..2222222222222.', '.44444444444445.', '.111........11..', '..11........11..', '................', '................', '................'],
  helm: ['................', '.......44.......', '......4554......', '.....223322.....', '...2233333322...', '...2333333322...', '..233373333322..', '..233333333322..', '..222222222222..', '..4444444444444.', '..22211.111.22..', '..2221..1...22..', '..2222..1..222..', '...222..1..22...', '....22.....2....', '................'],
  mask: ['................', '................', '................', '..4..........4..', '..44.222222.44..', '...42333333244..', '...2377227732...', '...2377227732...', '...2333333332...', '...12355553321..', '....13566531....', '....15666651....', '.....156651.....', '......1551......', '................', '................'],
  gloves: ['................', '................', '..2.2.2.........', '..2323232.......', '..23232322......', '..233333232.2...', '..233333332.232.', '..233333322.232.', '...23333321.232.', '...2333321..22..', '...222222.......', '...444444.......', '...455554.......', '...444444.......', '................', '................'],
  boots: ['................', '................', '....4444........', '....4554........', '....2332.4444...', '....2332.4554...', '....2332.2332...', '....2332.2332...', '....233222332...', '....233332332...', '....2333332332..', '....22222233332.', '....11111223333.', '.........222222.', '.........111111.', '................'],
  studs: ['................', '................', '....4444........', '....4554........', '....2332.4444...', '....2732.4554...', '....2332.2332...', '....2732.2732...', '....233222332...', '....273332732...', '....2333332332..', '....22222237372.', '....71717223333.', '.........222222.', '.........717171.', '................'],
  coin: ['................', '................', '......2222......', '....22333322....', '...2333333332...', '...2332222332...', '..233324423322..', '..233245542332..', '..233245542332..', '..233324423322..', '...2332222332...', '...1333333331...', '....11333311....', '......1111......', '................', '................'],
  spyglass: ['................', '................', '............33..', '...........3773.', '.........222773.', '........233223..', '.......233222...', '......442222....', '.....45544......', '....23324.......', '...2332.........', '..4422..........', '..454...........', '...4............', '................', '................'],
  scarf: ['................', '................', '....222222......', '..2233333322....', '..2332222332....', '..222....2322...', '..23322223332...', '...2233333322...', '.....2444432....', '.....2333322....', '.....2444422....', '.....23332......', '.....24442......', '.....23332......', '.....3.3.3......', '................'],
  guide: ['................', '................', '...2222222222...', '...2333333332...', '...2345554332...', '...2354745332...', '...2354445332...', '...2345554332...', '...2333333332...', '...2344444332...', '...2333333332...', '...2333333332...', '...1222222222...', '...1777777772...', '...1111111111...', '................'],
  purse: ['................', '................', '......4..4......', '.....4.44.4.....', '......2332......', '......4444......', '.....233332.....', '....23333332....', '...2333333332...', '...2333553332...', '...2335665332...', '...2333553332...', '...1233333321...', '....11222211....', '................', '................'],
  bottle: ['................', '......444.......', '......455.......', '......444.......', '......776.......', '......776.......', '.....77766......', '....7777766.....', '...773333766....', '...733333336....', '...727333326....', '...723333226....', '...622332226....', '....6222226.....', '.....66666......', '................'],
  vial: ['................', '......444.......', '......455.......', '.....66666......', '......776.......', '....7777766.....', '...733333336....', '...733333336....', '...737333326....', '...733333226....', '...733332226....', '...733222226....', '...612222216....', '....6666666.....', '................', '................'],
  tea: ['................', '.....7...7......', '......7...7.....', '.....7...7......', '................', '..44444444444...', '..4333333334.44.', '..5444444445..4.', '..5555555554..4.', '..555555555444..', '..155555554.....', '...1555554......', '....11144.......', '..66666666666...', '...666666666....', '................'],
  pack: ['................', '.....4444.......', '....4....4......', '...22222222.....', '..2333333332....', '..2333333332....', '..2222222222....', '..4444554444....', '..2333553332.2..', '..233333333222..', '..23322223322...', '..233233233222..', '..2332222332....', '..1333333331....', '...11111111.....', '................'],
};
// More shapes, typed without the empty border: each is centred in its 16 by 16 square.
const boxed = (rows) => { const w = Math.max(...rows.map((r) => r.length)), l = Math.floor((16 - w) / 2), t = Math.floor((16 - rows.length) / 2), out = Array.from({ length: 16 }, () => '.'.repeat(16)); rows.forEach((r, i) => { out[t + i] = ('.'.repeat(l) + r).padEnd(16, '.'); }); return out; };
Object.assign(GOODS_SHAPE, Object.fromEntries(Object.entries({
  cloak: ['....2222....', '...233332...', '..23311332..', '..23111132..', '..22455422..', '.2334664332.', '.2332112332.', '.2332112332.', '233321123332', '233321123332', '232321123232', '232332132232', '122122112212'],
  patch: ['....2222....', '...233332...', '..23311332..', '..23111132..', '..22455422..', '.2554664332.', '.2552112662.', '.2332112662.', '233321123332', '277321125532', '277321125532', '233332133232', '122122112212'],
  belt: ['................', '................', '................', '................', '.2222222222222..', '233333444433332.', '2322334554332322', '2322334554332332', '233333444433332.', '.2222222222222..', '................', '................', '................', '................', '................', '................'],
  horseshoe: ['..22222..', '.2333332.', '233222332', '237...732', '232...232', '232...232', '237...732', '.232.232.', '.232.232.', '.444.444.'],
  locket: ['..4.....4..', '.4.......4.', '.4.......4.', '..4.....4..', '...4.4.4...', '....454....', '...22222...', '..2373332..', '.237667332.', '.233666332.', '..2336332..', '...12321...', '....111....'],
  lockbox: ['.22222222222.', '2333333333332', '2373333333332', '4444455544444', '2333356533332', '2333355533332', '2333333333332', '2322222222232', '2111111111112', '44.........44'],
  compass: ['...22222...', '.223333322.', '.237777732.', '23777477732', '23777447732', '23776547732', '23776657732', '23777677732', '.237777732.', '.223333322.', '...11111...'],
  feather: ['..........33', '.......33373', '.....3337732', '....33777322', '...33773322.', '..33773322..', '..3773322...', '.37733221...', '.3732211....', '.43221......', '.45.1.......', '45..........', '4...........'],
  bell: ['....44....', '....55....', '...2332...', '..237332..', '..237332..', '..233332..', '.23733332.', '.23333332.', '2333333332', '1222222221', '....55....'],
  brim: ['.....2222.....', '....233332....', '....233332....', '...44444444...', '.222333333222.', '23333333333332', '.122222222221.', '..7.7.77.7.7..', '..77.7..7.77..', '..7.7.77.7.7..', '...7.7..7.7...'],
  ring: ['....77....', '...7667...', '...6776...', '..226622..', '.22333322.', '.232..232.', '232....232', '232....232', '.232..232.', '.22333322.', '...1111...'],
  // finds
  shroom: ['...22222...', '.223373322.', '23733333732', '23333733332', '.222222222.', '...45654...', '....454....', '....454....', '...45654...'],
  shard: ['....33....', '...3732...', '...3732.3.', '.3.373232.', '3323732322', '3723732372', '3723732372', '2223732221', '.12222221.'],
  shell: ['...22222...', '..2334332..', '.233747332.', '23373433732', '23333433332', '23733433372', '.233343332.', '.123343321.', '..1224221..', '...11111...'],
  batwing: ['2...........', '232222......', '2333333322..', '.23323323322', '.233233233.2', '..2332332332', '..233.23323.', '...23..232..', '...2....2...'],
  silk: ['..444444..', '..455554..', '.23323332.', '2333233332', '2332333232', '2323332332', '2333233332', '.23323332.', '..455554..', '..444444..'],
  beewing: ['......2222..', '....2237372.', '...23373372.', '..233373732.', '.2333733732.', '.237373372..', '2337337322..', '23373322....', '.23322......', '..44........'],
  hide: ['.22......22.', '232222222232', '.2333373332.', '.2373333332.', '..23333732..', '..23733332..', '.2333333332.', '.2333733372.', '232222222232', '.22......22.'],
  claw: ['...2222.22..', '..23732.232.', '.237332.2332', '.23332..2332', '.23332.23332', '.2333323332.', '..23333332..', '...123321...', '....4554....', '....4444....'],
  scale: ['.....33.....', '....3773....', '...377333...', '..37733332..', '..37333322..', '.3733333222.', '.3333332222.', '.2333322221.', '..22222211..', '...211111...', '.....11.....'],
  lens: ['...22222...', '.227777722.', '.277333372.', '27733333372', '27333333332', '27333333332', '23333333732', '.233333772.', '.223777322.', '...22222...'],
  letter: ['222222222222', '233333333332', '223333333322', '232333333232', '233233332332', '233324423332', '233344443332', '233334433332', '222222222222'],
  parcel: ['...44..44...', '..4554454...', '222224422222', '233335533332', '233335533332', '444445544444', '233335533332', '233335533332', '233335533332', '122222222221'],
  mailbag: ['..44444444..', '.4........4.', '4..222222..4', '422333333224', '.2333333332.', '233333333332', '222222222222', '233335533332', '233335533332', '233333333332', '.1222222221.'],
  hen: ['.44.........', '.344........', '3333......3.', '3733.....332', '53333..33332', '4.3333333332', '..3332233322', '..233222232.', '...23333322.', '....22222...', '....5..5....', '...55.55....'],
  honey: ['...22222...', '..2332332..', '.233223322.', '23344233442', '23455324552', '.244223442.', '.233233233.', '..22332332.', '...1222221.', '....55.....', '....55.....'],
  jar: ['..444444..', '..455554..', '..777777..', '.73333337.', '7333733336', '7377773336', '7337777336', '7333733326', '7333333226', '7233332226', '.66666666.'],
  cog: ['....2332....', '.22.2332.22.', '.2332332332.', '..23333332..', '223332233322', '333321123333', '333321123333', '223332233322', '..23333332..', '.2332332332.', '.22.2332.22.', '....2332....'],
  seed: ['.....4.....', '....45.....', '...45...4..', '...222..5..', '..23732.5..', '.2377732...', '.2377332...', '.2333322...', '..23322....', '...222.....'],
  apple: ['.....4.....', '.....4.55..', '..22.4555..', '.2332432...', '2373333332.', '2733333332.', '2733333322.', '2333333322.', '2333333221.', '.23333221..', '..212211...'],
  snail: ['....22222...', '...2333332..', '..233222332.', '..232332232.', '..232322232.', '..233223332.', '5.523333324.', '55.444444444', '5544444444..', '.4444444444.'],
  crate: ['222222222222', '233333333332', '233222222332', '222422222422', '233423324332', '233342243332', '233334433332', '233342243332', '233423324332', '222222222222', '233333333332', '111111111111'],
  carved: ['...22222...', '..2333332..', '.233333332.', '.234444432.', '23433333432', '23434443432', '23434343432', '23434344432', '23433333332', '23344444432', '23333333332', '12222222221'],
  rose: ['...2232....', '..233732...', '.23722332..', '.23273232..', '.23322332..', '..2333322..', '...2222....', '....45.....', '.55.4......', '.5545.55...', '....4555...', '....4......'],
  clay: ['....2222....', '..22333322..', '.2337333332.', '233333333322', '233333332222', '123333222221', '.1111111111.'],
  chalk: ['.........333', '.......33733', '......337332', '....33733322', '...337333221', '.33733332211', '3373333221..', '333332221...', '.2222211....', '..1111......'],
  brick: ['..3333333333', '.33333333332', '333333333322', '222222222122', '237223222122', '222222322122', '223222222121', '22222722211.', '1111111111..'],
}).map(([k, rows]) => [k, boxed(rows)])));
const METAL = { fire: ['#8a2a10', '#e8602a', '#ffc070'], sun: ['#8a7400', '#f0cc28', '#fff8a8'], iron: ['#4a4a5c', '#8a8aa0', '#c8c8da'], steel: ['#4a6088', '#8fb0dc', '#e6f2ff'], wood: ['#54341e', '#8a5c38', '#b98652'], grip: ['#4a2c18', '#7a4a28', '#c99a3e'], gold: ['#8a5a10', '#e0a020', '#ffe070'], leather: ['#5a3820', '#8f5c34', '#be8650'], glass: ['#8fb8c8', '#8fb8c8', '#5f8296'] };
const GOODS = {
  atk: ['stone', ['#50506a', '#7f7f9a', '#b4b4ca']], hp: ['jerkin', ['#7a3a1c', '#a8562a', '#d88448'], METAL.grip], def: ['shield', ['#2a4a80', '#3f6fb0', '#6a9ae0'], ['#6a6a7c', '#c8c8da', '#ffd27a']],
  club: ['club', METAL.wood, METAL.leather], spear: ['spear', METAL.iron, METAL.wood], sword: ['sword', ['#7a3a1c', '#9c8a86', '#c8b8ae'], METAL.grip],
  ironSword: ['sword', METAL.iron, METAL.grip], mace: ['mace', METAL.iron, ['#6a4426', '#8a5c38', '#4a2c18']], boarSpear: ['pike', METAL.iron, ['#6a4426', '#9a6a40', '#c93c2c']], dagger: ['dagger', METAL.steel, ['#5a1f5a', '#a03aa0', '#ffd27a']],
  steelSword: ['sword', METAL.steel, ['#1f3a7a', '#f2c052', '#ff5a6e']], hammer: ['hammer', METAL.steel, ['#54341e', '#8a5c38', '#c93c2c']], pike: ['pike', METAL.steel, ['#3a2e52', '#5a4c86', '#ffd27a']],
  rapier: ['dagger', METAL.steel, ['#1f5a4a', '#3aa088', '#ffd27a']],
  fireSword: ['sword', METAL.fire, ['#3a1a3a', '#3a5ab8', '#8ac4ff']], fireMaul: ['hammer', METAL.fire, ['#3a1a3a', '#5a3a6a', '#3a5ab8']], fireLance: ['pike', METAL.fire, ['#2a2a52', '#3a5ab8', '#8ac4ff']],
  sunSword: ['sword', METAL.sun, ['#3a2468', '#8c5cd8', '#d8b8ff']], sunHammer: ['hammer', METAL.sun, ['#3a2468', '#6a48a8', '#8c5cd8']], sunLance: ['pike', METAL.sun, ['#3a2468', '#8c5cd8', '#d8b8ff']],
  steelHelm: ['helm', METAL.steel, ['#1f3a7a', '#4a7ad0', '#4a7ad0']], fireHelm: ['helm', METAL.fire, ['#1f2a6a', '#3a5ab8', '#3a5ab8']], sunHelm: ['helm', METAL.sun, ['#4a2c88', '#8c5cd8', '#8c5cd8']],
  steelGrips: ['gloves', METAL.steel, ['#1f3a7a', '#f2c052', '#f2c052']], fireGrips: ['gloves', METAL.fire, ['#1f2a6a', '#8ac4ff', '#8ac4ff']], sunGrips: ['gloves', METAL.sun, ['#4a2c88', '#d8b8ff', '#d8b8ff']],
  softBoots: ['boots', ['#3a5a3a', '#5a8a54', '#8ac07e'], ['#4a2c18', '#e8d8b0', '#e8d8b0']], steelBoots: ['boots', METAL.steel, ['#1f3a7a', '#f2c052', '#f2c052']], fireBoots: ['boots', METAL.fire, ['#1f2a6a', '#8ac4ff', '#8ac4ff']], sunBoots: ['boots', METAL.sun, ['#4a2c88', '#d8b8ff', '#d8b8ff']],
  cloak: ['cloak', ['#5a5468', '#8a8498', '#b4aec4'], METAL.grip], quilt: ['cloak', ['#2a5a4a', '#3f8a70', '#6cc0a0'], METAL.grip], waxed: ['cloak', ['#8a6414', '#c89a2a', '#eec858'], ['#3a2a14', '#5a4420', '#2a2a2a']],
  fireCloak: ['cloak', ['#1f2a6a', '#3450b0', '#6a8ae8'], ['#8a2a10', '#e8602a', '#ffc070']], lampCloak: ['cloak', ['#5a3a8a', '#8c68c4', '#c0a0ee'], ['#8a7400', '#f4e468', '#fffcc0']], sunCloak: ['cloak', ['#a88a00', '#eccc3c', '#fff49a'], ['#4a2c88', '#8c5cd8', '#d8b8ff']],
  horseshoe: ['horseshoe', ['#5a6070', '#a8b0c4', '#eef2ff'], ['#6a6a7c', '#8a8aa0', '#8a8aa0'], '#4a4a5c'], locket: ['locket', ['#a82a4a', '#e0486a', '#ff8aa0'], ['#8a5a10', '#ffd27a', '#fff6e0'], '#ffffff'], lockbox: ['lockbox', ['#34343f', '#6a6a7c', '#9a9ab0'], ['#8a5a10', '#ffd27a', '#2a1a0a'], '#e6e6f4'],
  compass: ['compass', ['#8a5a10', '#d89a30', '#ffd878'], ['#c83020', '#3a3a4a', '#2a50a0'], '#f6efd8'], feather: ['feather', ['#a82a10', '#f0641c', '#ffb030'], ['#8a5a10', '#c99a3e', '#c99a3e'], '#fff08a'],
  bell: ['bell', METAL.gold, ['#6a3a14', '#a8642a', '#a8642a'], '#fff8d0'], honeyCap: ['brim', ['#a87a28', '#d8a848', '#f4d488'], ['#3a2a14', '#3a2a14', '#3a2a14'], '#b8b4a8'], pathBoots: ['boots', ['#1f4a6a', '#3a7aa8', '#6ab4e0'], ['#8a5a10', '#ffd27a', '#ffd27a']],
  patchCloak: ['patch', ['#7a2a4a', '#b04a70', '#d87a9c'], ['#4a2c18', '#4aa0a0', '#e8b040'], '#7ab85a'], ring: ['ring', METAL.gold, ['#4a2c88', '#8c5cd8', '#b88af8'], '#e8d8ff'],
  cool: ['vial', ['#2a6ab8', '#4a9ae8', '#a0d4ff'], ['#8a5c38', '#b98652', '#6f94a8'], '#e6f6ff'], rock: ['bottle', ['#4a4a60', '#7a7a94', '#c4c4d6'], ['#8a5a10', '#ffd27a', '#6f94a8'], '#e6f6ff'], blaze: ['bottle', ['#b82a0a', '#ff6a10', '#ffc040'], ['#8a5a10', '#ffd27a', '#6f94a8'], '#e6f6ff'],
  giant: ['bottle', ['#5a2e14', '#9a5622', '#d08c44'], ['#8a5a10', '#ffd27a', '#6f94a8'], '#e6f6ff'], hero: ['bottle', ['#a88a00', '#f4cc20', '#fff8a0'], ['#4a2c88', '#8c5cd8', '#8c5cd8'], '#fffde6'],
  'find:glowcap': ['shroom', ['#138a70', '#22c8a0', '#7affdc'], ['#a89a88', '#d9d0c2', '#f0e8dc'], '#d8fff4'], 'find:crystal shard': ['shard', ['#1f6aa0', '#3aa8e0', '#7ad8ff'], undefined, '#e0f8ff'], 'find:beetle shell': ['shell', ['#2a3a1c', '#5a7a30', '#8ab04a'], ['#2a3a1c', '#2a3a1c', '#2a3a1c'], '#d0f08a'],
  'find:bat wing': ['batwing', ['#2a2238', '#4a3c66', '#7a68a0'], undefined, '#a894d0'], 'find:spider silk': ['silk', ['#9a96b0', '#d0cce0', '#f8f6ff'], ['#6a4426', '#a8744a', '#a8744a']], 'find:spore cap': ['shroom', ['#9a3a70', '#d85a9c', '#ff94c8'], ['#a89a88', '#d9d0c2', '#f0e8dc'], '#e8ff9a'],
  'find:wasp wing': ['beewing', ['#a88a5a', '#e0b8a0', '#fff0e0'], ['#3a2a14', '#3a2a14', '#3a2a14'], '#ffb8c8'], 'find:frog skin': ['hide', ['#3a6a2a', '#68a848', '#98d070'], undefined, '#ffc890'], 'find:crab claw': ['claw', ['#0f5a5a', '#1f9a94', '#58d8c8'], ['#a8442c', '#e8745a', '#e8745a'], '#d0fff4'],
  'find:fire scale': ['scale', ['#8a2410', '#e0501c', '#ff9a3a'], undefined, '#fff0a0'], 'find:lamp glass': ['lens', ['#7a5ab0', '#a488dc', '#f0e090'], undefined, '#fffce0'], 'find:golem brick': ['brick', ['#8a7420', '#d0b038', '#f4e070'], undefined, '#8c5cd8'],
  'q:letter': ['letter', ['#8a7a5a', '#c4b48a', '#f6efd8'], ['#a82a2a', '#d84a3a', '#d84a3a']], 'q:parcel': ['parcel', ['#6a4426', '#a8744a', '#cfa070'], ['#a82a2a', '#e0503a', '#e0503a']], 'q:mailbag': ['mailbag', ['#14224a', '#2f5ab8', '#5a8ae8'], ['#6a4426', '#ffd27a', '#ffd27a']],
  'q:hen': ['hen', ['#a86a3a', '#d8a070', '#fbf0e0'], ['#c82a2a', '#f0a020', '#f0a020'], '#1a1a22'], 'q:honey': ['honey', ['#a86a10', '#d89420', '#ffc84a'], ['#8a4a08', '#ffe890', '#ffe890']], 'q:jar': ['jar', ['#d89a30', '#f0bc50', '#ffe090'], ['#c8506a', '#f08aa0', '#8fb8c8'], '#fffbe0'],
  'q:cog': ['cog', ['#6a4a10', '#b8862a', '#f0c45a']], 'q:seed': ['seed', ['#2a8a50', '#4ad884', '#a8ffc4'], ['#3a6a2a', '#8ad060', '#8ad060'], '#f4fff0'], 'q:apple': ['apple', ['#a8740a', '#e8b020', '#ffe060'], ['#5a3820', '#6ab040', '#6ab040'], '#fffce0'], 'q:blue': ['shroom', ['#1f4ab0', '#3a78f0', '#80b4ff'], ['#a89a88', '#d9d0c2', '#f0e8dc'], '#e0f0ff'],
  'q:snail': ['snail', ['#7a4a2a', '#b87a48', '#e8b880'], ['#8aa05a', '#b4c884', '#b4c884']], 'q:book': ['guide', ['#4a1f5a', '#7a3a90', '#a860c0'], ['#ffd27a', '#f2c052', '#f2c052'], '#f6efd8'], 'q:crate': ['crate', ['#54341e', '#8a5c38', '#c0905c'], ['#3a2414', '#3a2414', '#3a2414']], 'q:stone': ['carved', ['#4a4a60', '#74748c', '#a4a4bc'], ['#3af0d0', '#3af0d0', '#3af0d0']],
  'q:rose': ['rose', ['#8a1030', '#d02850', '#ff6a88'], ['#2f6a2a', '#5aa84e', '#5aa84e'], '#ffc0d0'], 'q:clay': ['clay', ['#1f4a8a', '#3a78c8', '#70aef0'], undefined, '#c0e0ff'], 'q:chalk': ['chalk', ['#a88a10', '#e8cc30', '#fff070'], undefined, '#fffce0'],
  cap: ['cap', METAL.leather, ['#4a2c18', '#c99a3e', '#c99a3e']], mask: ['mask', ['#3a5a4a', '#5a8a6a', '#8ac49a'], ['#4a2c18', '#6a6a7c', '#b4b4ca'], '#9ff4ff'], helm: ['helm', METAL.iron, ['#8a2620', '#e0543a', '#e0543a'], '#ffffff'],
  gloves: ['gloves', METAL.leather, ['#2a4a80', '#6a9ae0', '#6a9ae0']], gauntlets: ['gloves', METAL.iron, ['#8a5a10', '#ffd27a', '#ffd27a']],
  boots: ['boots', METAL.leather, ['#4a2c18', '#e0b070', '#e0b070']], studs: ['studs', ['#2a2a3a', '#4a4a60', '#70708c'], ['#1a1a26', '#8a8aa0', '#8a8aa0'], '#e6f2ff'],
  coin: ['coin', METAL.gold, ['#b87a14', '#8a5a10', '#8a5a10']], spyglass: ['spyglass', ['#6a3a14', '#a8642a', '#d89a50'], ['#8a5a10', '#ffd27a', '#ffd27a'], '#9ff4ff'], scarf: ['scarf', ['#8e2620', '#c93c2c', '#ee6a4e'], ['#f7d560', '#f7d560', '#f7d560']],
  guide: ['guide', ['#1f4a3a', '#2f7a5a', '#4aa87a'], ['#ffd27a', '#f2c052', '#f2c052'], '#f6efd8'], purse: ['purse', ['#4a2a5a', '#7a4a90', '#a878c0'], ['#f2c052', '#ffd27a', '#fff0b8']],
  potion: ['bottle', ['#a82a4a', '#e0486a', '#ff8aa0'], ['#8a5c38', '#b98652', '#6f94a8'], '#e6f6ff'],
  stone: ['vial', ['#5a5a70', '#8a8aa0', '#c4c4d6'], ['#8a5c38', '#b98652', '#6f94a8'], '#e6f6ff'], fire: ['vial', ['#c8401a', '#ff7a20', '#ffc850'], ['#8a5c38', '#b98652', '#6f94a8'], '#e6f6ff'],
  bear: ['vial', ['#6a3a1c', '#a8622a', '#d89a50'], ['#8a5c38', '#b98652', '#6f94a8'], '#e6f6ff'], swift: ['vial', ['#1a8a8a', '#2ad6c8', '#9ff4ea'], ['#8a5c38', '#b98652', '#6f94a8'], '#e6f6ff'],
  clear: ['tea', ['#4a8a3a', '#74b85a', '#a8e08a'], ['#e6e2ee', '#c4c0d4', '#9a97ad'], '#d8d4e6'], calm: ['tea', ['#7a4fb0', '#a07adf', '#c8a8f4'], ['#f2dcc0', '#d8b48a', '#a87a50'], '#d8d4e6'],
  pack: ['pack', ['#5a4a20', '#8a7434', '#b89e54'], ['#54341e', '#f2c052', '#f2c052']],
  belt: ['belt', ['#4a2a14', '#7a4a24', '#a8703c'], ['#8a5a10', '#f2c052', '#fff0b8']],
  // the monster hunter's: a hoop net, a cage with something in it, glowing pellets (new ones go on the end, so the others keep their places)
  net: ['net', ['#8a7a4a', '#c8b47a', '#f0e4b0'], ['#4a2c18', '#8a5c38', '#c0905c']],
  cage: ['cage', ['#3a3a4c', '#6a6a80', '#a8a8c0'], ['#2a7a3a', '#5ac85a', '#9af09a'], '#fff7d0'],
  pellet: ['pellet', ['#7a4a08', '#d89a20', '#ffe090'], undefined, '#fffbe8'],
};
function makeGoods() {
  const ids = Object.keys(GOODS), frames = ids.map((id) => {
    const [shape, main, second = main, bright = '#ffffff'] = GOODS[id], f = newFrame(18, 18), cols = { 1: main[0], 2: main[1], 3: main[2], 4: second[0], 5: second[1], 6: second[2], 7: bright };
    if (GOODS_SHAPE[shape].length !== 16 || GOODS_SHAPE[shape].some((r) => r.length !== 16)) console.warn('goods: wrong size', shape, GOODS_SHAPE[shape].map((r) => r.length).join());
    SWAP = Object.fromEntries(Object.entries(cols).map(([k, v]) => [k, hex(v)])); stamp(f, GOODS_SHAPE[shape], 1, 1); SWAP = null; outline(f); return f;
  });
  const w = 18, W = w * frames.length, sheet = new Uint8Array(W * w * 4);
  frames.forEach((f, n) => { for (let y = 0; y < w; y++) sheet.set(f.rgba.subarray(y * w * 4, (y + 1) * w * 4), (y * W + n * w) * 4); });
  savePNG(path.join(OUT, 'sprites', 'goods.png'), W, w, sheet);
  fs.writeFileSync(path.join(OUT, 'sprites', 'goods.json'), JSON.stringify({ size: w, ids }, null, 2));
  // a page of them all for looking over, eight to a row, on the colour of parchment
  const k = 7, per = 8, PW = per * w * k, PH = Math.ceil(ids.length / per) * w * k, big = new Uint8Array(PW * PH * 4);
  for (let i = 0; i < PW * PH; i++) { big[i * 4] = 214; big[i * 4 + 1] = 200; big[i * 4 + 2] = 166; big[i * 4 + 3] = 255; }
  frames.forEach((f, n) => { for (let y = 0; y < w * k; y++) for (let x = 0; x < w * k; x++) { const i = ((y / k | 0) * w + (x / k | 0)) * 4; if (f.rgba[i + 3]) { const q = ((Math.floor(n / per) * w * k + y) * PW + (n % per) * w * k + x) * 4; big[q] = f.rgba[i]; big[q + 1] = f.rgba[i + 1]; big[q + 2] = f.rgba[i + 2]; } } });
  savePNG(path.join(PREVIEW, 'goods.png'), PW, PH, big);
}
// look: { head, torso, leg, robe, bare (no hair on the back of the head), size (1 is the usual height) }
function makeHero(id = 'hero', colours = null, look = {}) {
  SWAP = colours && Object.fromEntries(Object.entries(colours).map(([k, v]) => [k, hex(v)]));
  LOOK = { head: 'plain', ...look };
  const drop = 11 - (LOOK.leg || LEG).length;
  for (const held of ['slash', 'bash', 'stab']) {             // one sheet with the sword, and one each with a club and a spear: <id>_bash, <id>_stab
  HELD = held;
  const frames = [
    heroFrame({ dy: 0, scarf: 0 }), heroFrame({ dy: 0, scarf: 1 }), heroFrame({ dy: 1, scarf: 0 }), heroFrame({ dy: 1, scarf: 1 }),
    heroFrame({ dy: 0, scarf: 0, near: 'fwd', far: 'back', arm: -1 }), heroFrame({ dy: -1, scarf: 1, near: 'stand', far: 'lift' }),
    heroFrame({ dy: 0, scarf: 0, near: 'back', far: 'fwd', arm: 1 }), heroFrame({ dy: -1, scarf: 1, near: 'lift', far: 'stand' }),
    heroFrame({ dx: -1, scarf: 1, pose: 'up', far: 'fwd' }), heroFrame({ dx: 1, scarf: 0, pose: 'strike', near: 'fwd', far: 'back' }), heroFrame({ scarf: 1, arm: 1 }),
    heroFrame({ dx: -1, scarf: 0, hurt: true, near: 'back' }),
    climbFrame(0), climbFrame(1),
    heroFrame({ scarf: 0, pose: 'up' }), heroFrame({ dy: -1, scarf: 1, pose: 'up', near: 'lift' }),
  ];
  saveSheet(held === 'slash' ? id : `${id}_${held}`, frames, {
    anchorX: 13, baseline: 30, light: [21, 17 + drop], pxPerUnit: Math.round(160 / (look.size || 1)) / 10,
    anims: {
      idle: { frames: [0, 1, 0, 1, 2, 3, 2, 3], fps: 4 }, guard: { frames: [2, 3], fps: 5 }, walk: { frames: [4, 5, 6, 7], fps: 11 },
      attack: { frames: [8, 9, 9, 10], fps: 11, once: true }, hurt: { frames: [11], fps: 1 }, fall: { frames: [5], fps: 1 },
      climb: { frames: [12, 13], fps: 6, light: [19, 18 + drop] }, cheer: { frames: [14, 15], fps: 5 }, work: { frames: [2, 3], fps: 6 },
    },
  });
  }
  HELD = 'slash'; SWAP = null; LOOK = { head: 'plain' };
}

// ── creatures and things ──
const SLIME = [
  ['................', '................', '.....aAAAAa.....', '...aAALLAAAAa...', '..aALLAAAAAAAa..', '..AALAAAAAAAAa..', '.aAAAEAAAAEAAAa.', '.aAAAEAAAAEAAaa.', '.aAAAAAAAAAAAaa.', '.caAAAAAAAAAaac.', '..ccaaaaaaaacc..'],
  ['................', '................', '................', '....aAAAAAAa....', '..aAALLAAAAAAa..', '.aAALAAAAAAAAAa.', '.AAAAEAAAAEAAAa.', 'aAAAAEAAAAEAAAaa', 'aAAAAAAAAAAAAAaa', 'caAAAAAAAAAAAaac', '.ccaaaaaaaaaacc.'],
  ['................', '......aAAa......', '....aAALAAAa....', '...aALLAAAAAa...', '...AALAAAAAAa...', '..aAAEAAAEAAAa..', '..aAAEAAAEAAaa..', '..aAAAAAAAAAaa..', '..aAAAAAAAAAaa..', '..caAAAAAAAaac..', '...ccaaaaaacc...'],
];
const SLIMELET = [
  ['...aAAa...', '.aALAAAAa.', '.AAEAAEAa.', 'aAAAAAAAaa', 'caAAAAAaac', '.ccaaaacc.'],
  ['..........', '..aAAAAa..', 'aALAAAAAAa', 'AAAEAAEAAa', 'caAAAAAAac', '.ccaaaacc.'],
];
const BAT_HANG = ['..DD..', '.DBBD.', '.GBBG.', '.GBBG.', '.GBBG.', '.DBBD.', '.BKKB.', '.DBBD.', '..D.D.'];
const BAT_UP = ['G..............G', 'GG....D..D....GG', 'GFG..DBBBBD..GFG', '.GFFGBKBBKBGFFG.', '..GFFBBBBBBFFG..', '...GG.DBBD.GG...', '.......DD.......'];
const BAT_DOWN = ['......D..D......', '.....DBBBBD.....', '..GGGBKBBKBGGG..', '.GFFFBBBBBBFFFG.', 'GFFG..DBBD..GFFG', 'GG.....DD.....GG', 'G..............G'];
const SPIDER = [
  ['.k..........k.', 'k.k..kJJk..k.k', 'k..kkJJJJkk..k', '...kJJJJJJk...', '.kkJZJJJJZJkk.', 'k..kJJJJJJk..k', 'k.k.kJJJJk.k.k', '.k...k..k...k.'],
  ['k............k', '.kk..kJJk..kk.', '...kkJJJJkk...', 'k..kJJJJJJk..k', '.kkJZJJJJZJkk.', '...kJJJJJJk...', '.kk.kJJJJk.kk.', 'k....k..k....k'],
];
const CHEST = [
  ['..bbbbbbbbbb..', '.bNNNNNNNNNNb.', 'bNnNNNNNNNNnNb', 'bggggggggggggb', 'bnnnnnggnnnnnb', 'bNNNNNgYNNNNNb', 'bNnNNNggNNNnNb', 'bNNNNNNNNNNNNb', 'bggggggggggggb', '.bbbbbbbbbbbb.'],
  ['..bbbbbbbbbb..', '.bnnnnnnnnnnb.', '.bNNNNNNNNNNb.', '.bggggggggggb.', 'bbYYYYYYYYYYbb', 'bgYfYYfYYfYYgb', 'bNnNNNggNNNnNb', 'bNNNNNNNNNNNNb', 'bggggggggggggb', '.bbbbbbbbbbbb.'],
];
const COCOON = [
  ['...66...', '...66...', '..6776..', '.677776.', '.67yY76.', '.67Yy76.', '.677776.', '..6776..', '...66...'],
  ['...66...', '...66...', '..6..6..', '.6....6.', '........', '.6......', '......6.', '........', '........'],
];
const SPRING = ['................', '....5.....5.....', '..233333333332..', '.25454454454452.', '.23545445454532.', '..112222222211..', '...1112222111...', '.....122221.....', '......1221......', '......1221......', '.....112211.....', '....11222211....'];

function gridSheet(id, grids, w, h, ox, oy, meta, opts = {}) {
  saveSheet(id, grids.map((g) => { const f = newFrame(w, h); stamp(f, g, typeof ox === 'function' ? ox(g) : ox, oy, opts); outline(f); return f; }), meta);
}

// The boss is too big to type by hand, so it is painted: a jelly dome with crystals growing from its back.
function bossFrame(w, hgt) {
  const f = newFrame(52, 40), cx = 26, base = 38, rx = w / 2, ry = hgt;
  const top = (u) => base + 1 - ry * Math.sqrt(Math.max(0, 1 - u * u));
  // crystals first, so the jelly overlaps their roots
  [[-0.62, 8, 3, '8', '9'], [-0.36, 13, 4, '0', '@'], [-0.08, 10, 3, '8', '9'], [0.16, 7, 3, '0', '@'], [-0.2, 6, 2, '8', '9']].forEach(([u, len, wide, light, dark]) => {
    const bx = Math.round(cx + u * rx), by = Math.round(top(u)) + 2, lean = u * 0.35;
    for (let k = 0; k <= len + 2; k++) {
      const half = Math.max(0, Math.round(wide * (1 - k / (len + 2)) - 0.2)), y = by - k, mid = Math.round(bx + lean * k);
      for (let x = mid - half; x <= mid + half; x++) px(f, x, y, x <= mid ? light : dark);
    }
  });
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const u = (x + 0.5 - cx) / rx, v = (base + 1 - (y + 0.5)) / ry;
    if (v < 0 || u * u + v * v > 1) continue;
    const n = -u * 0.45 + v * 0.8 + (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * 0.14;
    px(f, x, y, v < 0.11 ? 'z' : n > 0.62 ? 'Q' : n > 0.16 ? 'C' : 'l', { glow: 0.2 });
    const hu = u + 0.42, hv = v - 0.66;
    if (hu * hu * 9 + hv * hv * 30 < 0.2) px(f, x, y, 'L', { glow: 0.3 });
  }
  // a face: small angry eyes and a flat mouth, set towards the way it faces
  const ey = Math.round(base - ry * 0.46), ex = [Math.round(cx + rx * 0.06), Math.round(cx + rx * 0.44)];
  for (const x of ex) { for (let k = 0; k < 4; k++) { px(f, x, ey + k, 'E'); px(f, x + 1, ey + k, 'E'); } px(f, x, ey, 'L'); }
  dots(f, [[ex[0] - 1, ey - 2, 'z'], [ex[0], ey - 2, 'z'], [ex[0] + 1, ey - 1, 'z'], [ex[1] + 2, ey - 2, 'z'], [ex[1] + 1, ey - 2, 'z'], [ex[1], ey - 1, 'z']], 0, 0);
  for (let x = ex[0] + 2; x <= ex[1] - 1; x++) px(f, x, ey + 6, 'z');
  outline(f);
  return f;
}

// The sweep of the sword: three frames of a pale crescent.
function slashFrame(a0, a1, thick) {
  const f = newFrame(28, 30), cx = 5, cy = 15;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
    if (ang < a0 || ang > a1) continue;
    const edge = Math.min(ang - a0, a1 - ang) / 28, t = thick * Math.min(1, edge + 0.25);
    if (r > 19 - t && r <= 19) px(f, x, y, r > 18 - t * 0.5 ? 'Y' : 'y');
  }
  return f;
}

function makeCreatures() {
  gridSheet('slime', SLIME, 18, 14, 1, 1, { anchorX: 9, baseline: 12, anims: { idle: { frames: [0, 0, 1, 0], fps: 4 }, hop: { frames: [1, 2, 2, 0], fps: 8 } } }, { glowAll: true });
  gridSheet('slimelet', SLIMELET, 12, 8, 1, 1, { anchorX: 6, baseline: 7, anims: { idle: { frames: [0, 1], fps: 4 }, hop: { frames: [1, 0], fps: 8 } } }, { glowAll: true });
  gridSheet('bat', [BAT_HANG, BAT_UP, BAT_DOWN], 18, 11, (g) => (g === BAT_HANG ? 6 : 1), 1, { anchorX: 9, baseline: 6, anims: { hang: { frames: [0], fps: 1 }, fly: { frames: [1, 2], fps: 10 } } });
  gridSheet('spider', SPIDER, 16, 10, 1, 1, { anchorX: 8, baseline: 5, anims: { idle: { frames: [0, 1], fps: 5 } } });
  gridSheet('chest', CHEST, 16, 12, 1, 1, { anchorX: 8, baseline: 11, anims: { shut: { frames: [0], fps: 1 }, open: { frames: [1], fps: 1 } } });
  gridSheet('cocoon', COCOON, 10, 11, 1, 1, { anchorX: 5, baseline: 1, anims: { full: { frames: [0], fps: 1 }, empty: { frames: [1], fps: 1 } } });
  gridSheet('spring', [SPRING], 18, 14, 1, 1, { anchorX: 9, baseline: 13, anims: { idle: { frames: [0], fps: 1 } } });
  saveSheet('boss', [bossFrame(38, 22), bossFrame(40, 20), bossFrame(46, 14), bossFrame(30, 27), bossFrame(48, 12)],
    { anchorX: 26, baseline: 39, anims: { idle: { frames: [0, 1], fps: 3 }, windup: { frames: [2], fps: 1 }, leap: { frames: [3], fps: 1 }, slam: { frames: [4], fps: 1 } } });
  saveSheet('slash', [slashFrame(-82, -20, 3), slashFrame(-82, 52, 5), slashFrame(-5, 58, 2.5)], { anchorX: 5, baseline: 15, anims: { sweep: { frames: [0, 1, 1, 2], fps: 22, once: true } } });
}



// ── the level 1 area: beetles, sporelings, things to gather, and four painted bosses ──
// Goats, put together from a body, four legs and a head that can be held up, lowered to butt or put down to graze.
// b coat, s its shaded side, d hooves, h horns, e eye, p nose, w beard, q the patch some have on their backs
const GOAT_BODY = ['b...............', 'bb.bbbqqqbbbbb..', '.bbbbqqqqbbbbbb.', '..bbbbqqbbbbbbb.', '..bbbbbbbbbbbbs.', '..sbsssssssssss.'];
const GOAT_HEAD = ['.h..h...', 'h..h....', 'hbhb....', 'sbbbbb..', '.bebbbbp', '.bbbbbb.', '..bw....', '...w....'];
const GOAT_LEGS = [['bb.ss....bb.ss.', 'bb.ss....bb.ss.', 'bb.ss....bb.ss.', 'dd.dd....dd.dd.'], ['bb..ss..bb..ss.', 'bb..ss..bb...ss', 'b...ss.bb....ss', 'd...dd.dd....dd'], ['.bbss.....bbss.', '.bbss.....bbss.', '..bbss...ssbb..', '..dddd...dddd..']];
const GOATS = { goat1: { b: '#f2eee2', s: '#b8b2a6', d: '#4a4038', h: '#a89468', e: '#1a1420', p: '#f0a8a0', w: '#fffdf4', q: '#f2eee2' }, goat2: { b: '#b4743e', s: '#7a4a26', d: '#2a1c14', h: '#e0d0a0', e: '#1a1010', p: '#e8b090', w: '#f4e6c8', q: '#8a5228' }, goat3: { b: '#5a5468', s: '#3a3548', d: '#1c1824', h: '#d8c898', e: '#ffd870', p: '#c89aa8', w: '#f4f0ff', q: '#f4f0ff' },
  goat4: { b: '#e8b860', s: '#b07c34', d: '#5a3a1c', h: '#f4e8c8', e: '#1a1010', p: '#f0a890', w: '#fff6dc', q: '#f8dc9c' }, goat5: { b: '#a8b4cc', s: '#6e7a98', d: '#2c3048', h: '#e8e4d8', e: '#141828', p: '#f4a8c0', w: '#ffffff', q: '#dce6f8' }, goat6: { b: '#6a3a24', s: '#442214', d: '#1c100c', h: '#c8b080', e: '#ffd870', p: '#d88a7a', w: '#f0dcb8', q: '#f0dcb8' } };
function goats() {
  const frame = (legs, hx, hy, by = 0) => { const f = newFrame(30, 24); stamp(f, GOAT_LEGS[legs], 4, 18); stamp(f, GOAT_BODY, 3, 12 + by); stamp(f, GOAT_HEAD, 15 + hx, 5 + hy + by); outline(f); return f; };
  for (const [id, colours] of Object.entries(GOATS)) {
    SWAP = Object.fromEntries(Object.entries(colours).map(([k, v]) => [k, hex(v)]));
    const glow = { ...GLOW }; for (const k of Object.keys(colours)) delete GLOW[k];
    // 0 standing, 1 and 2 walking, 3 grazing, 4 chewing, 5 head down to butt, 6 the butt, 7 up on its toes
    const frames = [frame(0, 0, 0), frame(1, 0, 0), frame(2, 0, 1), frame(0, 2, 10), frame(0, 2, 9), frame(1, -1, 5), frame(2, 4, 5), frame(0, 0, -1, -1)];
    Object.assign(GLOW, glow); SWAP = null;
    saveSheet(id, frames, { anchorX: 13, baseline: 22, anims: { idle: { frames: [0, 0, 0, 7, 0, 0], fps: 2 }, walk: { frames: [0, 1, 0, 2], fps: 7 }, graze: { frames: [3, 4], fps: 3 }, attack: { frames: [5, 5, 6, 6, 0], fps: 14, once: true }, hurt: { frames: [5], fps: 1 }, fall: { frames: [1], fps: 1 }, climb: { frames: [1, 2], fps: 5 }, cheer: { frames: [0, 7], fps: 6 } } });
  }
}
const BEETLE = [
  ['................', '....vUUUUUv.....', '..vUVVVUUUUUv...', '.vUVVUUUUUUUUvW.', '.vUVUUUUUUUUvvWW', 'vUUUUUUUUUUvvyv.', 'vUUUUUUUUUvvvvv.', '.vvvvvvvvvvvvk..', '..k..k...k..k...', '.k...k...k...k..'],
  ['................', '....vUUUUUv.....', '..vUVVVUUUUUv...', '.vUVVUUUUUUUUvW.', '.vUVUUUUUUUUvvWW', 'vUUUUUUUUUUvvyv.', 'vUUUUUUUUUvvvvv.', '.vvvvvvvvvvvvk..', '.k..k....k.k....', '..k..k..k...k...'],
];
const SPORELING = [
  ['....^$$$^...', '..^$$%7$$$^.', '.^$%%$$$7$$^', '^$$7$$$$$$$^', '^$$$$$7$$$^^', '.^^^^^^^^^^.', '...6777776..', '...67e7e76..', '...6777776..', '...6677766..', '....66.66...', '...66...66..'],
  ['............', '....^$$$^...', '..^$$%7$$$^.', '.^$%%$$$7$$^', '^$$7$$$$$$$^', '^^$$$$7$$$^^', '...6777776..', '...67e7e76..', '...6777776..', '...6677766..', '...66..66...', '....66.66...'],
];
const GLOWCAP = [
  ['....aAAa......', '...aALAAa.aAa.', '...caaaac.aLAa', '.aAa.66...caac', 'aALAa66....66.', 'caaac66....66.', '..66.66....66.', '..66.66....66.'],
  ['..............', '..............', '..............', '..............', '..............', '.....6......6.', '..66.66....66.', '..66.66....66.'],
];
const VEIN = [
  ['....8.......', '...898..8...', '...898.898..', '..2898.898..', '.22398289832', '.2233222233.', '122332223321', '112222222211'],
  ['............', '............', '............', '............', '.2233222332.', '.2233222233.', '122332223321', '112222222211'],
];

function line(f, x0, y0, x1, y1, ch, o) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) px(f, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), ch, o);
}
// A rounded lump, lit from the upper left, in four tones with dithered edges between them.
function lump(f, cx, cy, rx, ry, tones, o = {}) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const u = (x + 0.5 - cx) / rx, v = (cy - (y + 0.5)) / ry;
    if (u * u + v * v > 1 || (o.flat && v < 0)) continue;
    const n = -u * 0.5 + v * 0.75 + (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * 0.16;
    px(f, x, y, n > 0.55 ? tones[0] : n > 0.05 ? tones[1] : n > -0.5 ? tones[2] : tones[3], o);
  }
}
function bossBeetleFrame(step, low) {
  const f = newFrame(54, 34), base = 30, hy = low ? 4 : 0;
  for (const [x, d] of [[12, step], [21, 1 - step], [30, step], [38, 1 - step]]) { line(f, x, base - 5, x - 2 + d * 3, base, 'k'); line(f, x + 1, base - 5, x - 1 + d * 3, base, 'k'); }
  lump(f, 23, base - 4, 19, 15, ['V', 'U', 'U', 'v'], { flat: true });
  line(f, 23, base - 18, 23, base - 5, 'v'); line(f, 13, base - 14, 11, base - 5, 'v'); line(f, 33, base - 14, 35, base - 5, 'v');       // ridges on the shell
  lump(f, 43, base - 7 + hy, 7, 6, ['U', 'v', 'v', 'k']);
  for (let k = 0; k < 9; k++) { px(f, 48 + Math.round(k * 0.5), base - 12 - k + hy, 'W'); px(f, 49 + Math.round(k * 0.5), base - 12 - k + hy, 'w'); }   // the horn
  px(f, 45, base - 8 + hy, 'y'); px(f, 46, base - 8 + hy, 'Y');
  outline(f); return f;
}
function bossBatFrame(up) {
  const f = newFrame(64, 34), cx = 32, cy = 16;
  for (const s of [-1, 1]) for (let k = 0; k < 26; k++) {                  // wings: a fan of struts with skin between
    const x = cx + s * (5 + k), top = up ? cy - 2 - Math.round(Math.sin(k / 26 * Math.PI) * 13) : cy - 3 + Math.round(k * 0.35);
    const bottom = up ? cy + 4 - Math.round(k * 0.25) + (k % 6 < 2 ? 3 : 0) : cy + 6 + Math.round(Math.sin(k / 26 * Math.PI) * 9) - (k % 6 < 2 ? 3 : 0);
    for (let y = Math.min(top, bottom); y <= Math.max(top, bottom); y++) px(f, x, y, y === Math.min(top, bottom) || k % 6 === 0 ? 'G' : 'F');
  }
  lump(f, cx, cy + 1, 7, 9, ['F', 'B', 'B', 'D']);
  for (const s of [-1, 1]) { line(f, cx + s * 4, cy - 8, cx + s * 6, cy - 13, 'D'); line(f, cx + s * 3, cy - 8, cx + s * 5, cy - 12, 'B'); px(f, cx + s * 3, cy - 2, 'K'); px(f, cx + s * 3 - (s > 0 ? 1 : -1), cy - 2, 'K'); px(f, cx + s * 3, cy - 1, 'K'); }
  px(f, cx - 1, cy + 4, '7'); px(f, cx + 1, cy + 4, '7');                   // fangs
  outline(f); return f;
}
function bossSpiderFrame(step) {
  const f = newFrame(52, 34), cx = 26, cy = 16;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const kneeX = cx + s * (12 + i * 3), kneeY = cy - 9 + i * 3 + ((i + step) % 2 ? 1 : -1), footX = cx + s * (18 + i * 2), footY = cy + 10 + ((i + step) % 2 ? 0 : 2);
    line(f, cx + s * 5, cy + i * 2 - 2, kneeX, kneeY, 'J'); line(f, kneeX, kneeY, footX, footY, 'k'); line(f, kneeX + s, kneeY, footX + s, footY, 'k');
  }
  lump(f, cx, cy + 1, 11, 10, ['J', 'J', 'k', 'k']);
  lump(f, cx, cy + 3, 4, 5, ['0', '@', '@', '@']);                          // the mark on its back
  lump(f, cx, cy - 9, 5, 4, ['J', 'k', 'k', 'k']);
  for (const [dx, dy] of [[-3, -10], [-1, -11], [1, -11], [3, -10]]) px(f, cx + dx, cy + dy, 'Z');
  outline(f); return f;
}
function bossSporeFrame(squash) {
  const f = newFrame(52, 44), cx = 26, base = 41, capY = 16 + squash * 3, rx = 21 + squash * 2, ry = 13 - squash * 2;
  for (const [x, w] of [[cx - 9, 3], [cx + 7, 3], [cx - 2, 4]]) for (let k = 0; k < w; k++) { px(f, x + k, base, '6'); px(f, x + k, base - 1, '6'); }      // root feet
  lump(f, cx, base - 10, 9, 13, ['7', '7', '6', '6']);
  lump(f, cx, capY + ry * 0.2, rx, ry, ['%', '$', '$', '^'], { flat: true });
  for (let x = cx - rx + 2; x <= cx + rx - 2; x++) px(f, x, Math.round(capY + ry * 0.2), '^');
  for (const [dx, dy, r] of [[-11, -5, 2], [-3, -9, 2], [7, -6, 3], [13, -2, 1], [-15, -1, 1], [2, -3, 1]]) lump(f, cx + dx, capY + dy * (ry / 13), r, r, ['7', '7', '%', '%']);
  for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) px(f, cx + s * 4, base - 13 + k, 'e'); px(f, cx + s * 4 - 1, base - 15, 'e'); px(f, cx + s * 4 + s, base - 14, 'e'); }
  line(f, cx - 3, base - 7, cx + 3, base - 7, 'e'); px(f, cx - 4, base - 6, 'e'); px(f, cx + 4, base - 6, 'e');
  outline(f); return f;
}
function makeAreaOne() {
  goats();
  gridSheet('beetle', BEETLE, 18, 12, 1, 1, { anchorX: 9, baseline: 11, anims: { idle: { frames: [0], fps: 1 }, walk: { frames: [0, 1], fps: 7 }, charge: { frames: [0, 1], fps: 16 } } });
  gridSheet('sporeling', SPORELING, 14, 14, 1, 1, { anchorX: 7, baseline: 13, anims: { idle: { frames: [0], fps: 1 }, walk: { frames: [0, 1], fps: 4 }, puff: { frames: [1], fps: 1 } } });
  gridSheet('glowcap', GLOWCAP, 16, 10, 1, 1, { anchorX: 8, baseline: 9, anims: { full: { frames: [0], fps: 1 }, picked: { frames: [1], fps: 1 } } }, { glowAll: true });
  gridSheet('vein', VEIN, 14, 10, 1, 1, { anchorX: 7, baseline: 9, anims: { full: { frames: [0], fps: 1 }, picked: { frames: [1], fps: 1 } } });
  saveSheet('bossBeetle', [bossBeetleFrame(0, false), bossBeetleFrame(1, false), bossBeetleFrame(0, true)], { anchorX: 26, baseline: 31, anims: { idle: { frames: [0], fps: 1 }, walk: { frames: [0, 1], fps: 5 }, charge: { frames: [2, 2], fps: 12 }, windup: { frames: [2], fps: 1 } } });
  saveSheet('bossBat', [bossBatFrame(true), bossBatFrame(false)], { anchorX: 32, baseline: 17, anims: { hang: { frames: [1], fps: 1 }, fly: { frames: [0, 1], fps: 6 } } });
  saveSheet('bossSpider', [bossSpiderFrame(0), bossSpiderFrame(1)], { anchorX: 26, baseline: 17, anims: { idle: { frames: [0, 1], fps: 4 } } });
  saveSheet('bossSpore', [bossSporeFrame(0), bossSporeFrame(0.5), bossSporeFrame(1)], { anchorX: 26, baseline: 42, anims: { idle: { frames: [0, 1], fps: 2 }, walk: { frames: [0, 1], fps: 3 }, puff: { frames: [2], fps: 1 } } });
}

// ───────────────────────── town surfaces and fittings ─────────────────────────

function saveSurface(name, col, hgt, bump = 1.4) {
  const nrm = new Uint8Array(S * S * 4), H = (x, y) => hgt[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let nx = (H(x - 1, y) - H(x + 1, y)) * bump, ny = (H(x, y + 1) - H(x, y - 1)) * bump, nz = 1;
    const l = Math.hypot(nx, ny, nz), i = (y * S + x) * 4;
    nrm[i] = clamp8((nx / l * 0.5 + 0.5) * 255); nrm[i + 1] = clamp8((ny / l * 0.5 + 0.5) * 255); nrm[i + 2] = clamp8((nz / l * 0.5 + 0.5) * 255); nrm[i + 3] = 255;
  }
  savePNG(path.join(OUT, 'blocks', name + '.png'), S, S, col);
  savePNG(path.join(OUT, 'blocks', name + '_n.png'), S, S, nrm);
  return [col, nrm, null];
}
// A surface painted pixel by pixel: paint(x, y, tools) returns [colour, height].
function paintSurface(name, seed, paint, bump) {
  const r = rng(seed), a = fbm(seed + 3), b = fbm(seed + 31), col = new Uint8Array(S * S * 4), hgt = new Float32Array(S * S);
  const pick = (ramp, v) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(v)))];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, [c, h] = paint(x, y, { r, a: a[i], b: b[i], bay: BAYER[(y & 3) * 4 + (x & 3)], pick });
    col[i * 4] = c[0]; col[i * 4 + 1] = c[1]; col[i * 4 + 2] = c[2]; col[i * 4 + 3] = 255; hgt[i] = h;
  }
  return saveSurface(name, col, hgt, bump);
}
function makeTown() {
  const GRASS = ['#86d46c', '#66bb5c', '#4fa554', '#3d8c4a'].map(hex), DIRT = ['#b28458', '#996c48', '#80583c', '#6a4a34'].map(hex);
  const PLASTER = ['#f2e6ca', '#e6d8b8', '#d6c6a4'].map(hex), LEAF = ['#7cc866', '#58a854', '#3f8a48', '#2e6c3e'].map(hex);
  const BARK = ['#73523c', '#5e4231', '#4a3325'].map(hex), WOOD = ['#94643f', '#835638', '#6f4830'].map(hex), TILE = ['#d0693f', '#bb5335', '#a4432d'].map(hex);
  const dark = hex('#3a281c'), deep = hex('#6b281c');
  const made = [
    paintSurface('grass', 601, (x, y, t) => {
      if (t.r() < 0.007) return [[hex('#ffe36a'), hex('#f6f2ff'), hex('#ff8ac0')][Math.floor(t.r() * 3)], 1.3];        // flowers
      if (t.r() < 0.02) return [GRASS[3], 0.8];
      return [t.pick(GRASS, 1.5 + (t.a - 0.5) * 3.2 + (t.bay - 0.5) * 0.5), 1 - t.a * 0.3];
    }, 0.8),
    paintSurface('dirt', 602, (x, y, t) => (t.r() < 0.012 ? [hex('#c9b99c'), 1.3] : [t.pick(DIRT, 1.4 + (t.a - 0.5) * 3 + (t.bay - 0.5) * 0.45), 1 - t.a * 0.3]), 1.0),
    paintSurface('plaster', 603, (x, y, t) => (t.b > 0.86 && t.r() < 0.5 ? [hex('#bfae8c'), 0.6] : [t.pick(PLASTER, 0.9 + (t.a - 0.5) * 2.4 + (t.bay - 0.5) * 0.35), 1]), 0.7),
    paintSurface('leaves', 604, (x, y, t) => (t.r() < 0.03 ? [hex('#a8e07c'), 1.3] : [t.pick(LEAF, 1.5 + (t.a - 0.5) * 3.6 + (t.bay - 0.5) * 0.6), 1 - t.a * 0.5]), 1.6),
    paintSurface('bark', 605, (x, y, t) => { const v = (Math.sin(x * 1.7 + Math.sin(y * 0.3) * 2) * 0.5 + 0.5) * 2 + (t.r() - 0.5) * 0.8; return [t.pick(BARK, v), 1 - v * 0.2]; }, 1.6),
    paintSurface('planks', 606, (x, y, t) => {                       // boards 8 pixels tall with staggered ends
      const row = y >> 3, end = (row * 23 + 11) % 32;
      if ((y & 7) === 0 || x % 32 === end) return [dark, 0.2];
      const v = ((row * 7) % 3) + (Math.sin(x * 0.9 + row * 5) * 0.5 + (t.r() - 0.5)) * 0.6;
      return [t.pick(WOOD, v), (y & 7) === 1 ? 1.1 : 0.9];
    }, 1.4),
    paintSurface('shingles', 607, (x, y, t) => {                     // roof tiles in offset rows
      const row = y >> 3, tx = (x + (row & 1) * 4) >> 3, ix = (x + (row & 1) * 4) & 7, iy = y & 7;
      if (iy === 7) return [deep, 0.2];
      if (ix === 0) return [TILE[2], 0.5];
      const v = ((tx * 5 + row * 3) % 3) + (iy < 2 ? -0.6 : 0) + (t.r() - 0.5) * 0.5;
      return [t.pick(TILE, v), 1 - iy * 0.08];
    }, 1.8),
  ];
  const k = 3, pad = 6, W = made.length * (S * k + pad) + pad, Hh = S * k + pad * 2, sheet = new Uint8Array(W * Hh * 4);
  for (let i = 0; i < W * Hh; i++) { sheet[i * 4] = 24; sheet[i * 4 + 1] = 20; sheet[i * 4 + 2] = 31; sheet[i * 4 + 3] = 255; }
  made.forEach((set, c) => { const up = upscale(S, S, set[0], k, [0, 0, 0]); for (let y = 0; y < up.h; y++) sheet.set(up.rgba.subarray(y * up.w * 4, (y + 1) * up.w * 4), ((pad + y) * W + pad + c * (S * k + pad)) * 4); });
  savePNG(path.join(PREVIEW, 'town.png'), W, Hh, sheet);

  // fittings: a lit window, the door, the tavern sign, a fire
  const WINDOW = ['bbbbbbbbbbbb', 'bYYYYbYYYYYb', 'bYYyYbYYyyYb', 'bYyyybYyyyyb', 'byyyybyyyyyb', 'bbbbbbbbbbbb', 'bYYyybYYyyyb', 'bYyyybYyyyyb', 'byyyybyyyyfb', 'byyyfbyyyffb', 'bbbbbbbbbbbb', 'nNNNNNNNNNNn'];
  const DOOR = ['.bbbbbbbbbb.', 'bnNNnNNnNNnb', 'bnNNnNNnNNnb', 'biiiiiiiiiib', 'bnNNnNNnNNnb', 'bnNNnNNnNNnb', 'bnNNnNNnNNnb', 'bnNNnNNnNNnb', 'bnNNnNNnNgnb', 'bnNNnNNnNgnb', 'bnNNnNNnNNnb', 'bnNNnNNnNNnb', 'bnNNnNNnNNnb', 'bnNNnNNnNNnb', 'biiiiiiiiiib', 'bnNNnNNnNNnb', 'bnNNnNNnNNnb', 'bnNNnNNnNNnb', 'bbbbbbbbbbbb'];
  const SIGN = ['.....ii.ii....', 'bbbbbbbbbbbbbb', 'bNNNNNNNNNNNNb', 'bNNWWWWWNNNNNb', 'bNNYYYYYbbNNNb', 'bNNYyyyYNbNNNb', 'bNNYyyyYNbNNNb', 'bNNYyyyYbbNNNb', 'bNNbYYYbNNNNNb', 'bNNNNNNNNNNNNb', 'bbbbbbbbbbbbbb'];
  const FIRE = [
    ['............', '.....f......', '....fYf.....', '....fYYf....', '...fYYYf....', '...fyYYyf...', '..fyyYYyf...', '..fyyYyyf...', '..bfyyyfb...', '.nNbbfbbNn..', 'nNNNnnnNNNn.'],
    ['............', '......f.....', '.....fYf....', '....fYYf....', '....fYYYf...', '...fyYYYf...', '...fyyYyyf..', '..fyyYYyyf..', '..bfyyyyfb..', '.nNbbffbNn..', 'nNNNnnnNNNn.'],
    ['.....f......', '.....ff.....', '....fYYf....', '...fYYYf....', '...fYYYYf...', '..fyYYYyf...', '..fyyYYyf...', '..fyyyYyf...', '..bfyyyfb...', '.nNbfbbbNn..', 'nNNNnnnNNNn.'],
  ];
  const plain = (id, grids, w, h, meta) => saveSheet(id, grids.map((g) => { const f = newFrame(w, h); stamp(f, g, 0, 0); return f; }), meta);
  plain('window', [WINDOW], 12, 12, { anchorX: 6, baseline: 12, anims: { lit: { frames: [0], fps: 1 } } });
  plain('door', [DOOR], 12, 19, { anchorX: 6, baseline: 19, anims: { shut: { frames: [0], fps: 1 } } });
  plain('sign', [SIGN], 14, 11, { anchorX: 7, baseline: 0, anims: { hang: { frames: [0], fps: 1 } } });
  gridSheet('fire', FIRE, 14, 13, 1, 1, { anchorX: 7, baseline: 12, anims: { burn: { frames: [0, 1, 2, 1], fps: 8 } } });
}

// ───────────────────────── run ─────────────────────────

makeBlocks();
makeFx();
makeHero();
// two more adventurers: the same figure in other colours
// The cast. Hair j h H, skin s S d, scarf q r R, tunic u t T, trousers p P.
const SKIN = { fair: { s: '#e2a878', S: '#f4c99a', d: '#b97a52' }, tan: { s: '#c98f66', S: '#e0ab80', d: '#a06c48' }, brown: { s: '#8a5a3c', S: '#a87450', d: '#6a4028' }, pale: { s: '#ecc4a8', S: '#fbe0cc', d: '#c8967a' },
  orc: { s: '#6f9a4a', S: '#8fbf5e', d: '#4f7a3a' }, goblin: { s: '#a8b04a', S: '#c8d060', d: '#808a34' }, bone: { s: '#d8d4c0', S: '#f2f0e2', d: '#a8a490' }, dead: { s: '#8a9a8a', S: '#aabaa6', d: '#667a6a' } };
const CAST = [
  ['hero2', 'frizz',  { j: '#8a2f14', h: '#c8501e', H: '#f0843a', ...SKIN.pale, u: '#1f6a48', t: '#2f9a68', T: '#5fd090', q: '#6a4a18', r: '#b08a2a', R: '#e0c050', p: '#4a3a52', P: '#6a5674' }, { torso: TORSO_SLIM, size: 0.96 }],
  ['hero3', 'quiff',  { j: '#0e0e16', h: '#1e1e2e', H: '#3c3c5c', ...SKIN.tan, u: '#b8b4c4', t: '#e6e2ee', T: '#ffffff', q: '#8e2620', r: '#c93c2c', R: '#ee6a4e', p: '#a8a4b8', P: '#d6d2e0' }, { size: 1.04 }],
  ['hero4', 'orc',    { j: '#0e0e16', h: '#22222e', H: '#3a3a4c', ...SKIN.orc, u: '#4a3020', t: '#6f4830', T: '#8a5c38', q: '#3a3a44', r: '#5a5a66', R: '#7a7a88', p: '#3a2e26', P: '#5a4a3e' }, { torso: TORSO_BROAD, leg: LEG_THICK, size: 1.16 }],
  ['hero5', 'pony',   { j: '#a87424', h: '#d9a53a', H: '#f4d06a', ...SKIN.fair, u: '#1f3a7a', t: '#2f5ab8', T: '#5a8ae8', q: '#8a2a5a', r: '#c8407a', R: '#f070a0', p: '#2a2a3a', P: '#44445a' }, { torso: TORSO_SLIM, size: 0.94 }],
  ['hero6', 'bald',   { j: '#8a8a96', h: '#c9c9d6', H: '#f2f2fa', ...SKIN.brown, u: '#8a3a14', t: '#c85a1e', T: '#f08a3a', q: '#1f6a68', r: '#2fa09a', R: '#6ad8cc', p: '#4a3a52', P: '#6a5674' }, { torso: TORSO_BROAD, leg: LEG_THICK, size: 1.1, bare: true }],
  ['hero7', 'goblin', { ...SKIN.goblin, u: '#583690', t: '#7a4fb0', T: '#a07adf', q: '#8a6a18', r: '#d0a020', R: '#f2cc50', p: '#3a2e26', P: '#5a4a3e' }, { leg: LEG_SHORT, size: 0.9, bare: true }],
  ['hero8', 'skull',  { ...SKIN.bone, u: '#a8a490', t: '#d8d4c0', T: '#f2f0e2', q: '#8e2620', r: '#c93c2c', R: '#ee6a4e', p: '#a8a490', P: '#d8d4c0' }, { torso: TORSO_RIBS, leg: LEG_BONE, size: 1.02, bare: true }],
  ['hero9', 'hood',   { ...SKIN.tan, u: '#123c44', t: '#1f6a68', T: '#2f8f8a', q: '#0c2a30', r: '#164850', R: '#1f6a68', p: '#22222e', P: '#3a3a4c' }, { torso: TORSO_SLIM, size: 0.98 }],
  ['hero10', 'old',   { j: '#8a8a96', h: '#c9c9d6', H: '#f2f2fa', ...SKIN.fair, u: '#3a2a6a', t: '#5a44a8', T: '#8a70e0', q: '#8a6a18', r: '#d0a020', R: '#f2cc50', p: '#3a2a6a', P: '#5a44a8' }, { robe: true, size: 0.92, bare: true }],
  ['hero11', 'elf',   { j: '#8f98b8', h: '#c2cbe6', H: '#eef2ff', ...SKIN.pale, u: '#1f6a68', t: '#2fa09a', T: '#6ad8cc', q: '#3a5a2a', r: '#5a8a3a', R: '#8aca5a', p: '#4a4a52', P: '#6a6a76' }, { torso: TORSO_SLIM, size: 1.08 }],
  ['hero12', 'ghoul', { j: '#2a3a2e', h: '#4a5a4a', H: '#6a7a66', ...SKIN.dead, u: '#4a4038', t: '#665a4e', T: '#827462', q: '#3a2a3a', r: '#5a3a52', R: '#7a5270', p: '#33302e', P: '#4a4642' }, { size: 1.0 }],
  ['hero13', 'mohawk', { j: '#a01f6a', h: '#e83a9a', H: '#ff7ac8', ...SKIN.tan, u: '#22222e', t: '#3a3a4c', T: '#5a5a70', q: '#7a1f14', r: '#c23a22', R: '#ea6a3a', p: '#2a3a5a', P: '#3f5a8a' }, { size: 1.06 }],
  ['hero14', 'bob',   { j: '#15151f', h: '#2b2b3d', H: '#4b4b68', ...SKIN.brown, u: '#7a1f14', t: '#c23a22', T: '#ea6a3a', q: '#a87a18', r: '#e0b030', R: '#f7d560', p: '#3a2e26', P: '#5a4a3e' }, { size: 1.0 }],
  ['hero15', 'beard', { j: '#7a1f14', h: '#c23a22', H: '#ea6a3a', ...SKIN.fair, u: '#2f5a2a', t: '#4a8a3a', T: '#74b85a', q: '#3a3a6a', r: '#5a5aa8', R: '#8a8ae0', p: '#3a2e26', P: '#5a4a3e' }, { torso: TORSO_BROAD, leg: LEG_THICK, size: 1.12 }],
];
for (const [id, head, colours, look] of CAST) makeHero(id, colours, { head, ...look });
// one picture of the whole cast, for looking them over: standing, walking and cheering
{
  const ids = ['hero', ...CAST.map((c) => c[0])], k = 6, cell = 32 * k, W = ids.length * cell, H = 3 * cell, sheet = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { sheet[i * 4] = 46; sheet[i * 4 + 1] = 38; sheet[i * 4 + 2] = 66; sheet[i * 4 + 3] = 255; }
  ids.forEach((id, n) => {
    const png = decodePNG(fs.readFileSync(path.join(OUT, 'sprites', id + '.png')));
    [0, 4, 14].forEach((frame, row) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const i = (y * png.w + frame * 32 + x) * 4; if (png.rgba[i + 3] < 128) continue; for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) { const o = ((row * cell + y * k + dy) * W + n * cell + x * k + dx) * 4; sheet[o] = png.rgba[i]; sheet[o + 1] = png.rgba[i + 1]; sheet[o + 2] = png.rgba[i + 2]; } } });
  });
  savePNG(path.join(PREVIEW, 'cast.png'), W, H, sheet);
}
// and their heads close up, in the same order: eight to a row
{
  const ids = ['hero', ...CAST.map((c) => c[0])], k = 14, cw = 18, ch = 16, per = 8, W = per * cw * k, H = Math.ceil(ids.length / per) * ch * k, sheet = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { sheet[i * 4] = 46; sheet[i * 4 + 1] = 38; sheet[i * 4 + 2] = 66; sheet[i * 4 + 3] = 255; }
  ids.forEach((id, n) => {
    const png = decodePNG(fs.readFileSync(path.join(OUT, 'sprites', id + '.png'))), ox = (n % per) * cw * k, oy = Math.floor(n / per) * ch * k;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = ((y + 1) * png.w + x + 5) * 4; if (png.rgba[i + 3] < 128) continue; for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) { const o = ((oy + y * k + dy) * W + ox + x * k + dx) * 4; sheet[o] = png.rgba[i]; sheet[o + 1] = png.rgba[i + 1]; sheet[o + 2] = png.rgba[i + 2]; } }
  });
  savePNG(path.join(PREVIEW, 'faces.png'), W, H, sheet);
}
makeCreatures();
makeKeeper();
// people with quests, about the fields and the woods (src/game/quests.js)
const FOLK = {
  folk_post: [{ j: '#4a2a14', h: '#7a4a24', H: '#a86c38', ...SKIN.fair, u: '#1f3a7a', t: '#2f5ab8', T: '#5a8ae8', q: '#8a5a10', r: '#c98a2a', R: '#f2c052', p: '#1f2a5a', P: '#34447e' }, { head: 'plain', hat: ['post', ['#14224a', '#2f5ab8', '#5a8ae8', '#c93c2c', '#ffd27a']] }],
  folk_farmer: [{ j: '#8a8a96', h: '#c9c9d6', H: '#f2f2fa', ...SKIN.tan, u: '#7a2a1c', t: '#b8442c', T: '#e0704c', q: '#3a5a8a', r: '#5a7ab8', R: '#8aaae0', p: '#3a5a8a', P: '#5a7ab8' }, { head: 'plain', moustache: true, torso: TORSO_BROAD, leg: LEG_THICK, hat: ['straw', ['#a87a28', '#d8a848', '#f4d488', '#7a2a1c', '#000000']] }],
  folk_bees: [{ j: '#3a1f10', h: '#5a3420', H: '#8a5434', ...SKIN.brown, u: '#b89a3a', t: '#e8cc60', T: '#fff0a0', q: '#3a2a14', r: '#5a4420', R: '#7a6030', p: '#c8c0a8', P: '#e8e2cc' }, { head: 'bob', torso: TORSO_SLIM, hat: ['veil', ['#a87a28', '#d8a848', '#f4d488', '#3a2a14', '#e8e4d4']] }],
  folk_miller: [{ j: '#8a3a1c', h: '#c05a2a', H: '#e88a4a', ...SKIN.pale, u: '#a8a4b8', t: '#d6d2e0', T: '#fbf8ff', q: '#4a7a9a', r: '#6aa0c4', R: '#9accea', p: '#8a8498', P: '#b4aec4' }, { head: 'bob', torso: TORSO_BROAD, apron: ['#c8c4d4', '#ffffff'], hat: ['beret', ['#a8a4b8', '#d6d2e0', '#ffffff', '#ffffff', '#ffffff']] }],
  folk_orchard: [{ j: '#7a2410', h: '#b03a1a', H: '#e06430', ...SKIN.fair, u: '#2f5a2a', t: '#4a8a3a', T: '#7abf5a', q: '#8a2a1c', r: '#c8402c', R: '#f0705a', p: '#5a4020', P: '#7a5a34' }, { head: 'pony', torso: TORSO_SLIM, apron: ['#8a2a1c', '#d8503a'], hat: ['straw', ['#5a7a28', '#8ab048', '#c4e088', '#c8402c', '#000000']] }],
  folk_hermit: [{ j: '#a8a490', h: '#d8d4c0', H: '#f2f0e2', ...SKIN.tan, u: '#3a4a2a', t: '#5a7040', T: '#82985e', q: '#8a7a4a', r: '#b8a468', R: '#dcca90', p: '#3a4a2a', P: '#5a7040' }, { head: 'beard', torso: TORSO_BROAD, hat: ['hood', ['#2a3820', '#4a5e34', '#6a8250', '#4a5e34', '#4a5e34']] }],
  folk_nan: [{ j: '#4a4a58', h: '#7a7a8a', H: '#aaaabc', ...SKIN.tan, u: '#2a2a3a', t: '#44445a', T: '#66667e', q: '#8a1f1f', r: '#c83030', R: '#f06050', p: '#3a2a3a', P: '#5a445a' }, { head: 'bob', torso: TORSO_BROAD, leg: LEG_THICK, hat: ['bandana', ['#7a1a1a', '#c03030', '#e86050', '#ffffff', '#ffe8d0']] }],
  folk_stones: [{ j: '#22222e', h: '#3a3a4c', H: '#5a5a70', ...SKIN.brown, u: '#4a4a68', t: '#6a6a90', T: '#9494bc', q: '#2a6a6a', r: '#3aa0a0', R: '#70d8d4', p: '#3a3a54', P: '#565676' }, { head: 'plain', hat: ['hood', ['#34344c', '#565678', '#7c7ca4', '#565678', '#565678']] }],
  folk_painter: [{ j: '#1a1a2a', h: '#2e2e46', H: '#4c4c70', ...SKIN.fair, u: '#c8c4d4', t: '#f0ecf8', T: '#ffffff', q: '#d84a7a', r: '#f07aa0', R: '#ffb0c8', p: '#3a4a8a', P: '#5a70b8' }, { head: 'bob', torso: TORSO_SLIM, apron: ['#58c89c', '#ffb488'], hat: ['beret', ['#7a1f4a', '#b8326a', '#e8609a', '#000000', '#000000']] }],
  folk_captain: [{ j: '#5a5a66', h: '#8a8a98', H: '#c0c0cc', ...SKIN.tan, u: '#7a1f1f', t: '#b83434', T: '#e86454', q: '#8a6a18', r: '#d0a020', R: '#f2cc50', p: '#e0dccc', P: '#fbf8ec' }, { head: 'plain', moustache: true, torso: TORSO_BROAD, hat: ['tricorn', ['#14141e', '#24243a', '#3c3c5a', '#d0a020', '#ffd27a']] }],
  folk_weaver: [{ j: '#4a2210', h: '#7a3c1c', H: '#b0683a', ...SKIN.fair, u: '#4a2a6a', t: '#7a4ab0', T: '#b08ae8', q: '#6a3a8a', r: '#9a66cc', R: '#c8a0f4', p: '#3a2a4a', P: '#5a466e' }, { head: 'bob', torso: TORSO_SLIM, apron: ['#cbbce8', '#f2ecff'], hat: ['bandana', ['#4a2a6a', '#7a4ab0', '#b890e8', '#000000', '#ffd27a']] }],
  folk_carpenter: [{ j: '#4a3020', h: '#7a5232', H: '#a87c4c', ...SKIN.tan, u: '#2a4a2a', t: '#4a7a3a', T: '#78aa5a', q: '#6a4a24', r: '#9a7040', R: '#c8a068', p: '#3a3226', P: '#5a4e3a' }, { head: 'beard', torso: TORSO_BROAD, leg: LEG_THICK, apron: ['#5a3a1c', '#8a6034'], hat: ['post', ['#3a2a18', '#7a5a34', '#b08a58', '#d8c8a0', '#d8c8a0']] }],
  folk_teacher: [{ j: '#2a2a3a', h: '#4c4c64', H: '#7a7a98', ...SKIN.pale, u: '#2a4a5a', t: '#4a7a92', T: '#7ab0c8', q: '#2a4a5a', r: '#4a7a92', R: '#7ab0c8', p: '#34344a', P: '#52526e' }, { head: 'bob', torso: TORSO_SLIM, apron: ['#d8e8f0', '#f6fbff'], hat: ['beret', ['#2a3a5a', '#46608c', '#7a9ad0', '#000000', '#000000']] }],
  folk_lamplighter: [{ j: '#3a3a46', h: '#6a6a7a', H: '#a8a8b8', ...SKIN.brown, u: '#2a2a4a', t: '#44447a', T: '#7a7ab8', q: '#8a5a10', r: '#d09a24', R: '#ffd45a', p: '#2a2a36', P: '#44445a' }, { head: 'plain', moustache: true, hat: ['hood', ['#1c1c36', '#34346a', '#5a5a9a', '#34346a', '#34346a']] }],
  folk_brother: [{ j: '#8a3a1c', h: '#c05a2a', H: '#e88a4a', ...SKIN.pale, u: '#4a6a3a', t: '#6a9454', T: '#94bf7a', q: '#a8a4b8', r: '#d6d2e0', R: '#ffffff', p: '#5a4a3a', P: '#7a6650' }, { head: 'plain', hat: ['beret', ['#a8a4b8', '#d6d2e0', '#ffffff', '#ffffff', '#ffffff']] }],
  // the collectors of artefacts, in front of the tavern (src/game/artefacts.js)
  folk_antiquary: [{ j: '#5a5a66', h: '#9a9aa8', H: '#d0d0dc', ...SKIN.pale, u: '#4a2a18', t: '#7a4a28', T: '#a8703c', q: '#6a5a20', r: '#b0982c', R: '#e8d060', p: '#2a2a30', P: '#44444c' }, { head: 'beard', torso: TORSO_BROAD, hat: ['beret', ['#3a2414', '#5a3a20', '#7a5430', '#000000', '#000000']] }],
  folk_curios: [{ j: '#4a1414', h: '#8a2424', H: '#c04040', ...SKIN.tan, u: '#5a1a4a', t: '#8a2a72', T: '#c050a0', q: '#8a6a18', r: '#d0a020', R: '#f2cc50', p: '#3a2a3a', P: '#5a445a' }, { head: 'bob', torso: TORSO_SLIM, apron: ['#d0a020', '#f2cc50'] }],
  folk_professor: [{ j: '#8a8a96', h: '#c9c9d6', H: '#f2f2fa', ...SKIN.fair, u: '#1a3a2a', t: '#2a5a3e', T: '#4a8a60', q: '#8a6a18', r: '#d0a020', R: '#f2cc50', p: '#2a2a3a', P: '#44445a' }, { head: 'plain', moustache: true, torso: TORSO_BROAD, hat: ['tricorn', ['#14141e', '#24243a', '#3c3c5a', '#d0a020', '#ffd27a']] }],
  folk_stargazer: [{ j: '#1a1a3a', h: '#2a2a5a', H: '#4a4a8a', ...SKIN.brown, u: '#141a4a', t: '#22307a', T: '#3c50b8', q: '#8a6a18', r: '#d0a020', R: '#ffe070', p: '#1a1a30', P: '#2a2a4a' }, { head: 'pony', torso: TORSO_SLIM, hat: ['hood', ['#0e1236', '#1c2466', '#2e3c9a', '#ffe070', '#ffe070']] }],
};
for (const [id, [colours, look]] of Object.entries(FOLK)) makeKeeper(id, colours, look);
makeKeeper('keeper_smith', { j: '#0e0e16', h: '#22222e', H: '#3a3a4c', ...SKIN.brown, u: '#5a5a66', t: '#8a8a96', T: '#b4b4c0', q: '#7a1f14', r: '#c23a22', R: '#ea6a3a', p: '#33302e', P: '#4a4642' }, { head: 'beard', torso: TORSO_BROAD, leg: LEG_THICK, apron: ['#3a2418', '#5a3820'] });
makeKeeper('keeper_armourer', { j: '#8a8a96', h: '#c9c9d6', H: '#f2f2fa', ...SKIN.fair, u: '#1f3a7a', t: '#2f5ab8', T: '#5a8ae8', q: '#8a6a18', r: '#d0a020', R: '#f2cc50', p: '#2a2a3a', P: '#44445a' }, { head: 'bob', apron: ['#6a6a7c', '#9a97ad'] });
makeKeeper('keeper_trader', { ...SKIN.goblin, u: '#7a1f4a', t: '#b8326a', T: '#e8609a', q: '#8a6a18', r: '#d0a020', R: '#f2cc50', p: '#3a2e52', P: '#5a4c86' }, { head: 'goblin', apron: ['#b08a2a', '#e0c050'] });
makeKeeper('keeper_hunter', { j: '#2a1a10', h: '#4a2c18', H: '#7a4c28', ...SKIN.tan, u: '#2a3c1c', t: '#4a6a2c', T: '#78a448', q: '#4a2c18', r: '#7a4c28', R: '#a8703c', p: '#2a2a2e', P: '#44444c' }, { head: 'beard', torso: TORSO_BROAD, apron: ['#3a2418', '#6a4a2a'], hat: ['hood', ['#5a3010', '#9a5a1c', '#d8923c', '#9a5a1c', '#9a5a1c']], extra: (f, dy) => { for (let k = 0; k < 8; k++) px(f, Math.round(7 + k * 0.7), 7 + k * 1.3 + dy | 0, 'R'); for (let a = 0; a < 16; a++) px(f, Math.round(5 + 3 * Math.cos(a * Math.PI / 8)), Math.round(5 + 3 * Math.sin(a * Math.PI / 8)) + dy, 'R'); dots(f, [[4, 4], [6, 4], [5, 5], [4, 6], [6, 6], [5, 3], [5, 7]].map(([x, y]) => [x, y, '3']), 0, dy); } });
makeKeeper('keeper_pets', { j: '#4a2a14', h: '#7a4a24', H: '#a86c38', ...SKIN.fair, u: '#2a5a4a', t: '#3f8a6a', T: '#78c4a0', q: '#6a4a24', r: '#9a7040', R: '#c8a068', p: '#3a3226', P: '#5a4e3a' }, { head: 'bob', apron: ['#8a6a3a', '#c8a468'] });
makeKeeper('keeper_herbs', { j: '#2f5a2a', h: '#4a8a3a', H: '#8aca5a', ...SKIN.tan, u: '#5a3a7a', t: '#7a4fb0', T: '#a07adf', q: '#1f6a48', r: '#2f9a68', R: '#5fd090', p: '#3a3a2a', P: '#5a5a42' }, { head: 'frizz', torso: TORSO_SLIM, apron: ['#3a6a3a', '#5a9a52'] });
makeGoods();
require('./pets-art')({ hex, newFrame, outline, saveSheet });      // the battle pets sold at the Pet shop (src/game/pets.js)
makeAreaOne();
makeTown();
require('./art-hills')({ hex, RGB, GLOW, newFrame, px, stamp, outline, saveSheet, gridSheet, line, lump, makeSurface, paintSurface, MOTIFS, CHEST });      // area two
for (const f of require('fs').readdirSync(require('path').join(__dirname, 'area3-art')).sort()) if (f.endsWith('.js')) require('./area3-art/' + f)({ hex, RGB, GLOW, newFrame, px, stamp, outline, saveSheet, gridSheet, line, lump, makeSurface, paintSurface, MOTIFS, CHEST });      // area three: one file a dungeon
for (const f of require('fs').readdirSync(require('path').join(__dirname, 'area4-art')).sort()) if (f.endsWith('.js')) require('./area4-art/' + f)({ hex, makeSurface, MOTIFS });      // area four: block pictures (its creatures are in tools/creature-art.js)
console.log('Art written to', OUT);
