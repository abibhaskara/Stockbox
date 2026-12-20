// Usage: node scripts/check-bundle-size.mjs <file> <maxGzipKB>
// Fails when the gzipped size of <file> exceeds the budget (e.g. sidebar < 250 KB, plan Step 6/14).
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const [file, max] = process.argv.slice(2);
if (!file || !max) {
  console.error('usage: check-bundle-size <file> <maxGzipKB>');
  process.exit(2);
}
const kb = gzipSync(readFileSync(file)).length / 1024;
const ok = kb <= Number(max);
console.warn(`${file}: ${kb.toFixed(1)} KB gzip (budget ${max} KB) ${ok ? 'OK' : 'TOO BIG'}`);
process.exit(ok ? 0 : 1);
