// ---------------------------------------------------------------------------
// pageLabels.js: turns a page's URL path into a short, readable name.
// The "Back to ..." link uses this so it can say "Back to My Music" or "Back to Imagine
// Dragons" instead of showing a raw URL like "/my-music" or "/bands/b2".
// ---------------------------------------------------------------------------

// Names for the pages whose URL never changes.
const STATIC_LABELS = {
  '/': 'Home',
  '/shows': 'Shows',
  '/bands': 'Bands',
  '/venues': 'Venues',
  '/my-music': 'My Music',
  '/profile': 'My Profile',
  '/add-music': 'Add Music',
}

// labelForPath('/bands/b2', { bands, venues, shows }) -> 'Imagine Dragons'
//   path - a URL path such as '/shows' or '/venues/v3'
//   data - the app's lists. They are needed so pages for ONE band/venue/show can be named
//          after that item.
export function labelForPath(path, { bands, venues, shows }) {
  // Pages with a fixed URL: look the name up directly.
  if (STATIC_LABELS[path]) return STATIC_LABELS[path]

  // Pages for a single item look like '/bands/b2'. Cut the path into its pieces:
  // section = 'bands', id = 'b2'. (This unpacks a list into two variables.)
  const [section, id] = path.split('/').filter(Boolean)

  if (section === 'bands') return bands.find((b) => b.id === id)?.name ?? 'Band'
  if (section === 'venues') return venues.find((v) => v.id === id)?.name ?? 'Venue'
  if (section === 'shows') {
    const show = shows.find((s) => s.id === id)
    if (!show) return 'Show'
    // A show is named "Band @ Venue", for example "Imagine Dragons @ Rigby".
    const bandName = bands.find((b) => b.id === show.bandId)?.name ?? 'Unknown band'
    return `${bandName} @ ${show.venue}`
  }
  // '/add-music/band' and the other Add forms all count as "Add Music".
  if (section === 'add-music') return 'Add Music'

  // A path we don't recognise.
  return 'previous page'
}