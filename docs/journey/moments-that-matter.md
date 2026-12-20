# Moments That Matter

> The 8 moments that make or break Stockbox adoption, derived from `journey-map.md`. Each one has explicit design implications for Step 2 (flows) and Step 4 (design system).

| # | Moment | Stage | Persona most affected | Risk if it fails |
|---|---|---|---|---|
| 1 | "Is it safe to give access?" | Sign in | Sari, Hendra | Abandon at consent |
| 2 | "One click built my whole system" | Build database | All | No delight → no motivation for setup work |
| 3 | "My products are in, finally" | Customize | Sari, Dinda | Abandon during data entry |
| 4 | "I can see it in my own spreadsheet" | First data | Raka, Hendra | No trust → doesn't rely on it |
| 5 | "A voice note recorded my sale" | Daily ops | Sari, Hendra | Falls back to paper notebook |
| 6 | "Stockbox warned me before I ran out" | Insights | All | No perceived value → no upgrade |
| 7 | "I know which staff did what" | Invite staff | Raka, Hendra | Won't let staff use it → stays single-user |
| 8 | "My assistant handled it for me" | Daily ops → Insights | Sari, Hendra, Dinda | Assistant feels like a chatbot, not a helper → WhatsApp channel unused |

---

## 1. Consent without fear
- **Design implications:** Pre-consent explainer screen in Bahasa with an illustration of "Stockbox can only open files it created". Request only `drive.file` + identity. Show the signed-in Google account on every screen header.
- **Flow (Step 2):** Sign-in flow includes the explainer + a "wrong account?" escape.
- **Measure:** Consent completion rate.

## 2. One-click build delight
- **Design implications:** Template cards with real-looking previews; optional single-sentence Gemini wizard; honest progress steps ("Membuat tab Produk… Membuat dashboard…"); success screen with two big buttons: *Buka di Google Sheets* / *Mulai isi produk*.
- **Flow:** Build database flow ends in success screen, never in an empty list.
- **Measure:** Time-to-database, % sign-ins who build.

## 3. Painless product entry
- **Design implications:** Three entry modes side by side: *Satu per satu*, *Tempel dari spreadsheet/CSV*, *Foto daftar harga (Gemini)*. Validation preview before import. "Info tambahan" wording for custom fields. Autosave drafts.
- **Flow:** Customize flow with import preview + error fixing.
- **Measure:** Products added in first session; import error rate.

## 4. Visible sheet truth
- **Design implications:** Persistent sync indicator ("Tersimpan di Google Sheets ✓ 2 dtk lalu") linking to the exact tab/row; protected headers; tamper detection banner with one-tap *Perbaiki*.
- **Flow:** Edge flows for tampered schema and revoked access.
- **Measure:** % users who open the sheet in week 1; repair success rate.

## 5. Voice note → recorded transaction
- **Design implications:** `VoiceNoteBubble` + `DraftActionCard` components; confirmation shows parsed items, quantities, price, customer, payment method; one-tap ✅ / edit / batal; undo window.
- **Flow:** WhatsApp flow (both official and unofficial providers) + dashboard chat.
- **Measure:** Draft confirmation rate; edit-before-confirm rate (proxy for accuracy).

## 6. Proactive warning
- **Design implications:** Low-stock alert with "days of stock left" and a one-tap *Buat PO*; daily 07:00 WIB WhatsApp briefing (opt-in); notification preferences to avoid spam.
- **Flow:** Alerts + briefing flow; insight → PO flow.
- **Measure:** Insight → action rate; stockouts avoided (self-reported).

## 7. Staff accountability
- **Design implications:** Role presets with plain descriptions; audit log as a human-readable timeline; staff never need edit access to the spreadsheet.
- **Flow:** Invite staff flow; audit viewer.
- **Measure:** % Pro accounts with ≥ 1 staff; staff weekly active rate.

## 8. The assistant handled it
- **Example:** Pak Hendra sends "ingatkan saya tagih Warung Bu Ani hari Senin" — on Monday 08:00 the assistant reminds him, shows Rp 1.250.000 still owed, and offers a ready-to-send payment reminder; he taps *Kirim* and it goes out.
- **Design implications:** Tiered autonomy made visible — notes and reminders are saved instantly with an *Urungkan* (undo) link; anything touching stock or money shows a `PlanCard` listing every step and total before one ✅; messages to customers always show a preview and need the owner's *Kirim*. The assistant always says what it did and where it is saved (tab name).
- **Flow (Step 2):** WhatsApp flows for notes/reminders, receipt-photo payment matching, multi-step plan approval, and customer messaging with opt-in.
- **Measure:** reminders created per active owner per week; plan approval rate; % of overdue invoices with a reminder sent; undo rate (proxy for wrong actions).
