// Builds the town: a small island at dusk with the tavern, the mouth of Glowcap Hollow, a
// boarded-up second dungeon, empty plots for buildings to come, trees, a fire to sit round.
// Same bevelled bricks and pixel surfaces as the dungeons, seen from above at an angle.
import * as THREE from 'three';
import { pixelTex, softTex, PX } from './assets.js';
import { rng } from './sim/rng.js';
import { bevelBoxTris } from './world.js';
import { PixelSprite } from './sprite.js';

export const YAW = Math.PI / 4;              // the camera looks along the diagonal of the island
const TEX_UNITS = 4, px = (n) => n / PX;

// Gathers bricks by surface and joins each surface into one mesh.
export class Bricks {
  constructor(rand) { this.rand = rand; this.buckets = new Map(); }
  add(mat, cx, cy, cz, w, h, d, o = {}) {
    const tint = o.tint || [1, 1, 1], uo = Math.floor(this.rand() * 64) / 64, vo = Math.floor(this.rand() * 64) / 64;
    for (const tri of bevelBoxTris(w - (o.gap ?? 0.035), h - (o.gap ?? 0.035), d - (o.gap ?? 0.035), o.bevel ?? 0.07)) {
      const n = tri.n, ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]), name = n[1] > 0.9 && o.top ? o.top : mat;
      if (!this.buckets.has(name)) this.buckets.set(name, []);
      const b = this.buckets.get(name);
      for (const p of tri.p) {
        const x = p[0] + cx, y = p[1] + cy, z = p[2] + cz;
        const [u, v] = ax > ay && ax > az ? [z, y] : ay > az ? [x, -z] : [x, y];
        b.push(x, y, z, n[0], n[1], n[2], u / TEX_UNITS + uo, v / TEX_UNITS + vo, tint[0], tint[1], tint[2]);
      }
    }
  }
  build(parent, extra = {}) {
    for (const [name, data] of this.buckets) {
      const buf = new THREE.InterleavedBuffer(new Float32Array(data), 11), geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0));
      geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(buf, 3, 3));
      geo.setAttribute('uv', new THREE.InterleavedBufferAttribute(buf, 2, 6));
      geo.setAttribute('color', new THREE.InterleavedBufferAttribute(buf, 3, 8));
      const flat = name.startsWith('#');        // '#rrggbb' is a plain colour, anything else a surface in assets/blocks
      const mat = new THREE.MeshStandardMaterial(flat ? { color: name, vertexColors: true, roughness: 0.9, ...(extra[name] || {}) }
        : { map: pixelTex(`blocks/${name}.png`), normalMap: pixelTex(`blocks/${name}_n.png`, { srgb: false }), normalScale: new THREE.Vector2(0.8, 0.8), vertexColors: true, roughness: 0.92 });
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
    }
  }
}

export function buildTown() {
  const W = 38, D = 20, group = new THREE.Group(), rand = rng(4242), B = new Bricks(rand);
  const shade = (lo = 0.86) => { const k = lo + rand() * (1 - lo); return [k, k, k]; };

  // ── where things are ──
  const tavern = { x: 14, z: 3, w: 6, d: 5 };
  const plots = [
    { id: 'plot1', name: 'Blacksmith', x: 20, z: 10 }, { id: 'plot2', name: 'Armourer', x: 20, z: 14 },
    { id: 'plot3', name: 'Adventure centre', x: 4, z: 13 }, { id: 'plot4', name: 'Magic shop', x: 8, z: 16 },
  ];
  const pathCells = new Set(), key = (x, z) => x + ',' + z;
  const line = (x0, z0, x1, z1) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) pathCells.add(key(x, z)); };
  line(16, 8, 16, 19); line(10, 11, 35, 11); line(10, 4, 10, 11); line(8, 4, 10, 4); line(11, 13, 14, 15); line(22, 4, 22, 11);
  // the cave field to the east: four more ways underground, each a mound with a mouth facing south
  const field = [
    { dungeon: 2, name: 'Mossback Burrow', x: 28, z: 5, rx: 2.6, rz: 2.3, high: 2.6, glow: '#2dffc8' },
    { dungeon: 3, name: 'Dusk Gallery', x: 33, z: 5, rx: 2.4, rz: 2.4, high: 4.2, glow: '#9a5cff' },
    { dungeon: 4, name: "Spinner's Deep", x: 28, z: 14, rx: 2.8, rz: 2.2, high: 3.0, glow: '#ff4fa3' },
    { dungeon: 5, name: 'Sporefall', x: 34, z: 15, rx: 2.8, rz: 2.4, high: 3.4, glow: '#93cf6e' },
  ];
  for (const f of field) line(f.x, f.z + 2, f.x, f.z > 11 ? 11 : 11);
  line(28, 7, 28, 11); line(33, 7, 33, 11);
  const edge = (x, z) => Math.min(x, W - 1 - x, z, D - 1 - z);
  const land = (x, z) => x >= 0 && z >= 0 && x < W && z < D && !(Math.min(x, W - 1 - x) + Math.min(z, D - 1 - z) < 2 + ((x * 7 + z * 13) % 3 === 0 ? 1 : 0));
  // two rocky mounds: the open cave, and the boarded one
  const height = (x, z) => {
    if (x === 7 && z >= 3 && z <= 5) return 0;
    if (x === 6 && z >= 3 && z <= 5) return 3;
    const a = Math.round(3.4 * (1 - ((x + 0.5 - 4.5) / 3.6) ** 2 - ((z + 0.5 - 4) / 3.2) ** 2));
    if (x === 22 && z === 3) return 0;
    if (x === 22 && z === 2) return 2;
    const b = Math.round(2.6 * (1 - ((x + 0.5 - 22.5) / 2.7) ** 2 - ((z + 0.5 - 1.8) / 2.1) ** 2));
    let c = 0;
    for (const f of field) {
      if (x === f.x && z === f.z + 2) return 0;                      // flat ground in front of the mouth
      if (x === f.x && z === f.z + 1) return Math.max(3, Math.round(f.high));
      c = Math.max(c, Math.round(f.high * (1 - ((x + 0.5 - f.x - 0.5) / f.rx) ** 2 - ((z + 0.5 - f.z - 0.5) / f.rz) ** 2)));
    }
    return Math.max(0, a, b, c);
  };
  const kind = (x, z) => {
    if (x >= tavern.x && x < tavern.x + tavern.w && z >= tavern.z && z < tavern.z + tavern.d) return 'dirt';
    if (plots.some((p) => x >= p.x && x < p.x + 3 && z >= p.z && z < p.z + 3)) return 'dirt';
    return pathCells.has(key(x, z)) ? 'dirt' : 'grass';
  };

  // ── the ground: an island of tiles, ragged underneath ──
  const used = new Set();
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    if (!land(x, z) || used.has(key(x, z))) continue;
    const k = kind(x, z); let w = 1, d = 1; const r = rand();
    const free = (qx, qz) => land(qx, qz) && !used.has(key(qx, qz)) && kind(qx, qz) === k && height(qx, qz) === height(x, z);
    if (r < 0.3 && free(x + 1, z)) w = 2; else if (r < 0.6 && free(x, z + 1)) d = 2;
    for (let dz = 0; dz < d; dz++) for (let dx = 0; dx < w; dx++) used.add(key(x + dx, z + dz));
    B.add('dirt', x + w / 2, -0.5, z + d / 2, w, 1, d, { top: height(x, z) ? 'rock' : k, tint: shade() });
  }
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    if (!land(x, z)) continue;
    const e = edge(x, z);
    if (e >= 1 || rand() < 0.5) B.add('dirt', x + 0.5, -1.5, z + 0.5, 1, 1, 1, { tint: shade(0.7) });
    if (e >= 2 && rand() < 0.75) B.add('rock', x + 0.5, -2.5, z + 0.5, 1, 1, 1, { tint: shade(0.7) });
    if (e >= 4 && rand() < 0.5) B.add('rock', x + 0.5, -3.5, z + 0.5, 1, 1, 1, { tint: shade(0.6) });
    if (e >= 6 && rand() < 0.4) B.add('rock', x + 0.5, -4.5, z + 0.5, 1, 1, 1, { tint: shade(0.6) });
    // the mounds, except where a cave mouth is cut into them
    for (let y = 0; y < height(x, z); y++) {
      if ((x === 6 && z === 4 && y < 2) || (x === 22 && z === 2 && y < 1) || field.some((f) => x === f.x && z === f.z + 1 && y < 2)) continue;
      B.add(rand() < 0.4 ? 'rock_moss' : 'rock', x + 0.5, y + 0.5, z + 0.5, 1, 1, 1, { top: 'rock_top', tint: shade(0.82) });
    }
  }

  // ── the tavern ──
  const T = tavern, tx = T.x, tz = T.z;
  for (let x = tx; x < tx + T.w; x++) for (let z = tz; z < tz + T.d; z++) {
    if (x > tx && x < tx + T.w - 1 && z > tz && z < tz + T.d - 1) continue;          // hollow inside
    B.add('rock', x + 0.5, 0.3, z + 0.5, 1, 0.6, 1, { tint: shade(0.8) });
    B.add('plaster', x + 0.5, 1.2, z + 0.5, 1, 1.2, 1, { tint: shade(0.93) });
    B.add('plaster', x + 0.5, 2.4, z + 0.5, 1, 1.2, 1, { tint: shade(0.93) });
  }
  const beam = '#4a3020', o = { gap: 0, bevel: 0.03 };
  for (const [bx, bz] of [[tx, tz], [tx + T.w, tz], [tx, tz + T.d], [tx + T.w, tz + T.d], [tx + 3, tz + T.d], [tx + T.w, tz + 2.5]]) B.add(beam, bx, 1.5, bz, 0.22, 3.0, 0.22, o);
  for (const y of [0.62, 1.82, 3.0]) { B.add(beam, tx + T.w / 2, y, tz + T.d + 0.03, T.w + 0.2, 0.2, 0.16, o); B.add(beam, tx + T.w + 0.03, y, tz + T.d / 2, 0.16, 0.2, T.d + 0.2, o); }
  // a stepped roof with its ridge running east to west, and the gable filled in beneath
  for (let k = 0; k < 5; k++) {
    const depth = T.d + 1.1 - k * 1.25, y = 3.0 + 0.24 + k * 0.48;
    B.add('shingles', tx + T.w / 2, y, tz + T.d / 2, T.w + 0.9, 0.48, depth, { tint: shade(0.9), gap: 0.01 });
  }
  B.add('rock', tx + 4.6, 4.3, tz + 1.5, 0.9, 2.6, 0.9, { tint: shade(0.8) });           // chimney
  B.add(beam, tx + 3.9, 2.55, tz + T.d + 0.45, 0.1, 0.1, 0.9, o);                          // the arm the sign hangs from

  // ── cave mouth, boarded door, plots, fences ──
  const wood = '#8a5c38', wood2 = '#6f4830';
  B.add(wood2, 7.04, 1.0, 3.92, 0.2, 2.0, 0.2, o); B.add(wood2, 7.04, 1.0, 5.08, 0.2, 2.0, 0.2, o); B.add(wood2, 7.04, 2.08, 4.5, 0.24, 0.22, 1.5, o);
  B.add('#05040a', 6.45, 1.0, 4.5, 0.9, 2.0, 1.0, { gap: 0, bevel: 0 });                   // the dark inside
  B.add(wood, 22.5, 0.55, 3.04, 1.1, 0.16, 0.08, o); B.add(wood, 22.5, 0.25, 3.05, 1.1, 0.16, 0.08, o); B.add(wood, 22.5, 0.82, 3.06, 1.1, 0.16, 0.08, o);
  B.add('#05040a', 22.5, 0.5, 2.6, 1.0, 1.0, 0.9, { gap: 0, bevel: 0 });
  for (const f of field) {                                                   // a dark doorway with a timber frame for each
    B.add('#05040a', f.x + 0.5, 1.0, f.z + 1.45, 1.0, 2.0, 0.9, { gap: 0, bevel: 0 });
    B.add(wood2, f.x - 0.06, 1.0, f.z + 2.04, 0.2, 2.0, 0.2, o); B.add(wood2, f.x + 1.06, 1.0, f.z + 2.04, 0.2, 2.0, 0.2, o); B.add(wood2, f.x + 0.5, 2.08, f.z + 2.04, 1.5, 0.22, 0.24, o);
  }
  for (let i = 0; i < 5; i++) B.add('#e8e6f2', 28.5 + (i - 2) * 0.22, 1.0 + (i % 2) * 0.3, 16.06, 0.04, 1.9, 0.02, { gap: 0, bevel: 0 });       // webs across the mouth of Spinner's Deep
  const signpost = (x, z) => { B.add(wood2, x, 0.5, z, 0.12, 1.0, 0.12, o); B.add('planks', x, 0.95, z + 0.02, 0.9, 0.5, 0.08, { gap: 0, bevel: 0.02 }); };
  signpost(8.3, 6.0); signpost(21.2, 3.5); signpost(17.6, 18.4);
  for (const f of field) signpost(f.x + 1.7, f.z + 2.6);
  for (const p of plots) {
    for (const [cx, cz] of [[p.x + 0.1, p.z + 0.1], [p.x + 2.9, p.z + 0.1], [p.x + 0.1, p.z + 2.9], [p.x + 2.9, p.z + 2.9]]) B.add(wood2, cx, 0.3, cz, 0.12, 0.6, 0.12, o);
    B.add('#c9b98a', p.x + 1.5, 0.45, p.z + 0.1, 2.8, 0.04, 0.04, o); B.add('#c9b98a', p.x + 0.1, 0.45, p.z + 1.5, 0.04, 0.04, 2.8, o);
    B.add('#c9b98a', p.x + 1.5, 0.45, p.z + 2.9, 2.8, 0.04, 0.04, o); B.add('#c9b98a', p.x + 2.9, 0.45, p.z + 1.5, 0.04, 0.04, 2.8, o);
    signpost(p.x + 1.5, p.z + 3.25);
  }
  // notice board by the door, logs round the fire, a lamp post where the paths meet
  B.add(wood2, 18.1, 0.6, 8.55, 0.12, 1.2, 0.12, o); B.add(wood2, 19.3, 0.6, 8.55, 0.12, 1.2, 0.12, o); B.add('planks', 18.7, 0.95, 8.57, 1.3, 0.8, 0.08, { gap: 0, bevel: 0.02 });
  B.add('#f1e8cf', 18.45, 1.02, 8.63, 0.3, 0.38, 0.02, o); B.add('#e8dcba', 18.95, 0.9, 8.63, 0.28, 0.34, 0.02, o);
  const fire = { x: 12.9, z: 14.6 };
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; B.add('rock', fire.x + Math.cos(a) * 0.5, 0.1, fire.z + Math.sin(a) * 0.5, 0.26, 0.2, 0.26, { bevel: 0.04, tint: shade(0.8) }); }
  B.add('bark', 11.6, 0.2, 14.9, 0.4, 0.4, 1.3, { bevel: 0.08 }); B.add('bark', 13.4, 0.2, 16.0, 1.3, 0.4, 0.4, { bevel: 0.08 }); B.add('bark', 14.3, 0.2, 14.2, 0.4, 0.4, 1.2, { bevel: 0.08 });
  B.add(wood2, 15.2, 1.2, 11.9, 0.14, 2.4, 0.14, o); B.add(wood2, 15.45, 2.3, 11.9, 0.6, 0.1, 0.1, o);
  B.add('#ffd27a', 15.7, 2.05, 11.9, 0.26, 0.34, 0.26, { gap: 0, bevel: 0.04 }); B.add('#ffd27a', 15.72, 1.72, 8.62, 0.22, 0.3, 0.22, { gap: 0, bevel: 0.04 });

  // ── trees, bushes, glowing mushrooms by the cave ──
  const tree = (x, z, s) => {
    const lean = shade(0.8);
    B.add('bark', x, 0.6 * s, z, 0.36 * s, 1.2 * s, 0.36 * s, { bevel: 0.06 });
    B.add('leaves', x, 1.55 * s, z, 1.9 * s, 0.9 * s, 1.9 * s, { bevel: 0.14, tint: lean });
    B.add('leaves', x + 0.1 * s, 2.3 * s, z - 0.05 * s, 1.4 * s, 0.8 * s, 1.4 * s, { bevel: 0.14, tint: lean });
    B.add('leaves', x, 2.95 * s, z, 0.8 * s, 0.6 * s, 0.8 * s, { bevel: 0.12, tint: lean });
  };
  for (const [x, z, s] of [[2.2, 10.3, 1.1], [1.6, 14.2, 0.9], [3.1, 17.6, 1.2], [8.6, 18.6, 0.8], [12.6, 18.4, 1.0], [23.6, 7.4, 1.1], [24.6, 12.6, 0.9], [23.8, 17.8, 1.2],
    [11.4, 1.7, 1.0], [12.9, 0.9, 0.8], [20.4, 18.6, 0.9], [1.0, 8.4, 0.8], [9.4, 8.6, 0.9], [19.2, 0.9, 1.1], [6.3, 10.6, 1.0], [24.9, 4.9, 0.8],
    [31.0, 1.4, 1.0], [36.4, 2.2, 0.9], [36.6, 12.6, 1.1], [31.4, 12.6, 0.8], [25.6, 18.4, 1.0], [30.6, 18.6, 0.9], [36.2, 18.2, 1.0], [25.8, 8.8, 0.8]]) if (land(Math.floor(x), Math.floor(z))) tree(x, z, s);
  for (const [x, z] of [[13.2, 8.6], [20.6, 8.4], [9.2, 12.6], [17.9, 12.7], [5.2, 8.7], [15.0, 17.2], [21.6, 6.2], [11.9, 5.3]]) B.add('leaves', x, 0.3, z, 0.8, 0.6, 0.8, { bevel: 0.14, tint: shade(0.8) });
  const TEAL = '#2dffc8', VIOLET = '#9a5cff', PINK = '#ff4fa3', CYAN = '#49c8ff';
  const glow = { '#ffd27a': { emissive: new THREE.Color(0xffb050), emissiveIntensity: 3.0 } };
  for (const c of [TEAL, VIOLET, PINK, CYAN]) glow[c] = { emissive: new THREE.Color(c), emissiveIntensity: 1.1 };
  const mushroom = (x, z, c, s) => {
    B.add('#d9d0c2', x, px(3) * s, z, px(2), px(6) * s, px(2), { gap: 0, bevel: 0.01 });
    B.add(c, x, px(7.5) * s, z, px(8) * s, px(3) * s, px(8) * s, { gap: 0, bevel: 0.03 }); B.add(c, x, px(10) * s, z, px(4) * s, px(2) * s, px(4) * s, { gap: 0, bevel: 0.02 });
  };
  for (const [x, z, c, s] of [[7.7, 3.2, TEAL, 1], [8.1, 3.6, VIOLET, 0.7], [7.8, 5.8, VIOLET, 1.1], [8.4, 5.4, TEAL, 0.6], [9.1, 3.1, TEAL, 0.5]]) mushroom(x, z, c, s);
  // patches of glowing mushrooms about the island, each one a small coloured lamp
  const patches = [[3.4, 11.6, PINK], [22.6, 8.7, TEAL], [18.3, 14.2, VIOLET], [6.6, 17.3, TEAL], [24.0, 15.4, PINK], [12.0, 2.8, VIOLET], [31.0, 9.4, VIOLET], [2.4, 7.2, TEAL], [9.0, 14.2, PINK], [15.2, 17.6, TEAL], [31.2, 17.6, TEAL], [36.2, 10.2, PINK]];
  for (const [dx, dz, s] of [[-1.2, 0.4, 1.6], [0.6, -0.6, 2.2], [1.4, 0.8, 1.3]]) mushroom(34.5 + dx, 15.5 + dz, PINK, s * 1.6);                 // Sporefall wears its mushrooms on top
  for (const [x, y, z, hgt] of [[33.2, 4, 5.2, 1.2], [34.0, 4, 5.9, 0.8]]) B.add(VIOLET, x, y + hgt / 2, z, 0.22, hgt, 0.22, { gap: 0, bevel: 0.07 });
  for (const [x, z, c] of patches) for (let i = 0; i < 4; i++) mushroom(x + (rand() - 0.5) * 1.2, z + (rand() - 0.5) * 1.2, c, 0.7 + rand() * 1.1);
  // crystals growing out of the rock above the cave, and beside the boarded mine
  for (const [x, y, z, c, hgt] of [[4.2, 3, 3.6, CYAN, 1.3], [4.8, 3, 4.4, CYAN, 0.9], [3.6, 3, 4.6, VIOLET, 1.0], [5.4, 2, 2.4, CYAN, 0.7], [22.2, 2, 1.4, PINK, 1.0], [23.0, 2, 1.9, PINK, 0.7]]) B.add(c, x, y + hgt / 2, z, 0.22, hgt, 0.22, { gap: 0, bevel: 0.07 });
  B.build(group, glow);

  // ── fittings drawn as sprites ──
  const fitting = (id, x, y, z, turnY, glowAmount = 2.4) => { const s = new PixelSprite(id, { glow: glowAmount }); s.group.position.set(x, y, z); s.group.rotation.y = turnY; s.mesh.castShadow = false; group.add(s.group); return s; };
  fitting('door', tx + 2.5, 0, tz + T.d + 0.06, 0, 0);
  fitting('window', tx + 0.9, 1.0, tz + T.d + 0.06, 0); fitting('window', tx + 4.5, 1.0, tz + T.d + 0.06, 0);
  fitting('window', tx + T.w + 0.06, 1.0, tz + 1.2, Math.PI / 2); fitting('window', tx + T.w + 0.06, 1.0, tz + 3.7, Math.PI / 2);
  fitting('sign', tx + 3.9, 2.5, tz + T.d + 0.8, YAW, 0.6);
  const flame = fitting('fire', fire.x, 0.12, fire.z, YAW, 3.2);

  // ── light: a low sun, a cool sky, and small warm and cold lamps ──
  const sun = new THREE.DirectionalLight(0xffb27a, 3.0);
  sun.position.set(19 - 9, 12, 10 + 13); sun.target.position.set(19, 0, 10);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 20, bottom: -20, near: 1, far: 70 });
  group.add(sun, sun.target, new THREE.HemisphereLight(0x9aa6ff, 0x4a3668, 1.5));
  const lamp = (hex, x, y, z, power, reach) => { const l = new THREE.PointLight(hex, power, reach, 1.6); l.position.set(x, y, z); group.add(l); return l; };
  lamp(0xffb060, tx + 2.7, 1.3, tz + T.d + 1.0, 11, 8); lamp(0xffb060, tx + T.w + 1.0, 1.3, tz + 2.5, 9, 8);
  lamp(0xffc070, 15.7, 2.0, 12.2, 7, 8);
  lamp(0x2dffc8, 7.6, 0.9, 4.5, 14, 9);
  const fireLight = lamp(0xff9a40, fire.x, 0.9, fire.z, 14, 10);
  // the mushroom patches and crystals light the ground around them
  const haloTex = softTex('fx/halo.png');
  const halo = (hex, x, y, z, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: hex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.055 })); s.position.set(x, y, z); s.scale.setScalar(size); group.add(s); };
  for (const [x, z, c] of patches) halo(c, x, 0.6, z, 3.2);
  for (const [x, z, c] of patches.slice(0, 6)) lamp(c, x, 0.7, z, 7, 6.5);
  lamp(0x49c8ff, 4.4, 4.4, 4.0, 9, 8); halo(0x49c8ff, 4.4, 4.0, 4.0, 4); halo(0x2dffc8, 7.6, 1.0, 4.5, 4.5); halo(0xffb060, tx + 3, 1.4, tz + T.d + 0.8, 6); halo(0xff9a40, fire.x, 0.8, fire.z, 4);
  // broad washes of colour from beyond the edges, as the dungeons have
  lamp(0x7a5cff, -3, 6, 9, 70, 32); lamp(0xff4f9a, 41, 6, 7, 60, 32); lamp(0x22e0c8, 14, 5, 25, 55, 30); lamp(0x49a8ff, 30, 5, 25, 45, 30);
  for (const f of field) { lamp(f.glow, f.x + 0.5, 0.9, f.z + 2.5, 11, 7); halo(f.glow, f.x + 0.5, 1.0, f.z + 2.4, 3.6); }

  // fireflies
  const N = 90, pos = new Float32Array(N * 3), seed = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos.set([rand() * W, 0.3 + rand() * 2.6, rand() * D], i * 3); seed.set([rand(), 0.5 + rand(), 0.07 + rand() * 0.08], i * 3); }
  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); flyGeo.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
  const flies = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 seed; uniform float uTime, uScale; varying float vTw;
      void main() { vec3 p = position; p.x += sin(uTime * seed.y * 0.4 + seed.x * 6.28) * 0.7; p.y += sin(uTime * seed.y * 0.3 + seed.x * 17.0) * 0.3; p.z += cos(uTime * seed.y * 0.35 + seed.x * 3.0) * 0.7;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = seed.z * uScale / -mv.z; vTw = max(0.0, sin(uTime * seed.y * 1.3 + seed.x * 40.0)); }`,
    fragmentShader: `varying float vTw; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.9, 1.8, 0.7), pow(max(0.0, 1.0 - d), 2.0) * vTw); }`,
  });
  const points = new THREE.Points(flyGeo, flies); points.frustumCulled = false; group.add(points);

  return {
    group, size: { w: W, d: D }, centre: new THREE.Vector3(18.5, 0, 9.5), chimney: new THREE.Vector3(tx + 4.6, 5.7, tz + 1.5),
    // things the player can point at
    sites: [
      { id: 'tavern', name: 'The tavern', at: new THREE.Vector3(tx + 3, 2.2, tz + 3.2), reach: 3.4 },
      { id: 'cave', name: 'Glowcap Hollow', at: new THREE.Vector3(7.4, 1.4, 4.5), reach: 2.2, level: 1, dungeon: 1 },
      { id: 'boarded', name: 'Boarded-up mine', at: new THREE.Vector3(22.5, 1.0, 3.2), reach: 1.8 },
      { id: 'road', name: 'The road out', at: new THREE.Vector3(16.5, 0.6, 18.6), reach: 1.7 },
      ...field.map((f) => ({ id: 'cave' + f.dungeon, name: f.name, at: new THREE.Vector3(f.x + 0.5, 1.4, f.z + 2.2), reach: 2.0, level: 1, dungeon: f.dungeon })),
      ...plots.map((p) => ({ id: p.id, name: p.name, at: new THREE.Vector3(p.x + 1.5, 0.5, p.z + 1.5), reach: 1.9, plot: true })),
    ],
    // where adventurers stand about, and the way from the yard to the cave
    spots: [[12.0, 13.9], [13.9, 13.7], [12.4, 15.7], [14.5, 15.3], [17.4, 9.4]],
    wayToCave: [[16.5, 11.5], [10.5, 11.5], [10.5, 4.6], [7.7, 4.5]],
    // the way to each dungeon's mouth, by dungeon number
    ways: { 1: [[16.5, 11.5], [10.5, 11.5], [10.5, 4.6], [7.7, 4.5]], ...Object.fromEntries(field.map((f) => [f.dungeon, [[16.5, 11.5], [f.x + 0.5, 11.5], [f.x + 0.5, f.z + 2.6]]])) },
    update(t, dt, viewHeightPx, fovDeg) {
      flame.update(dt);
      fireLight.intensity = 11 * (1 + 0.08 * Math.sin(t * 12.1) + 0.06 * Math.sin(t * 19.3 + 1) + 0.05 * Math.sin(t * 5.3));
      flies.uniforms.uTime.value = t; flies.uniforms.uScale.value = viewHeightPx / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2));
    },
  };
}
