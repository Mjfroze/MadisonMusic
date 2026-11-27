import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

// The small round "+" button next to the search box on the Shows, Bands and Venues pages.
// Clicking it opens a gray speech-bubble popup under it asking "Add show?" (or band / venue),
// with Yes (green, opens that Add form) and No (red, closes it). The × in the corner, a click
// outside, or Escape also close it.
// Prop: `kind` - 'show', 'band' or 'venue'.
function AddPrompt({ kind }) {
  // Passed to the form links, so their popups open over this page (see App.jsx).
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  // While open, close on Escape or on a click anywhere outside the button + popup.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const onPointerDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  return (
    <div className="add-prompt" ref={wrapRef}>
      <button type="button" className="add-prompt__button" onClick={() => setOpen((o) => !o)}
        aria-expanded={open} aria-label={`Add a ${kind}`}>
        {/* A drawn plus (not the "+" character), so it sits exactly in the middle of the circle. */}
        <svg viewBox="0 0 16 16" aria-hidden="true" className="add-prompt__plus">
          <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div className="add-prompt__popup" role="dialog" aria-label={`Add ${kind}`}>
          <button type="button" className="add-prompt__close" onClick={() => setOpen(false)}
            aria-label="Close">
            {/* Drawn (not the "×" character) so it sits exactly in the middle of its circle. */}
            <svg viewBox="0 0 16 16" aria-hidden="true" className="add-prompt__x">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <p className="add-prompt__text">Add {kind}?</p>
          <div className="add-prompt__choices">
            <Link to={`/add-music/${kind}`} state={{ background: location }} className="add-prompt__choice add-prompt__choice--yes">Yes</Link>
            <button type="button" className="add-prompt__choice add-prompt__choice--no"
              onClick={() => setOpen(false)}>No</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default AddPrompt
