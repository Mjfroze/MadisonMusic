import { useData } from '../context/DataContext'
import { showToast } from '../utils/toast'
import { isDark, mixColors, shadesFor } from '../utils/colors'

// The light gray every profile starts with, before a favorite color is picked.
const UNPICKED_COLOR = '#d4d4d4'

// The heart's colors, from the user's favorite color (a pattern counts as its main color):
//   light theme - the color itself, or a darker shade of a light color (so it shows on white);
//   dark theme  - the color itself, or a lighter shade of a dark color (so it shows on dark).
// Before a favorite color is picked, the hearts stay the site's red.
function heartColors(favColor) {
  if (!favColor || favColor === UNPICKED_COLOR) return {}
  const { border } = shadesFor(favColor) // light colors darkened, dark colors as they are
  const onDark = isDark(favColor) ? mixColors(border, '#ffffff', 0.45) : favColor
  return { '--heart': border, '--heart-on-dark': onDark }
}

// A heart button that adds an item to (or removes it from) My Music.
// Filled red heart = saved. Favorites are saved to the account (see DataProvider).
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
      style={heartColors(profile.favColor)}
      // aria-pressed tells screen readers this is an on/off button and whether it is on
      // ("Save X to My Music, toggle button, pressed"). The label stays the same either way:
      // changing it as well would make "pressed" mean the opposite.
      aria-pressed={saved}
      aria-label={`Save ${name} to My Music`}
      title={saved ? 'Saved to My Music' : 'Save to My Music'}
      onClick={handleClick}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.4 3 4.5 6.7 4.5c2.2 0 3.7 1.2 5.3 3 1.6-1.8 3.1-3 5.3-3 3.7 0 5.8 3.9 4.3 7.2C19.5 16.4 12 21 12 21Z" />
      </svg>
      {withLabel && <span>{saved ? 'Saved' : 'Save'}</span>}
    </button>
  )
}

export default FavoriteButton
