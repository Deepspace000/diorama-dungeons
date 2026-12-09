// Block pictures for dungeon 13, The Mosaic Grottoes: warm cream sandstone set with broken glazed tiles (trencadis) in
// turquoise, cobalt, ochre, coral and leaf green. Plus the boss, the Tile Wyrm.
module.exports = function (A) {
  const { hex, RGB, GLOW, newFrame, px, outline, saveSheet, line, lump, makeSurface, paintSurface, MOTIFS } = A;
  MOTIFS.shard = ['..........', '.#.#..#.#.', '..#.##.#..', '.#..##..#.', '#.##..##.#', '#.##..##.#', '.#..##..#.', '..#.##.#..', '.#.#..#.#.', '..........'];
  const sand = { stone: ['#fff8ee', '#fbe9d6', '#f2d6ba', '#d8ae90', '#9c7660'].map(hex), mossc: ['#8ff2e0', '#32c8c2', '#1c8a98'].map(hex) };
  const TILES = ['#12c4be', '#12c4be', '#40d8cc', '#3a98ec', '#f4b830', '#f4b830', '#ff7a56', '#ff7a56', '#62c852', '#f8f0dc'].map(hex);
  const ROSE = ['#fff4ee', '#f8e0d4', '#ecc4b4', '#c8988a', '#80585a'].map(hex), GOLD = ['#fff8ea', '#f6e8cc', '#e6d0a8', '#b89e78', '#76604a'].map(hex);
  const seed = 13000;
  // A surface of broken tiles: Voronoi pieces with pale grout between them. `share` of the pieces (in drifting patches) are glazed,
  // the rest are sandstone, rose in some places and gold in others.
  const mosaic = (name, sd, share, cells, pal, lvl = 0) => {
    let s = sd; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const pts = Array.from({ length: cells }, () => ({ x: rnd() * 64, y: rnd() * 64, v: rnd() })).map((p) => {
      const g = Math.sin(p.x / 64 * 12.566 + 1) * Math.sin(p.y / 64 * 12.566 + 2) * 0.5 + 0.5, h = Math.sin(p.x / 64 * 6.283 + 0.5) * Math.sin(p.y / 64 * 6.283 + 4) * 0.5 + 0.5;
      return { ...p, c: g + (rnd() - 0.5) * 0.25 > 1 - share ? pal[Math.floor(rnd() * pal.length)] : null, ramp: h > 0.5 ? ROSE : GOLD };
    });
    const dist = (x, y, p) => { const dx = Math.min(Math.abs(x - p.x), 64 - Math.abs(x - p.x)), dy = Math.min(Math.abs(y - p.y), 64 - Math.abs(y - p.y)); return dx * dx + dy * dy; };
    return paintSurface(name, sd, (x, y, t) => {
      let a = 1e9, b = 1e9, pa = null;
      for (const p of pts) { const d = dist(x, y, p); if (d < a) { b = a; a = d; pa = p; } else if (d < b) b = d; }
      const edge = Math.sqrt(b) - Math.sqrt(a);
      if (edge < 1.2) return [pa.c ? hex('#fff2dc') : sand.stone[3], 0.5];                 // grout: pale round the glaze
      if (pa.c) { const k = 0.98 + pa.v * 0.22 + (t.bay - 0.5) * 0.1 + (edge < 2.4 ? -0.1 : 0.04); return [pa.c.map((v) => Math.max(0, Math.min(255, v * k))), 1.05 + pa.v * 0.1]; }
      return [t.pick(pa.ramp, lvl + 0.7 + pa.v * 1.6 + (t.a - 0.5) * 1.6 + (t.bay - 0.5) * 0.4), 0.9 - t.a * 0.2];
    }, 1.8);
  };
  mosaic('mosaic_rock', seed + 1, 0.1, 10, TILES.map((c) => c.map((v) => v * 0.8)), 0.3);
  mosaic('mosaic_moss', seed + 2, 0.55, 18, [TILES[0], TILES[0], TILES[2], TILES[9], TILES[3], TILES[8]]);
  mosaic('mosaic_top', seed + 3, 0.8, 22, TILES);
  makeSurface('mosaic_lichen', seed + 4, { ...sand, mossAt: 0.86, level: 0.9, lichen: [[255, 120, 90], [90, 230, 255]] });
  makeSurface('mosaic_cracked', seed + 5, { ...sand, mossAt: 0.95, level: 1.6, cracks: 40 });
  makeSurface('mosaic_carved', seed + 6, { ...sand, mossAt: 2, level: 0.9, motif: 'shard', cracks: 2 });

  // ── the Tile Wyrm: a long lizard of glazed tile; a coral-and-gold crest, turquoise belly, cobalt back plates ──
  RGB['q'] = hex('#18b8b4'); RGB['Q'] = hex('#2a86d8'); RGB['w'] = hex('#2450b4'); RGB['W'] = hex('#0e2a6e');
  RGB['k'] = hex('#f0b030'); RGB['K'] = hex('#ec6a4c'); RGB['j'] = hex('#fff0c8'); RGB['J'] = hex('#58b84c');
  GLOW['k'] = 0.5;
  const wyrm = (step, spit) => {
    const f = newFrame(88, 44), base = 42;
    const tile = (x, y, c) => { px(f, x, y, c); px(f, x + 1, y, c); px(f, x, y + 1, c); px(f, x + 1, y + 1, 'W'); };
    for (let k = 0; k < 28; k++) { const x = 2 + k, y = base - 5 - Math.round(Math.sin(k / 28 * Math.PI) * 4) - (step ? 1 : 0), w = 1 + k * 0.2;
      for (let j = -w; j <= w; j++) px(f, x, Math.round(y + j), j < -w * 0.2 ? ((k % 6 < 3) ? 'q' : 'J') : j < w * 0.6 ? ((k % 6 < 3) ? 'Q' : 'k') : 'j'); }      // tail of patches
    for (const [x, d] of [[30, step], [37, 1 - step], [58, 1 - step], [65, step]]) { for (const o of [0, 1, 2, 3]) line(f, x + o, base - 10, x + o - 3 + d * 5, base - 1, 'w'); lump(f, x + d * 5, base, 4, 2, ['Q', 'w', 'w', 'W']); }
    lump(f, 47, base - 15, 26, 12, ['q', 'Q', 'w', 'W']);                                   // body
    lump(f, 47, base - 8, 22, 5, ['j', 'j', 'q', 'q']);                                      // belly
    for (let k = 0; k < 7; k++) for (let m = 0; m < 3; m++) tile(30 + k * 5 + (m % 2) * 2, base - 25 + m * 4, ['k', 'K', 'J', 'Q', 'q'][(k + m * 2) % 5]);   // patchwork back
    for (const [x, h] of [[32, 5], [38, 7], [44, 9], [50, 8], [56, 6]]) for (let k = 0; k < h; k++) { const half = Math.max(0, 2 * (1 - k / h)); for (let j = -half; j <= half; j++) px(f, x + Math.round(j), base - 27 - k + Math.round(Math.abs(x - 44) * 0.2), (k + x) % 2 ? 'K' : 'k'); }   // crest spines
    const hy = base - 18 - (spit ? 6 : 0);
    lump(f, 72, hy, 12, 8, ['q', 'Q', 'Q', 'w']);                                             // head
    for (const [x, y] of [[66, -8], [70, -10], [74, -9]]) lump(f, x, hy + y + 4, 2, 3, ['K', 'k', 'k', 'W']);   // brow horns
    if (spit) { lump(f, 78, hy + 3, 8, 4, ['k', 'k', 'K', 'K']); line(f, 68, hy + 8, 82, hy + 8, 'w'); line(f, 68, hy + 9, 81, hy + 9, 'W'); }
    else { line(f, 67, hy + 4, 83, hy + 3, 'W'); px(f, 72, hy + 5, 'j'); px(f, 77, hy + 5, 'j'); px(f, 81, hy + 5, 'j'); }
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) px(f, 72 + a, hy - 3 + b, 'k');  // eye
    px(f, 73, hy - 3, 'W');
    outline(f); return f;
  };
  saveSheet('bossTile', [wyrm(0), wyrm(1), wyrm(0, true)], { anchorX: 48, baseline: 41, anims: { idle: { frames: [0, 1], fps: 2 }, walk: { frames: [0, 1], fps: 4 }, spit: { frames: [2], fps: 1 } } });
};
