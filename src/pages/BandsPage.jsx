// ---------------------------------------------------------------------------
// BandsPage: the Bands screen. A grid of every band. Each card links to that band's own
// page. Reached from the sidebar's "Bands" link.
// ---------------------------------------------------------------------------

import MediaCard from '../components/MediaCard'
import { useData } from '../context/DataContext'

function BandsPage() {
  // Get the list of bands from the shared data.
  const { bands } = useData()

  return (
    <div className="page">
      {/* No bands at all? show a message. Otherwise show the grid. */}
      {bands.length === 0 ? (
        <p className="empty-note">No bands yet</p>
      ) : (
        <ul className="card-grid">
          {/* One card per band. `to` makes the whole card a link, e.g. "/bands/b2",
              which DetailPage handles. */}
          {bands.map((band) => (
            <MediaCard key={band.id} to={`/bands/${band.id}`} image={band.image} title={band.name} subtitle={band.genre} />
          ))}
        </ul>
      )}
    </div>
  )
}

export default BandsPage