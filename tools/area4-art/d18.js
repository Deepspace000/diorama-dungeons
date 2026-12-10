// Block pictures for dungeon 18, The Wave Rock Desert: rock laid down in bands of red, orange and cream; the tops of blocks are sand.
module.exports = function (A) {
  const { hex, makeSurface, MOTIFS } = A;
  MOTIFS.sun = ['....##....', '.#..##..#.', '..#....#..', '...####...', '##.####.##', '##.####.##', '...####...', '..#....#..', '.#..##..#.', '....##....'];
  const P = (list) => list.map(hex);
  const red = P(['#d86a40', '#bc5030', '#9c3c28', '#7a2c22', '#541e1c']), orange = P(['#f0a058', '#dc8444', '#c06a36', '#9a502c', '#703a24']);
  const cream = P(['#f6cc94', '#e6b47c', '#d09a66', '#b07e52', '#8a6240']), rust = P(['#b8482c', '#9a3824', '#7c2c20', '#5e221c', '#401818']), rose = P(['#f0a08a', '#dc8470', '#c06858', '#9a4e46', '#703836']);
  const drift = P(['#fff0c8', '#f8dca0', '#ecc884']), sand = { stone: P(['#fff0c4', '#f8dea0', '#ecca84', '#dcb26c', '#c49a5a']), mossc: P(['#fffbe4', '#fff4cc', '#fbe6b0']) };
  const seed = 18000;
  makeSurface('sand_rock', seed + 1, { stone: red, bands: [red, orange, cream, rust], mossc: drift, mossAt: 0.99, level: 1.3, wave: 0.22 });
  makeSurface('sand_moss', seed + 2, { stone: red, bands: [orange, cream, rose, red], mossc: drift, mossAt: 0.86, level: 1.3, wave: 0.25, phase: 2 });
  makeSurface('sand_top', seed + 3, { ...sand, mossAt: 0.78, level: 1.2, bump: 0.8, cracks: 0 });
  makeSurface('sand_lichen', seed + 4, { stone: red, bands: [rust, orange, cream, red], mossc: drift, mossAt: 0.97, level: 1.4, wave: 0.3, phase: 4, lichen: [[255, 190, 120], [255, 140, 170]] });
  makeSurface('sand_cracked', seed + 5, { stone: red, bands: [red, orange, cream, rust], mossc: drift, mossAt: 0.99, level: 2.0, cracks: 40, wave: 0.22 });
  makeSurface('sand_carved', seed + 6, { stone: orange, mossc: drift, mossAt: 0.97, level: 1.3, motif: 'sun', cracks: 2 });
};
