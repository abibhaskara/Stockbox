# Riskiest Assumptions & Validation Plan

> **Founder decision 2026-12-21:** build on these assumptions without waiting for interviews. They are no longer a gate for Step 5. Validate them with the 5 pilot stores instead (Step 20.4), and use their real voice notes for the A4 eval set.

> Validate before or in parallel with Step 4 (design system). Target: **5 interviews** with real UMKM owners (at least one per persona), 30–45 min each, in person or WhatsApp video call.

## Riskiest assumptions (ranked: impact × uncertainty)

| # | Assumption | If wrong… | How to validate | Signal of "true" |
|---|---|---|---|---|
| A1 | UMKM owners are comfortable granting Google Drive access to a new app | Sign-in drop-off kills the funnel | Show consent screen mock in interview; ask them to think aloud | ≥ 4/5 would continue after explainer |
| A2 | "Data stays in your own Google Sheet" is a meaningful trust/selling point | Core positioning is weak | Ask: "What worries you about apps that store your business data?" Present 3 value props, ask to rank | Data ownership ranked top-2 by ≥ 3/5 |
| A3 | Owners will record transactions via WhatsApp voice notes | Key differentiator unused | Ask them to record a sample sale as a voice note; observe phrasing | ≥ 3/5 prefer voice over typing |
| A4 | Gemini can reliably parse Indonesian voice notes with local slang, brand names, and mixed units ("2 dus", "setengah kilo", "goceng") | Wrong drafts → distrust | Collect the voice notes from A3 as eval data for Step 16 | ≥ 85% correct drafts on collected samples |
| A5 | Owners will pay Rp 50–150 rb/month after free tier | Business model fails | Van Westendorp price questions; ask what they pay now for POS/apps | Acceptable range overlaps proposed Pro price |
| A6 | Staff can be onboarded with Google accounts | Multi-user feature blocked | Ask how many staff have Gmail and smartphones | ≥ 70% of staff have both |
| A7 | Using the unofficial WhatsApp gateway (bring your own number) is acceptable to users after risk disclosure | Legal/support burden, bans | Show the consent text; ask if they'd still choose it and why | Clear understanding of ban risk by all who choose it |
| A8 | Sheets performance is acceptable at typical UMKM scale (≤ 2k products, ≤ 50k movements/year) | Slow app, quota errors | Technical spike in Step 9 with synthetic data | p95 read < 1.5 s |

## Interview script (Bahasa Indonesia)

**Pembukaan (3 menit)**
> Terima kasih sudah meluangkan waktu. Kami sedang membangun alat untuk membantu usaha kecil mencatat stok dan keuangan. Tidak ada jawaban benar atau salah — kami ingin belajar dari pengalaman Bapak/Ibu. Boleh kami rekam percakapan ini untuk catatan internal saja?

**Bagian 1 — Tentang usaha (7 menit)**
1. Boleh ceritakan usaha Bapak/Ibu? Jual apa, sudah berapa lama, berapa karyawan?
2. Berapa banyak jenis barang yang dijual? Ada ukuran/warna/varian?
3. Siapa saja yang mencatat penjualan dan stok setiap hari?

**Bagian 2 — Cara sekarang (10 menit)**
4. Bagaimana cara Bapak/Ibu mencatat stok dan penjualan sekarang? Boleh tunjukkan?
5. Kapan terakhir kali barang habis tanpa disadari? Apa yang terjadi?
6. Bagaimana Bapak/Ibu tahu usaha ini untung atau tidak bulan ini?
7. Ada pelanggan yang bayar belakangan (bon/kasbon)? Bagaimana mencatatnya?
8. Aplikasi apa saja yang pernah dicoba untuk usaha? Kenapa berhenti/lanjut? Berapa biayanya?

**Bagian 3 — Kepercayaan & data (7 menit)** *(A1, A2)*
9. Apa yang Bapak/Ibu khawatirkan kalau data usaha disimpan di aplikasi?
10. *(Tunjukkan layar izin Google)* Kalau muncul layar ini, apa yang Bapak/Ibu pikirkan? Apakah akan lanjut?
11. Dari tiga hal ini, mana yang paling penting: (a) data tetap milik Anda di Google Sheets, (b) murah, (c) bisa lewat WhatsApp?

**Bagian 4 — WhatsApp & suara (8 menit)** *(A3, A4, A7)*
12. Coba kirim pesan suara seolah-olah mencatat penjualan barusan, seperti bicara ke karyawan.
13. Coba juga pesan suara untuk barang masuk dari supplier.
14. Kalau ada pilihan memakai nomor WhatsApp sendiri, tapi ada risiko nomor diblokir WhatsApp — apakah tetap mau? Kenapa?

**Bagian 5 — Karyawan (3 menit)** *(A6)*
15. Apakah karyawan punya HP sendiri dan akun Gmail?
16. Hal apa yang tidak boleh dilihat atau diubah karyawan?

**Bagian 6 — Harga (5 menit)** *(A5)*
17. Pada harga berapa per bulan alat ini terasa *terlalu murah* sampai Anda ragu kualitasnya?
18. Pada harga berapa terasa *murah / sepadan*?
19. Pada harga berapa mulai terasa *mahal tapi masih dipertimbangkan*?
20. Pada harga berapa *terlalu mahal* sehingga tidak akan membeli?

**Penutup (2 menit)**
> Ada yang ingin Bapak/Ibu tambahkan? Boleh kami hubungi lagi untuk mencoba versi awal Stockbox secara gratis?

## After interviews
- Record findings in `docs/journey/interview-findings.md` (one section per interview + synthesis table per assumption).
- Update personas and journey scores; mark personas as **validated** where evidence supports them.
- Hand voice-note samples (with consent) to Step 16 eval set (`packages/assistant/evals/`).
