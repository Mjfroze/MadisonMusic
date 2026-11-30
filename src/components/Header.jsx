import { Link } from 'react-router-dom'
import MMLogo from './MMLogo'

// The bar at the top of every page.
// Props: `title` is the page name, `menuOpen` says whether the sidebar is open, and
// `onMenuClick` is called when the hamburger button is pressed.
function Header({ title, menuOpen = false, onMenuClick }) {
  return (
    <header className="header">
      {/* The "hamburger" menu button. The three <span>s are drawn as three lines by the CSS.
          aria-expanded tells screen readers whether the menu it controls is open. */}
      <button type="button" className="header__menu" onClick={onMenuClick} aria-label="Open navigation menu"
        aria-expanded={menuOpen} aria-controls="site-menu">
        <span /><span /><span />
      </button>
      <h1 className="header__title">{title}</h1>
      {/* The placeholder "MM" logo (white box, black outline, dark red music-note MM). It links to the home page. */}
      <Link to="/" className="mm-logo header__logo" aria-label="Madison Music home"><MMLogo /></Link>
    </header>
  )
}

export default Header
