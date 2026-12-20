# Contoh template spreadsheet Stockbox

Prototipe untuk dicoba founder sebelum Step 8 (pembuat toko sungguhan). Semua isi dibuat otomatis dari `docs/architecture/sheet-contract.schema.json`.

| File | Untuk apa |
|---|---|
| `stockbox-template-fnb.xlsx` | Lihat cepat: unggah ke Google Drive → buka dengan Google Sheets. Data contoh Toko Kopi Sari, tanggal 19–20 Des 2026. |
| `stockbox-template.gs` | Versi paling mirip aslinya: dropdown dari tab tersembunyi, rumus stok otomatis, kolom terkunci (peringatan), penanda tersembunyi, tanggal data contoh mengikuti hari ini. |
| `build.py` | Membuat kedua file di atas. Jalankan ulang setelah daftar isi berubah. |
| `contract_md.py` | Membuat tabel di `docs/architecture/sheet-contract.md`. |

## Cara 1 — file Excel (2 menit)
1. Buka drive.google.com → **Baru → Upload file** → pilih `stockbox-template-fnb.xlsx`.
2. Klik kanan file → **Buka dengan → Google Spreadsheet**.
3. Angka "hari ini" di tab Ringkasan hanya muncul kalau dibuka tanggal 20 Des 2026 (data contoh bertanggal tetap). Pakai Cara 2 untuk tanggal yang mengikuti hari ini.

## Cara 2 — Apps Script (5 menit, paling mirip aslinya)
1. Buka **sheets.new** (spreadsheet kosong baru, di akun Anda sendiri).
2. Menu **Ekstensi → Apps Script**. Hapus isi `Code.gs`, tempel seluruh isi `stockbox-template.gs`, klik simpan.
3. Pilih fungsi **buatTemplateStockbox** → **Jalankan** → izinkan. Skrip hanya meminta akses ke *file ini saja* (`@OnlyCurrentDoc`).
4. Kembali ke tab spreadsheet. Template jadi dalam ±30 detik.
5. Mau coba template lain? Ubah baris paling atas: `TEMPLATE = 'retail'` atau `'blank'`, `DATA_CONTOH = false`, lalu jalankan lagi.

## Yang perlu dicek founder
- Nama tab dan judul kolom mudah dimengerti?
- Tab **Barang**: kolom *Stok sekarang* terisi sendiri; baris merah = hampir habis (Roti tawar, Croissant).
- Tab **Ringkasan**: penjualan hari ini, untung hari ini, belum dibayar, hutang, barang hampir habis.
- Coba ubah angka di kolom *Stok sekarang*: muncul peringatan (kolom ini dihitung otomatis).
- Coba isi *Satuan* dengan kata sembarang: ditolak (harus dari daftar).

## Hasil uji (20 Des 2026)
- Rumus Excel dihitung ulang dengan pycel. Hasilnya cocok dengan hitungan manual: penjualan hari ini Rp 146.500, untung Rp 84.400, belum dibayar Rp 400.000, hutang Rp 432.000, 2 barang hampir habis, penjualan kemarin Rp 540.000.
- Apps Script dijalankan terhadap SpreadsheetApp tiruan untuk fnb, retail dan blank: tanpa error, 25 rumus lengkap, tidak ada rujukan ke kolom yang hilang.
- **Belum diuji di Google Sheets sungguhan.** Itu langkah founder di atas.
