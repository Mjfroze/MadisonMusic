import { Link } from 'react-router-dom'
import MMLogo from './MMLogo'
import { useData } from '../context/DataContext'

// The bar at the top of every page.
// Props: `title` is the page name, `menuOpen` says whether the sidebar is open, and
// `onMenuClick` is called when the hamburger button is pressed.
function Header({ title, menuOpen = false, onMenuClick }) {
  const { user, profile } = useData()
  return (
    <header className="header">
      {/* The "hamburger" menu button. The three <span>s are drawn as three lines by the CSS.
          aria-expanded tells screen readers whether the menu it controls is open. */}
      <button type="button" className="header__menu" onClick={onMenuClick} aria-label="Open navigation menu"
        aria-expanded={menuOpen} aria-controls="site-menu">
        <span /><span /><span />
      </button>
      <h1 className="header__title">{title}</h1>
      <div className="header__right">
        {/* Logged in: their round profile picture (or a gray person), linking to the Profile page. */}
        {user && (
          <Link to="/profile" className="header__avatar" aria-label="Your profile">
            {profile.photo ? <img src={profile.photo} alt="" /> : (
              // The person (head + shoulders) spans y 4.8-21, so the view is shifted down by
              // 0.9 to put it in the middle of the circle.
              <svg viewBox="0 0.9 24 24" aria-hidden="true">
                <circle cx="12" cy="9" r="4.2" />
                <path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5Z" />
              </svg>
            )}
          </Link>
        )}
        {/* The placeholder "MM" logo (white box, black outline, dark red music-note MM). It links to the home page. */}
        <Link to="/" className="mm-logo header__logo" aria-label="Madison Music home"><MMLogo /></Link>
      </div>
    </header>
  )
}

export default Header
