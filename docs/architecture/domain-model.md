# Stockbox domain model (Phase 1)

Every entity below lives in the owner's spreadsheet (one tab each, see [sheet-contract.md](sheet-contract.md)), except **Account/Store/Member/Usage**, which are Firestore metadata (ADR-001).

```mermaid
erDiagram
  PRODUCT ||--o{ STOCK_MOVEMENT : "has ledger"
  PRODUCT ||--o{ RECIPE_LINE : "menu uses"
  PRODUCT ||--o{ RECIPE_LINE : "is ingredient in"
  PRODUCT }o--o| SUPPLIER : "main supplier"
  SALE ||--|{ SALE_LINE : "contains"
  SALE_LINE }o--|| PRODUCT : "sells"
  SALE ||--o{ PAYMENT_IN : "paid by"
  SALE }o--o| CUSTOMER : "for"
  SALE ||--o{ STOCK_MOVEMENT : "causes"
  PURCHASE ||--|{ PURCHASE_LINE : "contains"
  PURCHASE_LINE }o--|| PRODUCT : "buys"
  PURCHASE }o--o| SUPPLIER : "from"
  PURCHASE ||--o{ PAYMENT_OUT : "paid by"
  PURCHASE ||--o{ STOCK_MOVEMENT : "causes"
  CUSTOMER ||--o{ OUTBOUND_MESSAGE : "receives"
  CUSTOMER ||--o{ NOTE : "about"
  TASK }o--o| SALE : "linked to"
  CASH_ENTRY }o--|| CASHIER_SESSION : "opens/closes"
  PRODUCT {
    string id PK "brg_ULID"
    string name
    enum kind "Dijual | Bahan | Dijual & bahan"
    enum unit "usage unit"
    int price "rupiah"
    int cost "per unit"
    number on_hand "formula"
    bool uses_recipe
  }
  STOCK_MOVEMENT {
    string id PK
    datetime at
    string product_id FK
    enum type "Awal | Barang datang | Jual | Resep | Keluar | Hitung stok | Retur | Batal"
    number qty "signed"
    string ref_id
    enum surface
  }
  SALE {
    string id PK
    string number "#142"
    int total
    int paid
    enum status "Belum dibayar | Sebagian | Lunas | Dibatalkan"
  }
  SALE_LINE {
    string id PK
    string sale_id FK
    number qty
    int total
    int cost_total
  }
  PAYMENT_IN {
    string id PK
    string sale_id FK
    int amount
    enum method "Tunai | QRIS | Transfer"
    string gateway_ref "Midtrans"
  }
  PURCHASE {
    string id PK
    string number "PB-18"
    int total
    int paid
  }
  PURCHASE_LINE {
    string id PK
    number qty_received
  }
  PAYMENT_OUT {
    string id PK
    int amount
  }
  CUSTOMER {
    string id PK
    string whatsapp "E.164"
    bool wa_opt_in
  }
  SUPPLIER {
    string id PK
    string name
  }
  RECIPE_LINE {
    string id PK
    string menu_id FK
    string ingredient_id FK
    number qty "per portion"
    int version
  }
  CASH_ENTRY {
    string id PK
    enum type "Buka kasir | Uang masuk | Uang keluar | Tutup kasir"
    int amount
    int difference
  }
  CASHIER_SESSION {
    string cashier
  }
  NOTE {
    string id PK
  }
  TASK {
    string id PK
    datetime due_at
  }
  OUTBOUND_MESSAGE {
    string id PK
    enum status
  }
```

## Mapping to the plan's entity list

| Plan entity | Where |
|---|---|
| Product, Unit, Category, Label, CustomFieldDef | `Barang`; units, categories and labels in `_lists`; custom fields in `_config` + `x_` columns |
| Variant | Phase 2 (plan §Phase 2). Phase 1: separate products ("Kopi Susu 250 ml", "Kopi Susu 1 L") |
| Location | single implicit location in Phase 1; `location_id` column added by migration in Phase 2 |
| StockMovement | `Riwayat Stok` |
| SalesOrder (+Lines), Invoice | merged: a **nota** = `Penjualan` + `Rincian Penjualan`; the customer link is the invoice view |
| PaymentIn | `Pembayaran` |
| PurchaseOrder (+Lines), GoodsReceipt, Bill | merged: `Pembelian` (status Dipesan → Datang sebagian → Datang) + `Rincian Pembelian` (qty_ordered / qty_received); hutang = total − paid |
| PaymentOut | `Bayar Pemasok` |
| CashEntry | `Kas` (kasir open/close) |
| TaxRate | `_config.tax_rate` |
| AuditEntry | `_audit` (hash chain) |
| Settings | `_config`, `_meta` |
| Recipe (founder decision) | `Resep` (F&B) |
| Note, Task, Outbound message | `Catatan`, `Tugas`, `Pesan Keluar` |
