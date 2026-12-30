import { useEffect, useId, useRef, useState } from 'react'
import { useSectionNav } from '../hooks/useSectionNav'
import ImageUpload from './ImageUpload'
import ContactField from './ContactField'
import ColorPicker from './ColorPicker'
import OwnershipField from './OwnershipField'
import { useOverlay } from '../hooks/useOverlay'
import { showToast } from '../utils/toast'
import { smallPhotoDataUrl } from '../utils/photos'
import { EMPTY_CONTACT, cleanContacts, contactProblem } from '../utils/contact'

// The sections, in order. The left column lists them; clicking one scrolls to it.
const SECTIONS = [
  { id: 'profile', label: 'Profile' },
  { id: 'colors', label: 'Colors' },
  { id: 'bigtwo', label: 'Big Two' },
  { id: 'scene', label: 'Band & Venue' },
]
const SECTION_IDS = SECTIONS.map((s) => s.id)

// The "Edit Profile" popup that appears on top of the profile page.
// It edits a DRAFT copy of the profile, so nothing changes until the user presses Save.
// Closing with the X, Escape, or a click outside throws the edits away.
// Props:
//   profile        - the current profile
//   bands, venues  - used for autocomplete suggestions
//   onSave         - function called with the new profile when Save is pressed
//   onClose        - function that closes the popup
function EditProfileModal({ profile, bands, venues, onSave, onClose, focusField = null }) {
  // The draft starts as a copy of the real profile. Contacts start with one blank row
  // ("Select social media") when there are none yet, like the band and venue forms.
  const [draft, setDraft] = useState(() => ({
    ...profile,
    contacts: profile.contacts?.length ? profile.contacts : [EMPTY_CONTACT],
  }))
  const titleId = useId() // a unique id that links the title to the dialog (for screen readers)
  // A problem to show in red above Save (instead of a browser alert), or '' for none.
  const [error, setError] = useState('')
  // The popup is always "active" while it exists: Escape closes it, the page behind can't scroll,
  // and keyboard focus stays inside it (see useOverlay.js).
  const formRef = useRef(null)
  useOverlay(true, onClose, formRef)
  // The left-column links: which section is on screen (highlighted), and scrolling to one.
  const { scrollRef, sectionId, current, goTo } = useSectionNav(SECTION_IDS, profile.reduceMotion)
  // Opened from "+ Add a favorite band / venue": start at the Big Two section. (The box itself
  // gets the cursor through data-autofocus below; useOverlay puts focus there.)
  useEffect(() => {
    if (focusField === 'favBand' || focusField === 'favVenue') goTo('bigtwo', true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- only when the popup first opens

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
    // Laid out like Settings: section links on the left, the sections scrolling on the right,
    // and Save in the footer.
    <div className="modal-backdrop modal-backdrop--center" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form ref={formRef} className="modal form-card settings edit-profile" role="dialog" aria-modal="true" aria-labelledby={titleId} onSubmit={handleSubmit}>
        <div className="form-card__header">
          <h2 id={titleId}>Edit Profile</h2>
          <button type="button" className="close-x" onClick={onClose} aria-label="Close without saving">×</button>
        </div>

        <div className="settings__body">
          {/* The skinny left column: one link per section, highlighting the one on screen. */}
          <nav className="settings__nav" aria-label="Edit Profile sections">
            {SECTIONS.map(({ id, label }) => (
              <button key={id} type="button" className="settings__link"
                aria-current={current === id ? 'true' : undefined} onClick={() => goTo(id)}>
                {label}
              </button>
            ))}
          </nav>

          {/* The right column: every section, one after another. It scrolls on its own. */}
          <div ref={scrollRef} className="settings__content">
            <section id={sectionId('profile')} className="settings__section" aria-labelledby={`${titleId}-profile`}>
              <h3 id={`${titleId}-profile`} className="settings__title">Profile</h3>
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
              {/* Socials/contacts: a dropdown with logos plus a handle box, as many rows as you like. */}
              <ContactField value={draft.contacts} onChange={(contacts) => setDraft((d) => ({ ...d, contacts }))} />
            </section>

            <section id={sectionId('colors')} className="settings__section" aria-labelledby={`${titleId}-colors`}>
              <h3 id={`${titleId}-colors`} className="settings__title">Your colors</h3>
              {/* Favorite color = the username banner; second favorite = the bio box under it. */}
              <div className="color-picker__pair">
                <ColorPicker label="Favorite color" value={draft.favColor}
                  onChange={(favColor) => setDraft((d) => ({ ...d, favColor }))} />
                <ColorPicker label="Second favorite color" value={draft.favColor2}
                  onChange={(favColor2) => setDraft((d) => ({ ...d, favColor2 }))} />
              </div>
            </section>

            <section id={sectionId('bigtwo')} className="settings__section" aria-labelledby={`${titleId}-bigtwo`}>
              <h3 id={`${titleId}-bigtwo`} className="settings__title">Your Big Two</h3>
              {/* `list="band-options"` connects the box to the <datalist> below, which gives autocomplete suggestions. */}
              <label className="field">
                <span className="field__label">Favorite local band</span>
                <input list="band-options" value={draft.favBand} onChange={setField('favBand')}
                  placeholder="Enter your favorite band" data-autofocus={focusField === 'favBand' || undefined} />
              </label>
              <label className="field">
                <span className="field__label">Favorite local venue</span>
                <input list="venue-options" value={draft.favVenue} onChange={setField('favVenue')}
                  placeholder="Enter your favorite venue" data-autofocus={focusField === 'favVenue' || undefined} />
              </label>
            </section>

            {/* The band / venue this account runs: add one (the team verifies it's you first) or
                remove it. These act right away with their own buttons, not with Save. */}
            <section id={sectionId('scene')} className="settings__section" aria-labelledby={`${titleId}-scene`}>
              <h3 id={`${titleId}-scene`} className="settings__title">Your band &amp; venue</h3>
              <OwnershipField kind="band" onLeave={onClose} />
              <OwnershipField kind="venue" onLeave={onClose} />
            </section>
          </div>
        </div>

        {/* The suggestion lists: one <option> per existing band / venue name. */}
        <datalist id="band-options">{bands.map((b) => <option key={b.id} value={b.name} />)}</datalist>
        <datalist id="venue-options">{venues.map((v) => <option key={v.id} value={v.name} />)}</datalist>

        {/* The footer along the bottom, with any problem and the Save button in the middle. */}
        <div className="settings__footer">
          {error && <p className="form-card__error settings__error" role="alert">{error}</p>}
          <button type="submit" className="settings__save">Save</button>
        </div>
      </form>
    </div>
  )
}

export default EditProfileModal
