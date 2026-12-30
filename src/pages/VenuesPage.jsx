// ---------------------------------------------------------------------------
// VenuesPage: the Venues screen. The same slideshow layout as the Bands page
// (see MediaBrowser.jsx): every venue in a list on the left, its photos on the right.
// Reached from the sidebar's "Venues" link.
// ---------------------------------------------------------------------------

import MediaBrowser from '../components/MediaBrowser'
import NextShowLine from '../components/NextShowLine'
import { useData } from '../context/DataContext'
import { useTodayKey } from '../hooks/useTodayKey'
import { bandNamesOf, nextShowAtVenue } from '../utils/shows'
import TrendingTag from '../components/TrendingTag'

function VenuesPage() {
  const { venues, shows, bands, loading, isTrending } = useData()
  const todayKey = useTodayKey()
  // A venue's `tags` is a list such as ['Cozy', 'Drinks']; join(', ') makes "Cozy, Drinks".
  const tagsOf = (venue) => (venue.tags ?? []).join(', ')

  // The lines under the venue's name: its tags and the next show there.
  const detailsOf = (venue) => {
    const next = nextShowAtVenue(shows, venue.name, todayKey)
    return [
      tagsOf(venue),
      // The gold "Trending" tag, when the venue is trending this week.
      isTrending('venue', venue.id) && <TrendingTag kind="venue" id={venue.id} />,
      // "Next show:" in bold, then date | bands | price linking to the show (see NextShowLine.jsx).
      <NextShowLine show={next} middle={next && bandNamesOf(next, bands)} />,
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
