# Flow 03 — Customize: products, categories, units, modules, recipes

Journey stages: **4 Customize, 5 First data**. Surfaces: web (full), sidebar (quick add / edit one product).
Role: owner/admin only. **Kasir cannot add or edit products.**

```mermaid
flowchart TD
  P["D02 Persediaan"] --> A{"Aksi"}
  A -- "+ Barang" --> F["Form barang: nama, kategori, satuan, harga jual, harga beli, batas aman"]
  A -- "Impor" --> I["Tempel dari Sheets / unggah CSV → cocokkan kolom → pratinjau → simpan"]
  A -- "Pilih barang" --> D["D11 Detail bahan / S05 Detail barang"]
  F --> C{"Kategori ada?"}
  C -- "Belum" --> C1["Buat kategori (maks 3 tingkat)"]
  C -- "Ada" --> SV["Simpan → baris baru di tab Produk"]
  C1 --> SV
  D --> U["Satuan beli → satuan pakai (contoh: 1 karung = 25 kg)"]
  D --> E["Ubah harga / batas aman"]
  SET["D08 Pengaturan > Fitur tambahan"] --> M{"Pertanyaan sederhana"}
  M -- "Barang ada tanggal kedaluwarsa?" --> M1["Kolom Kedaluwarsa ditambah"]
  M -- "Jual makanan/minuman pakai bahan?" --> M2["Tab Resep aktif"]
  M -- "Boleh stok minus?" --> M3["Default: boleh, dengan peringatan"]
  M2 --> R["D10 Resep menu / S12"]
  R --> R1["Pilih menu → tambah bahan + jumlah per porsi (termasuk kemasan)"]
  R1 --> R2["Simpan → berlaku untuk penjualan berikutnya saja"]
```

Rules: recipe edits never change past sales; unit conversion lives on the ingredient; custom fields (text/number/date/pilihan/ya-tidak) are added in Pengaturan and become columns.
Screens: D02, D08, D10, D11, S05, S12, S13, product form (**to design**), import wizard (**to design**), category manager (**to design**).
