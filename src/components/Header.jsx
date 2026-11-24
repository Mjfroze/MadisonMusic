import { Link } from 'react-router-dom'

// The bar at the top of every page.
// Props: `title` is the page name, `onMenuClick` is called when the hamburger button is pressed.
function Header({ title, onMenuClick }) {
  return (
    <header className="header">
      {/* The "hamburger" menu button. The three <span>s are drawn as three lines by the CSS. */}
      <button type="button" className="header__menu" onClick={onMenuClick} aria-label="Open navigation menu">
        <span /><span /><span />
      </button>
      <h1 className="header__title">{title}</h1>
      {/* The red "W" logo (a placeholder). It links to the home page. */}
      <Link to="/" className="header__logo" aria-label="Madison Music home">W</Link>
    </header>
  )
}

export default Header
