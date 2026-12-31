// Level 1 plays exactly as it always has: the same seed gives the same game, word for word and dollar for dollar.
// If a change to level 1 is meant, look at what moved (test/record.mjs prints a whole game), then write the file again:
//   node --experimental-strip-types test/record.mjs . 600 test/golden.json
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { digest, parts, record } from './record.mjs';
const was = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url), 'utf8')), P = await parts(fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, ''));
const moved = was.map((d, n) => digest(record(P, n)) === d ? -1 : n).filter(n => n >= 0);
assert.deepEqual(moved, [], `these games of level 1 are not what they were: ${moved.join(', ')}`);
console.log(`${was.length} whole games of level 1, unchanged`);
