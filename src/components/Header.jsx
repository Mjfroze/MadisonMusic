function Header({ title, onMenuClick }) {
  return (
    <header className="header">
      <button type="button" className="header__menu" onClick={onMenuClick} aria-label="Open navigation menu">
        <span /><span /><span />
      </button>
      <h1 className="header__title">{title}</h1>
      <div className="header__logo" aria-hidden="true">W</div>
    </header>
  )
}

export default Header