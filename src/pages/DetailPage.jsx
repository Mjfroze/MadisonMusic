// ==================================================
// DetailPage: a PLACEHOLDER page for ONE band or ONE venue. Build out its real design later.
// It is used for both: App.jsx draws it for "/bands/:id" with kind="band", and for
// "/venues/:id" with kind="venue". (Shows have their own page: ShowDetailPage.jsx.)
//
// Props (inputs):
//   kind - the text 'band' or 'venue'
//   id   - which item to show. It comes from the URL: "/bands/b2" gives id "b2".
// ==================================================

import { useParams } from 'react-router-dom'
import BackLink from '../components/BackLink'
import ImageBox from '../components/ImageBox'
import { useData } from '../context/DataContext'

function DetailPage({ kind }) {
  const { id } = useParams()
  const { bands, venues } = useData()

  // true when we're showing a band, false for a venue.
  const isBand = kind === 'band'

  // Pick the right list (bands or venues), then find the item whose id matches the URL.
  // .find(...) returns the first match, or undefined if nothing matches.
  const item = (isBand ? bands : venues).find((x) => x.id === id)

  // Where the Back link goes if we don't know which page you came from.
  const fallbackTo = isBand ? '/bands' : '/venues'
  const fallbackLabel = `all ${kind}s`

  // If nothing matched (for example someone typed a wrong URL), show a friendly message
  // instead of crashing, and return early so the code below doesn't run.
  if (!item) {
    return (
      <div className="page">
        <p className="empty-note">We couldn’t find that {kind}.</p>
        <p className="empty-note"><BackLink fallbackTo={fallbackTo} fallbackLabel={fallbackLabel} /></p>
      </div>
    )
  }

  return (
    <div className="page detail">
      <ImageBox src={item.image} alt={item.name} className="detail__image" />
      <div className="detail__text">
        <h2>{item.name}</h2>
        {/* Bands have a genre; venues have tags. Show whichever applies. */}
        <p>{isBand ? item.genre : item.tags.join(', ')}</p>
        <p>{item.description}</p>
        {/* `a && b` shows b only if a is truthy. So this line appears only when a contact handle
            was entered (the `?.` avoids an error if there is no contact object at all). */}
        {item.contact?.handle && <p>{item.contact.type}: {item.contact.handle}</p>}
        {/* Goes back to whichever page you came from (see BackLink.jsx). */}
        <p><BackLink fallbackTo={fallbackTo} fallbackLabel={fallbackLabel} /></p>
      </div>
    </div>
  )
}

export default DetailPage
