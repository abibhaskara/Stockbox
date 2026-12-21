import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Package, Plus } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Alert,
  Badge,
  BarChart,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  ChatMessage,
  Checkbox,
  Combobox,
  DataTable,
  DatePicker,
  Dialog,
  DialogContent,
  DialogTrigger,
  DraftActionCard,
  EmptyState,
  Field,
  IconButton,
  Input,
  LedgerRow,
  NavItem,
  NumberInput,
  QuickAction,
  SectionLabel,
  Select,
  SidebarFooter,
  SidebarHeader,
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
  UiProvider,
  VIRTUALIZE_AFTER,
  VoiceNoteBubble,
  type DataTableColumn,
} from '../src';
import { seriousViolations } from './axe';
import { setMobile } from './setup';

describe('Button', () => {
  it('is a type=button and fires onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Simpan</Button>);
    const button = screen.getByRole('button', { name: 'Simpan' });
    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });
  it('loading keeps the label for width, disables, and announces busy', () => {
    render(<Button loading>Simpan</Button>);
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status', { name: 'Memuat…' })).toBeInTheDocument();
  });
  it('variants map to token classes', () => {
    render(<Button variant="destructive">Hapus</Button>);
    expect(screen.getByRole('button')).toHaveClass('bg-destructive', 'h-control-height');
  });
  it('IconButton requires and exposes an aria-label', () => {
    render(
      <IconButton aria-label="Hapus baris">
        <Plus />
      </IconButton>,
    );
    expect(screen.getByRole('button', { name: 'Hapus baris' })).toHaveClass('size-control-height');
  });
  it('keeps the font-size token next to a color token (tailwind-merge config)', () => {
    render(<Button className="text-label">x</Button>);
    expect(screen.getByRole('button')).toHaveClass('text-label', 'text-primary-foreground');
  });
});

describe('Field + Input', () => {
  it('links label, helper and error to the control', () => {
    const { rerender } = render(
      <Field label="Harga jual" helper="Harga per pcs">
        <Input placeholder="0" />
      </Field>,
    );
    const input = screen.getByLabelText('Harga jual');
    expect(input).toHaveAccessibleDescription('Harga per pcs');
    expect(input).not.toHaveAttribute('aria-invalid');
    rerender(
      <Field label="Harga jual" helper="Harga per pcs" error="Harga harus lebih dari 0">
        <Input placeholder="0" />
      </Field>,
    );
    expect(screen.getByLabelText('Harga jual')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Harga jual')).toHaveAccessibleDescription(
      'Harga harus lebih dari 0',
    );
  });
  it('disabled Field disables its control', () => {
    render(
      <Field label="Catatan" disabled>
        <Textarea />
      </Field>,
    );
    expect(screen.getByLabelText('Catatan')).toBeDisabled();
  });
});

function MoneyHarness({ initial = null as number | null, onChange = (_: number | null) => {} }) {
  const [value, setValue] = useState<number | null>(initial);
  return (
    <Field label="Harga">
      <NumberInput
        value={value}
        onValueChange={(v) => {
          setValue(v);
          onChange(v);
        }}
      />
    </Field>
  );
}

describe('NumberInput', () => {
  it('shows Rp, uses a numeric keyboard and formats on blur', async () => {
    const onChange = vi.fn();
    render(<MoneyHarness onChange={onChange} />);
    const input = screen.getByLabelText('Harga');
    expect(input).toHaveAttribute('inputmode', 'decimal');
    expect(screen.getByText('Rp')).toBeInTheDocument();
    await userEvent.type(input, '12500');
    await userEvent.tab();
    expect(input).toHaveValue('12.500');
    expect(onChange).toHaveBeenLastCalledWith(12500);
  });
  it('accepts 12,5rb', async () => {
    const onChange = vi.fn();
    render(<MoneyHarness onChange={onChange} />);
    await userEvent.type(screen.getByLabelText('Harga'), '12,5rb');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(12500);
    expect(screen.getByLabelText('Harga')).toHaveValue('12.500');
  });
  it('marks unparsable text invalid and keeps the last good value', async () => {
    const onChange = vi.fn();
    render(<MoneyHarness initial={500} onChange={onChange} />);
    const input = screen.getByLabelText('Harga');
    await userEvent.clear(input);
    await userEvent.type(input, 'abc');
    await userEvent.tab();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(onChange).not.toHaveBeenCalledWith(expect.any(Number));
  });
  it('quantity mode shows the unit and steps with − / +', async () => {
    function Qty() {
      const [v, setV] = useState<number | null>(2);
      return (
        <NumberInput
          aria-label="Jumlah"
          mode="quantity"
          unit="pcs"
          stepper
          min={0}
          value={v}
          onValueChange={setV}
        />
      );
    }
    render(<Qty />);
    expect(screen.queryByText('Rp')).not.toBeInTheDocument();
    expect(screen.getByText('pcs')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tambah satu' }));
    expect(screen.getByLabelText('Jumlah')).toHaveValue('3');
    await userEvent.click(screen.getByRole('button', { name: 'Kurangi satu' }));
    await userEvent.click(screen.getByRole('button', { name: 'Kurangi satu' }));
    await userEvent.click(screen.getByRole('button', { name: 'Kurangi satu' }));
    expect(screen.getByLabelText('Jumlah')).toHaveValue('0');
    expect(screen.getByRole('button', { name: 'Kurangi satu' })).toBeDisabled();
  });
});

describe('Checkbox & Switch', () => {
  it('label row toggles the checkbox; indeterminate is exposed as mixed', async () => {
    const { rerender } = render(<Checkbox label="Lacak stok untuk produk ini" />);
    await userEvent.click(screen.getByText('Lacak stok untuk produk ini'));
    expect(screen.getByRole('checkbox', { name: 'Lacak stok untuk produk ini' })).toBeChecked();
    rerender(<Checkbox label="Lacak stok untuk produk ini" checked="indeterminate" />);
    expect(screen.getByRole('checkbox')).toHaveAttribute('aria-checked', 'mixed');
  });
  it('switch toggles on and off', async () => {
    render(<Switch label="Kirim ringkasan harian via WhatsApp" />);
    const control = screen.getByRole('switch', { name: 'Kirim ringkasan harian via WhatsApp' });
    await userEvent.click(control);
    expect(control).toBeChecked();
  });
});

describe('Select', () => {
  const options = [
    { value: 'utama', label: 'Gudang Utama' },
    { value: 'toko', label: 'Toko depan' },
  ];
  it('desktop: Radix trigger shows the chosen value', () => {
    render(<Select aria-label="Gudang" options={options} value="utama" onValueChange={() => {}} />);
    expect(screen.getByRole('combobox', { name: 'Gudang' })).toHaveTextContent('Gudang Utama');
  });
  it('mobile: opens a bottom Sheet with radio options', async () => {
    setMobile(true);
    const onChange = vi.fn();
    render(
      <Select
        aria-label="Gudang"
        sheetTitle="Pilih gudang"
        options={options}
        value="utama"
        onValueChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Gudang: Gudang Utama' }));
    const dialog = screen.getByRole('dialog', { name: 'Pilih gudang' });
    expect(within(dialog).getByRole('radio', { name: 'Gudang Utama' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Toko depan' }));
    expect(onChange).toHaveBeenCalledWith('toko');
  });
});

describe('Combobox', () => {
  it('filters, selects, and offers "Tambah … baru" for unknown text', async () => {
    const onChange = vi.fn();
    const onCreate = vi.fn();
    render(
      <Combobox
        aria-label="Pelanggan"
        options={[
          { value: 'plg_1', label: 'Warung Bu Ani' },
          { value: 'plg_2', label: 'Kedai Pak Budi' },
        ]}
        value={undefined}
        onValueChange={onChange}
        onCreate={onCreate}
      />,
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Pelanggan' }));
    await userEvent.type(screen.getByPlaceholderText('Cari…'), 'Bu Ani');
    await userEvent.click(screen.getByText('Warung Bu Ani'));
    expect(onChange).toHaveBeenCalledWith('plg_1');

    await userEvent.click(screen.getByRole('combobox', { name: 'Pelanggan' }));
    await userEvent.type(screen.getByPlaceholderText('Cari…'), 'Toko Sari');
    await userEvent.click(screen.getByText('Tambah “Toko Sari” baru'));
    expect(onCreate).toHaveBeenCalledWith('Toko Sari');
  });
});

describe('DatePicker', () => {
  const today = new Date(2026, 11, 19);
  it('formats id-ID and offers Hari ini / Kemarin', async () => {
    const onChange = vi.fn();
    render(
      <DatePicker aria-label="Tanggal" value="2026-12-19" onValueChange={onChange} today={today} />,
    );
    const trigger = screen.getByRole('button', { name: 'Tanggal' });
    expect(trigger).toHaveTextContent('19 Des 2026');
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('button', { name: 'Kemarin' }));
    expect(onChange).toHaveBeenCalledWith('2026-12-18');
  });
  it('mobile uses the native date input', () => {
    setMobile(true);
    render(
      <DatePicker aria-label="Tanggal" value="2026-12-19" onValueChange={() => {}} today={today} />,
    );
    expect(screen.getByLabelText('Tanggal')).toHaveAttribute('type', 'date');
  });
});

describe('Dialog', () => {
  it('opens with a question title and labelled actions', async () => {
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="destructive">Hapus</Button>
        </DialogTrigger>
        <DialogContent
          title="Hapus produk ini?"
          description="Riwayat stok tetap tersimpan di sheet Anda."
          footer={
            <>
              <Button variant="outline">Batal</Button>
              <Button variant="destructive">Hapus</Button>
            </>
          }
        />
      </Dialog>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Hapus' }));
    const dialog = screen.getByRole('dialog', { name: 'Hapus produk ini?' });
    expect(dialog).toHaveAccessibleDescription('Riwayat stok tetap tersimpan di sheet Anda.');
    expect(await seriousViolations(document.body)).toEqual([]);
  });
});

type Item = { id: string; name: string; qty: number };
const columns: DataTableColumn<Item>[] = [
  { id: 'name', header: 'Produk', cell: (r) => r.name, sortValue: (r) => r.name },
  {
    id: 'qty',
    header: 'Stok',
    cell: (r) => `${r.qty} pcs`,
    numeric: true,
    sortValue: (r) => r.qty,
  },
];
const items: Item[] = [
  { id: 'brg_a', name: 'Teh', qty: 9 },
  { id: 'brg_b', name: 'Kopi', qty: 30 },
  { id: 'brg_c', name: 'Gula', qty: 2 },
];

describe('DataTable', () => {
  it('right-aligns numbers and sorts by header click', async () => {
    render(<DataTable caption="Stok barang" rows={items} columns={columns} rowKey={(r) => r.id} />);
    const table = screen.getByRole('table', { name: 'Stok barang' });
    const names = () =>
      within(table)
        .getAllByRole('row')
        .slice(1)
        .map((r) => (r as HTMLTableRowElement).cells[0]?.textContent);
    expect(names()).toEqual(['Teh', 'Kopi', 'Gula']);
    expect(within(table).getByText('30 pcs')).toHaveClass('text-right');
    await userEvent.click(within(table).getByRole('button', { name: /Stok/ }));
    expect(names()).toEqual(['Gula', 'Teh', 'Kopi']);
    expect(within(table).getByRole('columnheader', { name: /Stok/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await userEvent.click(within(table).getByRole('button', { name: /Stok/ }));
    expect(names()).toEqual(['Kopi', 'Teh', 'Gula']);
  });
  it('rows are keyboard-activatable when clickable', async () => {
    const onRowClick = vi.fn();
    render(
      <DataTable
        caption="Stok"
        rows={items}
        columns={columns}
        rowKey={(r) => r.id}
        onRowClick={onRowClick}
      />,
    );
    const row = screen.getAllByRole('row')[2]!;
    row.focus();
    await userEvent.keyboard('{Enter}');
    expect(onRowClick).toHaveBeenCalledWith(items[1]);
  });
  it(`virtualizes beyond ${VIRTUALIZE_AFTER} rows`, () => {
    const many = Array.from({ length: 1000 }, (_, i) => ({
      id: `brg_${i}`,
      name: `Barang ${i}`,
      qty: i,
    }));
    render(<DataTable caption="Banyak" rows={many} columns={columns} rowKey={(r) => r.id} />);
    const rendered = screen.getAllByRole('row').length;
    expect(rendered).toBeLessThan(100);
    expect(screen.getByRole('table')).toHaveAttribute('aria-rowcount', '1001');
  });
  it('mobile shows a card list, never a table', () => {
    setMobile(true);
    render(
      <DataTable
        caption="Stok barang"
        rows={items}
        columns={columns}
        rowKey={(r) => r.id}
        mobileCard={(r) => ({ title: r.name, meta: 'Gudang Utama', value: `${r.qty} pcs` })}
      />,
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Stok barang' }).children).toHaveLength(3);
  });
});

describe('status & feedback', () => {
  it('Alert: role=alert only for destructive', () => {
    render(
      <>
        <Alert
          variant="destructive"
          title="Struktur sheet berubah"
          description="Kolom Harga terhapus."
        />
        <Alert variant="warning" title="Stok menipis" />
        <Alert variant="info" ai title="Saran" />
      </>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Struktur sheet berubah');
    expect(screen.getAllByRole('status')).toHaveLength(2);
  });
  it('SyncIndicator states', () => {
    const { rerender } = render(<SyncIndicator state={{ status: 'saved', secondsAgo: 2 }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Tersimpan di Google Sheets · baru saja');
    rerender(<SyncIndicator state={{ status: 'saved', secondsAgo: 12 }} />);
    expect(screen.getByRole('status')).toHaveTextContent('12 dtk lalu');
    rerender(<SyncIndicator state={{ status: 'offline', pending: 3 }} />);
    expect(screen.getByRole('status')).toHaveTextContent('Internet putus · 3 perubahan menunggu');
  });
  it('StatTile states the trend in words for screen readers', () => {
    render(
      <StatTile
        label="Penjualan hari ini"
        value="Rp 4.250.000"
        delta="12% dari kemarin"
        trend="up"
      />,
    );
    expect(screen.getByText(/naik/)).toHaveClass('sr-only');
  });
  it('Stepper marks the current step', () => {
    render(
      <Stepper
        steps={[
          { label: 'Masuk', state: 'done' },
          { label: 'Buat toko', state: 'current' },
          { label: 'Isi produk', state: 'upcoming' },
        ]}
      />,
    );
    expect(screen.getByText('Buat toko').closest('li')).toHaveAttribute('aria-current', 'step');
  });
});

describe('assistant', () => {
  it('DraftActionCard: ✦ icon is the only AI marker and buttons fire', async () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();
    render(
      <DraftActionCard
        title="Draf penjualan"
        items={[{ label: 'Kopi Susu 250 ml × 3', value: 'Rp 37.500' }]}
        details={[{ label: 'Stok keluar', value: '4 pcs dari Gudang Utama' }]}
        total={{ label: 'Total', value: 'Rp 52.500' }}
        onSave={onSave}
        onEdit={() => {}}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByRole('img', { name: 'Saran asisten' })).toBeInTheDocument();
    expect(screen.queryByText(/gemini|dibuat oleh/i)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    await userEvent.click(screen.getByRole('button', { name: 'Batal' }));
    expect(onSave).toHaveBeenCalledOnce();
    expect(onCancel).toHaveBeenCalledOnce();
  });
  it('VoiceNoteBubble always shows the transcript', () => {
    render(<VoiceNoteBubble duration={12} transcript="jual tiga kopi susu ke bu ani" />);
    expect(screen.getByText('“jual tiga kopi susu ke bu ani”')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Putar pesan suara' })).toBeInTheDocument();
  });
});

describe('UiProvider', () => {
  it('switches built-in strings to English', () => {
    render(
      <UiProvider locale="en">
        <SyncIndicator state={{ status: 'saving' }} />
      </UiProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Saving to Google Sheets…');
  });
});

describe('accessibility (axe, serious/critical)', () => {
  it('a gallery of every component has no serious violations', async () => {
    const { container } = render(
      <main>
        <TopBar storeName="Toko Kopi Sari" accountEmail="sari@gmail.com" />
        <nav aria-label="Menu">
          <NavItem href="#" icon={<Package />} label="Persediaan" active />
          <NavItem href="#" icon={<Package />} label="Jualan" />
        </nav>
        <Button>Simpan</Button>
        <IconButton aria-label="Tambah">
          <Plus />
        </IconButton>
        <Field label="Cari produk">
          <Input />
        </Field>
        <Field label="Harga" error="Harga harus lebih dari 0">
          <NumberInput value={null} onValueChange={() => {}} />
        </Field>
        <Field label="Gudang">
          <Select
            options={[{ value: 'a', label: 'Gudang Utama' }]}
            value="a"
            onValueChange={() => {}}
          />
        </Field>
        <Field label="Pelanggan">
          <Combobox options={[]} value={undefined} onValueChange={() => {}} />
        </Field>
        <Field label="Tanggal">
          <DatePicker value="2026-12-19" onValueChange={() => {}} />
        </Field>
        <Field label="Catatan">
          <Textarea />
        </Field>
        <Checkbox label="Lacak stok" />
        <Switch label="Ringkasan harian" />
        <Badge variant="success">Lunas</Badge>
        <Card>
          <CardHeader>
            <CardTitle>Pesanan terbaru</CardTitle>
          </CardHeader>
          <CardContent>…</CardContent>
          <CardFooter>
            <Button variant="outline">Lihat semua</Button>
          </CardFooter>
        </Card>
        <StatTile label="Penjualan" value="Rp 4.250.000" delta="12% dari kemarin" />
        <Alert variant="warning" title="Stok menipis" />
        <Tabs defaultValue="all">
          <TabsList aria-label="Filter">
            <TabsTrigger value="all">Semua</TabsTrigger>
            <TabsTrigger value="low">Menipis (9)</TabsTrigger>
          </TabsList>
          <TabsContent value="all">Semua barang</TabsContent>
        </Tabs>
        <DataTable
          caption="Stok"
          rows={items}
          columns={columns}
          rowKey={(r) => r.id}
          onRowClick={() => {}}
        />
        <EmptyState
          icon={<Package />}
          title="Belum ada produk"
          description="Tambah satu per satu."
          action={<Button>Tambah produk</Button>}
          ghostRows={['Kopi', 'Teh']}
        />
        <ChatMessage from="assistant">Siap.</ChatMessage>
        <VoiceNoteBubble duration={12} transcript="jual tiga kopi" />
        <DraftActionCard
          title="Draf penjualan"
          onSave={() => {}}
          onCancel={() => {}}
          steps={['Catat jualan', 'Kirim nota']}
        />
        <BarChart
          title="Penjualan 7 hari"
          summary="Hari ini tertinggi"
          data={[
            { label: 'Sen', value: 3 },
            { label: 'Sel', value: 5 },
          ]}
        />
        <Sparkline
          title="Kopi Susu"
          summary="Turun"
          values={[9, 7, 6]}
          value="6 pcs"
          caption="Habis dalam ±2 hari"
          tone="warning"
        />
        <Stepper
          steps={[
            { label: 'Masuk', state: 'done' },
            { label: 'Isi produk', state: 'current' },
          ]}
        />
        <SyncIndicator state={{ status: 'saved', secondsAgo: 2 }} />
        <aside aria-label="Panel samping" data-density="Compact">
          <SidebarHeader type="back" title="Stok masuk" onBack={() => {}} onClose={() => {}} />
          <SectionLabel label="Terakhir" />
          <QuickAction icon={<Package />} label="Stok masuk" />
          <LedgerRow tone="in" title="Gula aren" meta="14.30 · Sari" qty="+5 kg" />
          <SidebarFooter account="Toko Kopi Sari · Pemilik" webHref="https://stockbox.id" />
        </aside>
      </main>,
    );
    await act(async () => {});
    expect(await seriousViolations(container)).toEqual([]);
  });
});
