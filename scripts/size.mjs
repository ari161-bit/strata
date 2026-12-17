// Prints the raw and gzipped size of the shipped source.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const files = ['src/strata.js', 'src/fuzzy.js'];
const raw = files.map((f) => readFileSync(new URL(`../${f}`, import.meta.url)));
const total = Buffer.concat(raw);
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
for (let i = 0; i < files.length; i++) console.log(`${files[i].padEnd(16)} ${kb(raw[i].length).padStart(8)}  gzip ${kb(gzipSync(raw[i], { level: 9 }).length)}`);
console.log(`${'total'.padEnd(16)} ${kb(total.length).padStart(8)}  gzip ${kb(gzipSync(total, { level: 9 }).length)}`);
