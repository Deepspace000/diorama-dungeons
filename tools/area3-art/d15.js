// Block pictures for dungeon 15, The Verdigris Labyrinth: dark slate wet with water, grown over with green copper patina;
// the floors (the _top picture) are weathered copper plate, orange where the green has worn through.
// The boss, the Brazen Minotaur, is drawn at the end of this file (the sheet 'bossMinotaur').
module.exports = function (A) {
  const { hex, makeSurface, MOTIFS, RGB, GLOW, newFrame, px, outline, saveSheet, line, lump } = A;
  MOTIFS.valve = ['..........', '....##....', '.#..##..#.', '..######..', '..#....#..', '###.##.###', '..#....#..', '..######..', '.#..##..#.', '....##....'];
  const slate = { stone: ['#a4cac2', '#76a6a2', '#4c7a82', '#2f5260', '#1a3242'].map(hex), mossc: ['#b0f8dc', '#5cd6b2', '#2a9c86'].map(hex) };
  const copper = { stone: ['#f0b078', '#cc844e', '#98603e', '#60402f', '#34241f'].map(hex), mossc: ['#a4f2d0', '#58cca8', '#2a9480'].map(hex) };
  const seed = 15000;
  makeSurface('verdigris_rock', seed + 1, { ...slate, mossAt: 0.88, level: 0.75 });
  makeSurface('verdigris_moss', seed + 2, { ...slate, mossAt: 0.55, level: 0.75 });
  makeSurface('verdigris_top', seed + 3, { ...copper, mossAt: 0.5, level: 1.1, bump: 1.2 });
  makeSurface('verdigris_lichen', seed + 4, { ...slate, mossAt: 0.8, level: 1.0, lichen: [[255, 150, 70], [90, 240, 200]] });
  makeSurface('verdigris_cracked', seed + 5, { ...slate, mossAt: 0.95, level: 1.7, cracks: 46 });
  makeSurface('verdigris_carved', seed + 6, { ...copper, mossAt: 0.9, level: 1.0, motif: 'valve', cracks: 2 });

  // ── the boss: the Brazen Minotaur, a bull of copper gone green. It moves as the golems do (heap, rise, walk, windup, recover) ──
  const ink = { 'Ä': '#f4b070', 'Ö': '#c8743c', 'Ü': '#8c4a2c', 'ß': '#52301f', 'Å': '#94f4cc', 'Æ': '#40b490', 'Ø': '#1f6a62', 'Ñ': '#72fff0', 'Ë': '#ffe08a', 'Ê': '#ffd8a0' };
  for (const [k, v] of Object.entries(ink)) RGB[k] = hex(v);
  GLOW['Ñ'] = 1; GLOW['Ë'] = 0.35;
  const CU = ['Ä', 'Ö', 'Ü', 'ß'], VD = ['Å', 'Æ', 'Ø', 'Ø'], FAR = ['Ö', 'Ü', 'ß', 'ß'];
  const limb = (f, x0, y0, x1, y1, w, tones) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) lump(f, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w / 2, w / 2, tones); };
  // pose: heap, rise, walk0, walk1, up, down
  const minotaur = (pose) => {
    const f = newFrame(64, 64), base = 62, awake = pose !== 'heap';
    const stepA = pose === 'walk1' ? 1 : 0, lean = pose === 'down' ? 5 : pose === 'walk0' || pose === 'walk1' ? 2 : 0;
    const crouch = pose === 'heap' ? 22 : pose === 'rise' ? 13 : 6;                           // how far the body is lowered
    const hipY = 44 + crouch, chestY = 28 + crouch + (pose === 'heap' ? 4 : 0), cx = 26 + lean;
    const leg = (x, fwd, far) => {                                                         // thick, bent like a bull's, with a hoof
      const t = far ? FAR : CU;
      if (pose === 'heap') { limb(f, x - 2, hipY, x + 6, base - 7, 9, t); lump(f, x + 8, base - 3, 7, 3.5, t); return; }
      limb(f, x, hipY, x + fwd * 0.5 - 2, hipY + (base - hipY) * 0.55, 10, t); limb(f, x + fwd * 0.5 - 2, hipY + (base - hipY) * 0.55, x + fwd, base - 5, 7, t);
      lump(f, x + fwd + 2, base - 2, 5, 3, ['ß', 'ß', 'ß', 'ß']); line(f, x + fwd - 2, base - 6, x + fwd + 5, base - 6, 'Æ');
    };
    const sw = pose === 'walk0' ? 4 : pose === 'walk1' ? -4 : 0;
    leg(cx + 8 - sw * 0.5, sw > 0 ? -3 : 3, true); leg(cx - 4 + sw * 0.5, sw > 0 ? 3 : -3, false);
    const shFar = [cx + 9, chestY - 4], shNear = [cx - 8, chestY - 3];
    const armFar = pose === 'up' ? [cx + 4, 4 + crouch] : pose === 'down' ? [cx + 18, base - 4] : pose === 'heap' ? [cx + 12, hipY + 8] : [cx + 14 + (stepA ? 2 : -1), chestY + 17 + (pose === 'rise' ? 2 : 0)];
    const armNear = pose === 'up' ? [cx - 3, 5 + crouch] : pose === 'down' ? [cx + 10, base - 3] : pose === 'heap' ? [cx - 6, hipY + 9] : [cx - 10 + (stepA ? -2 : 2), chestY + 18];
    const arm = (sh, hand, tones) => { const mid = [(sh[0] + hand[0]) / 2 + (pose === 'up' ? (sh[0] < cx ? -5 : 4) : 3), (sh[1] + hand[1]) / 2 + 1]; limb(f, sh[0], sh[1], mid[0], mid[1], 8, tones); limb(f, mid[0], mid[1], hand[0], hand[1], 7, tones); lump(f, hand[0], hand[1], 5, 5, tones); for (const d of [-2, 0, 2]) px(f, hand[0] + d, hand[1] + 1, 'ß'); };
    arm(shFar, armFar, FAR);
    lump(f, cx + 2, hipY - 2, 13, 8, CU); lump(f, cx, hipY - 1, 12, 3, VD);                                                 // hips and a green-bronze belt
    lump(f, cx - 1, chestY, 16, 13, CU); lump(f, cx - 6, chestY - 8, 11, 8, CU);                                             // chest and the hump behind the neck
    for (let k = 0; k < 4; k++) line(f, cx - 12 + k * 6, hipY + 2, cx - 12 + k * 6 - 1, hipY + 9, k % 2 ? 'Ü' : 'ß');        // hanging plates
    for (const [dx, dy, r] of [[-9, -6, 4], [4, 3, 3], [-2, 11, 4], [8, -9, 2.5], [-14, 2, 2.5]]) lump(f, cx + dx, chestY + dy, r, r * 0.8, VD);       // verdigris
    for (const [dx, dy] of [[-6, -3], [0, -4], [6, -3], [-4, 6], [4, 6]]) px(f, cx + dx, chestY + dy, 'Ë');                  // rivets
    line(f, cx - 10, chestY - 1, cx + 12, chestY + 1, 'ß');                                                                 // a seam between the chest plates
    // the head: a bull's, pushed out ahead of the hump, with horns, a ring in the nose and eyes of sea-green light
    const hx = cx + 14 + lean * 0.5, hy = chestY - 14 + (pose === 'down' ? 6 : pose === 'heap' ? 12 : 0) + (pose === 'rise' ? 3 : 0);
    lump(f, hx, hy, 8.5, 7.5, CU); lump(f, hx + 7, hy + 3, 6, 4.5, CU); lump(f, hx - 1, hy - 5, 3, 2, VD);
    px(f, hx + 11, hy + 4, 'ß'); px(f, hx + 9, hy + 5, 'ß');
    line(f, hx + 12, hy + 6, hx + 12, hy + 9, 'Ë'); line(f, hx + 11, hy + 9, hx + 9, hy + 10, 'Ë');
    const eyeC = awake ? 'Ñ' : 'ß';
    for (const dx of [2, 6]) { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) px(f, hx + dx + a, hy - 2 + b, eyeC); px(f, hx + dx, hy - 3, 'ß'); px(f, hx + dx + 1, hy - 3, 'ß'); }
    line(f, hx + 4, hy + 2, hx + 11, hy + 8, 'ß');
    for (const [bx, dir] of [[hx - 4, -1], [hx + 4, 1]]) {                                                                   // horns: out, then sweeping up
      const pts = [[0, 0], [dir * 3, -2], [dir * 6, -4], [dir * 8, -7], [dir * 8, -10], [dir * 6, -12]];
      for (let i = 0; i < pts.length - 1; i++) { line(f, bx + pts[i][0] + 1, hy - 4 + pts[i][1], bx + pts[i + 1][0] + 1, hy - 4 + pts[i + 1][1], i > 2 ? 'Ä' : 'Ö'); line(f, bx + pts[i][0], hy - 4 + pts[i][1], bx + pts[i + 1][0], hy - 4 + pts[i + 1][1], i > 2 ? 'Ê' : 'Ä'); }
    }
    lump(f, hx - 6, hy + 2, 3, 4, ['Ö', 'Ü', 'Ü', 'ß']);
    arm(shNear, armNear, CU);
    outline(f); return f;
  };
  saveSheet('bossMinotaur', ['heap', 'rise', 'walk0', 'walk1', 'up', 'down'].map(minotaur),
    { anchorX: 28, baseline: 63, anims: { idle: { frames: [0], fps: 1 }, rise: { frames: [1], fps: 1 }, walk: { frames: [2, 3], fps: 3 }, windup: { frames: [4], fps: 1 }, recover: { frames: [5], fps: 1 } } });
};
