// ---------------------------------------------------------------------------
// ShowDetailPage: the page for ONE show, like the band and venue detail pages.
// It opens when you click a show in Upcoming Shows, on the Shows page, or on My Music.
// URL: /#/shows/<show id>, e.g. /#/shows/s1. The `id` prop comes from that URL (see App.jsx).
// PLACEHOLDER design: build it out later.
// ---------------------------------------------------------------------------

import { Link } from '../router/Link'
import BackLink from '../components/BackLink'
import EntityLink from '../components/EntityLink'
import ImageBox from '../components/ImageBox'
import { useData } from '../context/DataContext'
import { formatLongDate } from '../utils/dates'

function ShowDetailPage({ id }) {
  const { shows, bands, venues } = useData()

  // Find the show with this id (undefined if there isn't one).
  const show = shows.find((s) => s.id === id)

  // No such show (for example a mistyped URL): show a friendly message and return early.
  if (!show) {
    return (
      <div className="page">
        <p className="empty-note">We couldn’t find that show.</p>
        <p className="empty-note"><BackLink fallbackTo="/shows" fallbackLabel="all shows" /></p>
      </div>
    )
  }

  // A show only stores its band's id, so find the band to get its name.
  const band = bands.find((b) => b.id === show.bandId)
  const bandName = band?.name ?? 'Unknown band'

  return (
    <div className="page detail">
      <ImageBox src={show.image} alt={`${bandName} @ ${show.venue}`} className="detail__image" />
      <div className="detail__text">
        <h2>{bandName} @ {show.venue}</h2>
        <p>{formatLongDate(show.date)}</p>
        <p>{show.price}</p>
        {/* `a || b` uses b when a is empty. Shows added without a description get this text. */}
        <p>{show.description || 'No description yet.'}</p>
        {/* Link to the band's page if the band exists; plain text otherwise. */}
        <p>Band: {band ? <Link to={`/bands/${band.id}`}>{band.name}</Link> : bandName}</p>
        {/* A show stores the venue's NAME; EntityLink finds the matching venue and links to it. */}
        <p>Venue: <EntityLink name={show.venue} items={venues} basePath="/venues" /></p>
        <p><BackLink fallbackTo="/shows" fallbackLabel="all shows" /></p>
      </div>
    </div>
  )
}

export default ShowDetailPage