import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import Sidebar from './Sidebar'
import Footer from './Footer'
import ToastHost from './Toast'

// Maps the start of a URL to the title shown in the header.
const TITLES = [
  ['/shows', 'Shows'],
  ['/bands', 'Bands'],
  ['/venues', 'Venues'],
  ['/my-music', 'My Music'],
  ['/profile', 'Profile'],
  ['/add-music', 'Add Music'],
   ['/admin', 'Admin'],
]

// Picks the header title for a path. startsWith lets '/bands/b2' also count as "Bands".
// Anything not in the list (like the home page) gets "Madison Music".
function titleFor(path) {
  const match = TITLES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))
  return match ? match[1] : 'Madison Music'
}

// The shared frame around every page: header + sidebar overlay + footer.
// <Outlet /> is where React Router draws the page that matches the URL.
function Layout() {
  const { pathname } = useLocation() // the current path, like '/shows'
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  // Every time the page changes, scroll back to the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="app">
      <Sidebar open={menuOpen} onClose={closeMenu} />
      <Header title={titleFor(pathname)} onMenuClick={() => setMenuOpen(true)} />
      <main className="main"><Outlet /></main>
      <Footer />
      {/* Short pop-up messages like "♥ Saved to My Music" (see utils/toast.js). */}
      <ToastHost />
    </div>
  )
}

export default Layout
