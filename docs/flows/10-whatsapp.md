# Flow 10 — WhatsApp asisten pribadi

Journey stages: **6 Daily ops, 7 Insights, 10 Retain**. Tiered autonomy (ADR-008): tier 1 = auto with undo; stock/money = one confirm; messages to customers = owner approval.

```mermaid
flowchart TD
  S["Pengaturan > WhatsApp"] --> M{"Pilih cara"}
  M -- "Nomor resmi Stockbox (disarankan)" --> O1["Simpan nomor Stockbox, kirim 'halo'"]
  M -- "Nomor sendiri (gateway tidak resmi)" --> O2["Peringatan risiko blokir → setuju → pindai QR gateway"]
  O1 --> OTP["Kode OTP di web → nomor terhubung"]
  O2 --> OTP
  OTP --> DB["Pilih toko default"]
  DB --> IN["Pesan masuk: teks / suara / foto"]
  IN --> C{"✦ Maksud"}
  C -- "Catatan / pengingat" --> T1["Langsung dicatat + 'Batalkan'"]
  C -- "Jual / barang datang / bayar" --> T2["Ringkasan → balas ✅ untuk simpan"]
  C -- "Foto bukti transfer" --> T3["Cocokkan ke nota belum dibayar → ✅"]
  C -- "Tugas banyak langkah" --> T4["Rencana langkah → satu ✅"]
  C -- "Kirim pesan ke pelanggan" --> T5["Draf pesan → pemilik setuju → terkirim (pelanggan sudah opt-in)"]
  C -- "Tanya" --> T6["Jawaban singkat + link ke laporan"]
  T2 --> W["Ditulis ke Sheets"]
  T3 --> W
  T4 --> W
  CRON["Tiap pagi"] --> BR["Ringkasan: jualan kemarin, stok hampir habis, belum dibayar"]
  AL["Stok habis / angka aneh"] --> NT["Pesan peringatan"]
```

Commands also accepted: `stok`, `jual`, `beli`, `laporan`, `bantuan`, plus free text.
Screens: WhatsApp settings + OTP (**to design**), risk consent (**to design**).
