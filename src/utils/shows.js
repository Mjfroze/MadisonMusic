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

import { photosOf } from './photos'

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
// What a show says while its venue is still waiting for the team to approve it (a show
// added together with a new venue; see AddShowPage.jsx).
export const NO_VENUE = 'Venue unannounced'

// The band names on a show as one piece of text: "A", "A & B" or "A, B & C".
export function bandNamesOf(show, bands) {
  const names = bandsOf(show, bands).map((b) => b.name)
  if (names.length === 0) return NO_BAND
  if (names.length === 1) return names[0]
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`
}

// The venue's cover photo, for a show with no photos of its own. Shows store the venue's
// NAME, so the venue is matched by name (ignoring capitals and extra spaces).
// Returns null when the show has its own photos, or the venue has none / isn't found.
export function venuePhotoFor(show, venues) {
  if (!show || photosOf(show).length > 0) return null
  const name = (show.venue ?? '').trim().toLowerCase()
  const venue = venues.find((v) => v.name.trim().toLowerCase() === name)
  return photosOf(venue)[0] ?? null
}

// The soonest show (today or later) that a band plays, or null. `todayKey` is "YYYY-MM-DD";
// text dates in that form compare and sort correctly as plain text.
export function nextShowForBand(shows, bandId, todayKey) {
  return soonest(shows.filter((s) => showHasBand(s, bandId) && s.date >= todayKey))
}

// The soonest show (today or later) at a venue, or null. Shows store the venue's NAME,
// so names are compared ignoring capitals and extra spaces.
export function nextShowAtVenue(shows, venueName, todayKey) {
  const name = venueName.trim().toLowerCase()
  return soonest(shows.filter((s) => (s.venue ?? '').trim().toLowerCase() === name && s.date >= todayKey))
}

function soonest(list) {
  return [...list].sort((a, b) => a.date.localeCompare(b.date))[0] ?? null
}
