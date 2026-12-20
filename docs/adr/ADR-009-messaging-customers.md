# ADR-009: Messaging the owner's customers

- Status: accepted · Date: 2026-12-20

## Decision
- Only after **owner approval** (ADR-008 tier 3). Every send is logged in `Pesan Keluar`.
- Official API: pre-approved **utility templates** only (Pengingat bayar, Link nota, Pesanan siap), and only to customers with `Boleh dikirimi WA = TRUE` (+ date) in `Pelanggan`.
- Own-number gateway: sends from the owner's number; ban risk disclosed at setup.
- "STOP" / "berhenti" from a customer sets the opt-in to FALSE on both providers.
- Rate limit per store (default 30 messages/hour). Per-message cost is included in plan pricing.
