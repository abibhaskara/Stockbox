# Environments

Stockbox runs in three Google Cloud projects, each with Firebase. Everything here is public (ids, regions). **Secrets never go in the repo:** they live in Secret Manager (deployed) or `.env.local` (your machine, gitignored).

Billing: the projects belong to a dedicated Stockbox Google account; the founder's own account pays, by sharing its billing account (role Billing Account User). The billing account id is passed to the script as `BILLING_ACCOUNT` and is not committed.

| Env     | Project id          | Purpose                                         |
| ------- | ------------------- | ----------------------------------------------- |
| dev     | `stockbox-umkm-dev`      | day-to-day development, emulators' real twin    |
| staging | `stockbox-umkm-staging`  | nightly real-API tests, pre-release checks      |
| prod    | `stockbox-umkm-prod`     | provisioned but empty until launch (Step 20)    |

Ids are in `infra/projects.env`; keep this table in step with it.

## Regions

| Service                              | Region                         | Note                                                                                                                                        |
| ------------------------------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Firestore (metadata only)            | `asia-southeast2` (Jakarta)    |                                                                                                                                             |
| Cloud Functions v2, Tasks, Scheduler | `asia-southeast2`              |                                                                                                                                             |
| Cloud KMS keyring `stockbox`         | `asia-southeast2`              | keys `refresh-tokens`, `drafts`, `merchant-keys`; rotate every 90 days                                                                     |
| Secret Manager                       | `asia-southeast2` (user-managed replication) |                                                                                                                               |
| Vertex AI Gemini                     | to confirm in Step 16          | If the chosen model is not served in `asia-southeast2`, use `asia-southeast1` (Singapore) or global: a **cross-border transfer** to record in the Step 20.1 UU PDP review. |
| Firebase Auth                        | global                         | Google-managed                                                                                                                              |

## Provisioning

```bash
brew install --cask google-cloud-sdk
gcloud auth login                                   # as the billing owner
gcloud billing accounts list                        # copy the ACCOUNT_ID
infra/provision.sh --check dev staging prod         # read-only report
BILLING_ACCOUNT=XXXXXX-XXXXXX-XXXXXX infra/provision.sh dev staging prod
infra/provision.sh --check dev                      # should report everything "exists"
```

First time with a new Google account: accept the Firebase terms once by adding Firebase to the dev project at https://console.firebase.google.com, otherwise the Firebase step fails with 403. Re-run the script afterwards.

The script is idempotent. For each project it creates or verifies: project + billing link, APIs, Firebase, Firestore (native mode, delete protection), KMS keyring + keys, the `functions-runtime` service account and its roles, and empty Secret Manager entries.

Verification:

```bash
gcloud services list --project stockbox-umkm-dev
gcloud kms keys list --keyring stockbox --location asia-southeast2 --project stockbox-umkm-dev
```

## Console steps (cannot be scripted)

Do these per env (dev and staging now; prod before launch).

1. **OAuth consent screen** — Google Auth Platform → Branding: app name "Stockbox", support email. **No logo yet**: uploading one asks for brand verification, which needs a verified domain. Home page `https://<project-id>.web.app`, privacy policy `https://<project-id>.web.app/privacy`, authorized domain `<project-id>.web.app`; publish both pages first with `node infra/deploy-site.mjs <project-id>`. Audience: **External**, then **Publish app** so the status is **In production**. Apps left in "Testing" get refresh tokens that expire after 7 days, which breaks nightly tests. Unverified is fine for now; verification is a launch task (Step 20).
2. **Scopes** — Data access: `openid`, `email`, `profile`, `https://www.googleapis.com/auth/drive.file`.
3. **Web OAuth client** — Clients → Create → Web application, name `stockbox-web-<env>`.
   - Authorized JavaScript origins: the web app origin (dev: `https://web-124938905898.asia-southeast2.run.app`).
   - Authorized redirect URIs: `<web origin>/api/auth/google/callback` (dev: `https://web-124938905898.asia-southeast2.run.app/api/auth/google/callback`).
   - Record the **client id** in the table below (public). Put the **client secret** in Secret Manager:
     run `infra/save-oauth-secret.sh <env>` and paste it into the dialog, never into a chat or a file.
4. **Apps Script binding** (Step 14) — in the add-on's Apps Script project → Project Settings → Google Cloud Platform project → set the project **number** of the same env.
5. **Test Google account** (staging) — a dedicated account, never a real shop's. Sign in once through the staging web app, then store its refresh token as the GitHub Actions secret `TEST_GOOGLE_REFRESH_TOKEN`.

Google limits each account to 100 live refresh tokens per OAuth client; the oldest one is silently revoked past that, so tests must reuse one token instead of minting a new one per run.

| Env     | Project number | Web OAuth client id |
| ------- | -------------- | ------------------- |
| dev | `124938905898` | `124938905898-mv4j3uh1822llt36huvot9j4ojml5mm8.apps.googleusercontent.com` |
| staging | `1187420093`      | _pending_           |
| prod    | `559741744543`      | _pending_           |

## Secrets

| Secret Manager entry          | Used by           | Step  |
| ----------------------------- | ----------------- | ----- |
| `google-oauth-client-secret`  | auth functions    | 7     |
| `meta-app-secret`             | WhatsApp webhook  | 17    |
| `meta-access-token`           | WhatsApp sends    | 17    |
| `wa-gateway-token`            | unofficial gateway| 17    |
| `midtrans-server-key`         | Stockbox subscriptions | 19 |

Stores' own Midtrans keys are **not** here: they are encrypted with KMS key `merchant-keys` (Step 11.5).

### Rotating a secret

```bash
printf %s "$NEW_VALUE" | gcloud secrets versions add <name> --data-file=- --project <project>
# redeploy functions that read it, check they work, then:
gcloud secrets versions disable <old-version> --secret <name> --project <project>
```

KMS keys rotate automatically every 90 days; old key versions stay enabled so existing ciphertext still decrypts. Never destroy a key version that still protects stored tokens.

## Deploying the backend

```bash
pnpm check && pnpm test:emulator
infra/deploy-backend.sh dev      # Firestore rules, members index, `api` function
```

`firebase deploy` is not used: it cannot install `functions/package.json` in the cloud because of the workspace packages.

## Deploying the web app

```bash
pnpm check
infra/deploy-web.sh dev          # https://web-124938905898.asia-southeast2.run.app
```

One Cloud Run service, `web`, in the same project: no idle instances, at most one (caps the bill), an identity without any role, and hidden from search engines. Not Firebase Hosting: it drops every cookie except `__session`, and sign-in needs two. The script empties `apps/web/.next` afterwards, so run `pnpm check` again before the browser tests.

The address must match `appOrigin` in `functions/src/config.ts`, `web` in `apps/sidebar/scripts/copy-server.mjs`, and the redirect URI of the web OAuth client (Console steps, 3).

## Sheets add-on (sidebar)

1. Turn on the Apps Script API at https://script.google.com/home/usersettings (once per Google account).
2. `infra/push-sidebar.sh dev` builds, signs in on the first run, creates the script and uploads it.
   `apps/sidebar/.clasp.json` (the script id) and `~/.clasprc.json` (the login) stay on this machine.
3. In the Apps Script editor: Deploy → Test deployments → Editor Add-on → create a test with a store
   file made by Stockbox → Execute. In the sheet: Extensions → Stockbox → Buka Stockbox.
4. The first save is refused: the backend does not know the add-on's OAuth client yet. Its public id is
   in the function log (`unknown add-on`, field `audience`). Add it to `addonClientIds` in
   `functions/src/config.ts` and deploy the backend again. (Done for dev on 2026-12-21; the menu only shows
   in the tab opened with Execute.)

The Google account in Sheets must have signed in to Stockbox on the web and belong to the store.

## Running the web app locally

**Emulators (default, no Google account needed).** Without any environment file the web app talks to the local emulators and a stand-in for Google's pages:

```bash
pnpm --filter @stockbox/functions build
node functions/test/fake-google.mjs &
firebase emulators:start --project demo-stockbox --only auth,firestore,functions
pnpm --filter @stockbox/web dev
```

**Against the dev project.** Pages and data work, but Google sign-in returns to the deployed address, so sign in there; use the emulators to work on sign-in itself. `apps/web/.env.development.local` (gitignored; all values are public ids). Not `.env.local`: that one is also read by `next build`, so the browser tests would hit the dev project.

```bash
NEXT_PUBLIC_FIREBASE_PROJECT_ID=stockbox-umkm-dev
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
FUNCTIONS_API_URL=https://asia-southeast2-stockbox-umkm-dev.cloudfunctions.net/api
```

`FUNCTIONS_API_URL` and `NEXT_PUBLIC_*` are read at **build time**. The web app proxies `/api/*` to the functions so that the sign-in cookies stay on our own origin. Per-project origins and client ids for the functions are in `functions/src/config.ts`. Server secrets are only ever read from Secret Manager at runtime.
