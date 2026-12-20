# Flow 06 — Jualan, nota, link nota QRIS, belum bayar

Journey stage: **6 Daily operations**. Surfaces: web, sidebar, mobile, customer's phone (link), Kasir (Flow 08).
Gateway: **Midtrans** (QRIS). Recipes deduct ingredients automatically (F&B).

```mermaid
flowchart TD
  A["D09 Buat nota / S02 Catat jualan / S10"] --> B["Pilih barang + jumlah (stepper)"]
  B --> C["Pembeli (opsional) + cara bayar: Tunai / Transfer / QRIS / Bayar nanti"]
  C --> D["Simpan"]
  D --> R{"Barang pakai resep?"}
  R -- "Ya" --> R1["Bahan dikurangi otomatis; boleh minus + peringatan"]
  R -- "Tidak" --> S1["Stok barang dikurangi"]
  R1 --> E
  S1 --> E["S03 Jualan tersimpan / S11 Nota siap dikirim"]
  E --> F{"Kirim nota?"}
  F -- "WhatsApp" --> W["Pesan WA berisi link nota"]
  F -- "Cetak" --> PR["Printer thermal 58mm (opsional)"]
  F -- "Tidak" --> Z["Selesai"]
  W --> CL["C01 Link nota — belum dibayar (HP pembeli)"]
  CL --> Q["Bayar dengan QRIS (Midtrans)"]
  Q -- "Notifikasi pembayaran masuk" --> PD["Nota → Lunas; C02 sudah dibayar"]
  Q -- "Kedaluwarsa" --> RE["Link tetap ada; QR baru dibuat saat dibuka"]
  C -- "Bayar nanti" --> U["D03 / S06 Belum dibayar: batas bayar"]
  U --> U1["Ingatkan lewat WhatsApp"]
  U --> U2["Tandai sudah dibayar (tunai/transfer)"]
  U2 --> PD
```

Rules: a sale is never blocked by stock; the paid status changes only from a verified Midtrans notification or an explicit owner/cashier mark.
Screens: D03, D09, S02, S03, S06, S10, S11, C01, C02, `04 Beranda` (mobile), print preview (**to design**).
