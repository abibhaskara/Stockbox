export interface StoreSummary {
  id: string;
  name: string;
  role: string;
  spreadsheetId: string;
  /** The owner's Google permission stopped working. */
  needsReauth: boolean;
  /** Example products are still in the file. */
  hasSamples: boolean;
}

/** Flow 04: one store opens by itself; with several, the person's own choice counts. */
export const currentStore = (stores: StoreSummary[], chosen: string | undefined) =>
  stores.find((s) => s.id === chosen) ?? (stores.length === 1 ? stores[0] : undefined);

export const canManage = (store: StoreSummary) => ['pemilik', 'admin'].includes(store.role);

/** Only the owner's Google account can open the file (staff work through Stockbox). */
export const canOpenFile = (store: StoreSummary) => store.role === 'pemilik';
