import { Link } from 'react-router-dom'
import { useAdmin } from '../hooks/useAdmin'

// The gray bar at the bottom of every page.
// The Help button and Contact link are placeholders and don't do anything yet.
// "Team login" opens the Admin page, which asks for a login first.
function Footer() {
  const { isAdmin } = useAdmin()

  return (
    <footer className="footer">
      <button type="button" className="footer__help" aria-label="Help">?</button>
      {/* preventDefault stops the link from jumping to the top of the page. */}
      <a href="#" onClick={(e) => e.preventDefault()}>Contact</a>
      <Link to="/admin" className="footer__team">
        {isAdmin ? 'Admin' : 'Team login'}
      </Link>
    </footer>
  )
}

export default Footer
