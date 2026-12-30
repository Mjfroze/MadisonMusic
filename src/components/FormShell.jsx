import { useId, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useOverlay } from '../hooks/useOverlay'

// The form popup used by every Add Music form (add, update info, photos, removal): a title,
// a red X, the form fields (`children`), and a green submit button. It opens on top of the
// page it was opened from (or the Add Music page); clicking the X, clicking outside the form,
// or pressing Escape closes it and returns to that page.
// Its background is a light shade of its section's color: shows red, bands orange, venues blue.
// Props: `kind` ('show' | 'band' | 'venue'), `title`, `onSubmit` (function run when the form
//        is submitted), `submitLabel` (button text), `submitDisabled` (true greys the button
//        out, e.g. until the required fields are filled in), `error` (a problem to show in
//        red above the button, e.g. "Sorry, that didn't go through", or '' for none),
//        `className` (extra classes for the form, e.g. the Add Show form's left-column layout).
function FormShell({ kind, title, onSubmit, submitLabel, submitDisabled = false, error = '', className = '', children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const titleId = useId()
  // Opened over another page (see App.jsx): step back to it. Otherwise back to Add Music.
  const close = () => (location.state?.background ? navigate(-1) : navigate('/add-music'))
  const formRef = useRef(null)
  useOverlay(true, close, formRef) // Escape closes it, the page behind can't scroll, focus stays inside

  return (
    // `e.target === e.currentTarget` makes sure the click was on the dark backdrop itself,
    // not on something inside the form.
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && close()}>
      <form ref={formRef} className={`modal form-card form-card--${kind} ${className}`.trim()} onSubmit={onSubmit}
        role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="form-card__header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="close-x" onClick={close} aria-label="Cancel and close">×</button>
        </div>
        {children}
        {/* role="alert" makes screen readers read the problem out as soon as it appears. */}
        {error && <p className="form-card__error" role="alert">{error}</p>}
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
