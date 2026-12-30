// ==================================================
// ShowDetailPage: the page for ONE show, like the band and venue detail pages.
// It opens when you click a show in Upcoming Shows, on the Shows page, or on My Music.
// URL: /#/shows/<show id>, e.g. /#/shows/s1. The `id` comes from that URL (see App.jsx).
// A full-width photo carousel runs across the top; the details sit underneath.
//
// Owners get extra buttons (supabase/user_accounts.sql decides what they may change):
//   a band on the show    - "Drop from show" (asks "Are you sure…?" first)
//   the show's venue      - "Edit show" (date, price, description, photos) and "Edit bill"
//                           (take bands off the show)
// ==================================================

import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import AdminDeleteButton from '../components/AdminDeleteButton'
import BackLink from '../components/BackLink'
import Carousel from '../components/Carousel'
import EntityLink from '../components/EntityLink'
import FavoriteButton from '../components/FavoriteButton'
import RsvpButton from '../components/RsvpButton'
import CountBubbles from '../components/CountBubbles'
import ConfirmDialog from '../components/ConfirmDialog'
import ShowEditModal from '../components/ShowEditModal'
import EditBillModal from '../components/EditBillModal'
import { useData } from '../context/DataContext'
import { formatDayDateTime } from '../utils/dates'
import PriceTag from '../components/PriceTag'
import { photosOf } from '../utils/photos'
import { NO_BAND, bandNamesOf, bandsOf, venuePhotoFor } from '../utils/shows'
import { errorMessage, submitRequest } from '../lib/requests'
import { showToast } from '../utils/toast'
import TrendingTag from '../components/TrendingTag'

function ShowDetailPage() {
  // Passed to the form links, so their popups open over this page (see App.jsx).
  const location = useLocation()
  const { id } = useParams()
  const navigate = useNavigate()
  const { shows, bands, venues, loading, ownedBandIds, ownedVenueIds, isTrending } = useData()
  // Which owner popup is open: 'edit', 'bill', a band (the "Drop from show?" question), or null.
  const [popup, setPopup] = useState(null)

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
  // The bands on this show that this account runs, and whether it runs the venue.
  const myBands = showBands.filter((b) => ownedBandIds.includes(b.id))
  const runsVenue = Boolean(show.venue_id) && ownedVenueIds.includes(show.venue_id)

  // A band takes itself off the show (a request approved on the spot, so it's in the history).
  const dropOut = async (band) => {
    try {
      const { autoApproved } = await submitRequest({
        kind: 'show', action: 'remove_band', targetId: show.id, data: { band_id: band.id },
      })
      showToast(autoApproved ? `${band.name} dropped from this show` : 'Sent to the team for review', 'success')
      setPopup(null)
    } catch (err) {
      showToast(`Couldn’t drop from the show. ${errorMessage(err)}`, 'error')
    }
  }

  return (
    <>
      {/* A show with no photos shows its venue's cover photo instead, if the venue has one. */}
      <Carousel key={show.id} photos={photosOf(show)} alt={title} className="carousel--hero"
        fallbackPhoto={venuePhotoFor(show, venues)} />

      <div className="page detail">
        <div className="detail__text">
          <div className="detail__heading">
            <h2>{title}</h2>
            {/* "12 ♥  4 🎟": how many saved / RSVP'd (unless the show hides them). */}
            <CountBubbles kind="show" item={show} />
            <RsvpButton id={show.id} name={title} withLabel />
            <FavoriteButton kind="show" id={show.id} name={title} withLabel />
          </div>
          <p>{formatDayDateTime(show.date, show.time)}</p>
          {/* The price, with the gold "Trending" tag beside it (each shows only when it applies). */}
          {(show.price || isTrending('show', show.id)) && (
            <p className="tag-row"><PriceTag price={show.price} /><TrendingTag kind="show" id={show.id} /></p>
          )}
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
          {(runsVenue || myBands.length > 0) && (
            <p className="detail__owner">
              {runsVenue && (
                <>
                  <button type="button" className="button button--light" onClick={() => setPopup('edit')}>Edit show</button>
                  <button type="button" className="button button--light" onClick={() => setPopup('bill')}>Edit bill</button>
                </>
              )}
              {myBands.map((band) => (
                <button key={band.id} type="button" className="button button--danger" onClick={() => setPopup(band)}>
                  {myBands.length > 1 ? `Drop ${band.name} from show` : 'Drop from show'}
                </button>
              ))}
            </p>
          )}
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

      {popup === 'edit' && <ShowEditModal show={show} onClose={() => setPopup(null)} />}
      {popup === 'bill' && <EditBillModal show={show} onClose={() => setPopup(null)} />}
      {popup?.id && (
        <ConfirmDialog danger
          message={myBands.length > 1
            ? `Are you sure you want to drop ${popup.name} from this show?`
            : 'Are you sure you want to drop from this show?'}
          onConfirm={() => dropOut(popup)}
          onCancel={() => setPopup(null)} />
      )}
    </>
  )
}

export default ShowDetailPage
