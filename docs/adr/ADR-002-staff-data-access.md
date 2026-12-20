# ADR-002: Staff access goes through the backend using the owner's token

- Status: **accepted (option a)** · Date: 2026-12-20

## Options
- **(a) Backend writes with the owner's offline refresh token** (encrypted with Cloud KMS). Staff and kasir get **no** Drive permission on the file. RBAC is enforced by Stockbox.
- (b) Share the spreadsheet with staff as editors. This is simple, but staff can bypass every rule by editing the sheet (see costs, margins, delete rows).

## Decision
(a). An optional Drive **viewer** share for staff is off by default, with a warning that viewers see modal, untung, `_audit` and `_config`.

## Consequences
+ Roles (Pemilik, Admin, Staf, Kasir, Lihat saja) actually mean something. Staf cannot see untung; kasir only uses the kasir app.
+ Matches the founder's rule that the spreadsheet is not shared (D15 copy: "File Google Sheets tidak dibagikan").
− If the owner revokes access, all staff are blocked: show "Pemilik perlu masuk lagi" and notify the owner by WhatsApp/email (flow 13).
− All of a store's traffic shares the owner's per-user quota (60 w/min) → per-store queue (quota-budget.md).
− Refresh tokens are high-value secrets: KMS envelope encryption, access only from the write worker, rotation on re-consent.
