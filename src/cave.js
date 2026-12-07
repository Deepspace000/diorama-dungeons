// The look-test room of the first dungeon: a glowing cave built from bevelled stone bricks
// that hangs in black space like a model on a shelf.
import * as THREE from 'three';
import { pixelTex, softTex, rng, PX } from './assets.js';

// '#' is rock, '.' is open air. Top row first; one character is one block.
export const MAP = [
  '#####..#################',
  '#####..#################',
  '#####..#################',
  '#####..#################',
  '####.....#####.....#####',
  '###.........#........###',
  '##....................##',
  '##....................##',
  '##.............#########',
  '###...........##########',
  '##########...###########',
  '########################',
  '########################',
];
const H = MAP.length, W = MAP[0].length;
const isOpen = (x, y) => x >= 0 && y >= 0 && x < W && y < H && MAP[H - 1 - y][x] === '.';
const isRock = (x, y) => y < H && !isOpen(x, y);          // above the map is sky, everything else is rock

export const GLOW = {
  teal: new THREE.Color(0x2dffc8), violet: new THREE.Color(0x9a5cff), pink: new THREE.Color(0xff4fa3),
  cyan: new THREE.Color(0x49c8ff), magenta: new THREE.Color(0xff5cf0),
};

// ───────────────────────── bevelled bricks ─────────────────────────

const GAP = 0.035, BEVEL = 0.07, TEX_UNITS = 4; // a 64px surface covers 4 blocks

// A box with every edge cut off at 45°, as flat-shaded triangles.
function bevelBoxTris(w, h, d, c) {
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

function buildBricks(group) {
  const rand = rng(20261208);
  const near = (x, y, r) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (isOpen(x + dx, y + dy)) return true;
    return false;
  };
  const buckets = { rock: [], moss: [], top: [], lichen: [] };
  const push = (b, tri, cx, cy, cz, tint, uo, vo) => {
    const n = tri.n, ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
    for (const p of tri.p) {
      const x = p[0] + cx, y = p[1] + cy, z = p[2] + cz;
      const [u, v] = ax > ay && ax > az ? [z, y] : ay > az ? [x, -z] : [x, y];
      b.push(x, y, z, n[0], n[1], n[2], u / TEX_UNITS + uo, v / TEX_UNITS + vo, tint[0], tint[1], tint[2]);
    }
  };

  // Four layers front to back. The three nearest form the floor, walls and roof; the last is the back wall.
  for (const zc of [1, 0, -1, -2]) {
    const cells = new Set(), key = (x, y) => x + ',' + y;
    for (let y = -2; y < H; y++) for (let x = -2; x < W + 2; x++) {
      if (isOpen(x, y)) { if (zc === -2) cells.add(key(x, y)); continue; }
      if (!isRock(x, y)) continue;
      if (near(x, y, 1)) { cells.add(key(x, y)); continue; }
      if (!near(x, y, 2)) continue;
      // a ragged outer skin: more of it at the back, and bricks hanging under the floor
      const underFloor = isRock(x, y + 1) && isOpen(x, y + 2);
      if (rand() < (underFloor ? 0.6 : zc <= -1 ? 0.5 : 0.16)) {
        cells.add(key(x, y));
        if (underFloor && rand() < 0.4) cells.add(key(x, y - 1));
      }
    }
    const used = new Set();
    for (let y = -4; y < H; y++) for (let x = -2; x < W + 2; x++) {
      if (!cells.has(key(x, y)) || used.has(key(x, y))) continue;
      let w = 1, h = 1; const r = rand();
      const free = (qx, qy) => cells.has(key(qx, qy)) && !used.has(key(qx, qy)) && isOpen(qx, qy) === isOpen(x, y);
      if (r < 0.38 && free(x + 1, y)) w = 2; else if (r < 0.62 && free(x, y + 1)) h = 2;
      for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) used.add(key(x + dx, y + dy));

      const back = zc === -2, shade = (back ? 0.8 : 1) * (0.84 + rand() * 0.16);
      const cast = [[1, 1, 1], [0.95, 0.98, 1.05], [1.04, 1.0, 0.96]][Math.floor(rand() * 3)];
      const tint = [shade * cast[0], shade * cast[1], shade * cast[2]];
      const cz = zc + (rand() - 0.5) * (back ? 0.2 : 0.07);
      const kind = rand(), side = kind < 0.56 ? buckets.rock : kind < 0.88 ? buckets.moss : buckets.lichen;
      const uo = Math.floor(rand() * 64) / 64, vo = Math.floor(rand() * 64) / 64;
      for (const tri of bevelBoxTris(w - GAP, h - GAP, 1 - GAP, BEVEL)) push(tri.n[1] > 0.9 ? buckets.top : side, tri, x + w / 2, y + h / 2, cz, tint, uo, vo);
    }
  }

  const mat = (name, extra = {}) => new THREE.MeshStandardMaterial({
    map: pixelTex(`blocks/${name}.png`), normalMap: pixelTex(`blocks/${name}_n.png`, { srgb: false }),
    normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.92, metalness: 0, vertexColors: true, ...extra,
  });
  const mats = {
    rock: mat('rock'), moss: mat('rock_moss'), top: mat('rock_top'),
    lichen: mat('rock_lichen', { emissiveMap: pixelTex('blocks/rock_lichen_e.png'), emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 3.2 }),
  };
  for (const [name, data] of Object.entries(buckets)) {
    const buf = new THREE.InterleavedBuffer(new Float32Array(data), 11), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0));
    geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(buf, 3, 3));
    geo.setAttribute('uv', new THREE.InterleavedBufferAttribute(buf, 2, 6));
    geo.setAttribute('color', new THREE.InterleavedBufferAttribute(buf, 3, 8));
    const mesh = new THREE.Mesh(geo, mats[name]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
  }
  return mats;
}

// ───────────────────────── props, all built from little boxes ─────────────────────────

const px = (n) => n / PX;

// A box whose faces show the texture at the same pixel size as everything else.
function pixelBox(w, h, d, texPx, rand) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const uo = Math.floor(rand() * texPx) / texPx, vo = Math.floor(rand() * texPx) / texPx;
    for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] * PX / texPx + uo, uv.getY(i) * dims[f][1] * PX / texPx + vo); }
  }
  return g;
}

function buildProps(group, rockMats, lights) {
  const rand = rng(77);
  const capTex = pixelTex('props/cap.png');
  const halo = softTex('fx/halo.png');
  const capMats = {}, stemMats = {}, gemMats = {};
  for (const [name, c] of Object.entries(GLOW)) {
    capMats[name] = new THREE.MeshStandardMaterial({ map: capTex, color: c.clone().multiplyScalar(0.55), emissive: c, emissiveMap: capTex, emissiveIntensity: 1.15, roughness: 0.7 });
    stemMats[name] = new THREE.MeshStandardMaterial({ color: 0xd9d0c2, emissive: c, emissiveIntensity: 0.32, roughness: 0.9 });
    gemMats[name] = new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.35), emissive: c, emissiveIntensity: 1.7, roughness: 0.22, flatShading: true });
  }
  const propRock = new THREE.MeshStandardMaterial({ map: rockMats.rock.map, normalMap: rockMats.rock.normalMap, roughness: 0.92, color: 0xd8d4e0 });
  const solid = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

  function glowLight(color, x, y, z, intensity, distance, haloSize) {
    const light = new THREE.PointLight(GLOW[color], intensity * 1.8, distance + 3, 1.6);
    light.position.set(x, y, z); group.add(light);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: GLOW[color], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.09 }));
    sprite.position.set(x, y, z); sprite.scale.setScalar(haloSize); group.add(sprite);
    lights.push({ light, sprite, base: intensity * 1.8, haloBase: 0.09, phase: rand() * 6.28, speed: 0.5 + rand() * 0.5 });
  }

  // A mushroom: square stem, flat square cap with a smaller square on top.
  function mushroom(color, size) {
    const g = new THREE.Group();
    const stemW = size > 1.4 ? 3 : 2, stemH = Math.round((3 + rand() * 4) * size), capW = Math.round((6 + rand() * 3) * size), capH = Math.max(2, Math.round(2.4 * size));
    const stem = new THREE.Mesh(new THREE.BoxGeometry(px(stemW), px(stemH), px(stemW)), stemMats[color]); stem.position.y = px(stemH) / 2;
    const cap = new THREE.Mesh(pixelBox(px(capW), px(capH), px(capW), 16, rand), capMats[color]); cap.position.y = px(stemH) + px(capH) / 2;
    const topW = Math.max(2, Math.round(capW * 0.55)), topH = Math.max(1, capH - 1);
    const top = new THREE.Mesh(pixelBox(px(topW), px(topH), px(topW), 16, rand), capMats[color]); top.position.y = px(stemH + capH) + px(topH) / 2;
    g.add(solid(stem), solid(cap), solid(top));
    g.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI, (rand() - 0.5) * 0.3);
    return g;
  }
  function mushrooms(color, x, y, z, count, size, intensity) {
    for (let i = 0; i < count; i++) {
      const m = mushroom(color, size * (0.55 + rand() * 0.75));
      m.position.set(x + (rand() - 0.5) * (0.35 + count * 0.22), y, z + (rand() - 0.5) * 0.7);
      group.add(m);
    }
    if (intensity) glowLight(color, x, y + 0.45 * size, z + 0.3, intensity, 5 + intensity, 1.8 + size * 1.6);
  }

  // A crystal: a square shard with a pointed tip.
  function crystals(color, x, y, z, count, size, intensity, hanging) {
    const cluster = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const h = size * (0.5 + rand() * 0.9), r = size * (0.09 + rand() * 0.07), g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r, h * 0.72, 4, 1), gemMats[color]); body.position.y = h * 0.36;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.62, h * 0.28, 4, 1), gemMats[color]); tip.position.y = h * 0.86;
      g.add(solid(body), solid(tip));
      g.position.set((rand() - 0.5) * size * 0.9, 0, (rand() - 0.5) * size * 0.6);
      g.rotation.set((rand() - 0.5) * 0.9, rand() * Math.PI, (rand() - 0.5) * 1.0);
      cluster.add(g);
    }
    cluster.position.set(x, y, z);
    if (hanging) cluster.rotation.z = Math.PI;
    group.add(cluster);
    if (intensity) glowLight(color, x, y + (hanging ? -0.5 : 0.5) * size, z + 0.35, intensity, 5 + intensity, 2 + size * 1.8);
  }

  // Stone teeth: stacked boxes that step down in size.
  function tooth(x, y, z, dir) {
    let at = y, w = 5 + Math.floor(rand() * 4);
    while (w >= 2) {
      const h = 2 + Math.floor(rand() * 5);
      const m = solid(new THREE.Mesh(pixelBox(px(w), px(h), px(w), 64, rand), propRock));
      m.position.set(x + px(Math.round((rand() - 0.5) * 2)), at + dir * px(h) / 2, z); group.add(m);
      at += dir * px(h); w -= 2 + Math.floor(rand() * 2);
    }
  }
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    if (!isOpen(x, y)) continue;
    if (isRock(x, y + 1) && y + 1 < H && rand() < 0.6) tooth(x + 0.2 + rand() * 0.6, y + 1, -1.2 + rand() * 2.5, -1);
    if (isRock(x, y - 1) && rand() < 0.22 && (x < 6 || x > 9)) { const z = rand() < 0.5 ? -1.25 + rand() * 0.3 : 1.0 + rand() * 0.3; tooth(x + 0.2 + rand() * 0.6, y, z, 1); }
  }

  mushrooms('violet', 3.9, 3, -0.9, 5, 1.5, 5.0);
  mushrooms('teal', 13.2, 3, -1.0, 4, 1.2, 3.6);
  mushrooms('pink', 14.5, 4, -0.6, 4, 1.1, 4.0);
  mushrooms('teal', 4.9, 3, 1.1, 3, 0.8, 1.6);
  mushrooms('violet', 9.5, 3, 1.15, 3, 0.8, 1.4);
  mushrooms('pink', 19.6, 5, -0.8, 5, 1.4, 4.2);
  mushrooms('teal', 16.5, 5, 1.05, 3, 0.8, 0);
  mushrooms('violet', 8.2, 3, -1.25, 2, 0.7, 0);
  crystals('cyan', 17.7, 5, -1.05, 6, 1.1, 5.0, false);
  crystals('magenta', 12.5, 7, -0.2, 5, 0.9, 3.6, true);
  crystals('cyan', 11.3, 2, -0.7, 3, 0.6, 0, false);

  // The way in: a rope ladder down the shaft, with daylight falling after it.
  const rope = new THREE.MeshStandardMaterial({ color: 0xb89a62, roughness: 1 }), wood = new THREE.MeshStandardMaterial({ color: 0x8f6034, roughness: 1 });
  const top = H + 0.6, bottom = 3.05, lx = 6.0, lz = -0.55;
  for (const dx of [-0.3, 0.3]) { const r = solid(new THREE.Mesh(new THREE.BoxGeometry(px(1), top - bottom, px(1)), rope)); r.position.set(lx + dx, (top + bottom) / 2, lz); group.add(r); }
  for (let y = bottom + 0.3; y < top; y += 0.5) { const r = solid(new THREE.Mesh(new THREE.BoxGeometry(0.66, px(1), px(1.5)), wood)); r.position.set(lx, y, lz); group.add(r); }

  const sun = new THREE.SpotLight(0xbcd6ff, 320, 0, 0.17, 0.85, 2);
  sun.position.set(6.0, H + 5, 0.6); sun.target.position.set(6.3, 3, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002;
  group.add(sun, sun.target);
  const rays = [];
  const rayTex = softTex('fx/ray.png');
  for (const [dx, dz, w, o] of [[0, 0.3, 1.9, 0.34], [0.25, -0.5, 1.5, 0.26], [-0.2, 0.9, 1.3, 0.2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 11), new THREE.MeshBasicMaterial({ map: rayTex, color: new THREE.Color(0.55, 0.75, 1.0), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: o, side: THREE.DoubleSide }));
    m.position.set(6.0 + dx, 3 + 5.5, dz); group.add(m); rays.push({ m, o });
  }

  // A pool in the dip, seen in cross-section like the side of a fish tank.
  const waterTop = 2.8;
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshStandardMaterial({ color: 0x06262e, emissive: 0x0fb8ac, emissiveIntensity: 0.22, roughness: 0.05, transparent: true, opacity: 0.72 }));
  surface.rotation.x = -Math.PI / 2; surface.position.set(11.5, waterTop, 0); group.add(surface);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(3, waterTop - 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.55, 0.52), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.13 }));
  pane.position.set(11.5, (waterTop + 2) / 2, 1.5); group.add(pane);
  glowLight('teal', 11.5, 2.45, 0.2, 4.2, 7, 3.2);

  return { rays, surface, sun };
}

// Drifting motes of light.
function buildSpores(group) {
  const rand = rng(31), N = 120, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = new Float32Array(N * 3);
  const tints = [GLOW.teal, GLOW.violet, GLOW.pink, GLOW.cyan, new THREE.Color(0xfff0c0)];
  for (let i = 0; i < N; i++) {
    let x, y;
    do { x = 2 + rand() * 20; y = 2 + rand() * 7; } while (!isOpen(Math.floor(x), Math.floor(y)));
    pos.set([x, y, -1.4 + rand() * 2.9], i * 3);
    const c = tints[Math.floor(rand() * tints.length)]; col.set([c.r, c.g, c.b], i * 3);
    seed.set([rand(), 0.5 + rand(), 0.05 + rand() * 0.09], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 seed; attribute vec3 color; uniform float uTime, uScale; varying vec3 vColor; varying float vTw;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * seed.y * 0.31 + seed.x * 6.28) * 0.4;
        p.y += sin(uTime * seed.y * 0.23 + seed.x * 17.0) * 0.5;
        p.z += cos(uTime * seed.y * 0.27 + seed.x * 3.0) * 0.25;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = seed.z * uScale / -mv.z;
        vTw = 0.45 + 0.55 * sin(uTime * seed.y * 1.7 + seed.x * 40.0);
        vColor = color;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vTw;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = pow(max(0.0, 1.0 - d), 2.0) * vTw;
        gl_FragColor = vec4(vColor * 1.6, a);
      }`,
  });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; group.add(points);
  return mat;
}

export function buildCave() {
  const group = new THREE.Group(), lights = [];
  const rockMats = buildBricks(group);
  const props = buildProps(group, rockMats, lights);
  const spores = buildSpores(group);

  group.add(new THREE.AmbientLight(0x4a3f8a, 0.3));
  const fill = new THREE.DirectionalLight(0x6a64c8, 0.28); fill.position.set(-4, 8, 12); group.add(fill);
  // Stage lights out in front of the model wash the near faces of the bricks with colour.
  for (const [hex, x, y, z, power] of [[0x7a5cff, 1.5, 7, 6, 24], [0xff4f9a, 21, 2.5, 6, 26], [0x22e0c8, 11, -1.5, 5.5, 22], [0x49a8ff, 13, 11, 6, 16]]) {
    const s = new THREE.PointLight(hex, power, 26, 1.6); s.position.set(x, y, z); group.add(s);
  }

  return {
    group,
    size: { w: W, h: H },
    spawn: { x: 7.7, y: 3 },
    walk: [7.3, 9.3],
    slimeAt: { x: 15.9, y: 5 },
    centre: new THREE.Vector3(11.6, 5.6, 0),
    update(t, viewHeightPx, fovDeg) {
      for (const l of lights) {
        const k = 0.86 + 0.14 * Math.sin(t * l.speed + l.phase);
        l.light.intensity = l.base * k; l.sprite.material.opacity = l.haloBase * k;
      }
      props.rays.forEach(({ m, o }, i) => { m.material.opacity = o * (0.8 + 0.2 * Math.sin(t * 0.4 + i * 2.1)); });
      props.surface.material.emissiveIntensity = 0.22 + 0.06 * Math.sin(t * 1.3);
      spores.uniforms.uTime.value = t;
      spores.uniforms.uScale.value = viewHeightPx / (2 * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2));
    },
  };
}
