// ==================================================
// AddMusicPage: the Add Music screen. A friendly welcome, then three big colored tiles
// (Show, Band, Venue), side by side on wide screens and stacked on phones. Each tile has a
// big "+ Add a new …" button for the most common action, with the other actions (photos,
// updating info, removal) as smaller links under it. A note at the bottom explains that
// the team reviews every request. Each action's form opens as a popup over this page.
// ==================================================

import { Link, Outlet } from 'react-router-dom'

// Each tile: its name, a one-line description, its color (`tone`), its icon, the main
// "add new" action, and the other actions.
// TO ADD AN OPTION: add a line to `more` (and a page + route for it in App.jsx).
// `hint` is the small line of text under the option's name.
const SECTIONS = [
  {
    label: 'Show',
    tone: 'red',
    description: 'Gigs, house shows, open mics',
    icon: 'ticket',
    add: { label: 'Add a new show', to: '/add-music/show' },
    more: [
      { label: 'Add / remove photos', hint: 'Add, replace or remove a show’s photos', to: '/add-music/show/photos' },
      { label: 'Update Info', hint: 'Change the bands, venue, date, price, details or photos', to: '/add-music/show/update' },
      { label: 'Request removal', hint: 'Ask the team to take a show off the site', to: '/add-music/show/remove' },
    ],
  },
  {
    label: 'Band',
    tone: 'orange',
    description: 'From local bands to touring bands',
    icon: 'mic',
    add: { label: 'Add a new band', to: '/add-music/band' },
    more: [
      { label: 'Add / remove photos', hint: 'Add, replace or remove a band’s photos', to: '/add-music/band/photos' },
      { label: 'Update Info', hint: 'Change the name, genre, city, details, photos or contacts', to: '/add-music/band/update' },
      { label: 'Request removal', hint: 'Ask the team to take a band off the site', to: '/add-music/band/remove' },
    ],
  },
  {
    label: 'Venue',
    tone: 'blue',
    description: 'Bars, basements and backyards',
    icon: 'pin',
    add: { label: 'Add a new venue', to: '/add-music/venue' },
    more: [
      { label: 'Add / remove photos', hint: 'Add, replace or remove a venue’s photos', to: '/add-music/venue/photos' },
      { label: 'Update Info', hint: 'Change the name, tags, city, details, photos or contacts', to: '/add-music/venue/update' },
      { label: 'Request removal', hint: 'Ask the team to take a venue off the site', to: '/add-music/venue/remove' },
    ],
  },
]

function AddMusicPage() {
  return (
    <div className="page add-music">
      {/* The welcome: what this page is for, and that real people read every request. */}
      <header className="add-music__intro">
        <h2>Help build Madison’s music scene</h2>
        <p>Know about a show, band or venue we’re missing? Spotted something out of date?</p>
        <p>Let us know! Our team reviews every request.</p>
      </header>

      <ul className="add-tiles">
        {SECTIONS.map(({ label, tone, description, icon, add, more }) => (
          <li key={label} className={`add-tile add-tile--${tone}`}>
            {/* The colored top: icon, name and description, with faint music notes. */}
            <div className="add-tile__top">
              <TileNotes />
              <TileIcon name={icon} />
              <h3 className="add-tile__name">{label}</h3>
              <p className="add-tile__desc">{description}</p>
            </div>
            <div className="add-tile__body">
              {/* The main action, as a big filled button. */}
              <Link to={add.to} className="add-tile__add">
                <span aria-hidden="true">+</span> {add.label}
              </Link>
              {/* The other actions, as smaller links: name in bold, a short hint below. */}
              <ul className="add-tile__more">
                {more.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="add-tile__link">
                      <span className="add-tile__link-label">{item.label}</span>
                      <span className="add-tile__link-hint">{item.hint}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>

      {/* What happens after you send something. */}
      <p className="add-music__note">
        Every request is reviewed by the Madison Music team before it goes live.
      </p>

      {/* When a form's address is open (like /add-music/band), its popup is drawn here. */}
      <Outlet />
    </div>
  )
}

// The big icon at the top of each tile: a ticket (shows), a microphone (bands) or a map pin (venues).
function TileIcon({ name }) {
  return (
    <svg className="add-tile__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {name === 'ticket' && (
        <>
          <path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5V14a2 2 0 0 0 0-4V7.5Z" />
          <path d="M14.5 6.5v11" strokeDasharray="1.6 1.8" />
        </>
      )}
      {name === 'mic' && (
        <>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
        </>
      )}
      {name === 'pin' && (
        <>
          <path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11Z" />
          <circle cx="12" cy="10" r="2.4" />
        </>
      )}
    </svg>
  )
}

// A faint cluster of music notes in the top-right corner of each tile.
function TileNotes() {
  return (
    <svg className="add-tile__notes" viewBox="0 0 120 70" aria-hidden="true" focusable="false">
      <g fill="currentColor">
        {/* An eighth note, a pair of beamed notes, and a quarter note, at different angles. */}
        <g transform="translate(22 46) rotate(-12) scale(1.5)">
          <ellipse cx="0" cy="0" rx="3.4" ry="2.4" transform="rotate(-20)" />
          <rect x="2.6" y="-15" width="1.1" height="15" />
          <path d="M3.7 -15 q1 4 5 6 q-2 -1 -5 -2 z" />
        </g>
        <g transform="translate(58 30) rotate(8) scale(1.7)">
          <ellipse cx="0" cy="0" rx="3.4" ry="2.4" transform="rotate(-20)" />
          <ellipse cx="11" cy="-3" rx="3.4" ry="2.4" transform="rotate(-20 11 -3)" />
          <rect x="2.6" y="-15" width="1.1" height="15" />
          <rect x="13.6" y="-18" width="1.1" height="15" />
          <path d="M2.6 -15 L14.7 -18 L14.7 -15.3 L2.6 -12.3 z" />
        </g>
        <g transform="translate(100 56) rotate(-18) scale(1.3)">
          <ellipse cx="0" cy="0" rx="3.4" ry="2.4" transform="rotate(-20)" />
          <rect x="2.6" y="-15" width="1.1" height="15" />
        </g>
      </g>
    </svg>
  )
}

export default AddMusicPage
