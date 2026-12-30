import { useData } from '../context/DataContext'
import { UNPICKED_FAV_COLOR, UNPICKED_FAV_COLOR2, iconColorVars } from '../utils/colors'
import { formatCount } from '../utils/counts'
import { HeartIcon, TicketIcon } from './Icons'

// How many accounts saved this show / band / venue ("12 ♥"), and for shows how many RSVP'd
// ("4 🎟"), each in a small bubble that looks like the filled-in heart / RSVP button (same
// colors: the viewer's favorite and second favorite colors, or red and orange).
// A count the show / band / venue chose to hide isn't shown. Big numbers are shortened:
// 1,234 -> "1.2k", 2,500,000 -> "2.5MM" (see utils/counts.js).
// Props: `kind` ('show' | 'band' | 'venue'), `item` (the show / band / venue).
function CountBubbles({ kind, item }) {
  const { countsFor, profile } = useData()
  const counts = countsFor(kind, item)
  if (!counts || (counts.saves === null && counts.rsvps === null)) return null
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

  return (
    <span className="count-bubbles">
      {counts.saves !== null && (
        <span className="count-bubble count-bubble--saves" style={iconColorVars('heart', profile.favColor, UNPICKED_FAV_COLOR)}
          title={plural(counts.saves, 'save')}>
          <span className="visually-hidden">{plural(counts.saves, 'save')}</span>
          <span aria-hidden="true">{formatCount(counts.saves)}</span>
          <HeartIcon />
        </span>
      )}
      {counts.rsvps !== null && (
        <span className="count-bubble count-bubble--rsvps" style={iconColorVars('ticket', profile.favColor2, UNPICKED_FAV_COLOR2)}
          title={plural(counts.rsvps, 'RSVP')}>
          <span className="visually-hidden">{plural(counts.rsvps, 'RSVP')}</span>
          <span aria-hidden="true">{formatCount(counts.rsvps)}</span>
          <TicketIcon />
        </span>
      )}
    </span>
  )
}

export default CountBubbles
