// Fails when a server-only sign-in value reaches the browser bundle. Run after the web build.
// ("refresh_token" alone is not a sign: the Firebase SDK uses that word for its own session.)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'apps/web/.next/static';
const FORBIDDEN = /client_secret|GOCSPX-|google-oauth-client-secret|cryptoKeys|private\/google/;

const files = readdirSync(dir, { recursive: true }).filter((f) => /\.(js|json|map)$/.test(f));
if (files.length === 0) throw new Error(`Nothing to check in ${dir}; build the web app first`);
const bad = files.filter((f) => FORBIDDEN.test(readFileSync(join(dir, f), 'utf8')));
if (bad.length) {
  console.error('Server-only values in the browser bundle:', bad);
  process.exit(1);
}
console.log(`Checked ${files.length} files: clean`);
