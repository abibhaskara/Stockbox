# ADR-007: Payment gateway = Midtrans

- Status: accepted (founder decision 2026-12-20; merchant model decided 2026-12-21)

## Decision
Midtrans for two separate money flows, using **two different Midtrans accounts**:

1. **Customer payments → the store's own Midtrans account.** Nota links and kasir QRIS (Core API QRIS, dynamic QR per nota, 15 min expiry). Each owner connects **their own** Midtrans merchant account (Settings → Pembayaran → *Hubungkan Midtrans*). Money goes straight to the store; Stockbox never holds or forwards customer money.
2. **Stockbox subscriptions → Stockbox's own Midtrans account.** Rp 199.000/bulan per toko (Step 19).

## Rules
- A sale becomes **Lunas only from a verified Midtrans HTTP notification** (signature key check + `GET /status` re-check), never from the client.
- `order_id` = sale id + attempt counter; idempotent handling of repeated notifications.
- The store's **Server Key** is stored encrypted with Cloud KMS (key `merchant-keys`, Firestore `databases/{dbId}/private/midtrans`, no client read). The Client Key is public. Keys are validated on connect with a test `GET /status` call.
- One notification endpoint per store: `/payments/midtrans/{dbId}`; the payload is verified with **that store's** Server Key, so one store cannot fake another's payment.
- Until an owner connects Midtrans, QRIS buttons show *Hubungkan Midtrans dulu*; cash and transfer still work.
- Sandbox vs production keys are chosen per store; a sandbox-connected store shows a visible "Mode uji coba" badge.
- Subscription billing: check whether Midtrans supports recurring QRIS; otherwise a monthly payment link + WhatsApp/email reminder 3 days before expiry.

## Consequences
+ No payment-facilitator / aggregator licensing for Stockbox: we never touch customer funds.
+ Each store sees its money in its own Midtrans dashboard and settlement.
− Each store must pass Midtrans merchant onboarding (KYC can take days), so QRIS is not available on day one. Onboarding must stay usable without it (cash, transfer) and guide the owner through Midtrans sign-up.
− Support load: owners may paste wrong keys; the connect screen must validate and explain in plain words.
