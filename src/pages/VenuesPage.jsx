// ---------------------------------------------------------------------------
// VenuesPage: the Venues screen. The same slideshow layout as the Bands page
// (see MediaBrowser.jsx): every venue in a list on the left, its photos on the right.
// Reached from the sidebar's "Venues" link.
// ---------------------------------------------------------------------------

import { Link } from 'react-router-dom'
import MediaBrowser from '../components/MediaBrowser'
import { useData } from '../context/DataContext'
import { useTodayKey } from '../hooks/useTodayKey'
import { formatShortDate } from '../utils/dates'

function VenuesPage() {
  const { venues, shows, bands, loading } = useData()
  const todayKey = useTodayKey()
  // A sorted COPY of the shows (soonest first), so .find() below returns the next show.
  const byDate = [...shows].sort((a, b) => a.date.localeCompare(b.date))

  // A venue's `tags` is a list such as ['Cozy', 'Drinks']; join(', ') makes "Cozy, Drinks".
  const tagsOf = (venue) => (venue.tags ?? []).join(', ')
  const bandName = (id) => bands.find((b) => b.id === id)?.name ?? 'Unknown band'

  // The lines under the venue's name: its tags and the next show there.
  const detailsOf = (venue) => {
    // Shows store the venue's NAME, so compare names (ignoring capitals and extra spaces).
    const next = byDate.find(
      (s) => s.venue.trim().toLowerCase() === venue.name.trim().toLowerCase() && s.date >= todayKey,
    )
    return [
      tagsOf(venue),
      next ? (
        <Link to={`/shows/${next.id}`}>
          Next show: {formatShortDate(next.date)} – {bandName(next.bandId)}
        </Link>
      ) : 'Next show: unannounced',
    ]
  }

  return (
    <MediaBrowser
      kind="venue"
      items={venues}
      loading={loading}
      titleOf={(v) => v.name}
      subtitleOf={tagsOf}
      searchOf={(v) => `${v.name} ${tagsOf(v)}`}
      detailsOf={detailsOf}
    />
  )
}

export default VenuesPage
