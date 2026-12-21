// Fixed choices from the sheet contract. Copied, not imported: the contract brings zod along, which
// the sidebar does not need. test/lists.test.ts keeps them equal.
export const UNITS = [
  'pcs',
  'kg',
  'g',
  'L',
  'ml',
  'gelas',
  'porsi',
  'botol',
  'kotak',
  'pak',
  'karung',
  'lusin',
] as const;
export const REASONS = [
  'Rusak / tumpah',
  'Hilang',
  'Kedaluwarsa',
  'Dipakai sendiri',
  'Salah catat',
  'Lainnya',
] as const;
