// ==================================================
// MyRequestsPage: the band / venue owner's version of the Admin page. Reached at /#/my-requests
// (the sidebar shows it to accounts that own a band or venue).
// Two tabs (components/RequestBoard.jsx):
//   Pending - requests other people made about their band / venue / shows, to approve or deny:
//             venues see every request about their shows; bands see the ones that take their
//             band off a show.
//   History - the last 30 days of those, plus the changes they made themselves, with who sent
//             each one. A band's removal from a show can be undone from here.
// ==================================================

import { Navigate } from 'react-router-dom'
import { useData } from '../context/DataContext'
import RequestBoard from '../components/RequestBoard'

function MyRequestsPage() {
  const { user, authChecking, ownedBandIds, ownedVenueIds, loading } = useData()

  if (authChecking || loading) return <div className="page"><p className="empty-note">Loading…</p></div>
  if (!user) return <Navigate to="/login" replace state={{ from: '/my-requests' }} />
  if (ownedBandIds.length === 0 && ownedVenueIds.length === 0) {
    return (
      <div className="page">
        <p className="empty-note">
          This page is for accounts that run a band or venue. Add yours from your Profile page; once
          the team approves it, requests about it show up here.
        </p>
      </div>
    )
  }

  return (
    <div className="page admin">
      <RequestBoard mode="owner" />
    </div>
  )
}

export default MyRequestsPage
