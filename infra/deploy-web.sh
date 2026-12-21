#!/usr/bin/env bash
# Builds the web app and puts it on Cloud Run for one environment.
# Usage: infra/deploy-web.sh dev [--build-only DIR]      (after: pnpm check)
#
# Not Firebase Hosting: it drops every cookie except `__session`, and sign-in needs two.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$HERE")"
# shellcheck source=projects.env
source "$HERE/projects.env"
[[ "${1:-}" == dev ]] || { echo "usage: $0 dev   (staging and prod: not set up yet)" >&2; exit 2; }
PROJECT="$PROJECT_DEV"
API="https://$REGION-$PROJECT.cloudfunctions.net/api"
ACCOUNT="web-runtime@$PROJECT.iam.gserviceaccount.com"
ONLY="${2:-}"

if [[ "$ONLY" == --build-only ]]; then
  STAGE="$3"
  mkdir -p "$STAGE"
else
  STAGE="$(mktemp -d)"
fi
cleanup() {
  # This build talks to the real project: never leave it where the browser tests would pick it up.
  rm -rf "$ROOT/apps/web/.next"
  [[ "$ONLY" == --build-only ]] || rm -rf "$STAGE"
}
trap cleanup EXIT

echo "[$1] build"
# Public ids of the Firebase web app, asked from Firebase itself.
CONFIG="$(node - "$PROJECT" <<'JS'
const { execFileSync } = require('node:child_process');
const project = process.argv[2];
const token = execFileSync('gcloud', ['auth', 'print-access-token'], { encoding: 'utf8' }).trim();
const headers = { Authorization: `Bearer ${token}`, 'x-goog-user-project': project };
const get = async (path) => {
  const url = `https://firebase.googleapis.com/v1beta1/${path}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
};
(async () => {
  const { apps = [] } = await get(`projects/${project}/webApps`);
  if (apps.length !== 1) throw new Error(`expected one web app in ${project}, found ${apps.length}`);
  const { apiKey, appId } = await get(`${apps[0].name}/config`);
  console.log(`${apiKey} ${appId}`);
})();
JS
)"
read -r API_KEY APP_ID <<<"$CONFIG"
rm -rf "$ROOT/apps/web/.next"
STOCKBOX_STANDALONE=1 STOCKBOX_ENV="$1" FUNCTIONS_API_URL="$API" \
  NEXT_PUBLIC_FIREBASE_PROJECT_ID="$PROJECT" NEXT_PUBLIC_FIREBASE_API_KEY="$API_KEY" \
  NEXT_PUBLIC_FIREBASE_APP_ID="$APP_ID" pnpm --dir "$ROOT/apps/web" build
APP="$STAGE/app"
cp -R "$ROOT/apps/web/.next/standalone" "$APP"
cp -R "$ROOT/apps/web/.next/static" "$APP/apps/web/.next/static"
[[ ! -d "$ROOT/apps/web/public" ]] || cp -R "$ROOT/apps/web/public" "$APP/apps/web/public"
find "$APP" -name '.env*' -delete
chmod -R a+rX "$APP" # pnpm keeps some files private to their owner; the server runs as `node`
# One archive: the upload drops symbolic links, and node_modules is made of them.
COPYFILE_DISABLE=1 tar czf "$STAGE/app.tgz" -C "$APP" .
rm -rf "$APP"
cat >"$STAGE/Dockerfile" <<'DOCKER'
FROM node:22-slim
ENV NODE_ENV=production HOSTNAME=0.0.0.0
WORKDIR /app
ADD app.tgz /app/
USER node
CMD ["node", "apps/web/server.js"]
DOCKER
[[ "$ONLY" != --build-only ]] || { echo "[$1] built in $STAGE"; exit 0; }

echo "[$1] deploy"
# An identity without any role: the web app itself reads nothing in the project.
gcloud iam service-accounts describe "$ACCOUNT" --project "$PROJECT" >/dev/null 2>&1 ||
  gcloud iam service-accounts create web-runtime --project "$PROJECT" --display-name "Web app"
gcloud run deploy web --project "$PROJECT" --region "$REGION" --source "$STAGE" \
  --service-account "$ACCOUNT" --allow-unauthenticated --memory 512Mi --cpu 1 \
  --min-instances 0 --max-instances 1 --quiet
NUMBER="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')"
echo "[$1] done: https://web-$NUMBER.$REGION.run.app"
