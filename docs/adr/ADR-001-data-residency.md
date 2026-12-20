# ADR-001: Business data lives only in the owner's spreadsheet

- Status: accepted · Date: 2026-12-20 · Deciders: founder, Claude

## Context and problem
Stockbox promises "your data stays yours, in your Google Sheets". We still need somewhere to keep accounts, roles, plans and job state.

## Decision
- **Spreadsheet:** all business records (products, stock, sales, customers, suppliers, payments, recipes, notes, tasks, outbound messages, audit).
- **Firestore (metadata only):** `users`, `databases` (spreadsheetId, owner, template, schemaVersion, auditHead), `members` (role, kasir PIN hash), `usage`, `subscriptions`, encrypted refresh tokens, short-lived caches (TTL ≤ 24 h) and queue state.
- **Transient copies** (read cache, assistant context, WhatsApp media) have TTLs and are never the source of truth. Midtrans webhooks store only `order_id → sale id`.

## Consequences
+ Leaving Stockbox = keep the file. Downgrade never deletes data.
+ Simple privacy story under UU PDP.
− Every feature is bound by Sheets limits (see quota-budget.md); reporting over large histories needs care (Phase 2: archive tabs per year).
