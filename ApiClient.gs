// =============================================================================
// ApiClient.gs  –  Campaign Deputy HTTP wrapper
//
// ┌─────────────────────────────────────────────────────────────────────────┐
// │  CAMPAIGN_DEPUTY_API_MAPPING                                            │
// │                                                                         │
// │  Source of truth for every Campaign Deputy-specific constant.           │
// │  Change only this section when endpoints or field names change.         │
// │                                                                         │
// │  NOTE: The Campaign Deputy developer documentation was not publicly     │
// │  accessible during implementation (HTTP 403). Every value below that    │
// │  could not be confirmed from official docs is marked:                   │
// │    TODO: NEEDS_CONFIRMATION_FROM_API_DOCS                               │
// └─────────────────────────────────────────────────────────────────────────┘

var CAMPAIGN_DEPUTY_API_MAPPING = {

  // Base URL for all API requests.
  // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS
  baseUrl: 'https://app.campaigndeputy.com/api/v1',

  // Authentication: the API key is sent in this HTTP header.
  // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS – confirm header name & format
  authHeaderName:   'Authorization',
  authHeaderFormat: 'Bearer {API_KEY}',   // replace {API_KEY} at runtime

  // ---------------------------------------------------------------------------
  // Endpoint: fetch call activity for a time window
  // ---------------------------------------------------------------------------
  callActivityEndpoint: '/calls',          // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS

  // Query parameters used to filter by datetime window.
  // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS – confirm param names & date format
  startParam: 'start_date',   // ISO-8601 datetime expected by the API
  endParam:   'end_date',     // ISO-8601 datetime expected by the API

  // ---------------------------------------------------------------------------
  // Response field mappings (path inside each item in the results array)
  // ---------------------------------------------------------------------------
  // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS for every field below

  // Top-level key that holds the array of call records in the response body.
  resultsKey: 'data',                  // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS

  fields: {
    eventId:         'id',             // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS
    timestamp:       'called_at',      // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS – ISO string
    contactId:       'contact_id',     // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS
    contactDisplay:  'contact_name',   // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS
    // Value of this field that indicates the contact answered the call.
    outcomeField:    'disposition',    // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS
    pickupValue:     'contacted',      // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS
    noteText:        'notes',          // TODO: NEEDS_CONFIRMATION_FROM_API_DOCS
  },

  // ---------------------------------------------------------------------------
  // Pagination
  // Per help.campaigndeputy.com/en/articles/4246977:
  //   "API endpoints that support pagination include NextKey and a HasMore value.
  //    HasMore will let you know if there are more records after the current set.
  //    If the endpoint is a GET request, it uses a query string."
  // ---------------------------------------------------------------------------
  pagination: {
    hasMoreField:  'HasMore',    // boolean in response body
    nextKeyField:  'NextKey',    // opaque cursor value in response body
    nextKeyParam:  'NextKey',    // query-string param to pass the cursor
  },

};

// =============================================================================
// ApiClient module
// =============================================================================

var ApiClient = (function() {

  var MAP = CAMPAIGN_DEPUTY_API_MAPPING;

  // --------------------------------------------------------------------------
  // Private: build auth header value
  // --------------------------------------------------------------------------
  function _authHeader(apiKey) {
    return MAP.authHeaderFormat.replace('{API_KEY}', apiKey);
  }

  // --------------------------------------------------------------------------
  // Generic HTTP request helper
  //
  // @param {string} apiKey
  // @param {string} path        – endpoint path, e.g. '/calls'
  // @param {Object} queryParams – key/value pairs for the query string
  // @returns {Object}           – parsed JSON response body
  // --------------------------------------------------------------------------
  function request(apiKey, path, queryParams) {
    var qs = '';
    if (queryParams && Object.keys(queryParams).length > 0) {
      qs = '?' + Object.keys(queryParams).map(function(k) {
        return encodeURIComponent(k) + '=' + encodeURIComponent(queryParams[k]);
      }).join('&');
    }

    var url = MAP.baseUrl + path + qs;
    var options = {
      method:             'get',
      headers:            {},
      muteHttpExceptions: true,
    };
    options.headers[MAP.authHeaderName] = _authHeader(apiKey);

    var response = UrlFetchApp.fetch(url, options);
    var code     = response.getResponseCode();
    var body     = response.getContentText();

    if (code < 200 || code >= 300) {
      throw new Error('Campaign Deputy API error ' + code + ': ' + body.slice(0, 300));
    }

    try {
      return JSON.parse(body);
    } catch (e) {
      throw new Error('Campaign Deputy API returned non-JSON response: ' + body.slice(0, 200));
    }
  }

  // --------------------------------------------------------------------------
  // Pagination helper – fetches all pages and concatenates result arrays
  //
  // @param {string} apiKey
  // @param {string} path
  // @param {Object} baseParams   – query params for the first request (no cursor)
  // @returns {Array}             – flat array of all raw item objects
  // --------------------------------------------------------------------------
  function fetchAllPages(apiKey, path, baseParams) {
    var allItems = [];
    var params   = JSON.parse(JSON.stringify(baseParams)); // shallow clone
    var pag      = MAP.pagination;

    for (var page = 0; page < 200; page++) {   // safety cap: 200 pages
      var body = request(apiKey, path, params);

      var items = body[MAP.resultsKey];
      if (!Array.isArray(items)) items = [];
      allItems = allItems.concat(items);

      if (!body[pag.hasMoreField]) break;

      var nextKey = body[pag.nextKeyField];
      if (!nextKey) break;
      params[pag.nextKeyParam] = nextKey;
    }

    return allItems;
  }

  // --------------------------------------------------------------------------
  // Fetch call activity for a time window (live)
  //
  // @param {string} apiKey
  // @param {string} startIso   – ISO-8601 datetime
  // @param {string} endIso     – ISO-8601 datetime
  // @returns {Array}           – raw API item objects
  // --------------------------------------------------------------------------
  function fetchCallActivity(apiKey, startIso, endIso) {
    var params = {};
    params[MAP.startParam] = startIso;
    params[MAP.endParam]   = endIso;
    return fetchAllPages(apiKey, MAP.callActivityEndpoint, params);
  }

  // --------------------------------------------------------------------------
  // Mock dataset – bypasses live API for UI/doc-writing tests.
  // Returns raw objects that mirror the shape the Normalizer expects,
  // using the same field names defined in MAP.fields.
  // --------------------------------------------------------------------------
  function getMockRawEvents() {
    var f = MAP.fields;
    function _item(id, calledAt, contactId, contactName, disposition, notes) {
      var obj = {};
      obj[f.eventId]        = id;
      obj[f.timestamp]      = calledAt;
      obj[f.contactId]      = contactId;
      obj[f.contactDisplay] = contactName;
      obj[f.outcomeField]   = disposition;
      obj[f.noteText]       = notes;
      return obj;
    }

    return [
      _item('mock-001', '2025-06-10T09:03:00Z', 'c-101', 'Alice Johnson',  'contacted',
            'Hard pledge $500. Will mail check this week. Very enthusiastic about the education platform.'),
      _item('mock-002', '2025-06-10T09:11:00Z', 'c-102', 'Bob Martinez',   'no_answer',
            ''),
      _item('mock-003', '2025-06-10T09:18:00Z', 'c-103', 'Carol Smith',    'contacted',
            'Soft pledge $250. Wants to see the mailer first before committing. Follow up after June 15.'),
      _item('mock-004', '2025-06-10T09:27:00Z', 'c-104', 'David Lee',      'left_message',
            'Left voicemail. Called back number on file.'),
      _item('mock-005', '2025-06-10T09:35:00Z', 'c-105', 'Eva Chen',       'contacted',
            'Declined. Moving out of district next month.'),
      _item('mock-006', '2025-06-10T09:44:00Z', 'c-106', 'Frank Torres',   'contacted',
            'Hard pledge $1,000. Said to call him the week of the 20th for credit card info.'),
      _item('mock-007', '2025-06-10T09:52:00Z', 'c-107', 'Grace Nguyen',   'no_answer',
            ''),
      _item('mock-008', '2025-06-10T10:01:00Z', 'c-108', 'Hank Patel',     'contacted',
            'Soft pledge $100. Prefers to donate online. Sent ActBlue link.'),
      _item('mock-009', '2025-06-10T10:09:00Z', 'c-109', 'Iris Brown',     'contacted',
            'Needs to check with spouse. Call back Thursday evening.'),
      _item('mock-010', '2025-06-10T10:18:00Z', 'c-110', 'James Wilson',   'left_message',
            'Left message with family member. Number confirmed correct.'),
    ];
  }

  // --------------------------------------------------------------------------
  return { request: request, fetchCallActivity: fetchCallActivity,
           getMockRawEvents: getMockRawEvents };

})();
