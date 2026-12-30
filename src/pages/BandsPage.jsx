// ---------------------------------------------------------------------------
// BandsPage: the Bands screen. A slideshow layout (see MediaBrowser.jsx): every band in a
// scrollable list on the left, the chosen band's photos in a big carousel on the right.
// Reached from the sidebar's "Bands" link.
// ---------------------------------------------------------------------------

import MediaBrowser from '../components/MediaBrowser'
import NextShowLine from '../components/NextShowLine'
import { useData } from '../context/DataContext'
import { useTodayKey } from '../hooks/useTodayKey'
import { nextShowForBand } from '../utils/shows'
import TrendingTag from '../components/TrendingTag'

function BandsPage() {
  const { bands, shows, loading, isTrending } = useData()
  const todayKey = useTodayKey()
  // The lines under the band's name: its genre and its next show (with a link to it).
  const detailsOf = (band) => {
    const next = nextShowForBand(shows, band.id, todayKey)
    return [
      band.genre,
      // The gold "Trending" tag, when the band is trending this week.
      isTrending('band', band.id) && <TrendingTag kind="band" id={band.id} />,
      // "Next show:" in bold, then date | venue | price linking to the show (see NextShowLine.jsx).
      <NextShowLine show={next} middle={next?.venue} />,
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
