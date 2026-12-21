// Deploys infra/site to Firebase Hosting (home page + privacy policy for the OAuth consent screen).
// Usage: node infra/deploy-site.mjs <project-id>
// Uses the gcloud login, because the Firebase CLI may be logged in as another account.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const project = process.argv[2];
if (!project) throw new Error('usage: node infra/deploy-site.mjs <project-id>');
const token = execFileSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8' }).trim();
const dir = new URL('./site/', import.meta.url);
const headers = { Authorization: `Bearer ${token}`, 'x-goog-user-project': project };

async function call(method, url, body, type = 'application/json') {
  const res = await fetch(url, {
    method,
    headers: { ...headers, 'Content-Type': type },
    body: Buffer.isBuffer(body) ? body : body && JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status}\n${text}`);
  return text ? JSON.parse(text) : {};
}

const api = 'https://firebasehosting.googleapis.com/v1beta1';
const blobs = new Map();
const files = {};
for (const name of readdirSync(dir)) {
  if (name.startsWith('.')) continue;
  const gz = gzipSync(readFileSync(new URL(name, dir)));
  const hash = createHash('sha256').update(gz).digest('hex');
  blobs.set(hash, gz);
  files[`/${name}`] = hash;
}

const version = await call('POST', `${api}/sites/${project}/versions`, {
  config: { cleanUrls: true },
});
const { uploadRequiredHashes = [], uploadUrl } = await call(
  'POST',
  `${api}/${version.name}:populateFiles`,
  { files },
);
await Promise.all(
  uploadRequiredHashes.map((h) =>
    call('POST', `${uploadUrl}/${h}`, blobs.get(h), 'application/octet-stream'),
  ),
);
await call('PATCH', `${api}/${version.name}?update_mask=status`, { status: 'FINALIZED' });
await call('POST', `${api}/sites/${project}/releases?versionName=${version.name}`);
console.log(`Deployed ${Object.keys(files).length} files to https://${project}.web.app`);
