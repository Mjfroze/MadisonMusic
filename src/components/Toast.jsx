import { useEffect, useState } from 'react'
import { setToastListener } from '../utils/toast'

// Draws the short messages that showToast() (in utils/toast.js) asks for, at the bottom
// of the screen. There is one of these on every page (see Layout.jsx).

// How long (in milliseconds) a message stays on screen: at least 2.4 seconds, a little longer
// for longer messages so there's time to read them.
const toastMs = (text) => Math.max(2400, text.length * 70)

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
    const timer = setTimeout(() => setToast(null), toastMs(toast.text))
    return () => clearTimeout(timer)
  }, [toast])

  // role="status" makes screen readers announce the message. The box is always present (just
  // empty) so screen readers notice when text appears in it.
  return (
    <div role="status" aria-live="polite" className="toast-host">
      {toast && (
        <div key={toast.id} className={`toast ${toast.tone ? `toast--${toast.tone}` : ''}`}>
          {toast.tone === 'saved' && <span aria-hidden="true">♥</span>}
          {toast.text}
        </div>
      )}
    </div>
  )
}

export default ToastHost
