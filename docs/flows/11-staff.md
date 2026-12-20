# Flow 11 — Undang staf & peran

Journey stage: **8 Invite staff**. Roles per store: Pemilik, Admin, Staf, Kasir, Lihat saja.

```mermaid
flowchart TD
  A["D08 Pengaturan > Tim"] --> B["+ Undang: email Google atau nomor WA"]
  B --> R["Pilih peran"]
  R --> S["Undangan terkirim (link berlaku 7 hari)"]
  S --> T["Staf buka link → Masuk dengan Google (Flow 01)"]
  T --> U{"Peran"}
  U -- "Kasir" --> K["Langsung ke Kasir app (Flow 08)"]
  U -- "Staf" --> SF["Catat jualan & barang datang; tidak lihat untung"]
  U -- "Admin" --> AD["Semua kecuali paket & hapus toko"]
  U -- "Lihat saja" --> VO["Laporan saja"]
  A --> X["Cabut akses → sesi berakhir, file Sheets tidak dibagikan lagi"]
```

Screens: D08 (Tim section), invite form (**to design**), accept-invite (**to design**).
