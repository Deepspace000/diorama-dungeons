// Prints every page of the Guide (src/guide.js) as plain text, to read it through or to check it:
//   node tools/guide-text.mjs            all of it
//   node tools/guide-text.mjs --check    only complaints: an empty topic, a missing figure ("undefined", "NaN"), a line that does not end properly
import { TOPICS } from '../src/guide.js';
const check = process.argv.includes('--check'); let bad = 0;
for (const T of TOPICS) {
  const list = T.build(); if (!check) console.log(`\n== ${T.name} ==`);
  if (!list.length) { bad++; console.log(`${T.name}: empty`); }
  for (const e of list) {
    const text = e.h || e.t || `${e.n}${e.c ? `  [${e.c}]` : ''}: ${e.d}`;
    if (/undefined|NaN|null|\[object/.test(text) || (e.t && !/[.?!]$/.test(e.t)) || (e.d && !/[.?!]$/.test(e.d)) || /\.\./.test(text) || /  \S/.test(e.t || e.d || '')) { bad++; console.log(`${T.name}: BAD: ${text}`); }
    if (!check) console.log(e.h ? `\n-- ${e.h} --` : e.t ? e.t : `* ${e.n}${e.c ? `  [${e.c}]` : ''}\n    ${e.d}`);
  }
}
if (check) console.log(bad ? `${bad} guide line(s) are wrong` : 'the guide reads cleanly');
process.exit(bad ? 1 : 0);
