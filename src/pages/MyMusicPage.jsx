// ---------------------------------------------------------------------------
// MyMusicPage: the user's saved music, in three sections: Saved Bands, Saved Venues,
// Saved Shows. Reached from the sidebar, from the "Spotlighted Bands" title on the home
// screen, or from the "My Music" button on the profile.
// ---------------------------------------------------------------------------

import MediaCard from '../components/MediaCard'
import { useData } from '../context/DataContext'
import { formatShortDate } from '../utils/dates'

// A small helper component used three times below, so we don't repeat the same markup.
// It draws a heading, then EITHER an "empty" message OR a grid of cards.
//   title     - the heading text
//   emptyText - what to say when there's nothing in this section
//   count     - how many items there are
//   children  - the cards to place inside the grid (whatever is written between
//               <Section> and </Section>)
function Section({ title, emptyText, children, count }) {
  return (
    <section className="music-section">
      <h2 className="section-title">{title}</h2>
      {count === 0 ? <p className="empty-note">{emptyText}</p> : <ul className="card-grid">{children}</ul>}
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
  const bandName = (id) => bands.find((b) => b.id === id)?.name ?? 'Unknown band'

  return (
    <div className="page">
      <Section title="Saved Bands" emptyText="No saved bands yet" count={savedBands.length}>
        {savedBands.map((b) => (
          <MediaCard key={b.id} to={`/bands/${b.id}`} image={b.image} title={b.name} subtitle={b.genre} />
        ))}
      </Section>

      <Section title="Saved Venues" emptyText="No saved venues yet" count={savedVenues.length}>
        {savedVenues.map((v) => (
          <MediaCard key={v.id} to={`/venues/${v.id}`} image={v.image} title={v.name} subtitle={v.tags.join(', ')} />
        ))}
      </Section>

      <Section title="Saved Shows" emptyText="No saved shows yet" count={savedShows.length}>
        {savedShows.map((s) => (
          <MediaCard
            key={s.id}
            to={`/shows/${s.id}`}
            image={s.image}
            title={`${bandName(s.bandId)} @ ${s.venue}`}
            subtitle={formatShortDate(s.date)}
            meta={s.price}
          />
        ))}
      </Section>
    </div>
  )
}

export default MyMusicPage