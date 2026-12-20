# Sheets API quota budget

> **Verify the numbers** on the current Google page "Sheets API usage limits" before Step 9. As of the plan (2026-12): **300 read + 300 write requests / min / project** (can be raised on request), **60 read + 60 write / min / user / project** (cannot be raised). Requests over 2 MB payload or ~180 s are rejected.

## Why the per-user limit is the real ceiling
ADR-002(a): every write for a store runs under the **owner's** token. So one store, however many staff, kasir and WhatsApp messages it has, shares **one** user bucket of **60 writes/min and 60 reads/min**.

## Cost per operation (requests, after batching)

| Operation | Reads | Writes | How |
|---|---|---|---|
| Sale (nota, any number of lines, with recipe deduction) | 0 (cache) | **1** | one `batchUpdate` with appendCells to Penjualan, Rincian, Riwayat Stok, Pembayaran, `_audit` |
| QRIS paid (Midtrans notification) | 0 | 1 | update Penjualan.paid/status + append Pembayaran + `_audit` |
| Stock in / out / count (n products) | 0 | 1 | one batchUpdate |
| Purchase received | 0 | 1 | |
| Edit product / customer | 1 (row rev check) | 1 | `batchGet` by DeveloperMetadata filter, then update |
| Open web Beranda / sidebar refresh | 1 | 0 | one `batchGet` of the needed ranges; cached 30 s per store |
| Assistant question | 1–3 | 0 | read only the tabs needed |
| Assistant draft confirmed | 0 | 1 | same as the underlying write |
| `verifyDatabase` (hourly + on open after manual edits) | 2 | 0–1 | metadata + headers |
| Create store | 0 | 2–3 | `spreadsheets.create` + 1 batchUpdate (+ optional sample data) |

## Peak scenario: "10 staff + 2 kasir + WhatsApp + assistant at once"

| Source | Per minute |
|---|---|
| 2 kasir, rush hour, 1 sale / 20 s each | 6 writes |
| 8 staff, mixed stock moves / purchases | 8 writes, 8 reads |
| QRIS notifications | 4 writes |
| WhatsApp + assistant (5 questions, 2 confirmed) | 10 reads, 2 writes |
| Dashboards open (cached 30 s) | 10 reads |
| **Total** | **20 writes, 28 reads** = 33 % / 47 % of the per-user limit |

Head-room ×2–3 before 429s. The design rules that keep it there:
1. **One write request per user action**, always (`batchUpdate`), including the audit row.
2. **Per-store write queue** (Cloud Tasks, rate 40/min, burst 5) in Step 9. Nothing writes to Sheets outside it. A full queue shows "Disimpan sebentar lagi", never an error. The kasir keeps selling in cash/QRIS while the queue drains.
3. **Read cache** per store (memory + Firestore `cache/` doc, TTL 30 s, busted by our own writes).
4. Exponential backoff with jitter on 429/5xx (max 5 tries, ≤ 32 s), then park in the queue.
5. Read by **DeveloperMetadata data filters** in one `batchGetByDataFilter`, not one request per range.

## Project-wide (all stores)
At 300 writes/min/project, ~15 stores at peak saturate the default project quota. **Step 20.3 must request an increase** before launch (target 3,000/min), with the queue keeping fairness between stores. Alert at 60 % project quota.
