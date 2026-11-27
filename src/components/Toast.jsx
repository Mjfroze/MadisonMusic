import { useEffect, useState } from 'react'
import { setToastListener } from '../utils/toast'

// Draws the short messages that showToast() (in utils/toast.js) asks for, at the bottom
// of the screen. There is one of these on every page (see Layout.jsx).

// How long (in milliseconds) a message stays on screen.
const TOAST_MS = 2400

function ToastHost() {
  const [toast, setToast] = useState(null)

  // Register as the place messages go, while this is on the page.
  useEffect(() => {
    setToastListener(setToast)
    return () => setToastListener(null)
  }, [])

  // Hide the message after a moment (a new message restarts the timer).
  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  // role="status" makes screen readers announce the message. The box is always present (just
  // empty) so screen readers notice when text appears in it.
  return (
    <div role="status" aria-live="polite" className="toast-host">
      {toast && (
        <div key={toast.id} className={`toast ${toast.tone === 'saved' ? 'toast--saved' : ''}`}>
          {toast.tone === 'saved' && <span aria-hidden="true">♥</span>}
          {toast.text}
        </div>
      )}
    </div>
  )
}

export default ToastHost
