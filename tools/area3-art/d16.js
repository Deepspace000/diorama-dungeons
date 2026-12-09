// Block pictures and the final boss for dungeon 16, The Garnet Citadel: deep red granite flecked with pale rose gold,
// ruby-lit where it is carved. Called by make-art.js like d12.js. The boss, The Garnet King, is a crowned armoured giant.
module.exports = function (A) {
  const { hex, RGB, GLOW, newFrame, px, outline, saveSheet, makeSurface, MOTIFS } = A;
  MOTIFS.crown = ['..........', '#..#..#..#', '#.######.#', '##########', '.########.', '.########.', '..######..', '...####...', '....##....', '..........'];
  // lightest to darkest: a granite that is red, not brown, with the darkest shade nearly wine
  const granite = { stone: ['#ecc4c4', '#c89aa0', '#9a6470', '#6c3c4c', '#3e2030'].map(hex), mossc: ['#ffe8c8', '#f0c0a0', '#c88c80'].map(hex) };
  const seed = 16000;
  makeSurface('garnet_rock', seed + 1, { ...granite, mossAt: 0.86, level: 0.9 });
  makeSurface('garnet_moss', seed + 2, { ...granite, mossAt: 0.66, level: 0.9 });
  makeSurface('garnet_top', seed + 3, { ...granite, mossAt: 0.64, level: 0.7, bump: 1.2 });
  makeSurface('garnet_lichen', seed + 4, { ...granite, mossAt: 0.86, level: 0.9, lichen: [[255, 70, 100], [255, 190, 120]] });
  makeSurface('garnet_cracked', seed + 5, { ...granite, mossAt: 0.96, level: 1.6, cracks: 46 });
  makeSurface('garnet_carved', seed + 6, { ...granite, mossAt: 2, level: 1.5, motif: 'crown', cracks: 2 });

  // ── The Garnet King: a crowned giant in red-black plate with a ruby for a heart, twice the golem's size ──
  const ink = (letters, light = {}) => { for (const [k, v] of Object.entries(letters)) RGB[k] = hex(v); Object.assign(GLOW, light); };
  ink({
    'Ⓐ': '#e8a090', 'Ⓑ': '#b04458', 'Ⓒ': '#762238', 'Ⓓ': '#3e0e1e',     // plate, lightest to darkest
    'Ⓔ': '#ffe08a', 'Ⓕ': '#d8a040', 'Ⓖ': '#8a5a20',                       // gold crown and trim
    'Ⓗ': '#ff3a5a', 'Ⓘ': '#ffc0c8',                                       // the ruby heart and eyes
    'Ⓙ': '#6a7ab0', 'Ⓚ': '#2c3458',                                       // a cold blue cloak and blade
  }, { 'Ⓗ': 1, 'Ⓘ': 1, 'Ⓔ': 0.35 });
  const king = (pose) => {
    const W = 66, H = 84, f = newFrame(W, H), cx = 30, base = 82, u = 2;
    const R = (x, y, w, h, c) => { for (let j = 0; j < h * u; j++) for (let i = 0; i < w * u; i++) px(f, cx + x * u + i, base - (y + h) * u + j + 1, c); };
    // a plate: lit on its top and left edge, shaded on its bottom and right edge
    const plate = (x, y, w, h, tone = 0) => {
      const [lt, md, dk] = tone ? ['Ⓑ', 'Ⓒ', 'Ⓓ'] : ['Ⓐ', 'Ⓑ', 'Ⓒ'];
      for (let j = 0; j < h * u; j++) for (let i = 0; i < w * u; i++) px(f, cx + x * u + i, base - (y + h) * u + j + 1, j === h * u - 1 || i === w * u - 1 ? dk : j === 0 || i === 0 ? lt : md);
    };
    const s = pose === 'walk1' ? 1 : 0, up = pose === 'up', down = pose === 'down', lean = down ? 2 : 0;
    if (pose === 'heap') {                           // a still suit of armour seated, head bowed, hands on a great sword
      R(-9, 0, 18, 4, 'Ⓚ'); plate(-8, 0, 7, 5, 1); plate(1, 0, 7, 5); plate(-7, 5, 14, 7); plate(-9, 11, 6, 5, 1); plate(3, 11, 6, 5); plate(-4, 12, 8, 5); plate(-3, 17, 6, 4, 1);
      for (let i = 0; i < 3; i++) R(-3 + i * 2, 21, 1, 2 - (i % 2), 'Ⓔ'); R(-4, 20, 8, 1, 'Ⓕ');
      R(0, 3, 1, 14, 'Ⓙ'); R(-2, 14, 5, 1, 'Ⓖ'); outline(f); return f;
    }
    if (pose === 'rise') {
      R(-10, 0, 20, 5, 'Ⓚ'); plate(-7, 0, 6, 6, 1); plate(1, 0, 6, 6); plate(-8, 6, 16, 8); plate(-12, 4, 4, 9, 1); plate(8, 4, 4, 9); plate(-5, 14, 10, 5);
      plate(-4, 19, 8, 5, 1); R(-3, 21, 2, 1, 'Ⓘ'); R(1, 21, 2, 1, 'Ⓘ'); R(-2, 9, 3, 3, 'Ⓗ');
      for (let i = 0; i < 3; i++) R(-4 + i * 3, 24, 2, 3 - (i % 2), 'Ⓔ'); R(-4, 24, 8, 1, 'Ⓕ'); outline(f); return f;
    }
    // standing: far arm, cloak behind, legs, body, head with crown, near arm
    R(-9 + lean, 5, 5, 12, 'Ⓚ'); R(-8 + lean, 6, 3, 10, 'Ⓙ');                                   // the cloak hanging behind
    const armFar = up ? 20 : down ? 2 : 8 - s, armNear = up ? 20 : down ? 0 : 7 + s;
    plate(6 + lean + (down ? 4 : 0), armFar, 5, 6, 1); plate(6 + lean, armFar + 6, 4, 6, 1); if (up) R(7, 26, 4, 3, 'Ⓕ');                 // far arm
    plate(-7, s ? 2 : 0, 6, 5); plate(1, s ? 0 : 2, 6, 5, 1); plate(-6, 5, 5, 4, 1); plate(1, 5, 5, 4);                          // legs
    R(-7, s ? 2 : 0, 6, 1, 'Ⓓ'); R(1, s ? 0 : 2, 6, 1, 'Ⓓ');
    plate(-8 + lean, 9, 8, 5); plate(lean, 9, 8, 5, 1); R(-8 + lean, 13, 16, 1, 'Ⓕ');                                           // hips and belt
    plate(-9 + lean, 14, 6, 6, 1); plate(-3 + lean, 14, 8, 6); plate(4 + lean, 14, 6, 6, 1); plate(-8 + lean, 20, 16, 4);        // chest and shoulders
    R(-1 + lean, 15, 3, 3, 'Ⓗ'); R(0 + lean, 16, 1, 1, 'Ⓘ');                                                                  // the ruby heart
    plate(-12 + lean, 19, 5, 6); plate(7 + lean, 19, 5, 6, 1);                                                                  // pauldrons
    plate(-4 + lean * 2, 24, 8, 6); R(-3 + lean * 2, 26, 7, 1, 'Ⓓ'); R(-2 + lean * 2, 26, 2, 1, 'Ⓘ'); R(2 + lean * 2, 26, 2, 1, 'Ⓘ');  // helm and eyes
    R(-5 + lean * 2, 30, 10, 1, 'Ⓕ');                                                                                           // crown
    for (const [dx, hh] of [[-5, 4], [-3, 2], [-1, 5], [1, 2], [3, 4]]) R(dx + lean * 2, 31, 1, hh, dx === -1 ? 'Ⓗ' : 'Ⓔ');
    // the near arm and a greatsword
    if (up) { plate(-14, 14, 5, 6); plate(-15, 20, 5, 7); R(-13, 26, 3, 3, 'Ⓕ'); R(-13, 29, 3, 12, 'Ⓙ'); }
    else if (down) { plate(-7, 8, 5, 5); plate(-3, 4, 5, 5, 1); plate(0, 0, 6, 5); }
    else { plate(-14, armNear + 6, 4, 6); plate(-15, armNear, 5, 7); R(-15, armNear - 1, 4, 1, 'Ⓕ'); R(-14, armNear - 6, 2, 6, 'Ⓙ'); }
    outline(f); return f;
  };
  saveSheet('bossGarnet', ['heap', 'rise', 'walk0', 'walk1', 'up', 'down'].map(king),
    { anchorX: 30, baseline: 83, anims: { idle: { frames: [0], fps: 1 }, rise: { frames: [1], fps: 1 }, walk: { frames: [2, 3], fps: 3 }, windup: { frames: [4], fps: 1 }, recover: { frames: [5], fps: 1 } } });
};
