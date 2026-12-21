import { can, ID_PREFIX, lists, type StoreAction } from '@stockbox/contract';
import { sheetContract, TEMPLATE_KEYS, type TemplateKey } from '@stockbox/contract/sheet';
import {
  buildTemplate,
  CannotRepairError,
  chain,
  checkFile,
  DamagedFileError,
  GENESIS,
  httpSheetsClient,
  insertSamples,
  newId,
  nowIso,
  removeSamples,
  repairFile,
  SAMPLE_ACTION,
  sampleRows,
  stockOnHand,
  SheetsError,
  StoreFile,
  type AuditEntry,
  type Problem,
  type Row,
  type SheetsClient,
  type SheetsRequest,
} from '@stockbox/sheets-repo';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { z } from 'zod';
import { NeedsReauthError, type Accounts } from '../accounts/accounts';
import type { AppConfig } from '../config';
import { ApiError } from '../lib/http';
import { withStoreLock } from './store-lock';

export type Surface = 'web' | 'sidebar';
/** The person behind a request. `name` goes into the owner's own file only. */
export interface Actor {
  uid: string;
  name: string;
  surface: Surface;
}

const LIMIT = 1_000_000_000;
const label = z.string().trim().min(1).max(100);
/** Chosen by the client per tap, so a repeated request is recognised. */
const key = z.string().regex(/^[\w-]{8,64}$/);
const quantity = z.number().positive().max(LIMIT);
const rupiah = z.int().min(0).max(LIMIT);

const createStoreInput = z.object({
  name: label,
  template: z.enum(TEMPLATE_KEYS),
  withSamples: z.boolean().default(false),
});
const createProductInput = z.object({
  key,
  name: label,
  unit: z.enum(lists.units),
  kind: z.enum(lists.product_kinds).default('Dijual'),
  category: label.optional(),
  price: rupiah.optional(),
  cost: rupiah.optional(),
  minStock: quantity.optional(),
  initialStock: quantity.optional(),
});
/** Only what is sent changes; null empties a field. */
const updateProductInput = z.object({
  key,
  /** The version the person was looking at. */
  rev: z.int().min(0),
  name: label.optional(),
  category: label.nullable().optional(),
  price: rupiah.nullable().optional(),
  cost: rupiah.nullable().optional(),
  minStock: quantity.nullable().optional(),
  active: z.boolean().optional(),
});
const keyInput = z.object({ key });
const moveStockInput = z
  .object({
    key,
    productId: z.string().max(64),
    direction: z.enum(['in', 'out']),
    qty: quantity,
    reason: z.enum(lists.adjust_reasons).optional(),
  })
  .refine((v) => v.direction === 'in' || v.reason, 'Stock going out needs a reason');

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ApiError(400, 'invalid_input');
  return result.data;
}

const orNull = <T extends string | number>(value: unknown, type: 'string' | 'number') =>
  typeof value === type ? (value as T) : null;

/** A product as the web app shows it. Read from the owner's file on every request, never stored. */
function productView(row: Row, stock: Map<string, number>, seesCost: boolean) {
  const usesRecipe = row.uses_recipe === true;
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    kind: orNull<string>(row.kind, 'string'),
    category: orNull<string>(row.category, 'string'),
    unit: String(row.unit ?? ''),
    price: orNull<number>(row.price, 'number'),
    ...(seesCost ? { cost: orNull<number>(row.cost, 'number') } : {}),
    minStock: orNull<number>(row.min_stock, 'number'),
    // Menu items with a recipe have no stock of their own (contract rule 8).
    onHand: usesRecipe ? null : (stock.get(String(row.id)) ?? 0),
    usesRecipe,
    active: row.active !== false,
    rev: Number(row.rev ?? 0),
  };
}
const HISTORY = 50;

const sameName = (a: unknown, b: string) =>
  String(a ?? '')
    .trim()
    .toLowerCase() === b.trim().toLowerCase();
/** Categories are a fixed list per type of store until owners can add their own (Step 10.1). */
function checkCategory(template: TemplateKey, category: string | null | undefined) {
  if (category && !sheetContract.templates[template].categories.includes(category)) {
    throw new ApiError(400, 'invalid_input');
  }
}

/** Tab and column names as Stockbox made them; nothing the owner typed. */
const named = (problems: Problem[]) =>
  problems.map(({ kind, tab, column }) => {
    const t = sheetContract.tabs.find((x) => x.key === tab)!;
    const label = t.columns.find((c) => c.key === column)?.label.id;
    return { kind, tab: t.name.id, ...(label ? { column: label } : {}) };
  });

export interface StoresDeps {
  db: Firestore;
  accounts: Accounts;
  config: Pick<AppConfig, 'sheetsUrl' | 'driveUrl'>;
}

export class Stores {
  constructor(private readonly deps: StoresDeps) {}

  private doc(storeId: string) {
    return this.deps.db.collection('databases').doc(storeId);
  }

  /** ADR-002: the owner's Google permission is used, whoever is asking. */
  private client(ownerUid: string): SheetsClient {
    let token: Promise<string> | undefined;
    return httpSheetsClient({
      accessToken: () => (token ??= this.deps.accounts.accessTokenFor(ownerUid)),
      ...(this.deps.config.sheetsUrl ? { sheetsUrl: this.deps.config.sheetsUrl } : {}),
      ...(this.deps.config.driveUrl ? { driveUrl: this.deps.config.driveUrl } : {}),
    });
  }

  /** Builds the owner's file from a template and registers it. */
  async create(actor: Actor, input: unknown) {
    const { name, template, withSamples } = parse(createStoreInput, input);
    const storeId = newId('db');
    const at = nowIso();
    const client = this.client(actor.uid);
    return this.explained(async () => {
      const { create, requests } = buildTemplate({
        storeId,
        name,
        template,
        createdBy: actor.name,
        createdAt: at,
      });
      const spreadsheetId = await client.create(create);
      try {
        const file = new StoreFile(client, spreadsheetId);
        await file.write(requests);
        const samples = withSamples
          ? sampleRows(template, { at, by: actor.name, surface: actor.surface })
          : [];
        const entry = { at, actor: actor.name, surface: actor.surface };
        const audit = chain(GENESIS, [
          {
            ...entry,
            id: newId(ID_PREFIX._audit),
            action: 'store.create',
            tab: '_meta',
            row_id: storeId,
          },
          ...samples.map(({ tab, row }) => ({
            ...entry,
            id: newId(ID_PREFIX._audit),
            action: SAMPLE_ACTION,
            tab,
            row_id: String(row.id),
            after: JSON.stringify(row),
          })),
        ]);
        await file.write([
          ...(await insertSamples(file, samples)),
          ...(await file.append('_audit', audit)),
        ]);
        const batch = this.deps.db.batch();
        batch.set(this.doc(storeId), {
          ownerUid: actor.uid,
          spreadsheetId,
          name,
          template,
          schemaVersion: 1,
          auditHead: audit.at(-1)!.hash,
          hasSamples: samples.length > 0,
          needsReauth: false,
          createdAt: FieldValue.serverTimestamp(),
        });
        batch.set(this.doc(storeId).collection('members').doc(actor.uid), {
          uid: actor.uid,
          role: 'pemilik',
        });
        await batch.commit();
      } catch (error) {
        // Don't leave a half-built file in the owner's Drive.
        await client.deleteFile(spreadsheetId).catch(() => {});
        throw error;
      }
      return { storeId, spreadsheetId };
    });
  }

  async listProducts(actor: Actor, storeId: string) {
    const { file, role } = await this.open(actor, storeId, 'store.read');
    return this.explained(async () => {
      const [products, movements] = await file.readTabs('products', 'stock_movements');
      const stock = stockOnHand(movements!.rows);
      return {
        products: products!.rows
          .filter((r) => r.id && r.name)
          .map((r) => productView(r, stock, role !== 'kasir')),
      };
    });
  }

  async getProduct(actor: Actor, storeId: string, productId: string) {
    const { file, role } = await this.open(actor, storeId, 'store.read');
    return this.explained(async () => {
      const [products, movements] = await file.readTabs('products', 'stock_movements');
      const row = products!.rows.find((r) => r.id === productId);
      if (!row) throw new ApiError(404, 'product_not_found');
      const own = movements!.rows.filter((r) => r.product_id === productId);
      return {
        product: productView(row, stockOnHand(own), role !== 'kasir'),
        history: own
          .slice(-HISTORY)
          .reverse()
          .map((r) => ({
            id: String(r.id),
            at: orNull<string>(r.at, 'string'),
            type: String(r.type ?? ''),
            qty: Number(r.qty ?? 0),
            reason: orNull<string>(r.reason, 'string'),
            by: orNull<string>(r.by, 'string'),
          })),
      };
    });
  }

  async updateProduct(actor: Actor, storeId: string, productId: string, input: unknown) {
    const p = parse(updateProductInput, input);
    await this.write(actor, storeId, 'product.update', p.key, async (file, at, { template }) => {
      const { rows, at: lines } = await file.read('products');
      const index = rows.findIndex((r) => r.id === productId);
      const before = rows[index];
      if (!before) throw new ApiError(404, 'product_not_found');
      if (Number(before.rev ?? 0) !== p.rev) throw new ApiError(409, 'changed');
      if (p.name && rows.some((r) => r !== before && sameName(r.name, p.name!))) {
        throw new ApiError(409, 'name_taken');
      }
      const asked = {
        name: p.name,
        category: p.category,
        price: p.price,
        cost: p.cost,
        min_stock: p.minStock,
        active: p.active,
      };
      const changes: Row = {};
      for (const [column, value] of Object.entries(asked)) {
        if (value === undefined || (value ?? undefined) === before[column]) continue;
        changes[column] = value ?? undefined;
      }
      if (Object.keys(changes).length === 0) return { requests: [], changes: [] };
      if ('category' in changes) checkCategory(template, p.category);
      Object.assign(changes, { updated_at: at, rev: p.rev + 1 });
      // The calculated stock is not part of the row.
      const { on_hand: _, ...stored } = before;
      return {
        requests: await file.update('products', lines[index]!, changes),
        changes: [
          {
            action: 'product.update',
            tab: 'products',
            row: { ...stored, ...changes },
            before: stored,
          },
        ],
      };
    });
    return { ok: true };
  }

  async createProduct(actor: Actor, storeId: string, input: unknown) {
    const p = parse(createProductInput, input);
    const id = newId(ID_PREFIX.products);
    await this.write(actor, storeId, 'product.create', p.key, async (file, at, { template }) => {
      checkCategory(template, p.category);
      const current = await file.read('products');
      if (current.rows.some((r) => sameName(r.name, p.name))) throw new ApiError(409, 'name_taken');
      const row: Row = {
        id,
        name: p.name,
        kind: p.kind,
        category: p.category,
        unit: p.unit,
        price: p.price,
        cost: p.cost,
        min_stock: p.minStock,
        uses_recipe: false,
        active: true,
        created_at: at,
        updated_at: at,
        rev: 1,
      };
      const requests = await file.insert('products', row, current);
      const changes = [{ action: 'product.create', tab: 'products', row }];
      if (p.initialStock) {
        const movement = this.movement(actor, at, row, 'Awal', p.initialStock);
        requests.push(...(await file.append('stock_movements', [movement])));
        changes.push({ action: 'stock.initial', tab: 'stock_movements', row: movement });
      }
      return { requests, changes };
    });
    return { productId: id };
  }

  async moveStock(actor: Actor, storeId: string, input: unknown) {
    const m = parse(moveStockInput, input);
    await this.write(actor, storeId, 'stock.move', m.key, async (file, at) => {
      const { rows } = await file.read('products');
      const product = rows.find((r) => r.id === m.productId);
      if (!product) throw new ApiError(404, 'product_not_found');
      // Menu items with a recipe have no stock of their own (contract rule 8).
      if (product.uses_recipe === true) throw new ApiError(409, 'uses_recipe');
      const row =
        m.direction === 'in'
          ? this.movement(actor, at, product, 'Barang datang', m.qty)
          : this.movement(actor, at, product, 'Keluar', -m.qty, m.reason);
      return {
        requests: await file.append('stock_movements', [row]),
        changes: [{ action: `stock.${m.direction}`, tab: 'stock_movements', row }],
      };
    });
    return { ok: true };
  }

  /** Clears the example products, once the owner has seen enough. */
  async removeSamples(actor: Actor, storeId: string, input: unknown) {
    const { key } = parse(keyInput, input);
    let kept = 0;
    await this.write(actor, storeId, 'samples.remove', key, async (file) => {
      const found = await removeSamples(file);
      kept = found.kept;
      return {
        requests: found.requests,
        changes: found.removed.map((c) => ({ ...c, action: 'sample.remove', removed: true })),
      };
    });
    // Only hides the button. If this fails, pressing it again finds nothing left and ends here too.
    await this.doc(storeId).update({ hasSamples: false });
    return { kept };
  }

  /** What is missing or broken in the file. Changes nothing. */
  async check(actor: Actor, storeId: string) {
    const { client, file, template } = await this.open(actor, storeId, 'store.read');
    return this.explained(async () => ({
      problems: named(await checkFile(client, file, template)),
    }));
  }

  /** Puts back what is missing. Rows are never removed. */
  async repair(actor: Actor, storeId: string, input: unknown) {
    const { key } = parse(keyInput, input);
    let repaired: Problem[] = [];
    await this.write(
      actor,
      storeId,
      'store.repair',
      key,
      async (file, at, { client, template }) => {
        const about = { storeId, createdBy: actor.name, createdAt: at };
        const { problems, requests, locale } = await repairFile(client, file, template, about);
        repaired = problems;
        const what = problems.map((p) => [p.kind, p.tab, p.column].filter(Boolean).join(':'));
        const row = { id: storeId, repaired: what.join(' ') };
        return {
          requests,
          save: (all) => file.writeFormulas(all, locale),
          changes: what.length ? [{ action: 'store.repair', tab: '_meta', row }] : [],
        };
      },
    );
    return { repaired: named(repaired) };
  }

  private movement(
    actor: Actor,
    at: string,
    product: Row,
    type: (typeof lists.movement_types)[number],
    qty: number,
    reason?: string,
  ): Row {
    return {
      id: newId(ID_PREFIX.stock_movements),
      at,
      product_id: product.id,
      product_name: product.name,
      type,
      qty,
      unit: product.unit,
      unit_cost: product.cost,
      reason,
      by: actor.name,
      surface: actor.surface,
    };
  }

  /** The store's file, for someone who may do this. */
  private async open(actor: Actor, storeId: string, action: StoreAction) {
    if (!/^db_\w{26}$/.test(storeId)) throw new ApiError(404, 'store_not_found');
    const [store, member] = await Promise.all([
      this.doc(storeId).get(),
      this.doc(storeId).collection('members').doc(actor.uid).get(),
    ]);
    // Same answer for "does not exist" and "not yours".
    if (!store.exists || !member.exists) throw new ApiError(404, 'store_not_found');
    if (!can(member.get('role') as string, action)) throw new ApiError(403, 'not_allowed');
    const client = this.client(store.get('ownerUid') as string);
    const file = new StoreFile(client, store.get('spreadsheetId') as string);
    return {
      client,
      file,
      template: store.get('template') as TemplateKey,
      role: member.get('role') as string,
    };
  }

  /** Every change to a store: permission, one writer at a time, one request with its audit rows. */
  private async write(
    actor: Actor,
    storeId: string,
    action: StoreAction,
    requestKey: string,
    prepare: (
      file: StoreFile,
      at: string,
      store: { client: SheetsClient; template: TemplateKey },
    ) => Promise<{
      requests: SheetsRequest[];
      changes: { action: string; tab: string; row: Row; before?: Row; removed?: boolean }[];
      /** Instead of a plain write. */
      save?: (requests: SheetsRequest[]) => Promise<void>;
    }>,
  ): Promise<void> {
    const { client, file, template } = await this.open(actor, storeId, action);
    const lastHash = async () => {
      if (!(await file.layout()).has('_audit')) return ''; // being repaired
      return String((await file.read('_audit')).rows.at(-1)?.hash ?? '');
    };
    await this.explained(() =>
      withStoreLock(this.deps.db, storeId, requestKey, lastHash, async ({ head, announce }) => {
        const at = nowIso();
        const { requests, changes, save } = await prepare(file, at, { client, template });
        if (changes.length === 0) return;
        const entries = changes.map(({ action, tab, row, before, removed }): AuditEntry => ({
          id: newId(ID_PREFIX._audit),
          at,
          actor: actor.name,
          surface: actor.surface,
          action,
          tab,
          row_id: String(row.id),
          ...(before ? { before: JSON.stringify(before) } : {}),
          [removed ? 'before' : 'after']: JSON.stringify(row),
        }));
        const audit = chain(head, entries);
        requests.push(...(await file.append('_audit', audit)));
        await announce(audit.at(-1)!.hash);
        await (save ? save(requests) : file.write(requests));
      }),
    );
  }

  /** Turns Google's refusals into answers people can act on. */
  private async explained<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof NeedsReauthError) throw new ApiError(409, 'needs_reauth');
      if (error instanceof CannotRepairError) throw new ApiError(409, 'ids_missing');
      if (error instanceof DamagedFileError) throw new ApiError(409, 'file_damaged');
      if (error instanceof SheetsError) {
        if (error.status === 403 || error.status === 404) {
          throw new ApiError(409, 'file_unavailable');
        }
        if (error.status === 429) throw new ApiError(503, 'busy');
      }
      throw error;
    }
  }
}
