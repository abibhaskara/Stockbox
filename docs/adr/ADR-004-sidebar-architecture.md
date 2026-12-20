# ADR-004: Sheets sidebar = Editor Add-on; reads local, writes via backend

- Status: accepted · Date: 2026-12-20

## Decision
- Google Workspace **Editor Add-on** with HtmlService sidebar (300 px), on the **same standard GCP project** as the web app.
- **Reads:** the active spreadsheet via `google.script.run` (fast, no API quota of ours).
- **Writes:** `UrlFetchApp` → Functions API with `ScriptApp.getIdentityToken()` (needs `openid`). The backend checks `aud` = add-on OAuth client id, maps email → uid, then runs the same RBAC, validation, audit, plan limits and queue as the web app.
- An installable `onEdit` trigger logs hand edits as `surface=manual` audit rows (detected, not prevented).

## Consequences
+ One write path for every surface (Invariant 8). The `_audit` hash chain stays consistent.
− A write from the sidebar is ~300–800 ms slower than a local write. The UI shows the result optimistically, with a toast.
