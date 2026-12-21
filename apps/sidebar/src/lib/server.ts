export type Product = {
  id: string;
  name: string;
  unit: string;
  onHand: number | null;
  minStock: number | null;
  usesRecipe: boolean;
};
export type StoreView =
  | { state: 'not_a_store'; webUrl: string; locale: string }
  | { state: 'damaged'; webUrl: string; locale: string; storeId: string }
  | {
      state: 'store';
      webUrl: string;
      locale: string;
      storeId: string;
      name: string;
      products: Product[];
    };
/** Names of tabs and columns as they are in the file. */
export type Problem = { kind: 'tab' | 'column' | 'formula'; tab: string; column?: string };
export type Answer = { ok: true; data?: { problems?: Problem[] } } | { ok: false; error: string };

interface Server {
  getStore(): Promise<StoreView>;
  sendToStockbox(
    storeId: string,
    what: 'products' | 'stock' | 'check' | 'repair',
    body: object,
  ): Promise<Answer>;
}

type Runner = Record<string, (...args: unknown[]) => void> & {
  withSuccessHandler(done: (value: unknown) => void): Runner;
  withFailureHandler(failed: (error: Error) => void): Runner;
};
declare global {
  var google: { script: { run: Runner } } | undefined;
}

/** Calls a function in server/Code.js. */
const call =
  (name: keyof Server) =>
  (...args: unknown[]) =>
    new Promise<never>((resolve, reject) => {
      if (!globalThis.google) return reject(new Error('Open this panel from Google Sheets'));
      globalThis.google.script.run
        .withSuccessHandler(resolve as (value: unknown) => void)
        .withFailureHandler(reject)[name]!(...args);
    });

export const server: Server = {
  getStore: call('getStore'),
  sendToStockbox: call('sendToStockbox'),
};
