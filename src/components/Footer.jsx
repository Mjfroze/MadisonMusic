import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import ContactModal from './ContactModal'
import HelpModal from './HelpModal'
import { useData } from '../context/DataContext'
import MMLogo from './MMLogo'

// The dark red bar at the bottom of every page (matching the header), with a plain white
// music-note "MM" in the middle linking home.
// "?" opens the Help popup (HelpModal.jsx), which explains the page that's open.
// "Contact" opens the Contact popup (ContactModal.jsx) with the team's emails.
// "Login/Register" opens the Login page (LoginPage.jsx). Once logged in, it says
// "Logged in as <username>" with a Log out button. (Admins reach the Admin page from the sidebar.)
function Footer() {
  const { user, authChecking, signOut, profile } = useData()
  const { pathname } = useLocation()
  // Which footer popup is open: 'help', 'contact', or null for none.
  const [popup, setPopup] = useState(null)
  const close = () => setPopup(null)

  return (
    <footer className="footer">
      <div className="footer__left">
        <button type="button" className="footer__help" aria-label="Help"
          onClick={() => setPopup('help')}>?</button>
        <button type="button" className="footer__contact" onClick={() => setPopup('contact')}>
          Contact
        </button>
      </div>
      <Link to="/" className="footer__logo" aria-label="Madison Music home"><MMLogo /></Link>
      <div className="footer__account">
        {/* Nothing until we know whether someone's logged in, so the wrong button doesn't flash. */}
        {authChecking && !user ? null : user ? (
          <>
            <span className="footer__who">Logged in as <strong>{profile.username || user.email}</strong></span>
            <button type="button" className="footer__team footer__logout" onClick={signOut}>Log out</button>
          </>
        ) : (
          // `from`: after logging in, come back to this page (unless it's the login page itself).
          <Link to="/login" className="footer__team"
            state={pathname === '/login' || pathname === '/create-account' ? undefined : { from: pathname }}>
            Login/Register
          </Link>
        )}
      </div>
      {popup === 'help' && <HelpModal onClose={close} onContact={() => setPopup('contact')} />}
      {popup === 'contact' && <ContactModal onClose={close} />}
    </footer>
  )
}

export default Footer
