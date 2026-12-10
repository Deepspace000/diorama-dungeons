// Block pictures for dungeon 17, The Tangled Wood: dark forest earth with roots of moss in it; the tops of blocks are grass.
module.exports = function (A) {
  const { hex, makeSurface, MOTIFS } = A;
  MOTIFS.leaf = ['..........', '....##....', '...####...', '..######..', '..######..', '.###..###.', '.##....##.', '..#.##.#..', '....##....', '....##....'];
  const earth = { stone: ['#94704e', '#765840', '#5c4232', '#443026', '#2c1e1a'].map(hex), mossc: ['#86bc54', '#5a9644', '#376e36'].map(hex) };
  const grass = { stone: ['#84cc54', '#64b446', '#4c9c3e', '#388236', '#28662e'].map(hex), mossc: ['#bce478', '#a0d864', '#84cc54'].map(hex) };
  const seed = 17000;
  makeSurface('wood_rock', seed + 1, { ...earth, mossAt: 0.97, level: 1.5 });
  makeSurface('wood_moss', seed + 2, { ...earth, mossAt: 0.74, level: 1.4 });
  makeSurface('wood_top', seed + 3, { ...grass, mossAt: 0.7, level: 1.4, bump: 1.2, cracks: 0 });
  makeSurface('wood_lichen', seed + 4, { ...earth, mossAt: 0.9, level: 1.5, lichen: [[190, 255, 120], [120, 240, 200]] });
  makeSurface('wood_cracked', seed + 5, { ...earth, mossAt: 0.97, level: 2.2, cracks: 46 });
  makeSurface('wood_carved', seed + 6, { ...earth, mossAt: 0.92, level: 1.4, motif: 'leaf', cracks: 2 });
};
