// Shows a run: puts a sprite on every creature the simulation knows about, and turns the
// simulation's events into sparks, sounds, numbers and speech.
import * as THREE from 'three';
import { PixelSprite } from './sprite.js';
import { softTex, PX } from './assets.js';
import { sfx, playMusic } from './audio.js';

const SPARK = {            // spark colours; values above 1 glow
  slime: [0.3, 1.7, 1.2], slimelet: [0.3, 1.7, 1.2], bat: [1.1, 0.5, 1.7], spider: [0.9, 0.3, 0.45], boss: [0.4, 1.7, 1.7],
  white: [2.2, 2.0, 1.6], gold: [2.4, 1.7, 0.4], dust: [0.5, 0.48, 0.56], stone: [0.42, 0.4, 0.5], heal: [0.5, 2.2, 2.0], web: [1.5, 1.5, 1.7], moth: [2.4, 2.2, 1.0],
};
const LAMP = 22;

export class RunView {
  constructor(scene, world, level, sparks, hud, heroSprite = 'hero') {
    this.scene = scene; this.world = world; this.level = level; this.sparks = sparks; this.hud = hud;
    this.root = new THREE.Group(); scene.add(this.root);
    this.mobs = new Map(); this.shake = 0; this.freeze = 0; this.tmp = [0, 0, 0]; this.lampAt = new THREE.Vector3();
    this.blobTex = softTex('fx/blob.png');

    this.heroId = heroSprite; this.hero = new PixelSprite(heroSprite, { glow: 3.2 });
    this.heroShadow = this.shadow(1.2, 0.7);
    this.slash = new PixelSprite('slash', { lit: false, glow: 1.6 }); this.slash.group.visible = false;
    this.lantern = new THREE.PointLight(0xffb46a, LAMP, 17, 1.5);
    this.lantern.castShadow = true; this.lantern.shadow.mapSize.set(1024, 1024);
    this.lantern.shadow.bias = -0.004; this.lantern.shadow.normalBias = 0.03; this.lantern.shadow.radius = 4;
    this.lantern.shadow.camera.near = 0.1; this.lantern.shadow.camera.far = 18;
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex('fx/halo.png'), color: 0xffb46a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.14 }));
    this.halo.scale.setScalar(3.2);
    this.root.add(this.hero.group, this.heroShadow, this.slash.group, this.lantern, this.halo);

    // things that stay put
    const T = level.treasure, S = level.secret.chest, C = level.cocoon, F = level.fountain;
    this.chest = this.prop('chest', T.x, T.y, -0.35, -1); this.secretChest = this.prop('chest', S.x, S.y, -0.35, 1);
    this.cocoon = this.prop('cocoon', C.x, Math.ceil(C.y), -0.3, 1); this.spring = this.prop('spring', F.x, F.y, -0.55, 1);
  }
  shadow(w, d) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: this.blobTex, transparent: true, depthWrite: false, opacity: 0.6 }));
    m.rotation.x = -Math.PI / 2; return m;
  }
  prop(id, x, y, z, facing) {
    const s = new PixelSprite(id, { glow: 2.2 });
    s.group.position.set(x, y, z); s.face(facing, true); s.setLight(this.world.spriteLight(x, y + 0.4, this.tmp));
    this.root.add(s.group); return s;
  }

  // ── a fresh run ──
  begin(run) {
    for (const v of this.mobs.values()) this.dropMob(v);
    const look = ['hero', 'hero', 'hero2', 'hero3'][run.hero.look] || 'hero';      // each adventurer has their own colours
    if (look !== this.heroId) { this.root.remove(this.hero.group); this.heroId = look; this.hero = new PixelSprite(look, { glow: 3.2 }); this.root.add(this.hero.group); }
    this.mobs.clear(); this.shake = 0; this.freeze = 0; this.attackT = 0; this.bashT = 0;
    this.hero.mesh.rotation.z = 0; this.hero.face(1, true); this.hero.play('climb');
    this.chest.play('shut'); this.secretChest.play('shut'); this.cocoon.play('full');
    this.world.secretWall.visible = true;
    for (const m of run.mobs) this.addMob(m);
    playMusic('cave');
  }
  addMob(m) {
    if (this.mobs.has(m.id)) return;
    const sprite = new PixelSprite(m.kind, { glow: m.kind === 'boss' ? 1.6 : m.kind === 'bat' || m.kind === 'spider' ? 3 : 1.0 });
    const v = { sprite, kind: m.kind, shadow: null, thread: null };
    if (m.span) { v.shadow = this.shadow(m.r * 2.6, m.r * 1.3); this.root.add(v.shadow); }
    if (m.kind === 'spider') {
      v.thread = new THREE.Mesh(new THREE.BoxGeometry(1 / PX, 1, 1 / PX), new THREE.MeshBasicMaterial({ color: 0x8a86a0 }));
      v.thread.visible = false; this.root.add(v.thread);
    }
    sprite.group.position.set(m.x, m.y, m.kind === 'boss' ? -0.25 : 0.1 + (m.id % 5) * 0.03);
    this.root.add(sprite.group); this.mobs.set(m.id, v);
  }
  dropMob(v) { this.root.remove(v.sprite.group); if (v.shadow) this.root.remove(v.shadow); if (v.thread) this.root.remove(v.thread); }

  // ── every frame: put everything where the simulation says it is ──
  frame(run, alpha, dt, t) {
    const h = run.hero, mix = (a, b) => a + (b - a) * alpha, hero = this.hero;
    const hx = mix(h.px, h.x), hy = mix(h.py, h.y);
    hero.group.position.set(hx, hy, 0);
    this.attackT = Math.max(0, this.attackT - dt);
    let anim = { walk: 'walk', climb: 'climb', fall: 'fall', guard: 'guard', idle: 'idle', cheer: 'cheer', retreat: 'walk', down: 'hurt', loot: 'work', reach: 'work', drink: 'work', attack: 'attack', bash: 'attack' }[h.state] || 'idle';
    if (h.state === 'bash') {                              // hammering at the cracked wall
      this.bashT -= dt;
      if (this.bashT <= 0) { this.bashT = 0.36; hero.play('attack', true); sfx('thud'); this.sparks.burst(hx - 0.8, hy + 0.9, 0.6, SPARK.stone, { count: 6, speed: 2 }); }
    } else if (this.attackT > 0) anim = 'attack';
    else if (h.hurt > 0.08 && h.state !== 'attack') anim = 'hurt';
    if (anim !== 'attack' || hero.anim !== 'attack') hero.play(anim);
    hero.face(h.state === 'climb' ? 1 : h.state === 'retreat' ? -h.face : h.face, h.state === 'climb');
    hero.mesh.rotation.z += ((h.state === 'down' ? -Math.PI / 2 : 0) - hero.mesh.rotation.z) * Math.min(1, dt * 8);
    hero.flash = h.hurt > 0.14 ? 0.8 : 0;
    hero.update(dt);
    hero.setLight(this.world.spriteLight(hx, hy + 0.8, this.tmp));
    this.heroShadow.position.set(hx, (h.falling || h.dodge ? h.y - 0.3 : hy) + 0.02, 0);
    this.heroShadow.visible = h.state !== 'climb' && !h.falling;

    hero.group.updateMatrixWorld(true);
    const lp = hero.lightPixel(); hero.pixelToWorld(lp[0], lp[1], this.lampAt);
    const flicker = 1 + 0.05 * Math.sin(t * 11.3) + 0.035 * Math.sin(t * 17.7 + 1.3) + 0.03 * Math.sin(t * 5.1 + 0.4);
    this.lantern.position.set(this.lampAt.x, this.lampAt.y + 0.1, 0.55);
    this.lantern.intensity = LAMP * flicker * (h.state === 'down' ? 0.35 : 1);
    this.halo.position.set(this.lampAt.x, this.lampAt.y, 0.3); this.halo.material.opacity = 0.14 * flicker;

    if (this.slash.group.visible) { this.slash.update(dt); if (this.slash.ended) this.slash.group.visible = false; }

    for (const m of run.mobs) {
      const v = this.mobs.get(m.id); if (!v) continue;
      const s = v.sprite, mx = mix(m.px, m.x), my = mix(m.py, m.y), hop = m.hop ? Math.sin(Math.PI * m.hop) * (m.kind === 'boss' ? 0.3 : 0.32) : 0;
      s.group.position.x = mx; s.group.position.y = my + hop;
      if (m.kind === 'bat') s.play(m.state === 'sleep' ? 'hang' : 'fly');
      else if (m.kind === 'boss') s.play(m.state === 'windup' ? 'windup' : m.state === 'leap' ? 'leap' : m.state === 'recover' ? 'slam' : 'idle');
      else if (m.kind === 'spider') s.play('idle');
      else s.play(m.hop ? 'hop' : 'idle');
      s.face(m.kind === 'bat' && m.state === 'sleep' ? 1 : m.face);
      s.flash = m.flash > 0 ? 0.85 : 0;
      s.update(dt);
      s.setLight(this.world.spriteLight(mx, my + 0.4, this.tmp));
      if (v.shadow) { v.shadow.position.set(mx, m.ground + 0.02, s.group.position.z); const k = 1 - Math.min(0.6, (my + hop - m.ground) * 0.3); v.shadow.scale.set(k, k, 1); }
      if (v.thread) {
        v.thread.visible = m.state !== 'lurk';
        const len = Math.max(0.05, m.homeY + 0.2 - my);
        v.thread.scale.y = len; v.thread.position.set(mx, my + len / 2, s.group.position.z - 0.02);
      }
    }
    this.chest.update(dt); this.secretChest.update(dt); this.cocoon.update(dt); this.spring.update(dt);
    if (Math.random() < dt * 5) this.sparks.burst(this.level.fountain.x, this.level.fountain.y + 0.75, -0.5, SPARK.heal, { count: 1, speed: 0.3, up: 0.9, gravity: -0.5, life: 0.9, spread: 0.5 });
    this.shake = Math.max(0, this.shake - dt * 3.2); this.freeze = Math.max(0, this.freeze - dt);
  }

  // ── something happened ──  quiet: catching up, so change what is shown but make no fuss
  handle(e, run, quiet = false) {
    const h = run.hero, hud = this.hud, sp = this.sparks, home = () => ({ x: h.x, y: h.y + 0.9, z: 0.1 });
    switch (e.type) {
      case 'spawn': { const m = run.mobs.find((q) => q.id === e.id); if (m) this.addMob(m); break; }
      case 'die': { const v = this.mobs.get(e.id); if (v) { this.dropMob(v); this.mobs.delete(e.id); } break; }
      case 'crumble': this.world.secretWall.visible = false; break;
      case 'chest': (e.which === 'secret' ? this.secretChest : this.chest).play('open'); break;
      case 'freed': this.cocoon.play('empty'); break;
    }
    if (quiet) return;
    switch (e.type) {
      case 'say': hud.say(e.text); break;
      case 'swing': {
        this.attackT = 0.36; this.hero.play('attack', true); sfx('swing');
        this.slash.group.position.set(e.x + e.face * 0.35, e.y + 0.72, 0.25); this.slash.face(e.face, true); this.slash.play('sweep', true); this.slash.group.visible = true;
        break;
      }
      case 'hit': {
        sp.burst(e.x, e.y, 0.3, SPARK.white, { count: e.crit ? 14 : 7, speed: 3.2, life: 0.35 });
        sp.burst(e.x, e.y, 0.3, SPARK[e.kind] || SPARK.white, { count: 6, speed: 2.4 });
        hud.float(e.dmg + (e.weak ? '!' : ''), e.x, e.y + 0.3, e.crit ? '#ff9a3a' : e.weak ? '#ffe36a' : e.resist ? '#9aa0b8' : '#ffffff', e.crit);
        sfx(e.crit ? 'crit' : e.weak ? 'weak' : 'hit'); this.freeze = e.crit ? 0.07 : 0.035; this.shake = Math.max(this.shake, e.crit ? 0.14 : 0.05);
        break;
      }
      case 'miss': sp.burst(e.x, e.y, 0.3, SPARK.dust, { count: 3, speed: 1.2, life: 0.3 }); break;
      case 'die': {
        const big = e.kind === 'boss';
        sp.burst(e.x, e.y, 0.3, SPARK[e.kind], { count: big ? 70 : e.kind === 'slimelet' ? 10 : 20, speed: big ? 6 : 3.4, life: big ? 1.1 : 0.7, spread: big ? 1.6 : 0.4, size: big ? 2 : 1 });
        sp.burst(e.x, e.y, 0.3, SPARK.gold, { count: Math.min(14, e.gold * 2), speed: 3, up: 3.5, life: 2, home });
        hud.float(`+${e.gold} ●`, e.x, e.y + 0.7, '#ffcb52'); hud.float(`+${Math.round(e.xp * 10) / 10} xp`, e.x, e.y + 1.15, '#92e56c');
        sfx(big ? 'crumble' : e.kind === 'bat' ? 'squeak' : 'pop'); setTimeout(() => sfx('coin'), 380);
        if (big) { this.shake = 0.5; playMusic('cave'); }
        break;
      }
      case 'hurt': hud.float(`-${e.dmg}`, e.x, e.y + 0.5, '#ff5a6e'); sp.burst(e.x, e.y - 0.3, 0.3, [2.0, 0.4, 0.4], { count: 6, speed: 2.4 }); sfx('hurt'); this.shake = Math.max(this.shake, 0.12); break;
      case 'lunge': sfx('squish'); break;
      case 'swoop': sfx('squeak'); break;
      case 'step': sfx('step'); break;
      case 'land': sp.burst(e.x, e.y + 0.05, 0.4, SPARK.dust, { count: 6 + e.fall * 3, speed: 1.6, up: 0.8, life: 0.5 }); sfx('land'); if (e.fall >= 3) this.shake = Math.max(this.shake, 0.16); break;
      case 'wake': sfx({ bat: 'squeak', spider: 'hiss', boss: 'roar' }[e.kind] || 'squish'); if (e.kind === 'boss') { playMusic('boss'); this.shake = 0.2; } break;
      case 'web': sp.burst(e.x, e.y, 0.3, SPARK.web, { count: 16, speed: 1.6, up: 0.4, life: 0.8 }); sfx('web'); break;
      case 'windup': sfx('windup'); break;
      case 'slam': sp.burst(e.x, e.y + 0.05, 0.4, SPARK.dust, { count: 26, speed: 4, up: 1.2, life: 0.6, spread: 1.6 }); sfx('slam'); this.shake = 0.42; break;
      case 'bossSplit': sp.burst(e.x, e.y + 0.8, 0.3, SPARK.boss, { count: 24, speed: 4 }); sfx('pop'); break;
      case 'heal': sp.burst(e.x, e.y + 0.8, 0.3, SPARK.heal, { count: 22, speed: 1.4, up: 2.2, gravity: -1, life: 1.1, spread: 0.7 }); hud.float(`+${e.amount} ♥`, e.x, e.y + 1.6, '#7dffb0'); sfx('heal'); break;
      case 'levelUp': {                                    // rare, so make a show of it
        sp.burst(e.x, e.y + 0.9, 0.3, SPARK.gold, { count: 40, speed: 3.4, up: 2.6, gravity: 2, life: 1.0 });
        const shells = [[2.6, 0.5, 1.4], [0.4, 2.4, 1.9], [2.6, 1.9, 0.4], [1.3, 0.7, 2.8], [0.5, 1.5, 2.8], [2.6, 0.9, 0.5], [0.6, 2.6, 0.9]];
        sp.onBang = () => sfx('bang');
        shells.forEach((c, i) => setTimeout(() => { sp.firework(h.x, h.y, 0.4, c); sfx('whistle'); }, i * 330));
        hud.banner(`LEVEL ${e.level}!`); sfx('levelup'); this.shake = 0.2;
        break;
      }
      case 'crumble': {
        for (const [cx, cy] of e.cells) sp.burst(cx + 0.5, cy + 0.5, 0.5, SPARK.stone, { count: 26, speed: 3.4, up: 1.4, life: 0.9, spread: 0.9, size: 2 });
        sfx('crumble'); this.shake = 0.36; break;
      }
      case 'chest': {
        sp.burst(e.x, e.y + 0.6, 0.2, SPARK.gold, { count: e.which === 'secret' ? 22 : 40, speed: 3.6, up: 5, life: 2.4, home });
        hud.float(`+${e.gold} ●` + (e.gems ? `  +${e.gems} ◆` : ''), e.x, e.y + 1.2, '#ffcb52', true); sfx('chest');
        break;
      }
      case 'freed': sp.burst(e.x, e.y, -0.2, SPARK.moth, { count: 10, speed: 0.8, up: 1.8, gravity: -1.5, life: 2.2, spread: 0.3 }); sfx('chime'); break;
      case 'warn': hud.warn(); sfx('warn'); break;
    }
  }
}
