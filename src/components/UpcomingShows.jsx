import { formatShortDate } from '../utils/dates'

function UpcomingShows({ shows }) {
  return (
    <section className="panel panel--shows" aria-labelledby="upcoming-heading">
      <h2 id="upcoming-heading" className="panel__title">Upcoming Shows</h2>
      {shows.length === 0 ? (
        <p className="panel__empty">No upcoming shows</p>
      ) : (
        <ul className="panel__list">
          {shows.map((show) => (
            <li key={show.id}>
              <span className="panel__date">{formatShortDate(show.date)}</span>
              {' - '}
              {show.bandName} @ {show.venue}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default UpcomingShows