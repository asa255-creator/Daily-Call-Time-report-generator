// =============================================================================
// NoteParser.gs  –  Parses a raw note string into a ParsedNote structure
//
// VERSION 1 – intentionally minimal.
// The parser returns mostly raw text so real note examples can be observed
// and reliable parsing rules can be designed in a future iteration.
//
// ParsedNote schema:
//   {
//     rawText:      string   – original note, unchanged
//     isEmpty:      boolean  – true when note is blank / absent
//     isSoftPledge: boolean  – v1: always false (placeholder)
//     isHardPledge: boolean  – v1: always false (placeholder)
//     pledgeAmount: number   – v1: always 0    (placeholder)
//     // TODO (future): add structured fields once real note patterns are known
//   }
//
// To iterate on parsing rules, edit only this file.
// The rest of the system (Metrics, DocWriter) consumes ParsedNote and
// does not need to change when this module is updated.
// =============================================================================

var NoteParser = (function() {

  /**
   * Parses a single note string.
   *
   * @param {string} noteText  – raw note from CallEvent.noteText
   * @returns {Object}         – ParsedNote
   */
  function parse(noteText) {
    var raw     = (noteText !== null && noteText !== undefined) ? String(noteText).trim() : '';
    var isEmpty = (raw.length === 0);

    // ------------------------------------------------------------------
    // v1: No pledge detection logic yet.
    // These fields are placeholders; set to false / 0 until real note
    // patterns have been reviewed and reliable rules can be written.
    //
    // TODO (v2): implement soft/hard pledge detection from raw text.
    // ------------------------------------------------------------------
    var isSoftPledge = false;
    var isHardPledge = false;
    var pledgeAmount = 0;

    return {
      rawText:      raw,
      isEmpty:      isEmpty,
      isSoftPledge: isSoftPledge,
      isHardPledge: isHardPledge,
      pledgeAmount: pledgeAmount,
    };
  }

  // --------------------------------------------------------------------------
  return { parse: parse };

})();
