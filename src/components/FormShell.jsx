import { useId } from 'react'
import { useNavigate } from 'react-router-dom'
import { useOverlay } from '../hooks/useOverlay'

// The form popup used by every Add Music form (add, update info, photos, removal): a title,
// a red X, the form fields (`children`), and a green submit button. It opens on top of the
// Add Music page; clicking the X, clicking outside the form, or pressing Escape closes it
// (back to Add Music).
// Its background is a light shade of its section's color: shows red, bands orange, venues blue.
// Props: `kind` ('show' | 'band' | 'venue'), `title`, `onSubmit` (function run when the form
//        is submitted), `submitLabel` (button text), `submitDisabled` (true greys the button
//        out, e.g. until the required fields are filled in).
function FormShell({ kind, title, onSubmit, submitLabel, submitDisabled = false, children }) {
  const navigate = useNavigate()
  const titleId = useId()
  const close = () => navigate('/add-music')
  useOverlay(true, close) // Escape closes it, and the page behind can't scroll

  return (
    // `e.target === e.currentTarget` makes sure the click was on the dark backdrop itself,
    // not on something inside the form.
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && close()}>
      <form className={`modal form-card form-card--${kind}`} onSubmit={onSubmit}
        role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="form-card__header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="close-x" onClick={close} aria-label="Cancel and close">×</button>
        </div>
        {children}
        <button
          type="submit"
          className="button button--primary form-card__submit"
          disabled={submitDisabled}
        >
          {submitLabel}
        </button>
      </form>
    </div>
  )
}

export default FormShell
