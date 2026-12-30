import { useData } from '../context/DataContext'
import { showToast } from '../utils/toast'
import { UNPICKED_FAV_COLOR, iconColorVars } from '../utils/colors'
import { HeartIcon } from './Icons'

// A heart button that adds an item to (or removes it from) My Music.
// Filled heart = saved. Favorites are saved to the account (see DataProvider).
// The heart is the user's favorite color, or red until they pick one.
// Only logged-in accounts can save: for logged-out visitors the heart isn't shown at all.
// Tapping it also shows a short message at the bottom of the screen ("♥ Saved to My Music"
// or "Removed from My Music"), so people learn what the heart does.
// Props: `kind` ('show', 'band' or 'venue'), `id`, `name` (for screen readers),
// `withLabel` (also show the words "Saved" / "Save"), `className`.
function FavoriteButton({ kind, id, name, withLabel = false, className = '' }) {
  const { isFavorite, toggleFavorite, user, profile } = useData()
  const saved = isFavorite(kind, id)
  if (!user) return null

  const handleClick = () => {
    toggleFavorite(kind, id)
    if (saved) showToast('Removed from My Music')
    else showToast('Saved to My Music', 'saved')
  }

  return (
    <button
      type="button"
      className={`fav-button ${saved ? 'fav-button--on' : ''} ${className}`}
      style={iconColorVars('heart', profile.favColor, UNPICKED_FAV_COLOR)}
      // aria-pressed tells screen readers this is an on/off button and whether it is on
      // ("Save X to My Music, toggle button, pressed"). The label stays the same either way:
      // changing it as well would make "pressed" mean the opposite.
      aria-pressed={saved}
      aria-label={`Save ${name} to My Music`}
      title={saved ? 'Saved to My Music' : 'Save to My Music'}
      onClick={handleClick}
    >
      <HeartIcon />
      {withLabel && <span>{saved ? 'Saved' : 'Save'}</span>}
    </button>
  )
}

export default FavoriteButton
