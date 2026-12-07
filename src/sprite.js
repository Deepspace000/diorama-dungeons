// Pixel-art characters: flat cut-outs that stand in the 3D scene and are lit by its lights.
import * as THREE from 'three';
import { ASSETS, pixelTex } from './assets.js';

// Stone only lights the side that faces a lamp. A flat cut-out would go black whenever a lamp
// is beside or behind it, so sprites take light from both sides, and very close lamps are
// softened so a held lantern does not bleach its owner white.
function litSpriteMaterial(map, glow, glowStrength) {
  const m = new THREE.MeshStandardMaterial({
    map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, metalness: 0,
    emissive: new THREE.Color(1, 1, 1), emissiveMap: glow, emissiveIntensity: glowStrength,
  });
  m.onBeforeCompile = (shader) => {
    const chunk = THREE.ShaderChunk.lights_physical_pars_fragment;
    const from = 'vec3 irradiance = dotNL * directLight.color;';
    if (!chunk.includes(from)) console.warn('sprite lighting patch did not apply');
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_pars_fragment>', chunk.replace(from, `
      dotNL = abs( dot( geometryNormal, directLight.direction ) ) * 0.7 + 0.3;
      vec3 irradiance = dotNL * directLight.color;
      irradiance /= ( 1.0 + 0.22 * max( irradiance.r, max( irradiance.g, irradiance.b ) ) );`));
  };
  return m;
}

export async function loadSprite(id, { glow = 2.5 } = {}) {
  const meta = await (await fetch(`${ASSETS}sprites/${id}.json`)).json();
  return new PixelSprite(meta, pixelTex(`sprites/${id}.png`, { repeat: false, mips: false }), pixelTex(`sprites/${id}_glow.png`, { repeat: false, mips: false }), glow);
}

export class PixelSprite {
  constructor(meta, tex, glowTex, glowStrength) {
    this.meta = meta; this.tex = tex; this.glowTex = glowTex;
    const u = 1 / meta.pxPerUnit, w = meta.frameW * u, h = meta.frameH * u;
    tex.repeat.set(1 / meta.count, 1); glowTex.repeat.set(1 / meta.count, 1);
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(w / 2 - meta.anchorX * u, meta.baseline * u - h / 2, 0);   // feet at the origin
    this.mesh = new THREE.Mesh(geo, litSpriteMaterial(tex, glowTex, glowStrength));
    this.mesh.castShadow = true;
    this.turn = new THREE.Group(); this.turn.add(this.mesh);    // spins like a card when changing direction
    this.group = new THREE.Group(); this.group.add(this.turn);
    this.facing = 1; this.anim = null; this.clock = 0;
    this.play(Object.keys(meta.anims)[0]);
  }
  play(name) { if (this.anim !== name) { this.anim = name; this.clock = 0; } }
  face(dir) { this.facing = dir; }
  update(dt) {
    const a = this.meta.anims[this.anim];
    this.clock += dt;
    const frame = a.frames[Math.floor(this.clock * a.fps) % a.frames.length];
    this.tex.offset.x = this.glowTex.offset.x = frame / this.meta.count;
    const want = this.facing > 0 ? 0 : Math.PI;
    this.turn.rotation.y += (want - this.turn.rotation.y) * Math.min(1, dt * 16);
  }
  // Where a pixel of the frame is in the world, e.g. the lantern.
  pixelToWorld(pxX, pxY, out = new THREE.Vector3()) {
    const u = 1 / this.meta.pxPerUnit;
    out.set((pxX + 0.5 - this.meta.anchorX) * u, (this.meta.baseline - pxY - 0.5) * u, 0);
    return this.mesh.localToWorld(out);
  }
}
