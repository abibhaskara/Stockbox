import { type SheetColumn, type SheetTab, type TemplateKey } from '@stockbox/contract/sheet';
import type { SheetsClient, SheetsRequest, SpreadsheetInfo } from './client';
import type { Row, StoreFile, TabLayout } from './store-file';
import {
  columnsFor,
  contractSheetId,
  painter,
  sheetProperties,
  tabsFor,
  toCell,
  type TemplateOptions,
} from './template';

/** Something Stockbox made that is gone or no longer calculates. */
export interface Problem {
  kind: 'tab' | 'column' | 'formula';
  tab: string;
  column?: string;
}

/** The ids of rows are gone: guessing them could mix up products, so a person has to undo it. */
export class CannotRepairError extends Error {
  constructor(readonly tab: string) {
    super(`Row ids of ${tab} are gone`);
    this.name = 'CannotRepairError';
  }
}

const works = (formula: unknown) =>
  typeof formula === 'string' && formula.startsWith('=') && !formula.includes('#REF!');

/** Sheets could not read the formula at all. */
const unreadable = (shown: unknown) => String(shown).startsWith('#ERROR!');

async function inspect(client: SheetsClient, file: StoreFile, template: TemplateKey) {
  const [layout, info] = await Promise.all([file.layout(), client.info(file.spreadsheetId)]);
  const tabs = tabsFor(template);
  const here = tabs.filter((t) => layout.has(t.key));
  const calculated = here.filter(
    (t) => t.key === 'dashboard' || t.columns.some((c) => c.type === 'formula'),
  );
  const ranges = calculated.map((t) => ({
    sheetId: layout.get(t.key)!.sheetId,
    ...(t.key === 'dashboard' ? {} : { rows: 1 }),
  }));
  const [formulas, shown] = await Promise.all([
    client.readCells(file.spreadsheetId, ranges, 'FORMULA'),
    client.readCells(file.spreadsheetId, ranges, 'UNFORMATTED_VALUE'),
  ]);
  const problems: Problem[] = [];
  for (const t of tabs) {
    const place = layout.get(t.key);
    if (!place) {
      problems.push({ kind: 'tab', tab: t.key });
      continue;
    }
    const lines = formulas[calculated.indexOf(t)] ?? [];
    const results = shown[calculated.indexOf(t)] ?? [];
    if (
      t.key === 'dashboard' &&
      (lines.flat().some((v) => String(v).includes('#REF!')) || results.flat().some(unreadable))
    ) {
      problems.push({ kind: 'formula', tab: t.key });
    }
    for (const c of columnsFor(t, template)) {
      const at = place.columns.get(c.key);
      if (at === undefined) problems.push({ kind: 'column', tab: t.key, column: c.key });
      else if (c.type === 'formula' && (!works(lines[0]?.[at]) || unreadable(results[0]?.[at]))) {
        problems.push({ kind: 'formula', tab: t.key, column: c.key });
      }
    }
  }
  return { problems, layout, info, tabs };
}

/** What is missing or broken in a store file. Reads only. */
export const checkFile = async (client: SheetsClient, file: StoreFile, template: TemplateKey) =>
  (await inspect(client, file, template)).problems;

/** The last known contents of every row the app wrote: tab → row id → row. */
async function history(file: StoreFile): Promise<Map<string, Map<string, Row>>> {
  const found = new Map<string, Map<string, Row>>();
  if (!(await file.layout()).has('_audit')) return found;
  for (const { tab, row_id: id, before, after } of (await file.read('_audit')).rows) {
    if (tab && id && before && !after) found.get(String(tab))?.delete(String(id)); // removed on purpose
    if (!tab || !id || !after) continue;
    try {
      const row = JSON.parse(String(after)) as Row;
      const rows = found.get(String(tab)) ?? new Map<string, Row>();
      found.set(String(tab), rows.set(String(id), row));
    } catch {
      // Changed by hand: nothing to learn from this line.
    }
  }
  return found;
}

/**
 * The requests that put back missing tabs, columns and formulas, for `StoreFile.writeFormulas`. Existing rows are never removed or
 * overwritten; lost values the app wrote are filled in again from `_audit`. The file's layout is
 * updated too, so more requests can be added to the same batch.
 */
export async function repairFile(
  client: SheetsClient,
  file: StoreFile,
  template: TemplateKey,
  about: Pick<TemplateOptions, 'storeId' | 'createdBy' | 'createdAt'>,
): Promise<{ problems: Problem[]; requests: SheetsRequest[]; locale: string }> {
  const { problems, layout, info, tabs } = await inspect(client, file, template);
  if (problems.length === 0) return { problems, requests: [], locale: info.locale };

  const missing = new Map<string, Set<string>>();
  for (const p of problems) {
    if (p.kind !== 'column') continue;
    missing.set(p.tab, (missing.get(p.tab) ?? new Set()).add(p.column!));
  }
  const known = await history(file);
  const damaged = tabs.filter((t) => missing.has(t.key));
  const contents = damaged.length
    ? await client.readSheets(
        file.spreadsheetId,
        damaged.map((t) => layout.get(t.key)!.sheetId),
      )
    : [];
  /** Row id per line, read before anything moves. */
  const ids = new Map(
    damaged.map((t, i) => {
      const at = layout.get(t.key)!.columns.get('id');
      const lines = contents[i]!.values.slice(1);
      if (missing.get(t.key)!.has('id') && lines.some(hasContent)) {
        throw new CannotRepairError(t.key);
      }
      return [t.key, at === undefined ? [] : lines.map((line) => String(line[at] ?? ''))];
    }),
  );

  // First the empty places, so every position below is final.
  const structure: SheetsRequest[] = [];
  for (const t of damaged) {
    structure.push(...makeRoom(t, template, layout.get(t.key)!, missing.get(t.key)!, info));
  }
  const added = tabs.filter((t) => !layout.has(t.key));
  for (const t of added) {
    const sheetId = freeId(contractSheetId(t.key), info);
    const title = freeTitle(t.name.id, info);
    const rows = (known.get(t.key)?.size ?? 0) + 200;
    const index = Math.min(tabs.indexOf(t), info.sheets.length);
    const properties = sheetProperties(t, template, { sheetId, title, index, rows });
    structure.push({ addSheet: { properties } });
    info.sheets.push({ sheetId, title, columnCount: properties.gridProperties.columnCount });
    layout.set(t.key, {
      sheetId,
      columns: new Map(columnsFor(t, template).map((c, i) => [c.key, i])),
    });
  }

  const paint = painter(template, {
    sheetId: (key) => layout.get(key)!.sheetId,
    title: (key) => info.sheets.find((s) => s.sheetId === layout.get(key)!.sheetId)!.title,
    column: (key, column) => layout.get(key)?.columns.get(column) ?? -1,
  });
  const fill = (t: SheetTab, columns: SheetColumn[], rows: (Row | undefined)[]) => {
    if (!rows.some(Boolean)) return;
    for (const c of columns) {
      if (c.type === 'formula') continue;
      const cells = rows.map((row) => [toCell(c.type, row?.[c.key])]);
      paint.write(t.key, cells, 1, layout.get(t.key)!.columns.get(c.key)!);
    }
  };

  for (const t of added) {
    paint.markTab(t);
    if (t.key === '_lists') paint.lists();
    if (t.key === '_config') paint.config();
    if (t.key === '_meta') paint.meta(about);
    paint.columns(t);
    fill(t, columnsFor(t, template), [...(known.get(t.key)?.values() ?? [])]);
  }
  for (const t of damaged) {
    const gone = missing.get(t.key)!;
    paint.columns(t, gone);
    const columns = columnsFor(t, template).filter((c) => gone.has(c.key));
    if (t.mode === 'config') {
      const cells = t.key === '_config' ? paint.configCells() : paint.metaCells(about);
      for (const c of columns) {
        const from = t.columns.indexOf(c);
        const lines = cells.map((line) => [line[from]!]);
        paint.write(t.key, lines, 0, layout.get(t.key)!.columns.get(c.key)!);
      }
    } else {
      const rows = known.get(t.key);
      fill(
        t,
        columns,
        ids.get(t.key)!.map((id) => rows?.get(id)),
      );
    }
  }
  const isNew = (tab: string) => added.some((t) => t.key === tab);
  // A formula does not find a deleted tab again by itself, even when the name is back.
  const usesNewTab = (c: SheetColumn) =>
    added.some((t) => c.formula?.array.includes(`{T:${t.key}}`));
  for (const t of tabs) {
    for (const c of columnsFor(t, template)) {
      if (!c.formula || isNew(t.key) || missing.get(t.key)?.has(c.key)) continue;
      const broken = problems.some((p) => p.tab === t.key && p.column === c.key);
      if (broken || usesNewTab(c)) paint.formulaTitle(t, c);
    }
  }
  paint.choicesFrom(new Set(added.map((t) => t.key)));
  paint.conditionalFormats((tab, column) => isNew(tab) || Boolean(missing.get(tab)?.has(column)));
  if (added.length || problems.some((p) => p.tab === 'dashboard')) paint.dashboard();
  return { problems, requests: [...structure, ...paint.requests], locale: info.locale };
}

/** Checkboxes fill empty lines with FALSE, so that does not count. */
const hasContent = (line: unknown[]) =>
  line.some((v) => v !== '' && v !== undefined && v !== false);

/** Adds an empty column for each missing one, right after its neighbour in the contract. */
function makeRoom(
  t: SheetTab,
  template: TemplateKey,
  { sheetId, columns }: TabLayout,
  gone: Set<string>,
  info: SpreadsheetInfo,
): SheetsRequest[] {
  const sheet = info.sheets.find((s) => s.sheetId === sheetId)!;
  let after = -1;
  const inserted = columnsFor(t, template).flatMap((c): SheetsRequest[] => {
    if (!gone.has(c.key)) {
      after = columns.get(c.key)!;
      return [];
    }
    const at = after + 1;
    for (const [key, position] of columns) if (position >= at) columns.set(key, position + 1);
    columns.set(c.key, at);
    after = at;
    const last = at >= sheet.columnCount++;
    return last
      ? [{ appendDimension: { sheetId, dimension: 'COLUMNS', length: 1 } }]
      : [
          {
            insertDimension: {
              range: { sheetId, dimension: 'COLUMNS', startIndex: at, endIndex: at + 1 },
              inheritFromBefore: false,
            },
          },
        ];
  });
  // A new column copies its neighbour's look and checkboxes (FALSE in every line): start clean.
  const cleaned = [...gone].map((key) => ({
    repeatCell: {
      range: {
        sheetId,
        startColumnIndex: columns.get(key)!,
        endColumnIndex: columns.get(key)! + 1,
      },
      cell: {},
      fields: 'userEnteredValue,userEnteredFormat,dataValidation',
    },
  }));
  return [...inserted, ...cleaned];
}

function freeId(wanted: number, info: SpreadsheetInfo): number {
  const used = info.sheets.map((s) => s.sheetId);
  let id = wanted;
  while (used.includes(id)) id += 1000;
  return id;
}

/** The owner may have a tab of their own with this name (Sheets ignores capitals). */
function freeTitle(wanted: string, info: SpreadsheetInfo): string {
  const used = info.sheets.map((s) => s.title.toLowerCase());
  let title = wanted;
  for (let n = 2; used.includes(title.toLowerCase()); n++) title = `${wanted} (${n})`;
  return title;
}
