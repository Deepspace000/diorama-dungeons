// Block pictures for dungeon 20, The Star Reaches: dark violet rock of the asteroids with pale dust on top (star_*),
// and the steel plates of the star ship, with small lights in them (hull_*).
module.exports = function (A) {
  const { hex, makeSurface, MOTIFS } = A, P = (list) => list.map(hex);
  MOTIFS.star = ['....##....', '....##....', '...####...', '##########', '.########.', '..######..', '..######..', '.###..###.', '.##....##.', '##......##'];
  const rock = P(['#8a80c0', '#665c9c', '#4a4278', '#322c58', '#1e1a3c']), blue = P(['#7a90c8', '#586ca4', '#3e4e80', '#2a365e', '#181f3e']), plum = P(['#a878b8', '#805a94', '#5c4070', '#3e2a50', '#261a34']);
  const dust = P(['#e8e4ff', '#c8c2f0', '#a8a0d8']), seed = 20000;
  makeSurface('star_rock', seed + 1, { stone: rock, mossc: dust, mossAt: 0.97, level: 1.3, cracks: 6 });
  makeSurface('star_moss', seed + 2, { stone: blue, mossc: dust, mossAt: 0.9, level: 1.3, cracks: 4 });
  makeSurface('star_top', seed + 3, { stone: P(['#f0ecff', '#d4cef4', '#b4acdc', '#9088bc', '#6c649a']), mossc: dust, mossAt: 0.7, level: 1.1, bump: 0.8, cracks: 0 });
  makeSurface('star_lichen', seed + 4, { stone: plum, mossc: dust, mossAt: 0.97, level: 1.3, cracks: 4, lichen: [[120, 240, 255], [255, 150, 230]] });
  makeSurface('star_cracked', seed + 5, { stone: rock, mossc: dust, mossAt: 0.99, level: 2.0, cracks: 40 });
  makeSurface('star_carved', seed + 6, { stone: blue, mossc: dust, mossAt: 0.98, level: 1.2, motif: 'star', cracks: 2 });
  const steel = P(['#a8bcd4', '#8298b4', '#5e748e', '#42566e', '#2a394c']), dark = P(['#7e90aa', '#5e708a', '#445468', '#2e3c4e', '#1c2734']), brass = P(['#e8c878', '#c09a50', '#94703a', '#6a4e2a', '#44321c']);
  const sheen = P(['#e0ecf8', '#c4d4e8', '#a8bcd4']);
  makeSurface('hull_rock', seed + 11, { stone: steel, mossc: sheen, mossAt: 0.99, level: 0.7, cracks: 0, bump: 0.4 });
  makeSurface('hull_moss', seed + 12, { stone: dark, mossc: sheen, mossAt: 0.99, level: 0.7, cracks: 0, bump: 0.4 });
  makeSurface('hull_top', seed + 13, { stone: P(['#c0d0e4', '#9cb0c8', '#7890aa', '#58708a', '#3c5068']), mossc: sheen, mossAt: 0.95, level: 0.6, cracks: 0, bump: 0.5 });
  makeSurface('hull_lichen', seed + 14, { stone: dark, mossc: sheen, mossAt: 0.99, level: 0.7, cracks: 0, bump: 0.4, lichen: [[90, 230, 255], [255, 190, 90]] });
  makeSurface('hull_cracked', seed + 15, { stone: brass, mossc: sheen, mossAt: 0.99, level: 1.6, cracks: 36 });
  makeSurface('hull_carved', seed + 16, { stone: brass, mossc: sheen, mossAt: 0.99, level: 0.8, motif: 'star', cracks: 0 });
};
