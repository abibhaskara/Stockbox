#!/usr/bin/env bash
# Stockbox cloud provisioning (Step 5.5). Idempotent: re-running is a no-op.
#
# Usage:
#   BILLING_ACCOUNT=XXXXXX-XXXXXX-XXXXXX infra/provision.sh dev [staging prod]
#   infra/provision.sh --check dev        # read-only: report what exists
#
# Needs: gcloud logged in as the billing owner (`gcloud auth login`), curl.
# Project ids come from infra/projects.env. Console-only steps (OAuth consent
# screen, OAuth client, test account) are in docs/env.md.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=projects.env
source "$HERE/projects.env"

CHECK_ONLY=0
if [[ "${1:-}" == "--check" ]]; then CHECK_ONLY=1; shift; fi
[[ $# -gt 0 ]] || { echo "usage: $0 [--check] dev|staging|prod ..." >&2; exit 2; }

APIS=(
  firebase.googleapis.com
  firebasehosting.googleapis.com
  firebaserules.googleapis.com
  identitytoolkit.googleapis.com
  firestore.googleapis.com
  sheets.googleapis.com
  drive.googleapis.com
  picker.googleapis.com
  script.googleapis.com
  aiplatform.googleapis.com
  cloudfunctions.googleapis.com
  run.googleapis.com
  cloudbuild.googleapis.com
  artifactregistry.googleapis.com
  eventarc.googleapis.com
  pubsub.googleapis.com
  cloudtasks.googleapis.com
  cloudscheduler.googleapis.com
  secretmanager.googleapis.com
  cloudkms.googleapis.com
  iamcredentials.googleapis.com
)
KMS_KEYS=(refresh-tokens drafts merchant-keys)
# Placeholders only: values are added by hand (docs/env.md → Rotating secrets).
SECRETS=(
  google-oauth-client-secret
  meta-app-secret
  meta-access-token
  wa-gateway-token
  midtrans-server-key
)
RUNTIME_SA_NAME=functions-runtime

log() { printf '  %s\n' "$*"; }
step() { printf '\n[%s] %s\n' "$ENV" "$*"; }
run() { if [[ $CHECK_ONLY == 1 ]]; then log "would run: $*" >&2; else "$@"; fi; }

# New projects and service accounts take a while to propagate through IAM.
retry() {
  local i
  for i in 1 2 3 4 5 6 7 8; do
    if "$@"; then return 0; fi
    sleep 8
  done
  echo "failed after 8 attempts: $*" >&2
  return 1
}

# bind <role> <member> <gcloud group> <resource> [flags]
# Reads the policy first, so a re-run changes nothing.
bind() {
  local role="$1" member="$2" group="$3"; shift 3
  local found
  # shellcheck disable=SC2086
  found="$(gcloud $group get-iam-policy "$@" --flatten='bindings[].members' \
    --filter="bindings.role=$role AND bindings.members=$member" --format='value(bindings.role)' 2>/dev/null || true)"
  if [[ -n "$found" ]]; then return 0; fi
  if [[ $CHECK_ONLY == 1 ]]; then log "would bind $role on $group $1"; return 0; fi
  local extra=()
  if [[ "$group" == projects ]]; then extra=(--condition=None); fi
  # shellcheck disable=SC2086
  retry gcloud $group add-iam-policy-binding "$@" --member "$member" --role "$role" ${extra[@]+"${extra[@]}"} --quiet >/dev/null
  log "bound $role on $1"
}

# Wait for background jobs; fail if any failed.
wait_all() {
  local pid rc=0
  for pid in "$@"; do wait "$pid" || rc=1; done
  if [[ $rc != 0 ]]; then echo "[$ENV] a step failed, see above" >&2; exit 1; fi
}

project_id_for() {
  case "$1" in
    dev) echo "$PROJECT_DEV" ;;
    staging) echo "$PROJECT_STAGING" ;;
    prod) echo "$PROJECT_PROD" ;;
    *) echo "unknown env: $1" >&2; exit 2 ;;
  esac
}

ensure_project() {
  step "project $PROJECT"
  if gcloud projects describe "$PROJECT" --format='value(projectId)' >/dev/null 2>&1; then
    log "exists"
  else
    run gcloud projects create "$PROJECT" --name="Stockbox ${ENV}" --labels=app=stockbox,env="$ENV"
  fi
  local linked
  linked="$(gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)' 2>/dev/null || echo False)"
  if [[ "$linked" == "True" ]]; then
    log "billing linked"
  else
    [[ -n "${BILLING_ACCOUNT:-}" || $CHECK_ONLY == 1 ]] || { echo "BILLING_ACCOUNT is not set" >&2; exit 2; }
    run gcloud billing projects link "$PROJECT" --billing-account="${BILLING_ACCOUNT:-?}"
  fi
}

ensure_apis() {
  step "APIs"
  local enabled missing=()
  enabled="$(gcloud services list --enabled --project "$PROJECT" --format='value(config.name)' 2>/dev/null || true)"
  for api in "${APIS[@]}"; do
    grep -qx "$api" <<<"$enabled" || missing+=("$api")
  done
  if [[ ${#missing[@]} -eq 0 ]]; then log "all ${#APIS[@]} enabled"; else run gcloud services enable "${missing[@]}" --project "$PROJECT"; fi
}

firebase_api() { # method path [body] -> prints body, then the status code on the last line
  curl -sS -m 30 -X "$1" -w '\n%{http_code}' -H "Authorization: Bearer $(gcloud auth print-access-token)" \
    -H "x-goog-user-project: $PROJECT" -H 'Content-Type: application/json' ${3:+-d "$3"} \
    "https://firebase.googleapis.com/v1beta1/$2"
}

ensure_firebase() {
  step "Firebase"
  local res status i
  for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
    res="$(firebase_api GET "projects/$PROJECT")"; status="${res##*$'\n'}"
    if [[ "$status" != 403 || $CHECK_ONLY == 1 ]]; then break; fi
    sleep 8 # access to a new project takes about a minute to propagate
  done
  if [[ "$status" == 200 ]]; then log "Firebase added"; return 0; fi
  if [[ $CHECK_ONLY == 1 ]]; then log "would add Firebase (GET returned $status)"; return 0; fi
  if [[ "$status" != 404 ]]; then echo "$res" >&2; return 1; fi
  res="$(firebase_api POST "projects/$PROJECT:addFirebase" '{}')"
  if [[ "${res##*$'\n'}" != 200 ]]; then
    echo "$res" >&2
    echo "  403 here usually means this account has not accepted the Firebase terms yet:" >&2
    echo "  add Firebase to $PROJECT once at https://console.firebase.google.com, then re-run." >&2
    return 1
  fi
  for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
    res="$(firebase_api GET "projects/$PROJECT")"
    if [[ "${res##*$'\n'}" == 200 ]]; then log "Firebase added"; return 0; fi
    sleep 5
  done
  echo "addFirebase accepted but not finished; re-run" >&2
  return 1
}

# Turns on Firebase Authentication. No provider is enabled: people sign in with custom tokens only.
ensure_auth() {
  step "Firebase Authentication"
  local base="https://identitytoolkit.googleapis.com" headers status
  headers=(-H "Authorization: Bearer $(gcloud auth print-access-token)" -H "x-goog-user-project: $PROJECT")
  status="$(curl -sS -m 30 -o /dev/null -w '%{http_code}' "${headers[@]}" "$base/admin/v2/projects/$PROJECT/config")"
  if [[ "$status" == 200 ]]; then log "on"; return 0; fi
  if [[ $CHECK_ONLY == 1 ]]; then log "would turn on (GET returned $status)"; return 0; fi
  curl -sS -m 30 --fail-with-body -X POST "${headers[@]}" -H 'Content-Type: application/json' -d '{}' \
    "$base/v2/projects/$PROJECT/identityPlatform:initializeAuth" >/dev/null
  log "turned on"
}

ensure_firestore() {
  step "Firestore ($REGION)"
  if gcloud firestore databases describe --database='(default)' --project "$PROJECT" >/dev/null 2>&1; then
    log "exists"
  else
    run retry gcloud firestore databases create --database='(default)' --location="$REGION" \
      --type=firestore-native --delete-protection --project "$PROJECT"
  fi
}

ensure_kms() {
  step "KMS keyring $KMS_KEYRING ($REGION)"
  if gcloud kms keyrings describe "$KMS_KEYRING" --location "$REGION" --project "$PROJECT" >/dev/null 2>&1; then
    log "keyring exists"
  else
    run retry gcloud kms keyrings create "$KMS_KEYRING" --location "$REGION" --project "$PROJECT"
  fi
  for key in "${KMS_KEYS[@]}"; do
    if gcloud kms keys describe "$key" --keyring "$KMS_KEYRING" --location "$REGION" --project "$PROJECT" >/dev/null 2>&1; then
      log "key $key exists"
    else
      run retry gcloud kms keys create "$key" --keyring "$KMS_KEYRING" --location "$REGION" --purpose encryption \
        --rotation-period 90d --next-rotation-time "$(date -u -v+90d +%Y-%m-%dT00:00:00Z 2>/dev/null || date -u -d '+90 days' +%Y-%m-%dT00:00:00Z)" \
        --project "$PROJECT"
    fi
  done
}

ensure_runtime_sa() {
  step "service account $RUNTIME_SA_NAME"
  local sa="$RUNTIME_SA_NAME@$PROJECT.iam.gserviceaccount.com"
  if gcloud iam service-accounts describe "$sa" --project "$PROJECT" >/dev/null 2>&1; then
    log "exists"
  else
    run gcloud iam service-accounts create "$RUNTIME_SA_NAME" --display-name "Cloud Functions runtime" --project "$PROJECT"
  fi
  local member="serviceAccount:$sa" role key pids=()
  # One policy per project: bind these one after another to avoid write conflicts.
  for role in roles/datastore.user roles/firebaseauth.admin roles/cloudtasks.enqueuer roles/aiplatform.user roles/logging.logWriter; do
    bind "$role" "$member" projects "$PROJECT"
  done
  # Signs Firebase custom tokens as itself only, not as every account in the project.
  bind roles/iam.serviceAccountTokenCreator "$member" "iam service-accounts" "$sa" --project "$PROJECT"
  for key in "${KMS_KEYS[@]}"; do
    bind roles/cloudkms.cryptoKeyEncrypterDecrypter "$member" "kms keys" "$key" \
      --keyring "$KMS_KEYRING" --location "$REGION" --project "$PROJECT" & pids+=($!)
  done
  wait_all "${pids[@]}"
  log "roles checked"
}

ensure_secret() {
  if gcloud secrets describe "$1" --project "$PROJECT" >/dev/null 2>&1; then
    log "$1 exists"
  else
    run gcloud secrets create "$1" --replication-policy user-managed --locations "$REGION" \
      --labels app=stockbox --project "$PROJECT"
  fi
  bind roles/secretmanager.secretAccessor \
    "serviceAccount:$RUNTIME_SA_NAME@$PROJECT.iam.gserviceaccount.com" secrets "$1" --project "$PROJECT"
}

ensure_secrets() {
  step "Secret Manager (placeholders, no values)"
  local s pids=()
  for s in "${SECRETS[@]}"; do ensure_secret "$s" & pids+=($!); done
  wait_all "${pids[@]}"
}

command -v gcloud >/dev/null || { echo "gcloud is not installed (brew install --cask google-cloud-sdk)" >&2; exit 1; }
echo "gcloud account: $(gcloud config get-value account 2>/dev/null)"

for ENV in "$@"; do
  PROJECT="$(project_id_for "$ENV")"
  ensure_project
  if [[ $CHECK_ONLY == 1 ]] && ! gcloud projects describe "$PROJECT" >/dev/null 2>&1; then
    log "project missing; skipping the rest"; continue
  fi
  ensure_apis
  ensure_firebase & p1=$!
  ensure_firestore & p2=$!
  ensure_kms & p3=$!
  wait_all "$p2" "$p3"
  ensure_runtime_sa
  ensure_secrets
  wait_all "$p1" # late, so a Firebase terms problem does not block the rest
  ensure_auth
done
echo; echo "Done. Next: console steps in docs/env.md (OAuth consent screen + web client)."
