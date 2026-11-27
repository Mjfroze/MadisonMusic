import { Link } from 'react-router-dom'
import MediaCard from './MediaCard'
import { useData } from '../context/DataContext'
import { formatShortDate } from '../utils/dates'
import { coverOf } from '../utils/photos'
import { venuePhotoFor } from '../utils/shows'

// The dark blue "Today" box at the top of the home screen: every show happening today, as
// cards (like Upcoming Shows), or "No shows today" when there are none.
// Prop: `shows` - today's shows (each with the `bandName` HomePage worked out).
function TodayShows({ shows }) {
  const { venues } = useData()

  return (
    <section className="panel panel--today panel--cards" aria-labelledby="today-heading">
      <h2 id="today-heading" className="panel__title">Today</h2>
      {shows.length === 0 ? (
        <p className="panel__empty">
          No shows today. <Link to="/shows">See what’s coming up →</Link>
        </p>
      ) : (
        <ul className="card-grid">
          {shows.map((show) => (
            <MediaCard
              key={show.id}
              to={`/shows/${show.id}`}
              image={venuePhotoFor(show, venues) ?? coverOf(show)}
              title={`${show.bandName} @ ${show.venue}`}
              subtitle={formatShortDate(show.date)}
              price={show.price}
              favorite={{ kind: 'show', id: show.id }}
              oneLine
            />
          ))}
        </ul>
      )}
    </section>
  )
}

export default TodayShows
