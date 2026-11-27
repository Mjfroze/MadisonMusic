import { useState } from 'react'
import { Link } from 'react-router-dom'
import ContactModal from './ContactModal'
import HelpModal from './HelpModal'
import { useAdmin } from '../hooks/useAdmin'

// The gray bar at the bottom of every page.
// "?" opens the Help popup (HelpModal.jsx), which explains the page that's open.
// "Contact" opens the Contact popup (ContactModal.jsx) with the team's emails.
// "Team login" opens the Admin page, which asks for a login first.
function Footer() {
  const { isAdmin } = useAdmin()
  // Which footer popup is open: 'help', 'contact', or null for none.
  const [popup, setPopup] = useState(null)
  const close = () => setPopup(null)

  return (
    <footer className="footer">
      <button type="button" className="footer__help" aria-label="Help"
        onClick={() => setPopup('help')}>?</button>
      <button type="button" className="footer__contact" onClick={() => setPopup('contact')}>
        Contact
      </button>
      <Link to="/admin" className="footer__team">
        {isAdmin ? 'Admin' : 'Team login'}
      </Link>
      {popup === 'help' && <HelpModal onClose={close} onContact={() => setPopup('contact')} />}
      {popup === 'contact' && <ContactModal onClose={close} />}
    </footer>
  )
}

export default Footer
