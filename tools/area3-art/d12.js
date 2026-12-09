// Block pictures for dungeon 12, The Glass Cathedral: white marble with grey and lilac veining, glazed pale blue where it is overgrown.
// Every file in tools/area3-art/ is a CommonJS module like this one; make-art.js calls each with the same toolbox as art-hills.js.
module.exports = function (A) {
  const { hex, makeSurface, MOTIFS } = A;
  MOTIFS.cross = ['....##....', '....##....', '....##....', '##########', '##########', '....##....', '....##....', '....##....', '....##....', '..........'];
  const marble = { stone: ['#fffaf2', '#f8ece6', '#e8d4d8', '#c8a8c0', '#8c6e98'].map(hex), mossc: ['#c8f0ff', '#88d0f0', '#4c9cd0'].map(hex) };
  const seed = 9000;
  makeSurface('marble_rock', seed + 1, { ...marble, mossAt: 0.9, level: 0.9 });
  makeSurface('marble_moss', seed + 2, { ...marble, mossAt: 0.7, level: 0.9 });
  makeSurface('marble_top', seed + 3, { ...marble, mossAt: 0.62, level: 0.7, bump: 1.2 });
  makeSurface('marble_lichen', seed + 4, { ...marble, mossAt: 0.84, level: 0.9, lichen: [[255, 150, 190], [150, 200, 255]] });
  makeSurface('marble_cracked', seed + 5, { ...marble, mossAt: 0.95, level: 1.6, cracks: 46 });
  makeSurface('marble_carved', seed + 6, { ...marble, mossAt: 2, level: 0.9, motif: 'cross', cracks: 2 });
};
