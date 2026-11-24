// ==================================================
// AddMusicPage: the Add Music screen. Three dropdown sections (Show, Band, Venue).
// Clicking a section opens its list of options; clicking it again closes it.
// Only one section is open at a time.
// ==================================================

import { useState } from 'react'
import { Link } from 'react-router-dom'

// Each section has a label and the options inside it.
// TO ADD AN OPTION: add a line to `items` (and a page + route for it in App.jsx).
// `hint` is the small line of text under the option's name.
const SECTIONS = [
  {
    label: 'Show',
    items: [
      { label: 'New show', hint: 'Request a show that isn’t listed yet', to: '/add-music/show' },
      { label: 'Add / remove photos', hint: 'Add, replace or remove a show’s photos', to: '/add-music/show/photos' },
      { label: 'Update show info', hint: 'Fix the description or ticket price', to: '/add-music/show/update' },
      { label: 'Request removal', hint: 'Ask the team to take a show off the site', to: '/add-music/show/remove' },
    ],
  },
  {
    label: 'Band',
    items: [
      { label: 'New band', hint: 'Request a band that isn’t listed yet', to: '/add-music/band' },
      { label: 'Add / remove photos', hint: 'Add, replace or remove a band’s photos', to: '/add-music/band/photos' },
      { label: 'Update info/contacts', hint: 'Fix the description or contact', to: '/add-music/band/update' },
      { label: 'Request removal', hint: 'Ask the team to take a band off the site', to: '/add-music/band/remove' },
    ],
  },
  {
    label: 'Venue',
    items: [
      { label: 'New venue', hint: 'Request a venue that isn’t listed yet', to: '/add-music/venue' },
      { label: 'Add / remove photos', hint: 'Add, replace or remove a venue’s photos', to: '/add-music/venue/photos' },
      { label: 'Update info/contacts', hint: 'Fix the description or contact', to: '/add-music/venue/update' },
      { label: 'Request removal', hint: 'Ask the team to take a venue off the site', to: '/add-music/venue/remove' },
    ],
  },
]

function AddMusicPage() {
  // Which section is open ('Show', 'Band' or 'Venue'), or null when all are closed.
  const [openSection, setOpenSection] = useState(null)

  // Clicking the open section closes it; clicking a closed one opens it (closing the others).
  const toggle = (label) => setOpenSection((current) => (current === label ? null : label))

  return (
    <div className="page">
      <ul className="add-links">
        {SECTIONS.map(({ label, items }) => {
          const isOpen = openSection === label
          return (
            <li key={label}>
              {/* aria-expanded tells screen readers whether the section is open.
                  The CSS also uses it to turn the arrow downward. */}
              <button
                type="button"
                className="add-link"
                aria-expanded={isOpen}
                onClick={() => toggle(label)}
              >
                <span className="add-link__label">{label}</span>
                <span className="add-link__line" aria-hidden="true" />
                <span className="add-link__arrow" aria-hidden="true">→</span>
              </button>

              {/* Conditional rendering: the options only exist while the section is open. */}
              {isOpen && (
                <ul className="add-submenu">
                  {items.map((item) => (
                    <li key={item.to}>
                      {/* Each option is a button-style card: the action in bold, a short hint below. */}
                      <Link to={item.to} className="add-submenu__link">
                        <span className="add-submenu__label">{item.label}</span>
                        <span className="add-submenu__hint">{item.hint}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default AddMusicPage
