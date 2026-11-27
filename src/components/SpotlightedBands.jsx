import { Link } from 'react-router-dom'
import { formatShortDate } from '../utils/dates'

// The peach "Spotlighted Bands" box on the home screen.
// Prop: `bands` is a list of liked bands (HomePage limits it to 3). Each band may have a
// `nextShow` (its soonest upcoming show) or null if it has none.
function SpotlightedBands({ bands }) {
  return (
    <section className="panel panel--bands" aria-labelledby="spotlight-heading">
      {/* The title is a link to the My Music page. */}
      <h2 id="spotlight-heading" className="panel__title"><Link to="/my-music">Spotlighted Bands</Link></h2>
      {bands.length === 0 ? (
        <p className="panel__empty">No spotlighted bands</p>
      ) : (
        <ul className="panel__list">
          {bands.map((band) => (
            <li key={band.id}>
              {/* Two separate links: the band name opens the band's page, and the show details
                  (date through price) open that show's page. "Unannounced" isn't a link. */}
              <Link to={`/bands/${band.id}`} className="panel__inline-link">
                <strong>{band.name}</strong>
              </Link>
              {' - Next: '}
              {band.nextShow ? (
                <Link to={`/shows/${band.nextShow.id}`} className="panel__inline-link">
                  {`${formatShortDate(band.nextShow.date)} | ${band.nextShow.venue} | ${band.nextShow.price}`}
                </Link>
              ) : 'unannounced'}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default SpotlightedBands
