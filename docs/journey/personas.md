# Stockbox — Personas

> Status: **proto-personas** (assumption-based, 2026-12-19). Validate with 5 MSME interviews — see `assumptions.md`.
> Market: Indonesia (UMKM). Devices are Android-heavy; WhatsApp is the default business channel.

---

## 1. Bu Sari — the warung / minimarket owner

| | |
|---|---|
| **Business** | Warung sembako + small minimarket, 1 outlet, ~400 SKUs (rice, oil, snacks, cigarettes, household goods) |
| **Team** | Herself + 1 family member who keeps the shop on shift |
| **Revenue** | ~Rp 15–40 jt / month |
| **Current tools** | Paper *buku kas*, calculator, WhatsApp to order from distributors/sales reps, sometimes photos of the notebook |
| **Devices** | Mid-range Android (e.g. 4 GB RAM), no laptop; shares phone with family sometimes |
| **Tech comfort** | Low–medium: WhatsApp, TikTok, mobile banking, QRIS. Has a Gmail account (from Android setup) but has never opened Google Sheets |
| **Willingness to pay** | Low; free tier must be genuinely useful. Would pay ~Rp 25–50 rb/month if it clearly prevents losses |

**Top 3 pains**
1. Doesn't know what is running out until a customer asks — lost sales and emergency trips to the grosir.
2. Can't tell whether the shop is actually profitable; money for the shop and household mixes.
3. Suspects stock "leaks" (theft, spoilage, giving credit to neighbours — *bon/kasbon*) but has no proof.

**Jobs-to-be-done**
- "When the distributor's sales rep visits, I want to know exactly what to reorder, so I don't overbuy or run out."
- "At the end of the day, I want to know how much I really earned, so I can separate shop money from household money."
- "When a neighbour buys on credit, I want to record it quickly, so I don't forget who owes me."

**Design implications:** WhatsApp voice notes as the main input; huge tap targets; Bahasa only; no spreadsheet knowledge assumed; credit sales (*piutang*) matter from day one.

---

## 2. Raka — the F&B owner with two outlets

| | |
|---|---|
| **Business** | Coffee shop brand, 2 outlets in one city, ~60 menu items + ~80 raw materials (beans, milk, syrups, cups) |
| **Team** | 6 staff (4 baristas/cashiers on shifts, 1 outlet lead, 1 part-time admin) |
| **Revenue** | ~Rp 150–300 jt / month |
| **Current tools** | A POS app for sales (e.g. Moka/Pawoon-style), Google Sheets for stock opname, WhatsApp groups per outlet for stock requests |
| **Devices** | iPhone + MacBook; staff on Android |
| **Tech comfort** | High; already uses Google Sheets and some formulas |
| **Willingness to pay** | Medium–high (Rp 100–300 rb/month) if it saves admin time and reduces waste |

**Top 3 pains**
1. Raw-material stock across two outlets is always out of date; weekly *stock opname* takes hours and never matches.
2. Staff requests for stock happen in chaotic WhatsApp groups — nobody knows what was ordered or received.
3. Can't see margin per menu item; supplier prices change often.

**Jobs-to-be-done**
- "When a shift ends, I want staff to log stock usage and waste in seconds, so the numbers are trustworthy."
- "When I review the week, I want to see which items lose money, so I can reprice or remove them."
- "When I'm away, I want to approve purchases from my phone, so the outlets don't stop."

**Design implications:** roles for staff (cashier, warehouse) with limited access; multi-outlet is a Phase 2 need but Phase 1 must not block it (location field exists); dashboard + Gemini insights on margins; he will open the sheet directly, so the sheet must stay clean and readable.

---

## 3. Dinda — the online reseller

| | |
|---|---|
| **Business** | Fashion/hijab reseller selling on Shopee, Tokopedia, TikTok Shop and Instagram; ~250 SKUs including variants (size/colour) |
| **Team** | Herself + 2 packing helpers |
| **Revenue** | ~Rp 50–120 jt / month, very seasonal (Ramadan, 12.12, Harbolnas) |
| **Current tools** | Marketplace seller centres, a self-made Google Sheet for stock, WhatsApp with suppliers and reseller downline |
| **Devices** | Android phone (primary), old laptop |
| **Tech comfort** | Medium–high; fast learner, lives in apps |
| **Willingness to pay** | Medium (Rp 50–150 rb/month); compares many tools |

**Top 3 pains**
1. Overselling — the same stock is listed on several marketplaces and runs out on one while still showing on another.
2. Variants make her sheet huge and error-prone.
3. Doesn't know which products to restock before a campaign.

**Jobs-to-be-done**
- "Before a big sale campaign, I want to know which variants will run out, so I can restock in time."
- "When new stock arrives from the supplier, I want to receive it in one go from my phone, so the sheet stays correct."
- "When a reseller asks 'ready kak?', I want to check stock instantly on WhatsApp."

**Design implications:** product labels/tags and variants; bulk import/paste; fast stock lookup via WhatsApp (`stok gamis navy L`); restock suggestions from Gemini; marketplace integrations are Phase 3, so CSV import matters now.

---

## 4. Pak Hendra — the small producer

| | |
|---|---|
| **Business** | Home-industry snack producer (keripik, kue kering), sells wholesale to warungs and resellers, plus some retail |
| **Team** | 8 production workers (daily/piece-rate), 1 admin (his daughter) |
| **Revenue** | ~Rp 60–100 jt / month |
| **Current tools** | Notebooks for production, Excel made by his daughter, WhatsApp for orders, many credit sales to warungs |
| **Devices** | Android phone; daughter has a laptop |
| **Tech comfort** | Low (himself), medium (daughter) |
| **Willingness to pay** | Medium if it shows true cost per product and who owes money |

**Top 3 pains**
1. Doesn't know the true cost (HPP) of each product as raw-material prices move.
2. Many warungs pay late; receivables are tracked in a notebook.
3. Raw materials run out in the middle of production.

**Jobs-to-be-done**
- "When I set wholesale prices, I want to know my real cost per pack, so I don't sell at a loss."
- "Every week, I want a list of who still owes me, so I can collect."
- "Before production, I want to check if raw materials are enough."

**Design implications:** purchasing + receivables are core; moving-average cost and margin per product (Phase 1) are a foundation for BOM/production (Phase 2); father uses WhatsApp voice notes and the daughter uses the web app, so the same database is used by two very different people.

---

## Persona → Phase 1 feature coverage

| Need | Sari | Raka | Dinda | Hendra |
|---|:-:|:-:|:-:|:-:|
| One-click database build | ● | ● | ● | ● |
| Categories / labels / custom fields | ○ | ● | ● | ○ |
| Stock ledger + low-stock alerts | ● | ● | ● | ● |
| Sales + credit (piutang) | ● | ○ | ● | ● |
| Purchasing + payables | ○ | ● | ● | ● |
| Margin per product / P&L | ● | ● | ○ | ● |
| Staff roles | ○ | ● | ○ | ● |
| WhatsApp voice input | ● | ○ | ● | ● |
| Gemini insights / restock | ● | ● | ● | ● |

● primary need · ○ secondary
