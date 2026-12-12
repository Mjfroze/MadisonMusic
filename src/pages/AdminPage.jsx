// ==================================================
// AdminPage: where admins approve or deny requests. Reached at /#/admin.
// Logged out -> the Login page (which comes back here). Logged in but not an admin -> a message.
// Admin -> the request board (components/RequestBoard.jsx) with four tabs:
//   Pending                 - every pending request, color-coded (show red, band orange,
//                             venue blue, account gray), with filters
//   History                 - everything approved or denied in the last 30 days
//   Band request history    - requests bands made themselves (as their band's owner)
//   Venue request history   - the same for venues
// ==================================================

import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAdmin } from '../hooks/useAdmin'
import RequestBoard from '../components/RequestBoard'

function AdminPage() {
  const { session, isAdmin, checking } = useAdmin()
  const logOut = () => supabase.auth.signOut()

  if (checking) {
    return <div className="page"><p className="empty-note">Loading…</p></div>
  }

  // Not logged in: send them to the Login page, which comes back here afterwards.
  if (!session) return <Navigate to="/login" replace state={{ from: '/admin' }} />

  if (!isAdmin) {
    return (
      <div className="page">
        <p className="empty-note">This account isn’t an admin.</p>
        <p className="empty-note">
          <button type="button" className="link-button" onClick={logOut}>Log out</button>
        </p>
      </div>
    )
  }

  return (
    <div className="page admin">
      <div className="admin__top">
        <span />
        <button type="button" className="button button--light" onClick={logOut}>Log out</button>
      </div>
      <RequestBoard mode="admin" />
    </div>
  )
}

export default AdminPage
