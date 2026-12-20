// Both endpoints are inclusive. A calendar rollover should never require a site edit.
(function (root) {
  'use strict'
  function current() {
    return Number(new Intl.DateTimeFormat('en-US', {
      year: 'numeric', timeZone: 'America/Detroit'
    }).format(new Date()))
  }
  function range(min, max, year = current()) {
    // Show the ten-year span ending this year, including both endpoints, restricted to available data.
    const end = Math.min(max, Math.max(min, year))
    return [Math.max(min, Math.min(end, year - 10)), end]
  }
  const api = {current, range}
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.SensingYears = api
})(globalThis)
