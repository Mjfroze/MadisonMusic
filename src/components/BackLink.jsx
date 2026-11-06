import { Link, useLocation, useNavigate } from 'react-router-dom'

// The "Back" link at the bottom of band, venue and show pages.
// If the user got here by clicking around the site, it goes back one step (like the
// browser's Back button). If they opened this page directly (a bookmark or pasted link),
// there is nothing to go back to, so it links to `fallbackTo` instead.
// Props: `fallbackTo` (a page path) and `fallbackLabel` (its name, e.g. "all bands").
function BackLink({ fallbackTo, fallbackLabel }) {
  const location = useLocation()
  const navigate = useNavigate()

  // React Router gives the first page of a visit the key 'default'.
  const cameFromThisSite = location.key !== 'default'

  if (cameFromThisSite) {
    return (
      <button type="button" className="back-link" onClick={() => navigate(-1)}>
        ← Back
      </button>
    )
  }
  return <Link to={fallbackTo} className="back-link">← Back to {fallbackLabel}</Link>
}

export default BackLink
