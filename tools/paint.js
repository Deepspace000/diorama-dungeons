'use strict';
// A small painter for the creatures: smooth shapes shaded in a few tones from the top left, with a coloured outline.
// The creatures are drawn at twice the fineness of the rest of the game's figures (32 pixels to a block, not 16),
// so that their curves come out round. tools/creature-art.js draws with it; nothing here knows about any one creature.
//
//   const f = frame(36, 28);
//   put(f, ell(18, 16, 12, 9), RAMP);            a shape, shaded
//   put(f, shape, RAMP, { flat: 2 });            in one tone
//   save('slime', [f, ...], { anchorX, baseline, anims });
//
// A shape is { box: [x0, y0, x1, y1], at(x, y) → null or { n: [x, y, z] the way the surface faces, u, v } }.
// A ramp is a list of colours from darkest to lightest: ramp(['#..', ...], { glow, line, spec, gloss }).
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const OUT = path.join(__dirname, '..', 'assets', 'sprites'), PREVIEW = path.join(__dirname, '_preview');

// ── PNG ──
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]), crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
function png(w, h, rgba) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ── colour ──
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
// glow: how much light it gives off (0 to 1). line: its outline. spec, gloss: a bright glint where the surface faces the light (gloss 0.9 a small one, 0.8 a broad one).
function ramp(cols, o = {}) {
  const r = cols.map(hex), d = r[0];
  r.glow = o.glow || 0; r.line = o.line ? hex(o.line) : [d[0] * 0.4 + 6, d[1] * 0.34 + 3, d[2] * 0.46 + 12]; r.spec = o.spec ? hex(o.spec) : null; r.gloss = o.gloss || 0;
  return r;
}
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const LIGHT = norm([-0.5, -0.64, 0.58]), HALF = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ── shapes ──
const ell = (cx, cy, rx, ry, rot = 0) => {
  const c = Math.cos(rot), s = Math.sin(rot), R = Math.max(rx, ry) + 1;
  return { box: [cx - R, cy - R, cx + R, cy + R], at(x, y) {
    const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry, q = u * u + v * v; if (q > 1) return null;
    const z = Math.sqrt(1 - q); return { n: [u * c - v * s, u * s + v * c, z], u, v };
  } };
};
// a limb: a line from one point to another, as thick as r0 at the first and r1 at the second
const limb = (x0, y0, x1, y1, r0, r1 = r0) => {
  const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, R = Math.max(r0, r1) + 1;
  return { box: [Math.min(x0, x1) - R, Math.min(y0, y1) - R, Math.max(x0, x1) + R, Math.max(y0, y1) + R], at(x, y) {
    const t = clamp(((x - x0) * dx + (y - y0) * dy) / L2), px = x0 + dx * t, py = y0 + dy * t, r = r0 + (r1 - r0) * t, ex = x - px, ey = y - py, d = Math.hypot(ex, ey); if (d > r || r <= 0) return null;
    const k = d / r; return { n: [ex / r, ey / r, Math.sqrt(1 - k * k)], u: t, v: k * Math.sign(ex * dy - ey * dx || 1) };
  } };
};
// a curved limb through several points: [[x, y, r], ...]
const chain = (pts) => any(...pts.slice(1).map((p, i) => limb(pts[i][0], pts[i][1], p[0], p[1], pts[i][2], p[2])));
// a flat shape with corners: bevel is how far in from the edge the surface rolls over
const poly = (pts, bevel = 2) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { box: [x0, y0, x1, y1], at(x, y) {
    let inside = false, best = Infinity, bx = 0, by = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i], [qx, qy] = pts[j];
      if ((ay > y) !== (qy > y) && x < (qx - ax) * (y - ay) / (qy - ay) + ax) inside = !inside;
      const ex = qx - ax, ey = qy - ay, t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)), px = ax + ex * t, py = ay + ey * t, d = Math.hypot(x - px, y - py);
      if (d < best) { best = d; bx = px - x; by = py - y; }
    }
    if (!inside) return null;
    const k = bevel > 0 ? clamp(1 - best / bevel) : 0, l = Math.hypot(bx, by) || 1;
    return { n: norm([bx / l * k, by / l * k, 1 - 0.55 * k]), u: (x - x0) / (x1 - x0 || 1), v: (y - y0) / (y1 - y0 || 1), d: best };
  } };
};
// several shapes as one body: where they meet the surface runs smoothly from one into the next
const any = (...S) => ({
  box: [Math.min(...S.map((s) => s.box[0])), Math.min(...S.map((s) => s.box[1])), Math.max(...S.map((s) => s.box[2])), Math.max(...S.map((s) => s.box[3]))],
  at(x, y) {
    let best = null, n = [0, 0, 0];
    for (const s of S) { const r = s.at(x, y); if (!r) continue; const w = r.n[2] * r.n[2] + 0.03; n[0] += r.n[0] * w; n[1] += r.n[1] * w; n[2] += r.n[2] * w; if (!best || r.n[2] > best.n[2]) best = r; }
    return best ? { n: norm(n), u: best.u, v: best.v } : null;
  },
});
const cut = (a, b) => ({ box: a.box, at: (x, y) => (b.at(x, y) ? null : a.at(x, y)) });             // a without b
const both = (a, b) => ({ box: a.box, at: (x, y) => (b.at(x, y) ? a.at(x, y) : null) });            // where a and b overlap
const below = (y0) => ({ box: [-1e4, y0, 1e4, 1e4], at: (x, y) => (y >= y0 ? { n: [0, 0, 1], u: 0, v: 0 } : null) });
const above = (y0) => ({ box: [-1e4, -1e4, 1e4, y0], at: (x, y) => (y < y0 ? { n: [0, 0, 1], u: 0, v: 0 } : null) });
// a shape pressed or pulled about a point: sx wide, sy tall
const squash = (s, cx, cy, sx, sy) => ({ box: [cx + (s.box[0] - cx) * sx, cy + (s.box[1] - cy) * sy, cx + (s.box[2] - cx) * sx, cy + (s.box[3] - cy) * sy].map((v, i, b) => (i < 2 ? Math.min(v, b[i + 2]) : Math.max(v, b[i - 2]))), at: (x, y) => s.at(cx + (x - cx) / sx, cy + (y - cy) / sy) });
const turn = (s, cx, cy, a) => { const c = Math.cos(a), q = Math.sin(a), R = Math.max(Math.abs(s.box[0] - cx), Math.abs(s.box[2] - cx), Math.abs(s.box[1] - cy), Math.abs(s.box[3] - cy)) * 1.5;
  return { box: [cx - R, cy - R, cx + R, cy + R], at(x, y) { const dx = x - cx, dy = y - cy, r = s.at(cx + dx * c + dy * q, cy - dx * q + dy * c); if (!r) return null; return { n: [r.n[0] * c - r.n[1] * q, r.n[0] * q + r.n[1] * c, r.n[2]], u: r.u, v: r.v }; } }; };

// ── the picture ──
function frame(w, h) { return { w, h, ramp: new Array(w * h).fill(null), tone: new Int8Array(w * h), part: new Int16Array(w * h), parts: 0 }; }
// How light a surface is, as a step of its ramp.
function toneOf(R, n, o) {
  const d = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2] + (o.bias || 0), len = R.length;
  const v = clamp((d + 0.42) / 1.42);                       // the lightest tone only where the surface faces the light squarely
  let t = Math.min(len - 1, Math.floor((v <= 0.9 ? v / 0.9 * 0.7 : 0.7 + (v - 0.9) * 3) * len));
  if (t === 0 && len > 2 && o.rim !== false && n[2] < 0.42 && n[0] + n[1] > 0.75) t = 1;      // light thrown back up from the floor, along the lower right edge
  if (R.spec && R.gloss && n[0] * HALF[0] + n[1] * HALF[1] + n[2] * HALF[2] > R.gloss) t = len;      // the glint
  return t;
}
// Paint a shape. rmp: a ramp, or (u, v, x, y, n) → a ramp (or null for a hole).
//   flat: one tone for the lot   bias: lighter (+) or darker (-) all over   round: 0 flat as a card to 1 round as a ball
//   cast: [dx, dy] how far its shadow falls on what is under it (false for none)   same: part of the shape before it (no shadow between them)
//   lo, hi: the darkest and lightest tones allowed   shade: (u, v, x, y) → so many tones lighter or darker there, for a pattern
function put(f, shape, rmp, o = {}) {
  const b = shape.box, x0 = Math.max(0, Math.floor(b[0]) - 3), y0 = Math.max(0, Math.floor(b[1]) - 3), x1 = Math.min(f.w - 1, Math.ceil(b[2]) + 3), y1 = Math.min(f.h - 1, Math.ceil(b[3]) + 3);
  const id = o.same ? f.parts : ++f.parts, cast = o.cast === false || o.same ? null : o.cast || [1, 2];
  if (cast) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * f.w + x; if (!f.ramp[i] || f.ramp[i].glow > 0.6) continue;
    if (!shape.at(x + 0.5, y + 0.5) && shape.at(x + 0.5 - cast[0], y + 0.5 - cast[1])) f.tone[i] = Math.max(0, Math.min(f.tone[i], f.ramp[i].length - 1) - 1);
  }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const s = shape.at(x + 0.5, y + 0.5); if (!s) continue;
    const R = typeof rmp === 'function' ? rmp(s.u, s.v, x, y, s.n) : rmp; if (!R) continue;
    let t;
    if (o.flat != null) t = o.flat;
    else {
      const k = o.round ?? 1, n = k === 1 ? s.n : norm([s.n[0] * k, s.n[1] * k, s.n[2] + (1 - k)]);
      t = toneOf(R, n, o); if (t < R.length) { if (o.shade) t += o.shade(s.u, s.v, x, y, s.n); t = clamp(t, o.lo ?? 0, o.hi ?? R.length - 1); }
    }
    const i = y * f.w + x; f.ramp[i] = R; f.tone[i] = t; f.part[i] = id;
  }
  return id;
}
const dot = (f, x, y, R, t = R.length - 1) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= f.w || y >= f.h) return; const i = y * f.w + x; f.ramp[i] = R; f.tone[i] = t; f.part[i] = f.parts; };
const dots = (f, list, R, t) => { for (const [x, y] of list) dot(f, x, y, R, t); };
// a thin line, one pixel wide (w: 2 for two)
function line(f, x0, y0, x1, y1, R, t = 0, w = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  ++f.parts;
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; dot(f, x, y, R, t); if (w > 1) { dot(f, x + 1, y, R, t); if (w > 2) dot(f, x, y + 1, R, t); } }
}
// change the pixels already painted where test(x, y, ramp, tone) says so: to another ramp, another tone, or both
function tint(f, test, to) {
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const i = y * f.w + x; if (!f.ramp[i]) continue; const r = test(x, y, f.ramp[i], f.tone[i]); if (!r) continue; const q = typeof to === 'function' ? to(f.ramp[i], f.tone[i], x, y) : to; if (q.ramp) f.ramp[i] = q.ramp; if (q.tone != null) f.tone[i] = clamp(q.tone, 0, f.ramp[i].length - 1); if (q.by) f.tone[i] = clamp(Math.min(f.tone[i], f.ramp[i].length - 1) + q.by, 0, f.ramp[i].length - 1); }
}
// An eye, looking the way the creature faces (right): a dark socket, the white or the glow, a pupil and a glint.
function eye(f, cx, cy, r, o = {}) {
  const white = o.white || EYE_WHITE, dark = o.dark || EYE_DARK, ry = r * (o.tall || 1) * (o.lid != null ? 1 : 1);
  put(f, ell(cx, cy, r + 0.9, ry + 0.9), dark, { flat: 0, cast: false });
  let ball = ell(cx, cy, r, ry); if (o.lid) ball = both(ball, below(cy - ry + o.lid * 2 * ry));      // a heavy lid comes down over it
  put(f, ball, white, { flat: o.tone ?? white.length - 1, same: true });
  if (o.pupil !== 0) { const pr = (o.pupil || 0.55) * r, px = cx + (o.look ?? 0.3) * r, py = cy + (o.down || 0.1) * r; let p = o.slit ? ell(px, py, Math.max(0.6, pr * 0.45), ry * 0.95) : ell(px, py, pr, pr * (o.tall || 1)); if (o.lid) p = both(p, below(cy - ry + o.lid * 2 * ry)); put(f, p, dark, { flat: 0, same: true }); }
  if (o.glint !== false) dot(f, cx - r * 0.35 - 0.3, cy - ry * 0.4 - 0.3, GLINT, 0);
}
const EYE_WHITE = ramp(['#c8c6da', '#ffffff']), EYE_DARK = ramp(['#17111f', '#2a2036']), GLINT = ramp(['#ffffff'], { glow: 0.25 });

// ── writing a sheet ──
// The finished pixels of a frame, with its outline: two pixels thick like everything else in the game at this fineness,
// in the colour of whatever it runs round, and a little lighter along the top left where the light catches it.
function finish(f, thick = 2) {
  const { w, h } = f, rgba = new Uint8Array(w * h * 4), glow = new Uint8Array(w * h * 4), solid = new Uint8Array(w * h), src = new Int32Array(w * h).fill(-1);
  for (let i = 0; i < w * h; i++) {
    const R = f.ramp[i]; if (!R) continue;
    const c = f.tone[i] >= R.length ? R.spec : R[clamp(f.tone[i], 0, R.length - 1)], g = f.tone[i] >= R.length ? Math.max(R.glow, 0.2) : R.glow;
    rgba[i * 4] = c[0]; rgba[i * 4 + 1] = c[1]; rgba[i * 4 + 2] = c[2]; rgba[i * 4 + 3] = 255; solid[i] = 1; src[i] = i;
    glow[i * 4] = c[0] * g; glow[i * 4 + 1] = c[1] * g; glow[i * 4 + 2] = c[2] * g;
  }
  let edge = solid;
  for (let ring = 0; ring < thick; ring++) {
    const next = edge.slice(), from = src.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (edge[i]) continue;
      const near = ring === 0 ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];      // the second ring only straight on, which rounds the corners
      for (const [dx, dy] of near) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h || !edge[Y * w + X]) continue; next[i] = 1; from[i] = src[Y * w + X]; break; }
    }
    for (let i = 0; i < w * h; i++) if (next[i] && !edge[i]) {
      const s = from[i], R = f.ramp[s], sx = s % w, sy = Math.floor(s / w), x = i % w, y = Math.floor(i / w), lit = (sx - x) + (sy - y) > 0 && ring === thick - 1 ? 1.5 : 1;
      rgba[i * 4] = Math.min(255, R.line[0] * lit); rgba[i * 4 + 1] = Math.min(255, R.line[1] * lit); rgba[i * 4 + 2] = Math.min(255, R.line[2] * lit); rgba[i * 4 + 3] = 255;
      src[i] = s;
    }
    edge = next; for (let i = 0; i < w * h; i++) if (from[i] >= 0 && src[i] < 0) src[i] = from[i];
  }
  for (let i = 0; i < w * h; i++) glow[i * 4 + 3] = 255;
  return { rgba, glow };
}
function save(id, frames, meta, o = {}) {
  const w = frames[0].w, h = frames[0].h, W = w * frames.length, sheet = new Uint8Array(W * h * 4), glow = new Uint8Array(W * h * 4);
  frames.forEach((f, n) => { const done = finish(f, o.thick ?? 2); for (let y = 0; y < h; y++) { sheet.set(done.rgba.subarray(y * w * 4, (y + 1) * w * 4), (y * W + n * w) * 4); glow.set(done.glow.subarray(y * w * 4, (y + 1) * w * 4), (y * W + n * w) * 4); } });
  fs.writeFileSync(path.join(OUT, id + '.png'), png(W, h, sheet)); fs.writeFileSync(path.join(OUT, id + '_glow.png'), png(W, h, glow));
  fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify({ frameW: w, frameH: h, count: frames.length, pxPerUnit: 32, ...meta }, null, 2));
  const k = 4, big = new Uint8Array(W * k * h * k * 4);
  for (let y = 0; y < h * k; y++) for (let x = 0; x < W * k; x++) { const i = ((y / k | 0) * W + (x / k | 0)) * 4, q = (y * W * k + x) * 4, a = sheet[i + 3] / 255; big[q] = sheet[i] * a + 34 * (1 - a); big[q + 1] = sheet[i + 1] * a + 26 * (1 - a); big[q + 2] = sheet[i + 2] * a + 51 * (1 - a); big[q + 3] = 255; }
  fs.mkdirSync(PREVIEW, { recursive: true }); fs.writeFileSync(path.join(PREVIEW, id + '.png'), png(W * k, h * k, big));
}

module.exports = { ramp, frame, put, dot, dots, line, tint, eye, ell, limb, chain, poly, any, cut, both, below, above, squash, turn, save, clamp, EYE_WHITE, EYE_DARK, GLINT };
