# Stockbox design principles

> **Founder approval:** Approved 2026-12-21 (design system: tokens, components, principles, content, patterns).

> For non-technical Indonesian shop owners on mid-range Android phones, a 300 px Sheets sidebar, a desktop web app and a cashier tablet. Apply in this order when two principles conflict.

## 1. Bahasa sehari-hari dulu (everyday words first)
Write like a shopkeeper talks: *nota, untung, belum dibayar, barang datang, modal barang*. Never show *Gemini, database, sinkronisasi, SKU, invoice, piutang, HPP*. Money is always `Rp 12.500`; dates `20 Des`. If a word needs a tooltip, pick another word.
*Test:* could Bu Sari read the screen aloud to her mother without stumbling?

## 2. Satu layar, satu tugas (one screen, one job)
Each screen has one primary button. Top-level navigation has at most 6 items; analytics and rare settings live one level down. No decorative labels ("Baru", "Disarankan"), no helper text that repeats the label. Status badges stay only when they drive a decision (Habis, Belum dibayar, Lunas).
*Learned from Fixeets:* ~25 nav items and English jargon overwhelm small owners.

## 3. Periksa sebelum menyimpan (confirm before commit)
Anything that changes stock or money is shown as a draft first — from a form, the assistant or WhatsApp. Low-risk things (notes, reminders) save instantly with *Batalkan*. Destructive actions need a dialog that names exactly what will change. Nothing ever deletes the user's sheet data in bulk.

## 4. Angka dulu (numbers first)
Lead with the number the owner came for (untung hari ini, sisa stok, total belum dibayar), large and right-aligned in lists. Charts are small and support the number; they never replace it. Every assistant answer says which tab its numbers came from.

## 5. Datanya milik Anda (your data stays yours)
The spreadsheet is the source of truth and always one click away (*Buka di Sheets ↗*). Never hide where data lives, never lock it in. Downgrading or leaving never deletes data.

## 6. Bisa dengan satu jempol (one-thumb operable)
Touch targets ≥ 44 px on phone and tablet; primary action at the bottom on mobile and in the sidebar; steppers instead of typing for quantities; works on slow 4G and keeps cash sales going offline (Kasir).

## 7. AI cukup ditandai kecil (AI is marked, not shouted)
Anything automated or suggested by AI gets a small ✦ sparkles icon (14–16 px, `color/info`) next to it. No AI banners, no "powered by" labels.
