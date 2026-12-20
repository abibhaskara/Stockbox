# Flow 09 — Asisten (Gemini) di web & sidebar

Journey stage: **7 Insights**. Surfaces: D07, S07, `06 Asisten` (mobile). AI marked only with the small ✦ icon.

```mermaid
flowchart TD
  A["Asisten: ketik atau suara"] --> B{"Jenis permintaan"}
  B -- "Tanya" --> Q["Jawaban berisi angka + grafik kecil + 'dari tab Penjualan'"]
  B -- "Catat" --> D["Kartu draf: isi yang akan ditulis"]
  D --> D1{"Pilihan"}
  D1 -- "Simpan" --> W["Ditulis ke Sheets + bisa dibatalkan"]
  D1 -- "Ubah" --> D
  D1 -- "Batal" --> X["Tidak ada yang ditulis"]
  B -- "Tidak paham" --> F["'Maaf, belum paham' + contoh pertanyaan"]
  Q --> S["Saran lanjutan (chip)"]
```

Rule: nothing is written without the user pressing Simpan; numbers always cite the tab they came from.
Screens: D07, S07, `06 Asisten`.
