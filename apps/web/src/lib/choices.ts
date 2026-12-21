// Copies of lists in the sheet contract, so the browser does not load the whole contract.
// choices.test.ts keeps them the same.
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
];
export const REASONS = [
  'Rusak / tumpah',
  'Hilang',
  'Kedaluwarsa',
  'Dipakai sendiri',
  'Salah catat',
  'Lainnya',
];
export const KINDS = ['Dijual', 'Bahan', 'Dijual & bahan'];
export const CATEGORIES: Record<string, string[]> = {
  retail: ['Makanan', 'Minuman', 'Kebutuhan rumah', 'Lainnya'],
  fnb: ['Minuman', 'Makanan', 'Snack', 'Bahan baku', 'Kemasan'],
  blank: [],
};
