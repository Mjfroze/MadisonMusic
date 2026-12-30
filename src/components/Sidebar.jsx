import { useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { useOverlay } from '../hooks/useOverlay'
import { useAdmin } from '../hooks/useAdmin'
import { useData } from '../context/DataContext'
import MMLogo from './MMLogo'

// The links shown in the menu: `label` is the text, `to` is the page it goes to.
// TO ADD A MENU ITEM: add a line here.
const NAV_ITEMS = [
  { label: 'Home', to: '/' }, // the same page the "MM" logo in the header goes to
  { label: 'Shows', to: '/shows' },
  { label: 'Bands', to: '/bands' },
  { label: 'Venues', to: '/venues' },
  { label: 'Community', to: '/community' },
  { label: 'Add Music', to: '/add-music' },
  { label: 'Profile', to: '/profile' },
]

// The red slide-out menu that overlays whatever page is showing.
// A dark backdrop dims the page underneath. Clicking the backdrop, pressing Escape,
// or choosing a link closes the menu.
// Props: `open` (true/false) and `onClose` (function that closes the menu).
function Sidebar({ open, onClose }) {
  // Adds the Escape-key handling, stops the page behind from scrolling, moves keyboard focus
  // into the menu while it's open, and back to the menu button when it closes.
  const navRef = useRef(null)
  useOverlay(open, onClose, navRef)
  const { isAdmin } = useAdmin()
  const { ownedBandIds, ownedVenueIds } = useData()
  // Band / venue owners get My Requests; admins get the Admin page.
  const isOwner = ownedBandIds.length > 0 || ownedVenueIds.length > 0
  const navItems = [
    ...NAV_ITEMS,
    ...(isOwner ? [{ label: 'My Requests', to: '/my-requests' }] : []),
    ...(isAdmin ? [{ label: 'Admin', to: '/admin' }] : []),
  ]

  return (
    <>
      {/* The dark backdrop. The CSS class changes with `open`, and the CSS does the fading. */}
      <div
        className={`sidebar-backdrop ${open ? 'sidebar-backdrop--visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      {/* The menu panel. The 'sidebar--open' class slides it in from the left. */}
      {/* aria-hidden + tabIndex={-1} (below) keep screen readers and the Tab key out of the menu while it's closed. */}
      <nav
        ref={navRef}
        id="site-menu"
        className={`sidebar ${open ? 'sidebar--open' : ''}`}
        aria-label="Main navigation"
        aria-hidden={!open}
      >
        <button type="button" className="sidebar__close" onClick={onClose} tabIndex={open ? 0 : -1} aria-label="Close menu">
          ×
        </button>
        {/* The placeholder "MM" logo in a big circle at the top (same colors as the header's). */}
        <div className="mm-logo sidebar__logo" aria-hidden="true"><MMLogo /></div>
        <ul>
          {/* One link per item in NAV_ITEMS. `key` helps React track list items. */}
          {navItems.map(({ label, to }) => (
            <li key={to}>
              {/* `end` makes Home count as the current page only on the home page itself,
                  not on every page (every address starts with "/"). */}
              <NavLink to={to} end={to === '/'} onClick={onClose} tabIndex={open ? 0 : -1}>
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}

export default Sidebar
