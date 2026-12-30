import { useEffect, useId, useRef, useState } from 'react'
import AddBubble from './AddBubble'
import SocialLogo from './SocialLogo'
import { EMPTY_CONTACT } from '../utils/contact'

// The types of contact the user can choose from. Each has a logo in SocialLogo.jsx.
const CONTACT_TYPES = ['Instagram', 'TikTok', 'X', 'Facebook', 'Website', 'Email']

// The Contacts part of the band and venue forms: one row per contact, each a dropdown (type
// of contact, with its logo) plus a text box (the handle or link). "+ Add another social media"
// adds a row, but only shows once every row has its social media picked, so there's never more
// than one unpicked dropdown at a time (like "Add another band" on the Add Show form).
// The × removes a row (shown once there's more than one row).
// Props: `value` is a list like [{ type: 'Instagram', handle: '@name' }] (type '' = not picked);
// `onChange` is called with the updated list whenever anything changes.
function ContactField({ value, onChange }) {
  const setRow = (index, changes) =>
    onChange(value.map((row, i) => (i === index ? { ...row, ...changes } : row)))
  const removeRow = (index) => onChange(value.filter((_, i) => i !== index))

  return (
    <div className="field">
      <span className="field__label">Contacts</span>
      {value.map((row, i) => (
        <div key={i} className="contact-field">
          <SocialSelect value={row.type} onChange={(type) => setRow(i, { type })} />
          <input
            aria-label={`Contact ${i + 1} handle or link`}
            placeholder="Add contact… (optional)"
            value={row.handle}
            onChange={(e) => setRow(i, { handle: e.target.value })}
          />
          {value.length > 1 && (
            <button type="button" className="band-row__remove" onClick={() => removeRow(i)}
              aria-label={`Remove contact ${i + 1}`}>×</button>
          )}
        </div>
      ))}
      {value.every((row) => row.type) && (
        <AddBubble onClick={() => onChange([...value, EMPTY_CONTACT])}>Add another social media</AddBubble>
      )}
    </div>
  )
}

// The contact-type dropdown. A normal <select> can't show pictures in its options, so this
// is a button that opens a list. It works with the keyboard like a <select>: Up/Down to move,
// Enter or Space to pick, Escape to close. A click outside also closes it.
function SocialSelect({ value, onChange }) {
  const [open, setOpen] = useState(false)
  // Which option is highlighted while the list is open (an index into CONTACT_TYPES).
  const [active, setActive] = useState(0)
  const wrapRef = useRef(null)
  const buttonRef = useRef(null)
  const listRef = useRef(null)
  const listId = useId()

  // While open: close on a click outside, and move keyboard focus into the list.
  useEffect(() => {
    if (!open) return
    listRef.current?.focus()
    const onPointerDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const openList = () => {
    setActive(Math.max(0, CONTACT_TYPES.indexOf(value)))
    setOpen(true)
  }
  const choose = (type) => {
    onChange(type)
    setOpen(false)
    buttonRef.current?.focus()
  }

  const onButtonKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      openList()
    }
  }
  const onListKeyDown = (e) => {
    const last = CONTACT_TYPES.length - 1
    if (e.key === 'ArrowDown') setActive((i) => Math.min(last, i + 1))
    else if (e.key === 'ArrowUp') setActive((i) => Math.max(0, i - 1))
    else if (e.key === 'Home') setActive(0)
    else if (e.key === 'End') setActive(last)
    else if (e.key === 'Enter' || e.key === ' ') choose(CONTACT_TYPES[active])
    else if (e.key === 'Escape') {
      setOpen(false)
      buttonRef.current?.focus()
    } else if (e.key === 'Tab') {
      setOpen(false)
      return
    } else return
    e.preventDefault()
  }

  return (
    <div className="social-select" ref={wrapRef}>
      <button ref={buttonRef} type="button" className="social-select__button"
        aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        aria-label={`Contact type: ${value || 'none selected'}`}
        onClick={() => (open ? setOpen(false) : openList())} onKeyDown={onButtonKeyDown}>
        {value ? (
          <>
            <SocialLogo type={value} />
            <span>{value}</span>
          </>
        ) : (
          <span className="social-select__placeholder">Select social media</span>
        )}
        <svg viewBox="0 0 12 12" aria-hidden="true" className="social-select__arrow">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>

      {open && (
        <ul ref={listRef} id={listId} className="social-select__list" role="listbox" tabIndex={-1}
          aria-label="Contact type" aria-activedescendant={`${listId}-${active}`}
          onKeyDown={onListKeyDown}>
          {CONTACT_TYPES.map((type, i) => (
            <li key={type} id={`${listId}-${i}`} role="option" aria-selected={type === value}
              className={`social-select__option ${i === active ? 'social-select__option--active' : ''}`}
              onMouseEnter={() => setActive(i)} onClick={() => choose(type)}>
              <SocialLogo type={type} />
              <span>{type}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default ContactField
