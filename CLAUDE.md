# Stockbox

Plug-and-play ERP for Indonesian UMKM. Business data lives **only in the owner's Google Sheets**; our backend (Firebase) keeps metadata only. Plan and every step's brief: `plans/stockbox-mvp.md`. Product/design docs: `docs/`.

## Commands

```bash
pnpm install
pnpm check                                  # turbo: lint typecheck test build (must pass before every PR)
pnpm --filter @stockbox/web dev             # web app (Next.js)
pnpm --filter @stockbox/sidebar build       # Sheets sidebar → apps/sidebar/dist (clasp root)
pnpm --filter @stockbox/contract generate   # after editing docs/architecture/sheet-contract.schema.json
pnpm --filter @stockbox/tokens build        # after editing docs/design-system/tokens.json
pnpm --filter @stockbox/web test:e2e        # sign-in on emulators + axe (after the web and functions build)
pnpm test:emulator                          # Firestore rules + sign-in API on the emulators (needs Java 21, firebase CLI)
```

## Layout

| Path                   | What                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------- |
| `apps/web`             | Next.js App Router + Tailwind v4 + next-intl (`id` default, `en`)                     |
| `apps/sidebar`         | Google Sheets Editor Add-on: Vite + Preact, one inlined HTML + Apps Script `server/`  |
| `apps/kasir`           | Cashier tablet PWA (Vite + React), Step 12c                                           |
| `functions`            | Firebase Cloud Functions v2, bundled with esbuild (workspace packages are inlined)    |
| `packages/contract`    | zod schemas generated from the sheet contract — **never edit `src/generated`**        |
| `packages/sheets-repo` | store file in Google Sheets: template, reads/writes by column mark, audit chain, fake |
| `packages/tokens`      | `tokens.json` → `dist/tokens.css` (Tailwind theme, light/dark, densities)             |
| `packages/flags`       | feature flags & kill switches (fail closed)                                           |
| `packages/config`      | shared tsconfig + ESLint                                                              |
| `infra`                | GCP/Firebase setup script, project ids, consent-screen pages; see `docs/env.md`       |

## Invariants (check after every change — full text in the plan §0)

1. `pnpm check` passes.
2. No business data (products, amounts, customers) in Firestore or logs — IDs, counts and metadata only.
3. Assistant autonomy tiers (ADR-008): stock/money need confirmation; customer messages need owner approval.
4. Money = integer rupiah (`money` schema); no float currency math.
5. All UI strings through i18n, Bahasa Indonesia default. Plain shop words: nota, untung, belum dibayar — never Gemini, database, SKU, invoice, piutang, HPP (`docs/design-system/content.md`).
6. No secrets in the repo (Secret Manager / `.env.local`).
7. Every business-sheet write appends a hash-chained `_audit` row.
8. All mutations go through the Functions API — no surface writes business data directly.

## Conventions

- TypeScript 6 strict (TS 7 has no compiler API yet; typescript-eslint and Next need it).
- Rows are addressed by prefixed ULID (`brg_01…`), never by row number.
- AI features are marked with a small ✦ sparkles icon only — no banners.
- Branch per step: `step-NN-<slug>`, PR, CI green, squash-merge.
