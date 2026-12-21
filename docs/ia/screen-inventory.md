# Stockbox — Screen inventory (Phase 1)

Roles: P = Pemilik, A = Admin, S = Staf, K = Kasir, L = Lihat saja, — = tanpa login.
Status: ✅ designed in FigCraft (`docs/design-system/stockbox-design-system.figcraft`), ⬜ to design.

## Web (desktop)
| Screen | Purpose | Primary action | Data | Roles | Flow | Status |
|---|---|---|---|---|---|---|
| D01 Beranda | Today at a glance | Catat jualan | Jualan hari ini, stok hampir habis, belum dibayar | P A S L | 14 | ✅ |
| D02 Persediaan | All products + stock | + Barang | Produk, Stok ledger | P A S L | 03, 05 | ✅ |
| D03 Penjualan | Sales & unpaid list | Buat nota | Penjualan | P A S L | 06 | ✅ |
| D04 Pembelian | Incoming goods & suppliers | Barang datang | Pembelian, Pemasok | P A S | 05, 07 | ✅ |
| D05 Pelanggan | Customers & their debt | + Pelanggan | Pelanggan, Penjualan | P A S | 06 | ✅ |
| D06 Laporan | Profit, best sellers, stock value | Pilih periode | All tabs | P A L | 14 | ✅ |
| D07 Asisten | Ask / record with the assistant | Kirim | All tabs (read), drafts | P A S | 09 | ✅ |
| D08 Pengaturan | Store, team, modules, WA, plan | Simpan | `_config` | P A | 03, 10, 11, 12 | ✅ |
| D09 Buat nota | Create invoice | Simpan & kirim | Produk, Pelanggan | P A S | 06 | ✅ |
| D10 Resep menu | Ingredients per menu | Simpan resep | Resep, Produk | P A | 03 | ✅ |
| D11 Detail bahan | Ingredient, unit conversion, history | Barang datang | Produk, Stok | P A S L | 03, 05 | ✅ |
| Consent explainer | Explain `drive.file` before Google | Lanjut ke Google | — | — | 01 | ⬜ |
| Daftar toko | Pick / create store | Buka toko | Akun | P A S L | 04 | ⬜ (built without a design, `/toko`) |
| Creating progress | Honest build steps | — | — | P | 02 | ⬜ |
| Form barang | Add/edit product | Simpan | Produk | P A | 03 | ✅ D12 |
| Impor barang | Paste/CSV → map → preview | Impor | Produk | P A | 03 | ⬜ |
| Kategori | Category tree (max 3) | + Kategori | `_config` | P A | 03 | ⬜ |
| Hitung stok | Count vs record | Sesuaikan | Stok | P A S | 05 | ✅ D13 |
| Pesanan pembelian | PO (optional module) | Kirim ke pemasok | Pembelian | P A | 07 | ⬜ |
| Foto nota pemasok | ✦ photo → draft | Simpan | Pembelian | P A S | 07 | ⬜ |
| Undang staf | Invite + role | Kirim undangan | Tim | P A | 11 | ✅ D15 |
| Terima undangan | Join a store | Gabung | Undangan | all | 11 | ⬜ |
| WhatsApp hubungkan | Mode, OTP, risk consent | Hubungkan | Akun | P | 10 | ✅ D16 |
| Paket | Free vs Rp 199rb, pay via Midtrans | Bayar | Langganan | P | 12 | ✅ D14 (usage bars cover Batas paket) |
| Batas paket | What's held back | Lihat paket | Langganan | P A | 12 | ⬜ |
| Error states | File missing, access revoked, offline, quota | One fix action | — | all | 13 | ✅ D18 (file missing); K08 (offline); others ⬜ |
| Empty states (ghost rows) | Teach each list | + first item | — | all | 13 | ✅ D17 (pattern; other lists reuse it) |
| Ajak teman | Referral link | Bagikan via WA | Akun | P | 14 | ⬜ |

## Sheets sidebar
| Screen | Purpose | Primary action | Roles | Flow | Status |
|---|---|---|---|---|---|
| 00 Konteks / 07 Menu Ekstensi | Entry from Sheets | Buka Stockbox | all | 01 | ✅ |
| S01 Beranda | Quick view + quick actions | Catat jualan | P A S L | 14 | ✅ |
| S02 / S03 Catat jualan / tersimpan | Fast sale | Simpan | P A S | 06 | ✅ |
| S04 Barang datang | Stock in | Simpan | P A S | 05 | ✅ |
| S05 Detail barang | Product + history | Barang datang | P A S L | 05 | ✅ |
| S06 Belum dibayar | Unpaid notas | Ingatkan | P A S | 06 | ✅ |
| S07 Asisten | Assistant chat | Kirim | P A S | 09 | ✅ |
| S08 File baru | Create store from sidebar | Buat | P | 02 | ✅ |
| S09 Cek data | Repair schema | Perbaiki | P A | 13 | ✅ |
| S10 / S11 Buat nota / siap dikirim | Invoice + link | Kirim WA | P A S | 06 | ✅ |
| S12 Resep menu | Recipe | Simpan | P A | 03 | ✅ |
| S13 Detail bahan | Ingredient | Barang datang | P A S L | 03 | ✅ |
| Masuk (sidebar) | Sign-in card | Masuk dengan Google | — | 01 | ✅ S14 |
| Daftar toko (sidebar) | Not a Stockbox file → pick store | Buka file toko | all | 04 | ✅ S15 |

## Mobile web
| Screen | Purpose | Flow | Status |
|---|---|---|---|
| 01 Masuk | Sign in | 01 | ✅ |
| 02 Jenis usaha | Template choice | 02 | ✅ |
| 03 Database siap | Success + open | 02 | ✅ |
| 04 Beranda | Today | 14 | ✅ |
| 05 Stok | Products & stock | 05 | ✅ |
| 06 Asisten | Assistant chat | 09 | ✅ |

## Customer (no login)
| Screen | Purpose | Flow | Status |
|---|---|---|---|
| C01 Link nota — belum dibayar | Bill + QRIS | 06 | ✅ |
| C02 Link nota — sudah dibayar | Receipt | 06 | ✅ |

## Kasir app
| Screen | Purpose | Roles | Flow | Status |
|---|---|---|---|---|
| K01 Kasir | Cart & products | K P A | 08 | ✅ |
| K02 Bayar — QRIS | Midtrans QRIS | K P A | 08 | ✅ |
| K03 Bayar — Tunai | Cash + change | K P A | 08 | ✅ |
| K04 Lunas | Done, send/print | K P A | 08 | ✅ |
| K05 Riwayat | Today's notas, cancel | K P A | 08 | ✅ |
| K00 Masuk kasir (PIN) | Store + PIN | K | 08 | ✅ K00 |
| K06 Buka kasir | Opening cash | K | 08 | ✅ K06 |
| K07 Tutup kasir | Count drawer vs system | K | 08 | ✅ K07 |
| Offline banner | Cash-only mode | K | 08, 13 | ✅ K08 |

**Totals (2026-12-21):** 49 rows designed, **14 to design** (10 earlier + 4 added by the 2026-12-21 decisions).

## Design queue (priority = the build step that needs the screen first)
| # | Screen | Needed by | Flow | Notes |
|---|---|---|---|---|
| 1 | Consent explainer | Step 7 Auth | 01 | Biggest drop-off risk (assumption A1): why Google asks, "Stockbox hanya bisa membuka file yang dibuatnya". |
| 2 | Creating progress | Step 8 Builder | 02 | Honest steps, < 10 s. |
| 3 | Daftar toko (web) | Step 8 Builder | 04 | Store cards + *Buat toko baru*; paid/free badge per toko. |
| 4 | Kategori | Step 10.1 | 03 | Tree, max 3 levels. |
| 5 | Impor barang | Step 10.2 | 03 | Paste/CSV → match columns → preview with errors. |
| 6 | **Hubungkan Midtrans** *(new)* | Step 11.5 | 06, 08 | Paste Server/Client Key, test, sandbox badge; link to Midtrans sign-up guide. |
| 7 | **Pasang tablet kasir** *(new)* | Step 12c | 08 | Owner registers a tablet; set cashier PINs. |
| 8 | Pesanan pembelian | Step 12b | 07 | Optional module. |
| 9 | Foto nota pemasok | Step 12b / 16 | 07 | ✦ photo → draft. |
| 10 | Terima undangan | Step 15 | 11 | Join a store. |
| 11 | Batas paket dialog | Step 19 | 12 | What's held back + *Lihat paket*. |
| 12 | **Fitur terkunci** *(new)* | Step 19 | 12 | 🔒 state for Kasir, WhatsApp, Staf after the plan ends. |
| 13 | Ajak teman | Step 20.4 | 14 | Referral link, share via WA. |
| 14 | **Landing page** *(new)* | Step 20.4 | — | Public page: promise, price in rupiah, *Masuk dengan Google*. |

Designed in FigCraft (`docs/design-system/stockbox-design-system.figcraft`); mark rows ✅ above as they are done.
