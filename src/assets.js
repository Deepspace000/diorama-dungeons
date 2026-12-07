// Loading helpers for the PNG files in assets/.
import * as THREE from 'three';

export const ASSETS = new URL('../assets/', import.meta.url).href;
export const PX = 16; // pixels of art per block, for stone and sprites alike

const loader = new THREE.TextureLoader();

// Chunky pixel texture: hard texels up close, repeats across blocks.
export function pixelTex(file, { srgb = true, repeat = true, mips = true } = {}) {
  const t = loader.load(ASSETS + file);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = mips;
  t.anisotropy = mips ? 4 : 1;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Soft texture for glows and light shafts.
export function softTex(file) {
  const t = loader.load(ASSETS + file);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export { rng } from './sim/rng.js';
