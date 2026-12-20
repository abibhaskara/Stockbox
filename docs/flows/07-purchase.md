# Flow 07 — Pembelian: pesan → terima → bayar pemasok

Journey stage: **6 Daily operations**. Surfaces: web (full), sidebar/WhatsApp (terima barang only). Purchase orders are an optional module (off by default).

```mermaid
flowchart TD
  A["D04 Pembelian"] --> B{"Pesanan pembelian aktif?"}
  B -- "Tidak (default)" --> I["Barang datang langsung (Flow 05)"]
  B -- "Ya" --> P["Buat pesanan: pemasok, barang, jumlah, harga"]
  P --> P1["Kirim ke pemasok via WhatsApp (teks pesanan)"]
  P1 --> R["Barang datang: centang jumlah diterima (bisa sebagian)"]
  R --> R1["Baris stok masuk per barang"]
  I --> BL{"Sudah dibayar?"}
  R1 --> BL
  BL -- "Belum" --> H["Hutang ke pemasok + tanggal jatuh tempo"]
  BL -- "Sudah" --> K["Kas keluar tercatat"]
  H --> H1["Bayar → kas keluar; hutang lunas"]
  PH["✦ Foto nota pemasok"] --> DR["Draf barang datang → periksa → simpan"]
  DR --> R1
```

Screens: D04, S04, PO form (**to design**), photo-to-draft review (**to design**).
