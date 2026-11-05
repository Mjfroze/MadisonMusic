import { useCallback, useEffect, useState } from 'react'
import Header from './Header'
import Sidebar from './Sidebar'
import Footer from './Footer'

// Maps the start of a URL to the title shown in the header.
const TITLES = [
  ['/shows', 'Shows'],
  ['/bands', 'Bands'],
  ['/venues', 'Venues'],
  ['/my-music', 'My Music'],
  ['/profile', 'My Profile'],
  ['/add-music', 'Add Music'],
]

// Picks the header title for a path. startsWith lets '/bands/b2' also count as "Bands".
// Anything not in the list (like the home page) gets "Madison Music".
function titleFor(path) {
  const match = TITLES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))
  return match ? match[1] : 'Madison Music'
}

// The shared frame around every page: header + sidebar overlay + footer.
// Props: `path` is the current URL, `children` is the page to draw in the middle.
function Layout({ path, children }) {
  // Is the sidebar menu open? (starts closed)
  const [menuOpen, setMenuOpen] = useState(false)
  // useCallback keeps this the same function between redraws (the sidebar's Escape-key code needs that).
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  // Every time the page (path) changes, scroll back to the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])

  return (
    <div className="app">
      <Sidebar open={menuOpen} onClose={closeMenu} />
      <Header title={titleFor(path)} onMenuClick={() => setMenuOpen(true)} />
      <main className="main">{children}</main>
      <Footer />
    </div>
  )
}

export default Layout