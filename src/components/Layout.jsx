import { useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Header from './Header'
import Sidebar from './Sidebar'
import Footer from './Footer'
import ToastHost from './Toast'
import { useData } from '../context/DataContext'
import { useTheme } from '../hooks/useTheme'

// Maps the start of a URL to the title shown in the header.
const TITLES = [
  ['/shows', 'Shows'],
  ['/bands', 'Bands'],
  ['/venues', 'Venues'],
  ['/profile', 'Profile'],
  ['/u', 'Profile'],
  ['/community', 'Community'],
  ['/add-music', 'Add Music'],
  ['/admin', 'Admin'],
  ['/my-requests', 'My Requests'],
  ['/login', 'Login'],
  ['/create-account', 'Create Account'],
]

// Picks the header title for a path. startsWith lets '/bands/b2' also count as "Bands".
// Anything not in the list (like the home page) gets "Madison Music".
function titleFor(path) {
  const match = TITLES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))
  return match ? match[1] : 'Madison Music'
}

// The shared frame around every page: skip link + header + sidebar overlay + footer.
// <Outlet /> is where React Router draws the page that matches the URL.
function Layout() {
  const { pathname } = useLocation() // the current path, like '/shows'
  const { profile } = useData()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const mainRef = useRef(null)
  const lastPath = useRef(pathname) // the page we were on, to spot real page changes
  const title = titleFor(pathname)

  // Dark mode and reduced motion, from Settings > Accessibility (see useTheme.js).
  useTheme(profile)

  // The browser tab's title names the page, so screen readers announce it and tabs are easy to tell apart.
  useEffect(() => {
    document.title = title === 'Madison Music' ? 'Madison Music' : `${title} | Madison Music`
  }, [title])

  // Every time the page changes: scroll back to the top, and move keyboard focus to the new
  // page's content. (Otherwise focus stays on the link that was clicked, which may be gone,
  // and screen reader users aren't told the page changed.) Not on the first page of a visit,
  // so the skip link is still the first thing Tab reaches.
  useEffect(() => {
    window.scrollTo(0, 0)
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  // The skip link. The site keeps the page in the # part of the address (HashRouter), so a
  // normal href="#main" would count as a different page; instead it moves focus by hand.
  const skipToMain = (e) => {
    e.preventDefault()
    mainRef.current?.focus()
  }

  return (
    <div className="app">
      <a href="#main" className="skip-link" onClick={skipToMain}>Skip to main content</a>
      <Sidebar open={menuOpen} onClose={closeMenu} />
      <Header title={title} menuOpen={menuOpen} onMenuClick={() => setMenuOpen(true)} />
      {/* tabIndex={-1} lets the skip link and page changes focus <main> without adding a Tab stop. */}
      <main id="main" className="main" ref={mainRef} tabIndex={-1}><Outlet /></main>
      <Footer />
      {/* Short pop-up messages like "♥ Saved to My Music" (see utils/toast.js). */}
      <ToastHost />
    </div>
  )
}

export default Layout
