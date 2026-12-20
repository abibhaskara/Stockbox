# Flow 01 — Discover → Sign in → first run

Journey stages: **1 Discover, 2 Sign in**. Surfaces: landing page, web app, Sheets add-on menu.

Rules:
- Only Google sign-in. Scope `drive.file` (Stockbox can open only files it created) + `openid email profile`.
- Explain consent in plain Bahasa **before** the Google redirect.
- Show which Google account is signed in on every first-run screen.

```mermaid
flowchart TD
  A["Landing page / Workspace Marketplace / teman kirim link"] --> B{"Dari mana?"}
  B -- "Web" --> C["01 Masuk — tombol 'Masuk dengan Google'"]
  B -- "Sheets: Ekstensi > Stockbox > Buka Stockbox" --> C2["Sidebar: kartu Masuk"]
  C --> D["Penjelasan izin: 'Stockbox hanya bisa membuka file yang dibuatnya sendiri'"]
  C2 --> D
  D --> E["Layar izin Google"]
  E -- "Izinkan" --> F{"Akun sudah punya database?"}
  E -- "Tolak / tutup" --> X["Layar: 'Izin dibutuhkan untuk membuat file Anda' + Coba lagi"]
  X --> D
  F -- "Belum" --> G["Flow 02 — Buat database"]
  F -- "Sudah 1" --> H["Beranda database itu"]
  F -- "Sudah >1" --> I["Flow 04 — Pilih toko"]
  F -- "Diundang sebagai staf" --> J["Flow 11 — Terima undangan"]
```

Screens: `01 Masuk` (mobile), sidebar sign-in card (**to design**), consent explainer (**to design**), permission-denied state (**to design**).
Metric: sign-in success rate ≥ 90 % of people who press "Masuk".
