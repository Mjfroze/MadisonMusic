// ---------------------------------------------------------------------------
// MediaBrowser: the slideshow layout shared by the Bands, Venues and Shows pages.
//   LEFT:  a scrollable column with one row per item. Each row uses the item's cover photo as
//          its background, with the name in white on top. A search box filters the column.
//          Click a row to show that item on the right.
//   RIGHT: a big carousel that slides through all of the item's photos (or the placeholder
//          photos if it has none), with the item's info and buttons underneath.
// The chosen item is kept in the URL (e.g. /#/venues?id=<id>), so the Back button and
// shared links come back to the same one.
//
// Props:
//   kind        - 'band', 'venue' or 'show' (used for links and the heart button)
//   items       - the list, already in the order to show
//   loading     - true while the data is still loading
//   titleOf     - item -> its name, e.g. "Yolk" or "Yolk @ The Sylvee"
//   subtitleOf  - item -> the small line under the name in the list (genre, tags, date…)
//   searchOf    - item -> all the text the search box should look through
//   detailsOf   - item -> a list of extra lines shown under the big name (text or links)
//   defaultId   - which item to show first when the URL doesn't say (optional; else the first)
//   fallbackPhotoOf - optional: item -> a photo to use when the item has none (the Shows page
//                 uses the venue's cover photo), or null
//   filters     - optional tabs above the list, e.g. Upcoming / Past / All on the Shows page.
//                 A list of { key, label, apply }, where apply(items) returns the items to show
//                 (filtered, and in the order to show them). The first one is the default.
//                 The chosen tab is kept in the URL too (?view=past).
// ---------------------------------------------------------------------------

import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import Carousel from './Carousel'
import AddPrompt from './AddPrompt'
import AdminDeleteButton from './AdminDeleteButton'
import FavoriteButton from './FavoriteButton'
import RsvpButton from './RsvpButton'
import CountBubbles from './CountBubbles'
import TrendingTag from './TrendingTag'
import { TicketIcon } from './Icons'
import { coverOf, photosOf } from '../utils/photos'

function MediaBrowser({
  kind, items, loading, titleOf, subtitleOf, searchOf, detailsOf, defaultId, filters,
  fallbackPhotoOf = () => null,
}) {
  // Passed to the form links, so their popups open over this page (see App.jsx).
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const plural = `${kind}s` // 'bands', 'venues', 'shows'

  if (loading) return <div className="page"><p className="empty-note">Loading {plural}…</p></div>
  if (items.length === 0) return <div className="page"><p className="empty-note">No {plural} yet</p></div>

  // The chosen tab (from the URL), else the first one. No tabs = everything.
  const view = filters?.find((f) => f.key === searchParams.get('view')) ?? filters?.[0]
  const inView = view ? view.apply(items) : items

  // Of those, the ones whose text contains the search words (all of them when the box is empty).
  const search = query.trim().toLowerCase()
  const listed = inView.filter((item) => searchOf(item).toLowerCase().includes(search))

  // The item in the URL, else the default one, else the first in the list. Only items in the
  // current tab count, so switching to "Past" never keeps showing an upcoming show.
  const selected =
    inView.find((x) => x.id === searchParams.get('id')) ??
    inView.find((x) => x.id === defaultId) ??
    listed[0] ??
    inView[0]

  // Changes one thing in the URL and keeps the rest. `replace` swaps the URL instead of adding a
  // history step, so Back leaves the page rather than stepping through every item you clicked.
  const updateUrl = (changes) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
      return next
    }, { replace: true })
  const select = (id) => updateUrl({ id })
  const switchView = (key) => updateUrl({ view: key, id: null })

  return (
    <div className="page browser">
      {/* ---------- Left column: the list ---------- */}
      <aside className="browser__list" aria-label={`All ${plural}`}>
        {filters && (
          <div className="browser__filters" role="group" aria-label={`Which ${plural}`}>
            {filters.map((f) => (
              <button key={f.key} type="button" className="browser__filter"
                aria-pressed={f === view} onClick={() => switchView(f.key)}>
                {f.label} <span className="browser__filter-count">{f.apply(items).length}</span>
              </button>
            ))}
          </div>
        )}
        {/* The search box with the small round "+" (add a show/band/venue) to its right. */}
        <div className="browser__search-row">
          <label className="browser__search">
            <span className="visually-hidden">Search {plural}</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${plural}…`} />
          </label>
          <AddPrompt kind={kind} />
        </div>
        {listed.length === 0 ? (
          <p className="empty-note">
            {inView.length === 0 ? `No ${view.label.toLowerCase()} ${plural}` : `No ${plural} match “${query}”`}
          </p>
        ) : (
          <ul>
            {listed.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="browser-row"
                  aria-current={item.id === selected.id ? 'true' : undefined}
                  onClick={() => select(item.id)}
                  // The cover photo fills the whole row (see .browser-row in App.css).
                  style={{ '--thumb': `url("${fallbackPhotoOf(item) ?? coverOf(item)}")` }}
                >
                  <span className="browser-row__text">
                    <span className="browser-row__name">{titleOf(item)}</span>
                    {subtitleOf(item) && <span className="browser-row__meta">{subtitleOf(item)}</span>}
                    <TrendingTag kind={kind} id={item.id} className="browser-row__trending" />
                  </span>
                  {/* A ticket for a show you RSVP'd to, a heart for anything you saved. */}
                  {(item.rsvp || item.liked || item.saved) && (
                    <span className="browser-row__marks">
                      {item.rsvp && <TicketIcon className="browser-row__ticket" aria-label="RSVP'd" role="img" aria-hidden={undefined} />}
                      {(item.liked || item.saved) && <span className="browser-row__heart" aria-label="Saved">♥</span>}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      {/* ---------- Right side: the photo carousel and info ---------- */}
      {!selected ? (
        <section className="browser__stage browser__stage--empty">
          <p className="empty-note">No {view?.label.toLowerCase()} {plural} right now.</p>
        </section>
      ) : (
      <section className="browser__stage" aria-label={titleOf(selected)}>
        {/* key={selected.id} starts the carousel over at photo 1 when you pick another item. */}
        <Carousel key={selected.id} photos={photosOf(selected)} alt={titleOf(selected)} className="carousel--stage"
          fallbackPhoto={fallbackPhotoOf(selected)} />

        <div className="browser__info">
          <div>
            <h2 className="browser__name">{titleOf(selected)} <CountBubbles kind={kind} item={selected} /></h2>
            {detailsOf(selected).filter(Boolean).map((line, i) => (
              <p key={i} className="browser__meta">{line}</p>
            ))}
            <p className="browser__meta">
              {photosOf(selected).length === 1 ? '1 photo' : `${photosOf(selected).length} photos`}
            </p>
          </div>
          <div className="browser__actions">
            {kind === 'show' && <RsvpButton id={selected.id} name={titleOf(selected)} withLabel />}
            <FavoriteButton kind={kind} id={selected.id} name={titleOf(selected)} withLabel />
            <Link to={`/add-music/${kind}/photos?id=${selected.id}`} state={{ background: location }} className="button button--light">
              Manage photos
            </Link>
            <Link to={`/${plural}/${selected.id}`} className="button button--primary">
              View {kind} page →
            </Link>
            {/* Only admins see this. After deleting, the list moves on to another item. */}
            <AdminDeleteButton kind={kind} id={selected.id} name={titleOf(selected)}
              onDeleted={() => updateUrl({ id: null })} />
          </div>
        </div>
      </section>
      )}
    </div>
  )
}

export default MediaBrowser
