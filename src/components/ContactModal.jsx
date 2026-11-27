import { useId, useRef, useState } from 'react'
import { useOverlay } from '../hooks/useOverlay'

// The people listed in the Contact popup.
const CONTACTS = [
  { name: 'Mitchell Froze', email: 'mjfroze@wisc.edu' },
  { name: 'Oscar Cheng', email: 'ohcheng@wisc.edu' },
]

// The Contact popup, opened from the footer. It sits in the middle of the screen.
// Clicking an email opens a small "Email …?" bubble with Yes (opens a new email in the
// user's email app) and No.
//
// The popups are LAYERED: while the "Email …?" bubble is open, a click anywhere outside it
// (or Escape) closes just that bubble. With no bubble open, a click outside the Contact
// popup (or Escape) closes it. The red X always closes everything.
// Prop: `onClose` - closes the Contact popup.
function ContactModal({ onClose }) {
  const titleId = useId()
  // The email whose "Email …?" bubble is open, or null.
  const [askEmail, setAskEmail] = useState(null)
  const promptRef = useRef(null)
  const modalRef = useRef(null)

  // Escape closes the top layer first. (useOverlay also stops the page behind from scrolling.)
  useOverlay(true, () => (askEmail ? setAskEmail(null) : onClose()))

  // One click handler for the backdrop and everything on it, so the layers are handled in order.
  const handleClick = (e) => {
    if (askEmail) {
      // A click outside the bubble closes only the bubble.
      if (!promptRef.current?.contains(e.target)) setAskEmail(null)
      return
    }
    // A click outside the Contact popup (on the dark backdrop) closes it.
    if (!modalRef.current?.contains(e.target)) onClose()
  }

  return (
    <div className="modal-backdrop modal-backdrop--center" onClick={handleClick}>
      <div ref={modalRef} className="contact-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        {/* stopPropagation: the X closes everything, even while the bubble is open. */}
        <button type="button" className="contact-modal__close" aria-label="Close"
          onClick={(e) => {
            e.stopPropagation()
            onClose()
          }}>
          {/* Drawn (not the "×" character) so it sits exactly in the middle of its circle. */}
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>

        <p id={titleId} className="contact-modal__intro">
          Contact the developers and owners of Madison Music via the following emails:
        </p>
        <ul className="contact-modal__list">
          {CONTACTS.map(({ name, email }) => (
            <li key={email} className="contact-modal__person">
              <strong>{name}:</strong>{' '}
              {/* The wrapper lets the bubble line up under the email itself. */}
              <span className="contact-modal__email-wrap">
                <button type="button" className="contact-modal__email"
                  aria-expanded={askEmail === email}
                  onClick={(e) => {
                    // While a bubble is open, let handleClick close it (the click is "outside" it).
                    if (askEmail) return
                    // Otherwise open this email's bubble. stopPropagation keeps handleClick from
                    // seeing this click, which would close the bubble straight away.
                    e.stopPropagation()
                    setAskEmail(email)
                  }}>
                  {email}
                </button>

                {askEmail === email && (
                  <div ref={promptRef} className="email-prompt" role="dialog" aria-label={`Email ${email}?`}>
                    <p className="email-prompt__text">Email {email}?</p>
                    <div className="add-prompt__choices">
                      {/* mailto: opens a new email to this address in the user's email app. */}
                      <a href={`mailto:${email}`} className="add-prompt__choice add-prompt__choice--yes"
                        onClick={() => setAskEmail(null)}>Yes</a>
                      <button type="button" className="add-prompt__choice add-prompt__choice--no"
                        onClick={() => setAskEmail(null)}>No</button>
                    </div>
                  </div>
                )}
              </span>
            </li>
          ))}
        </ul>
        <p className="contact-modal__note">
          Reach out with any questions, concerns, complaints, or suggestions. We value your feedback!
        </p>
      </div>
    </div>
  )
}

export default ContactModal
