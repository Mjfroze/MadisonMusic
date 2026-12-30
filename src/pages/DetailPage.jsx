// ==================================================
// DetailPage: the page for ONE band or ONE venue.
// It is used for both: App.jsx draws it for "/bands/:id" with kind="band", and for
// "/venues/:id" with kind="venue". (Shows have their own page: ShowDetailPage.jsx.)
// A full-width photo carousel runs across the top; the details sit underneath.
//
// Props (inputs):
//   kind - the text 'band' or 'venue'
//   id   - which item to show. It comes from the URL: "/bands/b2" gives id "b2".
// ==================================================

import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import AdminDeleteButton from '../components/AdminDeleteButton'
import BackLink from '../components/BackLink'
import Carousel from '../components/Carousel'
import ContactLink from '../components/ContactLink'
import { contactsOf } from '../utils/contact'
import FavoriteButton from '../components/FavoriteButton'
import CountBubbles from '../components/CountBubbles'
import { useData } from '../context/DataContext'
import { useTodayKey } from '../hooks/useTodayKey'
import { photosOf } from '../utils/photos'
import { bandNamesOf, nextShowAtVenue, nextShowForBand } from '../utils/shows'
import NextShowLine from '../components/NextShowLine'
import { cityShort } from '../utils/city'
import OwnerEditModal from '../components/OwnerEditModal'
import TrendingTag from '../components/TrendingTag'

function DetailPage({ kind }) {
  // Passed to the form links, so their popups open over this page (see App.jsx).
  const location = useLocation()
  const { id } = useParams()
  const navigate = useNavigate()
  const { bands, venues, shows, loading, ownedBandIds, ownedVenueIds } = useData()
  // Is the owner's Edit popup open?
  const [editing, setEditing] = useState(false)
  const todayKey = useTodayKey() // today as "YYYY-MM-DD"; updates at midnight

  // true when we're showing a band, false for a venue.
  const isBand = kind === 'band'

  // Pick the right list (bands or venues), then find the item whose id matches the URL.
  // .find(...) returns the first match, or undefined if nothing matches.
  const item = (isBand ? bands : venues).find((x) => x.id === id)

  // Where the Back link goes if we don't know which page you came from.
  const fallbackTo = isBand ? '/bands' : '/venues'
  const fallbackLabel = `all ${kind}s`

  // The next show (today or later) this band plays / this venue hosts, or null if none.
  const nextShow = !item ? null
    : isBand ? nextShowForBand(shows, item.id, todayKey)
      : nextShowAtVenue(shows, item.name, todayKey)

  if (loading) return <div className="page"><p className="empty-note">Loading…</p></div>

  // If nothing matched (for example someone typed a wrong URL), show a friendly message
  // instead of crashing, and return early so the code below doesn't run.
  if (!item) {
    return (
      <div className="page">
        <p className="empty-note">We couldn’t find that {kind}.</p>
        <p className="empty-note"><BackLink fallbackTo={fallbackTo} fallbackLabel={fallbackLabel} /></p>
      </div>
    )
  }

  return (
    <>
      {/* Full-width slideshow of every photo (placeholder photos if there are none). */}
      <Carousel key={item.id} photos={photosOf(item)} alt={item.name} className="carousel--hero" />

      <div className="page detail">
        <div className="detail__text">
          <div className="detail__heading">
            <h2>{item.name}</h2>
            {/* "12 ♥": how many saved it (unless the band / venue hides it). */}
            <CountBubbles kind={kind} item={item} />
            <FavoriteButton kind={kind} id={item.id} name={item.name} withLabel />
          </div>
          {/* Bands have a genre; venues have tags. Show whichever applies. */}
          <p>{isBand ? item.genre : (item.tags ?? []).join(', ')}</p>
          {/* The gold "Trending" tag, when it's trending this week. */}
          <TrendingTag kind={kind} id={item.id} className="detail__trending" />
          {/* Their city, like "Madison, WI" (see utils/city.js). */}
          {item.city?.name && <p className="detail__city">{cityShort(item.city)}</p>}
          {/* The next show, linking to that show's page. Bands: "date | venue | price";
              venues: "date | bands | price" (see NextShowLine.jsx). */}
          <p className="detail__next">
            <NextShowLine show={nextShow}
              middle={nextShow && (isBand ? nextShow.venue : bandNamesOf(nextShow, bands))} />
          </p>
          <p>{item.description}</p>
          {/* One clickable line per contact (see ContactLink.jsx); nothing when there are none. */}
          {contactsOf(item).map((c, i) => <ContactLink key={`${c.type}-${i}`} contact={c} />)}
          {/* The account that runs this band / venue can edit it directly (no request to wait on). */}
          {(isBand ? ownedBandIds : ownedVenueIds).includes(item.id) && (
            <p>
              <button type="button" className="button button--light" onClick={() => setEditing(true)}>
                Edit your {kind}
              </button>
            </p>
          )}
          {/* Only admins see this. After deleting, go back to the list. */}
          <p>
            <AdminDeleteButton kind={kind} id={item.id} name={item.name}
              onDeleted={() => navigate(fallbackTo)} />
          </p>
          {/* Goes back to whichever page you came from (see BackLink.jsx). */}
          <p><BackLink fallbackTo={fallbackTo} fallbackLabel={fallbackLabel} /></p>
          {/* Rarely used, so small and gray under the Back link. */}
          <p className="detail__extra">
            <Link to={`/add-music/${kind}/photos?id=${item.id}`} state={{ background: location }}>Add or change photos</Link>
            {' · '}
            <Link to={`/add-music/${kind}/remove?id=${item.id}`} state={{ background: location }}>Request removal</Link>
          </p>
        </div>
      </div>
      {editing && <OwnerEditModal kind={kind} item={item} onClose={() => setEditing(false)} />}
    </>
  )
}

export default DetailPage
