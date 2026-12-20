# Stockbox — Competitor teardown

> Status: 2026-12-20. Source: founder-provided screenshots of **Fixeets — Inventory Management with Sheets™** (Sheets add-on + web app), taken 20 Dec 2026. Claude did not log in to any account. Indonesian alternatives (Moka, Majoo, Olsera, Kasir Pintar, etc.) are listed at the bottom as *to research*; no facts about them are claimed here.

---

## 1. Fixeets — Inventory Management with Sheets™

### What it is
A Google Sheets Editor Add-on (Extensions → *Inventory Management with Sheets™* → Open app / Help) that builds an inventory template inside the user's spreadsheet, plus a full-screen web app on the same data and mobile apps (App Store / Google Play, reached through a QR code).

### Onboarding (observed)
1. Install the add-on → Extensions menu → **Open app**.
2. Sidebar shows **"Your inventories — Select a workspace"**: a list of inventories (e.g. *Bali*, *Main inventory*, each tagged *Standard*) and a big **+ Create a new inventory** button, plus *Sign out*.
3. Creating an inventory writes 5 tabs into the sheet: **Pemasok, Barang, Stok, Barang Masuk, Barang Keluar / Retur**, each with a coloured header band (red, orange, green, black), a "Tips: tambahkan … dari aplikasi Fixeets" row, typed column headers (Tт icon + dropdown) and an "Add 1000 more rows" control.
4. After that the user lands in the sidebar list (Items / Stock) and can open the web app.

There is no guided first-run (no sample data offered, no category suggestions). "Get started" exists in the web app nav but onboarding is mostly self-serve.

### Data model (from tab and column names)
| Tab | Columns seen |
|---|---|
| Pemasok | ID Pemasok, Perusahaan, Alamat Email, Telepon, Alamat, Kota, Kode Pos, Negara |
| Barang | ID Barang (auto, e.g. `gula-688`), Nama Barang, Deskripsi, Kategori, Harga Satuan, Mata Uang, Satuan, Barcode, ID Pemasok, Stok… |
| Stok | ID Barang, Nama Barang, Kategori, ID Pemasok, Jumlah, Satuan, Barcode, Lokasi, Valuation |
| Barang Masuk | Tanggal, ID Barang, Nama Barang, Kategori, Jumlah, Satuan, Harga Satuan, Mata Uang, Barcode, ID Pemasok, Lokasi |
| Barang Keluar / Retur | (outbound + returns; not opened in screenshots) |

Movement-based (inbound/outbound rows) with stock derived — the same ledger idea as Stockbox's Invariant 1. Optional modules add columns (order number, sale price, expiry date, batch number).

### Surfaces & navigation
- **Sidebar (≈300 px):** header with logo, "open on phone", refresh, avatar; search with barcode-scan icon; filter chips (Nama Barang, Lokasi, Kategori) + filter panel (Stock as of date, Group by, ID, Kategori, ID Pemasok, Lokasi → Apply); item cards (name, ID, qty + unit, ⋮); floating **+** button; bottom tab bar **Suppl. · Items · Stock · Analysis · Menu**; Menu opens a drawer that mirrors the web nav. Account menu: email, plan, **Language (EN)**, Sign out.
- **Web app:** left nav —
  - *Get started*
  - **Actions:** Suppliers, Items, Stock
  - **Analysis:** Overview, Stock analysis, Stock flow, Inbound analysis, Outbound analysis, Stock planning, Aging
  - **More:** Movements & Transfers (Movements, Transfers), Inventory count, Barcode / QR code, Warehouses / Shops
  - **Administration:** Sharing & Permissions, AI connector, Options & Modules, Subscription (PRO)
  - **Quick access:** Google Sheet ↗, Open on my phone ↗
  - **Resources:** Tutorial, Fixeets apps (New), Help
- Top bar: page title with icon, wide search with barcode scan, filter, tutorial, refresh, avatar.

### Screens worth noting
| Screen | What it does |
|---|---|
| Overview | 4 KPI cards (Stock value, Out of stock, Low stock, Orders in progress), Stock movements line chart (inbound vs outbound), Items on alert ("Everything's fine"), Latest movements |
| Stock | Table grouped by location, Stock + status pill (In stock), row actions ↓ in / ↑ out; header buttons **Inbound** (green) / **Outbound** (red) |
| Stock analysis / flow / inbound / outbound | KPI cards + trend chart + "sheet lines" table mirroring the tab |
| Stock planning | Item × day grid of projected stock, red when 0, threshold per item |
| Aging | Locked value, dormant items, distribution bars + donut (<30d, 30–90, 90–180, >180) |
| Inventory count | Theoretical vs counted vs variance, "Start an inventory" |
| Barcode / QR | Encode content or "My items", label size in mm, print |
| Warehouses / Shops | Network of warehouses; each warehouse is its own file with its own subscription ("Dedicated file") |
| Options & Modules | Toggles: purchase orders, max stock, kits, sale price, expiry dates, batch numbers, stock reservations, allow negative stock, email alerts (PRO); "Regenerate template" (deletes all sheets) |
| Sharing & Permissions | Collaborators per file |
| AI connector | **Claude connector** (MCP) included in plan — not a built-in assistant |
| Open on my phone | QR modal with Web App / App Store / Google Play tabs, URL, Open / Share |

### Empty states
Suppliers, Transfers and Inventory count show **faded sample rows** (e.g. "Northwind Supply", "A4 Paper") behind a primary CTA ("Create my first supplier", "Import suppliers", "New transfer"). It teaches what the table will look like without fake data in the sheet — a strong pattern.

### Pricing (seen 20 Dec 2026)
- **Standard** (current/free tier) and **Pro**.
- Pro: **US$11.98/month normal**, shown as US$5.99/month with a 50% launch code; billed yearly US$71.88 (normally US$143.76). EUR/USD toggle, monthly/yearly toggle.
- Pro includes: premium features, unlimited items, unlimited stock movements, team sharing, permissions management, **1 warehouse per subscription** (add more for a network), Claude connector.
- Pricing is **per warehouse** (a quantity stepper on the checkout).

**Implication for Stockbox:** Rp 199.000/month ≈ the same as Fixeets' *list* price, but Fixeets is usually discounted to half, and it is inventory-only. Stockbox must justify the price with what Fixeets lacks (sales/nota, QRIS, Kasir, WhatsApp assistant, profit) — and should be priced in rupiah with local payment, which Fixeets is not.

### Strengths to learn from
1. **Workspace picker** in the sidebar: one account → many inventories, each a file. Matches our "one account, many databases" decision.
2. **Ghost sample rows** in empty states.
3. **Open on my phone** QR from the sidebar — great bridge from desktop Sheets to Android.
4. **Modules as toggles** (expiry, batch, negative stock…) — keeps the base simple and adds columns only when turned on. Fits our industry-template idea.
5. Sheet tabs are visually distinct (coloured header band, frozen header, tips row) so the raw sheet stays usable.
6. **Stock as of date** filter, Stock planning grid, Aging, Inventory count — mature inventory analytics.
7. Barcode scan in search + label printing.
8. Same nav in sidebar drawer and web app — one mental model.

### Weaknesses / gaps Stockbox exploits
| Gap | Stockbox answer |
|---|---|
| **Inventory only** — no customers, no sales/invoice, no "belum bayar", no profit | O2C-lite (nota, piutang), R2R-lite (untung), customers |
| No payment collection | Nota link with **QRIS via Midtrans**; Kasir app |
| No POS / cashier mode | Separate **Kasir** PWA (K01–K05) |
| English UI with English jargon (*Inbound, Outbound, Aging, Variance, Theoretical*; even a French leftover "Regroupement") while sheet columns are Indonesian — mixed language | Bahasa-first plain copy (*Barang datang, Terjual, Untung, Belum bayar*) |
| Money shown as **"IDR480,000.00"** (US separators, decimals) | Format **Rp 480.000** everywhere |
| AI = external Claude connector; user needs a Claude account and knows what MCP is | Built-in Gemini assistant in sidebar, web and **WhatsApp**, voice notes |
| No WhatsApp at all | WhatsApp nota, reminders, daily briefing |
| No recipes/BOM for F&B | Resep with auto-deduction + unit conversion |
| Pricing in USD/EUR, per warehouse, card checkout | Rupiah, one price per store, QRIS / VA / e-wallet |
| Data-dense, many menus (≈25 nav items) — heavy for a warung owner | ≤6 top-level items; advanced analytics behind "Lihat semua" |
| "Regenerate template" deletes all data — dangerous button in settings | No destructive regenerate; repair/migrate without data loss |
| Onboarding has no guidance or sample data | One-sentence setup with Gemini, optional "isi data contoh" |

### Feed back into the journey map
- **Build database:** copy the workspace picker + coloured tabs; add sample data and Gemini-suggested categories (Fixeets has neither).
- **Customize:** use module toggles, but phrase them as questions ("Barang Anda ada tanggal kedaluwarsa?").
- **Daily ops:** keep ↓ Barang datang / ↑ Terjual as the two primary actions (Fixeets proves the pattern), plus nota.
- **Empty states:** adopt ghost sample rows in all list screens.
- **Invite staff / mobile:** "Buka di HP" QR in the sidebar header.
- **Upgrade:** compare against Fixeets' list price; show what's included in rupiah.

---

## 2. Indonesian alternatives — to research
Not yet studied (no screenshots, no verified facts). Candidates: POS/stock apps common with UMKM such as Moka, Majoo, Olsera, Kasir Pintar, iReap, and spreadsheet templates sold on marketplaces. For each: onboarding, data model, pricing in Rp, offline support, gaps. Needs either founder screenshots or public pages only.
