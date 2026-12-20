# ADR-003: OAuth scope `drive.file` + Google Picker

- Status: accepted · Date: 2026-12-20

## Decision
Request only `openid email profile` + `https://www.googleapis.com/auth/drive.file`. Stockbox can open only spreadsheets it created or that the user picks in **Google Picker** (import flow). Picker `appId` = the GCP project number shared with the sidebar add-on.

## Consequences
+ Non-sensitive scope: lighter Google verification, and an honest consent screen ("hanya file yang Anda buat atau pilih").
+ Templates are **built by code** (`spreadsheets.create` + `batchUpdate`), not by copying a master file, because a master file owned by Stockbox is not reachable under `drive.file` for the user. See `prototypes/sheet-template/`.
− Existing spreadsheets must be picked explicitly before import. The sidebar on a non-Stockbox file shows "Pilih toko" (S15).
