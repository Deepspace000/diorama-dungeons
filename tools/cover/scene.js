// Cover scenes for the itch.io picture: the name carved in (or raised out of) rock, built with the game's own
// stone (buildWorld), lit the way the dungeons are lit (baked coloured light + live torches), with flowerbeds at the foot of
// the letters, the village behind, the adventurers and a goat. Query: ?v=A|B|C|D|W  (W = the wide one)  &k=<light scale>
// Run:  npx electron . "--shot=out.png" --page=tools/cover/scene.html --width=1260 --height=1000 "--query=v=A" --shot-delay=12000
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Grid } from '../../src/sim/grid.js';
import { buildWorld, pixelBox } from '../../src/world.js';
import { GLYPHS } from '../../src/hud.js';
import { Lens } from '../../src/post.js';
import { loadSprites, PixelSprite } from '../../src/sprite.js';
import { pixelTex, softTex } from '../../src/assets.js';
import { THEMES } from '../../src/themes.js';
import { rng } from '../../src/sim/rng.js';
import { getLevel } from '../../src/levels.js';

const Q = new URLSearchParams(location.search), V = Q.get('v') || 'A', KL = Number(Q.get('k') || 1);
const WPX = window.innerWidth, HPX = window.innerHeight, ASPECT = WPX / HPX, FOV = 24, PITCH = THREE.MathUtils.degToRad(16);
const R = rng(Number(Q.get('seed') || 11)), rr = (a, b) => a + (b - a) * R(), pick = (l) => l[Math.floor(R() * l.length)];
const hex = (h) => new THREE.Color(h);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(window.devicePixelRatio); renderer.setSize(WPX, HPX, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = Number(Q.get('exposure') || 1.1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, ASPECT, 3, 400);

// ───────── the glyphs ─────────
const glyph = (ch) => (GLYPHS[ch] || GLYPHS['?']).split('/');
const lineW = (s) => [...s].reduce((w, ch) => w + glyph(ch)[0].length + 1, -1);
// every pixel of a line as grid cells; y0 is the bottom row of the letters; returns the letters' cells and one box per letter
function letters(text, x0, y0) {
  const cells = [], boxes = []; let x = x0;
  for (const ch of text) {
    const g = glyph(ch), w = g[0].length;
    g.forEach((row, r) => [...row].forEach((p, c) => { if (p === '#') cells.push([x + c, y0 + 6 - r]); }));
    boxes.push({ ch, x, w, y: y0 }); x += w + 1;
  }
  return { cells, boxes, x0, x1: x - 1, y0, y1: y0 + 6 };
}

// ───────── the plan of each picture ─────────
// grid cells: '#' rock, '.' air, 'H' rope ladder. y counts up. The camera shows viewH cells from the bottom (yBottom).
const air = (g, x0, y0, x1, y1) => g.fill(x0, y0, x1, y1, '.');
const rock = (g, x0, y0, x1, y1) => g.fill(x0, y0, x1, y1, '#');
const ladder = (g, x, y0, y1) => { for (let y = y0; y <= y1; y++) g.set(x, y, 'H'); };
const lamp = (color, x, y, z, light) => ({ kind: 'lamp', color, x, y, z, count: 0, size: 1, light });
const crys = (color, x, y, z, count, size, light, hanging = false) => ({ kind: 'crystals', color, x, y, z, count, size, light, hanging });
const shroom = (color, x, y, z, count, size, light) => ({ kind: 'mushrooms', color, x, y, z, count, size, light });

const BLOOM = {
  dusk: ['#ff8c74', '#fff0c8', '#ffd23c', '#ff7a9a', '#c8a0ff', '#74bcec', '#ffb488'],
  cool: ['#fff0c8', '#b8a0ff', '#ff8ab8', '#74bcec', '#c8f08c', '#ffd23c'],
  warm: ['#ffd23c', '#ff9a50', '#ff6a7a', '#fff0c8', '#c8a0ff', '#ffb0d0'],
};
const PLAN = {};

PLAN.A = () => {   // the name carved into a cliff, a flowered gallery under it with the walkers, the dungeon at the right, the village above on the left
  const W = 70, H = 34, g = new Grid(W, H), decor = [];
  air(g, 2, 2, 67, 7);                                           // the gallery
  const L2 = letters('DUNGEONS', 3, 12), L1 = letters('DIORAMA', 6, 22);
  for (const [x, y] of [...L1.cells, ...L2.cells]) g.set(x, y, '.');
  // the dungeon at the right: two more floors, ladders up to the daylight
  air(g, 50, 10, 67, 14); air(g, 50, 18, 67, 22); air(g, 53, 7, 54, 9); air(g, 64, 15, 65, 17); air(g, 53, 23, 54, 33);
  ladder(g, 53, 2, 22); ladder(g, 53, 23, 33); ladder(g, 65, 10, 17);
  for (const b of [...L1.boxes, ...L2.boxes]) decor.push(lamp(b.y === 12 ? 'amber' : 'gold', b.x + b.w / 2, b.y + 3, -0.6, 3.4));
  decor.push(crys('cyan', 58, 10, -0.9, 6, 1.1, 5), shroom('violet', 61, 10, -1, 4, 1.2, 3.6), crys('magenta', 57, 22, -0.4, 5, 0.9, 3.8, true), shroom('teal', 62, 18, -1, 4, 1.1, 3.6), crys('cyan', 66, 18, -0.9, 5, 1.0, 4.6),
    crys('magenta', 14, 7, -0.3, 5, 0.9, 3.6, true), crys('violet', 30, 7, -0.3, 5, 1.0, 3.6, true), crys('cyan', 45, 7, -0.3, 4, 0.9, 3.2, true),
    shroom('pink', 8, 2, -1, 4, 1.2, 3.4), shroom('teal', 26, 2, -1.1, 4, 1.1, 3), shroom('violet', 47, 2, -1.1, 4, 1.2, 3.4));
  return {
    W, H, g, decor, theme: 'gallery', daylight: true, start: { x: 53, y: 2 }, view: { cx: 35, yBottom: -2.4, viewH: 56 }, bloom: BLOOM.dusk,
    washes: [0x2c3c90, 0x70401a, 0x145c60, 0x4a2e90], glowBack: ['#ffb040', '#ffc050'],
    lines: [L1, L2], troughs: [{ x0: L2.x0 - 0.6, x1: L2.x1 + 1.6, y: 11.9 }, { x0: L1.x0 - 0.6, x1: L1.x1 + 1.6, y: 21.9 }], vineBase: [12, 22],
    carpets: [{ x0: 3, x1: 49, y: 2 }, { x0: 55, x1: 66, y: 2 }, { x0: 51, x1: 66, y: 10 }, { x0: 51, x1: 66, y: 18 }],
    torches: [{ x: 1.4, y: 15 }, { x: 51.2, y: 15 }, { x: 1.4, y: 25 }, { x: 51.2, y: 27 }],
    walkers: [{ id: 'hero', x: 37.5 }, { id: 'hero5', x: 40.6 }, { id: 'hero9', x: 43.4 }, { id: 'goat2', x: 34.2, goat: true }],
    village: { x: 22, y: 41, w: 60, z: -9, tint: [1.1, 1.0, 0.95], additive: true }, sky: ['#120a24', '#3a1d46', '#1a0c20'],
    lights: [{ c: 0xffa050, p: [1.0, 19, 6], i: 320, shadow: true }, { c: 0xffb060, p: [51.5, 21, 6], i: 300, shadow: true }, { c: 0xff8a40, p: [26, 0.5, 7], i: 120 }, { c: 0x6a8cff, p: [30, 16, 22], i: 160 }, { c: 0xff5ca8, p: [8, 4, 6], i: 60 }, { c: 0x49c8ff, p: [58, 12, 6], i: 70 }, { c: 0xffa050, p: [60, 20, 6], i: 70 }, { c: 0xc87aff, p: [60, 4, 6], i: 60 }],
  };
};

PLAN.B = () => {   // raised stone letters standing on two ledges in a hall at the top, the dungeon floors below, the village over the slab
  const W = 70, H = 38, g = new Grid(W, H), decor = [];
  air(g, 2, 14, 53, 36);                                          // the hall
  rock(g, 2, 22, 53, 23);                                         // the shelf for the first line
  const L2 = letters('DUNGEONS', 4, 14), L1 = letters('DIORAMA', 7, 24);
  for (const [x, y] of [...L1.cells, ...L2.cells]) g.set(x, y, '#');
  air(g, 2, 3, 67, 8); air(g, 54, 14, 67, 19); air(g, 54, 9, 55, 13); air(g, 62, 9, 63, 13); air(g, 56, 20, 57, 30);
  ladder(g, 54, 3, 18); ladder(g, 62, 3, 13);
  decor.push(lamp('amber', 12, 17, -0.4, 4), lamp('gold', 28, 17, -0.4, 4), lamp('amber', 44, 17, -0.4, 4), lamp('gold', 14, 27, -0.4, 4), lamp('amber', 30, 27, -0.4, 4), lamp('gold', 42, 27, -0.4, 4),
    crys('cyan', 58, 14, -0.9, 6, 1.1, 5), shroom('violet', 64, 14, -1, 4, 1.2, 3.6), shroom('teal', 10, 3, -1, 4, 1.2, 3.4), crys('magenta', 20, 8, -0.3, 5, 1.0, 3.8, true), crys('cyan', 36, 8, -0.3, 5, 0.9, 3.8, true),
    shroom('pink', 30, 3, -1, 4, 1.1, 3.2), crys('violet', 46, 8, -0.3, 5, 1.0, 3.8, true), shroom('violet', 50, 3, -1, 4, 1.2, 3.4), crys('cyan', 60, 8, -0.3, 4, 0.9, 3.2, true));
  return {
    W, H, g, decor, theme: 'peach', daylight: true, start: { x: 56, y: 14 }, view: { cx: 35, yBottom: -2.4, viewH: 56 }, bloom: BLOOM.warm,
    washes: [0x7a4a22, 0x603818, 0x40683a, 0x806030], dim: [{ x0: 2, y0: 14, x1: 53, y1: 36, o: 0.82 }],
    lines: [L1, L2], troughs: [{ x0: L2.x0 - 0.7, x1: L2.x1 + 1.7, y: 14.0, front: true }, { x0: L1.x0 - 0.7, x1: L1.x1 + 1.7, y: 24.0, front: true }], vineBase: [14, 24],
    carpets: [{ x0: 3, x1: 66, y: 3 }, { x0: 55, x1: 66, y: 14 }],
    torches: [{ x: 1.4, y: 19 }, { x: 53.8, y: 19 }, { x: 1.4, y: 28 }, { x: 53.8, y: 28 }],
    walkers: [{ id: 'hero2', x: 57.5, y: 14 }, { id: 'hero6', x: 60.5, y: 14 }, { id: 'hero11', x: 63.8, y: 14 }, { id: 'goat4', x: 55.8, y: 14, goat: true }],
    village: { x: 18, y: 49, w: 66, z: -9, tint: [1.15, 1.0, 0.9], additive: true }, sky: ['#0c0820', '#2a1840', '#1a0c20'],
    lights: [{ c: 0xffa858, p: [-2, 22, 9], i: 160, shadow: true }, { c: 0xffc070, p: [57, 25, 9], i: 150, shadow: true }, { c: 0xff7a40, p: [30, 11, 9], i: 60 }, { c: 0x7a9cff, p: [30, 30, 22], i: 70 }, { c: 0xff5ca8, p: [30, 2, 8], i: 40 }],
  };
};

PLAN.C = () => {   // a dark mossy wall: the name carved large with crystals glowing in the letters, the village through a wide opening above, the dungeon below and right
  const W = 70, H = 56, g = new Grid(W, H), decor = [];
  const L2 = letters('DUNGEONS', 12, 16), L1 = letters('DIORAMA', 15, 26);
  for (const [x, y] of [...L1.cells, ...L2.cells]) g.set(x, y, '.');
  air(g, 3, 3, 67, 8);                                            // the hall at the foot
  air(g, 9, 37, 60, 52);                                          // the opening
  for (const [dx, dy] of [[9, 52], [10, 52], [9, 51], [60, 52], [59, 52], [60, 51], [9, 37], [60, 37]]) g.set(dx, dy, '#');
  air(g, 58, 12, 67, 16); air(g, 58, 20, 67, 24); air(g, 58, 28, 67, 33); air(g, 64, 9, 65, 11); air(g, 60, 17, 61, 19); air(g, 64, 25, 65, 27);
  ladder(g, 64, 3, 11); ladder(g, 60, 12, 19); ladder(g, 64, 20, 27);
  for (const b of [...L1.boxes, ...L2.boxes]) decor.push(crys(pick(['cyan', 'violet', 'magenta', 'mint']), b.x + b.w / 2, b.y + 0.3, -0.5, 4, 0.8, 4.2), lamp('amber', b.x + b.w / 2, b.y + 4, -0.5, 2.4));
  decor.push(shroom('teal', 8, 3, -1, 5, 1.3, 4), shroom('violet', 20, 3, -1, 4, 1.2, 3.6), crys('cyan', 34, 8, -0.3, 6, 1.1, 4.4, true), shroom('pink', 44, 3, -1, 4, 1.2, 3.6), crys('magenta', 52, 8, -0.3, 5, 1, 4, true),
    crys('cyan', 62, 12, -0.9, 6, 1.1, 5), shroom('violet', 66, 20, -1, 4, 1.2, 3.8), crys('magenta', 62, 28, -0.9, 6, 1.1, 5), crys('cyan', 14, 8, -0.3, 4, 0.9, 3, true));
  return {
    W, H, g, decor, theme: 'cistern', daylight: false, start: { x: 64, y: 3 }, view: { cx: 35, yBottom: -0.5, viewH: 56 }, bloom: BLOOM.cool,
    washes: [0x103c48, 0x1a5a4a, 0x2a2060, 0x104868], glowBack: ['#ffb040', '#ffc050'],
    lines: [L1, L2], troughs: [{ x0: L2.x0 - 0.6, x1: L2.x1 + 1.6, y: 15.9 }, { x0: L1.x0 - 0.6, x1: L1.x1 + 1.6, y: 25.9 }], vineBase: [16, 26],
    carpets: [{ x0: 4, x1: 66, y: 3 }, { x0: 59, x1: 66, y: 12 }, { x0: 59, x1: 66, y: 20 }],
    torches: [{ x: 7.4, y: 20 }, { x: 62.6, y: 20 }, { x: 7.4, y: 30 }, { x: 62.6, y: 30 }],
    walkers: [{ id: 'hero3', x: 28.5 }, { id: 'hero7', x: 31.5 }, { id: 'hero10', x: 34.4 }, { id: 'goat5', x: 25.8, goat: true }],
    window: { x0: 10, x1: 59, y0: 38, y1: 51, z: -1.42 }, village: { img: true, tint: [1.0, 0.95, 0.9] }, sky: ['#05030c', '#05030c', '#05030c'],
    lights: [{ c: 0xffa050, p: [7.5, 24, 6], i: 280, shadow: true }, { c: 0xffa858, p: [62.5, 24, 6], i: 260, shadow: true }, { c: 0x49c8ff, p: [35, 6, 9], i: 30 }, { c: 0xff7a40, p: [35, 13, 9], i: 30 }, { c: 0x9a5cff, p: [35, 34, 14], i: 40 }],
  };
};

PLAN.D = () => {   // by night: the dungeon at the left, the village under the moon at the right, letters carved and lit from below
  const W = 70, H = 34, g = new Grid(W, H), decor = [];
  air(g, 2, 2, 67, 7);
  const L2 = letters('DUNGEONS', 19, 12), L1 = letters('DIORAMA', 22, 22);
  for (const [x, y] of [...L1.cells, ...L2.cells]) g.set(x, y, '.');
  air(g, 2, 10, 19, 14); air(g, 2, 18, 19, 22); air(g, 15, 7, 16, 9); air(g, 4, 15, 5, 17); air(g, 16, 23, 17, 33);
  ladder(g, 16, 2, 22); ladder(g, 16, 23, 33); ladder(g, 4, 10, 17);
  for (const b of [...L1.boxes, ...L2.boxes]) decor.push(crys(pick(['cyan', 'violet']), b.x + b.w / 2, b.y + 0.2, -0.6, 3, 0.7, 2.4), lamp('amber', b.x + b.w / 2, b.y + 3, -0.5, 2.2));
  decor.push(crys('cyan', 10, 10, -0.9, 6, 1.1, 5), shroom('violet', 7, 10, -1, 4, 1.2, 3.6), crys('magenta', 12, 22, -0.4, 5, 0.9, 3.8, true), shroom('teal', 8, 18, -1, 4, 1.1, 3.6), crys('cyan', 3, 18, -0.9, 5, 1.0, 4.6),
    crys('magenta', 30, 7, -0.3, 5, 0.9, 3.4, true), crys('violet', 46, 7, -0.3, 5, 1.0, 3.4, true), crys('cyan', 60, 7, -0.3, 4, 0.9, 3, true),
    shroom('pink', 24, 2, -1, 4, 1.2, 3), shroom('teal', 40, 2, -1.1, 4, 1.1, 3), shroom('violet', 56, 2, -1.1, 4, 1.2, 3));
  return {
    W, H, g, decor, theme: 'glowcap', daylight: false, start: { x: 16, y: 2 }, view: { cx: 35, yBottom: -2.4, viewH: 56 }, bloom: BLOOM.cool, night: true,
    washes: [0x102060, 0x182a70, 0x0c2a58, 0x301a68], glowBack: ['#ff9a40', '#ffb050'],
    lines: [L1, L2], troughs: [{ x0: L2.x0 - 0.6, x1: L2.x1 + 1.6, y: 11.9 }, { x0: L1.x0 - 0.6, x1: L1.x1 + 1.6, y: 21.9 }], vineBase: [12, 22],
    carpets: [{ x0: 3, x1: 66, y: 2 }, { x0: 3, x1: 18, y: 10 }, { x0: 3, x1: 18, y: 18 }],
    torches: [{ x: 17.6, y: 15 }, { x: 68.6, y: 15 }, { x: 17.6, y: 26 }, { x: 68.6, y: 26 }],
    walkers: [{ id: 'hero4', x: 30.4, left: true }, { id: 'hero12', x: 33.4, left: true }, { id: 'hero8', x: 36.4, left: true }, { id: 'goat6', x: 39.2, goat: true, left: true }],
    village: { x: 49, y: 41, w: 60, z: -9, tint: [0.34, 0.5, 1.1], additive: true, moon: true }, sky: ['#02030c', '#0a1030', '#1a2450'],
    lights: [{ c: 0xff9a44, p: [30, -1.2, 9], i: 420, shadow: true }, { c: 0xff7a30, p: [52, -1.2, 9], i: 300 }, { c: 0xffa050, p: [18.5, 20, 6], i: 220, shadow: true }, { c: 0x4a6aff, p: [48, 28, 22], i: 120 }, { c: 0xff5ca8, p: [8, 4, 6], i: 70 }],
  };
};

PLAN.W = () => {   // the wide one: A, opened out
  const W = 108, H = 30, g = new Grid(W, H), decor = [];
  air(g, 2, 2, 105, 7);
  const L2 = letters('DUNGEONS', 31, 11), L1 = letters('DIORAMA', 34, 20);
  for (const [x, y] of [...L1.cells, ...L2.cells]) g.set(x, y, '.');
  air(g, 80, 10, 105, 14); air(g, 80, 18, 105, 22); air(g, 83, 7, 84, 9); air(g, 100, 15, 101, 17); air(g, 83, 23, 84, 29);
  ladder(g, 83, 2, 22); ladder(g, 83, 23, 29); ladder(g, 101, 10, 17);
  for (const b of [...L1.boxes, ...L2.boxes]) decor.push(lamp(b.y === 11 ? 'amber' : 'gold', b.x + b.w / 2, b.y + 3, -0.6, 3.4));
  decor.push(crys('cyan', 90, 10, -0.9, 6, 1.1, 5), shroom('violet', 95, 10, -1, 4, 1.2, 3.6), crys('magenta', 88, 22, -0.4, 5, 0.9, 3.8, true), shroom('teal', 97, 18, -1, 4, 1.1, 3.6), crys('cyan', 103, 18, -0.9, 5, 1.0, 4.6),
    crys('magenta', 14, 7, -0.3, 5, 0.9, 3.6, true), crys('violet', 40, 7, -0.3, 5, 1.0, 3.6, true), crys('cyan', 62, 7, -0.3, 4, 0.9, 3.2, true), crys('violet', 76, 7, -0.3, 4, 0.9, 3.2, true),
    shroom('pink', 10, 2, -1, 4, 1.2, 3.4), shroom('teal', 50, 2, -1.1, 4, 1.1, 3), shroom('violet', 78, 2, -1.1, 4, 1.2, 3.4));
  return {
    W, H, g, decor, theme: 'gallery', daylight: true, start: { x: 83, y: 2 }, view: { cx: 54, yBottom: -2.0, viewH: 56 }, bloom: BLOOM.dusk,
    washes: [0x2c3c90, 0x70401a, 0x145c60, 0x4a2e90], glowBack: ['#ffb040', '#ffc050'],
    lines: [L1, L2], troughs: [{ x0: L2.x0 - 0.6, x1: L2.x1 + 1.6, y: 10.9 }, { x0: L1.x0 - 0.6, x1: L1.x1 + 1.6, y: 19.9 }], vineBase: [11, 20],
    carpets: [{ x0: 3, x1: 78, y: 2 }, { x0: 85, x1: 104, y: 2 }, { x0: 81, x1: 104, y: 10 }, { x0: 81, x1: 104, y: 18 }],
    torches: [{ x: 29.4, y: 14 }, { x: 79.6, y: 14 }, { x: 29.4, y: 24 }, { x: 79.6, y: 24 }],
    walkers: [{ id: 'hero', x: 66.5 }, { id: 'hero5', x: 69.8 }, { id: 'hero9', x: 72.8 }, { id: 'goat2', x: 63.2, goat: true }],
    village: { x: 30, y: 38, w: 84, z: -9, tint: [1.1, 1.0, 0.95], additive: true }, sky: ['#120a24', '#3a1d46', '#1a0c20'],
    lights: [{ c: 0xffa050, p: [29, 18, 7], i: 360, shadow: true }, { c: 0xffb060, p: [80, 18, 7], i: 340, shadow: true }, { c: 0xff8a40, p: [55, 0.5, 8], i: 150 }, { c: 0x6a8cff, p: [55, 16, 26], i: 190 }, { c: 0xff5ca8, p: [14, 4, 6], i: 60 }],
  };
};

// R: the name in raised blocks of rock standing in flowerbeds in a dark hall, lit by torches; under it the village seen through a great
// opening at the left, the dungeon's floors at the right, the walkers and the goat going from one to the other.  &s=1|2|3 picks the stone and the hour
PLAN.R = () => {
  const S = Number(Q.get('s') || 1), W = 59, H = 50, g = new Grid(W, H), decor = [];
  air(g, 3, 27, 55, 45);                                          // the hall
  rock(g, 3, 35, 55, 36);                                         // the shelf the first line stands on
  const L2 = letters('DUNGEONS', 6, 27), L1 = letters('DIORAMA', 9, 37);
  air(g, 3, 3, 27, 20);                                           // the opening on the village
  for (const [dx, dy] of [[3, 20], [4, 20], [3, 19], [27, 20], [26, 20], [27, 19], [5, 20], [25, 20], [3, 18], [27, 18]]) g.set(dx, dy, '#');
  air(g, 28, 3, 55, 7);                                           // the way through to the dungeon
  air(g, 33, 11, 55, 15); air(g, 33, 19, 55, 23); air(g, 36, 8, 37, 10); air(g, 51, 16, 52, 18); air(g, 30, 8, 30, 8);
  ladder(g, 36, 3, 15); ladder(g, 52, 11, 23);
  decor.push(crys('cyan', 42, 11, -0.9, 6, 1.2, 5), shroom('violet', 47, 11, -1, 4, 1.3, 3.6), crys('magenta', 40, 23, -0.4, 5, 1.0, 3.8, true), shroom('teal', 45, 19, -1, 4, 1.2, 3.6), crys('cyan', 54, 19, -0.9, 5, 1.1, 4.6),
    lamp('amber', 34.5, 13, -0.6, 3), lamp('gold', 38, 21, -0.6, 3), crys('violet', 46, 7, -0.3, 5, 1.0, 3.4, true), shroom('pink', 50, 3, -1, 4, 1.3, 3.2), crys('cyan', 31, 7, -0.3, 4, 0.9, 3, true), shroom('teal', 41, 3, -1, 3, 1.1, 2.6));
  const style = {
    1: { theme: 'cistern', washes: [0x103c48, 0x1a4a4a, 0x2a2060, 0x104868], stone: [1.9, 1.72, 1.45], dim: 0x020a10, win: [1.0, 0.96, 0.9], bloom: BLOOM.dusk, warm: 0xffa050, cool: 0x49c8ff },
    2: { theme: 'gallery', washes: [0x1a2470, 0x2a1c68, 0x0c2a58, 0x301a68], stone: [1.55, 1.65, 1.95], dim: 0x03030f, win: [0.42, 0.58, 1.1], bloom: BLOOM.cool, warm: 0xff9440, cool: 0x6a7cff, night: true },
    3: { theme: 'kiln', washes: [0x6a2418, 0x7a3a14, 0x501830, 0x70301a], stone: [2.0, 1.6, 1.3], dim: 0x0c0306, win: [1.08, 0.94, 0.84], bloom: BLOOM.warm, warm: 0xffb060, cool: 0xff5ca8 },
  }[S];
  return {
    W, H, g, decor, theme: style.theme, daylight: false, start: { x: 36, y: 3 }, view: { cx: 29.5, yBottom: 0.6, viewH: 48.6 }, bloom: style.bloom, fs: 2.1, hs: 4.3,
    washes: style.washes, dim: [{ x0: 3, y0: 27, x1: 55, y1: 45, o: 0.9, c: style.dim }],
    raised: [L1, L2], stone: style.stone,
    lines: [L1, L2], troughs: [{ x0: L2.x0 - 1.2, x1: L2.x1 + 2.2, y: 27.0 }, { x0: L1.x0 - 1.2, x1: L1.x1 + 2.2, y: 37.0 }], vineBase: [27, 37],
    carpets: [{ x0: 4, x1: 35, y: 3 }, { x0: 38, x1: 54, y: 3 }, { x0: 38, x1: 51, y: 11 }, { x0: 34, x1: 51, y: 19 }],
    torches: [{ x: 2.2, y: 30 }, { x: 56.8, y: 30 }, { x: 2.2, y: 40 }, { x: 56.8, y: 40 }, { x: 28.6, y: 12 }],
    walkers: [{ id: 'hero', x: 19.5 }, { id: 'hero5', x: 24.2 }, { id: 'hero9', x: 28.8 }, { id: 'goat2', x: 14.4, goat: true }],
    window: { x0: 3, x1: 27, y0: 3, y1: 20, z: -1.42, img: './town2.png', tint: style.win, moon: style.night }, sky: ['#05030c', '#05030c', '#05030c'], night: false,
    lights: [
      { c: style.warm, p: [1.5, 33, 7], i: 520, shadow: true }, { c: style.warm, p: [57.5, 42, 7], i: 480, shadow: true },      // the torches at the ends of the hall, raking across the letters
      { c: style.warm, p: [29, 27.6, 5.5], i: 150 }, { c: style.warm, p: [29, 37.6, 5.5], i: 130 },                              // glow from the beds
      { c: style.cool, p: [58, 30, 9], i: 200 }, { c: style.cool, p: [2, 44, 9], i: 120 },                                         // crystal light from the other side
      { c: 0xfff0d8, p: [29.5, 36, 30], i: 240 },                                                                                  // a little fill, so the faces read
      { c: 0x49c8ff, p: [44, 13, 6], i: 60 }, { c: 0xc87aff, p: [44, 5, 6], i: 50 }, { c: 0xffb060, p: [16, 6, 8], i: 90 },
    ],
  };
};

// G: a real level (the Glass Cathedral's fifth floor: the stained-glass hall and the moonlit rampart) with the name hewn out of the rock
// above them, in blocks of gem-coloured stone with gems set in them, standing in flowerbeds, under coloured lights.
//   &s=1|2|3 the colours of the stone   &bx=,by= shift the box
PLAN.G = () => {
  const S = Number(Q.get('s') || 1), LV = getLevel(12), floor = LV.floors[4], X0 = 36, Y0 = 18, X1 = 124, Y1 = 76, o = 44 - X0;
  const W = X1 - X0 + 1, H = Y1 - Y0 + 1, g = new Grid(W, H);
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) g.set(x - X0, y - Y0, floor.grid.get(x, y));
  rock(g, 0, 30, W - 1, H - 1);                                   // the rock the name is cut from (the gulf that was here is filled)
  air(g, o + 12, 34, o + 60, 51); rock(g, o + 12, 41, o + 60, 42);   // the hall of the name, and the shelf the first line stands on
  const L2 = letters('DUNGEONS', o + 13, 34), L1 = letters('DIORAMA', o + 16, 43);
  air(g, o + 38, 21, o + 70, 27); ladder(g, o + 58, 7, 26);       // a fountain court in the wall over the rampart, and the ladder up to it
  const gone = (f) => ['gulf', 'mist', 'bridge'].includes(f.kind) || (f.y !== undefined && f.y - Y0 >= 30);
  const inside = (f) => [f.x, f.x0, f.x1].every((v) => v === undefined || (v >= X0 && v <= X1)) && [f.y, f.to].every((v) => v === undefined || (v >= Y0 && v <= Y1));
  const move = (f) => { const m = { ...f }; for (const k of ['x', 'x0', 'x1']) if (k in m) m[k] -= X0; for (const k of ['y', 'to', 'top']) if (k in m) m[k] -= Y0; return m; };
  const feats = floor.feats.filter(inside).filter((f) => !gone(f)).map(move), decor = floor.decor.filter(inside).filter((f) => !gone(f)).map(move);
  feats.push({ kind: 'statue', y: 21, to: 25, dir: 1, x: o + 43 }, { kind: 'statue', y: 21, to: 25, dir: 1, x: o + 65 }, { kind: 'lampbay', y: 21, to: 25, dir: 1, x: o + 47 }, { kind: 'lampbay', y: 21, to: 25, dir: 1, x: o + 61 });
  decor.push(crys('sky', o + 40.5, 21, -1, 5, 1.2, 4), crys('rose', o + 68.5, 21, -1, 5, 1.1, 4), shroom('rose', o + 45.5, 21, -1, 3, 1.2, 3), crys('sky', o + 63, 27, -0.4, 4, 0.9, 3, true),
    lamp('amber', o + 2.5, 14, -0.6, 4), lamp('rose', o + 12.5, 14, -0.6, 3.6), lamp('amber', o + 22.5, 14, -0.6, 4), lamp('gold', o + 31, 20, -0.6, 3.6), lamp('amber', o + 8, 22, -0.6, 3.4), lamp('rose', o + 26, 24, -0.6, 3.4),
    lamp('gold', o + 41, 25, -0.6, 3.6), lamp('amber', o + 66, 25, -0.6, 3.6), lamp('amber', o + 37, 12, -0.6, 3.4), lamp('gold', o + 60.5, 12, -0.6, 3.4), lamp('amber', o + 68, 9, -0.6, 3.2));
  const level = { ...floor, grid: g, start: { x: -100, y: 0 }, mobs: [], stops: [], secret: null, secrets: [], traps: [], decor, feats };
  const GEM = { ruby: [1.9, 0.5, 0.62], sapphire: [0.5, 0.78, 2.1], emerald: [0.45, 1.7, 0.85], amethyst: [1.35, 0.68, 2.1], topaz: [2.1, 1.25, 0.45], aqua: [0.45, 1.75, 1.85], rose: [2.1, 0.7, 1.25], citrine: [1.95, 1.75, 0.5], moon: [1.5, 1.6, 1.95], pearl: [1.9, 1.85, 1.8] };
  const sets = { 1: ['ruby', 'sapphire', 'emerald', 'amethyst', 'topaz', 'aqua', 'rose', 'citrine'], 2: ['sapphire', 'moon', 'amethyst', 'aqua', 'pearl', 'sapphire', 'amethyst', 'moon'], 3: ['ruby', 'topaz', 'rose', 'citrine', 'ruby', 'topaz', 'rose', 'citrine'] }[S];
  const cl = { 1: [0xff4fa8, 0x3ad0ff, 0x9a6cff, 0x5cff9a], 2: [0x6a7cff, 0x3ad0ff, 0xb48cff, 0x8ac8ff], 3: [0xff5a4a, 0xffb040, 0xff4fa8, 0xffd060] }[S];
  return {
    W, H, level, seed: LV.id * 100 + 4, theme: LV.theme, daylight: false, start: { x: o + 40, y: 7 }, view: { cx: o + 36.5 + Number(Q.get('bx') || 0), yBottom: 5.2 + Number(Q.get('by') || 0), viewH: Number(Q.get('vh') || 49.5) }, bloom: BLOOM.dusk, fs: 1.6, hs: 3.8, glow: Number(Q.get('lg') || 0.42),
    washes: [0x8a7c78, 0x7a7088, 0x6c6488, 0x646c8c], ambient: 0x2c2834,
    fountain: { x: o + 53.5, y: 21 }, foe: { id: Q.get('foe') || 'bossGargoyle', x: o + Number(Q.get('fx') || 64.6), y: 7, s: Number(Q.get('fsz') || 0.95) },
    dim: [{ x0: o + 12, y0: 34, x1: o + 60, y1: 51, o: 0.9, c: 0x04030c }],
    raised: [L1, L2], gemSet: sets.map((k) => GEM[k].map((v) => v * Number(Q.get('gk') || 0.56))), stoneTex: 'marble_rock',
    lines: [L1, L2], troughs: [{ x0: L2.x0 - 1.0, x1: L2.x1 + 2.0, y: 33.2 }, { x0: L1.x0 - 1.0, x1: L1.x1 + 2.0, y: 42.2 }], vineBase: [34, 43],
    carpets: [{ x0: o + 39, x1: o + 49, y: 21 }, { x0: o + 59, x1: o + 69, y: 21 }], torches: [{ x: o + 10.6, y: 36.5 }, { x: o + 62.4, y: 36.5 }, { x: o + 10.6, y: 45.5 }, { x: o + 62.4, y: 45.5 }],
    walkers: [{ id: 'hero', x: o + 43.5, y: 7 }, { id: 'hero5', x: o + 47.8, y: 7 }, { id: 'hero9', x: o + 52, y: 7 }, { id: 'goat2', x: o + 39.2, y: 7, goat: true }],
    sky: ['#05030c', '#05030c', '#05030c'],
    lights: [
      { c: cl[0], p: [o + 11, 38, 4.5], i: 300, shadow: true }, { c: cl[1], p: [o + 62, 47, 4.5], i: 300, shadow: true },       // coloured light from each end
      { c: 0xffa040, p: [o + 36, 34.4, 5], i: 170 }, { c: 0xffc060, p: [o + 36, 43.4, 5], i: 150 },                             // warm from the beds
      { c: cl[2], p: [o + 22, 52, 7], i: 180 }, { c: cl[3], p: [o + 50, 52, 7], i: 120 },                                       // and two more from above
      { c: 0xfff0e0, p: [o + 36.5, 43, 30], i: Number(Q.get('fill') || 40) },                                                  // a little fill, so the faces read
      { c: 0xff5ca8, p: [o + 6, 10, 5], i: 150 }, { c: 0x3ad0c8, p: [o + 28, 9, 5], i: 130 }, { c: 0xffa040, p: [o + 16, 18, 5], i: 150 }, { c: 0x9a6cff, p: [o + 30, 26, 5], i: 110 },      // the hall
      { c: 0x49c8ff, p: [o + 53.5, 25.5, 3.5], i: 90 }, { c: 0xff7ac0, p: [o + 42, 23, 4], i: 90 }, { c: 0xffb050, p: [o + 66, 23, 4], i: 100 },                                              // the fountain court
      { c: 0x7a6cff, p: [o + 40, 13, 5], i: 90 }, { c: 0xff5a4a, p: [o + 64.6, 10, 4], i: 120 },                                                                                         // the rampart: moonlight, and red on the foe
    ],
  };
};

const P = PLAN[V]();
if (P.washes && THEMES[P.theme]) Object.assign(THEMES[P.theme], { washes: P.washes });
if (P.ambient !== undefined && THEMES[P.theme]) THEMES[P.theme].ambient = P.ambient;
const P0 = P;
const world = P.level ? buildWorld(P.level, { seed: P.seed, daylight: false, theme: P.theme }) : buildWorld({ grid: P.g, decor: P.decor, stops: [], mobs: [], start: P.start }, { seed: Number(Q.get('wseed') || 700), daylight: P.daylight, theme: P.theme });
scene.add(world.group);

// ───────── sky and the village behind ─────────
function skyTexture(c) {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, c[0]); gr.addColorStop(0.55, c[1]); gr.addColorStop(1, c[2]); x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
if (!P.level) scene.background = skyTexture(P.sky);
const townTex = new THREE.TextureLoader().load('./town.png'); townTex.colorSpace = THREE.SRGBColorSpace;
if (P.village && !P.village.img) {
  const v = P.village, h = v.w * 904 / 1603;
  const fade = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const x = cv.getContext('2d'); const gr = x.createRadialGradient(32, 32, 14, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#fff'); gr.addColorStop(1, '#000'); x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64); x.save(); x.translate(32, 32); x.scale(1, 0.9); x.translate(-32, -32); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); x.restore(); return new THREE.CanvasTexture(cv); })();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(v.w, h), new THREE.MeshBasicMaterial({ alphaMap: fade, map: townTex, color: new THREE.Color(...v.tint), transparent: true, blending: v.additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, toneMapped: false }));
  m.position.set(v.x, v.y, v.z); m.renderOrder = -5; scene.add(m);
  if (v.moon) {
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('fx/halo.png'), color: new THREE.Color(0.8, 0.9, 1.6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
    moon.scale.setScalar(16); moon.position.set(8 + P.W * 0.8, P.H + 22, -30); scene.add(moon);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.2, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.6), toneMapped: false })); disc.position.set(8 + P.W * 0.8, P.H + 22, -29.9); scene.add(disc);
  }
}
if (P.night) {      // stars
  const n = 260, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([rr(-10, P.W + 10), rr(P.H + 2, P.H + 40), -40], i * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 0.45, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false })));
}
if (P.window) {      // the opening: the village seen through it, set just in front of the back wall
  const w = P.window, ww = w.x1 - w.x0 + 1, hh = w.y1 - w.y0 + 1, iw = w.img ? 2008 : 1603, ih = w.img ? 1134 : 904;
  const t = w.img ? new THREE.TextureLoader().load(w.img) : townTex.clone(); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  const wantAsp = ww / hh, imgAsp = iw / ih, cropW = Math.min(1, wantAsp / imgAsp), cropH = Math.min(1, imgAsp / wantAsp);
  t.repeat.set(cropW, cropH); t.offset.set((1 - cropW) / 2, (1 - cropH) * 0.45);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), new THREE.MeshBasicMaterial({ map: t, color: w.tint ? new THREE.Color(...w.tint) : new THREE.Color(1.5, 1.35, 1.2), toneMapped: false }));
  m.position.set((w.x0 + w.x1 + 1) / 2, (w.y0 + w.y1 + 1) / 2, w.z); scene.add(m);
  if (w.moon) { const disc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.6, 1.9), toneMapped: false })); disc.position.set(w.x0 + 5, w.y1 - 2.6, w.z + 0.02); scene.add(disc); const bite = new THREE.Mesh(new THREE.CircleGeometry(1.35, 40), new THREE.MeshBasicMaterial({ color: 0x0a1230, toneMapped: false })); bite.position.set(w.x0 + 5.8, w.y1 - 2.3, w.z + 0.03); scene.add(bite); }
}

// letters carved in: a lit panel at the bottom of each hole (so the slot glows like lamp-lit or crystal-lit stone); letters raised: the wall behind them dimmed
if (P.glowBack) {
  const gs = [], cols = P.glowBack.map(hex);
  for (const L of P.lines) for (const [x, y] of L.cells) {
    const g = new THREE.PlaneGeometry(1, 1), n = g.attributes.position.count, c = new Float32Array(n * 3), base = pick(cols), k = rr(0.8, 1.15);
    for (let i = 0; i < n; i++) { const top = g.attributes.position.getY(i) > 0 ? 0.75 : 1; c.set([base.r * k * top * 2.0, base.g * k * top * 2.0, base.b * k * top * 2.0], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.translate(x + 0.5, y + 0.5, -0.5); gs.push(g);
    const f = new THREE.PlaneGeometry(1, 3).rotateX(-Math.PI / 2), nf = f.attributes.position.count, cf = new Float32Array(nf * 3);
    for (let i = 0; i < nf; i++) { const e = f.attributes.position.getZ(i) < 0 ? 1.0 : 0.55; cf.set([base.r * k * e * 1.7, base.g * k * e * 1.7, base.b * k * e * 1.7], i * 3); }
    f.setAttribute('color', new THREE.BufferAttribute(cf, 3)); f.translate(x + 0.5, y + 0.02, 0); gs.push(f);
  }
  scene.add(new THREE.Mesh(mergeGeometries(gs), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true })));
}
if (P.dim) for (const d of P.dim) { const m = new THREE.Mesh(new THREE.PlaneGeometry(d.x1 - d.x0 + 1, d.y1 - d.y0 + 1), new THREE.MeshBasicMaterial({ color: d.c || 0x05030a, transparent: true, opacity: d.o, depthWrite: false })); m.position.set((d.x0 + d.x1 + 1) / 2, (d.y0 + d.y1 + 1) / 2, -1.42); scene.add(m); }

// ───────── flowers, flowerbeds, torches ─────────
const leafTex = pixelTex('blocks/leaves_pale.png');
const flowerMat = new THREE.MeshStandardMaterial({ map: leafTex, vertexColors: true, roughness: 1 });
flowerMat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive + vColor.rgb * 0.3;'); };
const pieces = [];
const box = (x, y, z, w, h, d, col, rot) => {
  const g = new THREE.BoxGeometry(w, h, d); const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set([col.r, col.g, col.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(rot)); g.translate(x, y, z); pieces.push(g);
};
const GREEN = new THREE.Color(0.38, 0.62, 0.26), boost = (c, k = 1.1) => new THREE.Color(c.r * k, c.g * k, c.b * k);
const leafCol = () => { const k = 0.8 + R() * 0.35; return new THREE.Color(GREEN.r * k, GREEN.g * k, GREEN.b * k); };
let FS = 1;
function flower(x, y, z, col, h, kind = 0) {
  const i0 = pieces.length; flower0(x, y, z, col, h, kind);
  if (FS !== 1) for (let i = i0; i < pieces.length; i++) pieces[i].translate(-x, -y, -z).scale(FS, FS, FS).translate(x, y, z);
}
function flower0(x, y, z, col, h, kind = 0) {
  box(x, y + h / 2, z, 0.04, h, 0.04, leafCol());
  if (R() < 0.5) box(x + (R() < 0.5 ? -0.06 : 0.06), y + h * 0.35, z, 0.11, 0.04, 0.05, leafCol());
  const yh = y + h, c = boost(col);
  if (kind === 1) { box(x, yh - 0.04, z, 0.2, 0.2, 0.07, new THREE.Color(0.55, 0.36, 0.18)); for (const [dx, dy] of [[0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]]) box(x + dx, yh - 0.04 + dy, z - 0.01, dx ? 0.1 : 0.2, dy ? 0.1 : 0.2, 0.05, boost(new THREE.Color('#ffd23c'))); }
  else if (kind === 2) { for (let k = 0; k < 5; k++) { const w = 0.15 - k * 0.018; box(x + (k % 2 ? 0.03 : -0.03), yh - 0.1 - k * 0.13, z, w, 0.11, w, c); } }
  else if (R() < 0.6) { box(x, yh, z, 0.2, 0.08, 0.08, c); box(x, yh, z, 0.08, 0.2, 0.08, c); box(x, yh, z + 0.04, 0.09, 0.09, 0.05, new THREE.Color(1.4, 1.2, 0.4)); }
  else { box(x, yh - 0.03, z, 0.12, 0.17, 0.12, c); box(x, yh + 0.07, z, 0.16, 0.05, 0.16, boost(new THREE.Color(c.r * 0.7 + 0.3, c.g * 0.7 + 0.3, c.b * 0.7 + 0.3), 1)); }
}
const tuft = (x, y, z) => { for (let k = 0; k < 2; k++) box(x + (k - 0.5) * 0.08, y + 0.08, z, 0.05, rr(0.12, 0.22), 0.05, leafCol()); };
const bloomCols = P.bloom.map(hex);
const drift = (x) => bloomCols[(Math.floor(x / 2.3) * 3 + 7) % bloomCols.length];

// the carpets of flowers on the dungeon floors: drifts at the back, a low border at the front, a strip in the middle left clear
FS = P.fs ? 1.5 : 1;
for (const c of P.carpets) for (let x = c.x0; x < c.x1; x += rr(0.2, 0.3) * (P.fs ? 1.4 : 1)) {
  const col = () => (R() < 0.86 ? drift(x) : pick(bloomCols));
  for (const z0 of [-1.1, -0.9, -0.7, -0.5, -0.3, -0.1, 0.1]) {
    if (R() < 0.12) continue;
    if (R() < 0.3) box(x, c.y + 0.07, z0, 0.42, rr(0.1, 0.17), 0.34, new THREE.Color(rr(0.3, 0.45), rr(0.45, 0.6), rr(0.28, 0.42)));
    const tall = z0 < -0.6 ? 1.5 : z0 < -0.2 ? 1.1 : 0.8;
    flower(x + rr(-0.15, 0.15), c.y, z0 + rr(-0.07, 0.07), col(), rr(0.16, 0.34) * tall, R() < 0.07 && z0 < -0.2 ? 2 : 0);
    if (R() < 0.3) tuft(x + 0.1, c.y, z0 + 0.05);
  }
  if (R() < 0.6) flower(x + rr(-0.12, 0.12), c.y, rr(1.05, 1.32), col(), rr(0.1, 0.2));
}

// the stone troughs along the foot of each line of letters, banked with flowers, and a few climbing the face
const rockTex = pixelTex('blocks/rock.png'), rockN = pixelTex('blocks/rock_n.png', { srgb: false });
const stoneMat = new THREE.MeshStandardMaterial({ map: rockTex, normalMap: rockN, roughness: 0.92, color: new THREE.Color(1.15, 1.1, 1.1) });
const stoneGeos = [];
const stone = (x, y, z, w, h, d) => { const g = pixelBox(w, h, d, 64, R); g.translate(x, y, z); stoneGeos.push(g); };
const mossMat = new THREE.MeshStandardMaterial({ map: pixelTex('blocks/rock_moss.png'), normalMap: pixelTex('blocks/rock_moss_n.png', { srgb: false }), roughness: 0.95, color: new THREE.Color(1.1, 1.1, 1.1) });
FS = P.fs || 1;
P.troughs.forEach((t, ti) => {
  const w = t.x1 - t.x0, zc = 2.25, yb = t.y - 0.62;
  for (let x = t.x0; x < t.x1 - 0.2; x += 1) { const ww = Math.min(1, t.x1 - x) - 0.04; stone(x + ww / 2, yb + 0.32, zc, ww, 0.62 + rr(-0.05, 0.05), 1.5 + rr(-0.06, 0.06)); }       // the trough, in blocks
  for (let x = t.x0; x < t.x1 - 0.5; x += rr(2, 3.4)) stone(x + 0.4, yb - 0.25, 1.95 + rr(-0.05, 0.05), 0.7, 0.5, 0.9);                                        // corbels under it
  box((t.x0 + t.x1) / 2, t.y - 0.03, zc, w - 0.12, 0.09, 1.34, new THREE.Color(0.28, 0.2, 0.14));                                                           // soil
  for (let x = t.x0 + 0.15; x < t.x1 - 0.1; x += rr(0.17, 0.26) * (P.fs ? 1.5 : 1)) {
    const col = () => (R() < 0.82 ? drift(x + ti * 5) : pick(bloomCols));
    for (const z0 of [1.7, 1.9, 2.1, 2.3, 2.5, 2.7]) {
      if (R() < 0.16) continue;
      const tall = z0 < 1.95 ? 1.5 : z0 < 2.3 ? 1.15 : 0.8;
      if (R() < 0.3) box(x, t.y + 0.07, z0, 0.4, rr(0.1, 0.18), 0.3, new THREE.Color(rr(0.3, 0.45), rr(0.45, 0.6), rr(0.28, 0.42)));
      flower(x + rr(-0.1, 0.1), t.y, z0 + rr(-0.05, 0.05), col(), rr(0.22, 0.45) * tall, R() < 0.08 ? 2 : R() < 0.06 ? 1 : 0);
      if (R() < 0.25) tuft(x + 0.1, t.y, z0 + 0.05);
    }
  }
  for (let x = t.x0 + 0.3; x < t.x1 - 0.3; x += rr(1.6, 3)) {      // hanging tails over the front edge
    const len = rr(0.3, 0.9); for (let i = 0; i < len / 0.22; i++) box(x + Math.sin(i * 1.7 + x) * 0.05, t.y - 0.12 - i * 0.22, 3.02, 0.06, 0.26, 0.06, leafCol());
  }
});

// the name in raised blocks of rock: one block a pixel, uneven faces, a few chipped, moss on some tops. With gemSet each letter is a
// stone of its own colour, every block a slightly different hue, with cut gems set in the faces
if (P.raised) {
  const geos = [], moss = [], gems = [], has = new Set(); for (const L of P.raised) for (const [x, y] of L.cells) has.add(x + ',' + y);
  const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  let li = 0;
  for (const L of P.raised) for (const b of L.boxes) {
    const base = P.gemSet ? new THREE.Color(...P.gemSet[li % P.gemSet.length]) : new THREE.Color(...P.stone); li++;
    for (const [x, y] of L.cells) {
      if (x < b.x || x >= b.x + b.w) continue;
      const chip = R() < 0.1, w = chip ? rr(0.78, 0.9) : 1.02, h = chip ? rr(0.8, 0.92) : 1.02, d = rr(2.1, 2.6), zf = rr(0.75, 1.2);
      const hsl = {}; base.getHSL(hsl); const odd = P.gemSet && R() < 0.07 ? new THREE.Color(...pick(P.gemSet)) : null;
      const c = odd || new THREE.Color().setHSL((hsl.h + rr(-0.035, 0.035) + 1) % 1, Math.min(1, hsl.s * rr(0.8, 1.1)), hsl.l * rr(0.78, 1.18));
      if (!odd) c.multiplyScalar(Math.max(base.r, base.g, base.b) / Math.max(c.r, c.g, c.b) * rr(0.8, 1.1));
      const g = paint(pixelBox(w, h, d, 64, R), c); g.translate(x + 0.5 + (chip ? rr(-0.06, 0.06) : 0), y + 0.5 - (1.02 - h) / 2, zf - d / 2); geos.push(g);
      if (!has.has(x + ',' + (y + 1)) && R() < 0.16) { const m = pixelBox(rr(0.6, 1.0), 0.14, rr(0.8, 1.6), 64, R); m.translate(x + 0.5, y + 1.06, zf - 0.6); moss.push(m); }
      if (P.gemSet) for (let k = 0, n = R() < 0.42 ? 1 : 0; k < n; k++) {      // gems set in the face
        const r = rr(0.2, 0.34), gc0 = R() < 0.2 ? new THREE.Color(...pick(P.gemSet)) : c.clone(), gh = {}; gc0.getHSL(gh); const gc = new THREE.Color().setHSL(gh.h, Math.min(1, gh.s * 1.15), 0.5).multiplyScalar(1.5);
        const gg = paint(new THREE.OctahedronGeometry(r, 0), gc); gg.scale(1, rr(1, 1.3), 0.6); gg.rotateZ(rr(-0.4, 0.4)); gg.translate(x + 0.5 + rr(-0.16, 0.16), y + 0.5 + rr(-0.16, 0.16), zf + 0.02); gems.push(gg);
      }
    }
  }
  const tx = P.stoneTex ? [pixelTex(`blocks/${P.stoneTex}.png`), pixelTex(`blocks/${P.stoneTex}_n.png`, { srgb: false })] : [rockTex, rockN];
  const mat = new THREE.MeshStandardMaterial({ map: tx[0], normalMap: tx[1], roughness: 0.85, vertexColors: true });
  if (P.glow) mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * ${P.glow.toFixed(3)};`); };
  const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  if (moss.length) { const mm = new THREE.Mesh(mergeGeometries(moss), mossMat); mm.castShadow = true; mm.receiveShadow = true; scene.add(mm); }
  if (gems.length) {
    const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.15, flatShading: true });
    gm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive + vColor.rgb * 0.3;'); };
    scene.add(new THREE.Mesh(mergeGeometries(gems.map((g) => g.toNonIndexed())), gm));
  }
}
// vines with flowers climbing the face from the troughs, a little way up between letters
for (let i = 0; i < P.lines.length; i++) {
  const t = P.troughs[i], base = t.y;
  for (let x = t.x0 + 0.5; x < t.x1 - 0.4; x += rr(1.7, 3.4)) {
    const len = rr(1.2, 3.0), side = R() < 0.5 ? -1 : 1, col = drift(x);
    for (let k = 0; k * 0.26 < len; k++) { const yy = base + 0.1 + k * 0.26, wig = Math.sin(k * 1.7 + x) * 0.06; box(x + wig, yy, 1.62, 0.06, 0.3, 0.06, leafCol()); box(x + side * 0.09 + wig, yy + 0.05, 1.66, 0.15, 0.1, 0.07, leafCol()); if (k % 3 === 2) flower(x + wig + side * 0.1, yy, 1.7, pick([col, pick(bloomCols)]), 0.0, 0); }
  }
}
// ivy at the cliff edges and ceilings of the gallery
let flowerMesh = null;
{ const geo = mergeGeometries(pieces); flowerMesh = new THREE.Mesh(geo, flowerMat); flowerMesh.castShadow = true; flowerMesh.receiveShadow = true; scene.add(flowerMesh); }
{ const geo = mergeGeometries(stoneGeos); const m = new THREE.Mesh(geo, stoneMat); m.castShadow = true; m.receiveShadow = true; scene.add(m); }

// torches on the face: a post, an iron cup, a flame, and a live light
const woodMat = new THREE.MeshStandardMaterial({ map: pixelTex('blocks/planks.png'), roughness: 1, color: new THREE.Color(0.7, 0.55, 0.45) });
const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.1, 0.6), toneMapped: false });
const flames = [];
for (const t of P.torches) {
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.7, 0.18), woodMat); post.position.set(t.x, t.y, 1.85); post.castShadow = true; scene.add(post);
  const cup = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.42), new THREE.MeshStandardMaterial({ color: 0x2c2833, roughness: 0.6, metalness: 0.5 })); cup.position.set(t.x, t.y + 0.95, 1.85); scene.add(cup);
  const stay = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.5), new THREE.MeshStandardMaterial({ color: 0x2c2833, roughness: 0.6, metalness: 0.5 })); stay.position.set(t.x, t.y + 0.4, 1.6); scene.add(stay);
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.46, 0.26), flameMat), f2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), flameMat);
  f1.position.set(t.x, t.y + 1.28, 1.85); f2.position.set(t.x + 0.03, t.y + 1.56, 1.85); scene.add(f1, f2); flames.push(f1, f2);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('fx/halo.png'), color: 0xff9a40, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
  halo.scale.setScalar(5.5); halo.position.set(t.x, t.y + 1.35, 2.2); scene.add(halo);
}
for (const L of P.lights) {
  const far = L.p[2] >= 14, l = new THREE.PointLight(L.c, L.i * KL * (far ? 0.07 : 0.17), 0, far ? 1 : 2); l.position.set(...L.p);
  if (L.shadow) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.003; l.shadow.normalBias = 0.04; l.shadow.radius = 3; l.shadow.camera.near = 0.5; l.shadow.camera.far = 110; }
  scene.add(l);
}

// ───────── the walkers ─────────
const ids = P.walkers.map((w) => w.id);
await loadSprites(ids);
const out = [0, 0, 0], SC = Number(Q.get('hs') || P.hs || 3.1);
P.walkers.forEach((w, i) => {
  const s = new PixelSprite(w.id, { glow: w.goat ? 0.2 : 3.2 }); s.face(w.left ? -1 : 1, true); s.play('walk');
  for (let k = 0; k < 3 + i; k++) s.update(0.06);
  const y = w.y !== undefined ? w.y : P.start.y, z = 0.55 - i * 0.04;
  s.group.position.set(w.x, y, z); s.group.scale.setScalar(SC); scene.add(s.group); s.setLight(world.spriteLight(w.x, y + 0.8, out));
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * SC, 0.8 * SC), new THREE.MeshBasicMaterial({ map: softTex('fx/blob.png'), transparent: true, depthWrite: false, opacity: 0.6 })); sh.rotation.x = -Math.PI / 2; sh.position.set(w.x, y + 0.03, z + 0.05); scene.add(sh);
  if (!w.goat) {
    s.group.updateMatrixWorld(true); const lp = s.lightPixel(), at = s.pixelToWorld(lp[0], lp[1]);
    const l = new THREE.PointLight(0xffb46a, 26 * KL, 17, 1.5); l.position.set(at.x, at.y + 0.1, 0.9); scene.add(l);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('fx/halo.png'), color: 0xffb46a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35 })); h.scale.setScalar(3.4); h.position.set(at.x, at.y, 0.9); scene.add(h);
  }
});


// a big fountain in blocks: a wide basin, a stem, two bowls, water in little cubes
if (P.fountain) {
  const { x, y } = P.fountain, zc = -0.1, wat = [], W1 = new THREE.Color(0.2, 0.62, 0.85), W2 = new THREE.Color(0.6, 0.9, 1.0);
  const wbox = (bx, by, bz, w, h, d, c) => { const g = new THREE.BoxGeometry(w, h, d); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.translate(bx, by, bz); wat.push(g); };
  const fg = [], fst = (bx, by, bz, w, h, d) => { const g = pixelBox(w, h, d, 64, R); g.translate(bx, by, bz); fg.push(g); };
  for (let i = -3; i <= 3; i++) { fst(x + i, y + 0.3, zc + 1.2, 0.98, 0.6, 0.5); fst(x + i, y + 0.3, zc - 1.2, 0.98, 0.6, 0.5); }      // basin rim
  for (const sx of [-3.5, 3.5]) for (let k = -1; k <= 1; k++) fst(x + sx, y + 0.3, zc + k * 0.8, 0.5, 0.6, 0.8);
  fst(x, y + 0.1, zc, 7, 0.2, 2.4);
  for (let k = 0; k < 4; k++) fst(x, y + 0.5 + k * 0.5, zc, 0.7, 0.5, 0.7);                                                                  // stem
  for (let i = -2; i <= 2; i++) fst(x + i * 0.7, y + 2.5 + (Math.abs(i) === 2 ? 0.25 : 0), zc, 0.7, 0.4, 1.5);                              // lower bowl
  for (let k = 0; k < 2; k++) fst(x, y + 2.9 + k * 0.5, zc, 0.5, 0.5, 0.5);
  for (let i = -1; i <= 1; i++) fst(x + i * 0.55, y + 3.9 + (i ? 0.2 : 0), zc, 0.55, 0.35, 1.0);                                            // upper bowl
  const fm = new THREE.Mesh(mergeGeometries(fg), new THREE.MeshStandardMaterial({ map: pixelTex('blocks/marble_rock.png'), normalMap: pixelTex('blocks/marble_rock_n.png', { srgb: false }), roughness: 0.8, color: new THREE.Color(1.1, 1.1, 1.2) })); fm.castShadow = true; fm.receiveShadow = true; scene.add(fm);
  for (let i = -6; i <= 6; i++) wbox(x + i * 0.5, y + 0.52, zc, 0.5, 0.2, 1.9, i % 2 ? W1 : new THREE.Color(0.16, 0.5, 0.75));              // water in the basin
  for (let i = -3; i <= 3; i++) wbox(x + i * 0.4, y + 2.76, zc, 0.4, 0.14, 1.1, W1);
  wbox(x, y + 4.4, zc, 0.3, 0.5, 0.3, W2); wbox(x, y + 4.85, zc, 0.2, 0.4, 0.2, W2);                                                         // the jet
  for (const sx of [-1, 1]) { for (let k = 0; k < 5; k++) wbox(x + sx * (0.95 + k * 0.03), y + 3.7 - k * 0.22, zc + 0.2, 0.16, 0.2, 0.16, W2); for (let k = 0; k < 9; k++) wbox(x + sx * (1.75 + (k % 2) * 0.06), y + 2.5 - k * 0.22, zc + 0.3, 0.2, 0.2, 0.2, k % 3 ? W1 : W2); }
  for (let k = 0; k < 10; k++) wbox(x + rr(-3, 3), y + 0.66, zc + rr(-0.6, 0.8), 0.14, 0.1, 0.14, W2);                                       // splashes
  scene.add(new THREE.Mesh(mergeGeometries(wat), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true, transparent: true, opacity: 0.92 })));
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('fx/halo.png'), color: 0x6ad8ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.16 })); h.scale.setScalar(7); h.position.set(x, y + 2.6, 1); scene.add(h);
}
// a foe on the rampart, facing the party
if (P.foe) {
  await loadSprites([P.foe.id]);
  const s = new PixelSprite(P.foe.id, { glow: 1.2 }); s.face(-1, true); try { s.play('idle'); } catch (e) { /* no such clip */ } s.update(0.1);
  s.group.position.set(P.foe.x, P.foe.y, 0.5); s.group.scale.setScalar((Number(Q.get('hs')) || P.hs || 3.1) * P.foe.s); scene.add(s.group); s.setLight([1.5, 1.2, 1.2]);
}

// ───────── the lens ─────────
const lens = new Lens(renderer, { flat: true });
lens.bloom.strength = Number(Q.get('glow') || 0.7); lens.grade.uniforms.uSaturation.value = Number(Q.get('sat') || 1.25); lens.grade.uniforms.uVignette.value = Number(Q.get('vig') || 0.55);
const vc = P.view, viewH = vc.viewH, dist = viewH / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))), ty = vc.yBottom + viewH / 2;
camera.position.set(vc.cx, ty + Math.sin(PITCH) * dist, Math.cos(PITCH) * dist); camera.lookAt(vc.cx, ty, 0); camera.updateMatrixWorld();
let frames = 0;
function frame() {
  world.update(3 + frames * 0.016, HPX, FOV);
  lens.render(scene, camera, Number(Q.get('focus') || 0.45), Number(Q.get('band') || 0.55));
  if (++frames < 6) requestAnimationFrame(frame); else window.__done = true;
}
frame();
