// Block pictures for dungeon 19, The Cloud Fields: heaped white cloud, blue in its hollows, a little rose where the sun warms it.
module.exports = function (A) {
  const { hex, makeSurface } = A, P = (list) => list.map(hex);
  const white = P(['#f4f8ff', '#e2ecfc', '#ccdcf6', '#aec2ea', '#8aa2d2']), rose = P(['#fbf4fa', '#f4e4f2', '#e4d0ee', '#c8bce6', '#a8a0d0']), blue = P(['#e8f0fc', '#d0e0f8', '#b4caf0', '#92ace0', '#748ec6']);
  const fluff = P(['#ffffff', '#fbfdff', '#f0f6ff']), seed = 19000;
  makeSurface('cloud_rock', seed + 1, { stone: white, mossc: fluff, mossAt: 0.9, level: 0.7, cracks: 0, bump: 0.5 });
  makeSurface('cloud_moss', seed + 2, { stone: rose, mossc: fluff, mossAt: 0.9, level: 0.7, cracks: 0, bump: 0.5 });
  makeSurface('cloud_top', seed + 3, { stone: white, mossc: fluff, mossAt: 0.6, level: 0.6, cracks: 0, bump: 0.5 });
  makeSurface('cloud_lichen', seed + 4, { stone: blue, mossc: fluff, mossAt: 0.92, level: 0.8, cracks: 0, bump: 0.5, lichen: [[255, 226, 150], [255, 170, 205]] });
  makeSurface('cloud_cracked', seed + 5, { stone: blue, mossc: fluff, mossAt: 0.97, level: 1.2, cracks: 30, bump: 0.6 });
  makeSurface('cloud_carved', seed + 6, { stone: rose, mossc: fluff, mossAt: 0.97, level: 0.8, motif: 'sun', cracks: 0 });
};
