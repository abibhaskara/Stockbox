import {
  sheetContract as contract,
  type SheetColumn,
  type SheetTab,
  type TemplateKey,
} from '@stockbox/contract/sheet';
import type { SheetsRequest } from './client';
import { toSerial } from './values';

/** How a tab and a column are found again after the owner renames or moves them. */
export const TAB_KEY = 'stockbox.tab';
export const COLUMN_KEY = 'stockbox.col';

const ROWS = 1000;
const LIST_ROWS = 200;
const FORMATS = {
  money: { type: 'NUMBER', pattern: '"Rp "#,##0;-"Rp "#,##0' },
  qty: { type: 'NUMBER', pattern: '#,##0.###' },
  int: { type: 'NUMBER', pattern: '0' },
  datetime: { type: 'DATE_TIME', pattern: 'dd mmm yyyy hh:mm' },
  date: { type: 'DATE', pattern: 'dd mmm yyyy' },
} as const;

export interface TemplateOptions {
  storeId: string;
  name: string;
  template: TemplateKey;
  /** Shown in the hidden `_meta` tab of the owner's own file. */
  createdBy: string;
  createdAt: string;
}

const rgb = (hex: string) => ({
  rgbColor: {
    red: parseInt(hex.slice(1, 3), 16) / 255,
    green: parseInt(hex.slice(3, 5), 16) / 255,
    blue: parseInt(hex.slice(5, 7), 16) / 255,
  },
});
const columnLetter = (index: number): string =>
  (index >= 26 ? columnLetter(Math.floor(index / 26) - 1) : '') +
  String.fromCharCode(65 + (index % 26));

const tabByKey = (key: string) => contract.tabs.find((t) => t.key === key)!;

type Cell = Record<string, unknown>;
const text = (stringValue: string): Cell => ({ userEnteredValue: { stringValue } });
const number = (numberValue: number): Cell => ({ userEnteredValue: { numberValue } });
const formula = (formulaValue: string): Cell => ({ userEnteredValue: { formulaValue } });

export const tabsFor = (template: TemplateKey): SheetTab[] =>
  contract.tabs
    .filter((t) => !contract.templates[template].skip_tabs.includes(t.key))
    .sort((a, b) => a.order - b.order);
export const columnsFor = (tab: SheetTab, template: TemplateKey): SheetColumn[] =>
  tab.columns.filter((c) => !c.fnb_only || template === 'fnb');

/** Where tabs and columns are: contract order in a new file, the marks in an existing one. */
export interface Place {
  sheetId(tab: string): number;
  title(tab: string): string;
  /** Position of a column, -1 when this template has none. */
  column(tab: string, column: string): number;
}

export const contractSheetId = (key: string) => 100 + contract.tabs.findIndex((t) => t.key === key);

function listsFor(template: TemplateKey) {
  return {
    ...contract.lists,
    categories: contract.templates[template].categories,
    labels: contract.templates[template].labels,
  };
}

export function sheetProperties(
  t: SheetTab,
  template: TemplateKey,
  at: { sheetId: number; title: string; index: number; rows?: number },
) {
  return {
    sheetId: at.sheetId,
    title: at.title,
    index: at.index,
    hidden: Boolean(t.hidden),
    ...(t.color ? { tabColorStyle: rgb(t.color) } : {}),
    gridProperties: {
      rowCount: t.key === '_lists' ? LIST_ROWS : Math.max(ROWS, at.rows ?? 0),
      columnCount:
        t.key === '_lists'
          ? Object.keys(listsFor(template)).length
          : t.key === 'dashboard'
            ? 8
            : columnsFor(t, template).length,
      frozenRowCount: t.key === 'dashboard' ? 0 : 1,
      frozenColumnCount: t.mode === 'mutable' ? 2 : 0,
      hideGridlines: t.key === 'dashboard',
    },
  };
}

/**
 * Everything needed to build a store file with two writes: `spreadsheets.create` and one
 * `batchUpdate`. The file starts in en_US so formulas are read in English syntax; the last request
 * switches it to id_ID and Sheets translates them for the owner.
 */
export function buildTemplate(options: TemplateOptions): {
  create: Record<string, unknown>;
  requests: SheetsRequest[];
} {
  const { template } = options;
  const tabs = tabsFor(template);
  const create = {
    properties: { title: options.name, locale: 'en_US', timeZone: 'Asia/Jakarta' },
    sheets: tabs.map((t, index) => ({
      properties: sheetProperties(t, template, {
        sheetId: contractSheetId(t.key),
        title: t.name.id,
        index,
      }),
    })),
  };
  const paint = painter(template, {
    sheetId: contractSheetId,
    title: (key) => tabByKey(key).name.id,
    column: (key, column) => columnsFor(tabByKey(key), template).findIndex((c) => c.key === column),
  });
  tabs.forEach(paint.markTab);
  paint.lists();
  paint.config();
  paint.meta(options);
  tabs.forEach((t) => paint.columns(t));
  paint.conditionalFormats();
  paint.dashboard();
  paint.locale('id_ID');
  return { create, requests: paint.requests };
}

/** Writes the parts of a store file as Sheets requests, for a new file and for repairs. */
export function painter(template: TemplateKey, place: Place) {
  const { sheetId } = place;
  const tabs = tabsFor(template);
  const lists = listsFor(template);
  const listKeys = Object.keys(lists) as (keyof typeof lists)[];
  const title = (key: string) => `'${place.title(key).replaceAll("'", "''")}'`;
  const letterOf = (ref: string) => {
    const [tab = '', column = ''] = ref.split('.');
    return columnLetter(place.column(tab, column));
  };
  /** `{T:sales}` → 'Penjualan', `{A:sales.due}` → K. */
  const resolve = (f: string) =>
    f.replace(/\{([TA]):([a-z_.]+)\}/g, (_, kind: string, ref: string) =>
      kind === 'T' ? title(ref) : letterOf(ref),
    );

  const requests: SheetsRequest[] = [];
  const write = (tab: string, rows: Cell[][], row = 0, column = 0, fields = 'userEnteredValue') =>
    requests.push({
      updateCells: {
        start: { sheetId: sheetId(tab), rowIndex: row, columnIndex: column },
        rows: rows.map((values) => ({ values })),
        fields,
      },
    });
  const protect = (range: Record<string, unknown>, description: string) =>
    requests.push({
      addProtectedRange: { protectedRange: { range, description, warningOnly: true } },
    });

  function markTab(t: SheetTab) {
    requests.push({
      createDeveloperMetadata: {
        developerMetadata: {
          metadataKey: TAB_KEY,
          metadataValue: t.key,
          location: { sheetId: sheetId(t.key) },
          visibility: 'DOCUMENT',
        },
      },
    });
  }

  function writeLists() {
    const height = Math.max(...listKeys.map((k) => lists[k].length));
    write('_lists', [
      listKeys.map((k) => text(k)),
      ...Array.from({ length: height }, (_, i) =>
        listKeys.map((k) => (lists[k][i] === undefined ? {} : text(lists[k][i]))),
      ),
    ]);
  }
  const configCells = () => [
    ['key', 'value', 'note'].map(text),
    ...contract.config.map((c) => [text(c.key), text(c.value), text(c.note)]),
  ];
  const metaCells = (about: Pick<TemplateOptions, 'storeId' | 'createdBy' | 'createdAt'>) => [
    ['key', 'value'].map(text),
    [text('schema_version'), number(contract.schemaVersion)],
    [text('database_id'), text(about.storeId)],
    [text('template'), text(template)],
    [text('created_by'), text(about.createdBy)],
    [text('created_at'), text(about.createdAt)],
    [text('app'), text('Stockbox')],
  ];

  /** Marks, titles, formats and rules of a tab, or of some of its columns. */
  function columns(t: SheetTab, only?: Set<string>) {
    if (t.columns.length === 0) return;
    const id = sheetId(t.key);
    const mine = columnsFor(t, template)
      .filter((c) => !only || only.has(c.key))
      .map((c) => [c, place.column(t.key, c.key)] as const);
    for (const [c, i] of mine) {
      requests.push({
        createDeveloperMetadata: {
          developerMetadata: {
            metadataKey: COLUMN_KEY,
            metadataValue: c.key,
            location: {
              dimensionRange: {
                sheetId: id,
                dimension: 'COLUMNS',
                startIndex: i,
                endIndex: i + 1,
              },
            },
            visibility: 'DOCUMENT',
          },
        },
      });
    }
    if (t.mode === 'config') {
      if (t.protected && !only) protect({ sheetId: id }, 'Stockbox: jangan diubah');
      return;
    }

    const headerFormat = {
      userEnteredFormat: {
        backgroundColorStyle: rgb(t.color ?? '#475569'),
        textFormat: { bold: true, foregroundColorStyle: rgb('#FFFFFF') },
      },
    };
    const titles = mine.map(([c]) => ({ ...titleCell(c), ...headerFormat }));
    const fields = 'userEnteredValue,userEnteredFormat(backgroundColorStyle,textFormat)';
    if (only) mine.forEach(([, i], n) => write(t.key, [[titles[n]!]], 0, i, fields));
    else write(t.key, [titles], 0, 0, fields);

    for (const [c, i] of mine) {
      const cells = { sheetId: id, startRowIndex: 1, startColumnIndex: i, endColumnIndex: i + 1 };
      const kind = c.type === 'formula' ? (t.key === 'products' ? 'qty' : 'money') : c.type;
      if (kind in FORMATS) {
        requests.push({
          repeatCell: {
            range: cells,
            cell: { userEnteredFormat: { numberFormat: FORMATS[kind as keyof typeof FORMATS] } },
            fields: 'userEnteredFormat.numberFormat',
          },
        });
      }
      const rule = validationFor(c);
      if (rule) requests.push({ setDataValidation: { range: cells, rule } });
      if (c.width || c.hidden) {
        const properties = {
          ...(c.width ? { pixelSize: c.width } : {}),
          ...(c.hidden ? { hiddenByUser: true } : {}),
        };
        requests.push({
          updateDimensionProperties: {
            range: { sheetId: id, dimension: 'COLUMNS', startIndex: i, endIndex: i + 1 },
            properties,
            fields: Object.keys(properties).join(','),
          },
        });
      }
      if (c.type === 'formula') {
        protect(
          { sheetId: id, startColumnIndex: i, endColumnIndex: i + 1 },
          'Stockbox: dihitung otomatis',
        );
      }
    }
    if (only) return;
    if (t.mode === 'append_only') protect({ sheetId: id }, 'Stockbox: riwayat, jangan diubah');
    else protect({ sheetId: id, startRowIndex: 0, endRowIndex: 1 }, 'Stockbox: judul kolom');
    if (!t.hidden) requests.push({ setBasicFilter: { filter: { range: { sheetId: id } } } });
  }

  const titleCell = (c: SheetColumn) =>
    c.formula ? formula(resolve(c.formula.array).replace('%LABEL%', c.label.id)) : text(c.label.id);

  /** Puts back the formula in a column title. */
  const formulaTitle = (t: SheetTab, c: SheetColumn) =>
    write(t.key, [[titleCell(c)]], 0, place.column(t.key, c.key));

  /** Puts back the choices of columns that point to one of these tabs. */
  function choicesFrom(sources: Set<string>) {
    for (const t of tabs) {
      if (t.mode === 'config') continue;
      for (const c of columnsFor(t, template)) {
        const source = c.type === 'enum' ? '_lists' : c.type === 'ref' ? c.ref : undefined;
        const rule = source && sources.has(source) ? validationFor(c) : undefined;
        if (rule) requests.push({ setDataValidation: { range: below(t.key, c.key), rule } });
      }
    }
  }

  function validationFor(c: SheetColumn): Record<string, unknown> | undefined {
    const condition = (type: string, ...values: string[]) => ({
      type,
      values: values.map((userEnteredValue) => ({ userEnteredValue })),
    });
    switch (c.type) {
      case 'enum': {
        const col = columnLetter(listKeys.indexOf(c.enum!));
        const range = `=${title('_lists')}!$${col}$2:$${col}$${LIST_ROWS}`;
        return { condition: condition('ONE_OF_RANGE', range), strict: true, showCustomUi: true };
      }
      case 'ref': {
        const target = tabs.find((t) => t.key === c.ref);
        if (!target) return undefined;
        const range = `=${title(target.key)}!$A$2:$A`;
        return { condition: condition('ONE_OF_RANGE', range), strict: false, showCustomUi: false };
      }
      case 'bool':
        return { condition: { type: 'BOOLEAN' }, strict: true, showCustomUi: true };
      case 'money':
      case 'qty':
      case 'int':
        return {
          condition: condition('NUMBER_BETWEEN', '-1000000000000', '1000000000000'),
          strict: true,
          inputMessage: 'Isi dengan angka saja',
        };
      default:
        return undefined;
    }
  }

  /** A column without its title. */
  const below = (tab: string, column: string) => {
    const i = place.column(tab, column);
    return { sheetId: sheetId(tab), startRowIndex: 1, startColumnIndex: i, endColumnIndex: i + 1 };
  };
  const conditional = (ref: string, type: string, value: string, format: Record<string, unknown>) =>
    requests.push({
      addConditionalFormatRule: {
        index: 0,
        rule: {
          ranges: [below(...(ref.split('.') as [string, string]))],
          booleanRule: { condition: { type, values: [{ userEnteredValue: value }] }, format },
        },
      },
    });
  /** Low stock in red, sale status in colour. `touched` limits it to repaired columns. */
  function conditionalFormats(touched: (tab: string, column: string) => boolean = () => true) {
    if (touched('products', 'on_hand') || touched('products', 'min_stock')) {
      const [stock, minimum] = [letterOf('products.on_hand'), letterOf('products.min_stock')];
      conditional(
        'products.on_hand',
        'CUSTOM_FORMULA',
        `=AND(ISNUMBER($${stock}2),$${minimum}2>0,$${stock}2<=$${minimum}2)`,
        {
          backgroundColorStyle: rgb('#FDE2E1'),
          textFormat: { bold: true, foregroundColorStyle: rgb('#B42318') },
        },
      );
    }
    if (touched('sales', 'status')) {
      for (const [status, colour] of [
        ['Lunas', '#067647'],
        ['Belum dibayar', '#B54708'],
        ['Dibatalkan', '#98A2B3'],
      ] as const) {
        conditional('sales.status', 'TEXT_EQ', status, {
          textFormat: { bold: true, foregroundColorStyle: rgb(colour) },
        });
      }
    }
  }

  function addDashboard() {
    const styled = (cell: Cell, textFormat: Cell, numberFormat?: Cell): Cell => ({
      ...cell,
      userEnteredFormat: { textFormat, ...(numberFormat ? { numberFormat } : {}) },
    });
    const put = (row: number, column: number, cells: Cell[]) =>
      write(
        'dashboard',
        [cells],
        row,
        column,
        'userEnteredValue,userEnteredFormat(textFormat,numberFormat)',
      );
    const between = (sum: string, from: string, to: string) =>
      resolve(
        `SUMIFS({T:sale_lines}!{A:${sum}}:{A:${sum}},{T:sale_lines}!{A:sale_lines.date}:{A:sale_lines.date},">="&${from},{T:sale_lines}!{A:sale_lines.date}:{A:sale_lines.date},"<"&${to})`,
      );
    const today = (sum: string) => between(sum, 'TODAY()', '(TODAY()+1)');
    const p = (column: string) =>
      resolve(`{T:products}!{A:products.${column}}2:{A:products.${column}}`);
    const label = { bold: true };

    put(0, 0, [
      styled(text('Ringkasan toko'), {
        bold: true,
        fontSize: 18,
        foregroundColorStyle: rgb('#0F7B5F'),
      }),
    ]);
    put(1, 0, [
      styled(text('Angka di sini dihitung otomatis dari tab lain.'), {
        foregroundColorStyle: rgb('#667085'),
      }),
    ]);
    const tiles: [string, string, Cell][] = [
      ['Penjualan hari ini', `=${today('sale_lines.total')}`, FORMATS.money],
      [
        'Untung hari ini',
        `=${today('sale_lines.total')}-${today('sale_lines.cost_total')}`,
        FORMATS.money,
      ],
      [
        'Belum dibayar pelanggan',
        resolve('=SUM({T:sales}!{A:sales.due}2:{A:sales.due})'),
        FORMATS.money,
      ],
      [
        'Hutang ke pemasok',
        resolve('=SUM({T:purchases}!{A:purchases.due}2:{A:purchases.due})'),
        FORMATS.money,
      ],
      [
        'Barang hampir habis',
        `=SUMPRODUCT(ISNUMBER(${p('on_hand')})*(${p('on_hand')}<=${p('min_stock')})*(${p('min_stock')}>0))`,
        FORMATS.int,
      ],
    ];
    tiles.forEach(([title, f, format], i) =>
      put(3 + i, 0, [text(title), styled(formula(f), { bold: true, fontSize: 13 }, format)]),
    );
    put(10, 0, [styled(text('Penjualan 7 hari terakhir'), label)]);
    for (let i = 0; i < 7; i++) {
      const row = 12 + i; // as the owner sees it
      put(row - 1, 0, [
        styled(formula(`=TODAY()-${6 - i}`), {}, { type: 'DATE', pattern: 'ddd, dd mmm' }),
        styled(
          formula(`=${between('sale_lines.total', `$A${row}`, `($A${row}+1)`)}`),
          {},
          FORMATS.money,
        ),
      ]);
    }
    put(10, 3, [styled(text('Barang hampir habis'), label)]);
    put(11, 3, [
      formula(
        `=IFERROR(FILTER({${p('name')},${p('on_hand')},${p('unit')}},ISNUMBER(${p('on_hand')}),${p('min_stock')}>0,${p('on_hand')}<=${p('min_stock')}),"Semua stok aman")`,
      ),
    ]);
    for (const [i, pixelSize] of [220, 160, 100, 200].entries()) {
      requests.push({
        updateDimensionProperties: {
          range: {
            sheetId: sheetId('dashboard'),
            dimension: 'COLUMNS',
            startIndex: i,
            endIndex: i + 1,
          },
          properties: { pixelSize },
          fields: 'pixelSize',
        },
      });
    }
  }

  return {
    requests,
    markTab,
    lists: writeLists,
    config: () => write('_config', configCells()),
    meta: (about: Parameters<typeof metaCells>[0]) => write('_meta', metaCells(about)),
    configCells,
    metaCells,
    columns,
    formulaTitle,
    choicesFrom,
    conditionalFormats,
    dashboard: addDashboard,
    write,
    locale: (locale: string) =>
      requests.push({
        updateSpreadsheetProperties: { properties: { locale }, fields: 'locale' },
      }),
  };
}

/** Value for one cell, by column type. Text is always literal: `=…` typed by a user stays text. */
export function toCell(type: SheetColumn['type'], value: unknown): Cell {
  if (value === undefined || value === null || value === '') return {};
  if (typeof value === 'boolean') return { userEnteredValue: { boolValue: value } };
  if (typeof value === 'number') return number(value);
  if (type === 'datetime' || type === 'date') return number(toSerial(String(value)));
  return text(String(value));
}
