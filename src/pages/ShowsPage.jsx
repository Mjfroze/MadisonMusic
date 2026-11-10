// ---------------------------------------------------------------------------
// ShowsPage: the Shows screen. A grid of every show, soonest first. It scrolls down
// when there are many. Reached from the sidebar's "Shows" link.
// ---------------------------------------------------------------------------

import MediaCard from '../components/MediaCard'
import { useData } from '../context/DataContext'
import { formatShortDate } from '../utils/dates'

function ShowsPage() {
  // Get the lists of shows and bands from the shared data.
  const { shows, bands } = useData()

  // A show only stores its band's id (like 'b2'), not the name. This little function looks the
  // band up by id so we can display the name. `?.name ?? 'Unknown band'` means: use the band's
  // name if it exists, otherwise the text 'Unknown band'.
  const bandName = (id) => bands.find((b) => b.id === id)?.name ?? 'Unknown band'

  // Sort the shows by date. [...shows] makes a COPY first, because .sort() changes the list it
  // is called on and we must never change the shared data directly.
  const sorted = [...shows].sort((a, b) => a.date.localeCompare(b.date))

  return (
    <div className="page">
      {/* If there are no shows show a message; otherwise show the grid. (condition ? A : B) */}
      {sorted.length === 0 ? (
        <p className="empty-note">No shows yet</p>
      ) : (
        <ul className="card-grid">
          {/* .map turns each show into one card. `key` must be unique per item so React can track them. */}
          {/* `to` makes each card a link to that show's page, e.g. "/shows/s1" (ShowDetailPage). */}
          {sorted.map((show) => (
            <MediaCard
              key={show.id}
              to={`/shows/${show.id}`}
              image={show.image} // null means "no image", so the gray box is shown
              title={`${bandName(show.bandId)} @ ${show.venue}`} // e.g. "Imagine Dragons @ Rigby"
              subtitle={formatShortDate(show.date)} // e.g. "11/7/26"
              meta={show.price} // e.g. "$20"
            />
          ))}
        </ul>
      )}
    </div>
  )
}

export default ShowsPage