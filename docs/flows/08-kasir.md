# Flow 08 — Kasir app (tablet PWA)

Journey stage: **6 Daily operations** (Raka's cashiers). Separate web app (`apps/kasir`), same backend/data. Kasir role: sell, take payment, see own history, cancel nota. **No product add/edit.** Paid-plan feature (Flow 12). Build: Step 12c.

```mermaid
flowchart TD
  PAIR["Pemilik masuk sekali di tablet → 'Jadikan tablet kasir' (perangkat terdaftar ke toko)"] --> A
  A["Buka aplikasi kasir"] --> L["K00 Masuk: pilih nama kasir + PIN"]
  L --> O["K06 Buka kasir: uang awal di laci"]
  O --> K["K01 Kasir: cari/ketuk barang → keranjang"]
  K --> P{"Bayar"}
  P -- "QRIS" --> Q["K02 Bayar — QRIS (Midtrans toko), menunggu"]
  P -- "Tunai" --> T["K03 Bayar — Tunai: uang diterima → kembalian"]
  P -- "Transfer" --> TR["Tandai transfer diterima"]
  Q -- "Notifikasi berhasil" --> S["K04 Lunas: kirim nota WA / cetak / nota baru"]
  Q -- "Batal / gagal / 15 menit" --> K
  T --> S
  TR --> S
  S --> K
  K --> H["K05 Riwayat: nota hari ini"]
  H --> X["Batalkan nota → alasan → stok kembali, tercatat di riwayat"]
  K --> C["K07 Tutup kasir: hitung uang laci vs sistem → selisih"]
  NET{"Internet putus?"} -.-> OFF["K08: tunai tetap jalan, antre di tablet; QRIS & transfer dimatikan; terkirim otomatis saat online"]
```

## Offline rules (founder decision 2026-12-21: Phase 1, Kasir only)
- Only **tunai** sales can be made offline. QRIS needs Midtrans; transfer needs checking.
- Queued sales are kept in the tablet (IndexedDB) and sent in order when back online. Sales are append-only, so they never conflict with other edits.
- Offline nota numbers use a per-tablet prefix (e.g. `K2-0041`) so two tablets never clash.
- Stock may go negative while offline; the owner sees a warning after sync, never a blocked sale.
- Cancelling a nota and closing the drawer (K07) need internet.
- The tablet shows how many sales are waiting (*3 nota belum terkirim*). Signing out or uninstalling is blocked while the queue is not empty.

Screens: K00–K08 ✅. To design: tablet pairing (owner), fitur terkunci (Flow 12).
