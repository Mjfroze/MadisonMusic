import { Link } from 'react-router-dom'
import { formatShortDate } from '../utils/dates'

// The "Next show" line used on the Bands and Venues pages and on band/venue pages:
//   **Next show:** 12/11/26 | GoldSoundz | $10      (bands: date | venue | price)
//   **Next show:** 12/11/26 | Yolk & Friko | $10    (venues: date | bands | price)
// "Next show:" is plain bold text; only the show details link to that show's page.
// With no upcoming show it reads "Next show: unannounced".
// Props: `show` (the next show, or null) and `middle` (the venue or band names to show).
function NextShowLine({ show, middle }) {
  return (
    <>
      <strong>Next show:</strong>{' '}
      {show ? (
        <Link to={`/shows/${show.id}`}>
          {/* filter(Boolean) drops anything empty (like a missing price) so there's no stray "|". */}
          {[formatShortDate(show.date), middle, show.price].filter(Boolean).join(' | ')}
        </Link>
      ) : 'unannounced'}
    </>
  )
}

export default NextShowLine
