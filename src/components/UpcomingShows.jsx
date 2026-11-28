import { Link, useLocation } from 'react-router-dom'
import MediaCard from './MediaCard'
import { useData } from '../context/DataContext'
import { formatShortDate } from '../utils/dates'
import { coverOf } from '../utils/photos'
import { venuePhotoFor } from '../utils/shows'

// The pink "Upcoming Shows" box on the home screen.
//
// Prop: `shows` is the list to display. HomePage picks the next 5 shows (today or later,
// soonest first) and recalculates them whenever a show is added or the date changes at
// midnight, so this box always shows what is coming up next without a page refresh.
// Each show given here also has a `bandName` that HomePage worked out.
//
// Each show is a card (the show's photo, or its venue's photo when it has none), with
// "Band @ Venue" and the date. Clicking a card opens that show's page (/shows/<id>).
function UpcomingShows({ shows }) {
  // Passed to the form links, so their popups open over this page (see App.jsx).
  const location = useLocation()
  const { venues } = useData()

  return (
    <section className="panel panel--shows panel--cards" aria-labelledby="upcoming-heading">
      {/* The title is a link to the Shows page. */}
      <h2 id="upcoming-heading" className="panel__title"><Link to="/shows">Upcoming Shows</Link></h2>
      {/* If there are no shows, show a message. Otherwise show the cards. */}
      {shows.length === 0 ? (
        <p className="panel__empty">
          No upcoming shows yet. <Link to="/add-music/show" state={{ background: location }}>Know of one? Add it →</Link>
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

export default UpcomingShows
