// A dungeon window: one adventurer's run, shown as it happens.
// The run itself is worked out by src/sim (no drawing); this file draws it and handles the player.
//
// In the game, a run belongs to the desktop app, which hands this window the run's record (level,
// adventurer, seed, start time, nudges). The window replays it from the start up to the present
// and then keeps pace with the clock, so it can be opened, closed and reopened at any point.
// Opened on its own (in a browser, or with ?solo=1) it plays a self-contained run instead.
import * as THREE from 'three';
import { getLevel } from './levels.js';
import { webDesk } from './webdesk.js';
import { DungeonRun, TICK } from './sim/run.js';
import { buildWorld } from './world.js';
import { loadSprites } from './sprite.js';
import { RunView } from './view.js';
import { Sparks } from './fx.js';
import { Lens } from './post.js';
import { Hud } from './hud.js';
import { sfx, setMuted, isMuted, playMusic } from './audio.js';

window.addEventListener('error', (e) => console.error('page error:', e.message));
window.addEventListener('unhandledrejection', (e) => console.error('page error:', e.reason && (e.reason.stack || e.reason)));

const params = new URLSearchParams(location.search);
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rad = THREE.MathUtils.degToRad;
const desk = params.has('solo') ? null : (window.desk || webDesk());        // the desktop app, or the browser's own copy of the game; null for a stand-alone test run

// ── the picture ──
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.toneMapping = { aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping }[params.get('tone')] || THREE.NeutralToneMapping;
renderer.toneMappingExposure = Number(params.get('exposure') || 1.0);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x020106);
const FOV = 24, PITCH = rad(16);
const camera = new THREE.PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, 3, 160);

// which run is this window for?
let game = desk ? await desk.state() : null;
let record = desk && params.has('run') ? (await desk.run(Number(params.get('run'))) || {}).rec || null : null;
const levelId = record ? record.levelId : Number(params.get('dungeon') || 1);
const level = getLevel(levelId);
await loadSprites(['hero', 'hero2', 'hero3', 'hero4', 'hero5', 'hero6', 'slime', 'slimelet', 'bat', 'spider', 'boss', 'beetle', 'sporeling', 'bossBeetle', 'bossBat', 'bossSpider', 'bossSpore',
  'chest', 'cocoon', 'spring', 'slash', 'glowcap', 'vein', 'fire']);
const lens = new Lens(renderer);
const hud = new Hud(document.getElementById('hud'));
const sparks = new Sparks(scene);
const view = new RunView(scene, sparks, hud);

// The scenery is built one floor at a time, and rebuilt when the adventurer goes down a ladder.
let world = buildWorld(level.floors[0], { seed: level.id * 100, daylight: true }), shownFloor = -1, needFloor = false, veil = 0;
scene.add(world.group);
function showFloor() {
  world.dispose();
  world = buildWorld(run.floor, { seed: level.id * 100 + run.floorIndex, daylight: run.floorIndex === 0 });
  scene.add(world.group);
  view.setFloor(world, run);
  shownFloor = run.floorIndex; needFloor = false; veil = 1;
  follow.set(run.floor.start.x + 0.5, world.size.h - 2, 0);
}
// Pass an event from the run on to the picture. A change of floor swaps the scenery first.
function show(e, quiet) {
  if (e.type === 'floor') { if (e.index !== shownFloor) { if (quiet) needFloor = true; else showFloor(); } return; }
  view.handle(e, run, quiet || needFloor);
  if (e.type === 'done') finishRun(e.result);
}

// ── saved progress when playing on its own ──
const blank = { name: '', level: 1, xp: 0, gold: 0, gems: 0, materials: {}, runs: 0, clears: {}, nudges: true };
let save = { ...blank };
if (!desk) { try { save = { ...blank, ...(JSON.parse(localStorage.getItem('diorama-save') || 'null') || {}) }; } catch { /* start fresh */ } }
const storeSave = () => { if (!desk && !params.has('nosave')) localStorage.setItem('diorama-save', JSON.stringify(save)); };
if (params.has('name')) save.name = params.get('name');

let run = null, mode = 'idle', acc = 0, step = 0, speed = Number(params.get('speed') || 1);
let nudges = desk ? game.settings.nudges !== false : save.nudges !== false;
if (params.has('mute') || (desk && game.settings.muted)) setMuted(true);
if (desk) desk.onChange((s) => { game = s; });

// camera state: mouse wheel zooms between the whole cross-section and a close view of the adventurer
let zoom = clamp(Number(params.get('zoom') ?? 0.05), 0, 1), zoomTo = zoom;

// ── starting a run ──
function begin(theRun) {
  run = theRun; acc = 0; step = 0; mode = 'run'; shownFloor = -1;
  view.begin(run); hud.startRun(); showFloor();
  if (!params.has('zoom')) { zoom = 0.05; zoomTo = 0.72; }
}
// In the game: follow the run the desktop app holds, catching up on whatever has already happened.
function attach(rec) {
  record = rec;
  begin(new DungeonRun(getLevel(rec.levelId), rec.hero, rec.seed, { nudges, repeat: rec.repeat }));
  run.drain();
  keepPace(true);
}
function keepPace(catchingUp) {
  const elapsed = (Date.now() - record.startedAt) / 1000;
  let guard = 0;
  while (!run.finished && (step + 1) * TICK <= elapsed && guard++ < 200000) {
    for (const n of record.nudges) if (n.step === step && !n.mine) run.nudge(n.kind);
    run.tick(); step++;
    const quiet = catchingUp && run.t < elapsed - 1.5;
    for (const e of run.drain()) show(e, quiet);
  }
  if (needFloor) showFloor();
  return clamp((elapsed - step * TICK) / TICK, 0, 1);
}
// On its own: a local run, with a few testing aids in the address.
function startSolo() {
  const seed = Number(params.get('seed') || 0) || (save.runs * 7919 + Math.floor(Math.random() * 100000) + 1);
  const hero = { name: save.name, level: save.level, xp: params.has('xp') ? Number(params.get('xp')) : save.xp, voice: params.get('voice'), look: Number(params.get('look') || 1) };
  begin(new DungeonRun(getLevel(levelId), hero, seed, { nudges, repeat: !!save.clears[levelId] || params.has('repeat'), weak: params.has('weak') }));
  run.drain();
  const skip = Number(params.get('ff') || 0);                     // jump ahead this many seconds
  for (let i = 0; i < skip / TICK && !run.finished; i++) {
    run.tick();
    if (params.get('nudge') === 'secret' && Math.abs(run.t - 24) < TICK / 2) run.nudge('secret');
    if (params.has('callback') && Math.abs(run.t - Number(params.get('callback'))) < TICK / 2) run.nudge('retreat');
    const quiet = run.t < skip - 1.5;
    for (const e of run.drain()) show(e, quiet);
  }
  if (needFloor) showFloor();
}
function nudge(kind) {
  if (!run || mode !== 'run') return false;
  const ok = run.nudge(kind);
  if (ok && desk) { record.nudges.push({ step, kind, mine: true }); desk.nudge(record.id, step, kind); }
  return ok;
}
function finishRun(result) {
  mode = 'report';
  let buttons;
  if (desk) {
    const firstEver = game.heroes.length <= 1 && Object.keys(game.clears).length === 0 && params.has('intro');
    buttons = firstEver ? [{ id: 'town', label: 'To the tavern' }] : [{ id: 'again', label: 'Send again' }, { id: 'town', label: 'Tavern' }, { id: 'close', label: 'Close' }];
  } else {
    save.gold += result.loot.gold; save.gems += result.loot.gems; save.level = result.hero.level; save.xp = result.hero.xp; save.runs++;
    for (const [k, v] of Object.entries(result.loot.materials)) save.materials[k] = (save.materials[k] || 0) + v;
    if (result.kind === 'won') { const best = save.clears[levelId]; if (!best || result.total > best.total) save.clears[levelId] = { letter: result.letter, total: result.total, time: Math.round(result.time) }; }
    storeSave();
    buttons = [{ id: 'again', label: result.kind === 'won' ? 'Run it again' : 'Try again' }];
  }
  hud.showReport(result, buttons);
  playMusic('report');
  if (result.kind === 'retreat') sfx('retreat');
}
async function again() {
  if (!desk) { startSolo(); return; }
  const out = await desk.send(record.heroId, record.levelId, 'here');
  if (out) attach(out.rec); else hud.say('Not just now.');
}

let aside = 0;
const mouse = { x: 0, y: 0 }, follow = new THREE.Vector3(level.floors[0].start.x + 0.5, level.floors[0].grid.h - 2, 0), focusPoint = new THREE.Vector3(), v3 = new THREE.Vector3();
function placeCamera(t, dt) {
  zoom += (zoomTo - zoom) * Math.min(1, dt * 2.2);
  const h = run ? run.hero : null;
  if (h) { follow.x += (h.x - follow.x) * Math.min(1, dt * 4); follow.y += (Math.min(h.y, world.size.h + 0.5) - follow.y) * Math.min(1, dt * 4); }
  const wideH = Math.max(world.size.h + 3, (world.size.w + 2) / camera.aspect), closeH = 5.2;
  const viewH = lerp(wideH, closeH, zoom), dist = viewH / (2 * Math.tan(rad(FOV / 2)));
  aside += ((mode === 'report' ? viewH * camera.aspect * 0.27 : 0) - aside) * Math.min(1, dt * 2);     // step aside so the report card does not cover the adventurer
  const tx = lerp(world.centre.x, follow.x + (h ? h.face * 0.5 : 0), zoom) + aside * zoom, ty = lerp(world.centre.y, follow.y + 1.2, zoom);
  const swayX = Math.sin(t * 0.21) * 0.3 + mouse.x * 0.6 + (Math.random() - 0.5) * view.shake, swayY = Math.sin(t * 0.17 + 1) * 0.14 - mouse.y * 0.35 + (Math.random() - 0.5) * view.shake;
  camera.position.set(tx + swayX, ty + Math.sin(PITCH) * dist + swayY, Math.cos(PITCH) * dist);
  camera.lookAt(tx, ty, 0);
  camera.updateMatrixWorld();
  focusPoint.set(follow.x, follow.y + 0.8, 0).project(camera);
  return clamp(focusPoint.y * 0.5 + 0.5, 0.2, 0.8);
}
const project = (x, y, z = 0) => { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * window.innerWidth, (-v3.y * 0.5 + 0.5) * window.innerHeight]; };

// ── the player's hands ──
// The cracked wall can be clicked to send the adventurer to look at it.
function overSecretWall(cx, cy) {
  if (!run || run.secret.state !== 'hidden' || !nudges || mode !== 'run') return false;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [wx, wy] of run.floor.secret.wall) for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const p = project(wx + ox, wy + oy, 1.5); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
  }
  return cx > x0 - 8 && cx < x1 + 8 && cy > y0 - 8 && cy < y1 + 8;
}
window.addEventListener('wheel', (e) => { zoomTo = clamp(zoomTo - e.deltaY * 0.0012, 0, 1); }, { passive: true });
window.addEventListener('pointermove', (e) => {
  mouse.x = e.clientX / window.innerWidth * 2 - 1; mouse.y = e.clientY / window.innerHeight * 2 - 1;
  document.body.style.cursor = hud.hover(e.clientX, e.clientY) || overSecretWall(e.clientX, e.clientY) ? 'pointer' : 'default';
});
window.addEventListener('pointerdown', (e) => {
  const hit = hud.click(e.clientX, e.clientY);
  if (hit) sfx('click');
  if (hit === 'again') again();
  else if (hit === 'town') desk.town(params.has('intro'));
  else if (hit === 'close') { if (window.desk) window.close(); else desk.town(); }
  else if (hit === 'retreat') nudge('retreat');
  else if (hit === 'nudges') { nudges = !nudges; if (run) run.allowNudges = nudges; if (desk) desk.setting('nudges', nudges); else { save.nudges = nudges; storeSave(); } }
  else if (hit === 'speed') speed = speed >= 4 ? 1 : speed * 2;
  else if (hit === 'mute') { setMuted(!isMuted()); if (desk) desk.setting('muted', isMuted()); }
  else if (!hit && overSecretWall(e.clientX, e.clientY) && nudge('secret')) { sfx('click'); sparks.burst(run.floor.secret.wall[0][0] + 0.5, run.floor.secret.wall[0][1] + 1, 1.6, [2.2, 2.0, 1.2], { count: 12, speed: 1.6, life: 0.6 }); }
});
window.addEventListener('keydown', async (e) => {
  if (mode === 'naming') {
    const name = hud.key(e); e.preventDefault();
    if (!name) return;
    sfx('click'); mode = 'idle';
    if (desk) attach((await desk.begin(name)).rec); else { save.name = name; storeSave(); startSolo(); }
    return;
  }
  if (e.key === 'm' || e.key === 'M') setMuted(!isMuted());
  if (!desk) { if (e.key === '1') speed = 1; if (e.key === '2') speed = 2; if (e.key === '3') speed = 4; }
});

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  lens.setSize(); hud.resize(w, h);
}
window.addEventListener('resize', resize);
resize();

// ── which way in? ──
if (record) attach(record);
else if (desk && game.heroes.length && game.heroes[0].runId) attach((await desk.run(game.heroes[0].runId)).rec);
else if (desk && !params.has('intro')) { hud.say('That adventurer is already home.'); setTimeout(() => window.close(), 2500); }
else if (!desk && save.name) startSolo();
else { mode = 'naming'; hud.askName(''); }

// ── every frame ──
let last = performance.now(), t = 0, talked = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  let alpha = 1;
  if (mode === 'run' && run) {
    if (view.freeze > 0 && (desk || speed === 1)) view.freeze -= dt;      // a held breath when a blow lands
    else if (desk) alpha = keepPace(false);
    else {
      acc += dt * speed;
      while (acc >= TICK && !run.finished) {
        run.tick(); acc -= TICK; step++;
        for (const e of run.drain()) show(e, false);
      }
      alpha = clamp(acc / TICK, 0, 1);
    }
  }
  if (run) view.frame(run, mode === 'run' ? alpha : 1, dt, t);
  // a glint on the cracked wall now and then, so a watchful player may think to click it
  if (mode === 'run' && nudges && run.secret.state === 'hidden' && Math.random() < dt * 1.4) {
    const wall = run.floor.secret.wall, [wx, wy] = wall[Math.floor(Math.random() * wall.length)];
    sparks.burst(wx + 0.5, wy + 0.5, 1.6, [2.4, 2.2, 1.4], { count: 1, speed: 0.3, up: 0.2, gravity: 0, life: 0.7, spread: 0.8 });
  }
  sparks.update(dt);
  const focusY = placeCamera(t, dt);
  world.update(t, renderer.domElement.height, FOV);
  lens.render(scene, camera, focusY, lerp(0.3, 0.17, zoom));

  veil = Math.max(0, veil - dt * 2.2);
  hud.draw(dt, { project, running: !!run && mode !== 'naming', hero: run && run.hero, mobs: run ? run.mobs : [], level, time: run ? run.t : 0, speed: desk ? null : speed, nudges, muted: isMuted(),
    floor: run ? run.floorIndex + 1 : 1, floors: level.floors.length, veil });
  if (hud.bubble && hud.bubble.typed > talked + 2) { talked = hud.bubble.typed; sfx('talk'); } else if (!hud.bubble || hud.bubble.typed < talked) talked = 0;
  if (hud.reportSound) { sfx(hud.reportSound); hud.reportSound = null; }
  window.__frames = (window.__frames || 0) + 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
