# Stockbox UX patterns

## Forms
- One column; labels above fields; required fields only, optional ones behind "Tambah detail".
- Quantities use NumberInput with − / + stepper; money fields format live (`Rp 12.500`).
- Primary button at the bottom (sticky on mobile and sidebar); disabled until valid, with the reason shown on tap.
- Prefill from context: the selected sheet row (sidebar), the last supplier, today's date.

## Lists & tables
- Desktop: DataTable, numbers right-aligned, status Badge in its own column, row click opens detail.
- Mobile/sidebar: card list (title, meta line, number on the right). Never horizontal-scroll tables on phones.
- Group by what the owner acts on (Habis → Hampir habis → Cukup), not alphabetically by default.

## Empty states (ghost rows)
Show 2–3 faded example rows behind one primary button, so the owner sees what the list will look like. Example rows are not data and never written to the sheet. Pattern adopted from the Fixeets teardown.

## Drafts & confirmation (AI and WhatsApp)
DraftActionCard = summary + Simpan / Ubah / Batal. Multi-step plans show all steps and need one confirm (PlanCard). Tier 1 actions save instantly with a Batalkan toast (10 s).

## Destructive actions
Dialog: title is the action, body states the exact effect and what is kept ("Riwayat tetap tersimpan"). Destructive button on the right in red; Batal is default focus. No bulk delete of sheet rows; cancelling a nota adds a reversal row.

## Offline & saving
- No global sync indicator (removed by founder). Show state only when it matters: a toast "Tersimpan" after writes; a thin banner when offline ("Internet putus — data dibaca saja"); Kasir switches to cash-only and queues.
- Writes that wait for quota show "Disimpan sebentar lagi", never an error.

## Payment states (QRIS via Midtrans)
Menunggu (spinner + countdown) → Lunas (green check, from payment notification only) or Kedaluwarsa (new QR on reopen). Never mark Lunas on the client alone.

## AI labelling
Small ✦ icon (`color/info`, 14–16 px) next to any suggestion, auto-filled field or automated action. No banners.

## Mobile layout
Bottom bar with 5 items (Beranda, Stok, + Jualan, Asisten, Lainnya); the center + is the most common action. Sheets (bottom drawers) instead of full-page modals.

## Sidebar layout (300 px)
Header (Root or Back) → content → sticky primary button. Quick actions as 3 tiles. Deep work opens the web app ("Buka di web ↗").

## Kasir (tablet landscape)
Products grid left, cart right, pay button always visible; ≥ 44 px targets; no product editing; cancel nota from Riwayat with a reason.
