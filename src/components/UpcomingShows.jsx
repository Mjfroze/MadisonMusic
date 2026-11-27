import { Link } from 'react-router-dom'
import { formatShortDate } from '../utils/dates'

// The pink "Upcoming Shows" box on the home screen.
//
// Prop: `shows` is the list to display. HomePage picks the next 3 shows (today or later,
// soonest first) and recalculates them whenever a show is added or the date changes at
// midnight, so this box always shows what is coming up next without a page refresh.
// Each show given here also has a `bandName` that HomePage worked out.
//
// Every line is a link: clicking it opens that show's own page (ShowDetailPage, at /shows/<id>).
function UpcomingShows({ shows }) {
  return (
    <section className="panel panel--shows" aria-labelledby="upcoming-heading">
      {/* The title is a link to the Shows page. */}
      <h2 id="upcoming-heading" className="panel__title"><Link to="/shows">Upcoming Shows</Link></h2>
      {/* If there are no shows, show a message. Otherwise show a list. */}
      {shows.length === 0 ? (
        <p className="panel__empty">No upcoming shows</p>
      ) : (
        <ul className="panel__list">
          {shows.map((show) => (
            <li key={show.id}>
              {/* The whole line is a link to that show's page (/shows/<id>). */}
              <Link to={`/shows/${show.id}`} className="panel__link">
                <strong className="panel__date">{formatShortDate(show.date)}</strong>
                {' - '}
                {show.bandName} @ {show.venue}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default UpcomingShows
