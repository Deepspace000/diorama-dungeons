import { getLevel } from '../../src/levels.js';
const L = getLevel(12), f = L.floors[Number(process.argv[2] || 4)], g = f.grid;
console.log(g.w, g.h, 'feats', [...new Set(f.feats.map((x) => x.kind))].join(','), 'decor', [...new Set(f.decor.map((x) => x.kind))].join(','));
for (let y = g.h - 1; y >= 0; y--) { let s = ''; for (let x = 0; x < g.w; x++) s += g.get(x, y); console.log(String(y).padStart(3), s); }
