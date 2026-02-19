// =============================================================================
// Normalize.gs  –  Converts raw Campaign Deputy API items → CallEvent objects
//
// CallEvent schema:
//   {
//     eventId:        string   – unique identifier for this call record
//     timestamp:      Date     – when the call was made
//     contactId:      string   – contact's system ID (may be empty)
//     contactDisplay: string   – human-readable contact name / label
//     isPickup:       boolean  – true if contact answered
//     noteText:       string   – raw note exactly as returned (empty string if absent)
//     raw:            Object   – original API item preserved for debugging
//   }
// =============================================================================

var Normalizer = (function() {

  var MAP = CAMPAIGN_DEPUTY_API_MAPPING; // defined in ApiClient.gs
  var F   = MAP.fields;

  // --------------------------------------------------------------------------
  // Normalize a single raw API item to a CallEvent.
  // --------------------------------------------------------------------------
  function normalizeOne(item) {
    var tsRaw = item[F.timestamp] || '';
    var ts    = tsRaw ? new Date(tsRaw) : new Date(0);
    if (isNaN(ts.getTime())) ts = new Date(0);

    var outcome   = (item[F.outcomeField] || '').toString().toLowerCase().trim();
    var isPickup  = (outcome === MAP.fields.pickupValue.toLowerCase());

    var noteRaw   = item[F.noteText];
    var noteText  = (noteRaw !== null && noteRaw !== undefined) ? String(noteRaw).trim() : '';

    return {
      eventId:        String(item[F.eventId] || ''),
      timestamp:      ts,
      contactId:      String(item[F.contactId]      || ''),
      contactDisplay: String(item[F.contactDisplay] || item[F.contactId] || 'Unknown'),
      isPickup:       isPickup,
      noteText:       noteText,
      raw:            item,
    };
  }

  // --------------------------------------------------------------------------
  // Normalize an array of raw API items.
  // Items that throw during normalization are skipped with a log warning.
  // --------------------------------------------------------------------------
  function normalize(rawItems) {
    if (!Array.isArray(rawItems)) return [];
    var results = [];
    rawItems.forEach(function(item, i) {
      try {
        results.push(normalizeOne(item));
      } catch (e) {
        Logger.log('Normalizer: skipping item ' + i + ' due to error: ' + e.message);
      }
    });
    return results;
  }

  // --------------------------------------------------------------------------
  return { normalize: normalize, normalizeOne: normalizeOne };

})();
