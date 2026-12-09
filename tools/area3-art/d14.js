// Block pictures and the boss for dungeon 14, The Obsidian Spire: polished black-violet volcanic glass, with veins and leaf of gold.
// Every file in tools/area3-art/ is a CommonJS module like this one; make-art.js calls each with the same toolbox as art-hills.js.
module.exports = function (A) {
  const { hex, RGB, GLOW, newFrame, px, outline, saveSheet, line, lump, makeSurface, MOTIFS } = A;
  MOTIFS.spire = ['....##....', '....##....', '...####...', '...####...', '..######..', '..######..', '.########.', '....##....', '....##....', '..........'];
  // black glass is lit from within: the lightest shades are violet, so the rock shines at the edges and does not go to mud
  const obsidian = { stone: ['#948ca8', '#625c74', '#3c3846', '#23202c', '#121018'].map(hex), mossc: ['#fff0a0', '#f0c040', '#b07c1c'].map(hex) };
  const seed = 14000;
  makeSurface('obsidian_rock', seed + 1, { ...obsidian, mossAt: 0.9, level: 0.8 });
  makeSurface('obsidian_moss', seed + 2, { ...obsidian, mossAt: 0.74, level: 0.8 });                       // gold leaf and veins
  makeSurface('obsidian_top', seed + 3, { ...obsidian, mossAt: 0.58, level: 0.8, bump: 1.4 });
  makeSurface('obsidian_lichen', seed + 4, { ...obsidian, mossAt: 0.86, level: 1.0, lichen: [[255, 200, 80], [176, 120, 255]] });
  makeSurface('obsidian_cracked', seed + 5, { ...obsidian, mossAt: 0.95, level: 1.7, cracks: 52 });
  makeSurface('obsidian_carved', seed + 6, { ...obsidian, mossAt: 2, level: 1.0, motif: 'spire', cracks: 2 });

  // ── the boss: The Obsidian Gargoyle, a winged figure of black glass with a gold crown and gold running through it ──
  const ink = { 'ϑ': '#7260b0', 'ϰ': '#4a3c80', 'ϱ': '#2a2050', 'ϲ': '#120c2a', 'ϳ': '#fff4b0', 'ϵ': '#f0b838', 'Ϸ': '#a8741c', 'ϸ': '#ffc030', 'Ϻ': '#d090ff' };
  for (const [k, v] of Object.entries(ink)) RGB[k] = hex(v);
  Object.assign(GLOW, { 'ϸ': 1, 'Ϻ': 1, 'ϳ': 0.55, 'ϵ': 0.3 });
  const T = ['ϑ', 'ϰ', 'ϱ', 'ϲ'];
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const veins = (f, s) => { for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const i = (y * f.w + x) * 4; if (f.rgba[i + 3] === 255 && f.rgba[i] < 100 && hash(x >> 1, y >> 1, s) < 0.09 && hash(x, y, s + 1) < 0.7) px(f, x, y, hash(x, y, s + 2) < 0.3 ? 'ϳ' : 'ϵ'); } };
  const garg = (pose) => {
    const f = newFrame(64, 58), cx = 30, base = 56;
    const heap = pose === 'heap', rise = pose === 'rise', up = pose === 'up', down = pose === 'down', s = pose === 'walk1' ? 1 : 0, lean = down ? 3 : 0;
    const wingY = heap ? 20 : rise ? 30 : up ? 40 : 34;
    // wings behind: leathery panes of glass between gold ribs
    for (const side of heap ? [] : [-1, 1]) {
      const sx = cx + side * 5, sy = base - (heap ? 26 : 34), tip = [cx + side * (heap ? 20 : up ? 30 : 27), base - wingY - (heap ? 6 : up ? 20 : 15)];
      for (let k = 0; k <= 20; k++) {
        const t = k / 20, ex = sx + (tip[0] - sx) * t, ey = sy + (tip[1] - sy) * t;
        line(f, Math.round(ex), Math.round(ey), Math.round(sx + side * (4 + t * 8)), Math.round(sy + 4 + t * (heap ? 10 : 20)), k % 5 === 0 ? 'ϵ' : t < 0.5 ? 'ϱ' : 'ϲ');
      }
      line(f, sx, sy, tip[0], tip[1], 'ϵ'); line(f, sx, sy + 1, tip[0], tip[1] + 1, 'Ϸ');
    }
    const leg = (x, h, w) => { lump(f, cx + x, base - h, w, h, T); };
    leg(-7 + (s ? 1 : 0), heap ? 7 : 8, 5); leg(7 - (s ? 1 : 0), heap ? 7 : 8, 5);                                    // legs
    lump(f, cx - 7, base - 2, 6, 3, ['ϰ', 'ϱ', 'ϱ', 'ϲ']); lump(f, cx + 7, base - 2, 6, 3, ['ϰ', 'ϱ', 'ϱ', 'ϲ']);
    if (heap) {                                                                                                    // a crouched statue, eyes shut
      lump(f, cx, base - 14, 14, 11, T); lump(f, cx + 3, base - 25, 7, 6, T);
      for (let i = -4; i <= 4; i += 2) line(f, cx + 3 + i, base - 30, cx + 3 + i, base - 33 - (i % 4 === 0 ? 2 : 0), 'ϵ');
      line(f, cx + 1, base - 25, cx + 6, base - 25, 'Ϸ');
      lump(f, cx - 11, base - 6, 5, 6, T); lump(f, cx + 12, base - 6, 5, 6, T);
      veins(f, 3); outline(f); return f;
    }
    lump(f, cx + lean, base - 22, 12, 13, T);                                                                      // chest
    lump(f, cx + lean, base - 15, 9, 7, T);
    lump(f, cx + lean, base - 21, 5, 5, ['ϳ', 'ϵ', 'ϵ', 'Ϸ']);                                 // a gold breastplate
    lump(f, cx + lean, base - 21, 2, 2, ['Ϻ', 'Ϻ', 'Ϻ', 'Ϻ']);                                  // with a violet lantern in it
    for (let i = -9; i <= 9; i += 6) line(f, cx + lean + i, base - 12, cx + lean + i + (i < 0 ? -1 : 1), base - 8, 'Ϸ');
    const hx = cx + lean * 2 + 2, hy = base - 37;                                                                  // head
    lump(f, hx, hy, 8, 7, T);
    line(f, hx - 6, hy - 5, hx - 10, hy - 13, 'ϰ'); line(f, hx - 5, hy - 5, hx - 9, hy - 13, 'ϱ'); line(f, hx + 6, hy - 5, hx + 10, hy - 13, 'ϰ'); line(f, hx + 5, hy - 5, hx + 9, hy - 13, 'ϱ');   // horns
    for (let i = -6; i <= 6; i++) px(f, hx + i, hy - 7, 'ϵ');                                                // the crown: a band and five points
    for (const [i, h] of [[-6, 3], [-3, 5], [0, 7], [3, 5], [6, 3]]) for (let k = 1; k <= h; k++) { px(f, hx + i, hy - 7 - k, k === h ? 'ϳ' : 'ϵ'); px(f, hx + i + 1, hy - 7 - k, k > h - 2 ? 'ϵ' : 'Ϸ'); }
    px(f, hx - 4, hy - 7, 'Ϻ'); px(f, hx + 1, hy - 7, 'Ϻ');
    for (const dx of [-4, 2]) for (let i = 0; i < 3; i++) { px(f, hx + dx + i, hy - 1, 'ϸ'); px(f, hx + dx + i, hy, i === 1 ? 'ϸ' : 'ϲ'); }       // amber eyes
    line(f, hx - 3, hy + 4, hx + 4, hy + 4, 'ϳ');                                                             // a toothy grin
    for (let i = -3; i <= 4; i += 2) px(f, hx + i, hy + 5, 'ϳ');
    // arms
    const arm = (side) => {
      const sx = cx + lean + side * 12, sy = base - 31;
      let ex, ey;
      if (up) { ex = sx + side * 4; ey = base - 47; } else if (down) { ex = sx + side * 4 + (side > 0 ? 8 : -2); ey = base - 4; } else { ex = sx + side * 4; ey = base - 15 + (side > 0 ? s : 1 - s) * 2; }
      const n = 14;
      for (let k = 0; k <= n; k++) { const t = k / n, x = Math.round(sx + (ex - sx) * t + side * Math.sin(Math.PI * t) * 3), y = Math.round(sy + (ey - sy) * t); lump(f, x, y, 4, 4, T); }
      lump(f, ex, ey + (up ? -2 : 2), 5, 5, T);
      for (let k = -1; k <= 1; k++) line(f, ex + k * 2, ey + (up ? -5 : 5), ex + k * 2, ey + (up ? -8 : 8), 'ϳ');       // gold claws
      line(f, sx, sy - 1, sx + side * 2, sy + 2, 'ϵ');                                                        // a gold pauldron
    };
    arm(-1); arm(1);
    veins(f, 7 + (s ? 1 : 0)); outline(f); return f;
  };
  saveSheet('bossGargoyle', ['heap', 'rise', 'walk0', 'walk1', 'up', 'down'].map(garg),
    { anchorX: 30, baseline: 57, anims: { idle: { frames: [0], fps: 1 }, rise: { frames: [1], fps: 1 }, walk: { frames: [2, 3], fps: 3 }, windup: { frames: [4], fps: 1 }, recover: { frames: [5], fps: 1 } } });
};
