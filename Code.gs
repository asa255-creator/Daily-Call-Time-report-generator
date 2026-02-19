// =============================================================================
// Code.gs  –  Entry point, menu wiring, and orchestration
// =============================================================================

// ---------------------------------------------------------------------------
// Custom menu
// ---------------------------------------------------------------------------
function onOpen() {
  DocumentApp.getUi()
    .createMenu('Call Time Report')
    .addItem('Open sidebar', 'showSidebar')
    .addToUi();
}

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------
function showSidebar() {
  var html = HtmlService.createHtmlOutputFromFile('Sidebar')
    .setTitle('Call Time Report')
    .setWidth(320);
  DocumentApp.getUi().showSidebar(html);
}

// ---------------------------------------------------------------------------
// RPC helpers called from the sidebar via google.script.run
// ---------------------------------------------------------------------------

/** Returns the array of saved accounts for the dropdown. */
function getAccounts() {
  return Storage.listAccounts();
}

/** Saves a new account (display name + api key). */
function saveAccount(displayName, apiKey) {
  Storage.saveAccount(displayName, apiKey);
}

/** Deletes an account by display name. */
function deleteAccount(displayName) {
  Storage.deleteAccount(displayName);
}

/**
 * Main entry point called by the sidebar Generate button.
 *
 * @param {Object} params
 *   params.accountName  – display name of the selected account
 *   params.startIso     – ISO-8601 start datetime string
 *   params.endIso       – ISO-8601 end datetime string
 *   params.mockMode     – boolean; when true bypasses live API calls
 * @returns {string} Human-readable status message.
 */
function generateReport(params) {
  try {
    var accountName = params.accountName;
    var startIso    = params.startIso;
    var endIso      = params.endIso;
    var mockMode    = !!params.mockMode;

    if (!accountName) throw new Error('No account selected.');
    if (!startIso || !endIso) throw new Error('Start and end datetimes are required.');

    var startDate = new Date(startIso);
    var endDate   = new Date(endIso);
    if (isNaN(startDate) || isNaN(endDate)) throw new Error('Invalid date values.');
    if (endDate <= startDate) throw new Error('End must be after start.');

    // 1. Resolve API key (not needed in mock mode but retrieved for real calls)
    var apiKey = mockMode ? 'MOCK' : Storage.getApiKey(accountName);
    if (!mockMode && !apiKey) throw new Error('API key not found for account: ' + accountName);

    // 2. Fetch raw call events
    var rawEvents = mockMode
      ? ApiClient.getMockRawEvents()
      : ApiClient.fetchCallActivity(apiKey, startIso, endIso);

    // 3. Normalize
    var callEvents = Normalizer.normalize(rawEvents);

    // 4. Parse notes
    var parsedNotes = callEvents.map(function(evt) {
      return NoteParser.parse(evt.noteText);
    });

    // 5. Compute metrics
    var metrics = Metrics.compute(callEvents, parsedNotes, startDate, endDate);

    // 6. Write to doc
    DocWriter.writeReport(metrics, callEvents, parsedNotes, accountName, startDate, endDate);

    return 'Report written successfully (' + callEvents.length + ' call(s) processed).';
  } catch (e) {
    Logger.log('generateReport error: ' + e.message + '\n' + e.stack);
    throw new Error(e.message); // re-throw so sidebar receives it
  }
}
