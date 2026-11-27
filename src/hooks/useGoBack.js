// ==================================================
// useGoBack: a CUSTOM HOOK that returns a function for leaving a form after it's submitted.
// It goes back one step, like the browser's Back button, so you land on the screen you
// opened the form from: Add Music, a band's page, the Shows list with the show you had
// picked, and so on. If the form was opened directly (a bookmark or pasted link) there is
// no earlier screen on this site, so it goes to `fallback` (Add Music unless told otherwise).
//
// Usage:  const goBack = useGoBack()   ...   goBack()
// ==================================================

import { useLocation, useNavigate } from 'react-router-dom'

export function useGoBack(fallback = '/add-music') {
  const navigate = useNavigate()
  const location = useLocation()
  // React Router gives the first page of a visit the key 'default' (same check as BackLink.jsx).
  const cameFromThisSite = location.key !== 'default'
  return () => (cameFromThisSite ? navigate(-1) : navigate(fallback))
}
