// What area three puts in its rooms: windows of coloured glass that throw their colours into the room, rope bridges,
// columns, balconies, chandeliers, fountains, reeds and water, and the mosaic-covered pillars of the caves.
// It draws what gen3.js and pieces.js name in `floor.feats` (see the kinds in pieces.js), in the same way as src/hillprops.js,
// whose furnishings (banners, traps, pits) it keeps. src/world.js calls plan3 in place of planHills when the theme has `area3`.
import * as THREE from 'three';
import { planHills } from '../hillprops.js';
import { PX } from '../assets.js';
const px = (n) => n / PX, E = (x, y, z) => new THREE.Euler(x, y, z);

export function plan3(args) {
  const { T, level, G, dice, grounds, ceilings, addLight, halos } = args, A = T.area3 || {}, glass = A.glass || [0xe03a4a, 0x3a6ae0, 0xf0b030, 0x38b86a], feats = level.feats || [];
  const base = planHills(args);
  const col = (n) => new THREE.Color(glass[n % glass.length]);
  // light first: it has to be known before the stone is lit
  let n = 0;
  for (const f of feats) {
    if (f.kind === 'window') { const c = col(n++); addLight(c, f.x + f.w / 2, f.y + f.h * 0.55, 0.1, 14 + f.h, 9 + f.h * 0.8); addLight(c, f.x + f.w / 2 + 0.5, f.y + 1.2, 1.0, 7, 7); halos.push({ color: c, x: f.x + f.w / 2, y: f.y + f.h * 0.55, z: -1.2, size: 2 + f.w * 0.5 }); }
    else if (f.kind === 'rose') { for (let k = 0; k < 3; k++) addLight(col(n++), f.x + 0.5 + (k - 1) * f.r * 0.7, f.y + f.r + (k === 1 ? 1 : 0), 0.2, 10, 11); }
    else if (f.kind === 'gulf') addLight(new THREE.Color(0x5ab0ff), (f.x + f.x1) / 2, f.y + 2, 0.6, 12, 16);
    else if (f.kind === 'slit') addLight(col(1), f.x + 0.5, f.y + f.tall / 2, 0.6, 3.5, 6);
    else if (f.kind === 'chandelier') { addLight(new THREE.Color(A.candle || 0xffc070), (f.x + 0.5), f.y + 1 - f.drop - 0.3, 0.3, 8, 10); halos.push({ color: 'gold', x: f.x + 0.5, y: f.y + 1 - f.drop - 0.2, z: 0.1, size: 3 }); }
    else if (f.kind === 'lamp') { addLight('lemon', f.x + 0.5, f.y + 1 - f.hang - 0.2, -0.3, 6, 8); halos.push({ color: 'lemon', x: f.x + 0.5, y: f.y + 1 - f.hang - 0.2, z: -0.3, size: 2.4 }); }
    else if (f.kind === 'lampbay') addLight('lemon', f.x + 0.5, f.y + 1.6, -0.8, 5, 7);
    else if (f.kind === 'fountain') { const cx = (f.x + f.x1 + 1) / 2; addLight('cyan', cx, f.y + 2.2, 0.4, 7, 9); halos.push({ color: 'cyan', x: cx, y: f.y + 2, z: 0.2, size: 3 }); }
    else if (f.kind === 'altar') { addLight(new THREE.Color(0xffd080), f.x + 0.5, f.y + 1.2, 0.2, 6, 7); }
    else if (f.kind === 'gaudiPillar') { n++; addLight(col(n), f.x + 0.5, f.y + 1.6, 0.8, 3.5, 6); }
    else if (f.kind === 'water' && !f.deep) addLight(new THREE.Color(A.water || 0x8ad8ff), (f.x + f.x1 + 1) / 2, f.y + 1.1, 0.4, 3, 7);
    // the Garnet Citadel (d16.js): braziers on the floor and slits of cold moonlight
    else if (f.kind === 'brazier') { addLight(new THREE.Color(A.candle || 0xffb060), f.x + 0.5, f.y + 1.5, 0.5, 8, 9); halos.push({ color: 'gold', x: f.x + 0.5, y: f.y + 1.3, z: 0.2, size: 2.6 }); }
    else if (f.kind === 'moonslit') { addLight(new THREE.Color(0x8ab4ff), f.x + 0.5, f.y + f.tall / 2, 0.4, 9, 9); halos.push({ color: new THREE.Color(0x9ac0ff), x: f.x + 0.5, y: f.y + f.tall / 2, z: -1.2, size: 2.2 }); }
  }

  const draw = (tools) => {
    base(tools);
    const { add, box, propRock, wood, rope, gemMats, group, takesBakedLight } = tools;
    const plain = (color, extra = {}) => takesBakedLight(new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...extra }), true);
    const B = (mat, w, h, d, x, y, z, rot) => add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, rot);
    const lit = (c, k = 1.3, extra = {}) => { const cc = new THREE.Color(c); return takesBakedLight(new THREE.MeshStandardMaterial({ color: cc.clone().multiplyScalar(0.4), emissive: cc, emissiveIntensity: k, roughness: 0.25, ...extra }), true); };
    const panes = glass.map((c) => lit(c, 0.95)), tiles = glass.map((c) => lit(c, 0.55, { roughness: 0.4 })), lead = plain(0x1c1a26), light = plain(0xf4f0fa, { roughness: 0.8 });
    const water = takesBakedLight(new THREE.MeshStandardMaterial({ color: A.water || 0x8ad8ff, emissive: A.water || 0x8ad8ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.6, roughness: 0.15 }), true);
    const reed = plain(0x6a9a4a, { emissive: 0x1c3a14, emissiveIntensity: 0.4 }), cattail = plain(0x7a4a2a), mud = plain(0x4a4030), moss = plain(0x4c7a3c, { emissive: 0x1a3010, emissiveIntensity: 0.4 }), pad = plain(0x5aa04a, { emissive: 0x204a18, emissiveIntensity: 0.5 });
    const gold = plain(0xe0b050, { metalness: 0.5, roughness: 0.35, emissive: 0x4a3410, emissiveIntensity: 0.4 }), flame = lit(0xffd070, 2);
    const sand = plain(0xdccab0), cloth = plain(0x8a2a4a, { side: THREE.DoubleSide });
    const seg = (mat, x0, y0, x1, y1, z, t = 0.06) => B(mat, Math.hypot(x1 - x0, y1 - y0) + 0.02, t, t, (x0 + x1) / 2, (y0 + y1) / 2, z, E(0, 0, Math.atan2(y1 - y0, x1 - x0)));
    const cyl = (mat, r0, r1, h, x, y, z, seg_ = 12) => add(mat, new THREE.CylinderGeometry(r1, r0, h, seg_), x, y + h / 2, z);
    let flip = 0;
    const veilMats = new Map(), veil = (c, op) => { const k = c + ':' + op; if (!veilMats.has(k)) veilMats.set(k, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false })); return veilMats.get(k); };
    const tint = (x0, x1, y0, y1, c, op) => add(veil(c, op), new THREE.PlaneGeometry(x1 - x0 + 1, y1 - y0 + 1), (x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2, -1.36);       // the wall of one room takes its own colour
    for (const f of feats) {
      if (f.kind === 'swampwood') tint(f.x, f.x1, f.y - 3, f.top, 0x1f5a2a, 0.42);
      else if (f.kind === 'maze') tint(f.x, f.x1, f.y, f.top, 0x3a2010, 0.4);
      else if (f.kind === 'tower') tint(f.x, f.x1, f.y - 2, f.top, 0x1a2a48, 0.34);
      else if (f.kind === 'cavern') { tint(f.x, f.x1, Math.min(...f.floors) - 2, Math.max(...f.roofs) + 1, 0xd06a30, 0.2); for (let k = 0; k < (f.x1 - f.x) * 3; k++) { const i = Math.floor(dice() * f.floors.length), yy = f.floors[i] + 1 + dice() * (f.roofs[i] - f.floors[i] - 1); B(tiles[Math.floor(dice() * tiles.length)], 0.34, 0.34, px(1.5), f.x + i + dice(), yy, -1.42, E(0, 0, dice() * 1.5)); } }
    }
    const veils = Array.from({ length: 10 }, (_, k) => new THREE.MeshBasicMaterial({ color: 0x0a0a1e, transparent: true, opacity: 0.9 * Math.pow(1 - (k + 1) / 11, 1.3), depthWrite: false }));       // bottom strip darkest
    const fog = new THREE.MeshBasicMaterial({ color: 0xc8d8ff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });

    for (const f of feats) {
      if (f.kind === 'window') {                                                  // a window of coloured glass, set in the back wall
        const { x, y, w, h } = f, nx = w * 2, ny = h * 2, z = -1.46, shoulder = f.top === 'point' ? h - w - 0.5 : h;
        B(lead, w + 0.1, h + 0.1, px(1), x + w / 2, y + h / 2, z - 0.03);
        const seed = flip++;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const yy = y + j * 0.5 + 0.25, xx = x + i * 0.5 + 0.25;
          if (yy > shoulder + y) { const t = (yy - y - shoulder) / (h - shoulder), half = (w / 2) * (1 - Math.pow(t, 1.7)); if (Math.abs(xx - x - w / 2) > half) continue; }
          const A1 = seed % panes.length, B1 = (seed + 1 + (seed >> 2)) % panes.length, c = Math.abs(xx - x - w / 2) < 0.3 ? 2 : j > ny * 0.78 ? B1 : (Math.floor(i / 2) + Math.floor(j / 2)) % 2 ? A1 : B1;
          B(panes[c], 0.48, 0.48, px(1.5), xx, yy, z);
        }
        for (const s of [0, 1]) box(propRock, 0.22, h + 0.4, 0.3, x - 0.11 + s * (w + 0.22), y + h / 2 + 0.1, -1.38);
        box(propRock, w + 0.7, 0.2, 0.36, x + w / 2, y - 0.1, -1.36);
        if (f.top === 'point') for (let k = 0; k <= 7; k++) { const t = k / 7, hx = (w / 2 + 0.11) * (1 - Math.pow(t, 1.7)); for (const s of [-1, 1]) box(propRock, 0.22, 0.3, 0.3, x + w / 2 + s * hx, y + shoulder + t * (h - shoulder + 0.1) + 0.05, -1.38); }
        if (w >= 2) box(propRock, 0.1, h, 0.24, x + w / 2, y + h / 2 - 0.1, -1.4);
        for (let k = 1; k < 4; k++) box(propRock, w, 0.08, 0.24, x + w / 2, y + k * (shoulder / 4), -1.4);
      } else if (f.kind === 'rose') {                                             // a round window of many colours
        const cx = f.x + 0.5, cy = f.y + f.r, z = -1.46;
        for (let j = -f.r; j < f.r; j += 0.5) for (let i = -f.r; i < f.r; i += 0.5) {
          const d = Math.hypot(i + 0.25, j + 0.25); if (d <= f.r + 0.4) B(lead, 0.52, 0.52, px(1), cx + i + 0.25, cy + j + 0.25, z - 0.03); if (d > f.r) continue;
          const ang = Math.atan2(j + 0.25, i + 0.25), sector = Math.floor((ang + Math.PI) / (Math.PI / 6)), ring = d < f.r * 0.3 ? 0 : d < f.r * 0.66 ? 1 : 2, k = ring === 0 ? 2 : ring === 1 ? (sector % 2 ? 0 : 1) : (sector % 2 ? 3 : 4);
          B(panes[((k % panes.length) + panes.length) % panes.length], 0.48, 0.48, px(1.5), cx + i + 0.25, cy + j + 0.25, z);
        }
        for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2; box(propRock, 0.26, 0.26, 0.3, cx + Math.cos(a) * (f.r + 0.15), cy + Math.sin(a) * (f.r + 0.15), -1.38); }
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; B(light, f.r * 2 - 0.4, 0.1, 0.2, cx, cy, -1.4, E(0, 0, a)); }
      } else if (f.kind === 'slit') {
        B(lead, 0.5, f.tall + 0.1, px(1), f.x + 0.5, f.y + f.tall / 2, -1.48); for (let k = 0; k < f.tall * 2; k++) B(panes[1], 0.34, 0.44, px(1.5), f.x + 0.5, f.y + 0.25 + k * 0.5, -1.46);
      } else if (f.kind === 'column') {
        const r = f.big ? 0.52 : 0.36, h = f.top - f.y, cx = f.x + 0.5, z = -0.75;
        cyl(propRock, r + 0.2, r + 0.2, 0.3, cx, f.y, z, 10); cyl(propRock, r + 0.08, r + 0.08, 0.14, cx, f.y + 0.3, z, 10);
        add(propRock, new THREE.CylinderGeometry(r * 0.88, r, h - 1.1, 12).translate(0, (h - 1.1) / 2 + 0.44, 0), cx, f.y, z);
        cyl(propRock, r + 0.1, r + 0.1, 0.14, cx, f.y + h - 0.66, z, 10); box(propRock, r * 2 + 0.55, 0.26, r * 2 + 0.55, cx, f.y + h - 0.42, z); box(propRock, r * 2 + 0.85, 0.3, r * 2 + 0.85, cx, f.y + h - 0.14, z);
      } else if (f.kind === 'chandelier') {
        const cx = f.x + 0.5, top = f.y + 1, ry = top - f.drop - 0.3, z = -0.2;
        for (let y = top; y > ry + 0.1; y -= 0.2) B(gold, px(1), 0.16, px(1), cx, y - 0.08, z, E(0, (Math.round(y * 5) & 1) * 1.57, 0));
        add(gold, new THREE.TorusGeometry(0.62, 0.05, 6, 16).rotateX(Math.PI / 2), cx, ry, z);
        for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, X = cx + Math.cos(a) * 0.62, Z = z + Math.sin(a) * 0.62; B(light, 0.07, 0.2, 0.07, X, ry + 0.13, Z); B(flame, 0.06, 0.1, 0.06, X, ry + 0.28, Z); }
        B(gold, 0.12, 0.3, 0.12, cx, ry - 0.2, z);
      } else if (f.kind === 'lamp') {
        const cx = f.x + 0.5, top = f.y + 1, y = top - f.hang - 0.2, z = -0.4, iron = plain(0x55505f, { metalness: 0.3 });
        for (let yy = top - 0.06; yy > y + 0.3; yy -= 0.16) B(iron, px(1), px(1.6), px(1), cx, yy, z, E(0, (Math.round(yy * 6) & 1) * 1.57, 0));
        B(gemMats.lemon, 0.24, 0.3, 0.24, cx, y, z); B(iron, 0.36, px(1), 0.36, cx, y - 0.18, z); add(iron, new THREE.ConeGeometry(0.26, 0.18, 4).rotateY(Math.PI / 4), cx, y + 0.27, z);
      } else if (f.kind === 'bridge') {
        const { x, x1, hs } = f, n = hs.length;
        const at = (k) => hs[Math.max(0, Math.min(n - 1, k))];
        for (let k = 0; k < n; k++) {
          const ang = Math.atan2(at(k + 1) - at(k - 1), 2), cx = x + k + 0.5, ty = hs[k] - 0.06;
          B(k % 2 ? wood : plain(0x7a4f2c, { roughness: 1 }), 1.04, 0.12, 1.7, cx, ty, 0, E(0, 0, ang));
        }
        for (const z of [-0.86, 0.86]) {
          for (let k = 0; k + 1 < n; k++) { seg(rope, x + k + 0.5, hs[k] + 1.05, x + k + 1.5, hs[k + 1] + 1.05, z, 0.07); seg(rope, x + k + 0.5, hs[k] - 0.13, x + k + 1.5, hs[k + 1] - 0.13, z, 0.06); }
          for (let k = 1; k < n - 1; k += 2) B(rope, 0.035, 1.1, 0.035, x + k + 0.5, hs[k] + 0.5, z);
          for (const [k, s] of [[0, 0], [n - 1, 1]]) { B(wood, 0.16, 1.6, 0.16, x + k + 0.5, hs[k] + 0.7, z); box(propRock, 0.3, 0.12, 0.3, x + k + 0.5, hs[k] + 1.55, z); void s; }
        }
        for (let k = 0; k < n - 1; k += 2) for (const z of [-0.86, 0.86]) B(rope, 0.04, 0.16, 0.04, x + k + 0.5, hs[k] - 0.05, z);
      } else if (f.kind === 'balcony' || f.kind === 'gallery') {
        const x1 = f.x1 + 1, z = -0.65;
        B(light, x1 - f.x, 0.09, 0.14, (f.x + x1) / 2, f.y + 0.95, z);
        for (let X = f.x + 0.2; X < x1; X += 0.42) { add(propRock, new THREE.CylinderGeometry(0.06, 0.08, 0.85, 6), X, f.y + 0.5, z); }
        B(propRock, x1 - f.x, 0.14, 0.34, (f.x + x1) / 2, f.y + 0.05, z);
        for (const X of [f.x + 0.1, x1 - 0.1]) { box(propRock, 0.22, 1.1, 0.22, X, f.y + 0.55, z); }
      } else if (f.kind === 'fountain') {
        const cx = (f.x + f.x1 + 1) / 2, wd = (f.x1 - f.x + 1) / 2, y = f.y, z = -0.2, rim = wd - 0.15;
        add(propRock, new THREE.LatheGeometry([[0.01, 0], [rim, 0], [rim, 0.46], [rim - 0.22, 0.46], [rim - 0.22, 0.34]].map(([a, b]) => new THREE.Vector2(a, b)), 18).scale(1, 1, 0.55), cx, y, z);
        add(water, new THREE.CylinderGeometry(rim - 0.22, rim - 0.22, 0.04, 18).scale(1, 1, 0.55), cx, y + 0.4, z);
        cyl(propRock, 0.3, 0.2, 1.2, cx, y + 0.3, z, 8); add(propRock, new THREE.LatheGeometry([[0.01, 0], [0.9, 0.2], [1.0, 0.34], [0.86, 0.3], [0.01, 0.12]].map(([a, b]) => new THREE.Vector2(a, b)), 14).scale(1, 1, 0.6), cx, y + 1.4, z);
        add(water, new THREE.CylinderGeometry(0.84, 0.84, 0.03, 14).scale(1, 1, 0.6), cx, y + 1.67, z);
        for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2, v = 0.55 + dice() * 0.4; for (let t = 0.05; t < 1.9; t += 0.16) { const X = cx + Math.cos(a) * v * t * 0.8, Y = y + 2.0 + v * 1.5 * t - 0.9 * t * t, Z = z + Math.sin(a) * v * t * 0.45; B(water, 0.07, 0.07, 0.07, X, Y, Z); } }
      } else if (f.kind === 'altar') {
        box(propRock, 2.2, 0.5, 1.0, f.x + 0.5, f.y + 0.25, -0.4); box(propRock, 1.8, 0.14, 0.9, f.x + 0.5, f.y + 0.57, -0.4); B(cloth, 1.7, 0.5, 0.95, f.x + 0.5, f.y + 0.88, -0.4);
        for (const s of [-1, 1]) { B(gold, 0.08, 0.5, 0.08, f.x + 0.5 + s * 0.7, f.y + 1.4, -0.4); B(flame, 0.07, 0.12, 0.07, f.x + 0.5 + s * 0.7, f.y + 1.7, -0.4); }
        B(gold, 0.08, 0.9, 0.08, f.x + 0.5, f.y + 1.45, -0.9); B(gold, 0.5, 0.08, 0.08, f.x + 0.5, f.y + 1.75, -0.9);
      } else if (f.kind === 'statue') {
        const cx = f.x + 0.5, z = -1.05;
        box(propRock, 1.0, 0.5, 0.7, cx, f.y + 0.25, z); add(light, new THREE.LatheGeometry([[0.01, 0], [0.34, 0], [0.3, 0.5], [0.2, 1.0], [0.18, 1.3], [0.01, 1.35]].map(([a, b]) => new THREE.Vector2(a, b)), 10), cx, f.y + 0.5, z);
        add(light, new THREE.SphereGeometry(0.17, 8, 6), cx, f.y + 2.0, z); B(light, 0.7, 0.14, 0.18, cx, f.y + 1.62, z); B(gold, 0.04, 0.5, 0.04, cx + 0.38, f.y + 1.9, z);
      } else if (f.kind === 'lampbay') {
        B(lead, 0.8, 1.2, px(1.5), f.x + 0.5, f.y + 1.6, -1.46); B(gemMats.lemon, 0.3, 0.4, 0.2, f.x + 0.5, f.y + 1.6, -1.2);
      } else if (f.kind === 'water') {
        const w = f.x1 - f.x + 1, y = f.y;
        if (!f.deep) { add(water, new THREE.BoxGeometry(w, 0.5, 2.9), f.x + w / 2, y + 0.25, 0); for (let k = 0; k < w / 2; k++) add(pad, new THREE.CylinderGeometry(0.22, 0.22, 0.03, 7), f.x + 0.8 + k * 2 + dice(), y + 0.52, -0.9 + dice() * 1.7); }
        else { add(water, new THREE.BoxGeometry(w, 0.06, 2.9), f.x + w / 2, y - 1.7, 0); }
      } else if (f.kind === 'mound') {
        const s = f.s, cx = f.x + 0.5; add(mud, new THREE.SphereGeometry(0.7 * s, 8, 6).scale(1.2, 0.5, 0.9), cx, f.y, -0.45);
        for (let k = 0; k < 5; k++) B(reed, 0.04, 0.5 + dice() * 0.7, 0.04, cx - 0.4 + dice() * 0.8, f.y + 0.4, -0.5 + (dice() - 0.5) * 0.6);
      } else if (f.kind === 'swampwood') {
        for (const [x, y] of grounds) {
          if (x < f.x || x > f.x1 || y < f.y - 1.1 || y > f.y + 0.1 || dice() > 0.42) continue;
          for (let k = 0, m = 3 + Math.floor(dice() * 4); k < m; k++) { const hh = 0.8 + dice() * 1.1, X = x + dice(), Z = -1.1 + dice() * 1.7; B(reed, 0.04, hh, 0.04, X, y + hh / 2, Z, E(0, 0, (dice() - 0.5) * 0.25)); if (dice() < 0.4) B(cattail, 0.08, 0.26, 0.08, X, y + hh + 0.05, Z); }
        }
        for (const [x, y] of ceilings) { if (x < f.x || x > f.x1 || dice() > 0.35) continue; for (let k = 0, m = 2 + Math.floor(dice() * 3); k < m; k++) { const hh = 0.5 + dice() * 1.3; B(moss, 0.05, hh, 0.05, x + dice(), y + 1 - hh / 2, -1.2 + dice() * 1.5); } }
      } else if (f.kind === 'gaudiPillar') {
        const h = f.top - f.y, cx = f.x + 0.5, z = -0.8, ph = dice() * 6, prof = [], rad = (t) => 0.5 + 0.28 * Math.sin(t * Math.PI * 2.3 + ph) + 0.55 * Math.pow(1 - t, 6) + 0.7 * Math.pow(t, 6);
        for (let t = 0; t <= 1.001; t += 0.04) prof.push(new THREE.Vector2(rad(t), t * h));
        add(sand, new THREE.LatheGeometry(prof, 12), cx, f.y, z);
        for (let k = 0; k < f.holes; k++) { const t = 0.25 + (k + 0.5) / f.holes * 0.5; add(lead, new THREE.SphereGeometry(0.22, 7, 6).scale(1, 1.5, 0.5), cx, f.y + t * h, z + rad(t) - 0.02); }
        for (let k = 0; k < 70; k++) { const t = dice(), a = (dice() - 0.5) * 2.6, r = rad(t); B(tiles[Math.floor(dice() * tiles.length)], 0.16, 0.14, px(1.5), cx + Math.sin(a) * r, f.y + t * h, z + Math.cos(a) * r, E(0, a, dice() * 3)); }
      } else if (f.kind === 'bench') {
        for (let X = f.x; X < f.x1; X += 0.5) { const Y = f.y + 0.3 + Math.sin((X - f.x) * 0.9) * 0.18, Z = -0.7 + Math.cos((X - f.x) * 0.6) * 0.3; B(sand, 0.55, 0.34, 0.7, X + 0.25, Y, Z); if (dice() < 0.6) B(tiles[Math.floor(dice() * tiles.length)], 0.18, 0.05, 0.18, X + dice() * 0.3, Y + 0.18, Z + dice() * 0.3); }
      } else if (f.kind === 'cavern') {
        for (let k = 0; k < f.floors.length; k += 2) for (let m = 0; m < 2; m++) if (dice() < 0.5) B(tiles[Math.floor(dice() * tiles.length)], 0.18, 0.04, 0.18, f.x + k + dice(), f.floors[k] + 0.03, -1.2 + dice() * 2.2, E(0, dice() * 3, 0));
      } else if (f.kind === 'gulf') {                                              // a gulf: the further down, the darker, until the light gives out
        const w = f.x1 - f.x + 1, N = 10, D = f.depth;
        for (let k = 0; k < N; k++) { const hgt = D / N, op = 0.9 * Math.pow(1 - (k + 1) / (N + 1), 1.3); add(veils[k], new THREE.PlaneGeometry(w, hgt + 0.02), f.x + w / 2, f.y + k * hgt + hgt / 2 + 0.2, 1.15); void op; }
      } else if (f.kind === 'mist') {
        const w = f.x1 - f.x + 1; for (const [z, hh, yy] of [[0.7, 1.6, 0.9], [-0.4, 2.4, 1.6], [0.2, 1.2, 0.2]]) add(fog, new THREE.PlaneGeometry(w, hh), f.x + w / 2, f.y + yy, z);
      } else if (f.kind === 'rampart') {
        for (let X = f.x + 4; X < f.x1 - 2; X += 9) { const Y = f.y; B(wood, 0.07, 2.4, 0.07, X + 0.5, Y + 1.2, -0.9); B(cloth, 0.8, 0.45, px(1), X + 0.9, Y + 2.1, -0.9); }
      // the Garnet Citadel (d16.js): a brazier, a long ruby banner, a slit of moonlight
      } else if (f.kind === 'brazier') {
        const cx = f.x + 0.5; B(gold, 0.1, 0.9, 0.1, cx - 0.22, f.y + 0.45, 0.4); B(gold, 0.1, 0.9, 0.1, cx + 0.22, f.y + 0.45, 0.4); cyl(gold, 0.16, 0.34, 0.32, cx, f.y + 0.85, 0.4); B(flame, 0.34, 0.42, 0.3, cx, f.y + 1.4, 0.4, E(0, 0.7, 0));
      } else if (f.kind === 'rubybanner') {
        const cx = f.x + 0.5, drop = f.drop || 4, ruby = plain(0x9c1a36, { side: THREE.DoubleSide, emissive: 0x2a0610, emissiveIntensity: 0.5 });
        B(gold, 1.5, 0.1, 0.12, cx, f.y + 0.95, -1.3); B(ruby, 1.2, drop, 0.04, cx, f.y + 0.9 - drop / 2, -1.28); B(gold, 1.2, 0.12, 0.05, cx, f.y + 0.9 - drop, -1.26); B(gold, 0.18, drop * 0.55, 0.05, cx, f.y + 0.9 - drop * 0.45, -1.25); B(flame, 0.5, 0.5, 0.05, cx, f.y + 0.9 - drop * 0.3, -1.24, E(0, 0, Math.PI / 4));
      } else if (f.kind === 'moonslit') {
        const cx = f.x + 0.5, tall = f.tall || 4, moon = lit(0xa8c4ff, 1.5); B(lead, 1.1, tall + 0.3, 0.14, cx, f.y + tall / 2, -1.3); B(moon, 0.6, tall, 0.14, cx, f.y + tall / 2, -1.27); B(lead, 0.6, 0.08, 0.16, cx, f.y + tall * 0.55, -1.26);
      }
    }
  };
  draw.taken = base.taken;
  return draw;
}
