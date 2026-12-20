# Flow 05 — Stock: barang datang, keluar, penyesuaian, hitung stok

Journey stage: **6 Daily operations**. Surfaces: web, sidebar, mobile, WhatsApp (see Flow 10).
Invariant: every change is a **new row** in the Stok ledger; stock on hand is calculated, rows are never edited.

```mermaid
flowchart TD
  A["Persediaan / Detail barang"] --> B{"Aksi"}
  B -- "↓ Barang datang" --> I["S04 / D04: barang, jumlah, harga beli, pemasok, sudah dibayar?"]
  I --> I1["Baris +qty; jika belum bayar → hutang ke pemasok"]
  B -- "↑ Barang keluar (rusak/hilang/pakai sendiri)" --> O["Pilih alasan + jumlah"]
  O --> O1["Baris −qty dengan alasan"]
  B -- "Hitung stok" --> C["Daftar barang: stok di catatan vs hitungan"]
  C --> C1["Selisih ditampilkan → 'Sesuaikan' → baris penyesuaian"]
  B -- "Lihat riwayat" --> H["Catatan stok (ledger) per barang"]
  I1 --> L{"Stok ≤ batas aman?"}
  O1 --> L
  C1 --> L
  L -- "Ya" --> W["Tanda Hampir habis / Habis + ✦ saran pesan lagi"]
  L -- "Tidak" --> OK["Selesai"]
  EXT["Orang ubah angka langsung di Sheets"] --> DET["Terdeteksi → baris 'Diubah langsung di file' di catatan"]
```

Screens: D02, D04, S04, S05, `05 Stok`, stock count (**to design**), keluar-with-reason sheet (**to design**).
