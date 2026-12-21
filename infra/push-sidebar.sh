#!/usr/bin/env bash
# Builds the Google Sheets sidebar for one environment and uploads it to Apps Script.
# Usage: infra/push-sidebar.sh dev        First run: signs in to Google and creates the script.
#
# Before the first run, turn on the Apps Script API for the same Google account:
#   https://script.google.com/home/usersettings
set -euo pipefail
ENVIRONMENT="${1:-}"
[[ "$ENVIRONMENT" == dev ]] || { echo "usage: $0 dev   (staging and prod: not set up yet)" >&2; exit 2; }
cd "$(dirname "$0")/../apps/sidebar"
clasp() { pnpm exec clasp "$@"; }

[[ -f "$HOME/.clasprc.json" ]] || clasp login
if [[ ! -f .clasp.json ]]; then
  mkdir -p dist
  clasp create-script --title "Stockbox ($ENVIRONMENT)" --type standalone --rootDir dist
fi
# Build after creating: creating downloads an empty manifest into dist/.
STOCKBOX_ENV="$ENVIRONMENT" pnpm build
clasp push --force
SCRIPT_ID="$(node -p "JSON.parse(require('node:fs').readFileSync('.clasp.json', 'utf8')).scriptId")"
echo "Uploaded: https://script.google.com/home/projects/$SCRIPT_ID/edit"
