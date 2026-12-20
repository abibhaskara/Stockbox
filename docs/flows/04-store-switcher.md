# Flow 04 — Pilih toko (one account, many databases)

Journey stage: **3 Build database** (second store) and every session start. Pattern borrowed from Fixeets' workspace picker.

```mermaid
flowchart TD
  A["Buka Stockbox"] --> B{"Jumlah toko"}
  B -- "1" --> H["Langsung ke Beranda"]
  B -- ">1" --> L["Daftar toko: nama, peran saya, paket"]
  L --> H
  H --> S["Nama toko di header ▾"]
  S --> L
  L --> N["+ Buat toko baru → Flow 02"]
  SB["Sidebar di file Sheets"] --> K{"File ini file Stockbox?"}
  K -- "Ya" --> H2["S01 Beranda toko ini"]
  K -- "Bukan" --> L2["Daftar toko + 'Buka file toko' ↗"]
```

Rule: the sidebar always works on the file it is opened in; switching stores in the sidebar opens that store's file in a new tab.
Screens: store list (**to design**, web + sidebar), header switcher (in D01 top bar).
