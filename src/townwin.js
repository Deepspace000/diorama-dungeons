// The town window: the hub of the game. Shows the island, who is at home and who is out, and
// lets the player hire adventurers and send them into dungeons. The game itself is kept by the
// desktop app; this window only shows it and passes on what the player asks for.
import * as THREE from 'three';
import { buildTown, YAW } from './town.js';
import { buildTavernInside } from './tavern.js';
import { loadSprites, PixelSprite } from './sprite.js';
import { softTex } from './assets.js';
import { Sparks } from './fx.js';
import { Lens } from './post.js';
import { Hud, drawText, textWidth, wrapText } from './hud.js';
import { LEVELS, sizeFeel } from './levels.js';
import { VOICE_LINES } from './sim/barks.js';
import { sfx, setMuted, isMuted } from './audio.js';

window.addEventListener('error', (e) => console.error('page error:', e.message));
window.addEventListener('unhandledrejection', (e) => console.error('page error:', e.reason && (e.reason.stack || e.reason)));

const params = new URLSearchParams(location.search);
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), rad = THREE.MathUtils.degToRad;
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

// Opened in a plain browser there is no desktop app behind the window, so show a sample town.
const sample = {
  now: Date.now(), gold: 125, gems: 1, fame: 8, materials: { glowcap: 3 }, runs: [], away: [], watching: [],
  heroes: [{ id: 1, name: 'Wren', look: 1, voice: 'chatty', traits: ['Kind', 'Curious'], level: 1, xp: 18, runId: null, restUntil: 0, repeat: null }],
  clears: { 1: { best: { letter: 'A', total: 86 }, count: 1, lastTime: 69 } }, settings: { nudges: true, notify: false, muted: true }, hire: { cost: 80, beds: 2, ok: true, why: '' },
};
const nothing = async () => null;
const desk = window.desk || { state: async () => sample, onChange() {}, send: nothing, watch: nothing, hire: nothing, repeat: nothing, setting: nothing, awaySeen: nothing };

// ── the picture ──
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = Number(params.get('exposure') || 1.15);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0818);
const FOV = 20, PITCH = rad(36);
const camera = new THREE.PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, 5, 400);

await loadSprites(['hero', 'hero2', 'hero3', 'door', 'window', 'sign', 'fire', 'keeper']);
const town = buildTown();
const inside = buildTavernInside();
scene.add(town.group, inside.group);
let place = params.get('place') === 'inside' ? 'inside' : 'outside', fade = 0;      // which of the two you are looking at
const sitesNow = () => (place === 'inside' ? inside.sites : town.sites);
function go(where) { place = where; fade = 1; chosen = null; hover = null; pan.set(0, 0, 0); zoomTo = 1; sfx('thud'); }
const lens = new Lens(renderer, { flat: true });
const sparks = new Sparks(scene);
const blobTex = softTex('fx/blob.png');

let state = await desk.state();
if (state.settings.muted || params.has('mute')) setMuted(true);

let chosen = null, hover = null;

// ── adventurers standing about, leaving and coming home ──
const TAVERN_TALK = ['Good stew tonight.', 'My boots are finally dry.', 'Any work going?', 'Best fire for miles.', 'I could sleep for a week.', 'Who snores? Somebody snores.'];
const HOME_AGAIN = { won: ['Back in one piece.', 'That went well.', 'Told you I would be back.'], failed: ['Do not ask.', 'I need a bed. Now.'], retreat: ['Good call, pulling me out.', 'Another day, then.'] };
const actors = new Map();
const right = new THREE.Vector3(Math.cos(YAW), 0, -Math.sin(YAW));        // which way is "right" on screen, on the ground
function freeSpot(but) {
  const taken = [...actors.values()].filter((a) => a !== but && a.spot !== undefined).map((a) => a.spot);
  const open = town.spots.map((s, i) => i).filter((i) => !taken.includes(i));
  return open.length ? open[Math.floor(Math.random() * open.length)] : 0;
}
function makeActor(hero, arriving) {
  const sprite = new PixelSprite(['hero', 'hero', 'hero2', 'hero3'][hero.look] || 'hero', { glow: 3 });
  sprite.group.rotation.set(-0.3, YAW, 0, 'YXZ');                          // faces the camera, leaning back a little
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.5 }));
  shadow.rotation.x = -Math.PI / 2;
  const a = { id: hero.id, sprite, shadow, x: 0, z: 0, way: [], mode: 'home', spot: undefined, wait: 4 + Math.random() * 8, line: null, hidden: false };
  a.spot = freeSpot(a);
  if (hero.runId) { a.mode = 'away'; a.hidden = true; [a.x, a.z] = town.wayToCave[3]; }
  else if (arriving) { [a.x, a.z] = [16.5, 18.6]; a.way = [[16.5, 12.5], town.spots[a.spot]]; a.mode = 'walking'; }
  else [a.x, a.z] = town.spots[a.spot];
  scene.add(sprite.group, shadow); actors.set(hero.id, a);
  return a;
}
function say(a, text) { a.line = { text, lines: wrapText(text, 120), age: 0, hold: Math.max(2.4, 1.2 + text.length * 0.06) }; }
function sync(first) {
  for (const hero of state.heroes) {
    const a = actors.get(hero.id) || makeActor(hero, !first);
    if (hero.runId && (a.mode === 'home' || a.mode === 'walking')) {            // setting off
      a.mode = 'leaving'; a.way = town.wayToCave.map((p) => p.slice());
    } else if (!hero.runId && (a.mode === 'away' || a.mode === 'leaving')) {    // home again
      a.hidden = false; a.mode = 'walking'; [a.x, a.z] = town.wayToCave[3];
      a.spot = freeSpot(a); a.way = [...town.wayToCave.slice(0, 3).reverse().map((p) => p.slice()), town.spots[a.spot]];
      const pool = HOME_AGAIN[(hero.last && hero.last.kind) || 'won']; say(a, pool[Math.floor(Math.random() * pool.length)]);
    }
  }
}
function moveActors(dt) {
  for (const a of actors.values()) {
    const s = a.sprite;
    if (a.way.length) {
      const [tx, tz] = a.way[0], dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), step = 1.7 * dt;
      if (d <= step) { a.x = tx; a.z = tz; a.way.shift(); if (!a.way.length) { if (a.mode === 'leaving') { a.mode = 'away'; a.hidden = true; } else a.mode = 'home'; } }
      else { a.x += dx / d * step; a.z += dz / d * step; s.face(dx * right.x + dz * right.z >= 0 ? 1 : -1); }
      s.play('walk');
    } else {
      s.play('idle');
      if (a.mode === 'home') {                                               // now and then, wander or say something
        a.wait -= dt;
        if (a.wait <= 0) {
          a.wait = 7 + Math.random() * 10;
          if (Math.random() < 0.5) { a.spot = freeSpot(a); a.way = [town.spots[a.spot]]; a.mode = 'walking'; }
          else { const hero = state.heroes.find((h) => h.id === a.id), own = hero && VOICE_LINES[hero.voice] && VOICE_LINES[hero.voice].idle, pool = own && Math.random() < 0.6 ? own : TAVERN_TALK; say(a, pool[Math.floor(Math.random() * pool.length)]); }
        }
      }
    }
    // indoors you see whoever is at home, each at their usual place by the fire or a table
    const home = a.mode === 'home' || (a.mode === 'walking' && !a.hidden), [ix, iz] = inside.spots[a.spot % inside.spots.length];
    a.sx = place === 'inside' ? ix : a.x; a.sz = place === 'inside' ? iz : a.z; a.shown = place === 'inside' ? home : !a.hidden;
    if (place === 'inside' && home) s.play('idle');
    s.group.visible = a.shadow.visible = a.shown;
    s.group.position.set(a.sx, 0, a.sz); a.shadow.position.set(a.sx, 0.03, a.sz);
    s.update(dt);
    if (a.line) { a.line.age += dt; if (a.line.age > a.line.hold) a.line = null; }
  }
}

// ── camera: the wheel zooms, dragging slides the view ──
let zoom = Number(params.get('zoom') || 1), zoomTo = zoom, drag = null;
const pan = new THREE.Vector3(), v3 = new THREE.Vector3(), mouse = { x: 0, y: 0, cx: -1, cy: -1 };
function placeCamera(t) {
  zoom += (zoomTo - zoom) * 0.12;
  const indoors = place === 'inside', centre = indoors ? inside.centre : town.centre;
  const viewH = (indoors ? Math.max(10.5, 15.5 / camera.aspect) : Math.max(24, 37 / camera.aspect)) / zoom, dist = viewH / (2 * Math.tan(rad(FOV / 2)));
  const tx = centre.x + (indoors ? 0 : pan.x) + mouse.x * 0.4, tz = centre.z + (indoors ? 0 : pan.z) - mouse.y * 0.4;
  camera.position.set(tx + Math.sin(YAW) * Math.cos(PITCH) * dist, Math.sin(PITCH) * dist + Math.sin(t * 0.2) * 0.1, tz + Math.cos(YAW) * Math.cos(PITCH) * dist);
  camera.lookAt(tx, 0.6, tz); camera.updateMatrixWorld();
}
const project = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * window.innerWidth, (-v3.y * 0.5 + 0.5) * window.innerHeight]; };
function siteUnder(cx, cy) {
  let best = null, bd = Infinity;
  for (const s of sitesNow()) {
    const p = project(s.at.x, s.at.y, s.at.z), edge = project(s.at.x + right.x * s.reach, s.at.y, s.at.z + right.z * s.reach), r = Math.abs(edge[0] - p[0]);
    const d = Math.hypot(cx - p[0], (cy - p[1]) * 1.3);
    if (d < r && d < bd) { bd = d; best = s; }
  }
  return best;
}

// ── lettering over the picture ──
class TownHud extends Hud {
  tag(text, sx, sy, color = '#f4f0ff') { const w = textWidth(text); this.ctx.fillStyle = 'rgba(12,8,26,0.72)'; this.ctx.fillRect(sx - w / 2 - 4, sy - 3, w + 8, 13); drawText(this.ctx, text, Math.round(sx - w / 2), sy, color); }
  drawTown(dt, view) {
    const c = this.ctx, W = this.canvas.width, H = this.canvas.height, z = this.zoom, s = view.state, now = view.now;
    const at = (x, y, zz) => { const p = project(x, y, zz); return [Math.round(p[0] / z), Math.round(p[1] / z)]; };
    this.time += dt; c.clearRect(0, 0, W, H); this.buttons = [];

    // name tags on places: the two that matter always, the rest when pointed at or chosen
    for (const site of sitesNow()) {
      if (!(site.id === 'tavern' || site.id === 'cave' || site.id === 'board' || site.id === 'door' || site === view.hover || site === view.chosen)) continue;
      const [sx, sy] = at(site.at.x, site.at.y + (site.id === 'tavern' ? 4.2 : site.plot || place === 'inside' ? 1.4 : 2.2), site.at.z);
      this.tag(site.level ? `${site.name}  Lv ${site.level}` : site.name, sx, sy, site === view.chosen ? '#fff2a8' : site === view.hover ? '#ffffff' : '#cfc8e8');
    }
    // what people are saying
    for (const a of actors.values()) {
      if (!a.line || !a.shown) continue;
      const b = a.line, shown = Math.floor(b.age * 34); let left = shown;
      const bw = Math.max(...b.lines.map((l) => textWidth(l))) + 10, bh = b.lines.length * 10 + 7, [hx, hy] = at(a.sx, 2.1, a.sz);
      const bx = Math.max(3, Math.min(W - bw - 3, hx - Math.round(bw / 2))), by = Math.max(3, hy - bh - 5);
      c.fillStyle = '#17111f'; c.fillRect(bx - 1, by, bw + 2, bh); c.fillRect(bx, by - 1, bw, bh + 2);
      c.fillStyle = '#f6f0df'; c.fillRect(bx, by, bw, bh); c.fillRect(hx, by + bh, 3, 2);
      b.lines.forEach((line, i) => { drawText(c, line.slice(0, Math.max(0, left)), bx + 5, by + 5 + i * 10, '#2a2038', 1, false); left -= line.length + 1; });
    }

    // what you own
    drawText(c, `● ${s.gold}   ◆ ${s.gems}   ★ ${s.fame}`, 8, 8, '#ffcb52');
    const mats = Object.entries(s.materials).map(([k, v]) => `${v} ${k}`).join(', ');
    if (mats) drawText(c, mats, 8, 20, '#9fe8d8');

    // who you have
    let y = 38;
    drawText(c, `Adventurers  ${s.heroes.length}/${s.hire.beds}`, 8, y, '#cfc8e8'); y += 13;
    for (const h of s.heroes) {
      const runRec = s.runs.find((r) => r.id === h.runId), resting = h.restUntil > now;
      c.fillStyle = 'rgba(12,8,26,0.62)'; c.fillRect(6, y - 3, 172, 49);
      drawText(c, h.name, 10, y, '#ffffff'); drawText(c, h.voice, 10 + textWidth(h.name) + 7, y, '#8f88aa');
      this.levelGauge(10, y + 11, { level: h.level, xp: h.xp, xpFrom: xpFrom(h.level), xpNext: xpFrom(h.level + 1) }, 0);
      let status = 'At the tavern', color = '#9fe8d8';
      if (runRec) { const t = Math.max(0, (now - runRec.startedAt) / 1000); status = t > 0 ? `In ${LEVELS[runRec.levelId]().name}  ${clock(t)}` : 'Getting ready'; color = '#ffcb52'; }
      else if (resting) { status = `Resting  ${clock((h.restUntil - now) / 1000)}`; color = '#c98bff'; }
      drawText(c, status, 10, y + 23, color);
      let bx = 10;
      if (runRec) bx += this.button(`watch:${runRec.id}`, 'Watch', bx, y + 33) + 3;
      else if (!resting) bx += this.button(`send:${h.id}:1`, 'Send', bx, y + 33) + 3;
      if (s.clears[1]) this.button(`repeat:${h.id}`, h.repeat ? 'Repeat on' : 'Repeat off', bx, y + 33, h.repeat ? { fill: 'rgba(40,90,60,0.9)', edge: '#7fd857', color: '#eaffdc' } : undefined);
      y += 54;
    }

    // the card for whatever is chosen
    if (view.chosen) this.card(view.chosen, s, now, W, H);
    // news from while the game was closed
    if (s.away.length) {
      const w = 230, h = 44 + s.away.length * 22, x = Math.round((W - w) / 2), yy = Math.round((H - h) / 2) - 10;
      this.panel(x, yy, w, h);
      drawText(c, 'While you were away', x + Math.round((w - textWidth('While you were away')) / 2), yy + 10, '#3d2c22', 1, false);
      s.away.forEach((a, i) => {
        const trips = a.trips > 1 ? `${a.trips} trips` : 'one trip', best = a.best ? `, best grade ${a.best}` : '';
        drawText(c, `${a.heroName}: ${trips}${best}`, x + 12, yy + 26 + i * 22, '#3d2c22', 1, false);
        drawText(c, `+${a.gold} ●   +${a.fame} ★` + (a.levelUp ? `   now level ${a.level}!` : '') + (a.failed ? '   limped home' : ''), x + 12, yy + 36 + i * 22, '#7a5a3a', 1, false);
      });
      this.button('awayok', 'Good', x + Math.round((w - 32) / 2), yy + h - 17, { fill: '#3d2c22', edge: '#8a744e', color: '#f6f0df' });
    } else if (s.settings.notify === null && s.heroes.length && window.desk) {
      const w = 222, x = W - w - 8, yy = 26;
      this.panel(x, yy, w, 42);
      drawText(c, 'Tell you when adventurers come home?', x + 8, yy + 8, '#3d2c22', 1, false);
      const bw = this.button('notify:yes', 'Yes, notify me', x + 8, yy + 23, { fill: '#3d2c22', edge: '#8a744e', color: '#f6f0df' });
      this.button('notify:no', 'No', x + 14 + bw, yy + 23, { fill: '#3d2c22', edge: '#8a744e', color: '#f6f0df' });
    }
    this.button('mute', view.muted ? '♪ off' : '♪ on', W - 6 - textWidth(view.muted ? '♪ off' : '♪ on') - 8, 5);
    if (place === 'inside') this.button('outside', 'Step outside', Math.round((W - textWidth('Step outside') - 8) / 2), 5);
    if (fade > 0) { c.fillStyle = `rgba(4,2,10,${Math.min(1, fade)})`; c.fillRect(0, 0, W, H); }
  }
  card(site, s, now, W, H) {
    const c = this.ctx, w = 270, lines = [], buttons = [];
    if (site.id === 'cave') {
      const L = LEVELS[site.level](), cl = s.clears[site.level];
      lines.push(...wrapText(L.blurb, w - 20));
      lines.push(...wrapText(cl ? `Last trip took ${clock(cl.lastTime)}. Best grade ${cl.best ? cl.best.letter : '-'}. Cleared ${cl.count} time${cl.count === 1 ? '' : 's'}; going back pays and teaches less.` : sizeFeel(L.par), w - 20));
      for (const h of s.heroes) if (!h.runId && !(h.restUntil > now)) buttons.push([`send:${h.id}:${site.level}`, `Send ${h.name}`]);
      if (!buttons.length) lines.push('Nobody is free to go.');
    } else if (site.id === 'board' || site.id === 'keeper') {
      lines.push(...wrapText(site.id === 'board' ? 'Notes from adventurers looking for work, pinned three deep.' : '"A bed, a bowl and a fair share. That is the deal for anyone you take on."', w - 20));
      if (s.hire.ok) buttons.push(['hire', `Hire an adventurer  ${s.hire.cost} ●`]); else lines.push(...wrapText(s.hire.why, w - 20));
    } else if (site.id === 'beds') {
      lines.push(...wrapText(`Two beds, so room for two adventurers. ${s.heroes.length} taken. A bigger inn would sleep more.`, w - 20));
    } else if (site.id === 'boarded') lines.push(...wrapText('Nailed shut, and for good reason. Whatever is down there is beyond your adventurers for now.', w - 20));
    else if (site.id === 'road') lines.push(...wrapText('The road leads out to more caves fit for a beginner. It is not open yet.', w - 20));
    else lines.push(...wrapText(`An empty plot, staked out for a ${site.name.toLowerCase()}. Nothing can be built yet.`, w - 20));
    const h = 26 + lines.length * 10 + (buttons.length ? 20 : 4), x = Math.round((W - w) / 2), y = H - h - 10;
    this.panel(x, y, w, h);
    drawText(c, site.level ? `${site.name}   Level ${site.level}` : site.name, x + 10, y + 8, '#3d2c22', 1, false);
    lines.forEach((l, i) => drawText(c, l, x + 10, y + 22 + i * 10, '#7a5a3a', 1, false));
    let bx = x + 10;
    for (const [id, label] of buttons) bx += this.button(id, label, bx, y + h - 19, { fill: '#3d2c22', edge: '#8a744e', color: '#f6f0df' }) + 5;
  }
}
const hud = new TownHud(document.getElementById('hud'));
const xpFrom = (level) => { let t = 0; for (let l = 1; l < level; l++) t += Math.round(500 * Math.pow(1.6, Math.min(l, 8) - 1) / 10) * 10; return t; };

// ── the player's hands ──
window.addEventListener('wheel', (e) => { zoomTo = clamp(zoomTo - e.deltaY * 0.001, 0.8, 2.6); }, { passive: true });
window.addEventListener('pointermove', (e) => {
  mouse.x = e.clientX / window.innerWidth * 2 - 1; mouse.y = e.clientY / window.innerHeight * 2 - 1; mouse.cx = e.clientX; mouse.cy = e.clientY;
  if (drag) {
    const k = (Math.max(24, 37 / camera.aspect) / zoom) / window.innerHeight, dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k / Math.sin(PITCH);
    pan.x = clamp(drag.px - dx * right.x - dy * Math.sin(YAW), -12, 12); pan.z = clamp(drag.pz - dx * right.z - dy * Math.cos(YAW), -10, 10);
    if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) drag.moved = true;
  }
  const overButton = hud.hover(e.clientX, e.clientY);
  hover = overButton ? null : siteUnder(e.clientX, e.clientY);
  document.body.style.cursor = overButton || hover ? 'pointer' : drag ? 'grabbing' : 'default';
});
window.addEventListener('pointerdown', async (e) => {
  const hit = hud.click(e.clientX, e.clientY);
  if (!hit) { drag = { x: e.clientX, y: e.clientY, px: pan.x, pz: pan.z, moved: false }; return; }
  sfx('click');
  const [what, a, b] = hit.split(':');
  if (what === 'send') { await desk.send(Number(a), Number(b), true); chosen = null; }
  else if (what === 'watch') desk.watch(Number(a));
  else if (what === 'hire') { const h = await desk.hire(); if (h) sfx('chime'); }
  else if (what === 'repeat') { const h = state.heroes.find((q) => q.id === Number(a)); desk.repeat(Number(a), h.repeat ? null : 1); }
  else if (what === 'awayok') desk.awaySeen();
  else if (what === 'notify') desk.setting('notify', a === 'yes');
  else if (what === 'mute') { setMuted(!isMuted()); desk.setting('muted', isMuted()); }
  else if (what === 'outside') go('outside');
});
window.addEventListener('pointerup', (e) => {
  if (drag && !drag.moved) {
    const s = siteUnder(e.clientX, e.clientY);
    if (s && s.id === 'tavern') go('inside'); else if (s && s.id === 'door') go('outside');       // through the door, either way
    else { chosen = s === chosen ? null : s; if (s) sfx('click'); }
  }
  drag = null;
});
window.addEventListener('keydown', (e) => { if (e.key === 'm' || e.key === 'M') setMuted(!isMuted()); if (e.key === 'Escape') chosen = null; });

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); lens.setSize(); hud.resize(w, h);
}
window.addEventListener('resize', resize);
resize();
if (params.has('choose')) chosen = sitesNow().find((s) => s.id === params.get('choose')) || null;       // testing aid

desk.onChange((s) => { state = s; sync(false); });
sync(true);

let last = performance.now(), t = 0, smoke = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  moveActors(dt);
  smoke -= dt;
  if (smoke <= 0) { smoke = 0.22; sparks.burst(town.chimney.x, town.chimney.y, town.chimney.z, [0.42, 0.4, 0.5], { count: 1, speed: 0.25, up: 1.0, gravity: -0.35, life: 3.2, spread: 0.2, size: 3 }); }
  sparks.update(dt);
  placeCamera(t);
  town.update(t, dt, renderer.domElement.height, FOV); inside.update(t, dt);
  fade = Math.max(0, fade - dt * 2.5);
  lens.render(scene, camera, place === 'inside' ? 0.5 : 0.52, place === 'inside' ? 0.24 : 0.2);
  hud.drawTown(dt, { state, now: Date.now(), chosen, hover, muted: isMuted() });
  window.__frames = (window.__frames || 0) + 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
