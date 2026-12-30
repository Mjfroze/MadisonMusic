import { useData } from '../context/DataContext'
import { showToast } from '../utils/toast'
import { UNPICKED_FAV_COLOR2, iconColorVars } from '../utils/colors'
import { TicketIcon } from './Icons'

// The RSVP button for a show: a ticket that fills in once you've RSVP'd. Works like the heart
// (FavoriteButton) and sits beside it, but in the user's SECOND favorite color (orange until
// they pick one).
// RSVPing puts the show in My Music (with the ticket showing next to its heart) and adds one
// to the show's RSVP count. It does NOT heart/save the show: the two are separate.
// Only logged-in accounts can RSVP: for logged-out visitors the button isn't shown at all.
// Props: `id` (the show's id), `name` (for screen readers), `withLabel` (also show the words
// "RSVP'd" / "RSVP"), `className`.
function RsvpButton({ id, name, withLabel = false, className = '' }) {
  const { isFavorite, toggleFavorite, user, profile } = useData()
  const going = isFavorite('rsvp', id)
  if (!user) return null

  const handleClick = () => {
    toggleFavorite('rsvp', id)
    if (going) showToast('RSVP removed')
    else showToast('RSVP’d! It’s in My Music', 'saved')
  }

  return (
    <button
      type="button"
      className={`fav-button rsvp-button ${going ? 'fav-button--on' : ''} ${className}`}
      style={iconColorVars('ticket', profile.favColor2, UNPICKED_FAV_COLOR2)}
      aria-pressed={going}
      aria-label={`RSVP to ${name}`}
      title={going ? 'You RSVP’d' : 'RSVP'}
      onClick={handleClick}
    >
      <TicketIcon />
      {withLabel && <span>{going ? 'RSVP’d' : 'RSVP'}</span>}
    </button>
  )
}

export default RsvpButton
