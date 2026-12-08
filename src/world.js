// Builds the look of a dungeon from its layout: a slab of bevelled stone bricks with the rooms
// carved out of it, glowing plants and crystals, the ladder, daylight at the entrance.
//
// A dungeon has dozens of glowing things. Lighting every one of them live would be slow, more so
// with several dungeon windows open, so their light is worked out once here and stored in the
// stone ("baked"). Only the lantern and the daylight are live lights.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pixelTex, softTex, PX } from './assets.js';
import { rng } from './sim/rng.js';

export const GLOW = {
  teal: new THREE.Color(0x2dffc8), violet: new THREE.Color(0x9a5cff), pink: new THREE.Color(0xff4fa3),
  cyan: new THREE.Color(0x49c8ff), magenta: new THREE.Color(0xff5cf0), gold: new THREE.Color(0xffc45a),
};
const GAP = 0.035, BEVEL = 0.07, TEX_UNITS = 4, FALLOFF = 1.6;
const px = (n) => n / PX;

// Adds the stored light to a material. Stone gets it per corner of each brick; sprites get one value each.
export function takesBakedLight(material, perVertex) {
  material.userData.baked = { value: new THREE.Color(0, 0, 0) };
  material.onBeforeCompile = (shader) => {
    if (perVertex) {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 baked;\nvarying vec3 vBaked;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBaked = baked;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBaked;')
        .replace('#include <lights_fragment_end>', 'irradiance += vBaked;\n#include <lights_fragment_end>');
    } else {
      shader.uniforms.uBaked = material.userData.baked;
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBaked;')
        .replace('#include <lights_fragment_end>', 'irradiance += uBaked;\n#include <lights_fragment_end>');
    }
    if (material.userData.patch) material.userData.patch(shader);
  };
  material.customProgramCacheKey = () => (perVertex ? 'baked-vertex' : 'baked-flat') + (material.userData.patchKey || '');
  return material;
}

// A box with every edge cut off at 45°, as flat-shaded triangles.
export function bevelBoxTris(w, h, d, c) {
  const hx = w / 2, hy = h / 2, hz = d / 2, tris = [];
  const V = (sx, sy, sz, axis) => axis === 0 ? [sx * hx, sy * (hy - c), sz * (hz - c)]
    : axis === 1 ? [sx * (hx - c), sy * hy, sz * (hz - c)] : [sx * (hx - c), sy * (hy - c), sz * hz];
  const quad = (a, b, c2, d2) => { tris.push([a, b, c2], [a, c2, d2]); };
  for (const s of [-1, 1]) {
    quad(V(s, -1, -1, 0), V(s, 1, -1, 0), V(s, 1, 1, 0), V(s, -1, 1, 0));
    quad(V(-1, s, -1, 1), V(1, s, -1, 1), V(1, s, 1, 1), V(-1, s, 1, 1));
    quad(V(-1, -1, s, 2), V(1, -1, s, 2), V(1, 1, s, 2), V(-1, 1, s, 2));
  }
  for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
    quad(V(s1, s2, -1, 0), V(s1, s2, 1, 0), V(s1, s2, 1, 1), V(s1, s2, -1, 1));
    quad(V(s1, -1, s2, 0), V(s1, 1, s2, 0), V(s1, 1, s2, 2), V(s1, -1, s2, 2));
    quad(V(-1, s1, s2, 1), V(1, s1, s2, 1), V(1, s1, s2, 2), V(-1, s1, s2, 2));
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tris.push([V(sx, sy, sz, 0), V(sx, sy, sz, 1), V(sx, sy, sz, 2)]);
  return tris.map(([a, b, c2]) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]); n = [n[0] / l, n[1] / l, n[2] / l];
    const out = n[0] * (a[0] + b[0] + c2[0]) + n[1] * (a[1] + b[1] + c2[1]) + n[2] * (a[2] + b[2] + c2[2]);
    return out >= 0 ? { p: [a, b, c2], n } : { p: [a, c2, b], n: [-n[0], -n[1], -n[2]] };
  });
}
// A box whose faces show the texture at the same pixel size as everything else.
export function pixelBox(w, h, d, texPx, rand) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const uo = Math.floor(rand() * texPx) / texPx, vo = Math.floor(rand() * texPx) / texPx;
    for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] * PX / texPx + uo, uv.getY(i) * dims[f][1] * PX / texPx + vo); }
  }
  return g;
}

// floor: one floor of a dungeon (src/sim/gen.js or src/level1.js). daylight: the top floor has the sky above its ladder.
export function buildWorld(floor, { seed: floorSeed = 1, daylight = true } = {}) {
  const level = floor, G = level.grid, W = G.w, H = G.h, group = new THREE.Group(), rand = rng(floorSeed * 1000 + 7);
  const space = (x, y) => x >= 0 && x < W && y >= 0 && y < H && G.get(x, y) !== '#';     // a room, a step, a ladder, the secret wall
  const rock = (x, y) => y < H && !space(x, y);                                          // above the top row is open sky
  const near = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (space(x + dx, y + dy)) return true; return false; };

  // ───────── the lights whose glow is stored in the stone ─────────
  const lights = [], halos = [];
  const addLight = (color, x, y, z, power, range, wash = false) => { const c = GLOW[color] || color; lights.push({ x, y, z, r: c.r, g: c.g, b: c.b, power, range, wash, seen: new Map() }); };
  for (const d of level.decor) if (d.light) {
    const up = d.hanging ? -0.5 : 0.45;
    addLight(d.color, d.x, d.y + up * d.size, d.z + 0.3, d.light * 1.8, 7 + d.light);
    halos.push({ color: d.color, x: d.x, y: d.y + up * d.size, z: d.z + 0.3, size: 1.8 + d.size * 1.6 });
  }
  // the things an adventurer stops at give off light too
  for (const s of level.stops) {
    if (s.type === 'fountain') { addLight('cyan', s.x, s.y + 0.8, 0.5, 5, 7); halos.push({ color: 'cyan', x: s.x, y: s.y + 0.7, z: 0.2, size: 2.2 }); }
    else if (s.type === 'treasure') addLight('gold', s.x, s.y + 0.6, 0.6, 3.2, 5);
    else if (s.type === 'chest') addLight('gold', s.x, s.y + 0.6, 0.6, 1.8, 4);
    else if (s.type === 'gather') addLight(s.item === 'glowcap' ? 'teal' : 'cyan', s.x, s.y + 0.5, 0.3, 2.4, 4.5);
    else if (s.type === 'rest') { addLight('gold', s.x, s.y + 0.7, 0.4, 7, 7); halos.push({ color: 'gold', x: s.x, y: s.y + 0.6, z: 0.2, size: 2.6 }); }
  }
  if (level.secret) addLight('gold', level.secret.chest.x, level.secret.chest.y + 0.6, 0.6, 2.6, 4.5);
  // coloured washes from out in front, so the cut face of the rock is never plain black
  const washes = [0x7a5cff, 0xff4f9a, 0x22e0c8, 0x49a8ff];
  let n = 0;
  for (let y = 5; y < H; y += 11) for (let x = 2; x < W + 4; x += 9) addLight(new THREE.Color(washes[(n++ + (y > 10 ? 2 : 0)) % 4]), x + (y > 10 ? 4 : 0), y, 6.5, 8, 25, true);
  if (daylight) addLight(new THREE.Color(0xbcd6ff), level.start.x + 1, H + 5, 5, 36, 22, true);       // daylight spilling over the top
  else addLight(new THREE.Color(0x6a8cff), level.start.x + 0.5, H - 2, 0.6, 7, 9);                     // deeper down, only a cold glow from the shaft above

  const seenFrom = (L, cx, cy) => {
    if (L.wash) return 1;
    if (!space(cx, cy)) return 0;
    const key = cy * W + cx; let v = L.seen.get(key);
    if (v === undefined) {
      v = 0;
      for (const [ox, oy] of [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]]) if (G.clear(L.x, L.y, cx + ox, cy + oy)) v += 0.2;
      L.seen.set(key, v);
    }
    return v;
  };
  // Light arriving at a point facing a given way. wrap: lit from both sides, for flat sprites.
  const lightAt = (x, y, z, nx, ny, nz, out, wrap = false) => {
    out[0] = out[1] = out[2] = 0;
    const cx = Math.floor(x + nx * 0.3), cy = Math.floor(y + ny * 0.3);
    for (const L of lights) {
      const dx = L.x - x, dy = L.y - y, dz = L.z - z, d = Math.hypot(dx, dy, dz);
      if (d > L.range) continue;
      let facing = (nx * dx + ny * dy + nz * dz) / (d || 1);
      if (wrap) facing = Math.abs(facing) * 0.7 + 0.3; else if (facing <= 0) continue;
      const v = seenFrom(L, cx, cy); if (v <= 0) continue;
      const w = d / L.range, k = L.power * facing * v * Math.pow(Math.max(0, 1 - w * w * w * w), 2) / Math.max(Math.pow(d, FALLOFF), 0.4);
      out[0] += L.r * k; out[1] += L.g * k; out[2] += L.b * k;
    }
    return out;
  };

  // ───────── bricks ─────────
  const lit = [0, 0, 0];
  const newBuckets = () => ({ rock: [], moss: [], top: [], lichen: [], cracked: [] });
  const pushBrick = (buckets, side, cx, cy, cz, w, h, tint) => {
    const uo = Math.floor(rand() * 64) / 64, vo = Math.floor(rand() * 64) / 64;
    for (const tri of bevelBoxTris(w - GAP, h - GAP, 1 - GAP, BEVEL)) {
      const nn = tri.n, ax = Math.abs(nn[0]), ay = Math.abs(nn[1]), az = Math.abs(nn[2]), b = nn[1] > 0.9 && side !== 'cracked' ? buckets.top : buckets[side];
      for (const p of tri.p) {
        const x = p[0] + cx, y = p[1] + cy, z = p[2] + cz;
        const [u, v] = ax > ay && ax > az ? [z, y] : ay > az ? [x, -z] : [x, y];
        lightAt(x, y, z, nn[0], nn[1], nn[2], lit);
        b.push(x, y, z, nn[0], nn[1], nn[2], u / TEX_UNITS + uo, v / TEX_UNITS + vo, tint[0], tint[1], tint[2], lit[0], lit[1], lit[2]);
      }
    }
  };
  const stone = newBuckets(), wallBricks = newBuckets();
  const key = (x, y) => x + ',' + y;
  for (const zc of [1, 0, -1, -2]) {
    const cells = new Set();
    for (let y = -3; y < H; y++) for (let x = -3; x < W + 3; x++) {
      if (space(x, y)) { if (zc === -2) cells.add(key(x, y)); continue; }
      if (!rock(x, y)) continue;
      const inside = x >= 0 && x < W && y >= 0;
      if (zc === 1) {                                   // the cut face: the whole slab, ragged at its edges
        const out = Math.max(-x, x - (W - 1), -y, 0);
        if (inside || rand() < (out === 1 ? 0.6 : out === 2 ? 0.28 : 0.1)) cells.add(key(x, y));
      } else if (near(x, y, 1)) cells.add(key(x, y));
      else if (zc === -2 && near(x, y, 2) && rand() < 0.5) cells.add(key(x, y));
    }
    const used = new Set();
    for (let y = -3; y < H; y++) for (let x = -3; x < W + 3; x++) {
      if (!cells.has(key(x, y)) || used.has(key(x, y))) continue;
      const cell = G.get(x, y), isStep = space(x, y) && cell === '=', isCrack = space(x, y) && cell === '%';
      if (space(x, y) && zc !== -2 && !isStep && !isCrack) continue;
      let w = 1, h = 1; const r = rand();
      const free = (qx, qy) => cells.has(key(qx, qy)) && !used.has(key(qx, qy)) && space(qx, qy) === space(x, y);
      if (r < 0.38 && free(x + 1, y)) w = 2; else if (r < 0.62 && free(x, y + 1)) h = 2;
      for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) used.add(key(x + dx, y + dy));
      const back = zc === -2, shade = (back ? 0.8 : 1) * (0.84 + rand() * 0.16);
      const cast = [[1, 1, 1], [0.95, 0.98, 1.05], [1.04, 1.0, 0.96]][Math.floor(rand() * 3)];
      const kind = rand(), side = kind < 0.56 ? 'rock' : kind < 0.88 ? 'moss' : 'lichen';
      pushBrick(stone, side, x + w / 2, y + h / 2, zc + (rand() - 0.5) * (back ? 0.2 : 0.07), w, h, [shade * cast[0], shade * cast[1], shade * cast[2]]);
    }
  }
  // steps and the secret wall fill their cells on the three near layers
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = G.get(x, y);
    if (c === '=') for (const zc of [1, 0, -1]) pushBrick(stone, 'rock', x + 0.5, y + 0.25, zc + (rand() - 0.5) * 0.05, 1, 0.5, [0.95, 0.95, 0.98]);
    if (c === '%') for (const zc of [1, 0, -1]) pushBrick(wallBricks, 'cracked', x + 0.5, y + 0.5, zc + (rand() - 0.5) * 0.1, 1, 1, [0.86, 0.84, 0.88]);
  }

  const stoneMat = (name, extra = {}) => takesBakedLight(new THREE.MeshStandardMaterial({
    map: pixelTex(`blocks/${name}.png`), normalMap: pixelTex(`blocks/${name}_n.png`, { srgb: false }),
    normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.92, metalness: 0, vertexColors: true, ...extra,
  }), true);
  const mats = {
    rock: stoneMat('rock'), moss: stoneMat('rock_moss'), top: stoneMat('rock_top'), cracked: stoneMat('rock_cracked'),
    lichen: stoneMat('rock_lichen', { emissiveMap: pixelTex('blocks/rock_lichen_e.png'), emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 3.2 }),
  };
  const meshFrom = (buckets, parent) => {
    for (const [name, data] of Object.entries(buckets)) {
      if (!data.length) continue;
      const buf = new THREE.InterleavedBuffer(new Float32Array(data), 14), geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0));
      geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(buf, 3, 3));
      geo.setAttribute('uv', new THREE.InterleavedBufferAttribute(buf, 2, 6));
      geo.setAttribute('color', new THREE.InterleavedBufferAttribute(buf, 3, 8));
      geo.setAttribute('baked', new THREE.InterleavedBufferAttribute(buf, 3, 11));
      const mesh = new THREE.Mesh(geo, mats[name]); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
    }
  };
  meshFrom(stone, group);
  const secretWall = new THREE.Group(); meshFrom(wallBricks, secretWall); group.add(secretWall);

  // ───────── props: every piece is gathered by material and joined into one mesh each ─────────
  const batches = new Map();
  const add = (mat, geo, x, y, z, rot) => {
    const m = new THREE.Matrix4();
    if (rot) m.makeRotationFromEuler(rot);
    m.setPosition(x, y, z);
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat).push(geo.applyMatrix4(m));
  };
  const capTex = pixelTex('props/cap.png');
  const capMats = {}, stemMats = {}, gemMats = {};
  for (const [name, c] of Object.entries(GLOW)) {
    capMats[name] = takesBakedLight(new THREE.MeshStandardMaterial({ map: capTex, color: c.clone().multiplyScalar(0.55), emissive: c, emissiveMap: capTex, emissiveIntensity: 1.15, roughness: 0.7 }), true);
    stemMats[name] = takesBakedLight(new THREE.MeshStandardMaterial({ color: 0xd9d0c2, emissive: c, emissiveIntensity: 0.32, roughness: 0.9 }), true);
    gemMats[name] = takesBakedLight(new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.35), emissive: c, emissiveIntensity: 1.7, roughness: 0.22, flatShading: true }), true);
  }
  const propRock = takesBakedLight(new THREE.MeshStandardMaterial({ map: mats.rock.map, normalMap: mats.rock.normalMap, roughness: 0.92, color: 0xd8d4e0 }), true);
  const rope = takesBakedLight(new THREE.MeshStandardMaterial({ color: 0xb89a62, roughness: 1 }), true);
  const wood = takesBakedLight(new THREE.MeshStandardMaterial({ color: 0x8f6034, roughness: 1 }), true);

  for (const d of level.decor) {
    if (d.kind === 'mushrooms') for (let i = 0; i < d.count; i++) {
      const size = d.size * (0.55 + rand() * 0.75), stemW = size > 1.4 ? 3 : 2, stemH = Math.round((3 + rand() * 4) * size);
      const capW = Math.round((6 + rand() * 3) * size), capH = Math.max(2, Math.round(2.4 * size)), topW = Math.max(2, Math.round(capW * 0.55)), topH = Math.max(1, capH - 1);
      const x = d.x + (rand() - 0.5) * (0.35 + d.count * 0.22), z = d.z + (rand() - 0.5) * 0.6, lean = new THREE.Euler((rand() - 0.5) * 0.2, rand() * Math.PI, (rand() - 0.5) * 0.25);
      add(stemMats[d.color], new THREE.BoxGeometry(px(stemW), px(stemH), px(stemW)), x, d.y + px(stemH) / 2, z, lean);
      add(capMats[d.color], pixelBox(px(capW), px(capH), px(capW), 16, rand), x, d.y + px(stemH) + px(capH) / 2, z, lean);
      add(capMats[d.color], pixelBox(px(topW), px(topH), px(topW), 16, rand), x, d.y + px(stemH + capH) + px(topH) / 2, z, lean);
    }
    if (d.kind === 'crystals') for (let i = 0; i < d.count; i++) {
      const h = d.size * (0.5 + rand() * 0.9), r = d.size * (0.09 + rand() * 0.07), dir = d.hanging ? -1 : 1;
      const x = d.x + (rand() - 0.5) * d.size * 0.9, z = d.z + (rand() - 0.5) * d.size * 0.6;
      const rot = new THREE.Euler((rand() - 0.5) * 0.8 + (d.hanging ? Math.PI : 0), rand() * Math.PI, (rand() - 0.5) * 0.9);
      const body = new THREE.CylinderGeometry(r * 0.62, r, h * 0.72, 4, 1).translate(0, h * 0.36, 0), tip = new THREE.ConeGeometry(r * 0.62, h * 0.28, 4, 1).translate(0, h * 0.86, 0);
      add(gemMats[d.color], body, x, d.y, z, rot); add(gemMats[d.color], tip, x, d.y, z, rot);
      void dir;
    }
  }
  // stone teeth hanging from roofs and standing at the edges of floors
  const tooth = (x, y, z, dir, big) => {
    let at = y, w = (big ? 5 : 3) + Math.floor(rand() * 3);
    while (w >= 2) {
      const h = 2 + Math.floor(rand() * (big ? 5 : 3));
      add(propRock, pixelBox(px(w), px(h), px(w), 64, rand), x + px(Math.round((rand() - 0.5) * 2)), at + dir * px(h) / 2, z);
      at += dir * px(h); w -= 2 + Math.floor(rand() * 2);
    }
  };
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    if (!space(x, y) || G.get(x, y) !== '.') continue;
    if (rock(x, y + 1) && y + 1 < H && rand() < 0.5) tooth(x + 0.2 + rand() * 0.6, y + 1, -1.2 + rand() * 2.5, -1, true);
    if (rock(x, y - 1) && rand() < 0.2) tooth(x + 0.2 + rand() * 0.6, y, rand() < 0.6 ? -1.3 + rand() * 0.25 : 1.15 + rand() * 0.2, 1, false);
  }
  // rope ladders, one for each upright run of ladder cells
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    if (!G.ladder(x, y) || G.ladder(x, y - 1)) continue;
    let top = y; while (G.ladder(x, top + 1)) top++;
    const hi = top + 1 >= H ? H + 1.2 : top + 1, lo = y + 0.05, lx = x + 0.5, lz = -0.55;
    for (const dx of [-0.3, 0.3]) add(rope, new THREE.BoxGeometry(px(1), hi - lo, px(1)), lx + dx, (hi + lo) / 2, lz);
    for (let ry = lo + 0.3; ry < hi; ry += 0.5) add(wood, new THREE.BoxGeometry(0.66, px(1), px(1.5)), lx, ry, lz);
  }
  for (const [mat, list] of batches) {
    const geo = mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
    const pos = geo.attributes.position, nor = geo.attributes.normal, baked = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { lightAt(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i), lit); baked.set(lit, i * 3); }
    geo.setAttribute('baked', new THREE.BufferAttribute(baked, 3));
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  }

  // ───────── soft glows, daylight, drifting motes ─────────
  const haloTex = softTex('fx/halo.png'), haloSprites = [];
  for (const h of halos) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: GLOW[h.color], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.09 }));
    s.position.set(h.x, h.y, h.z); s.scale.setScalar(h.size); group.add(s);
    haloSprites.push({ s, phase: rand() * 6.28, speed: 0.5 + rand() * 0.5 });
  }
  const sx = level.start.x + 1;
  const sun = new THREE.SpotLight(0xbcd6ff, daylight ? 320 : 0, 0, 0.2, 0.85, 2);
  sun.position.set(sx, H + 6, 0.6); sun.target.position.set(sx + 0.2, H - 9, 0);
  sun.castShadow = daylight; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002;
  group.add(sun, sun.target);
  const rayTex = softTex('fx/ray.png'), rays = [];
  for (const [dx, dz, w, o] of [[0, 0.3, 1.9, 0.3], [0.25, -0.5, 1.5, 0.22], [-0.2, 0.9, 1.3, 0.16]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 11), new THREE.MeshBasicMaterial({ map: rayTex, color: new THREE.Color(0.55, 0.75, 1.0), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: o, side: THREE.DoubleSide }));
    m.position.set(sx + dx, H - 4.5, dz); m.visible = daylight; group.add(m); rays.push({ m, o });
  }
  group.add(new THREE.AmbientLight(0x4a3f8a, 0.3));
  const fill = new THREE.DirectionalLight(0x6a64c8, 0.28); fill.position.set(-4, 8, 12); group.add(fill);

  const N = 260, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = new Float32Array(N * 3);
  const tints = [GLOW.teal, GLOW.violet, GLOW.pink, GLOW.cyan, new THREE.Color(0xfff0c0)];
  for (let i = 0; i < N; i++) {
    let x, y; do { x = rand() * W; y = rand() * H; } while (!space(Math.floor(x), Math.floor(y)));
    pos.set([x, y, -1.4 + rand() * 2.9], i * 3);
    const c = tints[Math.floor(rand() * tints.length)]; col.set([c.r, c.g, c.b], i * 3);
    seed.set([rand(), 0.5 + rand(), 0.05 + rand() * 0.09], i * 3);
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  moteGeo.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
  const motes = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 seed; attribute vec3 color; uniform float uTime, uScale; varying vec3 vColor; varying float vTw;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * seed.y * 0.31 + seed.x * 6.28) * 0.4; p.y += sin(uTime * seed.y * 0.23 + seed.x * 17.0) * 0.4; p.z += cos(uTime * seed.y * 0.27 + seed.x * 3.0) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = seed.z * uScale / -mv.z;
        vTw = 0.45 + 0.55 * sin(uTime * seed.y * 1.7 + seed.x * 40.0); vColor = color;
      }`,
    fragmentShader: `varying vec3 vColor; varying float vTw; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vColor * 1.6, pow(max(0.0, 1.0 - d), 2.0) * vTw); }`,
  });
  const points = new THREE.Points(moteGeo, motes); points.frustumCulled = false; group.add(points);

  return {
    group, size: { w: W, h: H }, centre: new THREE.Vector3(W / 2, H / 2 + 0.5, 0), secretWall,
    // light for a flat sprite standing at a point
    // throw the whole floor away when the adventurer goes down to the next
    dispose() { group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); }); if (group.parent) group.parent.remove(group); },
    spriteLight(x, y, out) {
      lightAt(x, y, 0.05, 0, 0, 1, out, true);
      const k = 0.7 / (1 + 0.3 * Math.max(out[0], out[1], out[2]));       // strong glows are softened, as the lantern is
      out[0] *= k; out[1] *= k; out[2] *= k;
      return out;
    },
    update(t, viewHeightPx, fovDeg) {
      for (const h of haloSprites) h.s.material.opacity = 0.09 * (0.82 + 0.18 * Math.sin(t * h.speed + h.phase));
      rays.forEach(({ m, o }, i) => { m.material.opacity = o * (0.8 + 0.2 * Math.sin(t * 0.4 + i * 2.1)); });
      motes.uniforms.uTime.value = t;
      motes.uniforms.uScale.value = viewHeightPx / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2));
    },
  };
}
