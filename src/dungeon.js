// A dungeon window. For now it is the look test: one cave room, the hero idling with a lantern.
import * as THREE from 'three';
import { buildCave } from './cave.js';
import { loadSprite } from './sprite.js';
import { Lens } from './post.js';
import { Hud } from './hud.js';
import { softTex } from './assets.js';

window.addEventListener('error', (e) => console.error('page error:', e.message));
window.addEventListener('unhandledrejection', (e) => console.error('page error:', e.reason && (e.reason.stack || e.reason)));

const params = new URLSearchParams(location.search);
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rad = THREE.MathUtils.degToRad;

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.toneMapping = { aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping }[params.get('tone')] || THREE.NeutralToneMapping;
renderer.toneMappingExposure = Number(params.get('exposure') || 1.0);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020106);
const FOV = 24, PITCH = rad(16);
const camera = new THREE.PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, 3, 120);

const cave = buildCave();
scene.add(cave.group);
const lens = new Lens(renderer);
const hud = new Hud(document.getElementById('hud'));

// ── the hero and a slime ──
const blobTex = softTex('fx/blob.png');
function contactShadow(w, d) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.6 }));
  m.rotation.x = -Math.PI / 2;
  return m;
}
const hero = await loadSprite('hero', { glow: 3.2 });
hero.group.position.set(cave.spawn.x, cave.spawn.y, 0);
const heroShadow = contactShadow(1.2, 0.7);
scene.add(hero.group, heroShadow);

const slime = await loadSprite('slime', { glow: 1.0 });
slime.group.position.set(cave.slimeAt.x, cave.slimeAt.y, 0.15);
const slimeShadow = contactShadow(1.2, 0.6);
slimeShadow.position.set(cave.slimeAt.x, cave.slimeAt.y + 0.02, 0.15);
const slimeLight = new THREE.PointLight(0x2dffc8, 1.3, 4, 1.6);
slimeLight.position.set(cave.slimeAt.x, cave.slimeAt.y + 0.4, 0.6);
scene.add(slime.group, slimeShadow, slimeLight);

// The lantern is the one light that casts hard shadows; it travels with the hero's hand.
const LAMP = 22;
const lantern = new THREE.PointLight(0xffb46a, LAMP, 17, 1.5);
lantern.castShadow = true;
lantern.shadow.mapSize.set(1024, 1024);
lantern.shadow.bias = -0.004; lantern.shadow.normalBias = 0.03; lantern.shadow.radius = 4;
lantern.shadow.camera.near = 0.1; lantern.shadow.camera.far = 18;
const lanternHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('fx/halo.png'), color: 0xffb46a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.14 }));
lanternHalo.scale.setScalar(3.2);
scene.add(lantern, lanternHalo);

// ── a little life: stand a while, wander, stand again ──
const brain = { walking: false, wait: 3.2, target: cave.spawn.x };
function think(dt) {
  const p = hero.group.position;
  if (!brain.walking) {
    brain.wait -= dt;
    if (brain.wait <= 0) { brain.walking = true; brain.target = p.x < (cave.walk[0] + cave.walk[1]) / 2 ? cave.walk[1] : cave.walk[0]; }
    return;
  }
  const dx = brain.target - p.x, step = 0.9 * dt;
  hero.face(Math.sign(dx)); hero.play('walk');
  if (Math.abs(dx) <= step) { p.x = brain.target; brain.walking = false; brain.wait = 3 + Math.random() * 2.5; hero.play('idle'); if (dx < 0) hero.face(1); }
  else p.x += Math.sign(dx) * step;
}
if (params.get('pose') === 'walk') { brain.wait = 0; }

// ── camera: mouse wheel zooms between the whole cross-section and a close view of the hero ──
let zoom = clamp(Number(params.get('zoom') ?? 0.6), 0, 1), zoomTo = zoom;
const mouse = { x: 0, y: 0 };
window.addEventListener('wheel', (e) => { zoomTo = clamp(zoomTo - e.deltaY * 0.0012, 0, 1); }, { passive: true });
window.addEventListener('pointermove', (e) => { mouse.x = e.clientX / window.innerWidth * 2 - 1; mouse.y = e.clientY / window.innerHeight * 2 - 1; });

const focusPoint = new THREE.Vector3();
function placeCamera(t, dt) {
  zoom += (zoomTo - zoom) * Math.min(1, dt * 6);
  const wideH = Math.max(cave.size.h * 0.9, cave.size.w / camera.aspect), closeH = 5.0;
  const viewH = lerp(wideH, closeH, zoom), dist = viewH / (2 * Math.tan(rad(FOV / 2)));
  const p = hero.group.position;
  const tx = lerp(cave.centre.x, p.x + 0.7, zoom), ty = lerp(cave.centre.y + 0.6, p.y + 1.25, zoom);
  const swayX = Math.sin(t * 0.21) * 0.3 + mouse.x * 0.6, swayY = Math.sin(t * 0.17 + 1) * 0.14 - mouse.y * 0.35;
  camera.position.set(tx + swayX, ty + Math.sin(PITCH) * dist + swayY, Math.cos(PITCH) * dist);
  camera.lookAt(tx, ty, 0);
  camera.updateMatrixWorld();
  focusPoint.set(p.x, p.y + 0.8, 0).project(camera);
  return clamp(focusPoint.y * 0.5 + 0.5, 0.2, 0.8);
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  lens.setSize(); hud.resize(w, h);
}
window.addEventListener('resize', resize);
hud.draw({ level: 1, place: 'Glowcap Hollow', name: 'Adventurer', hp: 30, hpMax: 30, attack: 4, weapon: 'slash', defence: 1, xp: 0, xpNext: 20, gold: 0 });
resize();

const lampAt = new THREE.Vector3();
let last = performance.now(), t = Number(params.get('t') || 0);
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  think(dt);
  hero.update(dt); slime.update(dt);
  heroShadow.position.set(hero.group.position.x, hero.group.position.y + 0.02, 0);

  hero.group.updateMatrixWorld(true);
  hero.pixelToWorld(hero.meta.light[0], hero.meta.light[1], lampAt);
  const flicker = 1 + 0.05 * Math.sin(t * 11.3) + 0.035 * Math.sin(t * 17.7 + 1.3) + 0.03 * Math.sin(t * 5.1 + 0.4);
  lantern.position.set(lampAt.x, lampAt.y + 0.1, 0.55);
  lantern.intensity = LAMP * flicker;
  lanternHalo.position.set(lampAt.x, lampAt.y, 0.3); lanternHalo.material.opacity = 0.14 * flicker;

  const focusY = placeCamera(t, dt);
  cave.update(t, renderer.domElement.height, FOV);
  lens.render(scene, camera, focusY, lerp(0.3, 0.17, zoom));
  window.__frames = (window.__frames || 0) + 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
