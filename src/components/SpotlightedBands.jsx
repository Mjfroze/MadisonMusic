import { Link } from 'react-router-dom'
import MediaCard from './MediaCard'
import { formatShortDate } from '../utils/dates'
import { coverOf } from '../utils/photos'

// The peach "Spotlighted Bands" box on the home screen.
// Prop: `bands` is a list of liked bands (HomePage limits it to 5). Each band may have a
// `nextShow` (its soonest upcoming show) or null if it has none.
//
// Each band is a card: its photo, its name, and its next show under it
// ("Next: 9/26/26 | Venue | $5", or "Next: unannounced"). Clicking a card opens the band's page.
function SpotlightedBands({ bands }) {
  return (
    <section className="panel panel--bands panel--cards" aria-labelledby="spotlight-heading">
      {/* The title is a link to the My Music page. */}
      <h2 id="spotlight-heading" className="panel__title"><Link to="/my-music">Spotlighted Bands</Link></h2>
      {bands.length === 0 ? (
        <p className="panel__empty">
          No spotlighted bands yet. Tap the ♡ on a band to spotlight it here.{' '}
          <Link to="/bands">Browse bands →</Link>
        </p>
      ) : (
        <ul className="card-grid">
          {bands.map((band) => (
            <MediaCard
              key={band.id}
              to={`/bands/${band.id}`}
              image={coverOf(band)}
              title={band.name}
              favorite={{ kind: 'band', id: band.id }}
              subtitle={
                <>
                  <strong>Next:</strong>{' '}
                  {band.nextShow
                    ? `${formatShortDate(band.nextShow.date)} | ${band.nextShow.venue} | ${band.nextShow.price}`
                    : 'unannounced'}
                </>
              }
              oneLine
            />
          ))}
        </ul>
      )}
    </section>
  )
}

export default SpotlightedBands
