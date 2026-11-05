const NAV_ITEMS = ['Shows', 'Bands', 'Venues', 'My Music', 'Add Music', 'My Profile']

function Sidebar({ open, onClose }) {
  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} />}
      <nav className={`sidebar ${open ? 'sidebar--open' : ''}`} aria-label="Main navigation" aria-hidden={!open}>
        <ul>
          {NAV_ITEMS.map((item) => (
            <li key={item}>
              {/* Placeholder links - swap for <Link> from react-router later */}
              <a href="#" onClick={(e) => { e.preventDefault(); onClose() }} tabIndex={open ? 0 : -1}>
                {item}
              </a>
            </li>
          ))}
        </ul>
        <div className="sidebar__mascot" aria-hidden="true">W</div>
      </nav>
    </>
  )
}

export default Sidebar