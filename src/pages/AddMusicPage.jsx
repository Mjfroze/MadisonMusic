// ==================================================
// AddMusicPage: the Add Music screen. Three dropdown sections (Show, Band, Venue).
// Clicking a section opens its list of options; clicking it again closes it.
// Only one section is open at a time.
// ==================================================

import { useState } from 'react'
import { Link } from 'react-router-dom'

// Each section has a label and the options inside it.
// TO ADD AN OPTION: add a line to `items` (and a page + route for it in App.jsx).
const SECTIONS = [
  {
    label: 'Show',
    items: [
      { label: 'New show', to: '/add-music/show' },
      { label: 'Add photos', to: '/add-music/show/photos' },
      { label: 'Update show info', to: '/add-music/show/update' },
    ],
  },
  {
    label: 'Band',
    items: [
      { label: 'New band', to: '/add-music/band' },
      { label: 'Add photos', to: '/add-music/band/photos' },
      { label: 'Update info/contacts', to: '/add-music/band/update' },
    ],
  },
  {
    label: 'Venue',
    items: [
      { label: 'New venue', to: '/add-music/venue' },
      { label: 'Add photos', to: '/add-music/venue/photos' },
      { label: 'Update info/contacts', to: '/add-music/venue/update' },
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
                      <Link to={item.to} className="add-submenu__link">{item.label}</Link>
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
