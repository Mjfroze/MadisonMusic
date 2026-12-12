import { useId, useRef } from 'react'
import { useOverlay } from '../hooks/useOverlay'

// A popup form in the gray form-card style (like Edit Profile): a title, the × in the corner,
// the fields, and an error line + submit button at the bottom. Escape, the × or a click
// outside closes it.
// Props: `title`, `kind` ('show' | 'band' | 'venue', for the colored line under the title),
// `onClose`, `onSubmit` (leave out for a popup with no form), `submitLabel`, `busy`, `error`.
function ModalCard({ title, kind, onClose, onSubmit, submitLabel = 'Save', busy = false, error = '', children }) {
  const titleId = useId()
  const ref = useRef(null)
  useOverlay(true, () => !busy && onClose(), ref)
  const Tag = onSubmit ? 'form' : 'div'

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <Tag ref={ref} className={`modal form-card ${kind ? `form-card--${kind}` : ''}`} role="dialog"
        aria-modal="true" aria-labelledby={titleId}
        {...(onSubmit && { noValidate: true, onSubmit: (e) => { e.preventDefault(); onSubmit() } })}>
        <div className="form-card__header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="close-x" onClick={onClose} aria-label="Close" disabled={busy}>×</button>
        </div>
        {children}
        {error && <p className="form-card__error" role="alert">{error}</p>}
        {onSubmit && (
          <button type="submit" className="button button--primary form-card__submit" disabled={busy}>
            {busy ? 'Saving…' : submitLabel}
          </button>
        )}
      </Tag>
    </div>
  )
}

export default ModalCard
