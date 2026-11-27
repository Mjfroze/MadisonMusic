// ---------------------------------------------------------------------------
// shows.js: helpers for the BANDS of a show.
//
// A show can have more than one band. In the database:
//   band_id   - the first (headlining) band. Empty only if its bands were all deleted.
//   band_ids  - every band on the show, in order, headliner first. Only shows with more
//               than one band fill it in; older shows leave it empty.
// DataProvider renames band_id to bandId. Use these helpers instead of reading the columns
// directly so both kinds of show work.
// ---------------------------------------------------------------------------

// Every band id on a show, headliner first, with no repeats. Returns [] for no show.
export function bandIdsOf(show) {
  if (!show) return []
  const ids = Array.isArray(show.band_ids) && show.band_ids.length > 0
    ? show.band_ids
    : [show.bandId ?? show.band_id]
  return [...new Set(ids.filter(Boolean))]
}

// Whether a band plays on a show (headliner or not).
export function showHasBand(show, bandId) {
  return bandIdsOf(show).includes(bandId)
}

// The band objects on a show, in order. Ids that don't match a band (for example a band
// that was deleted) are left out.
export function bandsOf(show, bands) {
  return bandIdsOf(show)
    .map((id) => bands.find((b) => b.id === id))
    .filter(Boolean)
}

// What a show with no bands (or only deleted ones) says instead of band names.
export const NO_BAND = 'Band unavailable'

// The band names on a show as one piece of text: "A", "A & B" or "A, B & C".
export function bandNamesOf(show, bands) {
  const names = bandsOf(show, bands).map((b) => b.name)
  if (names.length === 0) return NO_BAND
  if (names.length === 1) return names[0]
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`
}
