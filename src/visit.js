// A visit to a settled dungeon: the same cross-section as a run (src/dungeon.js), lit exactly as it is, with no hero and no
// monsters, and the little houses of the families who moved in (src/village.js), their people pottering about.
// Opened from the dungeon's card in the town (a frame like a run's), or on its own: visit.html?dungeon=3&houses=5
//   floor=<n> (counting from 0)   focus=<n> (which house to look at first)   zoom=<0..1>   houses=<n> shows that many houses, whoever lives there   mute=1
import * as THREE from 'three';
import { getLevel } from './levels.js';
import { webDesk } from './webdesk.js';
import { villagersOf, familyOf, VILLAGE } from './game/villagers.js';
import { popOf } from './game/state.js';
import { useWords } from './game/script.js';
import { progress, ready, painted } from './loading.js';
import { lookOf, applyLook } from './look.js';
import { buildWorld } from './world.js';
import { loadSprites, PixelSprite } from './sprite.js';
import { softTex } from './assets.js';
import { rng } from './sim/rng.js';
import { Sparks } from './fx.js';
import { Lens } from './post.js';
import { Governor } from './pace.js';
import { Hud, drawText, textWidth } from './hud.js';
import { sfx, setMuted } from './audio.js';
import { findSpots, villageFor, PER_FLOOR } from './village.js';

window.addEventListener('error', (e) => console.error('page error:', e.message));
window.addEventListener('unhandledrejection', (e) => console.error('page error:', e.reason && (e.reason.stack || e.reason)));

const params = new URLSearchParams(location.search);
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), rad = THREE.MathUtils.degToRad;
const parentDesk = (() => { try { return window.parent !== window ? window.parent.desk || null : null; } catch { return null; } })();
const desk = params.has('solo') ? null : (window.desk || parentDesk || webDesk());
const framed = (() => { try { return window.parent !== window && !!window.parent.__closeFrame; } catch { return false; } })();

const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.toneMapping = { aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping }[params.get('tone')] || THREE.NeutralToneMapping;
renderer.toneMappingExposure = Number(params.get('exposure') || 1.0);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020106);
const FOV = 24, PITCH = rad(16);
const camera = new THREE.PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, 3, 160);

let game = desk ? await desk.state() : null;
if (game) useWords(game.settings);
const levelId = Number(params.get('dungeon') || 1), level = getLevel(levelId);
const FOLK = ['folk_farmer', 'folk_miller', 'folk_nan', 'folk_post', 'folk_hermit', 'folk_painter', 'folk_orchard', 'folk_captain', 'folk_bees'];
const LOOKS = ['hero2', 'hero3', 'hero5', 'hero6', 'hero9', 'hero10', 'hero11', 'hero13', 'hero14', 'hero15'];
await loadSprites([...FOLK, ...LOOKS, 'goat1', 'goat3']);
const lens = new Lens(renderer), governor = new Governor(renderer, lens);
const hud = new Hud(document.getElementById('hud'), { bigger: 0.4 });
const sparks = new Sparks(scene);
if (params.has('mute') || (game && game.settings.muted)) setMuted(true);
const EXPOSURE = renderer.toneMappingExposure;
let look = lookOf(game ? game.settings : null);
applyLook(renderer, lens, EXPOSURE, look);

// ── who lives here ──
const counts = () => (params.has('houses') ? { houses: Number(params.get('houses')), people: 0, cap: 8, next: null } : game ? villagersOf(game, levelId, game.now || Date.now()) : { houses: 0, people: 0, cap: 8, next: null });
let live = counts();
const spotsByFloor = level.floors.map((f, i) => findSpots(f, levelId, i));
function allocate(houses) {                      // the first floors fill first; each takes PER_FLOOR houses
  const out = level.floors.map(() => 0); let left = houses;
  for (let f = 0; f < out.length && left > 0; f++) { out[f] = Math.min(PER_FLOOR, spotsByFloor[f].length, left); left -= out[f]; }
  return out;
}
const decorOfGame = () => (params.has('decor') ? Number(params.get('decor')) : game && game.decor ? Number(game.decor[levelId] || 0) : 0);
let decorN = clamp(decorOfGame(), 0, 7);
let plan = allocate(live.houses), floorNow = params.has('floor') ? clamp(Number(params.get('floor')), 0, level.floors.length - 1) : Math.max(0, plan.findIndex((n) => n > 0));
const busiestFloor = () => { let best = -1, f = 0; plan.forEach((n, i) => { if (n > best) { best = n; f = i; } }); return best > 0 ? f : -1; };
const dressed = () => params.has('houses') || !game || popOf(game, levelId, game.now || Date.now()).settled;      // flowers grow only while the dungeon is settled
const peopleOn = (f) => { let n = 0; for (let h = plan.slice(0, f).reduce((a, b) => a + b, 0), k = 0; k < plan[f]; k++) n += familyOf(levelId, h + k); return n; };

// ── the scenery, one floor at a time ──
let fitW = 0, world = null, village = null, folk = [], goat = null, floorBuilt = -1, builtWith = '';
const blob = softTex('fx/blob.png'), tmp = [0, 0, 0], pool = rng(levelId * 7 + 3);
const shadowOf = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, d * 0.8), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, opacity: 0.55 })); m.rotation.x = -Math.PI / 2; return m; };
const people = new THREE.Group(), SMALL = 0.72; scene.add(people);      // villagers are a little smaller than adventurers, so the houses are roomy

function showFloor(f) {
  if (world) world.dispose();
  for (const v of folk) { people.remove(v.sprite.group, v.shadow); } if (goat) people.remove(goat.sprite.group, goat.shadow);
  folk = []; goat = null;
  const first = plan.slice(0, f).reduce((a, b) => a + b, 0), here = plan[f] > 0 ? spotsByFloor[f] : [];
  world = buildWorld(Object.create(level.floors[f], { traps: { value: [] }, calm: { value: true } }), { seed: level.id * 100 + f, daylight: f === 0, theme: level.theme, village: villageFor(here, plan[f], levelId, f, level.theme, { floor: level.floors[f], N: decorN, busy: f === busiestFloor(), dress: dressed() }) });
  village = world.village && world.village.houses.length ? { info: world.village } : null;
  scene.add(world.group);
  floorNow = f; floorBuilt = f; builtWith = plan.join(',');
  if (village) village.info.houses.forEach((h, i) => {                         // the family of each house
    const sizeOf = familyOf(levelId, first + i);
    for (let k = 0; k < sizeOf; k++) {
      const id = k === 0 || pool() < 0.75 ? FOLK[Math.floor(pool() * FOLK.length)] : LOOKS[Math.floor(pool() * LOOKS.length)], sprite = new PixelSprite(id, { glow: 1.4 }), shadow = shadowOf(0.9, 0.5);
      const v = { sprite, shadow, home: h, x: h.x + (k - (sizeOf - 1) / 2) * 1.3 + (pool() - 0.5) * 0.4, y: h.y, z: 0.4 + (k % 3) * 0.2 + pool() * 0.1, state: 'wait', t: pool() * 4, tx: 0, speed: 0.38 + pool() * 0.2, walks: id.startsWith('hero') };
      v.x = clamp(v.x, h.a, h.b); sprite.group.scale.setScalar(SMALL); sprite.face(pool() < 0.5 ? -1 : 1, true); people.add(sprite.group, shadow); folk.push(v);
    }
  });
  relax();
  if (village && village.info.houses.length >= 2) {                                // and a goat, if the village is big enough to keep one
    const h = village.info.houses[0], sprite = new PixelSprite(levelId % 2 ? 'goat1' : 'goat3', { glow: 0 }), shadow = shadowOf(1.0, 0.5);
    goat = { sprite, shadow, home: h, x: clamp(h.doorX + 1.2, h.a, h.b), y: h.y, z: 0.6, state: 'wait', t: 2, tx: 0, speed: 0.5 };
    sprite.group.scale.setScalar(0.85); people.add(sprite.group, shadow);
  }
  // frame the busiest cluster of houses on this floor
  const hs = village ? village.info.houses : [], near = (a, c) => Math.abs(a.y - c.y) < 1.5 && Math.abs(a.x - c.x) <= 7;
  const lead = hs.length ? hs.map((h, i) => ({ h, i, n: hs.filter((o) => near(h, o)).length })).sort((p, q) => q.n - p.n || p.i - q.i)[Math.min(hs.length - 1, Number(params.get('focus') || 0))].h : null;
  const group = lead ? hs.filter((o) => near(lead, o)) : [], lo = group.length ? Math.min(...group.map((o) => o.x - o.w / 2)) : 0, hi = group.length ? Math.max(...group.map((o) => o.x + o.w / 2)) : 0;
  fitW = group.length ? hi - lo : 0;
  const fo = params.has("atx") ? { x: Number(params.get("atx")), y: Number(params.get("aty")), w: Number(params.get("atw") || 9) } : world.village && world.village.focus;      // atx, aty, atw: look at a place, for pictures
  if (!lead && fo) fitW = Math.min(fo.w, 9);
  const at = lead ? (lo + hi) / 2 : fo ? fo.x : world.centre.x, atY = lead ? lead.y + 1.3 : fo ? fo.y + 1.3 : world.centre.y;
  cam.x = at; cam.y = atY; cam.toX = at; cam.toY = atY;
}
const cam = { x: 0, y: 0, toX: 0, toY: 0 };
let zoom = clamp(Number(params.get('zoom') ?? 1), 0, 1), zoomTo = zoom;

// nobody stands shoulder to shoulder: push apart anyone closer than a body's width on the same floor
function relax() {
  const all = [...folk]; all.sort((p, q) => p.x - q.x);
  for (let it = 0; it < 30; it++) for (let i = 1; i < all.length; i++) { const p = all[i - 1], q = all[i], gap = q.x - p.x; if (p.y === q.y && gap < 1.5) { const m = (1.5 - gap) / 2; p.x = clamp(p.x - m, p.home.a, p.home.b); q.x = clamp(q.x + m, q.home.a, q.home.b); } }
}
const crowded = (v, x) => [...folk, ...(goat ? [goat] : [])].some((o) => o !== v && o.y === v.y && (Math.abs(o.x - x) < 1.5 || (o.state !== 'wait' && o.state !== 'in' && Math.abs(o.tx - x) < 1.5)));
// ── what people do: wander along the floor, stop to chat, go in at the door and come out a while later ──
function pace(v, dt, run) {
  const h = v.home;
  if (v.state === 'in') { v.t -= dt; if (v.t <= 0) { v.state = 'wait'; v.t = 1 + pool() * 3; if (v.sprite) { v.sprite.group.visible = true; v.shadow.visible = true; } } return; }
  if (v.state === 'wait') {
    v.t -= dt;
    if (v.t <= 0) {
      const r = pool();
      if (r < 0.2 && !v.isGoat && !crowded(v, h.doorX)) { v.tx = h.doorX; v.state = 'toDoor'; }
      else { let x = v.x; for (let k = 0; k < 8; k++) { x = clamp(h.x + (pool() - 0.5) * Math.min(h.b - h.a, 8) * 0.95, h.a, h.b); if (!crowded(v, x)) break; } v.tx = x; v.state = 'walk'; v.z = clamp(0.38 + pool() * 0.5, 0.38, 0.9); }
    }
    return;
  }
  const d = v.tx - v.x, step = v.speed * dt;
  if (Math.abs(d) <= step) {
    v.x = v.tx;
    if (v.state === 'toDoor') { v.state = 'in'; v.t = 4 + pool() * 7; v.sprite.group.visible = false; v.shadow.visible = false; }
    else { v.state = 'wait'; v.t = 2 + pool() * 6; }
  } else { v.x += Math.sign(d) * step; v.sprite.face(d); }
  void run;
}
function peopleFrame(dt, t) {
  const all = [...folk, ...(goat ? [goat] : [])];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {            // a gentle shove, so nobody stands on anyone
    const p = all[i], q = all[j]; if (p.y !== q.y || p.state === 'in' || q.state === 'in') continue;
    const gap = q.x - p.x, ad = Math.abs(gap); if (ad < 1.2) { const m = (1.2 - ad) * Math.min(1, dt * 1.5) * 0.5 * (gap >= 0 ? 1 : -1); p.x = clamp(p.x - m, p.home.a, p.home.b); q.x = clamp(q.x + m, q.home.a, q.home.b); }
  }
  for (const v of [...folk, ...(goat ? [goat] : [])]) {
    v.isGoat = v === goat; pace(v, dt);
    const moving = v.state === 'walk' || v.state === 'toDoor', spr = v.sprite;
    spr.play(v.isGoat ? (moving ? 'walk' : v.t > 2.5 ? 'graze' : 'idle') : moving && v.walks ? 'walk' : 'idle'); spr.update(dt);
    const bob = moving && !v.walks && !v.isGoat ? Math.abs(Math.sin(t * 7 + v.x * 3)) * 0.035 : 0;
    spr.group.position.set(v.x, v.y + bob, v.z); v.shadow.position.set(v.x, v.y + 0.03, v.z);
    spr.setLight(world.spriteLight(v.x, v.y + 0.7, tmp));
  }
}

// ── the picture, the camera, the hands ──
const mouse = { x: 0, y: 0 }, focusPoint = new THREE.Vector3(), v3 = new THREE.Vector3();
let aspect = 0, drag = null;
function placeCamera(t, dt) {
  zoom += (zoomTo - zoom) * Math.min(1, dt * 2.2);
  cam.x += (cam.toX - cam.x) * Math.min(1, dt * 4); cam.y += (cam.toY - cam.y) * Math.min(1, dt * 4);
  const wideH = Math.max(world.size.h + 3, (world.size.w + 2) / camera.aspect), closeH = clamp((fitW + 5) / camera.aspect, 5.2, 10), viewH = lerp(wideH, closeH, zoom), dist = viewH / (2 * Math.tan(rad(FOV / 2)));
  const tx = lerp(world.centre.x, cam.x, zoom), ty = lerp(world.centre.y, cam.y, zoom);
  const swayX = Math.sin(t * 0.21) * 0.3 + mouse.x * 0.6, swayY = Math.sin(t * 0.17 + 1) * 0.14 - mouse.y * 0.35;
  camera.position.set(tx + swayX, ty + Math.sin(PITCH) * dist + swayY, Math.cos(PITCH) * dist);
  camera.lookAt(tx, ty, 0); camera.updateMatrixWorld();
  focusPoint.set(tx, ty + 0.2, 0).project(camera);
  aspect = viewH;
  return clamp(focusPoint.y * 0.5 + 0.5, 0.2, 0.8);
}
const project = (x, y, z = 0) => { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * window.innerWidth, (-v3.y * 0.5 + 0.5) * window.innerHeight]; };
window.addEventListener('wheel', (e) => { zoomTo = clamp(zoomTo - e.deltaY * 0.0012, 0, 1); }, { passive: true });
window.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'touch') { mouse.x = e.clientX / window.innerWidth * 2 - 1; mouse.y = e.clientY / window.innerHeight * 2 - 1; }
  if (drag) { const per = aspect / window.innerHeight; cam.toX = clamp(drag.x - (e.clientX - drag.cx) * per, 0, world.size.w); cam.toY = clamp(drag.y + (e.clientY - drag.cy) * per, 0, world.size.h); cam.x = cam.toX; cam.y = cam.toY; return; }
  if (e.pointerType !== 'touch') document.body.style.cursor = hud.hover(e.clientX, e.clientY) ? 'pointer' : 'default';
});
function leave() { if (framed) window.parent.__closeFrame(window.frameElement); else if (window.desk) window.close(); else if (desk) desk.town(); }
window.addEventListener('pointerdown', (e) => {
  const hit = e.pointerType === 'touch' ? hud.tap(e.clientX, e.clientY) : hud.click(e.clientX, e.clientY);
  if (hit) sfx('click');
  if (hit === 'close') leave(); else if (hit && hit.startsWith('floor:')) showFloor(Number(hit.slice(6)));
  else if (!hit) drag = { cx: e.clientX, cy: e.clientY, x: cam.toX, y: cam.toY };
});
for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => { drag = null; });
window.addEventListener('keydown', (e) => {
  const pan = { ArrowLeft: [-1.2, 0], ArrowRight: [1.2, 0], ArrowUp: [0, 1.2], ArrowDown: [0, -1.2] }[e.key];
  if (pan) { cam.toX = clamp(cam.toX + pan[0], 0, world.size.w); cam.toY = clamp(cam.toY + pan[1], 0, world.size.h); }
  if (e.key === '+' || e.key === '=') zoomTo = clamp(zoomTo + 0.1, 0, 1); if (e.key === '-') zoomTo = clamp(zoomTo - 0.1, 0, 1);
  if (e.key === 'Escape') leave();
  if (/^[1-9]$/.test(e.key) && Number(e.key) <= level.floors.length) showFloor(Number(e.key) - 1);
});
function resize() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); lens.setSize(); hud.resize(w, h); }
window.addEventListener('resize', resize); resize();
if (desk) desk.onChange((s) => { game = s; useWords(s.settings); const dn = clamp(decorOfGame(), 0, 7); if (dn !== decorN) { decorN = dn; showFloor(clamp(floorNow, 0, level.floors.length - 1)); } if (!params.has('houses')) { const was = live.houses; live = counts(); if (live.houses !== was) { plan = allocate(live.houses); showFloor(clamp(floorNow, 0, level.floors.length - 1)); } } });
if (desk) desk.onChange((s) => { if (!hud.sliding) { const l = lookOf(s.settings); if (JSON.stringify(l) !== JSON.stringify(look)) { look = l; applyLook(renderer, lens, EXPOSURE, look); } } });

progress(90); await painted();
showFloor(floorNow);
window.__world = () => world; window.__village = () => village; window.__hud = hud; window.__floor = showFloor;      // testing aids

// ── what is written over it ──
const INK = '#3d2c22', SOFT = '#7a6a52';
function drawHud(dt) {
  hud.time += dt; const c = hud.ctx, W = hud.canvas.width, H = hud.canvas.height; c.clearRect(0, 0, W, H); hud.buttons = [];
  const title = level.name, houses = live.houses, folks = (() => { let n = 0; for (let h = 0; h < houses; h++) n += familyOf(levelId, h); return n; })();
  const lines = houses ? [`${houses} ${houses === 1 ? 'house' : 'houses'}, ${folks} ${folks === 1 ? 'person lives' : 'people live'} here.`, floorLine()].filter(Boolean) : [game && !params.has('houses') && !popOf(game, levelId, game.now || Date.now()).settled ? 'The monsters came back, and everyone has left.' : live.next != null ? `Nobody has moved in yet. The first family comes in about ${Math.max(1, Math.ceil(live.next))} minutes.` : 'Nobody lives here.'];
  const w = Math.max(textWidth(title, 2), ...lines.map((q) => textWidth(q))) + 22, h = 28 + 11 * lines.length + 8;
  hud.panel(8, 8, w, h); drawText(c, title, 18, 16, INK, 2, false); lines.forEach((q, i) => drawText(c, q, 18, 36 + i * 11, i ? SOFT : INK, 1, false));
  hud.button('close', 'Close', W - textWidth('Close') - 16, 8);
  if (level.floors.length > 1) {
    const labels = level.floors.map((_, i) => String(i + 1)), bw = labels.map((l) => textWidth(l) + 10), total = bw.reduce((a, b) => a + b + 3, -3);
    let x = Math.round((W - total) / 2); const y = H - 22; drawText(c, 'Floor', x - textWidth('Floor') - 8, y + 3, '#d6ccf2');
    labels.forEach((l, i) => { const mine = i === floorNow, homes = plan[i] > 0; x += hud.button(`floor:${i}`, l, x, y, mine ? { fill: 'rgba(90,60,20,0.92)', edge: '#ffcb52', color: '#fff2a8' } : homes ? { fill: 'rgba(60,40,20,0.85)', edge: '#c9a050', color: '#ffe9b0' } : undefined) + 3; });
  }
}
function floorLine() { const n = plan[floorNow]; return level.floors.length > 1 ? `Floor ${floorNow + 1} of ${level.floors.length}: ${n ? `${n} ${n === 1 ? 'house' : 'houses'}, ${peopleOn(floorNow)} people` : 'nobody here'}.` : ''; }

// ── every frame ──
let last = performance.now(), t = 0, smoke = 0;
function frame(now) {
  governor.frame((now - last) / 1000);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  peopleFrame(dt, t);
  smoke -= dt;
  if (smoke <= 0 && village) { smoke = 0.35; const k = village.info.chimneys[Math.floor(Math.random() * village.info.chimneys.length)]; if (k) sparks.burst(k.x, k.y, k.z, [0.16, 0.15, 0.18], { count: 1, speed: 0.12, up: 0.6, gravity: -0.3, life: 2.2, spread: 0.1, size: 1.1 }); }
  sparks.update(dt);
  const focusY = placeCamera(t, dt);
  world.update(t, renderer.domElement.height, FOV);
  lens.render(scene, camera, focusY, lerp(0.5, 0.4, zoom));
  drawHud(dt);
  window.__frames = (window.__frames || 0) + 1; if (window.__frames === 2) ready();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
void VILLAGE;
