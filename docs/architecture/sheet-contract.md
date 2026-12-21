# Stockbox sheet contract (schema v1)

> The owner's Google Spreadsheet **is** the database. This file is the contract between the web app, sidebar, kasir, assistant, WhatsApp and the owner (who may also edit by hand).
> **Source of truth:** [`sheet-contract.schema.json`](sheet-contract.schema.json). The tables below are generated from it by `prototypes/sheet-template/contract_md.py`. Step 5 generates zod schemas from the same JSON.
> **Try it:** `prototypes/sheet-template/` (Excel preview + Apps Script that builds the real thing in an empty Google Sheet).

## Rules

1. **IDs:** prefixed ULID strings (`brg_01JF…`, `jl_…`), made by the backend. Never row numbers. Rows may be sorted, filtered or moved by the owner.
2. **Finding tabs and columns:** by Sheets **DeveloperMetadata** (`stockbox.tab=<key>` on the sheet, `stockbox.col=<key>` on each whole column, visibility DOCUMENT), never by name or position. Owners may rename tabs, rename headers, reorder or insert columns.
3. **Header row:** row 1, frozen, warning-protected. Mutable tabs also freeze the first two columns (ID + name).
4. **Formula columns** (stock on hand, unpaid, owed) are a single `ARRAYFORMULA` in the **header cell**, `={"Label";ARRAYFORMULA(…)}`, so sorting data rows never breaks them. Warning-protected.
5. **Append-only tabs** (`Riwayat Stok`, `Rincian Penjualan`, `Pembayaran`, `Bayar Pemasok`, `Kas`, `_audit`): never updated or deleted. Corrections are **reversal rows** (negative quantities and amounts). Cancelling nota #146 = status `Dibatalkan` + negative lines + `Batal` stock movements + negative payment. One exception: *Hapus data contoh* deletes the example products and everything recorded on them (known from the `sample.create` rows in `_audit`; each deletion is logged there too).
6. **Mutable tabs** carry `created_at`, `updated_at`, `rev`. A write sends the `rev` it read. A mismatch means someone changed the row, so the write is refused with "Data ini baru diubah orang lain, muat ulang".
7. **Stock** is kept in the product's **usage unit** (g, ml, pcs). `Satuan beli` + `Isi per satuan beli` convert purchases (1 karung = 25.000 g). On hand = `SUMIF` over `Riwayat Stok`. The backend computes the same number; a mismatch triggers *Cek data* (S09).
8. **Menu items with a recipe** have no stock of their own (blank on-hand). Each sale emits one `Resep` movement per ingredient, stamped with the recipe version.
9. **Snapshots:** names and units copied into ledger and line rows at write time (`snapshot`) keep history readable after a product is renamed.
10. **Money** is integer rupiah, format `"Rp "#,##0`. The spreadsheet locale is `id_ID` (shows `Rp 12.500`), time zone `Asia/Jakarta`. Formulas are written in English syntax via the API (Sheets localises them for the owner).
11. **Dropdowns** read from the hidden `_lists` tab. Adding a category in the app appends to `_lists`. Values typed by hand that are not in the list are rejected by validation (enum) or flagged (refs).
12. **Custom fields** are extra columns after the last contract column, key `x_<name>`, defined in `_config.custom_fields`.
13. **Manual edits** are allowed on mutable tabs, detected by an installable `onEdit` trigger (sidebar add-on) and `verifyDatabase`, and logged in `_audit` with `surface=manual`. The ledger is warning-protected: editing it is possible but discouraged.
14. **Schema changes** go forward only: expand → migrate → contract. Release N reads schema N+1 before the N+1 migration runs. `_meta.schema_version` records the version.

## How each flow is served

| Flow (docs/flows) | Tabs written | Tabs read |
|---|---|---|
| 01 Sign in | — (Firestore only) | `_meta` |
| 02 Build database | all (create) | — |
| 03 Customize | `Barang`, `_lists`, `_config`, `Resep` | `Barang` |
| 04 Store switcher | — | `_meta` |
| 05 Stock in/out/count | `Riwayat Stok`, `Barang` (cost) | `Barang`, `Riwayat Stok` |
| 06 Sales & nota | `Penjualan`, `Rincian Penjualan`, `Riwayat Stok`, `Pembayaran`, `Pelanggan` | `Barang`, `Resep`, `Pelanggan` |
| 07 Purchase | `Pembelian`, `Rincian Pembelian`, `Riwayat Stok`, `Bayar Pemasok`, `Pemasok` | `Barang`, `Pemasok` |
| 08 Kasir | `Kas`, plus everything in 06 | `Barang`, `Resep` |
| 09 Assistant | drafts → tabs of 05–07, `Catatan`, `Tugas` | all except `_audit` |
| 10 WhatsApp | same as 09, `Pesan Keluar` | same as 09 |
| 11 Staff | — (Firestore roles) | — |
| 12 Upgrade | — (Firestore) | row counts |
| 13 Errors & repair | missing tabs/columns, `_meta` | DeveloperMetadata, all headers |
| 14 Reports | — | `Rincian Penjualan`, `Penjualan`, `Pembelian`, `Ringkasan` |
| every write | `_audit` | — |

<!-- GENERATED:START -->

## Tabs

### Ringkasan · `dashboard`

Ringkasan · formulas only

> Formula-only. Never written by the app except at creation/migration.

### Barang · `products`

Stok · editable rows (rev + updatedAt) · custom fields allowed

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `brg_` + ULID |
| 2 | `name` | Nama barang / Name | text | ✓ | unique |
| 3 | `kind` | Jenis / Kind | enum | ✓ | dropdown `product_kinds`; default `Dijual` |
| 4 | `category` | Kategori / Category | enum |  | dropdown `categories` |
| 5 | `labels` | Label / Labels | text |  | Comma-separated, values from _lists.labels |
| 6 | `unit` | Satuan / Unit | enum | ✓ | dropdown `units`; Stock is always kept in this unit (the usage unit). |
| 7 | `price` | Harga jual / Selling price | money |  |  |
| 8 | `cost` | Modal barang / Unit cost | money |  | Per `unit`. For ingredients: purchase price ÷ units per purchase unit. |
| 9 | `purchase_unit` | Satuan beli / Purchase unit | enum |  | dropdown `units` |
| 10 | `units_per_purchase` | Isi per satuan beli / Units per purchase unit | qty |  | 1 karung = 25000 (g) |
| 11 | `min_stock` | Batas aman / Low-stock level | qty |  |  |
| 12 | `on_hand` | Stok sekarang / On hand | formula |  | protected (warning); array formula in header cell; Blank for menu items that use a recipe (their ingredients carry stock). Derived from the ledger. The backend recomputes the same number server-side; a mismatch triggers schema repair (S09). |
| 13 | `uses_recipe` | Pakai resep / Uses recipe | bool |  | default `False`; Always present so the stock formula works in every template; only F&B shows it in the app. |
| 14 | `barcode` | Barcode / Barcode | text |  |  |
| 15 | `supplier_id` | Pemasok utama / Main supplier | ref |  | → `suppliers.id` |
| 16 | `active` | Aktif / Active | bool | ✓ | default `True` |
| 17 | `notes` | Catatan / Notes | text |  |  |
| 18 | `created_at` | Dibuat / Created | datetime | ✓ |  |
| 19 | `updated_at` | Diubah / Updated | datetime | ✓ |  |
| 20 | `rev` | Rev / Rev | int | ✓ | hidden column |

### Riwayat Stok · `stock_movements`

Stok · **append-only**

> Never edited or deleted. Corrections are new reversal rows.

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `mut_` + ULID |
| 2 | `at` | Waktu / Time | datetime | ✓ |  |
| 3 | `product_id` | ID barang / Product ID | ref | ✓ | → `products.id` |
| 4 | `product_name` | Nama barang / Product name | text | ✓ | snapshot at write time |
| 5 | `type` | Jenis / Type | enum | ✓ | dropdown `movement_types` |
| 6 | `qty` | Jumlah / Qty | qty | ✓ | Signed, in the product's unit: + in, − out. |
| 7 | `unit` | Satuan / Unit | text | ✓ | snapshot at write time |
| 8 | `unit_cost` | Modal per satuan / Unit cost | money |  |  |
| 9 | `ref_id` | Dari / Source | text |  | sale/purchase/count id |
| 10 | `reason` | Alasan / Reason | enum |  | dropdown `adjust_reasons` |
| 11 | `recipe_version` | Versi resep / Recipe version | int |  | F&B only |
| 12 | `by` | Oleh / By | text | ✓ |  |
| 13 | `surface` | Lewat / Via | enum | ✓ | dropdown `surfaces` |

### Penjualan · `sales`

Penjualan · editable rows (rev + updatedAt)

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `jl_` + ULID |
| 2 | `number` | No. nota / Receipt no. | text | ✓ | unique; #142 style, prefix from _config.sale_prefix |
| 3 | `date` | Tanggal / Date | datetime | ✓ |  |
| 4 | `customer_id` | ID pelanggan / Customer ID | ref |  | → `customers.id` |
| 5 | `customer_name` | Pelanggan / Customer | text |  | snapshot at write time; default `Pelanggan umum` |
| 6 | `subtotal` | Jumlah / Subtotal | money | ✓ |  |
| 7 | `discount` | Diskon / Discount | money |  | default `0` |
| 8 | `tax` | PPN / Tax | money |  | default `0` |
| 9 | `total` | Total / Total | money | ✓ |  |
| 10 | `paid` | Dibayar / Paid | money | ✓ | default `0`; Sum of Pembayaran rows; written by backend after each payment. |
| 11 | `due` | Belum dibayar / Unpaid | formula |  | protected (warning); array formula in header cell |
| 12 | `status` | Status / Status | enum | ✓ | dropdown `sale_statuses` |
| 13 | `pay_method` | Cara bayar / Payment method | enum |  | dropdown `pay_methods` |
| 14 | `due_date` | Batas bayar / Due date | date |  |  |
| 15 | `link` | Link nota / Receipt link | url |  |  |
| 16 | `cashier` | Kasir / Cashier | text |  |  |
| 17 | `surface` | Lewat / Via | enum | ✓ | dropdown `surfaces` |
| 18 | `notes` | Catatan / Notes | text |  |  |
| 19 | `created_at` | Dibuat / Created | datetime | ✓ |  |
| 20 | `updated_at` | Diubah / Updated | datetime | ✓ |  |
| 21 | `rev` | Rev / Rev | int | ✓ | hidden column |

### Rincian Penjualan · `sale_lines`

Penjualan · **append-only**

> Cancelling a sale appends reversal lines (negative qty/total/cost) and reversal stock movements; the sale status becomes Dibatalkan. Sums over this tab therefore stay correct without filtering.

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `jlr_` + ULID |
| 2 | `sale_id` | ID penjualan / Sale ID | ref | ✓ | → `sales.id` |
| 3 | `sale_number` | No. nota / Receipt no. | text | ✓ | snapshot at write time |
| 4 | `date` | Tanggal / Date | datetime | ✓ | snapshot at write time |
| 5 | `product_id` | ID barang / Product ID | ref | ✓ | → `products.id` |
| 6 | `product_name` | Barang / Product | text | ✓ | snapshot at write time |
| 7 | `qty` | Jumlah / Qty | qty | ✓ |  |
| 8 | `unit` | Satuan / Unit | text | ✓ | snapshot at write time |
| 9 | `price` | Harga / Price | money | ✓ |  |
| 10 | `discount` | Diskon / Discount | money |  | default `0` |
| 11 | `total` | Total / Total | money | ✓ |  |
| 12 | `cost_total` | Modal / Cost | money | ✓ | qty × cost at time of sale (recipe ingredients summed for F&B). |

### Pembayaran · `payments_in`

Penjualan · **append-only**

> QRIS rows are written only from the verified Midtrans notification, never from the client.

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `byr_` + ULID |
| 2 | `at` | Waktu / Time | datetime | ✓ |  |
| 3 | `sale_id` | ID penjualan / Sale ID | ref | ✓ | → `sales.id` |
| 4 | `sale_number` | No. nota / Receipt no. | text | ✓ | snapshot at write time |
| 5 | `amount` | Jumlah / Amount | money | ✓ | Negative = refund. |
| 6 | `method` | Cara bayar / Method | enum | ✓ | dropdown `pay_methods` |
| 7 | `gateway_ref` | No. referensi / Reference | text |  | Midtrans order_id / transaction_id |
| 8 | `by` | Oleh / By | text | ✓ |  |
| 9 | `surface` | Lewat / Via | enum | ✓ | dropdown `surfaces` |

### Pembelian · `purchases`

Pembelian · editable rows (rev + updatedAt)

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `bl_` + ULID |
| 2 | `number` | No. pembelian / Purchase no. | text | ✓ | unique |
| 3 | `date` | Tanggal / Date | datetime | ✓ |  |
| 4 | `supplier_id` | ID pemasok / Supplier ID | ref |  | → `suppliers.id` |
| 5 | `supplier_name` | Pemasok / Supplier | text |  | snapshot at write time |
| 6 | `status` | Status / Status | enum | ✓ | dropdown `purchase_statuses` |
| 7 | `total` | Total / Total | money | ✓ |  |
| 8 | `paid` | Dibayar / Paid | money | ✓ | default `0` |
| 9 | `due` | Hutang / Owed | formula |  | protected (warning); array formula in header cell |
| 10 | `due_date` | Batas bayar / Due date | date |  |  |
| 11 | `photo` | Foto nota / Receipt photo | url |  | Drive file created by Stockbox (drive.file) |
| 12 | `notes` | Catatan / Notes | text |  |  |
| 13 | `created_at` | Dibuat / Created | datetime | ✓ |  |
| 14 | `updated_at` | Diubah / Updated | datetime | ✓ |  |
| 15 | `rev` | Rev / Rev | int | ✓ | hidden column |

### Rincian Pembelian · `purchase_lines`

Pembelian · editable rows (rev + updatedAt)

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `blr_` + ULID |
| 2 | `purchase_id` | ID pembelian / Purchase ID | ref | ✓ | → `purchases.id` |
| 3 | `product_id` | ID barang / Product ID | ref | ✓ | → `products.id` |
| 4 | `product_name` | Barang / Product | text | ✓ | snapshot at write time |
| 5 | `qty_ordered` | Dipesan / Ordered | qty |  |  |
| 6 | `qty_received` | Datang / Received | qty | ✓ | default `0` |
| 7 | `unit` | Satuan / Unit | text | ✓ |  |
| 8 | `price` | Harga / Price | money | ✓ |  |
| 9 | `total` | Total / Total | money | ✓ |  |
| 10 | `created_at` | Dibuat / Created | datetime | ✓ |  |
| 11 | `updated_at` | Diubah / Updated | datetime | ✓ |  |
| 12 | `rev` | Rev / Rev | int | ✓ | hidden column |

### Bayar Pemasok · `payments_out`

Pembelian · **append-only**

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `bpm_` + ULID |
| 2 | `at` | Waktu / Time | datetime | ✓ |  |
| 3 | `purchase_id` | ID pembelian / Purchase ID | ref | ✓ | → `purchases.id` |
| 4 | `supplier_name` | Pemasok / Supplier | text | ✓ | snapshot at write time |
| 5 | `amount` | Jumlah / Amount | money | ✓ |  |
| 6 | `method` | Cara bayar / Method | enum | ✓ | dropdown `pay_methods` |
| 7 | `by` | Oleh / By | text | ✓ |  |

### Pelanggan · `customers`

Orang · editable rows (rev + updatedAt)

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `plg_` + ULID |
| 2 | `name` | Nama / Name | text | ✓ |  |
| 3 | `whatsapp` | WhatsApp / WhatsApp | phone |  | Stored E.164 (+62…), shown 0812-… |
| 4 | `address` | Alamat / Address | text |  |  |
| 5 | `labels` | Label / Labels | text |  |  |
| 6 | `wa_opt_in` | Boleh dikirimi WA / WhatsApp opt-in | bool | ✓ | default `False` |
| 7 | `wa_opt_in_at` | Tanggal izin WA / Opt-in date | datetime |  |  |
| 8 | `preferred_contact` | Hubungi lewat / Preferred contact | enum |  | dropdown `contact_channels` |
| 9 | `unpaid` | Belum dibayar / Unpaid | formula |  | protected (warning); array formula in header cell |
| 10 | `notes` | Catatan / Notes | text |  |  |
| 11 | `created_at` | Dibuat / Created | datetime | ✓ |  |
| 12 | `updated_at` | Diubah / Updated | datetime | ✓ |  |
| 13 | `rev` | Rev / Rev | int | ✓ | hidden column |

### Pemasok · `suppliers`

Orang · editable rows (rev + updatedAt)

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `pms_` + ULID |
| 2 | `name` | Nama / Name | text | ✓ |  |
| 3 | `whatsapp` | WhatsApp / WhatsApp | phone |  |  |
| 4 | `address` | Alamat / Address | text |  |  |
| 5 | `owed` | Hutang / Owed | formula |  | protected (warning); array formula in header cell |
| 6 | `notes` | Catatan / Notes | text |  |  |
| 7 | `created_at` | Dibuat / Created | datetime | ✓ |  |
| 8 | `updated_at` | Diubah / Updated | datetime | ✓ |  |
| 9 | `rev` | Rev / Rev | int | ✓ | hidden column |

### Resep · `recipes`

Stok · editable rows (rev + updatedAt) · templates: fnb

> F&B only. Editing a recipe deactivates old rows and adds new rows with version+1.

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `rsp_` + ULID |
| 2 | `menu_id` | ID menu / Menu ID | ref | ✓ | → `products.id` |
| 3 | `menu_name` | Menu / Menu | text | ✓ | snapshot at write time |
| 4 | `ingredient_id` | ID bahan / Ingredient ID | ref | ✓ | → `products.id` |
| 5 | `ingredient_name` | Bahan / Ingredient | text | ✓ | snapshot at write time |
| 6 | `qty` | Jumlah per porsi / Qty per portion | qty | ✓ |  |
| 7 | `unit` | Satuan / Unit | text | ✓ | snapshot at write time |
| 8 | `version` | Versi / Version | int | ✓ | default `1` |
| 9 | `active` | Aktif / Active | bool | ✓ | default `True` |
| 10 | `created_at` | Dibuat / Created | datetime | ✓ |  |
| 11 | `updated_at` | Diubah / Updated | datetime | ✓ |  |
| 12 | `rev` | Rev / Rev | int | ✓ | hidden column |

### Kas · `cash`

Penjualan · **append-only**

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `kas_` + ULID |
| 2 | `at` | Waktu / Time | datetime | ✓ |  |
| 3 | `type` | Jenis / Type | enum | ✓ | dropdown `cash_types` |
| 4 | `amount` | Jumlah / Amount | money | ✓ |  |
| 5 | `expected` | Seharusnya / Expected | money |  | Tutup kasir only |
| 6 | `difference` | Selisih / Difference | money |  |  |
| 7 | `cashier` | Kasir / Cashier | text | ✓ |  |
| 8 | `notes` | Catatan / Notes | text |  |  |

### Catatan · `notes`

Asisten · editable rows (rev + updatedAt)

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `ctt_` + ULID |
| 2 | `text` | Isi / Text | text | ✓ |  |
| 3 | `linked` | Terkait / Linked to | text |  | e.g. plg_…, brg_… |
| 4 | `author` | Oleh / By | text | ✓ |  |
| 5 | `created_at` | Dibuat / Created | datetime | ✓ |  |
| 6 | `updated_at` | Diubah / Updated | datetime | ✓ |  |
| 7 | `rev` | Rev / Rev | int | ✓ | hidden column |

### Tugas · `tasks`

Asisten · editable rows (rev + updatedAt)

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `tgs_` + ULID |
| 2 | `title` | Tugas / Task | text | ✓ |  |
| 3 | `due_at` | Waktu / Due (WIB) | datetime |  |  |
| 4 | `repeat` | Ulangi / Repeat | enum |  | dropdown `repeats` |
| 5 | `status` | Status / Status | enum | ✓ | dropdown `task_statuses`; default `Belum` |
| 6 | `linked` | Terkait / Linked to | text |  |  |
| 7 | `assignee` | Untuk / Assignee | text |  |  |
| 8 | `created_at` | Dibuat / Created | datetime | ✓ |  |
| 9 | `updated_at` | Diubah / Updated | datetime | ✓ |  |
| 10 | `rev` | Rev / Rev | int | ✓ | hidden column |

### Pesan Keluar · `outbox`

Asisten · editable rows (rev + updatedAt)

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `psn_` + ULID |
| 2 | `customer_id` | ID pelanggan / Customer ID | ref | ✓ | → `customers.id` |
| 3 | `customer_name` | Pelanggan / Customer | text | ✓ | snapshot at write time |
| 4 | `template` | Jenis pesan / Template | enum | ✓ | dropdown `message_templates` |
| 5 | `body` | Isi pesan / Body | text | ✓ |  |
| 6 | `status` | Status / Status | enum | ✓ | dropdown `message_statuses` |
| 7 | `approved_by` | Disetujui oleh / Approved by | text |  |  |
| 8 | `sent_at` | Terkirim / Sent at | datetime |  |  |
| 9 | `created_at` | Dibuat / Created | datetime | ✓ |  |
| 10 | `updated_at` | Diubah / Updated | datetime | ✓ |  |
| 11 | `rev` | Rev / Rev | int | ✓ | hidden column |

### _lists · `_lists`

Internal (hidden) · key/value · hidden

> One column per list; data-validation dropdowns point here so owners can add categories/units from the app (or by hand).

### _config · `_config`

Internal (hidden) · key/value · hidden

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `key` | key / key | text | ✓ |  |
| 2 | `value` | value / value | text |  |  |
| 3 | `note` | note / note | text |  |  |

### _meta · `_meta`

Internal (hidden) · key/value · hidden

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `key` | key / key | text | ✓ |  |
| 2 | `value` | value / value | text |  |  |

### _audit · `_audit`

Internal (hidden) · **append-only** · hidden

> Hash chain: hash = SHA-256(prev_hash + canonical JSON of the row without hash). Chain head mirrored in Firestore.

| # | Key | Header (id / en) | Type | Req | Rule / note |
|---|---|---|---|---|---|
| 1 | `id` | ID / ID | id | ✓ | `aud_` + ULID |
| 2 | `at` | at / at | datetime | ✓ |  |
| 3 | `actor` | actor / actor | text | ✓ |  |
| 4 | `surface` | surface / surface | enum | ✓ | dropdown `surfaces` |
| 5 | `action` | action / action | text | ✓ |  |
| 6 | `tab` | tab / tab | text | ✓ |  |
| 7 | `row_id` | row_id / row_id | text |  |  |
| 8 | `before` | before / before | json |  |  |
| 9 | `after` | after / after | json |  |  |
| 10 | `prev_hash` | prev_hash / prev_hash | text | ✓ |  |
| 11 | `hash` | hash / hash | text | ✓ |  |

## Dropdown lists (`_lists`)

| List | Values |
|---|---|
| `product_kinds` | Dijual, Bahan, Dijual & bahan |
| `units` | pcs, kg, g, L, ml, gelas, porsi, botol, kotak, pak, karung, lusin |
| `categories` | (from template) |
| `labels` | (from template) |
| `movement_types` | Awal, Barang datang, Jual, Resep, Keluar, Hitung stok, Retur, Batal |
| `adjust_reasons` | Rusak / tumpah, Hilang, Kedaluwarsa, Dipakai sendiri, Salah catat, Lainnya |
| `surfaces` | web, sidebar, kasir, whatsapp, asisten, manual, sistem |
| `sale_statuses` | Belum dibayar, Sebagian, Lunas, Dibatalkan |
| `pay_methods` | Tunai, QRIS, Transfer, Bayar nanti |
| `purchase_statuses` | Dipesan, Datang sebagian, Datang, Dibatalkan |
| `contact_channels` | WhatsApp, Telepon, Datang langsung |
| `cash_types` | Buka kasir, Uang masuk, Uang keluar, Tutup kasir |
| `repeats` | Sekali, Harian, Mingguan, Bulanan |
| `task_statuses` | Belum, Selesai, Batal |
| `message_templates` | Pengingat bayar, Link nota, Pesanan siap |
| `message_statuses` | Draf, Menunggu persetujuan, Terkirim, Gagal, Dibatalkan |

## Templates

| Key | Name | Starting categories | Tabs skipped |
|---|---|---|---|
| `retail` | Toko / retail | Makanan, Minuman, Kebutuhan rumah, Lainnya | recipes |
| `fnb` | Makanan & minuman | Minuman, Makanan, Snack, Bahan baku, Kemasan | — |
| `blank` | Kosong | — | recipes |

## `_config` keys

| Key | Default | Note |
|---|---|---|
| `currency` | `IDR` | Integer rupiah, no decimals (ADR-006) |
| `locale` | `id_ID` |  |
| `time_zone` | `Asia/Jakarta` |  |
| `tax_rate` | `0` | PPN %, e.g. 11. 0 = tidak pakai PPN |
| `tax_included` | `FALSE` | Harga sudah termasuk PPN? |
| `sale_prefix` | `#` | Nota #142 |
| `sale_next` | `1` |  |
| `purchase_prefix` | `PB-` | PB-18 |
| `purchase_next` | `1` |  |
| `modules` | `{}` | JSON: which optional modules are on (purchase_orders, recipes, cash_drawer, tax) |
| `custom_fields` | `[]` | JSON: [{key,label,type,tab}] → extra columns x_<key> at the end of the tab |

`_meta` keys: `schema_version`, `database_id`, `template`, `created_by`, `created_at`, `app`
