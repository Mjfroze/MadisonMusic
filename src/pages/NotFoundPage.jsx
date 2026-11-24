// ---------------------------------------------------------------------------
// NotFoundPage: shown when the URL doesn't match any page in the ROUTES list in App.jsx
// (for example someone types /#/banana). It tells the user and links back home.
// ---------------------------------------------------------------------------

import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <div className="page">
      <p className="empty-note">We couldn’t find that page.</p>
      <p className="empty-note"><Link to="/">Go to the home screen</Link></p>
    </div>
  )
}

export default NotFoundPage
