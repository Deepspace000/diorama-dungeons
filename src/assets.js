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

// Small repeatable random numbers, so a dungeon always builds the same way.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
