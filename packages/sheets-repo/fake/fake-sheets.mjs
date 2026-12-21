// In-memory stand-in for the Google Sheets and Drive endpoints we use. Plain JavaScript so the
// browser tests can run it with node directly. Formulas are stored, not calculated.
// Unknown request types are refused, so a typo in a batch fails here as it would at Google.
import { randomUUID } from 'node:crypto';

const FORMAT_ONLY = new Set([
  'repeatCell',
  'setDataValidation',
  'updateDimensionProperties',
  'addProtectedRange',
  'addConditionalFormatRule',
  'setBasicFilter',
]);
const valueOf = (cell) => {
  const v = cell?.userEnteredValue ?? {};
  return v.stringValue ?? v.numberValue ?? v.boolValue ?? v.formulaValue;
};

export function createFakeSheets() {
  /** id → { properties, sheets: Map(sheetId → { title, rowCount, grid }), metadata } */
  const files = new Map();
  const calls = { read: 0, write: 0 };
  /** Set to make the next calls fail, e.g. [429, 429]. */
  const failures = [];

  function apply(file, request) {
    const [kind] = Object.keys(request);
    const r = request[kind];
    const sheet = (id) => {
      const found = file.sheets.get(id ?? 0);
      if (!found) throw new Error(`no sheet ${id}`);
      return found;
    };
    const put = (s, row, column, cells) => {
      if (row >= s.rowCount) throw new Error('outside the grid');
      const line = (s.grid[row] ??= []);
      cells.forEach((cell, i) => (line[column + i] = valueOf(cell)));
    };
    if (kind === 'createDeveloperMetadata') {
      file.metadata.push(structuredClone(r.developerMetadata));
    } else if (kind === 'updateCells') {
      const { sheetId, rowIndex = 0, columnIndex = 0 } = r.start;
      r.rows.forEach((row, i) => put(sheet(sheetId), rowIndex + i, columnIndex, row.values));
    } else if (kind === 'appendCells') {
      const s = sheet(r.sheetId);
      let last = s.grid.length;
      while (last > 0 && !(s.grid[last - 1] ?? []).some((v) => v !== undefined && v !== '')) last--;
      s.rowCount = Math.max(s.rowCount, last + r.rows.length);
      r.rows.forEach((row, i) => put(s, last + i, 0, row.values));
    } else if (kind === 'appendDimension') {
      sheet(r.sheetId).rowCount += r.length;
    } else if (kind === 'updateSpreadsheetProperties') {
      Object.assign(file.properties, r.properties);
    } else if (!FORMAT_ONLY.has(kind)) {
      throw new Error(`unknown request ${kind}`);
    }
  }

  /** Handles one HTTP call; undefined when the path is not ours. */
  function handle(method, path, body) {
    const drive = /^\/drive\/v3\/files\/([\w-]+)$/.exec(path);
    if (drive && method === 'DELETE') {
      return files.delete(drive[1]) ? [204, undefined] : [404, {}];
    }
    if (method !== 'POST') return undefined;
    if (failures.length) return [failures.shift(), { error: { message: 'fake failure' } }];

    if (path === '/v4/spreadsheets') {
      calls.write++;
      const id = `fake-${randomUUID()}`;
      files.set(id, {
        properties: { ...body.properties },
        metadata: [],
        sheets: new Map(
          body.sheets.map(({ properties: p }) => [
            p.sheetId,
            { title: p.title, rowCount: p.gridProperties.rowCount, grid: [] },
          ]),
        ),
      });
      return [200, { spreadsheetId: id }];
    }
    const match =
      /^\/v4\/spreadsheets\/([\w-]+)(:batchUpdate|\/developerMetadata:search|\/values:batchGetByDataFilter)$/.exec(
        path,
      );
    if (!match) return undefined;
    const file = files.get(match[1]);
    if (!file) return [404, { error: { message: 'not found' } }];

    if (match[2] === ':batchUpdate') {
      calls.write++;
      const copy = structuredClone(file); // all or nothing, like the real one
      try {
        body.requests.forEach((r) => apply(copy, r));
      } catch (error) {
        return [400, { error: { message: `Invalid requests[0]: ${error.message}` } }];
      }
      files.set(match[1], copy);
      return [200, { spreadsheetId: match[1] }];
    }
    calls.read++;
    if (match[2] === '/developerMetadata:search') {
      const keys = body.dataFilters.map((f) => f.developerMetadataLookup.metadataKey);
      const found = file.metadata.filter((m) => keys.includes(m.metadataKey));
      return [200, { matchedDeveloperMetadata: found.map((m) => ({ developerMetadata: m })) }];
    }
    const valueRanges = body.dataFilters.map((filter) => {
      const s = file.sheets.get(filter.gridRange.sheetId);
      return {
        dataFilters: [filter],
        valueRange: {
          range: `'${s.title}'!A1:Z${s.rowCount}`,
          values: Array.from(s.grid, (line) => Array.from(line ?? [], (v) => v ?? '')),
        },
      };
    });
    return [200, { valueRanges }];
  }

  return { files, calls, failures, handle };
}
