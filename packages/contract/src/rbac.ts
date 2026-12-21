/** Who may do what in a store. Step 15 extends this file and adds the screens. */
export const ROLES = ['pemilik', 'admin', 'staf', 'kasir', 'lihat'] as const;
export type Role = (typeof ROLES)[number];

export type StoreAction =
  | 'store.read'
  | 'product.create'
  | 'product.update'
  | 'stock.move'
  | 'store.repair'
  | 'samples.remove';

const ALLOWED: Record<StoreAction, readonly Role[]> = {
  'store.read': ROLES,
  'product.update': ['pemilik', 'admin'],
  'product.create': ['pemilik', 'admin'],
  'samples.remove': ['pemilik', 'admin'],
  'store.repair': ['pemilik', 'admin'],
  'stock.move': ['pemilik', 'admin', 'staf'],
};

/** Unknown roles are refused. */
export const can = (role: string | undefined, action: StoreAction): boolean =>
  (ALLOWED[action] as readonly string[]).includes(role ?? '');
