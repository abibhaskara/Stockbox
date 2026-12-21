/** @jsxImportSource react */
// Typed against React like @stockbox/ui; runs on preact/compat (vite.config.ts).
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Field,
  formatQty,
  Input,
  NumberInput,
  QuickAction,
  SectionLabel,
  Select,
  SidebarFooter,
  SidebarHeader,
  SidebarWriteNote,
  Spinner,
  UiProvider,
} from '@stockbox/ui';
import { ArrowDownToLine, ArrowUpFromLine, FileQuestion, Plus, Search, Wrench } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { fill, strings, type Strings } from './i18n';
import { server, type Problem, type Product, type StoreView } from './lib/server';
import { REASONS, UNITS } from './lib/lists';

type Direction = 'in' | 'out';
type Screen =
  | { at: 'home' }
  | { at: 'pick'; direction: Direction }
  | { at: 'move'; direction: Direction; product: Product }
  | { at: 'new' }
  | { at: 'check' };
type Store = Extract<StoreView, { state: 'store' }>;
type Send = (
  what: 'products' | 'stock' | 'repair',
  body: object,
  saved: string,
) => Promise<string | undefined>;

export function App() {
  const [view, setView] = useState<StoreView | 'failed'>();
  const [screen, setScreen] = useState<Screen>({ at: 'home' });
  const [saved, setSaved] = useState<string>();

  const load = useCallback(
    () => server.getStore().then(setView, () => setView((old) => old ?? 'failed')),
    [],
  );
  useEffect(() => void load(), [load]);

  const locale = typeof view === 'object' && view.locale.startsWith('en') ? 'en' : 'id';
  const t = strings[locale];
  const home = () => setScreen({ at: 'home' });

  const page = (header: ReactNode, body: ReactNode, footer?: ReactNode) => (
    <UiProvider locale={locale}>
      <div data-density="Compact" className="flex min-h-dvh flex-col bg-background">
        {header}
        <main className="flex flex-1 flex-col gap-section-gap p-page-padding">{body}</main>
        {footer}
      </div>
    </UiProvider>
  );
  const root = <SidebarHeader title="Stockbox" />;

  if (view === undefined) {
    return page(
      root,
      <p role="status" className="flex items-center gap-2 text-compact-body">
        <Spinner /> {t.loading}
      </p>,
    );
  }
  if (view === 'failed') {
    const retry = () => {
      setView(undefined);
      void load();
    };
    return page(
      root,
      <>
        <Alert variant="destructive" title={t.loadFailed} />
        <Button onClick={retry}>{t.retry}</Button>
      </>,
    );
  }
  const damaged = view.state === 'damaged';
  if (view.state === 'not_a_store' || (damaged && !view.storeId)) {
    return page(
      root,
      <EmptyState
        icon={damaged ? <Wrench /> : <FileQuestion />}
        title={damaged ? t.damagedTitle : t.notStoreTitle}
        description={damaged ? t.damagedBody : t.notStoreBody}
        action={
          <Button asChild>
            <a href={`${view.webUrl}/beranda`} target="_blank" rel="noreferrer">
              {t.openStockbox}
            </a>
          </Button>
        }
      />,
    );
  }

  /** Saves through the backend; returns the message to show when it did not work. */
  const send: Send = async (what, body, message) => {
    const answer = await server
      .sendToStockbox(view.storeId, what, body)
      .catch(() => ({ ok: false as const, error: 'try_again' }));
    if (!answer.ok) return t.errors[answer.error] ?? t.errors.try_again;
    await load();
    setSaved(message);
    home();
    return undefined;
  };
  const go = (next: Screen) => {
    setSaved(undefined);
    setScreen(next);
  };
  const titles = { in: t.stockIn, out: t.stockOut };

  if (view.state === 'damaged') {
    return page(root, <CheckData t={t} storeId={view.storeId} send={send} />);
  }
  switch (screen.at) {
    case 'home':
      return page(
        <SidebarHeader title={view.name} />,
        <Home t={t} store={view} saved={saved} go={go} reload={load} />,
        <SidebarFooter account="Stockbox" webHref={`${view.webUrl}/beranda`} />,
      );
    case 'pick':
      return page(
        <SidebarHeader type="back" title={titles[screen.direction]} onBack={home} />,
        <ProductList
          t={t}
          label={t.pick}
          products={view.products.filter((p) => !p.usesRecipe)}
          onPick={(product) => go({ ...screen, at: 'move', product })}
        />,
      );
    case 'move':
      return page(
        <SidebarHeader
          type="back"
          title={titles[screen.direction]}
          subtitle={screen.product.name}
          onBack={home}
        />,
        <MoveForm t={t} {...screen} send={send} />,
      );
    case 'new':
      return page(
        <SidebarHeader type="back" title={t.newProduct} onBack={home} />,
        <ProductForm t={t} send={send} />,
      );
    case 'check':
      return page(
        <SidebarHeader type="back" title={t.check} onBack={home} />,
        <CheckData t={t} storeId={view.storeId} send={send} />,
      );
  }
}

function Home(props: {
  t: Strings;
  store: Store;
  saved: string | undefined;
  go: (screen: Screen) => void;
  reload: () => Promise<void>;
}) {
  const { t, store, saved, go, reload } = props;
  const [loading, setLoading] = useState(false);
  const none = !store.products.some((p) => !p.usesRecipe);
  return (
    <>
      {saved ? <Alert variant="success" title={saved} /> : null}
      <div className="flex gap-2">
        <QuickAction
          icon={<ArrowDownToLine />}
          label={t.stockIn}
          disabled={none}
          onClick={() => go({ at: 'pick', direction: 'in' })}
        />
        <QuickAction
          icon={<ArrowUpFromLine />}
          label={t.stockOut}
          disabled={none}
          onClick={() => go({ at: 'pick', direction: 'out' })}
        />
        <QuickAction icon={<Plus />} label={t.newProduct} onClick={() => go({ at: 'new' })} />
      </div>
      <SectionLabel
        label={t.stock}
        link={
          <Button
            variant="link"
            size="sm"
            loading={loading}
            onClick={() => {
              setLoading(true);
              void reload().finally(() => setLoading(false));
            }}
          >
            {t.refresh}
          </Button>
        }
      />
      {store.products.length === 0 ? (
        <p className="text-compact-body text-muted-foreground">{t.noProducts}</p>
      ) : (
        <ProductList
          t={t}
          label={t.search}
          products={store.products}
          onPick={(product) => {
            if (!product.usesRecipe) go({ at: 'move', direction: 'in', product });
          }}
        />
      )}
      <Button variant="outline" size="sm" onClick={() => go({ at: 'check' })}>
        <Wrench /> {t.check}
      </Button>
    </>
  );
}

function describeProblem(t: Strings, { kind, tab, column = '' }: Problem) {
  const text =
    kind === 'tab'
      ? t.goneTab
      : kind === 'column'
        ? t.goneColumn
        : column
          ? t.brokenColumn
          : t.brokenTab;
  return fill(text, { tab, column });
}

/** S09: looks for missing tabs, columns and formulas, and puts them back. */
function CheckData({ t, storeId, send }: { t: Strings; storeId: string; send: Send }) {
  const [found, setFound] = useState<Problem[] | { error: string }>();
  const { saving, error, run } = useSaving();
  const key = useRequestKey();
  const check = useCallback(
    () =>
      server
        .sendToStockbox(storeId, 'check', {})
        .catch(() => ({ ok: false as const, error: 'try_again' }))
        .then((a) => setFound(a.ok ? (a.data?.problems ?? []) : { error: a.error })),
    [storeId],
  );
  useEffect(() => void check(), [check]);

  if (!found) {
    return (
      <p role="status" className="flex items-center gap-2 text-compact-body">
        <Spinner /> {t.checking}
      </p>
    );
  }
  if ('error' in found) {
    const message = found.error === 'try_again' ? t.loadFailed : t.errors[found.error];
    const retry = () => {
      setFound(undefined);
      void check();
    };
    return (
      <>
        <Alert variant="destructive" title={message ?? t.loadFailed} />
        <Button onClick={retry}>{t.retry}</Button>
      </>
    );
  }
  if (found.length === 0) return <Alert variant="success" title={t.checkOk} />;
  return (
    <>
      <Alert variant="warning" title={t.checkFound} />
      <ul className="flex list-disc flex-col gap-1 pl-4 text-compact-body">
        {found.map((p) => (
          <li key={`${p.kind}${p.tab}${p.column}`}>{describeProblem(t, p)}</li>
        ))}
      </ul>
      <p className="text-compact-body text-muted-foreground">{t.repairNote}</p>
      {error ? <Alert variant="destructive" title={error} /> : null}
      <Button
        fullWidth
        loading={saving}
        onClick={() => run(() => send('repair', { key }, t.repaired))}
      >
        {t.repair}
      </Button>
    </>
  );
}

const SHOWN = 50; // typing narrows the list; nobody scrolls through 2.000 rows in 300 px

function ProductList(props: {
  t: Strings;
  label: string;
  products: Product[];
  onPick: (product: Product) => void;
}) {
  const { t, label, products, onPick } = props;
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/);
  const found = products.filter((p) => words.every((w) => p.name.toLowerCase().includes(w)));
  return (
    <div className="flex flex-col gap-2">
      <Input
        type="search"
        aria-label={label}
        placeholder={t.search}
        icon={<Search />}
        value={query}
        onChange={(e) => setQuery(e.currentTarget.value)}
      />
      {found.length === 0 ? (
        <p role="status" className="text-compact-body text-muted-foreground">
          {t.noMatch}
        </p>
      ) : null}
      <ul className="flex flex-col divide-y divide-border">
        {found.slice(0, SHOWN).map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p)}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-1 py-2 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="min-w-0 flex-1 truncate text-compact-body">{p.name}</span>
              <StockLevel t={t} product={p} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StockLevel({ t, product: p }: { t: Strings; product: Product }) {
  if (p.usesRecipe) return <Badge variant="secondary">{t.recipe}</Badge>;
  const left = p.onHand ?? 0;
  const low = p.minStock !== null && p.minStock > 0 && left <= p.minStock;
  return (
    <span className="flex shrink-0 items-center gap-2 text-compact-label">
      {left <= 0 ? (
        <Badge variant="destructive">{t.empty}</Badge>
      ) : low ? (
        <Badge variant="warning">{t.low}</Badge>
      ) : null}
      {formatQty(left)} {p.unit}
    </span>
  );
}

/** One key per form, so pressing Simpan again after a lost answer never records twice. */
function useRequestKey() {
  const [key] = useState(
    () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`,
  );
  return key;
}

function useSaving() {
  const [state, setState] = useState<{ saving: boolean; error?: string }>({ saving: false });
  const run = async (work: () => Promise<string | undefined>) => {
    setState({ saving: true });
    const error = await work();
    if (error) setState({ saving: false, error }); // on success the form is already gone
  };
  return { ...state, run };
}

function MoveForm(props: { t: Strings; direction: Direction; product: Product; send: Send }) {
  const { t, direction, product, send } = props;
  const [qty, setQty] = useState<number | null>(null);
  const [reason, setReason] = useState<string>(REASONS[0]);
  const [missing, setMissing] = useState(false);
  const { saving, error, run } = useSaving();
  const key = useRequestKey();
  const left = product.onHand ?? 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!qty || qty <= 0) return setMissing(true);
    const values = { name: product.name, qty: formatQty(qty), unit: product.unit };
    void run(() =>
      send(
        'stock',
        { key, productId: product.id, direction, qty, ...(direction === 'out' ? { reason } : {}) },
        fill(direction === 'in' ? t.savedIn : t.savedOut, values),
      ),
    );
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-compact-body text-muted-foreground">
        {fill(t.left, { qty: formatQty(left), unit: product.unit })}
      </p>
      <Fields t={t} saving={saving} error={error}>
        <Field
          label={t.qty}
          error={missing ? t.qtyMissing : undefined}
          helper={direction === 'out' && qty !== null && qty > left ? t.belowZero : undefined}
        >
          <NumberInput
            mode="quantity"
            unit={product.unit}
            value={qty}
            onValueChange={(value) => {
              setQty(value);
              setMissing(false);
            }}
          />
        </Field>
        {direction === 'out' ? (
          <Field label={t.reason}>
            <Select
              sheetTitle={t.reason}
              value={reason}
              onValueChange={setReason}
              options={REASONS.map((value) => ({ value, label: value }))}
            />
          </Field>
        ) : null}
      </Fields>
      <SaveBar t={t} saving={saving} error={error} />
    </form>
  );
}

function ProductForm({ t, send }: { t: Strings; send: Send }) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<string>(UNITS[0]);
  const [price, setPrice] = useState<number | null>(null);
  const [cost, setCost] = useState<number | null>(null);
  const [initialStock, setInitialStock] = useState<number | null>(null);
  const [minStock, setMinStock] = useState<number | null>(null);
  const [missing, setMissing] = useState(false);
  const { saving, error, run } = useSaving();
  const key = useRequestKey();

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setMissing(true);
    const body = {
      key,
      name: trimmed,
      unit,
      ...(price === null ? {} : { price }),
      ...(cost === null ? {} : { cost }),
      ...(initialStock ? { initialStock } : {}),
      ...(minStock ? { minStock } : {}),
    };
    void run(() => send('products', body, fill(t.savedProduct, { name: trimmed })));
  }
  const typed = (value: string) => {
    setName(value);
    setMissing(false);
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Fields t={t} saving={saving} error={error}>
        <Field label={t.name} error={missing ? t.nameMissing : undefined}>
          <Input value={name} maxLength={100} onChange={(e) => typed(e.currentTarget.value)} />
        </Field>
        <Field label={t.unit}>
          <Select
            sheetTitle={t.unit}
            value={unit}
            onValueChange={setUnit}
            options={UNITS.map((value) => ({ value, label: value }))}
          />
        </Field>
        <Field label={t.price}>
          <NumberInput mode="money" value={price} onValueChange={setPrice} />
        </Field>
        <Field label={t.cost}>
          <NumberInput mode="money" value={cost} onValueChange={setCost} />
        </Field>
        <Field label={t.initial}>
          <NumberInput
            mode="quantity"
            unit={unit}
            value={initialStock}
            onValueChange={setInitialStock}
          />
        </Field>
        <Field label={t.min} helper={t.minHint}>
          <NumberInput mode="quantity" unit={unit} value={minStock} onValueChange={setMinStock} />
        </Field>
      </Fields>
      <SaveBar t={t} saving={saving} error={error} />
    </form>
  );
}

/**
 * The fields of a form that is being saved, or whose answer got lost: it may have been saved.
 * Simpan then sends the same thing again, which the backend records only once.
 */
function Fields(props: {
  t: Strings;
  saving: boolean;
  error: string | undefined;
  children: ReactNode;
}) {
  const frozen = props.saving || props.error === props.t.errors.try_again;
  return (
    <fieldset disabled={frozen} className="contents">
      {props.children}
    </fieldset>
  );
}

function SaveBar(props: { t: Strings; saving: boolean; error: string | undefined }) {
  return (
    <div className="flex flex-col gap-3">
      {props.error ? <Alert variant="destructive" title={props.error} /> : null}
      <Button type="submit" fullWidth loading={props.saving}>
        {props.t.save}
      </Button>
      <SidebarWriteNote />
    </div>
  );
}
