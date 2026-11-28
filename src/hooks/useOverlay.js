// ---------------------------------------------------------------------------
// useOverlay: a CUSTOM HOOK (a reusable function whose name starts with "use").
//
// An "overlay" is anything that appears on top of the page: the sidebar menu and the
// edit-profile popup. While one is open we want two things to happen:
//   1. Pressing the Escape key closes it.
//   2. The page behind it does not scroll.
// Both the sidebar and the popup need this, so it lives here once instead of being copied.
//
// Usage:  useOverlay(isOpen, closeFunction)
// ---------------------------------------------------------------------------

import { useEffect } from 'react'

export function useOverlay(active, onClose) {
  // useEffect = "run this code AFTER the screen has been drawn". React runs it again
  // whenever something in the list at the bottom ([active, onClose]) changes.
  useEffect(() => {
    // If the overlay is closed there is nothing to set up. A bare `return` leaves early.
    if (!active) return

    // This function runs every time any key is pressed. `e.key` says which key it was.
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    // Ask the browser to call onKeyDown for every key press anywhere on the page.
    document.addEventListener('keydown', onKeyDown)

    // Remember how the page's scrolling was set, then switch scrolling off.
    // (We save the old value so we can put things back exactly as they were.)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // A function returned from useEffect is the CLEANUP. React runs it when the overlay
    // closes (or before this effect runs again). It undoes what we did above, so we never
    // leave the key listener running or the page stuck unable to scroll.
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [active, onClose])
}
