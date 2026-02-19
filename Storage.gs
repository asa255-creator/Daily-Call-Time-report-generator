// =============================================================================
// Storage.gs  –  CRUD for saved accounts (display name + api key)
//
// Accounts are stored per-Google-user in UserProperties as a JSON array:
//   Key:   "cd_accounts"
//   Value: JSON.stringify([{ name: "...", key: "..." }, ...])
//
// API keys are stored in the array entries. They are never logged.
// =============================================================================

var Storage = (function() {

  var PROP_KEY = 'cd_accounts';

  // --------------------------------------------------------------------------
  // Private helpers
  // --------------------------------------------------------------------------

  function _load() {
    var raw = PropertiesService.getUserProperties().getProperty(PROP_KEY);
    if (!raw) return [];
    try { return JSON.parse(raw); } catch (e) { return []; }
  }

  function _save(accounts) {
    PropertiesService.getUserProperties()
      .setProperty(PROP_KEY, JSON.stringify(accounts));
  }

  // --------------------------------------------------------------------------
  // Public API
  // --------------------------------------------------------------------------

  /**
   * Returns a list of account display names (no keys).
   * @returns {string[]}
   */
  function listAccounts() {
    return _load().map(function(a) { return a.name; });
  }

  /**
   * Saves or updates an account. If an account with the same display name
   * already exists its key is updated; otherwise a new entry is appended.
   * @param {string} displayName
   * @param {string} apiKey
   */
  function saveAccount(displayName, apiKey) {
    if (!displayName || !displayName.trim()) throw new Error('Display name is required.');
    if (!apiKey      || !apiKey.trim())      throw new Error('API key is required.');

    var accounts = _load();
    var idx = accounts.findIndex(function(a) { return a.name === displayName; });
    if (idx >= 0) {
      accounts[idx].key = apiKey;
    } else {
      accounts.push({ name: displayName, key: apiKey });
    }
    _save(accounts);
  }

  /**
   * Deletes an account by display name. No-op if name not found.
   * @param {string} displayName
   */
  function deleteAccount(displayName) {
    var accounts = _load().filter(function(a) { return a.name !== displayName; });
    _save(accounts);
  }

  /**
   * Returns the API key for a given display name, or null if not found.
   * @param {string} displayName
   * @returns {string|null}
   */
  function getApiKey(displayName) {
    var accounts = _load();
    var found = accounts.find(function(a) { return a.name === displayName; });
    return found ? found.key : null;
  }

  // --------------------------------------------------------------------------
  return { listAccounts: listAccounts, saveAccount: saveAccount,
           deleteAccount: deleteAccount, getApiKey: getApiKey };

})();
