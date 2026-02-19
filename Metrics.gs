// =============================================================================
// Metrics.gs  –  Computes report metrics from CallEvents and ParsedNotes
//
// Returns a Metrics object:
//   {
//     scheduledHours:   number   – constant 2.0
//     actualHours:      number   – (endDate - startDate) in hours, 2 decimals
//     softTotal:        number   – sum of soft pledge amounts  (v1: 0)
//     hardTotal:        number   – sum of hard pledge amounts  (v1: 0)
//     estimatedTotal:   number   – softTotal + hardTotal       (v1: 0)
//     pledgeCount:      number   – number of pledges detected  (v1: 0)
//     callCount:        number   – total call events
//     pickupCount:      number   – calls where isPickup === true
//   }
// =============================================================================

var Metrics = (function() {

  var SCHEDULED_HOURS = 2.0; // constant for v1

  /**
   * @param {Object[]} callEvents   – normalized CallEvent array
   * @param {Object[]} parsedNotes  – ParsedNote array (parallel to callEvents)
   * @param {Date}     startDate
   * @param {Date}     endDate
   * @returns {Object} metrics
   */
  function compute(callEvents, parsedNotes, startDate, endDate) {
    // Session length
    var diffMs     = endDate.getTime() - startDate.getTime();
    var actualHours = Math.max(0, diffMs / (1000 * 60 * 60));

    // Call counts
    var callCount   = callEvents.length;
    var pickupCount = callEvents.filter(function(e) { return e.isPickup; }).length;

    // Pledge totals from ParsedNotes
    // v1: NoteParser returns 0 / false for all pledge fields, so these will be 0.
    // When NoteParser is updated in v2, Metrics automatically picks up the values.
    var softTotal  = 0;
    var hardTotal  = 0;
    var pledgeCount = 0;

    (parsedNotes || []).forEach(function(pn) {
      if (pn.isSoftPledge) {
        softTotal  += pn.pledgeAmount;
        pledgeCount += 1;
      }
      if (pn.isHardPledge) {
        hardTotal  += pn.pledgeAmount;
        pledgeCount += 1;
      }
    });

    var estimatedTotal = softTotal + hardTotal;

    return {
      scheduledHours: SCHEDULED_HOURS,
      actualHours:    Math.round(actualHours * 100) / 100,  // 2 decimal precision
      softTotal:      softTotal,
      hardTotal:      hardTotal,
      estimatedTotal: estimatedTotal,
      pledgeCount:    pledgeCount,
      callCount:      callCount,
      pickupCount:    pickupCount,
    };
  }

  // --------------------------------------------------------------------------
  return { compute: compute };

})();
