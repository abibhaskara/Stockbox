/**
 * Apps Script server for the Stockbox Editor Add-on (ADR-004).
 * Reads may use SpreadsheetApp locally; every write goes to the Functions API (Invariant 8, Step 14).
 */
function onOpen(e) {
  SpreadsheetApp.getUi().createAddonMenu().addItem('Buka', 'showSidebar').addToUi();
}

function onInstall(e) {
  onOpen(e);
}

function showSidebar() {
  const html = HtmlService.createHtmlOutputFromFile('index').setTitle('Stockbox');
  SpreadsheetApp.getUi().showSidebar(html);
}
