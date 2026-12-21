/**
 * id-ID number formatting and parsing (docs/design-system/content.md → Formats).
 * Money is always integer rupiah (Invariant 4): no float currency math anywhere in here.
 */

const MINUS = '\u2212'; // typographic minus, as in "−Rp 12.500"
const NBSP = '\u00a0'; // keeps "Rp" and the amount on one line

const grouping = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 });

/** `12500` → `Rp 12.500`, `-12500` → `−Rp 12.500`. Throws on non-integer rupiah. */
export function formatIDR(amount: number): string {
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError(`Money must be an integer number of rupiah, got ${amount}`);
  }
  const body = `Rp${NBSP}${grouping.format(Math.abs(amount))}`;
  return amount < 0 ? `${MINUS}${body}` : body;
}

/** Grouped number without currency: `12500` → `12.500`, `2.5` → `2,5`. */
export function formatNumber(value: number): string {
  const body = decimal.format(Math.abs(value));
  return value < 0 ? `${MINUS}${body}` : body;
}

/** `1250, 'pcs'` → `1.250 pcs`, `2.5, 'kg'` → `2,5 kg`. */
export function formatQty(value: number, unit?: string): string {
  return unit ? `${formatNumber(value)}${NBSP}${unit}` : formatNumber(value);
}

const MULTIPLIERS: Record<string, bigint> = {
  '': 1n,
  k: 1_000n,
  rb: 1_000n,
  ribu: 1_000n,
  jt: 1_000_000n,
  juta: 1_000_000n,
};

export type ParseMode = 'money' | 'quantity';

/**
 * Parses what an owner types into a NumberInput.
 * Accepts `12.500`, `12500`, `Rp 12.500`, `12,5rb`, `1,5 jt`, `2,5` and `-500`.
 * Dots are thousands separators when they group by three (`1.250`); a lone dot with
 * 1–2 decimals (`2.5`) is read as a decimal point so a phone keyboard still works.
 * Returns `null` when the text is not a number, or when money would not be whole rupiah.
 */
export function parseIdNumber(input: string, mode: ParseMode = 'money'): number | null {
  let text = input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/^rp\.?/, '');
  let negative = false;
  if (/^[-\u2212]/.test(text)) {
    negative = true;
    text = text.slice(1).replace(/^rp\.?/, '');
  }
  const match = /^([\d.,]+)(k|rb|ribu|jt|juta)?$/.exec(text);
  if (!match) return null;
  const numeric = match[1] ?? '';
  const multiplier = MULTIPLIERS[match[2] ?? ''] ?? 1n;

  let intPart: string;
  let fracPart = '';
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(numeric) || /^\d+(,\d+)?$/.test(numeric)) {
    const [i = '', f = ''] = numeric.split(',');
    intPart = i.replaceAll('.', '');
    fracPart = f;
  } else if (/^\d+\.\d{1,2}$/.test(numeric)) {
    [intPart = '', fracPart = ''] = numeric.split('.');
  } else {
    return null;
  }

  const scale = 10n ** BigInt(fracPart.length);
  const scaled = BigInt(intPart + fracPart) * multiplier; // value × scale, exact
  const sign = negative ? -1 : 1;

  if (mode === 'money') {
    if (scaled % scale !== 0n) return null; // not whole rupiah
    const rupiah = Number(scaled / scale);
    return Number.isSafeInteger(rupiah) ? sign * rupiah : null;
  }
  const whole = scaled / scale;
  const rest = scaled % scale;
  const value = Number(whole) + Number(rest) / Number(scale);
  return Number.isFinite(value) ? sign * value : null;
}
