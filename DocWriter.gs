// =============================================================================
// DocWriter.gs  –  Writes the report into the active Google Doc
//
// Markers:
//   [[CALL_TIME_REPORT_BEGIN]]
//   [[CALL_TIME_REPORT_END]]
//
// Rules:
//   • Always writes to the active document – never creates a new doc.
//   • Replaces only the content between the markers.
//   • If markers are absent, appends them at the end of the doc and writes
//     the report between them.
// =============================================================================

var DocWriter = (function() {

  var MARKER_BEGIN = '[[CALL_TIME_REPORT_BEGIN]]';
  var MARKER_END   = '[[CALL_TIME_REPORT_END]]';

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------

  function _fmt(n) { return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function _fmtHrs(n) { return n.toFixed(2); }

  function _isoToLocal(date) {
    if (!(date instanceof Date) || isNaN(date.getTime())) return '(unknown)';
    return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm z');
  }

  /** Finds the 0-based paragraph index of a paragraph whose text === marker. */
  function _findMarkerIndex(body, marker) {
    var n = body.getNumChildren();
    for (var i = 0; i < n; i++) {
      var child = body.getChild(i);
      if (child.getType() === DocumentApp.ElementType.PARAGRAPH) {
        if (child.asText().getText().trim() === marker) return i;
      }
    }
    return -1;
  }

  /**
   * Deletes all paragraphs between (exclusive) startIdx and endIdx (exclusive).
   * Works from the bottom up to keep indices stable.
   */
  function _deleteRange(body, startIdx, endIdx) {
    for (var i = endIdx - 1; i > startIdx; i--) {
      body.getChild(i).removeFromParent();
    }
  }

  /**
   * Appends a plain text paragraph after the paragraph at insertAfterIdx.
   * Returns the new paragraph index (insertAfterIdx + 1 after insertion shifts
   * nothing — we track by the returned element).
   */
  function _insertParagraph(body, afterIdx, text, style) {
    // insertChildAfter inserts immediately after the reference element
    var ref  = body.getChild(afterIdx);
    var para = body.insertParagraph(afterIdx + 1, text);
    if (style) para.setHeading(style);
    return para;
  }

  // --------------------------------------------------------------------------
  // Build the report text lines array
  // --------------------------------------------------------------------------

  function _buildReportLines(metrics, callEvents, parsedNotes, accountName, startDate, endDate) {
    var lines = [];

    // --- Header ---
    lines.push('Account: ' + accountName);
    lines.push('Window:  ' + _isoToLocal(startDate) + '  →  ' + _isoToLocal(endDate));
    lines.push('');

    // --- Metric lines (exact order per spec) ---
    lines.push('Session length: ' + _fmtHrs(metrics.actualHours) + ' hours (' + _fmtHrs(metrics.scheduledHours) + 'hrs)');
    lines.push('Total in soft pledges: '       + _fmt(metrics.softTotal));
    lines.push('Total in hard pledges: '       + _fmt(metrics.hardTotal));
    lines.push('Total estimated pledges: '     + _fmt(metrics.estimatedTotal));
    lines.push('Total number of pledges: '     + metrics.pledgeCount);
    lines.push('Number of calls: '             + metrics.callCount);
    lines.push('Number of pickups: '           + metrics.pickupCount);
    lines.push('');

    // --- Raw notes section ---
    lines.push('Notes pulled for this window:');
    lines.push('');

    if (callEvents.length === 0) {
      lines.push('(No call events in this window.)');
    } else {
      callEvents.forEach(function(evt, i) {
        var pn = parsedNotes[i];
        lines.push('──────────────────────────────────────────');
        lines.push('Timestamp: ' + _isoToLocal(evt.timestamp));
        lines.push('Contact:   ' + evt.contactDisplay + (evt.contactId ? ' [ID: ' + evt.contactId + ']' : ''));
        lines.push('Outcome:   ' + (evt.isPickup ? 'Pickup / Contacted' : String(evt.raw[CAMPAIGN_DEPUTY_API_MAPPING.fields.outcomeField] || 'Not contacted')));
        lines.push('Note:      ' + (pn && !pn.isEmpty ? pn.rawText : '(no note)'));
      });
      lines.push('──────────────────────────────────────────');
    }

    return lines;
  }

  // --------------------------------------------------------------------------
  // Main write function
  // --------------------------------------------------------------------------

  /**
   * @param {Object}   metrics      – from Metrics.compute()
   * @param {Object[]} callEvents   – normalized CallEvents
   * @param {Object[]} parsedNotes  – parallel ParsedNotes
   * @param {string}   accountName
   * @param {Date}     startDate
   * @param {Date}     endDate
   */
  function writeReport(metrics, callEvents, parsedNotes, accountName, startDate, endDate) {
    var doc  = DocumentApp.getActiveDocument();
    var body = doc.getBody();

    var beginIdx = _findMarkerIndex(body, MARKER_BEGIN);
    var endIdx   = _findMarkerIndex(body, MARKER_END);

    // -----------------------------------------------------------------------
    // Case A: both markers exist – delete content between them and rewrite
    // -----------------------------------------------------------------------
    if (beginIdx !== -1 && endIdx !== -1 && beginIdx < endIdx) {
      _deleteRange(body, beginIdx, endIdx);
      // After deletion, endIdx element is now at beginIdx + 1
      // (the END marker paragraph is now the immediate next sibling of BEGIN)
      var insertAt = beginIdx; // we will insert after beginIdx
      var lines = _buildReportLines(metrics, callEvents, parsedNotes, accountName, startDate, endDate);
      // Insert lines in reverse so each one lands right after beginIdx marker
      for (var i = lines.length - 1; i >= 0; i--) {
        body.insertParagraph(beginIdx + 1, lines[i]);
      }
      doc.saveAndClose();
      return;
    }

    // -----------------------------------------------------------------------
    // Case B: markers are missing – append them at the end of the document
    // -----------------------------------------------------------------------
    // Make sure there is a trailing blank paragraph to separate from existing content
    var lastIdx = body.getNumChildren() - 1;
    var lastEl  = body.getChild(lastIdx);
    var lastText = (lastEl.getType() === DocumentApp.ElementType.PARAGRAPH)
                   ? lastEl.asText().getText().trim()
                   : 'non-empty';
    if (lastText !== '') {
      body.appendParagraph('');
      lastIdx = body.getNumChildren() - 1;
    }

    // Append BEGIN marker
    body.appendParagraph(MARKER_BEGIN);
    var newBeginIdx = body.getNumChildren() - 1;

    // Append report lines
    var lines = _buildReportLines(metrics, callEvents, parsedNotes, accountName, startDate, endDate);
    lines.forEach(function(line) {
      body.appendParagraph(line);
    });

    // Append END marker
    body.appendParagraph(MARKER_END);

    doc.saveAndClose();
  }

  // --------------------------------------------------------------------------
  return { writeReport: writeReport };

})();
