// ---------------------------------------------------------------------------
// ShowsPage: the Shows screen. The same slideshow layout as the Bands page
// (see MediaBrowser.jsx): every show in a list on the left, its photos on the right.
// Tabs above the list switch between Upcoming (soonest first, the default), Past (most recent
// first) and All. Reached from the sidebar's "Shows" link.
// ---------------------------------------------------------------------------

import { Link } from 'react-router-dom'
import EntityLink from '../components/EntityLink'
import MediaBrowser from '../components/MediaBrowser'
import { useData } from '../context/DataContext'
import { useTodayKey } from '../hooks/useTodayKey'
import { formatDayDate, formatShortDate } from '../utils/dates'
import PriceTag from '../components/PriceTag'
import { NO_BAND, bandNamesOf, bandsOf, venuePhotoFor } from '../utils/shows'
import TrendingTag from '../components/TrendingTag'

function ShowsPage() {
  const { shows, bands, venues, loading, isTrending } = useData()
  const todayKey = useTodayKey()

  // A show only stores its bands' ids (like 'b2'), so look the bands up to get their names.
  const titleOf = (show) => `${bandNamesOf(show, bands)} @ ${show.venue}`

  // Sort by date. [...shows] makes a COPY first, because .sort() changes the list it is
  // called on and we must never change the shared data directly.
  const sorted = [...shows].sort((a, b) => a.date.localeCompare(b.date))

  // The Upcoming / Past / All tabs. Each `apply` picks the shows for that tab, in display order.
  // "Upcoming" includes today's shows. .reverse() puts the most recent past show first
  // (filter() already made a new list, so reversing it doesn't touch `sorted`).
  const filters = [
    { key: 'upcoming', label: 'Upcoming', apply: (list) => list.filter((s) => s.date >= todayKey) },
    { key: 'past', label: 'Past', apply: (list) => list.filter((s) => s.date < todayKey).reverse() },
    { key: 'all', label: 'All', apply: (list) => list },
  ]

  // The lines under the show's name: date, price, links to every band, and the venue on its
  // own line beneath the bands (a show with several bands needs the room).
  const detailsOf = (show) => {
    const showBands = bandsOf(show, bands)
    return [
      `${formatDayDate(show.date)}${show.date < todayKey ? ' (past)' : ''}`,
      // The price tag, with the gold "Trending" tag beside it when the show is trending.
      (show.price || isTrending('show', show.id)) && (
        <span className="tag-row"><PriceTag price={show.price} /><TrendingTag kind="show" id={show.id} /></span>
      ),
      <>
        {showBands.length === 0 ? NO_BAND : (
          <>
            {showBands.length > 1 ? 'Bands' : 'Band'}:{' '}
            {showBands.map((b, i) => (
              <span key={b.id}>
                {i > 0 && ', '}
                <Link to={`/bands/${b.id}`}>{b.name}</Link>
              </span>
            ))}
          </>
        )}
      </>,
      <>Venue: <EntityLink name={show.venue} items={venues} basePath="/venues" /></>,
    ]
  }

  return (
    <MediaBrowser
      kind="show"
      items={sorted}
      loading={loading}
      titleOf={titleOf}
      subtitleOf={(s) => [formatShortDate(s.date), s.price].filter(Boolean).join(' · ')}
      searchOf={(s) => `${titleOf(s)} ${formatShortDate(s.date)}`}
      detailsOf={detailsOf}
      filters={filters}
      // A show with no photos uses its venue's cover photo, if the venue has one.
      fallbackPhotoOf={(s) => venuePhotoFor(s, venues)}
    />
  )
}

export default ShowsPage
