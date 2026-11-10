// ---------------------------------------------------------------------------
// VenuesPage: the Venues screen. Works exactly like BandsPage, but for venues.
// Reached from the sidebar's "Venues" link.
// ---------------------------------------------------------------------------

import MediaCard from '../components/MediaCard'
import { useData } from '../context/DataContext'

function VenuesPage() {
  // Get the list of venues from the shared data.
  const { venues } = useData()

  return (
    <div className="page">
      {venues.length === 0 ? (
        <p className="empty-note">No venues yet</p>
      ) : (
        <ul className="card-grid">
          {/* A venue's `tags` is a list such as ['Cozy', 'Drinks'].
              join(', ') turns it into one piece of text: "Cozy, Drinks". */}
          {venues.map((venue) => (
            <MediaCard key={venue.id} to={`/venues/${venue.id}`} image={venue.image} title={venue.name} subtitle={venue.tags.join(', ')} />
          ))}
        </ul>
      )}
    </div>
  )
}

export default VenuesPage