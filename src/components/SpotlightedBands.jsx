import { formatShortDate } from '../utils/dates'

function SpotlightedBands({ bands }) {
  return (
    <section className="panel panel--bands" aria-labelledby="spotlight-heading">
      <h2 id="spotlight-heading" className="panel__title">Spotlighted Bands</h2>
      {bands.length === 0 ? (
        <p className="panel__empty">No spotlighted bands</p>
      ) : (
        <ul className="panel__list">
          {bands.map((band) => (
            <li key={band.id}>
              <strong>{band.name}</strong>
              {' - '}
              {band.nextShow
                ? `Next: ${formatShortDate(band.nextShow.date)} | ${band.nextShow.venue} | ${band.nextShow.price}`
                : 'Next: unannounced'}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default SpotlightedBands