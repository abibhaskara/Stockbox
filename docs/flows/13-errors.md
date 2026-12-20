# Flow 13 — Error, edge & empty states

Journey stages: all. Every error says what happened, what is safe, and one action — in plain Bahasa.

```mermaid
flowchart TD
  E{"Masalah"} -- "File dihapus / dipindah ke sampah" --> A["'File toko tidak ditemukan' → Pulihkan dari sampah / Buat ulang dari cadangan"]
  E -- "File diganti nama" --> B["Tetap jalan (pakai ID file), tidak perlu tindakan"]
  E -- "Akses file dicabut" --> C["'Stockbox tidak bisa membuka file' → Hubungkan lagi"]
  E -- "Kolom/tab dihapus atau diubah" --> D["S09 Cek data: tunjukkan yang rusak → Perbaiki otomatis (tanpa hapus data)"]
  E -- "Izin Google dicabut" --> F["Keluar otomatis → Masuk lagi (Flow 01)"]
  E -- "Kuota Google penuh" --> G["Perubahan diantre, 'Disimpan sebentar lagi'"]
  E -- "Offline" --> H["Web/sidebar: baca saja + banner; Kasir: tunai tetap jalan"]
  E -- "Pembayaran QRIS tertunda" --> I["Status 'Menunggu' + cek lagi; tidak ditandai lunas sebelum notifikasi"]
  E -- "Layar kosong" --> J["Baris contoh samar + 1 tombol utama (contoh: '+ Barang pertama')"]
```

Rule (vs Fixeets): there is no "regenerate template" that deletes data; repair never removes user rows.
Screens: S09, error states (**to design**), empty states with ghost rows (**to design**, every list screen).
