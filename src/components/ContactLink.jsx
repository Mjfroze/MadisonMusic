import { useEffect, useRef, useState } from 'react'
import SocialLogo from './SocialLogo'
import { contactUrl } from '../utils/contact'

// A band's or venue's contact, shown with its logo, as something you can click.
//   Instagram / TikTok / X / Facebook - asks "Open Instagram?" (Yes / No), then opens the
//                                       profile in a new tab. If the username doesn't exist,
//                                       that site shows its own "user not found" page.
//   Email   - asks "Email name@site.com?", then opens a new email in the user's email app
//             (the same as the emails in the Contact popup).
//   Website - opens the website straight away in a new tab.
// The question bubble closes on No, a click outside it, or Escape.
// Props: `contact` - { type, handle }
//        `showType` - false hides the "Instagram:" text, leaving just the logo and the handle
//        `logoSize` - the logo's size in pixels
function ContactLink({ contact, showType = true, logoSize = 18 }) {
  const [asking, setAsking] = useState(false)
  const wrapRef = useRef(null)
  const url = contactUrl(contact)

  useEffect(() => {
    if (!asking) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setAsking(false)
    }
    const onPointerDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setAsking(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [asking])

  const label = showType && contact.type ? `${contact.type}: ` : ''
  // Nothing to open (for example an old contact saved without a type): plain text.
  if (!url) return <p className="contact-link">{label}{contact.handle}</p>

  const isEmail = contact.type === 'Email'
  const question = isEmail ? `Email ${contact.handle.trim()}?` : `Open ${contact.type}?`
  // Email opens the email app in place; everything else opens in a new tab.
  const newTab = isEmail ? {} : { target: '_blank', rel: 'noopener noreferrer' }

  return (
    <p className="contact-link">
      <SocialLogo type={contact.type} size={logoSize} />
      {label && <span>{label}</span>}
      <span className="contact-link__wrap" ref={wrapRef}>
        {contact.type === 'Website' ? (
          <a href={url} {...newTab} className="contact-link__handle">{contact.handle}</a>
        ) : (
          <button type="button" className="contact-link__handle" aria-expanded={asking}
            onClick={() => setAsking((a) => !a)}>
            {contact.handle}
          </button>
        )}
        {asking && (
          <span className="email-prompt" role="dialog" aria-label={question}>
            <span className="email-prompt__text">{question}</span>
            <span className="add-prompt__choices">
              <a href={url} {...newTab} className="add-prompt__choice add-prompt__choice--yes"
                onClick={() => setAsking(false)}>Yes</a>
              <button type="button" className="add-prompt__choice add-prompt__choice--no"
                onClick={() => setAsking(false)}>No</button>
            </span>
          </span>
        )}
      </span>
    </p>
  )
}

export default ContactLink
