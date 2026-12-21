#!/usr/bin/env bash
# Deploys Firestore rules, the members index and the `api` function to one environment.
# Usage: infra/deploy-backend.sh dev|staging|prod      (after: pnpm check)
#
# Uses the gcloud login. `firebase deploy` cannot install functions/package.json in the cloud,
# because it lists workspace packages; the bundle only needs the npm packages staged below.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$HERE")"
# shellcheck source=projects.env
source "$HERE/projects.env"
case "${1:-}" in
  dev) PROJECT="$PROJECT_DEV" ;;
  staging) PROJECT="$PROJECT_STAGING" ;;
  prod) PROJECT="$PROJECT_PROD" ;;
  *) echo "usage: $0 dev|staging|prod" >&2; exit 2 ;;
esac
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

echo "[$1] build"
pnpm --dir "$ROOT/functions" build >/dev/null
node - "$ROOT/functions" "$STAGE" <<'JS'
const { copyFileSync, readFileSync, writeFileSync } = require('node:fs');
const [, , functions, stage] = process.argv;
const pkg = JSON.parse(readFileSync(`${functions}/package.json`, 'utf8'));
// Exact versions: the cloud build must run what was tested here.
const dependencies = Object.fromEntries(
  Object.keys(pkg.dependencies).map((name) => [
    name,
    JSON.parse(readFileSync(`${functions}/node_modules/${name}/package.json`, 'utf8')).version,
  ]),
);
const out = { name: 'stockbox-api', private: true, type: 'module', main: 'index.js', dependencies };
writeFileSync(`${stage}/package.json`, JSON.stringify(out, null, 2));
copyFileSync(`${functions}/lib/index.js`, `${stage}/index.js`);
JS

echo "[$1] rules, index and api function"
node "$HERE/deploy-firestore.mjs" "$PROJECT" & p1=$!
gcloud functions deploy api --gen2 --project "$PROJECT" --region "$REGION" --runtime nodejs22 \
  --source "$STAGE" --entry-point api --trigger-http --allow-unauthenticated \
  --service-account "functions-runtime@$PROJECT.iam.gserviceaccount.com" \
  --memory 512Mi --max-instances 10 --set-env-vars "GCLOUD_PROJECT=$PROJECT" --quiet \
  --format='value(state,url)' & p2=$!
rc=0
for p in "$p1" "$p2"; do wait "$p" || rc=1; done
if [[ $rc != 0 ]]; then echo "[$1] deploy failed, see above" >&2; exit 1; fi
echo "[$1] done: https://$REGION-$PROJECT.cloudfunctions.net/api"
