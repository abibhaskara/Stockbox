# Stockbox — Identitas Brand

> Sumber visual: halaman **Brand** di `docs/design-system/stockbox-design-system.figcraft`.
> Warna diturunkan dari spesifikasi logo Stockbox yang diberikan founder (2026-12-19).

## 1. Logo

Logo terdiri dari simbol **huruf S + kubus** dan wordmark **STOCK**BOX dengan subteks. Huruf S dibentuk dua lengkung yang mengapit kubus isometrik — kubus = kotak stok, S = Stockbox.

| Elemen | Nama warna | HEX |
|---|---|---|
| Ikon – lengkung utama huruf S | Vibrant Teal Green | `#00A682` |
| Ikon – faset kanan atas | Medium Emerald | `#059465` |
| Ikon – faset kiri bawah | Deep Forest Teal | `#0F624A` |
| Kubus – sisi atas | Pale Mint | `#9AF0C6` |
| Kubus – sisi kiri | Soft Seafoam | `#6CE5B2` |
| Kubus – sisi bawah | Bright Teal | `#12B398` |
| Teks "STOCK" | Dark Forest Green | `#104C29` |
| Teks "BOX" | Bright Emerald | `#12B576` |
| Subteks | Charcoal Gray | `#4D4D4D` |
| Latar | Pure White | `#FFFFFF` |

**Aturan logo**
- Ruang kosong di sekeliling logo minimal setinggi huruf S pada simbol.
- Jangan mengubah warna, memutar, meregangkan, memberi bayangan, atau menaruh logo di atas foto yang ramai.
- Di latar gelap (`brand/950 #062C23`): "STOCK" putih, "BOX" `#6CE5B2`.
- Ukuran minimum: simbol 24px (favicon/ikon), logo lengkap 96px lebar.
- File logo (folder `brand/logo/`):
  - `stockbox-logo-transparant.png` — file asli dari founder (simbol, 2000×2000, transparan).
  - `stockbox-symbol.svg` — versi vektor, direkonstruksi dari PNG asli (bentuk cocok 99,7%). Pakai ini untuk web, favicon, ikon aplikasi. Geometri: simetris titik, sudut isometrik 60°, lengkung = lingkaran r 428,5 (skala 2000px).
  - `stockbox-symbol-white.svg` — versi satu warna putih untuk latar foto/berwarna.
- Di FigCraft: komponen `Logo/Symbol` dan `Logo/Lockup` (simbol + wordmark) di halaman Brand; TopBar sudah memakai `Logo/Symbol`.

## 2. Warna UI — palet `brand/*`

Palet 11 tingkat disusun dari warna logo; 200, 300, 400, 500, 600 dan 800 adalah warna logo itu sendiri.

| Token | HEX | Kontras vs putih | Dipakai untuk |
|---|---|---|---|
| `brand/50` | `#EDFDF6` | — | Latar lembut, hover baris, kotak "Lakukan" |
| `brand/100` | `#D2FAEA` | — | Badge, item menu aktif |
| `brand/200` | `#9AF0C6` | — | Ilustrasi (= kubus atas) |
| `brand/300` | `#6CE5B2` | — | Ilustrasi, aksen di latar gelap (= kubus kiri) |
| `brand/400` | `#12B398` | 2,65 | **Primary di Dark mode** (teks `brand/950`, 5,7:1) |
| `brand/500` | `#00A682` | 3,10 | **Warna brand utama**: logo, ilustrasi, ikon besar, grafik |
| `brand/600` | `#059465` | 3,87 | Focus ring, grafik seri 1 |
| `brand/700` | `#007A61` | 5,31 | **Primary di Light mode**: tombol, link, teks hijau |
| `brand/800` | `#0F624A` | 7,33 | Teks di atas latar hijau muda |
| `brand/900` | `#0D4D3B` | 9,80 | Teks aksen |
| `brand/950` | `#062C23` | 15,08 | Teks di tombol (Dark), latar gelap brand |

**Kenapa tombol tidak memakai `#00A682`?** Teks putih di atas `#00A682` hanya 3,1:1 — gagal WCAG AA (perlu 4,5:1 untuk teks). `brand/700` memakai hue yang sama tapi lebih gelap, sehingga lolos (5,3:1) dan tetap terasa "Stockbox".

Pemetaan ke variabel Theme (lihat `docs/design-system/tokens.tailwind.css`):
`primary` = brand/700 (Light) · brand/400 (Dark) · `ring` = brand/600 · brand/500 · `accent` = brand/50 · `chart-1` = brand/600 · brand/400.
Semua 44 pasangan warna lolos AA — `docs/design-system/contrast.md`.

**Status "sukses"** tetap memakai `success` (hijau `#15803D`, hue lebih kekuningan) — bukan warna brand — dan selalu disertai ikon atau teks, supaya tidak tertukar dengan elemen brand.

## 3. Tipografi

**Poppins** untuk seluruh aplikasi (pilihan founder). Regular 400 untuk isi, Medium 500 untuk tombol/label/tab, SemiBold 600 untuk judul, Bold 700 untuk angka besar dan H1. Skala lengkap: `docs/design-system/typography.css`.
Poppins tidak punya angka tabular → kolom angka selalu rata kanan.

## 4. Nada bahasa (ringkas)

Bahasa Indonesia sehari-hari yang sopan, pakai "Anda". Singkat, konkret, menyebut angka dan tempat data disimpan ("Tersimpan di tab Penjualan"). Tidak menyalahkan pengguna; pesan error selalu memberi langkah perbaikan. Detail lengkap akan ada di `docs/design-system/content.md`.

## 5. Yang masih dibutuhkan

- [x] File logo asli → `brand/logo/stockbox-logo-transparant.png`; versi vektor `stockbox-symbol.svg`
- [x] Font wordmark: **Poppins Bold** (keputusan founder, 20 Des 2026)
- [ ] Export ikon: favicon 16/32/48, PWA 192/512 (maskable), ikon add-on Google Sheets 128×128 — dibuat dari `stockbox-symbol.svg` di Step 20.2
