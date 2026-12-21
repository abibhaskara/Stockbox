import type { TabKey } from '@stockbox/contract';
import { sheetContract, type SheetColumn } from '@stockbox/contract/sheet';
import type { CellValue, SheetsClient, SheetsRequest } from './client';
import { COLUMN_KEY, TAB_KEY, toCell } from './template';
import { fromSerial } from './values';

/** A tab or column Stockbox needs is gone (owner deleted it). Repair comes with "Cek data". */
export class DamagedFileError extends Error {
  constructor(readonly missing: string) {
    super(`Store file has no ${missing}`);
    this.name = 'DamagedFileError';
  }
}

export type Row = Record<string, CellValue | undefined>;

export interface TabLayout {
  sheetId: number;
  /** column key → position right now */
  columns: Map<string, number>;
}
export interface TabData {
  rows: Row[];
  /** Where each row is right now (0-based). Only for a write that follows immediately. */
  at: number[];
  /** First free line below everything the owner or the app typed. */
  end: number;
  lines: number;
}

/** One store's spreadsheet. Tabs and columns are located by metadata on every use. */
export class StoreFile {
  private layoutPromise: Promise<Map<string, TabLayout>> | undefined;

  constructor(
    private readonly client: SheetsClient,
    readonly spreadsheetId: string,
  ) {}

  /** Where the marked tabs and columns are; the same map every time. */
  layout(): Promise<Map<string, TabLayout>> {
    this.layoutPromise ??= this.client
      .findMetadata(this.spreadsheetId, [TAB_KEY, COLUMN_KEY])
      .then((found) => {
        const bySheet = new Map<number, TabLayout>();
        const tabs = new Map<string, TabLayout>();
        const at = (sheetId: number) => {
          let tab = bySheet.get(sheetId);
          if (!tab) bySheet.set(sheetId, (tab = { sheetId, columns: new Map() }));
          return tab;
        };
        for (const m of found) {
          if (m.metadataKey === TAB_KEY) {
            // A tab the owner duplicated carries the same mark: the first one stays ours.
            if (!tabs.has(m.metadataValue)) tabs.set(m.metadataValue, at(m.location.sheetId ?? 0));
          } else {
            const range = m.location.dimensionRange;
            at(range?.sheetId ?? 0).columns.set(m.metadataValue, range?.startIndex ?? 0);
          }
        }
        return tabs;
      });
    return this.layoutPromise;
  }

  private async tab(key: TabKey) {
    const layout = (await this.layout()).get(key);
    if (!layout) throw new DamagedFileError(key);
    const contractTab = sheetContract.tabs.find((t) => t.key === key)!;
    return { layout, columns: contractTab.columns };
  }

  async read(key: TabKey): Promise<TabData> {
    return (await this.readTabs(key))[0]!;
  }

  /** Several tabs in one request, as they were at the same moment. */
  async readTabs(...keys: TabKey[]): Promise<TabData[]> {
    const tabs = await Promise.all(keys.map((key) => this.tab(key)));
    const sheets = await this.client.readSheets(
      this.spreadsheetId,
      tabs.map((t) => t.layout.sheetId),
    );
    return tabs.map((tab, i) => this.parse(tab, sheets[i]!));
  }

  private parse(
    { layout, columns }: { layout: TabLayout; columns: SheetColumn[] },
    { range, values }: { range: string; values: CellValue[][] },
  ): TabData {
    // Checkboxes and formulas fill empty lines too, so they don't count as content.
    const typed = columns.filter((c) => c.type !== 'bool' && c.type !== 'formula');
    let end = 1;
    const rows: Row[] = [];
    const at: number[] = [];
    values.forEach((line, i) => {
      if (i === 0) return;
      const cell = (c: SheetColumn) => {
        const position = layout.columns.get(c.key);
        const value = position === undefined ? undefined : line[position];
        return value === '' ? undefined : value;
      };
      if (typed.every((c) => cell(c) === undefined)) return;
      end = i + 1;
      at.push(i);
      rows.push(
        Object.fromEntries(
          columns.map((c) => {
            const value = cell(c);
            const time = c.type === 'datetime' && typeof value === 'number';
            return [c.key, time ? fromSerial(value) : value];
          }),
        ),
      );
    });
    return { rows, at, end, lines: Number(/(\d+)$/.exec(range)?.[1] ?? values.length) };
  }

  /** Adds lines at the bottom of an append-only tab (they hold no formulas). */
  async append(key: TabKey, rows: Row[]): Promise<SheetsRequest[]> {
    const { layout, columns } = await this.tab(key);
    return [
      {
        appendCells: {
          sheetId: layout.sheetId,
          rows: rows.map((row) => {
            const values: Record<string, unknown>[] = [];
            for (const c of columns) {
              // Some columns exist in one template only: missing is fine when there is no value.
              if (row[c.key] === undefined) continue;
              values[this.position(key, layout, c.key)] = toCell(c.type, row[c.key]);
            }
            return { values: Array.from(values, (v) => v ?? {}) };
          }),
          fields: 'userEnteredValue',
        },
      },
    ];
  }

  /**
   * Adds one line to an editable tab, below the last line in use. `appendCells` cannot be used
   * here: the array formulas would count as content, and their cells must stay empty.
   */
  async insert(
    key: TabKey,
    row: Row,
    current: Pick<TabData, 'end' | 'lines'>,
  ): Promise<SheetsRequest[]> {
    const { layout, columns } = await this.tab(key);
    const requests: SheetsRequest[] = [];
    if (current.end >= current.lines) {
      requests.push({
        appendDimension: { sheetId: layout.sheetId, dimension: 'ROWS', length: 200 },
      });
    }
    const cells = columns
      .filter(
        (c) => c.type !== 'formula' && (row[c.key] !== undefined || layout.columns.has(c.key)),
      )
      .map((c) => ({
        at: this.position(key, layout, c.key),
        cell: toCell(c.type, row[c.key]),
      }))
      .sort((a, b) => a.at - b.at);
    // Neighbouring columns go together; a formula or a column of the owner's own splits the line.
    let run: typeof cells = [];
    const flush = () => {
      if (!run.length) return;
      requests.push({
        updateCells: {
          start: { sheetId: layout.sheetId, rowIndex: current.end, columnIndex: run[0]!.at },
          rows: [{ values: run.map((c) => c.cell) }],
          fields: 'userEnteredValue',
        },
      });
    };
    for (const c of cells) {
      if (run.length && c.at !== run.at(-1)!.at + 1) {
        flush();
        run = [];
      }
      run.push(c);
    }
    flush();
    return requests;
  }

  /** Changes some cells of one row. `line` is its `at` from a read just before; undefined clears. */
  async update(key: TabKey, line: number, changes: Row): Promise<SheetsRequest[]> {
    const { layout, columns } = await this.tab(key);
    return Object.entries(changes).map(([column, value]) => {
      const { type } = columns.find((c) => c.key === column)!;
      const start = {
        sheetId: layout.sheetId,
        rowIndex: line,
        columnIndex: this.position(key, layout, column),
      };
      const rows = [{ values: [toCell(type, value)] }];
      return { updateCells: { start, rows, fields: 'userEnteredValue' } };
    });
  }

  async write(requests: SheetsRequest[]): Promise<void> {
    await this.client.batchUpdate(this.spreadsheetId, requests);
  }

  /**
   * Like `write`, for requests with formulas in English. Sheets reads formulas in the language the
   * file has when a request arrives, so the switch to English must be a request of its own.
   */
  async writeFormulas(requests: SheetsRequest[], locale: string): Promise<void> {
    const speak = (language: string) => ({
      updateSpreadsheetProperties: { properties: { locale: language }, fields: 'locale' },
    });
    await this.write([speak('en_US')]);
    try {
      await this.write([...requests, speak(locale)]);
    } catch (error) {
      await this.write([speak(locale)]).catch(() => {}); // the first problem is the one to report
      throw error;
    }
  }

  private position(tab: string, layout: TabLayout, column: string): number {
    const position = layout.columns.get(column);
    if (position === undefined) throw new DamagedFileError(`${tab}.${column}`);
    return position;
  }
}
