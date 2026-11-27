// ---------------------------------------------------------------------------
// MyMusicPage: the user's favorites, in three sections: Saved Shows, Saved Bands,
// Saved Venues. Reached from the sidebar, from the "Spotlighted Bands" title on the home
// screen, or from the "My Music" button on the profile. Sections follow the sidebar's order.
//
// Anything gets added here by tapping its heart (on the Shows, Bands and Venues pages or
// on an item's own page). Tapping the heart on a card here removes it again.
// ---------------------------------------------------------------------------

import { Link } from 'react-router-dom'
import MediaCard from '../components/MediaCard'
import { useData } from '../context/DataContext'
import { formatShortDate } from '../utils/dates'
import { coverOf } from '../utils/photos'
import { bandNamesOf, venuePhotoFor } from '../utils/shows'

// A small helper component used three times below, so we don't repeat the same markup.
// It draws a heading, then EITHER an "empty" message OR a grid of cards.
//   title     - the heading text
//   emptyText - what to say when there's nothing in this section
//   browseTo  - the page to find more (linked from the empty message)
//   count     - how many items there are
//   children  - the cards to place inside the grid
function Section({ title, emptyText, browseTo, children, count }) {
  return (
    <section className="music-section">
      <h2 className="section-title">{title} {count > 0 && <span className="section-count">({count})</span>}</h2>
      {count === 0 ? (
        <p className="empty-note">
          {emptyText} Tap the ♡ on any one to save it here. <Link to={browseTo}>Browse →</Link>
        </p>
      ) : (
        <ul className="card-grid">{children}</ul>
      )}
    </section>
  )
}

function MyMusicPage() {
  const { bands, venues, shows } = useData()

  // .filter(...) keeps only the items where the test is true.
  // "Saved" bands are the ones with liked = true; venues and shows use saved = true.
  const savedBands = bands.filter((b) => b.liked)
  const savedVenues = venues.filter((v) => v.saved)
  // Saved shows are also sorted by date (soonest first).
  const savedShows = shows.filter((s) => s.saved).sort((a, b) => a.date.localeCompare(b.date))

  // Looks up a band's name from its id (shows only store the id).

  return (
    <div className="page">
      {/* Same order as the sidebar: Shows, Bands, Venues. */}
      <Section title="Saved Shows" emptyText="No saved shows yet." browseTo="/shows" count={savedShows.length}>
        {savedShows.map((s) => (
          <MediaCard
            key={s.id}
            to={`/shows/${s.id}`}
            image={venuePhotoFor(s, venues) ?? coverOf(s)}
            title={`${bandNamesOf(s, bands)} @ ${s.venue}`}
            subtitle={formatShortDate(s.date)}
            meta={s.price}
            favorite={{ kind: 'show', id: s.id }}
          />
        ))}
      </Section>

      <Section title="Saved Bands" emptyText="No saved bands yet." browseTo="/bands" count={savedBands.length}>
        {savedBands.map((b) => (
          <MediaCard key={b.id} to={`/bands/${b.id}`} image={coverOf(b)} title={b.name}
            subtitle={b.genre} favorite={{ kind: 'band', id: b.id }} />
        ))}
      </Section>

      <Section title="Saved Venues" emptyText="No saved venues yet." browseTo="/venues" count={savedVenues.length}>
        {savedVenues.map((v) => (
          <MediaCard key={v.id} to={`/venues/${v.id}`} image={coverOf(v)} title={v.name}
            subtitle={(v.tags ?? []).join(', ')} favorite={{ kind: 'venue', id: v.id }} />
        ))}
      </Section>
    </div>
  )
}

export default MyMusicPage
