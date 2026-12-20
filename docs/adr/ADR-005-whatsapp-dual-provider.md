# ADR-005: WhatsApp — official number by default, own-number gateway optional

- Status: accepted · Date: 2026-12-20

## Decision
`WhatsAppProvider` interface with two implementations:
1. **Official (default):** Meta WhatsApp Cloud API, one shared Stockbox number. The owner links their phone by OTP and picks a store ("ganti toko"). The assistant is **task-specific** (the owner's business records), not a general chatbot. Re-check Meta's current Business Solution policy on AI providers before launch.
2. **Own number (opt-in):** unofficial gateway, explicit risk consent ("nomor bisa diblokir"), never the default, per-tenant and global kill switch.

## Consequences
+ The safe path is the easy path (D16 design).
− Template costs outside the 24 h window are priced into plans (Step 19).

## Update 2026-12-21 (founder)
Keep **both** modes in Phase 1. The policy risk on the official number (Meta's rules on AI providers) and the ban risk on the own-number gateway are accepted. Mitigation: each mode has its own kill switch (`whatsapp.official.enabled`, `whatsapp.unofficial.enabled`), so if either is blocked the other keeps working and the in-app assistant (web, sidebar) is unaffected.
