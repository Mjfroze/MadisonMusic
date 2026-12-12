import { useId, useRef, useState } from 'react'
import { useOverlay } from '../hooks/useOverlay'

// An "Are you sure?" popup for big decisions: the question, Yes and Cancel buttons, and the red
// X in the top-right corner. A click outside does NOT close it (so it isn't dismissed by
// accident); Cancel, the X or Escape do.
// Props:
//   message    - the question, like "Are you sure you want to drop from this show?"
//   onConfirm  - run when Yes is pressed. If it returns a promise, the buttons wait for it.
//   onCancel   - closes the popup without doing anything
//   confirmLabel - the Yes button's text (default "Yes")
//   danger     - true makes Yes red (for removals)
function ConfirmDialog({ message, onConfirm, onCancel, confirmLabel = 'Yes', danger = false }) {
  const titleId = useId()
  const dialogRef = useRef(null)
  const [busy, setBusy] = useState(false)
  useOverlay(true, () => !busy && onCancel(), dialogRef)

  const confirm = async () => {
    setBusy(true)
    try {
      await onConfirm()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop modal-backdrop--center">
      <div ref={dialogRef} className="contact-modal confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby={titleId}>
        <button type="button" className="contact-modal__close" aria-label="Close" onClick={onCancel} disabled={busy}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
        <p id={titleId} className="confirm-dialog__message">{message}</p>
        <div className="confirm-dialog__actions">
          <button type="button" className={`button ${danger ? 'button--danger' : 'button--primary'}`}
            onClick={confirm} disabled={busy} data-autofocus>
            {busy ? 'Working…' : confirmLabel}
          </button>
          <button type="button" className="button button--light" onClick={onCancel} disabled={busy}>Cancel</button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog
