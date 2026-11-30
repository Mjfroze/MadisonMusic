// ---------------------------------------------------------------------------
// useOverlay: a CUSTOM HOOK (a reusable function whose name starts with "use").
//
// An "overlay" is anything that appears on top of the page: the sidebar menu and the
// popups (Edit Profile, the Add Music forms, Contact, Help, the photo picker). While one is open:
//   1. Pressing the Escape key closes it.
//   2. The page behind it does not scroll.
//   3. KEYBOARD FOCUS (when you pass `containerRef`, the element the overlay is drawn in):
//        - focus moves INTO the overlay when it opens, so keyboard and screen reader users
//          land on it instead of being left on the page behind;
//        - Tab and Shift+Tab cycle inside it instead of wandering off to the hidden page;
//        - when it closes, focus goes back to whatever opened it (the Edit button, the menu
//          button...), so people don't lose their place.
//
// Usage:  useOverlay(isOpen, closeFunction, containerRef)
// ---------------------------------------------------------------------------

import { useEffect, useRef } from 'react'

// Everything that can receive keyboard focus.
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), '
  + 'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function useOverlay(active, onClose, containerRef) {
  // Many callers pass a brand-new onClose function on every redraw. Keeping the latest one in a
  // ref means the effect below doesn't restart (and pull focus back to the top) while typing.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    // If the overlay is closed there is nothing to set up. A bare `return` leaves early.
    if (!active) return

    // Remember what had focus before opening, so it can get focus back afterwards.
    const opener = document.activeElement
    const container = containerRef?.current

    // The overlay's focusable controls (skipping hidden ones, like the file inputs).
    const focusables = () =>
      [...(container?.querySelectorAll(FOCUSABLE) ?? [])].filter(
        (el) => el.getClientRects().length > 0 || el === document.activeElement,
      )

    // Move focus into the overlay: an element marked data-autofocus, else the first control.
    if (container && !container.contains(document.activeElement)) {
      const first = container.querySelector('[data-autofocus]') ?? focusables()[0] ?? container
      first.focus({ preventScroll: true })
    }

    // This function runs every time any key is pressed. `e.key` says which key it was.
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current()
      // Keep Tab inside the overlay: from the last control wrap to the first, and back.
      if (e.key === 'Tab' && container) {
        const list = focusables()
        if (list.length === 0) return
        const first = list[0]
        const last = list[list.length - 1]
        if (e.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    // Ask the browser to call onKeyDown for every key press anywhere on the page.
    document.addEventListener('keydown', onKeyDown)

    // Remember how the page's scrolling was set, then switch scrolling off.
    // (We save the old value so we can put things back exactly as they were.)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // A function returned from useEffect is the CLEANUP. React runs it when the overlay
    // closes. It undoes what we did above, and hands focus back to the opener if it's still there.
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      if (container && opener instanceof HTMLElement && document.contains(opener)) {
        opener.focus({ preventScroll: true })
      }
    }
  }, [active, containerRef])
}
