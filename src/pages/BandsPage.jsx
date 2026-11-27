// ---------------------------------------------------------------------------
// BandsPage: the Bands screen. A slideshow layout (see MediaBrowser.jsx): every band in a
// scrollable list on the left, the chosen band's photos in a big carousel on the right.
// Reached from the sidebar's "Bands" link.
// ---------------------------------------------------------------------------

import { Link } from 'react-router-dom'
import MediaBrowser from '../components/MediaBrowser'
import { useData } from '../context/DataContext'
import { useTodayKey } from '../hooks/useTodayKey'
import { formatShortDate } from '../utils/dates'
import { showHasBand } from '../utils/shows'

function BandsPage() {
  const { bands, shows, loading } = useData()
  const todayKey = useTodayKey()
  // A sorted COPY of the shows (soonest first), so .find() below returns the next show.
  const byDate = [...shows].sort((a, b) => a.date.localeCompare(b.date))

  // The lines under the band's name: its genre and its next show (with a link to it).
  const detailsOf = (band) => {
    const next = byDate.find((s) => showHasBand(s, band.id) && s.date >= todayKey)
    return [
      band.genre,
      next ? (
        <Link to={`/shows/${next.id}`}>Next show: {formatShortDate(next.date)} @ {next.venue}</Link>
      ) : 'Next show: unannounced',
    ]
  }

  return (
    <MediaBrowser
      kind="band"
      items={bands}
      loading={loading}
      titleOf={(b) => b.name}
      subtitleOf={(b) => b.genre}
      searchOf={(b) => `${b.name} ${b.genre ?? ''}`}
      detailsOf={detailsOf}
    />
  )
}

export default BandsPage
