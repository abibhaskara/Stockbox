# Stockbox components

> Source of truth: `stockbox-design-system.figcraft`, page **Components**. Built on shadcn/ui names and anatomy so Step 6 (`packages/ui`) maps 1:1 to shadcn components.
> Every color is a **Theme** variable (Light/Dark). Every control height, padding, gap and font size is a **Density** variable (Touch 44px · Desktop 36px · Compact 32px for the Sheets sidebar), so one component serves all three surfaces. Set the mode on the screen frame, not on the component.

## Conventions

- **States** shown as variants: `Default`, `Hover`, `Focus`, `Disabled`, plus `Error`/`Filled`/`Open` where relevant. `Loading` is a code-only state: the label is replaced by a spinner and the width stays fixed.
- **Focus** always uses the effect style `Focus ring` (2px gap in `background` + 2px `ring`). Never remove it.
- **Disabled** = 50% opacity (60% for fields, on a `muted` fill). Disabled controls still show their label.
- **Icons** are the `Icon/*` components (Lucide-style, 24px grid, 2px stroke), used at 16px in controls, 18px in nav, 20px in alerts. After swapping an icon inside an instance, re-apply its color variable (FigCraft resets it to `foreground`).
- **Typeface:** Poppins (Regular 400, Medium 500 for buttons/labels/tabs, SemiBold 600 for titles, Bold 700 for Display/H1). Load from Google Fonts / `next/font/google` with `subsets: ['latin']`, `display: 'swap'`.
- **Numbers** (money, quantities) use `id-ID` formatting: `Rp 12.500`, `1.250 pcs`. Poppins has **no tabular figures** (its `1` is about half the width of `0`), so in columns always right-align numbers; `font-variant-numeric: tabular-nums` has no effect with Poppins.
- **Touch target**: in Touch density every tappable control is ≥ 44px tall (WCAG 2.5.8 needs 24px; we choose 44 for one-thumb use).

---

### Button
- **Anatomy:** container · optional leading icon (`Show icon`, `Icon` swap) · label (`Label` text property).
- **Variants:** Default (primary), Secondary, Outline, Ghost, Destructive, Link.
- **States:** Default, Hover, Focus, Disabled (24 variants).
- **Sizes:** from Density mode; Compact = sidebar.
- **A11y:** one Default (primary) button per view. Icon-only use needs `aria-label`. Destructive actions go through **Dialog** confirm.

### IconButton
- Use **Button** with the label removed in code (`size="icon"`, square, height = width = `control-height`). Variants: Ghost (default) and Outline. Must have `aria-label` (e.g. "Hapus baris"). *Figma: not a separate set yet.*

### Input
- **Figma props:** `State`, `Value`, `Show icon`, `Icon`.
- **Anatomy:** container · optional leading icon · value/placeholder.
- **States:** Default (placeholder), Filled, Focus (ring border + Focus ring), Error (2px `destructive` border), Disabled.
- **A11y:** always paired with a visible label (**Field**); placeholder is a hint, never the label. Error text is linked with `aria-describedby`. Font size is 16px in Touch density so iOS/Android don't zoom.

### NumberInput
- **Anatomy:** prefix (`Rp`) · right-aligned tabular value · optional suffix (`pcs`, `kg`).
- **States:** Default, Focus, Error (e.g. negative stock), Disabled.
- **Behavior:** formats on blur with `id-ID` grouping (`12500` → `12.500`); accepts `12.500`, `12500`, `12,5rb` input; numeric keyboard (`inputmode="decimal"`). Quantity mode hides the prefix and shows the unit suffix.

### Select
- **Figma props:** `State`, `Value`.
- **Anatomy:** trigger (value + chevron) · popover list (code).
- **States:** Default, Placeholder, Open (chevron flipped, ring), Disabled.
- **A11y:** shadcn/Radix Select; on mobile (< 768px) opens as a **Sheet**.

### Combobox
- **Anatomy:** search icon · value · chevron. Searchable list for long sets (customers, products).
- **Behavior:** typing filters; the last item is always "Tambah “…” baru" so a new customer can be created inline.

### DatePicker
- **Anatomy:** calendar icon · formatted date (`19 Des 2026`).
- **Behavior:** calendar popover in `id-ID` (week starts Monday); quick picks "Hari ini", "Kemarin". Mobile uses the native date input.

### Textarea
- Multi-line Input, min height 96px, grows to 6 lines. Same states as Input.

### Checkbox
- **Anatomy:** 18px box · check/minus mark · label.
- **States:** Unchecked, Checked, Indeterminate, Disabled.
- **A11y:** the whole row (box + label) is the hit area, height = `control-height`.

### Switch
- **Anatomy:** 36×20 track · thumb · label.
- **States:** Off, On, Disabled. Use for settings that apply immediately (e.g. "Kirim ringkasan harian via WhatsApp"); use Checkbox inside forms that need Save.

### Field
- **Anatomy:** label (Label style) · control instance (Input/NumberInput/Select…) · helper or error text (12px).
- **Rules:** label above control; helper text in `muted-foreground`; error replaces helper, in `destructive`, with a fix ("Harga harus lebih dari 0").

### Badge
- **Figma props:** `Variant`, `Label`.
- **Variants:** Default, Secondary, Outline, Destructive (Belum lunas), Success (Lunas), Warning (Stok menipis), Info (Draf).
- **Rules:** status badges use the *subtle* color pairs (AA in both modes). Never rely on color alone: the text always states the status.

### Card
- **Anatomy:** header (title + description) · `Content` slot · footer actions (right-aligned).
- **Use:** dashboard widgets, settings groups. Padding 24 (16 in Compact).

### StatTile
- **Figma props:** `Trend` (Up/Down), `Label`, `Value`, `Delta`.
- **Anatomy:** label · big value (Display style) · delta row (arrow icon + text).
- **Variants:** Trend=Up (success), Trend=Down (destructive subtle). Delta text always includes the comparison ("dari kemarin").

### Alert
- **Anatomy:** icon · title · description · optional action (code).
- **Variants:** Default (sheet/neutral info), Destructive (schema tampered → *Perbaiki*), Warning (low stock), Success, Info (assistant output, shown with the ✦ icon).
- **A11y:** `role="alert"` only for Destructive; others `role="status"`.

### Toast
- **Anatomy:** status icon · title · description (where it was saved) · optional action (e.g. *Urungkan*).
- **Rules:** bottom-center on mobile, bottom-right on desktop; 5s, 10s when it has Undo; pauses on hover/focus. Every write confirmation names the tab ("tab Persediaan").

### Dialog
- **Anatomy:** title · description · footer (secondary left of primary).
- **Use:** destructive confirmation and blocking decisions only. Title is a question ("Hapus produk ini?"); primary button repeats the verb ("Hapus"). Shadow/lg; on mobile becomes a bottom **Sheet**.

### Sheet
- **Anatomy:** grabber · title · body (fields) · sticky footer with one full-width primary action.
- **Use:** mobile forms (Stok masuk, Catat penjualan), mobile Select lists, Dialog on small screens.

### Tabs
- **Figma props:** `State` (Active/Inactive), `Label` (include the count: "Menipis (9)").
- **Anatomy:** list (`muted` track) · **Tab** items (Active: `background` + SemiBold; Inactive: `muted-foreground`).
- **Use:** filter views within one screen ("Semua · Belum lunas · Lunas"). Not for primary navigation.

### DataTable
- **Figma props:** `Table/Row` has `State`, `Product`, `Qty`, `Price`; its status Badge is an exposed nested instance (set `Variant` + `Label` on it).
- **Parts:** `Table/Header` (12px SemiBold, `muted` fill) and `Table/Row` (Default, Hover, Selected).
- **Rules:** numbers right-aligned (Poppins digits are proportional, so right alignment is what keeps the units lined up); status as Badge; row height = `control-height`; sortable headers show an arrow; virtualized beyond 100 rows. On mobile (< 768px) rows become a card list (see `patterns.md`).

### NavItem
- **Figma props:** `State` (Active/Inactive), `Label`, `Icon` (instance swap; icon override must stay 20px).
- **Anatomy:** 18px icon · label. **States:** Active (`sidebar-accent`, SemiBold), Inactive.
- **Use:** desktop left sidebar (232px) and the mobile bottom bar (icon + 11px label).

### TopBar
- **Anatomy:** logo · database switcher (business name + signed-in Google account + chevron) · spacer · **SyncIndicator** · avatar.
- **Rule:** the signed-in Google account is always visible (moment #1, "Is it safe?").

### SyncIndicator
- **States:** Saved ("Tersimpan di Google Sheets · 2 dtk lalu"), Syncing, Offline ("3 perubahan menunggu").
- **Behavior:** tapping opens the exact sheet tab/row. Lives in TopBar (web) and the sidebar header (Compact).

### StepperStep
- **States:** Done (check), Current (ring + number, SemiBold), Upcoming (muted).
- **Use:** onboarding (Masuk → Buat database → Isi produk). Horizontal on desktop, vertical on mobile.

### EmptyState
- **Anatomy:** icon in `muted` circle · title · one-sentence description · one primary action.
- **Rule:** never a dead end. Copy names the next step ("Tambah satu per satu, tempel dari spreadsheet, atau foto daftar harga").

### ChatMessage
- **Variants:** Assistant (left, `muted`), Owner (right, `primary`). Max width 300px.
- **Use:** dashboard assistant chat and the WhatsApp preview inside the app.

### VoiceNoteBubble
- **Anatomy:** play button · waveform · duration · transcript caption (italic, `muted-foreground`).
- **Rule:** the transcript is always shown under the audio so the owner can check what the assistant heard.

### DraftActionCard
- **Anatomy:** header (sparkles icon + "Draf …" + Info badge) · line items · divider · details (customer, payment, stock effect, total) · no AI banner or note: the ✦ sparkles icon in the header is the only AI marker (`docs/design-system/patterns.md` → AI labelling) · actions: **Simpan** (primary, full width) · Ubah · Batal.
- **Rules:** confirm-before-write for anything touching stock or money (moment #5). Shows the stock effect explicitly ("4 pcs dari Gudang Utama"). After Simpan, show a Toast with *Urungkan*. A multi-step plan (moment #8) uses the same card with a numbered step list and one Simpan.

### Chart wrappers
- Figma props: `Chart/Sparkline` has `Title`, `Value`, `Caption`.
- `Chart/Bar` (7-day sales; today highlighted with `chart-1`, other days `chart-5`), `Chart/Sparkline` (per-product stock trend, `chart-3` = warning context). Line chart follows the Sparkline style at full size.
- **Rules:** every chart has a title and a text summary for screen readers; never more than 5 series; colors from `chart-1…5` only.

### Sheets sidebar (Compact density, 300px)
Used by the Editor Add-on (Step 14). Screens live on the Figma page "Extension — Sheets sidebar"; frames there always use Density mode **Compact**.

- `Sidebar/Header` — variants `Type=Root` (Logo/Symbol, for top-level screens) and `Type=Back` (arrow-left, for drill-in screens). Props: `Title`, `Subtitle`, `Show subtitle`. Close (×) on the right closes the sidebar.
- `Sidebar/Footer` — signed-in database + role on the left, "Buka di web ↗" on the right. Prop: `Account` (e.g. "Toko Kopi Sari · Pemilik"). Shown on read-only screens, hidden on forms so the primary button sits at the bottom.
- `Sidebar/QuickAction` — tile with an icon in an accent circle and a label; three across in one row. Props: `Label`, `Icon` (instance swap). Labels max ~12 characters ("Stok masuk", "Stok keluar", "Jual cepat").
- `Sidebar/SectionLabel` — uppercase 11px muted label with an optional link on the right. Props: `Label`, `Link`, `Show link`.
- `Sidebar/LedgerRow` — one stock movement. Variants `Tone=Out` (red, "−2 kg"), `Tone=In` (green, "+5 kg"), `Tone=Note` (muted, "Dicatat", for manual sheet edits caught by the audit trigger). Props: `Title`, `Meta` (time · who), `Qty`.
- **Rules:** the sidebar reads the selected row ("Diisi dari baris 7 yang Anda pilih") but every write shows the footnote "Tersimpan lewat Stockbox dan tercatat di riwayat perubahan" (ADR-004: writes go through the backend). On a spreadsheet without `_meta`, show the "Bukan database Stockbox" state, never an error.

---

## Coverage check (Step 4 minimum set)

| Required | Figma component |
|---|---|
| Button, IconButton | Button (IconButton documented, code-only) |
| Input, NumberInput, Select, Combobox, DatePicker | Input, NumberInput, Select, Combobox, DatePicker |
| Checkbox, Switch | Checkbox, Switch |
| Tag/Label chip, Badge | Badge |
| Card, StatTile, DataTable | Card, StatTile, Table/Header, Table/Row |
| EmptyState, Toast, Dialog, Sheet/Drawer, Tabs | EmptyState, Toast, Dialog, Sheet, Tab |
| Sidebar nav, TopBar with database switcher, Stepper | NavItem, TopBar, StepperStep |
| ChatMessage, DraftActionCard, VoiceNoteBubble | ChatMessage, DraftActionCard, VoiceNoteBubble |
| Chart wrappers | Chart/Bar, Chart/Sparkline |
| Extra | Field, Textarea, Alert, SyncIndicator, Logo/Symbol, Logo/Lockup, Icon set (39) |
| Sheets sidebar | Sidebar/Header, Sidebar/Footer, Sidebar/QuickAction, Sidebar/SectionLabel, Sidebar/LedgerRow |

**Not yet built:** separate IconButton set, PlanCard (multi-step variant of DraftActionCard), dropdown menu, popover list, calendar grid, pagination. 

## Screen → component map (from `docs/ia/screen-inventory.md`, 2026-12-20)

| Screen group | Components |
|---|---|
| D01, S01, 04 Beranda | TopBar, NavItem, StatTile, Card, Badge, Sidebar/QuickAction, Sidebar/SectionLabel, Chart/Sparkline |
| D02, 05 Stok, S05, D11, S13 | DataTable (Table/Header, Table/Row), Badge, Input (search), Tabs, Sidebar/LedgerRow, Button |
| D03, D09, S02, S03, S10, S11, S06 | Field, Combobox, NumberInput, Select, Button, Card, Badge, Toast, EmptyState |
| D04, S04, Pesanan pembelian, Foto nota pemasok | Field, Combobox, NumberInput, Switch, DraftActionCard, Button |
| D05, D06 | DataTable, StatTile, Chart/Bar, Tabs, DatePicker |
| D07, S07, 06 Asisten | ChatMessage, VoiceNoteBubble, DraftActionCard, PlanCard*, Textarea |
| D08, Undang staf, WhatsApp hubungkan, Paket | Card, Field, Select, Switch, Alert, Dialog, Button |
| D10, S12 | DataTable, NumberInput, Combobox, Button |
| 01–03 onboarding, consent, creating, Daftar toko | Logo/Lockup, Button, Card, StepperStep, Alert |
| C01, C02 (customer) | Card, Badge, Button, QR block |
| K01–K07 | Card (product tile), NumberInput, Button, Badge, Dialog, Toast, Alert (offline) |
| Error & empty states | Alert, EmptyState (ghost rows*), Button |

\* PlanCard and EmptyState ghost-row variant are specified in `patterns.md`; build in FigCraft with the to-design screens.
