# ADR-006: Money is integer rupiah; PPN configurable

- Status: accepted · Date: 2026-12-20

## Decision
- All money is an **integer number of rupiah**. No decimals anywhere: sheet, API, Firestore. Shown as `Rp 12.500` (id-ID).
- PPN rate in `_config.tax_rate` (default 0 = not PKP), `tax_included` flag.
- Rounding: **round half up per line** (`Math.round` on non-negative values; for negatives apply to the absolute value, then negate).
- Unit costs of ingredients may be fractional per gram in reality. We store `cost` per usage unit rounded to the rupiah and accept the small error. If testing shows this matters, a Phase 2 migration can add cost per 1,000 units.

## Consequences
+ No floating-point drift in totals; the sheet formulas and the backend agree exactly.
