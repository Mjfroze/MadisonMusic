// ==================================================
// ShowDetailPage: the page for ONE show, like the band and venue detail pages.
// It opens when you click a show in Upcoming Shows, on the Shows page, or on My Music.
// URL: /#/shows/<show id>, e.g. /#/shows/s1. The `id` comes from that URL (see App.jsx).
// A full-width photo carousel runs across the top; the details sit underneath.
// ==================================================

import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import AdminDeleteButton from '../components/AdminDeleteButton'
import BackLink from '../components/BackLink'
import Carousel from '../components/Carousel'
import EntityLink from '../components/EntityLink'
import FavoriteButton from '../components/FavoriteButton'
import { useData } from '../context/DataContext'
import { formatDayDate } from '../utils/dates'
import PriceTag from '../components/PriceTag'
import { photosOf } from '../utils/photos'
import { NO_BAND, bandNamesOf, bandsOf, venuePhotoFor } from '../utils/shows'

function ShowDetailPage() {
  // Passed to the form links, so their popups open over this page (see App.jsx).
  const location = useLocation()
  const { id } = useParams()
  const navigate = useNavigate()
  const { shows, bands, venues, loading } = useData()

  // Find the show with this id (undefined if there isn't one).
  const show = shows.find((s) => s.id === id)

  if (loading) return <div className="page"><p className="empty-note">Loading…</p></div>

  // No such show (for example a mistyped URL): show a friendly message and return early.
  if (!show) {
    return (
      <div className="page">
        <p className="empty-note">We couldn’t find that show.</p>
        <p className="empty-note"><BackLink fallbackTo="/shows" fallbackLabel="all shows" /></p>
      </div>
    )
  }

  // A show only stores its bands' ids, so look the bands up to get their names.
  const showBands = bandsOf(show, bands)
  const title = `${bandNamesOf(show, bands)} @ ${show.venue}`

  return (
    <>
      {/* A show with no photos shows its venue's cover photo instead, if the venue has one. */}
      <Carousel key={show.id} photos={photosOf(show)} alt={title} className="carousel--hero"
        fallbackPhoto={venuePhotoFor(show, venues)} />

      <div className="page detail">
        <div className="detail__text">
          <div className="detail__heading">
            <h2>{title}</h2>
            <FavoriteButton kind="show" id={show.id} name={title} withLabel />
          </div>
          <p>{formatDayDate(show.date)}</p>
          {show.price && <p><PriceTag price={show.price} /></p>}
          {/* `a || b` uses b when a is empty. Shows added without a description get this text. */}
          <p>{show.description || 'No description yet.'}</p>
          {/* Every band on the show, each linking to its page. "Bands" when there are several. */}
          <p>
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
          </p>
          {/* A show stores the venue's NAME; EntityLink finds the matching venue and links to it. */}
          <p>Venue: <EntityLink name={show.venue} items={venues} basePath="/venues" /></p>
          {/* Only admins see this. After deleting, go back to the Shows list. */}
          <p>
            <AdminDeleteButton kind="show" id={show.id} name={title} onDeleted={() => navigate('/shows')} />
          </p>
          <p><BackLink fallbackTo="/shows" fallbackLabel="all shows" /></p>
          {/* Rarely used, so small and gray under the Back link. */}
          <p className="detail__extra">
            <Link to={`/add-music/show/photos?id=${show.id}`} state={{ background: location }}>Add or change photos</Link>
            {' · '}
            <Link to={`/add-music/show/remove?id=${show.id}`} state={{ background: location }}>Request removal</Link>
          </p>
        </div>
      </div>
    </>
  )
}

export default ShowDetailPage
