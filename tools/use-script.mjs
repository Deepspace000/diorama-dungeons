// Gives everybody the changes in a saved copy of the dialogue editor, by writing src/game/ownscript.js.
//   node tools/use-script.mjs "My dialogue.html"
import fs from 'node:fs';
import { readScript } from '../src/game/script.js';
import { letters } from './letters.mjs';
const got = readScript(fs.readFileSync(process.argv[2], 'utf8'), (ch) => letters.includes(ch));
if (!got) { console.log('There is no script in that file.'); process.exit(1); }
fs.writeFileSync(new URL('../src/game/ownscript.js', import.meta.url), '// Changes to the dialogue that everybody gets. Written by tools/use-script.mjs from a saved copy of the dialogue editor.\nexport default ' + JSON.stringify(got.script, null, 1) + ';\n');
console.log(`${got.script.adds.length} new, ${got.script.edits.length} changed or taken out, ${got.skipped} left out.`);
