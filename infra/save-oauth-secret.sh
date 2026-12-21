#!/usr/bin/env bash
# Asks for the OAuth client secret in a macOS dialog (hidden input) and stores it in Secret Manager.
# The secret is never printed, put on a command line, or written to a file.
# Usage: infra/save-oauth-secret.sh dev|staging|prod
set -euo pipefail
# shellcheck source=projects.env
source "$(cd "$(dirname "$0")" && pwd)/projects.env"
case "${1:-}" in
  dev) PROJECT="$PROJECT_DEV" ;;
  staging) PROJECT="$PROJECT_STAGING" ;;
  prod) PROJECT="$PROJECT_PROD" ;;
  *) echo "usage: $0 dev|staging|prod" >&2; exit 2 ;;
esac
INPUT="$(osascript -e "text returned of (display dialog \"Paste the client secret for $PROJECT (GOCSPX-...)\" default answer \"\" with hidden answer with title \"Stockbox\" giving up after 1800)")" \
  || { echo "Cancelled. Nothing saved." >&2; exit 1; }
SECRET="$(grep -oE 'GOCSPX-[A-Za-z0-9_-]+' <<<"$INPUT" | sort -u || true)"
if [[ ! "$SECRET" =~ ^GOCSPX-[A-Za-z0-9_-]{28}$ ]]; then
  echo "That is not exactly one client secret (GOCSPX- plus 28 characters). Nothing saved." >&2
  exit 1
fi
printf %s "$SECRET" | gcloud secrets versions add google-oauth-client-secret --data-file=- --project "$PROJECT"
pbcopy </dev/null
echo "Saved to $PROJECT, and clipboard cleared."
