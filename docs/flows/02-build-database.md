# Flow 02 — Build database (create a store file)

Journey stage: **3 Build database**. Surfaces: web, sidebar.

Lessons from Fixeets (`docs/journey/competitors.md`): coloured tabs and a frozen header are good; Fixeets has no sample data and no guidance — Stockbox adds both.

```mermaid
flowchart TD
  A["02 Jenis usaha"] --> B{"Pilih jenis"}
  B -- "Toko / warung (Retail)" --> T["Template Retail"]
  B -- "Makanan & minuman (F&B)" --> T2["Template F&B — tab Resep aktif"]
  B -- "Lainnya (Kosong)" --> T3["Template Kosong"]
  A --> G["✦ 'Ceritakan usaha Anda' (opsional, satu kalimat)"]
  G --> GS["✦ Usulan: jenis, kategori, satuan"]
  GS -- "Pakai" --> T
  GS -- "Ubah" --> A
  T --> N["Nama toko (contoh: Toko Kopi Sari)"]
  T2 --> N
  T3 --> N
  N --> S["Membuat file… (langkah jujur: buat file → tab → rumus → selesai)"]
  S -- "Berhasil" --> R["03 Database siap"]
  S -- "Gagal (kuota/jaringan)" --> E["Flow 13 — Gagal membuat file, Coba lagi"]
  R --> R1{"Isi data contoh?"}
  R1 -- "Ya" --> R2["Data contoh ditandai, bisa dihapus 1 klik"]
  R1 -- "Tidak" --> R3["Kosong + layar kosong bercontoh"]
  R2 --> H["Beranda (web D01 / sidebar S01)"]
  R3 --> H
  R --> L["Buka file di Google Sheets ↗"]
```

Tabs created: Produk, Stok (ledger), Penjualan, Pembelian, Pelanggan, Pemasok, Resep (F&B only), Dashboard, `_audit`, `_config` (hidden).
Screens: `02 Jenis usaha`, `03 Database siap`, `S08 File baru`, creating-progress (**to design**).
Metric: time from sign-in to "Database siap" < 2 min; first product < 5 min.
