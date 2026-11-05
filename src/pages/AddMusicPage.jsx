// ---------------------------------------------------------------------------
// AddMusicPage: the Add Music screen. It is just a menu of three big links, each leading to
// a form (Add Show, Add Band, Add Venue). Reached from the sidebar's "Add Music" link.
// ---------------------------------------------------------------------------

import { Link } from '../router/Link'

// The links to show. `label` is the text, `to` is the page it opens.
// To add another kind of thing to add, add a line here (and a page + route for it).
const LINKS = [
  { label: 'Add Show', to: '/add-music/show' },
  { label: 'Add Band', to: '/add-music/band' },
  { label: 'Add Venue', to: '/add-music/venue' },
]

function AddMusicPage() {
  return (
    <div className="page">
      <ul className="add-links">
        {/* One row per entry in LINKS. ({ label, to }) unpacks each entry into two variables. */}
        {LINKS.map(({ label, to }) => (
          <li key={to}>
            <Link to={to} className="add-link">
              <span className="add-link__label">{label}</span>
              {/* The dotted line and the arrow circle are drawn by CSS. aria-hidden hides these purely
                  decorative parts from screen readers. */}
              <span className="add-link__line" aria-hidden="true" />
              <span className="add-link__arrow" aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default AddMusicPage