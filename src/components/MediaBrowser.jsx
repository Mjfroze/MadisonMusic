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
// ---------------------------------------------------------------------------

import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Carousel from './Carousel'
import FavoriteButton from './FavoriteButton'
import { coverOf, photosOf } from '../utils/photos'

function MediaBrowser({ kind, items, loading, titleOf, subtitleOf, searchOf, detailsOf, defaultId }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const plural = `${kind}s` // 'bands', 'venues', 'shows'

  if (loading) return <div className="page"><p className="empty-note">Loading {plural}…</p></div>
  if (items.length === 0) return <div className="page"><p className="empty-note">No {plural} yet</p></div>

  // Items whose text contains the search words (all of them when the box is empty).
  const search = query.trim().toLowerCase()
  const listed = items.filter((item) => searchOf(item).toLowerCase().includes(search))

  // The item in the URL, else the default one, else the first in the list.
  const selected =
    items.find((x) => x.id === searchParams.get('id')) ??
    items.find((x) => x.id === defaultId) ??
    listed[0] ??
    items[0]
  const title = titleOf(selected)
  const photos = photosOf(selected)

  // `replace` swaps the URL instead of adding a history step, so Back leaves the page
  // rather than stepping through every item you clicked.
  const select = (id) => setSearchParams({ id }, { replace: true })

  return (
    <div className="page browser">
      {/* ---------- Left column: the list ---------- */}
      <aside className="browser__list" aria-label={`All ${plural}`}>
        <label className="browser__search">
          <span className="visually-hidden">Search {plural}</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${plural}…`} />
        </label>
        {listed.length === 0 ? (
          <p className="empty-note">No {plural} match “{query}”</p>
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
                  style={{ '--thumb': `url("${coverOf(item)}")` }}
                >
                  <span className="browser-row__text">
                    <span className="browser-row__name">{titleOf(item)}</span>
                    {subtitleOf(item) && <span className="browser-row__meta">{subtitleOf(item)}</span>}
                  </span>
                  {(item.liked || item.saved) && (
                    <span className="browser-row__heart" aria-label="Saved">♥</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      {/* ---------- Right side: the photo carousel and info ---------- */}
      <section className="browser__stage" aria-label={title}>
        {/* key={selected.id} starts the carousel over at photo 1 when you pick another item. */}
        <Carousel key={selected.id} photos={photos} alt={title} className="carousel--stage" />

        <div className="browser__info">
          <div>
            <h2 className="browser__name">{title}</h2>
            {detailsOf(selected).filter(Boolean).map((line, i) => (
              <p key={i} className="browser__meta">{line}</p>
            ))}
            <p className="browser__meta">{photos.length === 1 ? '1 photo' : `${photos.length} photos`}</p>
          </div>
          <div className="browser__actions">
            <FavoriteButton kind={kind} id={selected.id} name={title} withLabel />
            <Link to={`/add-music/${kind}/photos?id=${selected.id}`} className="button button--light">
              Manage photos
            </Link>
            <Link to={`/${plural}/${selected.id}`} className="button button--primary">
              View {kind} page →
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default MediaBrowser
