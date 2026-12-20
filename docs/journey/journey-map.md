# Stockbox — Customer Journey Map

> **Founder approval:** Approved by founder on 2026-12-20.
> Inputs: `personas.md`. Feeds: Step 2 (flows & IA), Step 4 (design system).
> Surfaces: **Web** (Next.js PWA) · **Sidebar** (Google Sheets add-on) · **WA** (WhatsApp) · **Sheet** (the spreadsheet itself).

## North-star metrics

| Metric | Definition | Target (beta) |
|---|---|---|
| Time-to-database | Sign-in → spreadsheet created | < 2 min |
| Time-to-first-product | Sign-in → first product saved | < 5 min |
| **Activation** | ≥ 10 products **and** ≥ 1 transaction within 7 days | ≥ 40% of sign-ups |
| Habit | Active ≥ 4 of 7 days in week 2 | ≥ 25% of activated |
| AI value | ≥ 1 Gemini answer or confirmed draft per active week | ≥ 50% of weekly actives |
| Conversion | Free → paid within 60 days | ≥ 5% |
| Retention | Paid month-3 retention | ≥ 70% |

## Journey overview

```mermaid
flowchart LR
  A[Discover] --> B[Sign in] --> C[Build database] --> D[Customize] --> E[First data and sync]
  E --> F[Daily operations] --> G[Insights with Gemini] --> H[Invite staff] --> I[Upgrade] --> J[Retain and refer]
  G -. habit loop .-> F
```

---

## Stage 1 — Discover

- **User goal:** Find a simple, cheap way to stop losing track of stock and money.
- **Actions:** Sees a TikTok/Instagram Reels demo, hears from a fellow UMKM in a WhatsApp community, searches "aplikasi stok barang gratis", finds Stockbox in the Google Workspace Marketplace.
- **Touchpoints:** Social ads/content, UMKM communities, Marketplace listing, landing page.
- **Thoughts & emotions:** "Another app? Will my data be safe? Is it really free?" — curious but skeptical (😐).
- **Pain points:** Too many POS/ERP apps that feel expensive or complicated; fear of losing data if the startup closes.
- **Opportunities:** Lead with "your data stays in your own Google Sheet — you keep it forever"; 30-second demo of *one click → full dashboard*; WhatsApp voice-note demo; Bahasa-first messaging; testimonials from similar shops.
- **Success metric:** Landing → sign-in click-through ≥ 8%.

## Stage 2 — Sign in

- **User goal:** Get in quickly without creating yet another password.
- **Actions:** Taps "Masuk dengan Google", picks account, reviews the consent screen, lands in the app.
- **Touchpoints:** Web (or Sidebar install from Marketplace).
- **Thoughts & emotions:** "Why does it want access to my Drive?" — hesitation at consent (😟).
- **Pain points:** Google consent screens look scary; users with several Gmail accounts pick the wrong one; Sari may not remember her Gmail password.
- **Opportunities:** Explain consent *before* redirect in plain Bahasa ("Stockbox hanya bisa membuka file yang dibuatnya sendiri"); minimal scope (`drive.file`); show which account is signed in prominently.
- **Success metric:** Consent completion ≥ 85%.

## Stage 3 — Build database

- **User goal:** Get a working system set up without configuring anything.
- **Actions:** Picks a template (Retail / F&B / Fashion / Light manufacturing / Blank), optionally tells Gemini about the business ("Ceritakan bisnis Anda"), names the database, waits a few seconds, sees the new spreadsheet + dashboard.
- **Touchpoints:** Web onboarding stepper; Sheet (opens in new tab); Sidebar.
- **Thoughts & emotions:** "Wow, it made it for me!" — the first **moment of delight** (😃). Or confusion if it takes too long.
- **Pain points:** Unsure which template fits; empty sheets feel intimidating; slow creation feels broken.
- **Opportunities:** Gemini suggests the template and categories from a one-sentence description; progress animation with honest steps; offer "isi data contoh" sample data to explore; show the link to the real spreadsheet ("data Anda ada di sini").
- **Success metric:** Database created < 10 s; ≥ 90% of sign-ins create a database.

## Stage 4 — Customize

- **User goal:** Make the system match *my* products and the way I talk about them.
- **Actions:** Adjusts categories, adds labels (e.g. *best seller*, *promo*, *titipan*), units (pcs, kg, pack, dus), custom fields (e.g. expiry date, size, supplier code), then adds products one by one, by paste, or by CSV import.
- **Touchpoints:** Web (desktop for Raka/Dinda, phone for Sari); Sidebar for quick edits; WA ("tambah produk ...").
- **Thoughts & emotions:** "This takes time…" — effort dip (😐); pride when the list looks organized (🙂).
- **Pain points:** Typing hundreds of products on a phone is painful; doesn't understand what "custom field" means; afraid of breaking the sheet.
- **Opportunities:** Paste from existing sheet / CSV with validation preview; photo of a price list → Gemini extracts products; plain-language labels ("Info tambahan" instead of "custom field"); protected header rows so the sheet can't break.
- **Success metric:** Median products added in first session ≥ 10.

## Stage 5 — First data & sync

- **User goal:** Trust that what I enter in the app is really in my spreadsheet (and vice versa).
- **Actions:** Records initial stock (*stok awal*), opens the spreadsheet and sees the rows; maybe edits a cell by hand and checks the app.
- **Touchpoints:** Web, Sheet, Sidebar.
- **Thoughts & emotions:** "Is it really saved?" → "Oh, it's right there" — **trust moment** (🙂).
- **Pain points:** Sync delays create doubt; manual edits in the sheet that break the format; confusion between tabs.
- **Opportunities:** Visible "Tersimpan di Google Sheets ✓" status with a link to the exact tab; tamper detection + one-tap repair; friendly tab names in Bahasa.
- **Success metric:** ≥ 70% record opening stock on day 1.

## Stage 6 — Daily operations

- **User goal:** Record sales, purchases and stock movements in seconds, in the middle of a busy day.
- **Actions:** Stock in when goods arrive, sales/credit sales, payments received, purchase orders to suppliers, adjustments for damage/expiry.
- **Touchpoints:** **WA** voice notes and photos (Sari, Hendra), Web on phone (Dinda, staff), Sidebar (Raka at his laptop), Sheet.
- **Thoughts & emotions:** Busy and impatient (😤 if slow); relief when a voice note "just works" (😃).
- **Pain points:** No time to open an app with a customer waiting; bad signal; forgetting to log things; staff entering wrong data.
- **Opportunities:** **WhatsApp personal assistant** — voice note → Gemini draft → ✅ confirm; "catat: …" notes and "ingatkan saya …" reminders saved instantly with undo; forward a transfer-receipt photo → payment matched to the invoice; multi-step requests ("cek stok yang hampir habis lalu buat PO ke supplier biasa") approved with one tap; quick actions on home screen; roles so staff only see what they need; reversing entries instead of deletes (audit trail).
- **Success metric:** Median time to record a sale ≤ 20 s (WA or Web).

## Stage 7 — Insights with Gemini

- **User goal:** Know what to do next — what to restock, what's selling, whether I'm making money.
- **Actions:** Opens dashboard, reads Gemini insight cards, asks questions ("Minggu ini barang apa yang paling laku?"), receives the daily WhatsApp briefing at 07:00, acts on a restock suggestion (creates a PO).
- **Touchpoints:** Web dashboard, Sheet `Dashboard` tab, Sidebar chat, WA briefing and alerts.
- **Thoughts & emotions:** "It tells me things I didn't know" — **aha moment** (😃); distrust if numbers look wrong (😠).
- **Pain points:** AI numbers that don't match the sheet; generic advice; too many notifications.
- **Opportunities:** Every answer cites the source tab and period; insights with one-tap actions ("Buat PO"); the assistant drafts payment reminders to customers who owe money and sends them after the owner approves; customer profiles with tags and history ("Budi biasanya beli apa?"); notification preferences; label AI output clearly.
- **Success metric:** ≥ 50% of weekly actives use Gemini; insight → action rate ≥ 15%.

## Stage 8 — Invite staff

- **User goal:** Let staff record things without giving them access to everything (especially money).
- **Actions:** Invites staff by email, chooses a role (admin, kasir, gudang, viewer), staff accept and sign in; owner reviews the activity log.
- **Touchpoints:** Web (members screen), staff's phones, WA for staff.
- **Thoughts & emotions:** Worried about theft or mistakes (😟) → in control (🙂).
- **Pain points:** Staff without Gmail; staff editing the spreadsheet directly; owner can't see who changed what.
- **Opportunities:** Simple role presets with plain descriptions; audit log readable as a timeline ("Andi mencatat stok keluar 5 pcs, 14:02"); staff don't need edit access to the sheet.
- **Success metric:** ≥ 30% of Pro accounts invite ≥ 1 staff.

## Stage 9 — Upgrade

- **User goal:** Pay only when it's clearly worth it, with a payment method I already use.
- **Actions:** Hits a limit (products, Gemini requests, 2nd database, WhatsApp), compares plans, pays via QRIS / VA / e-wallet.
- **Touchpoints:** Web paywall, WA reminder, email receipt.
- **Thoughts & emotions:** "Is it worth it?" (🤔) → OK if value already felt (🙂); annoyed if blocked mid-task (😠).
- **Pain points:** Limits hit at a bad moment; no credit card; fear of auto-renew surprises.
- **Opportunities:** Soft limits with warning before hard block; never lock users out of their own data (the sheet always stays theirs); QRIS and monthly plans; show value delivered ("Bulan ini Stockbox mencegah 6 kali kehabisan stok").
- **Success metric:** Paywall → paid ≥ 10%.

## Stage 10 — Retain & refer

- **User goal:** Keep the business running smoothly and grow (more outlets, more products).
- **Actions:** Uses weekly reports, builds a second database for a new business/outlet, recommends Stockbox to UMKM friends.
- **Touchpoints:** WA briefing, monthly report, referral link, community.
- **Thoughts & emotions:** "This is part of how I run my shop" (😊).
- **Pain points:** Outgrowing features (multi-warehouse, production, marketplace sync); data getting large and slow.
- **Opportunities:** Phase 2 roadmap visibility; referral credit (free month); monthly "rapor bisnis" PDF to share; performance work on big sheets.
- **Success metric:** Paid month-3 retention ≥ 70%; ≥ 10% of new sign-ups from referrals.

---

## Persona journeys

Scores: 1 = very negative, 5 = very positive.

### Bu Sari (warung, WhatsApp-first)

```mermaid
journey
  title Bu Sari - warung owner
  section Discover
    Sees TikTok demo from fellow UMKM: 3: Sari
  section Sign in
    Google consent screen: 2: Sari
  section Build database
    Picks Retail template with sample data: 5: Sari
  section Customize
    Types products on phone: 2: Sari
    Photo of price list becomes products: 4: Sari, Gemini
  section Daily operations
    Voice note records a credit sale: 5: Sari, Gemini
  section Insights
    Morning WhatsApp briefing lists low stock: 5: Sari, Gemini
  section Upgrade
    Hits product limit and pays with QRIS: 3: Sari
```

### Raka (F&B, 2 outlets, staff)

```mermaid
journey
  title Raka - F&B owner with two outlets
  section Discover
    Finds add-on in Workspace Marketplace: 4: Raka
  section Build database
    Picks F and B template: 5: Raka
  section Customize
    Imports raw materials from old sheet: 3: Raka
  section Invite staff
    Invites baristas as kasir role: 4: Raka
  section Daily operations
    Staff log stock usage at shift end: 4: Staff
    Reviews from sidebar inside the sheet: 5: Raka
  section Insights
    Asks Gemini which menu items lose money: 5: Raka, Gemini
  section Retain
    Waits for multi-outlet in Phase 2: 3: Raka
```

### Dinda (online reseller)

```mermaid
journey
  title Dinda - online reseller
  section Build database
    Picks Fashion template: 4: Dinda
  section Customize
    Adds labels and size colour variants: 3: Dinda
    Bulk pastes 250 SKUs: 4: Dinda
  section Daily operations
    Receives supplier stock from phone: 4: Dinda
    Checks stock via WhatsApp for resellers: 5: Dinda, Gemini
  section Insights
    Restock suggestion before 12.12 campaign: 5: Dinda, Gemini
  section Retain
    Wants marketplace sync: 2: Dinda
```

### Pak Hendra (small producer)

```mermaid
journey
  title Pak Hendra - snack producer
  section Build database
    Daughter builds Light manufacturing database: 4: Daughter
  section Daily operations
    Records raw material purchases from receipt photo: 4: Hendra, Gemini
    Credit sales to warungs: 4: Daughter
  section Insights
    Sees real cost per pack: 5: Hendra
    Weekly list of who still owes money: 5: Hendra, Gemini
  section Retain
    Needs production planning in Phase 2: 3: Hendra
```

---

## Emotional curve (all personas)

```mermaid
xychart-beta
  title "Average emotion by stage (1-5, hypothesis)"
  x-axis [Discover, SignIn, Build, Customize, FirstData, DailyOps, Insights, Staff, Upgrade, Retain]
  y-axis "Emotion" 1 --> 5
  line [3, 2.5, 4.5, 2.8, 3.8, 4, 4.6, 3.8, 3.2, 4.2]
```

The two dips — **Sign in (consent)** and **Customize (data entry effort)** — are the biggest drop-off risks and get priority in flows (Step 2) and design (Step 4).
