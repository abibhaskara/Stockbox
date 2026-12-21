// Deploys firestore.rules and the field indexes in firestore.indexes.json.
// Usage: node infra/deploy-firestore.mjs <project-id>   (uses the gcloud login)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const project = process.argv[2];
if (!project) throw new Error('usage: node infra/deploy-firestore.mjs <project-id>');
const token = execFileSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8' }).trim();
const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

async function call(method, url, body, { allow404 = false } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'x-goog-user-project': project,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  if (res.status === 404 && allow404) return undefined;
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status}\n${text}`);
  return JSON.parse(text);
}

const rulesApi = `https://firebaserules.googleapis.com/v1/projects/${project}`;
const { name: rulesetName } = await call('POST', `${rulesApi}/rulesets`, {
  source: { files: [{ name: 'firestore.rules', content: read('firestore.rules') }] },
});
const release = { name: `projects/${project}/releases/cloud.firestore`, rulesetName };
const updated = await call(
  'PATCH',
  `${rulesApi}/releases/cloud.firestore`,
  { release },
  { allow404: true },
);
if (!updated) await call('POST', `${rulesApi}/releases`, release);
console.log('Firestore rules live');

const { indexes, fieldOverrides } = JSON.parse(read('firestore.indexes.json'));
if (indexes.length) throw new Error('Composite indexes are not supported here yet: add them');
for (const { collectionGroup, fieldPath, indexes: wanted } of fieldOverrides) {
  const field = `projects/${project}/databases/(default)/collectionGroups/${collectionGroup}/fields/${fieldPath}`;
  await call('PATCH', `https://firestore.googleapis.com/v1/${field}?updateMask=indexConfig`, {
    name: field,
    indexConfig: {
      indexes: wanted.map(({ queryScope, ...value }) => ({
        queryScope,
        fields: [{ fieldPath, ...value }],
      })),
    },
  });
  console.log(`Index ${collectionGroup}.${fieldPath} requested (builds in the background)`);
}
