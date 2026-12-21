// Copies the Apps Script server files next to the built sidebar HTML, so dist/ is the clasp root.
// STOCKBOX_ENV=dev|staging|prod picks the backend (default dev).
import { copyFileSync, readdirSync, writeFileSync } from 'node:fs';

const ENVIRONMENTS = {
  dev: { project: 'stockbox-umkm-dev', web: 'https://web-124938905898.asia-southeast2.run.app' },
  // staging and prod: added with their web address.
};
const environment = ENVIRONMENTS[process.env.STOCKBOX_ENV ?? 'dev'];
if (!environment) throw new Error(`Unknown STOCKBOX_ENV "${process.env.STOCKBOX_ENV}"`);

for (const file of readdirSync('server')) copyFileSync(`server/${file}`, `dist/${file}`);
writeFileSync(
  'dist/Config.js',
  `// Written by the build.
const API_URL = 'https://asia-southeast2-${environment.project}.cloudfunctions.net/api';
const WEB_URL = '${environment.web}';
`,
);
