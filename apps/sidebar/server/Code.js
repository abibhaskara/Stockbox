/**
 * Apps Script server for the Stockbox Editor Add-on (ADR-004).
 * Reads use the open spreadsheet; every write goes to the Functions API (Invariant 8).
 * API_URL and WEB_URL come from Config.js, written by the build.
 */
/* global API_URL, WEB_URL, Session, ScriptApp, UrlFetchApp */

function onOpen() {
  SpreadsheetApp.getUi().createAddonMenu().addItem('Buka Stockbox', 'showSidebar').addToUi();
}

function onInstall(e) {
  onOpen(e);
}

function showSidebar() {
  const html = HtmlService.createHtmlOutputFromFile('index').setTitle('Stockbox');
  SpreadsheetApp.getUi().showSidebar(html);
}

/** Tabs by their Stockbox mark, so renamed or moved tabs are still found. */
function findTab_(spreadsheet, key) {
  return spreadsheet
    .getSheets()
    .find((sheet) =>
      sheet
        .getDeveloperMetadata()
        .some((m) => m.getKey() === 'stockbox.tab' && m.getValue() === key),
    );
}

/** Column key → position (0-based) right now. */
function columnsOf_(sheet) {
  const columns = {};
  sheet
    .createDeveloperMetadataFinder()
    .withKey('stockbox.col')
    .find()
    .forEach((m) => {
      columns[m.getValue()] = m.getLocation().getColumn().getColumn() - 1;
    });
  return columns;
}

/** Everything the sidebar shows. Called from the browser through google.script.run. */
function getStore() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const base = { webUrl: WEB_URL, locale: Session.getActiveUserLocale() };
  const meta = findTab_(spreadsheet, '_meta');
  const products = findTab_(spreadsheet, 'products');
  if (!meta) return Object.assign(base, { state: 'not_a_store' });

  const about = {};
  meta
    .getDataRange()
    .getValues()
    .forEach((row) => {
      about[row[0]] = row[1];
    });
  const storeId = String(about.database_id || '');
  if (!products) return Object.assign(base, { state: 'damaged', storeId });
  const at = columnsOf_(products);
  if (['id', 'name', 'unit', 'on_hand'].some((key) => at[key] === undefined)) {
    return Object.assign(base, { state: 'damaged', storeId });
  }
  const rows = products.getDataRange().getValues().slice(1);
  return Object.assign(base, {
    state: 'store',
    storeId,
    name: spreadsheet.getName(),
    products: rows
      .filter((row) => row[at.id] && row[at.name] && row[at.active] !== false)
      .map((row) => ({
        id: String(row[at.id]),
        name: String(row[at.name]),
        unit: String(row[at.unit]),
        // Menu items made from a recipe have no stock of their own.
        onHand: typeof row[at.on_hand] === 'number' ? row[at.on_hand] : null,
        minStock: typeof row[at.min_stock] === 'number' ? row[at.min_stock] : null,
        usesRecipe: row[at.uses_recipe] === true,
      })),
  });
}

/** Asks Stockbox to do something in this store. Returns { ok, data } or { ok: false, error: <code> }. */
function sendToStockbox(storeId, what, body) {
  if (!/^db_\w+$/.test(storeId) || !['products', 'stock', 'check', 'repair'].includes(what)) {
    return { ok: false, error: 'invalid_input' };
  }
  const token = ScriptApp.getIdentityToken();
  if (!token) return { ok: false, error: 'not_signed_in' };
  try {
    const response = UrlFetchApp.fetch(`${API_URL}/stores/${storeId}/${what}`, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: `Bearer ${token}`, 'X-Stockbox-Surface': 'sidebar' },
      payload: JSON.stringify(body),
      muteHttpExceptions: true,
    });
    const status = response.getResponseCode();
    const data = JSON.parse(response.getContentText());
    if (status >= 200 && status < 300) return { ok: true, data };
    return { ok: false, error: data.error || 'try_again' };
  } catch {
    return { ok: false, error: 'try_again' };
  }
}
