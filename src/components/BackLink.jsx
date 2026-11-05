// ---------------------------------------------------------------------------
// BackLink: the "<- Back to ..." link at the bottom of the band, venue and show pages.
//
// It takes the person to the page they were on BEFORE this one, and its text says which
// page that is: "Back to Home", "Back to My Music", "Back to Yolk", and so on.
// If there is no previous page (they opened this page directly, for example from a
// bookmark), it uses a default instead: "Back to all bands", "Back to all shows", etc.
//
// Props:
//   fallbackTo    - where to go when there is no previous page, e.g. '/bands'
//   fallbackLabel - the text for that case, e.g. 'all bands'
// ---------------------------------------------------------------------------

import { usePath, getBackTarget, goBack } from '../router/hashRouter'
import { useData } from '../context/DataContext'
import { labelForPath } from '../utils/pageLabels'

function BackLink({ fallbackTo, fallbackLabel }) {
  // The lists are needed to name the previous page (for example the band's name).
  const { bands, venues, shows } = useData()

  // We don't use the value, but calling usePath() makes this link redraw whenever the
  // page changes, so the label can never be out of date.
  usePath()

  // The previous page's path, or null if there isn't one.
  const previous = getBackTarget()

  // Pick where the link points and what it says.
  //   `a ?? b` means "use a, but if a is null, use b".
  const target = previous ?? fallbackTo
  const label = previous ? labelForPath(previous, { bands, venues, shows }) : fallbackLabel

  const handleClick = (e) => {
    // With a previous page, stop the browser's normal link behaviour and use goBack(),
    // which steps back through our history instead of adding a new entry to it.
    // Without one, do nothing special: the link goes to the fallback page as usual.
    if (previous) {
      e.preventDefault()
      goBack()
    }
  }

  return (
    <a href={`#${target}`} className="back-link" onClick={handleClick}>
      ← Back to {label}
    </a>
  )
}

export default BackLink