# Flow 12 — Upgrade, perpanjang & turun paket

Journey stage: **9 Upgrade**. Price: Gratis + **Rp 199.000/bulan** or **Rp 1.990.000/tahun** per toko (1 toko = 1 file Sheets). Limits: plan Step 19. Payment via **Stockbox's own Midtrans account** (QRIS, VA, e-wallet) — ADR-007.

```mermaid
flowchart TD
  A{"Pemicu"} -- "Kena batas paket gratis" --> L["Batas paket: apa yang tertahan + 'Lihat paket'"]
  A -- "Buka Pengaturan > Paket" --> P
  A -- "Ketuk fitur terkunci 🔒 (Kasir, WhatsApp, staf)" --> L
  L --> P["D14 Paket: Gratis vs Berbayar (dalam rupiah)"]
  P --> PAY["Pilih bulanan / tahunan → bayar via Midtrans"]
  PAY -- "Berhasil (notifikasi)" --> E["Fitur aktif langsung + kwitansi di WA/email"]
  PAY -- "Gagal / batal" --> P
  E --> RN["Pengingat perpanjang 3 hari sebelum habis"]
  RN -- "Dibayar" --> E
  RN -- "Tidak dibayar" --> G["Masa tenggang 3 hari: semua jalan + banner 'Paket habis'"]
  G -- "Dibayar" --> E
  G -- "Lewat" --> LOCK["Kembali ke Gratis: fitur berbayar terkunci 🔒"]
  LOCK --> D["Data tetap utuh di Sheets; buka kunci = bayar lagi, langsung aktif"]
```

## What "terkunci" means (founder decision 2026-12-21: lock premium features)
| Feature | After the paid plan ends |
|---|---|
| Data in Sheets | Untouched. The owner can still open and edit the file. Nothing is deleted. |
| Aplikasi Kasir | Opens to a lock screen: *Paket toko habis — minta pemilik memperpanjang*. Queued offline sales still sync first. |
| Staf & kasir accounts | Kept but cannot sign in (owner only). Roles come back on renewal. |
| WhatsApp asisten | Stops replying except one message: *Paket habis, perpanjang di …*. Reminders and briefing pause. |
| Barang above the free limit | Still visible and sellable; only *+ Barang baru* is blocked. |
| Asisten (web/sidebar) | Back to the free monthly quota. |

Rule: downgrading never deletes data — the user's Sheets stays theirs (principle 5).
Screens: D14 Paket ✅, Batas paket dialog ⬜, Fitur terkunci (lock state on Kasir/WA/Staf) ⬜.
