'use client';

import {
  Alert,
  Badge,
  BarChart,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ChatMessage,
  Checkbox,
  Combobox,
  DataTable,
  DatePicker,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  DraftActionCard,
  EmptyState,
  Field,
  IconButton,
  Input,
  LedgerRow,
  LogoLockup,
  LogoSymbol,
  NavItem,
  NumberInput,
  QuickAction,
  SectionLabel,
  Select,
  Sheet,
  SheetContent,
  SheetTrigger,
  SidebarFooter,
  SidebarHeader,
  SidebarWriteNote,
  Sparkline,
  StatTile,
  Stepper,
  Switch,
  SyncIndicator,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  TopBar,
  VoiceNoteBubble,
  formatIDR,
  formatQty,
  toast,
  type DataTableColumn,
} from '@stockbox/ui';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Home,
  MessageCircle,
  MoreHorizontal,
  Package,
  Plus,
  Receipt,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

type Theme = 'Light' | 'Dark';
type Density = 'Touch' | 'Desktop' | 'Compact';

type Product = { id: string; name: string; stock: number; unit: string; price: number };
const PRODUCTS: Product[] = Array.from({ length: 240 }, (_, i) => ({
  id: `brg_01J${String(i).padStart(4, '0')}`,
  name:
    ['Kopi Susu 250 ml', 'Roti Bakar Coklat', 'Gula Aren', 'Teh Manis', 'Es Jeruk'][i % 5]! +
    (i >= 5 ? ` #${i}` : ''),
  stock: (i * 37) % 120,
  unit: i % 5 === 2 ? 'kg' : 'pcs',
  price: 5000 + ((i * 2500) % 30000),
}));

const statusOf = (stock: number) =>
  stock === 0 ? (
    <Badge variant="destructive">Habis</Badge>
  ) : stock < 10 ? (
    <Badge variant="warning">Stok menipis</Badge>
  ) : (
    <Badge variant="success">Cukup</Badge>
  );

const COLUMNS: DataTableColumn<Product>[] = [
  { id: 'name', header: 'Produk', cell: (p) => p.name, sortValue: (p) => p.name },
  {
    id: 'stock',
    header: 'Stok',
    numeric: true,
    cell: (p) => formatQty(p.stock, p.unit),
    sortValue: (p) => p.stock,
  },
  {
    id: 'price',
    header: 'Harga',
    numeric: true,
    cell: (p) => formatIDR(p.price),
    sortValue: (p) => p.price,
  },
  { id: 'status', header: 'Status', cell: (p) => statusOf(p.stock) },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 border-t border-border pt-8">
      <h2 id={id} className="text-h2">
        {title}
      </h2>
      {children}
    </section>
  );
}

const Row = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-start gap-4">{children}</div>
);

export function DesignGallery() {
  // `/design?theme=Dark&density=Touch` opens a given mode (used by the Playwright a11y test).
  const params = useSearchParams();
  const [theme, setTheme] = useState<Theme>(params.get('theme') === 'Dark' ? 'Dark' : 'Light');
  const [density, setDensity] = useState<Density>(
    (['Touch', 'Desktop', 'Compact'] as const).find((d) => d === params.get('density')) ??
      'Desktop',
  );
  const [money, setMoney] = useState<number | null>(12500);
  const [qty, setQty] = useState<number | null>(24);
  const [warehouse, setWarehouse] = useState<string | undefined>('utama');
  const [customer, setCustomer] = useState<string | undefined>();
  const [customers, setCustomers] = useState([
    { value: 'plg_01', label: 'Warung Bu Ani' },
    { value: 'plg_02', label: 'Kedai Pak Budi' },
  ]);
  const [date, setDate] = useState<string | undefined>('2026-12-19');
  const [selected, setSelected] = useState<string | undefined>();

  // Theme/density live on <html> so portals (Dialog, Sheet, Toast) follow them too.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.density = density;
    root.dataset.ready = 'true';
    return () => {
      delete root.dataset.theme;
      delete root.dataset.density;
      delete root.dataset.ready;
    };
  }, [theme, density]);

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-page-padding py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <LogoLockup />
          <h1 className="text-h1">Design system</h1>
          <p className="text-body text-muted-foreground">
            @stockbox/ui — every component and state. Source: docs/design-system/components.md.
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <Field label="Theme" className="w-40">
            <Select
              options={[
                { value: 'Light', label: 'Light' },
                { value: 'Dark', label: 'Dark' },
              ]}
              value={theme}
              onValueChange={(v) => setTheme(v as Theme)}
            />
          </Field>
          <Field label="Density" className="w-40">
            <Select
              options={[
                { value: 'Touch', label: 'Touch 44' },
                { value: 'Desktop', label: 'Desktop 36' },
                { value: 'Compact', label: 'Compact 32' },
              ]}
              value={density}
              onValueChange={(v) => setDensity(v as Density)}
            />
          </Field>
        </div>
      </header>

      <Section id="button" title="Button">
        {(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const).map(
          (variant) => (
            <Row key={variant}>
              <Button variant={variant}>
                <Plus aria-hidden />
                Simpan
              </Button>
              <Button variant={variant} disabled>
                <Plus aria-hidden />
                Simpan
              </Button>
              <Button variant={variant} loading>
                Simpan
              </Button>
            </Row>
          ),
        )}
        <Row>
          <IconButton aria-label="Hapus baris">
            <Trash2 />
          </IconButton>
          <IconButton variant="outline" aria-label="Lainnya">
            <MoreHorizontal />
          </IconButton>
          <Button size="sm" variant="secondary">
            Kecil
          </Button>
        </Row>
      </Section>

      <Section id="inputs" title="Input · NumberInput · Textarea">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Cari produk">
            <Input icon={<Search aria-hidden />} placeholder="Cari produk…" />
          </Field>
          <Field label="Nama produk">
            <Input defaultValue="Kopi Susu 250 ml" />
          </Field>
          <Field label="Nama produk (error)" error="Nama tidak boleh kosong">
            <Input defaultValue="" />
          </Field>
          <Field label="Nama produk (nonaktif)" disabled>
            <Input placeholder="Cari produk…" />
          </Field>
          <Field label="Harga jual" helper="Harga per pcs, termasuk PPN.">
            <NumberInput value={money} onValueChange={setMoney} />
          </Field>
          <Field label="Harga (error)" error="Harga harus lebih dari 0">
            <NumberInput value={-500} onValueChange={() => {}} />
          </Field>
          <Field label="Jumlah">
            <NumberInput
              mode="quantity"
              unit="pcs"
              stepper
              min={0}
              value={qty}
              onValueChange={setQty}
            />
          </Field>
          <Field label="Harga (nonaktif)" disabled>
            <NumberInput value={12500} onValueChange={() => {}} />
          </Field>
          <Field label="Catatan" helper="Muncul di nota.">
            <Textarea placeholder="Contoh: kirim sebelum jam 10" />
          </Field>
        </div>
      </Section>

      <Section id="pickers" title="Select · Combobox · DatePicker">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Gudang">
            <Select
              sheetTitle="Pilih gudang"
              options={[
                { value: 'utama', label: 'Gudang Utama' },
                { value: 'depan', label: 'Toko depan' },
              ]}
              value={warehouse}
              onValueChange={setWarehouse}
            />
          </Field>
          <Field label="Gudang (kosong)">
            <Select
              placeholder="Pilih gudang"
              options={[{ value: 'utama', label: 'Gudang Utama' }]}
              value={undefined}
              onValueChange={() => {}}
            />
          </Field>
          <Field label="Gudang (nonaktif)" disabled>
            <Select
              options={[{ value: 'utama', label: 'Gudang Utama' }]}
              value="utama"
              onValueChange={() => {}}
            />
          </Field>
          <Field label="Pelanggan">
            <Combobox
              options={customers}
              value={customer}
              onValueChange={setCustomer}
              onCreate={(name) => {
                const value = `plg_${customers.length + 1}`;
                setCustomers((list) => [...list, { value, label: name }]);
                setCustomer(value);
              }}
            />
          </Field>
          <Field label="Tanggal">
            <DatePicker value={date} onValueChange={setDate} />
          </Field>
        </div>
      </Section>

      <Section id="choice" title="Checkbox · Switch">
        <Row>
          <Checkbox label="Lacak stok untuk produk ini" />
          <Checkbox label="Lacak stok untuk produk ini" defaultChecked />
          <Checkbox label="Lacak stok untuk produk ini" checked="indeterminate" />
          <Checkbox label="Lacak stok untuk produk ini" disabled />
        </Row>
        <Row>
          <Switch label="Kirim ringkasan harian via WhatsApp" />
          <Switch label="Kirim ringkasan harian via WhatsApp" defaultChecked />
          <Switch label="Kirim ringkasan harian via WhatsApp" disabled />
        </Row>
      </Section>

      <Section id="badge" title="Badge">
        <Row>
          <Badge>Baru</Badge>
          <Badge variant="secondary">Arsip</Badge>
          <Badge variant="outline">Tunai</Badge>
          <Badge variant="destructive">Belum lunas</Badge>
          <Badge variant="success">Lunas</Badge>
          <Badge variant="warning">Stok menipis</Badge>
          <Badge variant="info">Draf</Badge>
        </Row>
      </Section>

      <Section id="cards" title="Card · StatTile">
        <div className="grid items-start gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Pesanan terbaru</CardTitle>
              <CardDescription>5 pesanan hari ini</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-20 rounded-lg bg-muted" />
            </CardContent>
            <CardFooter>
              <Button variant="outline">Lihat semua</Button>
            </CardFooter>
          </Card>
          <StatTile
            label="Penjualan hari ini"
            value={formatIDR(4250000)}
            delta="12% dari kemarin"
            trend="up"
          />
          <StatTile
            label="Stok keluar hari ini"
            value={formatQty(182, 'pcs')}
            delta="8% dari kemarin"
            trend="down"
          />
        </div>
      </Section>

      <Section id="alert" title="Alert · Toast">
        <div className="grid gap-3 md:grid-cols-2">
          <Alert
            title="Tersimpan di Google Sheets"
            description="Semua perubahan sudah masuk ke spreadsheet Anda."
          />
          <Alert
            variant="destructive"
            title="Struktur sheet berubah"
            description="Kolom “Harga” di tab Produk terhapus. Ketuk Perbaiki untuk memulihkan."
            action={
              <Button size="sm" variant="outline">
                Perbaiki
              </Button>
            }
          />
          <Alert
            variant="warning"
            title="Stok menipis"
            description="Kopi Susu 250 ml tersisa 6 pcs — cukup untuk ±2 hari."
          />
          <Alert
            variant="success"
            title="Penjualan dicatat"
            description="3 barang disimpan ke tab Penjualan."
          />
          <Alert
            variant="info"
            ai
            title="Saran asisten"
            description="Pesan lagi gula aren minggu ini."
          />
        </div>
        <Row>
          <Button
            variant="outline"
            onClick={() =>
              toast.success({
                title: 'Stok masuk dicatat',
                description: '24 pcs Kopi Susu 250 ml · tab Persediaan',
                undo: { label: 'Urungkan', onUndo: () => toast.info({ title: 'Dibatalkan' }) },
              })
            }
          >
            Tampilkan toast (dengan Urungkan)
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast.error({
                title: 'Internetnya putus',
                description: 'Jualan tunai tetap tercatat.',
              })
            }
          >
            Toast error
          </Button>
        </Row>
      </Section>

      <Section id="overlays" title="Dialog · Sheet">
        <Row>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="destructive">Hapus produk</Button>
            </DialogTrigger>
            <DialogContent
              title="Hapus produk ini?"
              description="Kopi Susu 250 ml akan dihapus dari tab Produk. Riwayat stok tetap tersimpan di sheet Anda."
              footer={
                <>
                  <DialogClose asChild>
                    <Button variant="outline" autoFocus>
                      Batal
                    </Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button variant="destructive">Hapus</Button>
                  </DialogClose>
                </>
              }
            />
          </Dialog>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline">Stok masuk</Button>
            </SheetTrigger>
            <SheetContent title="Stok masuk" footer={<Button fullWidth>Simpan stok masuk</Button>}>
              <Field label="Jumlah">
                <NumberInput
                  mode="quantity"
                  unit="pcs"
                  stepper
                  value={qty}
                  onValueChange={setQty}
                />
              </Field>
              <Field label="Produk">
                <Input icon={<Search aria-hidden />} placeholder="Cari produk…" />
              </Field>
            </SheetContent>
          </Sheet>
        </Row>
      </Section>

      <Section id="tabs-table" title="Tabs · DataTable">
        <Tabs defaultValue="all">
          <TabsList aria-label="Filter stok">
            <TabsTrigger value="all">Semua ({PRODUCTS.length})</TabsTrigger>
            <TabsTrigger value="low">
              Menipis ({PRODUCTS.filter((p) => p.stock < 10).length})
            </TabsTrigger>
          </TabsList>
          <TabsContent value="all" className="pt-4">
            <DataTable
              caption="Stok barang (240 baris, virtual)"
              rows={PRODUCTS}
              columns={COLUMNS}
              rowKey={(p) => p.id}
              selectedKey={selected}
              onRowClick={(p) => setSelected(p.id)}
              mobileCard={(p) => ({
                title: p.name,
                meta: formatIDR(p.price),
                value: formatQty(p.stock, p.unit),
                badge: statusOf(p.stock),
              })}
              maxHeight={360}
            />
          </TabsContent>
          <TabsContent value="low" className="pt-4">
            <DataTable
              caption="Stok menipis"
              rows={PRODUCTS.filter((p) => p.stock < 10)}
              columns={COLUMNS}
              rowKey={(p) => p.id}
              mobileCard={(p) => ({
                title: p.name,
                value: formatQty(p.stock, p.unit),
                badge: statusOf(p.stock),
              })}
            />
          </TabsContent>
        </Tabs>
      </Section>

      <Section id="navigation" title="TopBar · NavItem · Stepper · SyncIndicator">
        <div className="overflow-hidden rounded-xl border border-border">
          <TopBar
            storeName="Toko Kopi Sari"
            accountEmail="sari.kopi@gmail.com"
            avatar={
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-accent text-label text-accent-foreground">
                S
              </span>
            }
          />
          <div className="flex">
            <nav
              aria-label="Menu utama (contoh)"
              className="flex w-[232px] flex-col gap-1 bg-sidebar p-3"
            >
              <NavItem href="#navigation" icon={<Home />} label="Beranda" />
              <NavItem href="#navigation" icon={<Package />} label="Persediaan" active />
              <NavItem href="#navigation" icon={<Receipt />} label="Jualan" />
            </nav>
            <div className="flex flex-1 flex-col gap-6 p-6">
              <Stepper
                steps={[
                  { label: 'Masuk', state: 'done' },
                  { label: 'Buat toko', state: 'current' },
                  { label: 'Isi produk', state: 'upcoming' },
                ]}
              />
              <Row>
                <SyncIndicator state={{ status: 'saved', secondsAgo: 2 }} />
                <SyncIndicator state={{ status: 'saving' }} />
                <SyncIndicator state={{ status: 'offline', pending: 3 }} />
              </Row>
            </div>
          </div>
          <nav
            aria-label="Menu bawah (contoh)"
            className="flex max-w-sm border-t border-border bg-background"
          >
            <NavItem layout="bottom" href="#navigation" icon={<Home />} label="Beranda" active />
            <NavItem layout="bottom" href="#navigation" icon={<Package />} label="Stok" />
            <NavItem layout="bottom" href="#navigation" icon={<Plus />} label="Jualan" />
            <NavItem layout="bottom" href="#navigation" icon={<MessageCircle />} label="Asisten" />
            <NavItem layout="bottom" href="#navigation" icon={<MoreHorizontal />} label="Lainnya" />
          </nav>
        </div>
      </Section>

      <Section id="empty" title="EmptyState">
        <div className="grid gap-4 md:grid-cols-2">
          <EmptyState
            className="border border-dashed border-border"
            icon={<Package />}
            title="Belum ada produk"
            description="Tambah satu per satu, tempel dari spreadsheet, atau foto daftar harga."
            action={
              <Button>
                <Plus aria-hidden />
                Tambah produk
              </Button>
            }
          />
          <EmptyState
            className="border border-dashed border-border"
            icon={<Receipt />}
            title="Belum ada pemasok"
            description="Catat pemasok supaya barang datang tercatat rapi."
            action={<Button>+ Pemasok pertama</Button>}
            ghostRows={[
              <span key="1" className="flex w-full justify-between">
                <span>CV Sumber Gula</span>
                <span>3 pesanan</span>
              </span>,
              <span key="2" className="flex w-full justify-between">
                <span>Toko Kopi Jaya</span>
                <span>1 pesanan</span>
              </span>,
            ]}
          />
        </div>
      </Section>

      <Section id="assistant" title="ChatMessage · VoiceNoteBubble · DraftActionCard">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="flex flex-col gap-3">
            <ChatMessage from="assistant">
              Siap, saya siapkan drafnya. Cek dulu sebelum disimpan, ya.
            </ChatMessage>
            <ChatMessage from="owner">jual 3 kopi susu ke bu ani, bayar transfer</ChatMessage>
            <VoiceNoteBubble
              duration={12}
              transcript="jual tiga kopi susu ke bu ani, bayar transfer"
            />
          </div>
          <DraftActionCard
            title="Draf penjualan"
            items={[
              { label: 'Kopi Susu 250 ml × 3', value: formatIDR(37500) },
              { label: 'Roti Bakar Coklat × 1', value: formatIDR(15000) },
            ]}
            details={[
              { label: 'Pelanggan', value: 'Warung Bu Ani' },
              { label: 'Pembayaran', value: 'Transfer' },
              { label: 'Stok keluar', value: '4 pcs dari Gudang Utama' },
            ]}
            total={{ label: 'Total', value: formatIDR(52500) }}
            onSave={() =>
              toast.success({
                title: 'Jualan tersimpan',
                description: 'tab Penjualan',
                undo: { label: 'Urungkan', onUndo: () => {} },
              })
            }
            onEdit={() => {}}
            onCancel={() => {}}
          />
          <DraftActionCard
            title="Rencana: pesan ulang gula aren"
            steps={[
              'Buat pesanan #18 ke CV Sumber Gula (10 kg)',
              'Kirim pesan WhatsApp ke pemasok',
              'Ingatkan Anda Jumat pagi',
            ]}
            saveLabel="Simpan semua"
            onSave={() => {}}
            onCancel={() => {}}
          />
        </div>
      </Section>

      <Section id="charts" title="Chart/Bar · Chart/Sparkline">
        <Row>
          <BarChart
            className="w-80"
            title="Penjualan 7 hari"
            summary="Hari Minggu tertinggi, Rp 1,2 juta."
            data={['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((label, i) => ({
              label,
              value: [4, 6, 5, 8, 7, 10, 9][i]!,
            }))}
          />
          <Sparkline
            className="w-56"
            title="Kopi Susu 250 ml"
            value="6 pcs"
            caption="Habis dalam ±2 hari"
            tone="warning"
            summary="Stok turun dari 30 ke 6 pcs dalam 7 hari."
            values={[30, 26, 22, 18, 15, 9, 6]}
          />
        </Row>
      </Section>

      <Section id="sidebar" title="Sheets sidebar (Compact, 300px)">
        <div
          data-density="Compact"
          className="flex w-[300px] flex-col overflow-hidden rounded-xl border border-border bg-background"
        >
          <SidebarHeader
            title="Toko Kopi Sari"
            subtitle="Persediaan · baris 7"
            onClose={() => {}}
          />
          <div className="flex flex-col gap-section-gap p-page-padding">
            <div className="flex gap-2">
              <QuickAction icon={<ArrowDownToLine />} label="Stok masuk" />
              <QuickAction icon={<ArrowUpFromLine />} label="Stok keluar" />
              <QuickAction icon={<ShoppingCart />} label="Jual cepat" />
            </div>
            <div className="flex flex-col">
              <SectionLabel label="Riwayat hari ini" link="Lihat semua" />
              <LedgerRow tone="in" title="Gula aren" meta="14.30 · Sari" qty="+5 kg" />
              <LedgerRow tone="out" title="Gula aren" meta="12.10 · Kasir 1" qty="−2 kg" />
              <LedgerRow
                tone="note"
                title="Gula aren"
                meta="09.02 · diubah di sheet"
                qty="Dicatat"
              />
            </div>
            <SidebarWriteNote />
          </div>
          <SidebarFooter account="Toko Kopi Sari · Pemilik" webHref="https://stockbox.id" />
        </div>
        <div
          data-density="Compact"
          className="w-[300px] overflow-hidden rounded-xl border border-border bg-background"
        >
          <SidebarHeader type="back" title="Stok masuk" onBack={() => {}} onClose={() => {}} />
        </div>
      </Section>

      <Section id="logo" title="Logo">
        <Row>
          <LogoSymbol className="size-12" />
          <LogoLockup />
        </Row>
      </Section>
    </main>
  );
}
