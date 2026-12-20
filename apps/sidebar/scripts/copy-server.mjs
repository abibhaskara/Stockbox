// Copies the Apps Script server files next to the built sidebar HTML, so dist/ is the clasp root.
import { copyFileSync, readdirSync } from 'node:fs';

for (const file of readdirSync('server')) copyFileSync(`server/${file}`, `dist/${file}`);
