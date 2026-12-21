/** The few Google Sheets / Drive calls we use, over plain HTTP. */
export type SheetsRequest = Record<string, unknown>;
export type CellValue = string | number | boolean;

export interface MatchedMetadata {
  metadataKey: string;
  metadataValue: string;
  location: { sheetId?: number; dimensionRange?: { sheetId?: number; startIndex?: number } };
}

export interface SpreadsheetInfo {
  locale: string;
  sheets: { sheetId: number; title: string; columnCount: number }[];
}

export interface SheetsClient {
  /** Language, tab names and widths; no cell contents. */
  info(spreadsheetId: string): Promise<SpreadsheetInfo>;
  /** Formulas as typed or their results, of whole tabs or only their first `rows` lines. */
  readCells(
    spreadsheetId: string,
    tabs: { sheetId: number; rows?: number }[],
    as: 'FORMULA' | 'UNFORMATTED_VALUE',
  ): Promise<CellValue[][][]>;
  create(body: unknown): Promise<string>;
  batchUpdate(spreadsheetId: string, requests: SheetsRequest[]): Promise<void>;
  findMetadata(spreadsheetId: string, keys: string[]): Promise<MatchedMetadata[]>;
  /** Whole tabs, in the order asked. `range` tells how many rows the tab has. */
  readSheets(
    spreadsheetId: string,
    sheetIds: number[],
  ): Promise<{ range: string; values: CellValue[][] }[]>;
  deleteFile(spreadsheetId: string): Promise<void>;
}

/** Google refused a call. Carries no cell contents, so it is safe to log (Invariant 2). */
export class SheetsError extends Error {
  constructor(
    readonly status: number,
    readonly operation: string,
    detail = '',
  ) {
    super(`Google Sheets ${operation} failed (${status})${detail}`);
    this.name = 'SheetsError';
  }
}

export interface HttpSheetsOptions {
  accessToken: () => Promise<string>;
  sheetsUrl?: string;
  driveUrl?: string;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

const MAX_TRIES = 5;

export function httpSheetsClient(options: HttpSheetsOptions): SheetsClient {
  const {
    accessToken,
    sheetsUrl = 'https://sheets.googleapis.com',
    driveUrl = 'https://www.googleapis.com',
    fetch: doFetch = fetch,
    sleep = (ms) => new Promise((done) => setTimeout(done, ms)),
  } = options;

  async function call<T>(
    operation: string,
    method: string,
    url: string,
    body: unknown,
    repeatable: boolean,
  ): Promise<T> {
    const token = await accessToken();
    for (let attempt = 1; ; attempt++) {
      const res = await doFetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });
      if (res.ok) return (res.status === 204 ? undefined : await res.json()) as T;
      // 429 means nothing was done. After a 5xx a write may have happened, so only reads repeat.
      const again = res.status === 429 || (repeatable && res.status >= 500);
      if (!again || attempt === MAX_TRIES) {
        throw new SheetsError(res.status, operation, await requestIndex(res));
      }
      await sleep(Math.min(8000, 500 * 2 ** attempt) * (0.5 + Math.random() / 2));
    }
  }

  const base = `${sheetsUrl}/v4/spreadsheets`;
  async function readRanges(
    id: string,
    ranges: { sheetId: number; startRowIndex?: number; endRowIndex?: number }[],
    valueRenderOption: 'UNFORMATTED_VALUE' | 'FORMULA',
  ): Promise<{ range: string; values: CellValue[][] }[]> {
    const res = await call<{
      valueRanges?: {
        valueRange: { range: string; values?: CellValue[][] };
        dataFilters: { gridRange?: { sheetId?: number } }[];
      }[];
    }>(
      'readSheets',
      'POST',
      `${base}/${id}/values:batchGetByDataFilter`,
      {
        dataFilters: ranges.map((gridRange) => ({ gridRange })),
        valueRenderOption,
        dateTimeRenderOption: 'SERIAL_NUMBER',
        majorDimension: 'ROWS',
      },
      true,
    );
    return ranges.map(({ sheetId }) => {
      const hit = res.valueRanges?.find((r) =>
        r.dataFilters.some((f) => (f.gridRange?.sheetId ?? 0) === sheetId),
      );
      if (!hit) throw new SheetsError(404, 'readSheets');
      return { range: hit.valueRange.range, values: hit.valueRange.values ?? [] };
    });
  }

  return {
    async create(body) {
      const url = `${base}?fields=spreadsheetId`;
      return (await call<{ spreadsheetId: string }>('create', 'POST', url, body, false))
        .spreadsheetId;
    },
    async batchUpdate(id, requests) {
      const url = `${base}/${id}:batchUpdate?fields=spreadsheetId`;
      await call('batchUpdate', 'POST', url, { requests }, false);
    },
    async findMetadata(id, keys) {
      const res = await call<{
        matchedDeveloperMetadata?: { developerMetadata: MatchedMetadata }[];
      }>(
        'findMetadata',
        'POST',
        `${base}/${id}/developerMetadata:search`,
        { dataFilters: keys.map((metadataKey) => ({ developerMetadataLookup: { metadataKey } })) },
        true,
      );
      return (res.matchedDeveloperMetadata ?? []).map((m) => m.developerMetadata);
    },
    async info(id) {
      const fields =
        'properties.locale,sheets.properties(sheetId,title,gridProperties.columnCount)';
      const res = await call<{
        properties: { locale: string };
        sheets: {
          properties: { sheetId?: number; title: string; gridProperties?: { columnCount: number } };
        }[];
      }>('info', 'GET', `${base}/${id}?fields=${encodeURIComponent(fields)}`, undefined, true);
      return {
        locale: res.properties.locale,
        sheets: res.sheets.map(({ properties: p }) => ({
          sheetId: p.sheetId ?? 0,
          title: p.title,
          columnCount: p.gridProperties?.columnCount ?? 0,
        })),
      };
    },
    readSheets: (id, sheetIds) =>
      readRanges(
        id,
        sheetIds.map((sheetId) => ({ sheetId })),
        'UNFORMATTED_VALUE',
      ),
    async readCells(id, tabs, as) {
      if (tabs.length === 0) return [];
      const ranges = tabs.map(({ sheetId, rows }) => ({
        sheetId,
        ...(rows ? { startRowIndex: 0, endRowIndex: rows } : {}),
      }));
      return (await readRanges(id, ranges, as)).map((r) => r.values);
    },
    async deleteFile(id) {
      await call('deleteFile', 'DELETE', `${driveUrl}/drive/v3/files/${id}`, undefined, true);
    },
  };
}

/** Which request in a batch was refused ("requests[12].addFilter"), without the message text. */
async function requestIndex(res: Response): Promise<string> {
  const text = await res.text().catch(() => '');
  return /requests\[\d+\](\.\w+)?/.exec(text)?.[0].replace(/^/, ' at ') ?? '';
}
