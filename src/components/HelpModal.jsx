import { useId, useRef } from 'react'
import { matchPath, useLocation, useSearchParams } from 'react-router-dom'
import { useData } from '../context/DataContext'
import { useOverlay } from '../hooks/useOverlay'
import { bandNamesOf } from '../utils/shows'

// The Help popup, opened from the "?" button in the footer. It explains the page that's open
// right now (worked out from the URL), then how to get around the site. It looks and closes
// like the Contact popup: the red X, a click outside, or Escape.
// Props: `onClose` closes it; `onContact` swaps it for the Contact popup.
function HelpModal({ onClose, onContact }) {
  const titleId = useId()
  const dialogRef = useRef(null)
  useOverlay(true, onClose, dialogRef)
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const data = useData()
  const isHome = pathname === '/'

  return (
    <div className="modal-backdrop modal-backdrop--center"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} className="contact-modal help-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <button type="button" className="contact-modal__close" aria-label="Close" onClick={onClose}>
          {/* Drawn (not the "×" character) so it sits exactly in the middle of its circle. */}
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>

        <h2 id={titleId} className="help-modal__title">Help</h2>
        <p className="help-modal__page">{describePage(pathname, searchParams, data)}</p>
        <p className="help-modal__nav">
          {!isHome && 'To go back to the home page, click the MM logo in the top right corner. '}
          To see other pages, use the three lines in the top left corner to open the sidebar.
          If you have any questions or complaints, please use the{' '}
          <button type="button" className="contact-modal__email" onClick={onContact}>Contact</button>
          {' '}button at the bottom of the page.
        </p>
      </div>
    </div>
  )
}

// The paragraph about the current page. `data` is everything from useData().
function describePage(pathname, searchParams, { shows, bands, venues }) {
  const showTitle = (show) => `${bandNamesOf(show, bands)} @ ${show.venue}`
  // matchPath('/bands/:id', '/bands/b2') gives { params: { id: 'b2' } }, or null if it doesn't fit.
  const idFrom = (pattern) => matchPath(pattern, pathname)?.params.id
  // On the Shows / Bands / Venues screens the picked item is in the URL as ?id=...
  const picked = (list, nameOf) => {
    const item = list.find((x) => x.id === searchParams.get('id'))
    return item ? ` Right now you're looking at ${nameOf(item)}.` : ''
  }

  // ----- One show, band or venue -----
  const showId = idFrom('/shows/:id')
  if (showId) {
    const show = shows.find((s) => s.id === showId)
    if (!show) return 'This page is for a show that couldn’t be found. It may have been removed.'
    return `This is a page showing the details of ${showTitle(show)}: its date, price, bands and `
      + 'venue. Tap the heart to save it to My Music, click a band or the venue to see their '
      + 'pages, or use the links to add photos or request its removal.'
  }
  const bandId = idFrom('/bands/:id')
  if (bandId) {
    const band = bands.find((b) => b.id === bandId)
    if (!band) return 'This page is for a band that couldn’t be found. It may have been removed.'
    return `This is a page showing ${band.name}’s details: their photos, genre and `
      + 'description. Tap the heart to save them to My Music and spotlight them on the home page.'
  }
  const venueId = idFrom('/venues/:id')
  if (venueId) {
    const venue = venues.find((v) => v.id === venueId)
    if (!venue) return 'This page is for a venue that couldn’t be found. It may have been removed.'
    return `This is a page showing ${venue.name}’s details: its photos, tags and `
      + 'description. Tap the heart to save it to My Music.'
  }

  // ----- The Add Music forms -----
  const form = matchPath('/add-music/:kind/:action?', pathname)?.params
  if (form && ['show', 'band', 'venue'].includes(form.kind)) {
    const { kind, action } = form
    const end = ' When you submit it, the request goes to the Madison Music team, and the change '
      + 'appears on the site once they approve it.'
    if (action === 'update') return `This is the form for requesting changes to a ${kind}’s info. Pick the ${kind}, fill in only what should change.${end}`
    if (action === 'photos') return `This is the form for adding or changing a ${kind}’s photos. Pick the ${kind}, then add, replace, remove or reorder its photos (the first one is the cover).${end}`
    if (action === 'remove') return `This is the form for asking the team to remove a ${kind} from the site. Pick the ${kind} and say why.${end}`
    if (!action) return `This is the form for adding a new ${kind} to Madison Music. Fill in the details and add photos if you have them.${end}`
  }

  // ----- Someone else's profile -----
  if (pathname.startsWith('/u/')) {
    return 'This is someone else’s profile. You see what they’ve chosen to share: their photo, bio, '
      + 'Big Two, and (unless they keep them private) the bands and venues they run and their music. '
      + 'Click + Follow under their Following and Followers counts to follow them.'
  }

  // ----- Everything else -----
  switch (pathname) {
    case '/':
      return 'This is the Madison Music home page. Today shows what’s on today, Upcoming Shows '
        + 'lists the next shows around town, and Spotlighted Bands lists bands you’ve saved with '
        + 'their next show. Tap the ♡ on any card to save it to My Music. On the calendar, red '
        + 'days have shows and orange days have a show you’ve saved (or one by a saved band or at '
        + 'a saved venue); the number shows how many. Click a highlighted day to see its shows.'
    case '/shows':
      return 'This page lists every show. Use the Upcoming, Past and All tabs to switch lists, the '
        + 'search box to find a show, and the + button to add a new one. Pick a show on the left '
        + `to see its photos and details on the right.${picked(shows, showTitle)}`
    case '/bands':
      return 'This page lists every band. Use the search box to find a band and the + button to add '
        + 'a new one. Pick a band on the left to see its photos, genre and next show on the right.'
        + picked(bands, (b) => b.name)
    case '/venues':
      return 'This page lists every venue. Use the search box to find a venue and the + button to '
        + 'add a new one. Pick a venue on the left to see its photos and next show on the right.'
        + picked(venues, (v) => v.name)
    case '/profile':
      return 'This is your profile: your photo, username, bio, the band you’re in, the venue you '
        + 'run, and your Big Two favorites. Click Edit in the top right corner to change them. '
        + 'To add your band or venue, click its + card: the team checks the contact you give, then '
        + 'you can edit it and its shows yourself. At the bottom, My Music shows every show, band '
        + 'and venue you’ve saved by tapping its heart. Your profile is saved to your account, so '
        + 'log in or create an account to see it. Click Following or Followers to see those '
        + 'accounts; your Following list lets you unfollow.'
    case '/community':
      return 'This is Community. Type in the search box to find people, bands, venues and shows; '
        + 'suggestions appear as you type (part of a name is enough, like “club” for Bug Club). '
        + 'Pick one to open its page. Your feed of posts and reviews is coming soon.'
    case '/add-music':
      return 'This is Add Music, where you can help keep Madison Music up to date. Open Show, Band '
        + 'or Venue to request something new, update info, add photos, or ask for a removal. The '
        + 'team reviews every request before it appears on the site.'
    case '/login':
      return 'This is the Login page. Log in with your email and password to see your profile and '
        + 'keep your My Music saves in your account. New here? Use Create an account.'
    case '/create-account':
      return 'This is the Create Account page. Enter your email and a password (at least 7 characters, '
        + 'with an uppercase letter, a lowercase letter, a number and a symbol) to make an account.'
    case '/admin':
      return 'This is the Admin page for the Madison Music team. Pending lists the requests people '
        + 'send from Add Music and the Profile page (gray Account cards are people asking to run a '
        + 'band or venue). History shows what was approved or denied, and the Band and Venue request '
        + 'history tabs show the changes bands and venues made themselves.'
    case '/my-requests':
      return 'This is My Requests, for accounts that run a band or venue. Pending lists requests '
        + 'other people made about your band, venue or its shows, for you to approve or deny. '
        + 'History shows what happened to them, and lets you undo a band’s removal from a show.'
    default:
      return 'This page doesn’t exist. The link may be mistyped or out of date.'
  }
}

export default HelpModal
