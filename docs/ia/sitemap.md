# Stockbox — Sitemap & navigation

Rule from the Fixeets teardown: **≤ 6 top-level items**, plain Bahasa, advanced things one level down.

## Web app (owner/admin)
```
[Nama toko ▾]  (Flow 04: daftar toko, + Buat toko baru)
├── Beranda                         D01
├── Penjualan                       D03
│   ├── Buat nota                   D09
│   ├── Belum dibayar
│   └── Riwayat nota
├── Persediaan                      D02
│   ├── Detail barang / bahan       D11
│   ├── Resep menu (F&B)            D10
│   ├── Barang datang / keluar
│   └── Hitung stok
├── Pembelian                       D04
│   ├── Pemasok
│   └── Hutang ke pemasok
├── Pelanggan                       D05
└── Laporan                         D06
    ├── Untung · Terlaris · Stok · Piutang/hutang
Header: ✦ Asisten (D07) · Buka di Sheets ↗ · Buka di HP (QR) · akun
Akun ▸ Pengaturan (D08): Toko · Tim · Fitur tambahan · WhatsApp · Paket · Ajak teman · Keluar
```

## Sheets sidebar (compact subset, 300 px)
```
S01 Beranda
├── Catat jualan → S02 → S03
├── Buat nota → S10 → S11
├── Barang datang → S04
├── Detail barang → S05 (S13 untuk bahan)
├── Belum dibayar → S06
├── Resep menu → S12 (F&B)
├── Asisten → S07
├── File baru → S08
└── Cek data → S09
Menu Ekstensi (07): Buka Stockbox · Barang datang · Catat jualan · Tanya asisten · Cek data · Bantuan
```

## Mobile web (PWA)
Bottom bar: **Beranda · Stok · Jualan(+) · Asisten · Lainnya**. Screens 01–06.

## Kasir app (tablet PWA)
Rail: **Kasir · Riwayat** + logo; account: Tutup kasir · Keluar. Screens K01–K05.

## Customer (no login)
Link nota: C01 belum dibayar → QRIS → C02 sudah dibayar.

## WhatsApp
| Command | Does |
|---|---|
| `stok [barang]` | Sisa stok |
| `jual …` | Draf jualan → ✅ |
| `beli …` / `datang …` | Draf barang datang → ✅ |
| `laporan [hari/minggu/bulan]` | Ringkasan + link |
| `bantuan` | Daftar perintah |
| free text / voice / photo | ✦ maksud dibaca (Flow 10) |
