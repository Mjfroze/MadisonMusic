import { useId, useRef, useState } from 'react'
import ImageUpload from './ImageUpload'
import ContactField from './ContactField'
import ColorPicker from './ColorPicker'
import { useOverlay } from '../hooks/useOverlay'
import { showToast } from '../utils/toast'
import { smallPhotoDataUrl } from '../utils/photos'
import { EMPTY_CONTACT, cleanContacts, contactProblem } from '../utils/contact'

// The three color theme choices in the Accessibility section, each with a small icon.
const THEMES = [
  { value: 'light', label: 'Light', icon: <SunIcon /> },
  { value: 'dark', label: 'Dark', icon: <MoonIcon /> },
  { value: 'system', label: 'Match my device', icon: <DeviceIcon /> },
]

// The "Edit Profile" popup that appears on top of the profile page.
// It edits a DRAFT copy of the profile, so nothing changes until the user presses Save.
// Closing with the X, Escape, or a click outside throws the edits away.
// Props:
//   profile        - the current profile
//   bands, venues  - used for autocomplete suggestions
//   onSave         - function called with the new profile when Save is pressed
//   onClose        - function that closes the popup
function EditProfileModal({ profile, bands, venues, onSave, onClose }) {
  // The draft starts as a copy of the real profile. Contacts start with one blank row
  // ("Select social media") when there are none yet, like the band and venue forms.
  const [draft, setDraft] = useState(() => ({
    ...profile,
    contacts: profile.contacts?.length ? profile.contacts : [EMPTY_CONTACT],
  }))
  const titleId = useId() // a unique id that links the title to the dialog (for screen readers)
  const themeId = useId() // groups the three theme radio buttons
  // A problem to show in red above Save (instead of a browser alert), or '' for none.
  const [error, setError] = useState('')
  // The popup is always "active" while it exists: Escape closes it, the page behind can't scroll,
  // and keyboard focus stays inside it (see useOverlay.js).
  const formRef = useRef(null)
  useOverlay(true, onClose, formRef)

  // Returns a change-handler for one field, so we don't repeat the same code for each input.
  // Example: onChange={setField('bio')} updates only draft.bio.
  const setField = (field) => (e) => setDraft((d) => ({ ...d, [field]: e.target.value }))

  // A new photo: show it right away, then swap in the small saved-as-text copy once it's ready.
  // Removing the photo (file is null) just clears it.
  const choosePhoto = async (previewUrl, file) => {
    setDraft((d) => ({ ...d, photo: previewUrl }))
    if (!file) return
    const saved = await smallPhotoDataUrl(file)
    setDraft((d) => (d.photo === previewUrl ? { ...d, photo: saved ?? previewUrl } : d))
  }

  const handleSubmit = (e) => {
    e.preventDefault() // stop the browser from reloading the page
    // Each contact handle needs its contact type picked too.
    const problem = contactProblem(draft.contacts)
    if (problem) {
      setError(problem)
      return
    }
    // Save, with extra spaces removed (so a field of only spaces counts as empty).
    const trimmed = Object.fromEntries(
      Object.entries(draft).map(([k, v]) => [k, typeof v === 'string' && k !== 'photo' ? v.trim() : v]),
    )
    onSave({ ...trimmed, contacts: cleanContacts(draft.contacts) })
    showToast('Profile saved', 'success')
    onClose()
  }

  return (
    // Clicking the dark backdrop closes the popup. `e.target === e.currentTarget` makes sure the
    // click was on the backdrop itself and not on something inside the form.
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form ref={formRef} className="modal form-card" role="dialog" aria-modal="true" aria-labelledby={titleId} onSubmit={handleSubmit}>
        <div className="form-card__header">
          <h2 id={titleId}>Edit Profile</h2>
          <button type="button" className="close-x" onClick={onClose} aria-label="Close without saving">×</button>
        </div>

        {/* The picked photo is shrunk and saved as text so it survives a refresh (see smallPhotoDataUrl). */}
        <ImageUpload label="Profile picture" variant="avatar" value={draft.photo} onChange={choosePhoto} />

        <label className="field">
          <span className="field__label">Username</span>
          <input value={draft.username} onChange={setField('username')} placeholder="Your username" />
        </label>
        <label className="field">
          <span className="field__label">Bio</span>
          <textarea value={draft.bio} onChange={setField('bio')} placeholder="Tell people about yourself…" />
        </label>
        {/* `list="band-options"` connects the box to the <datalist> below, which gives autocomplete suggestions. */}
        {/* Socials/contacts: a dropdown with logos plus a handle box, as many rows as you like. */}
        <ContactField value={draft.contacts} onChange={(contacts) => setDraft((d) => ({ ...d, contacts }))} />

        <label className="field">
          <span className="field__label">Band</span>
          <input list="band-options" value={draft.band} onChange={setField('band')} placeholder="Your band (optional)" />
        </label>
        <label className="field">
          <span className="field__label">Venue</span>
          <input list="venue-options" value={draft.venue} onChange={setField('venue')} placeholder="A venue you run (optional)" />
        </label>

        <p className="form-card__section">Your colors</p>
        {/* Favorite color = the username banner; second favorite = the bio box under it. */}
        <div className="color-picker__pair">
          <ColorPicker label="Favorite color" value={draft.favColor}
            onChange={(favColor) => setDraft((d) => ({ ...d, favColor }))} />
          <ColorPicker label="Second favorite color" value={draft.favColor2}
            onChange={(favColor2) => setDraft((d) => ({ ...d, favColor2 }))} />
        </div>

        <p className="form-card__section">Your Big Two</p>
        <label className="field">
          <span className="field__label">Favorite local venue</span>
          <input list="venue-options" value={draft.favVenue} onChange={setField('favVenue')} />
        </label>
        <label className="field">
          <span className="field__label">Favorite local band</span>
          <input list="band-options" value={draft.favBand} onChange={setField('favBand')} />
        </label>

        {/* ACCESSIBILITY: dark mode and reduced motion. Like everything else here, they take
            effect when Save is pressed (useTheme.js applies them to the whole site). */}
        <p className="form-card__section">Accessibility</p>
        <fieldset className="a11y-settings">
          <legend>Color theme</legend>
          {/* Real radio buttons (arrow keys move between them, screen readers say "1 of 3"),
              drawn as pills by the CSS. */}
          <div className="theme-choice">
            {THEMES.map(({ value, label, icon }) => (
              <div key={value} className="theme-choice__option">
                <input type="radio" id={`${themeId}-${value}`} name={themeId} value={value}
                  className="visually-hidden" checked={(draft.theme ?? 'light') === value}
                  onChange={() => setDraft((d) => ({ ...d, theme: value }))} />
                <label htmlFor={`${themeId}-${value}`}>{icon}{label}</label>
              </div>
            ))}
          </div>
          <span className="field__hint">“Match my device” follows your phone or computer’s light/dark setting.</span>
        </fieldset>
        <div className="a11y-settings">
          <label className="a11y-check">
            <input type="checkbox" checked={Boolean(draft.reduceMotion)}
              onChange={(e) => setDraft((d) => ({ ...d, reduceMotion: e.target.checked }))} />
            <span>
              Reduce motion
              <small>Turns off animations and stops photo slideshows from moving on their own.</small>
            </span>
          </label>
        </div>

        {/* The suggestion lists: one <option> per existing band / venue name. */}
        <datalist id="band-options">{bands.map((b) => <option key={b.id} value={b.name} />)}</datalist>
        <datalist id="venue-options">{venues.map((v) => <option key={v.id} value={v.name} />)}</datalist>

        {error && <p className="form-card__error" role="alert">{error}</p>}
        <button type="submit" className="button button--primary form-card__submit">Save</button>
      </form>
    </div>
  )
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z" />
    </svg>
  )
}

function DeviceIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  )
}

export default EditProfileModal
