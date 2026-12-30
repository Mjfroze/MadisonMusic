// ---------------------------------------------------------------------------
// MyMusic: the user's favorites, shown at the bottom of the Profile page under a dark red
// "My Music" heading, in three sections: Saved Shows, Saved Bands, Saved Venues (the
// sidebar's order). (It used to be its own page; /my-music now opens the Profile and
// scrolls down to it.)
//
// Anything gets added here by tapping its heart (on the Shows, Bands and Venues pages or
// on an item's own page). Tapping the heart on a card here removes it again.
// ---------------------------------------------------------------------------

import { Link } from 'react-router-dom'
import MediaCard from './MediaCard'
import { useData } from '../context/DataContext'
import { formatShortDate } from '../utils/dates'
import { coverOf } from '../utils/photos'
import { bandNamesOf, venuePhotoFor } from '../utils/shows'

// A small helper component used three times below, so we don't repeat the same markup.
// It draws a box (like the home page's boxes) with a colored heading strip, then EITHER an
// "empty" message OR a grid of cards.
//   title     - the heading text
//   tone      - the box color: 'red' (shows), 'orange' (bands) or 'blue' (venues)
//   emptyText - what to say when there's nothing in this section
//   browseTo  - the page to find more (the "Browse for more" card at the end links to it)
//   count     - how many items there are
//   children  - the cards to place inside the grid
function Section({ title, tone, emptyText, browseTo, children, count }) {
  return (
    // "--empty" (nothing saved yet) raises the "Browse for more" circle up beside the message.
    <section className={`panel panel--outline panel--${tone} panel--cards music-section ${count === 0 ? 'music-section--empty' : ''}`}>
      <h2 className="panel__title">{title} {count > 0 && <span className="section-count">({count})</span>}</h2>
      {count === 0 && (
        <p className="empty-note">{emptyText} Tap the ♡ on any one to save it here.</p>
      )}
      <ul className="card-grid">
        {children}
        {/* The last "card": a big + circle (the size of a card's picture) with
            "Browse for more" under it, linking to the Shows / Bands / Venues page. */}
        <li className="media-card-wrap">
          <Link to={browseTo} className="media-card browse-card">
            {/* A drawn plus (not the "+" character) so it sits exactly in the middle of the circle. */}
            <span className="browse-card__circle" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" /></svg>
            </span>
            <span className="media-card__title">Browse for more</span>
          </Link>
        </li>
      </ul>
    </section>
  )
}

// Props: `id` - put on the heading's box, so links can scroll straight to My Music.
function MyMusic({ id }) {
  const { bands, venues, shows, profile } = useData()

  // .filter(...) keeps only the items where the test is true.
  // "Saved" bands are the ones with liked = true; venues and shows use saved = true.
  const savedBands = bands.filter((b) => b.liked)
  const savedVenues = venues.filter((v) => v.saved)
  // Saved shows, and shows they RSVP'd to (those show a filled ticket by the heart), sorted by
  // date (soonest first).
  const savedShows = shows.filter((s) => s.saved || s.rsvp).sort((a, b) => a.date.localeCompare(b.date))

  return (
    // Drawn OUTSIDE the profile's own box (see ProfilePage), so the profile's bigger text
    // sizes don't change how these cards look.
    <section id={id} className="page my-music" aria-labelledby="my-music-heading">
      {/* The heading: dark red text with a dark red line under it, marking the new section. */}
      <h2 id="my-music-heading" className="my-music__heading">
        {profile?.username ? `${profile.username}’s Music` : 'My Music'}
      </h2>

      {/* Same order as the sidebar: Shows, Bands, Venues. */}
      <Section title="Saved Shows" tone="red" emptyText="No saved shows yet." browseTo="/shows" count={savedShows.length}>
        {savedShows.map((s) => (
          <MediaCard
            key={s.id}
            to={`/shows/${s.id}`}
            image={venuePhotoFor(s, venues) ?? coverOf(s)}
            title={`${bandNamesOf(s, bands)} @ ${s.venue}`}
            subtitle={formatShortDate(s.date)}
            price={s.price}
            favorite={{ kind: 'show', id: s.id }}
          />
        ))}
      </Section>

      <Section title="Saved Bands" tone="orange" emptyText="No saved bands yet." browseTo="/bands" count={savedBands.length}>
        {savedBands.map((b) => (
          <MediaCard key={b.id} to={`/bands/${b.id}`} image={coverOf(b)} title={b.name}
            subtitle={b.genre} favorite={{ kind: 'band', id: b.id }} />
        ))}
      </Section>

      <Section title="Saved Venues" tone="blue" emptyText="No saved venues yet." browseTo="/venues" count={savedVenues.length}>
        {savedVenues.map((v) => (
          <MediaCard key={v.id} to={`/venues/${v.id}`} image={coverOf(v)} title={v.name}
            subtitle={(v.tags ?? []).join(', ')} favorite={{ kind: 'venue', id: v.id }} />
        ))}
      </Section>
    </section>
  )
}

export default MyMusic
