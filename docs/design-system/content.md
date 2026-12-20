# Stockbox content guide (UI copy)

## Voice & tone
- **Ramah, singkat, jelas.** Use *Anda* in the app; the WhatsApp assistant may use *Kak* if the owner's own messages are casual.
- Sentences ≤ 12 words on buttons, toasts and empty states. Buttons are verbs: *Simpan jualan*, *Kirim nota*, *Barang datang*.
- Say what happened and what to do next. Never blame: "Internetnya putus" not "Anda offline".
- English UI (secondary language) follows the same rules with plain words: *Receipt, Profit, Unpaid, Stock in*.

## Glossary — use / avoid
| Use (Bahasa) | English UI | Avoid |
|---|---|---|
| nota | receipt | invoice, faktur |
| link nota | receipt link | payment link, invoice URL |
| jualan, catat jualan | sale, record a sale | transaksi penjualan, sales order |
| belum dibayar / bayar nanti | unpaid / pay later | piutang, tempo, AR |
| hutang ke pemasok | owed to supplier | hutang dagang, AP, bill |
| untung | profit | laba, margin |
| modal barang | cost of goods | HPP, COGS |
| stok barang, sisa stok | stock, stock left | persediaan (in UI copy; OK as nav label *Persediaan*), SKU |
| barang datang | stock in | inbound, stok masuk (OK in sidebar tiles) |
| barang keluar | stock out | outbound |
| hitung stok | stock count | stock opname, inventory count |
| batas aman | low-stock level | safety stock, threshold |
| resep, bahan | recipe, ingredient | BOM, bill of materials |
| pesanan #18 | order #18 | PO-2026-018 |
| toko | store | database, workspace, file |
| asisten | assistant | Gemini, AI, chatbot |
| tersimpan | saved | tersinkronisasi |
| kasir | cashier | POS |
| tutup kasir | close register | end of shift reconciliation |

## Formats (`id-ID`)
- Money: `Rp 12.500` (space after Rp, dot thousands, no decimals). Negative: `−Rp 12.500`. Never `IDR12,500.00`.
- Quantity: `1.250 pcs`, `2,5 kg` (comma decimal).
- Date: `20 Des` in lists, `Sabtu, 20 Desember 2026` in headers; time `14.30` WIB.
- Relative: *baru saja, 5 menit lalu, kemarin*.
- Numbering: `Nota #142`, `Pesanan #18`.

## Message patterns
| Type | Pattern | Example |
|---|---|---|
| Success toast | [Apa] + [tersimpan] (+ Batalkan) | "Jualan tersimpan. Batalkan" |
| Error | [Apa yang terjadi]. [Apa yang aman]. [Satu tindakan] | "Internetnya putus. Jualan tunai tetap tercatat. Coba lagi" |
| Warning | [Fakta] + [saran] | "Gula aren tinggal 2 kg. Pesan lagi?" |
| Empty state | [Belum ada X] + [tombol pertama] | "Belum ada pemasok. + Pemasok pertama" |
| Confirm (destructive) | Title = action, body = exact effect | "Batalkan nota #142? Stok 3 barang dikembalikan." |
| Limit | [Batas] + [apa yang tertahan] + [Lihat paket] | "Paket gratis maks 100 barang. Lihat paket" |
| Assistant draft | [Ringkasan] + Simpan / Ubah / Batal | "Jual 2 Kopi Susu, tunai, Rp 37.500" |
