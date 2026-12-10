// Prints every page of the Guide (src/guide.js) as plain text, to read it through or to check it:
//   node tools/guide-text.mjs            all of it
//   node tools/guide-text.mjs --check    only complaints: an empty topic, a missing figure ("undefined", "NaN"), a line that
//                                        does not end properly, a thing without a picture
import { TOPICS } from '../src/guide.js';
const check = process.argv.includes('--check'); let bad = 0;
const wrong = (s) => /undefined|NaN|null|\[object/.test(s);
for (const T of TOPICS) {
  const list = T.build(); if (!check) console.log(`\n== ${T.name} ==`);
  if (!list.length || !T.colour || !T.icon) { bad++; console.log(`${T.name}: empty, or no colour or icon`); }
  for (const e of list) {
    if (e.g) { if (!check) console.log(`[drawing: ${e.g}]`); continue; }
    if (e.gal) {
      for (const q of e.gal) if (!q.n || !q.p || wrong(q.n + q.c + q.p)) { bad++; console.log(`${T.name}: BAD gallery entry: ${JSON.stringify(q)}`); }
      if (!check) console.log('  ' + e.gal.map((q) => q.n + (q.c ? ` (${q.c})` : '')).join(', '));
      continue;
    }
    const text = e.h || e.t || `${e.n}${e.c ? `  [${e.c}]` : ''}: ${e.d}`;
    if (wrong(text + (e.p || '')) || (e.t && !/[.?!]$/.test(e.t)) || (e.d && !/[.?!]$/.test(e.d)) || /\.\./.test(text) || /  \S/.test(e.t || e.d || '') || (e.n && !e.p)) { bad++; console.log(`${T.name}: BAD: ${text}`); }
    if (!check) console.log(e.h ? `\n-- ${e.h} --` : e.t ? e.t : `* ${e.n}${e.c ? `  [${e.c}]` : ''}  <${e.p}>\n    ${e.d}`);
  }
}
if (check) console.log(bad ? `${bad} guide line(s) are wrong` : 'the guide reads cleanly');
process.exit(bad ? 1 : 0);
