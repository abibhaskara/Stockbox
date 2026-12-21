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

const newSheet = ({ title, gridProperties: { rowCount, columnCount } }) => ({
  title,
  rowCount,
  columnCount,
  grid: [],
});

/** Inserts (+1) or deletes (-1) one column, and moves the marks along. */
function moveColumns(file, sheetId, at, by) {
  const s = file.sheets.get(sheetId);
  s.columnCount += by;
  for (const line of s.grid) {
    if (!line) continue;
    if (by === 1) {
      line.length = Math.max(line.length, at);
      line.splice(at, 0, undefined);
    } else line.splice(at, 1);
  }
  const here = (m) => m.location.dimensionRange?.sheetId === sheetId;
  if (by === -1) {
    file.metadata = file.metadata.filter(
      (m) => !here(m) || m.location.dimensionRange.startIndex !== at,
    );
  }
  for (const m of file.metadata) {
    const range = m.location.dimensionRange;
    if (here(m) && range.startIndex >= at) {
      range.startIndex += by;
      range.endIndex += by;
    }
  }
}

export function createFakeSheets() {
  /** id → { properties, sheets: Map(sheetId → { title, rowCount, grid }), metadata } */
  const files = new Map();
  const calls = { read: 0, write: 0 };
  /** Set to make the next calls fail, e.g. [429, 429]. */
  const failures = [];

  /** `language` is the file's at the start of the batch: Sheets reads formulas in that one. */
  function apply(file, request, language) {
    const [kind] = Object.keys(request);
    const r = request[kind];
    const sheet = (id) => {
      const found = file.sheets.get(id ?? 0);
      if (!found) throw new Error(`no sheet ${id}`);
      return found;
    };
    const put = (s, row, column, cells) => {
      if (row >= s.rowCount) throw new Error('outside the grid');
      if (column + cells.length > s.columnCount) throw new Error('outside the grid');
      const line = (s.grid[row] ??= []);
      cells.forEach((cell, i) => {
        const formula = cell?.userEnteredValue?.formulaValue?.replace(/"[^"]*"/g, '');
        if (formula?.includes(',') && !language.startsWith('en')) {
          throw new Error('English formula in a file with another language');
        }
        line[column + i] = valueOf(cell);
      });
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
      sheet(r.sheetId)[r.dimension === 'ROWS' ? 'rowCount' : 'columnCount'] += r.length;
    } else if (kind === 'insertDimension') {
      const { sheetId, startIndex: at } = r.range;
      if (at >= sheet(sheetId).columnCount) throw new Error('outside the grid');
      moveColumns(file, sheetId, at, 1);
      // Checkboxes of the neighbour are copied, unticked.
      const from = at + (r.inheritFromBefore ? -1 : 1);
      for (const line of sheet(sheetId).grid) {
        if (typeof line?.[from] === 'boolean') line[at] = false;
      }
    } else if (kind === 'repeatCell' && r.fields.includes('userEnteredValue')) {
      const { sheetId, startColumnIndex, endColumnIndex, startRowIndex = 0 } = r.range;
      for (const line of sheet(sheetId).grid.slice(startRowIndex)) {
        for (let i = startColumnIndex; i < endColumnIndex; i++) if (line) line[i] = valueOf(r.cell);
      }
    } else if (kind === 'deleteDimension' && r.range.dimension === 'ROWS') {
      const s = sheet(r.range.sheetId);
      const count = r.range.endIndex - r.range.startIndex;
      s.grid.splice(r.range.startIndex, count);
      s.rowCount -= count;
    } else if (kind === 'addSheet') {
      const p = r.properties;
      const taken = [...file.sheets].some(([id, s]) => id === p.sheetId || s.title === p.title);
      if (taken) throw new Error('tab exists');
      file.sheets.set(p.sheetId, newSheet(p));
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
    const info = /^\/v4\/spreadsheets\/([\w-]+)$/.exec(path);
    if (info && method === 'GET') {
      calls.read++;
      const file = files.get(info[1]);
      if (!file) return [404, {}];
      const sheets = [...file.sheets].map(([sheetId, { title, columnCount }]) => ({
        properties: { sheetId, title, gridProperties: { columnCount } },
      }));
      return [200, { properties: file.properties, sheets }];
    }
    if (method !== 'POST') return undefined;
    if (failures.length) return [failures.shift(), { error: { message: 'fake failure' } }];

    if (path === '/v4/spreadsheets') {
      calls.write++;
      const id = `fake-${randomUUID()}`;
      files.set(id, {
        properties: { ...body.properties },
        metadata: [],
        sheets: new Map(body.sheets.map(({ properties: p }) => [p.sheetId, newSheet(p)])),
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
        body.requests.forEach((r) => apply(copy, r, file.properties.locale));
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
          values: Array.from(s.grid.slice(0, filter.gridRange.endRowIndex), (line) =>
            Array.from(line ?? [], (v) => v ?? ''),
          ),
        },
      };
    });
    return [200, { valueRanges }];
  }

  /** What the owner does by hand: the marks go with the column or tab. */
  function deleteColumn(id, sheetId, at) {
    moveColumns(files.get(id), sheetId, at, -1);
  }
  function deleteSheet(id, sheetId) {
    const file = files.get(id);
    file.sheets.delete(sheetId);
    file.metadata = file.metadata.filter(
      ({ location: l }) => (l.sheetId ?? l.dimensionRange.sheetId) !== sheetId,
    );
  }

  return { files, calls, failures, handle, deleteColumn, deleteSheet };
}
