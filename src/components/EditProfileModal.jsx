import { useId, useState } from 'react'
import ImageUpload from './ImageUpload'
import { useOverlay } from '../hooks/useOverlay'

// The "Edit Profile" popup that appears on top of the profile page.
// It edits a DRAFT copy of the profile, so nothing changes until the user presses Save.
// Closing with the X, Escape, or a click outside throws the edits away.
// Props:
//   profile        - the current profile
//   bands, venues  - used for autocomplete suggestions
//   onSave         - function called with the new profile when Save is pressed
//   onClose        - function that closes the popup
function EditProfileModal({ profile, bands, venues, onSave, onClose }) {
  // The draft starts as a copy of the real profile.
  const [draft, setDraft] = useState(profile)
  const titleId = useId() // a unique id that links the title to the dialog (for screen readers)
  // The popup is always "active" while it exists: Escape closes it and the page behind can't scroll.
  useOverlay(true, onClose)

  // Returns a change-handler for one field, so we don't repeat the same code for each input.
  // Example: onChange={setField('bio')} updates only draft.bio.
  const setField = (field) => (e) => setDraft((d) => ({ ...d, [field]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault() // stop the browser from reloading the page
    onSave({ ...draft, username: draft.username.trim() }) // save (with extra spaces removed from the username)
    onClose()
  }

  return (
    // Clicking the dark backdrop closes the popup. `e.target === e.currentTarget` makes sure the
    // click was on the backdrop itself and not on something inside the form.
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal form-card" role="dialog" aria-modal="true" aria-labelledby={titleId} onSubmit={handleSubmit}>
        <div className="form-card__header">
          <h2 id={titleId}>Edit Profile</h2>
          <button type="button" className="close-x" onClick={onClose} aria-label="Close without saving">×</button>
        </div>

        <ImageUpload label="Profile picture" variant="avatar" value={draft.photo} onChange={(photo) => setDraft((d) => ({ ...d, photo }))} />

        <label className="field">
          <span className="field__label">Username</span>
          <input value={draft.username} onChange={setField('username')} required />
        </label>
        <label className="field">
          <span className="field__label">Bio</span>
          <textarea value={draft.bio} onChange={setField('bio')} placeholder="Tell people about yourself…" />
        </label>
        {/* `list="band-options"` connects the box to the <datalist> below, which gives autocomplete suggestions. */}
        <label className="field">
          <span className="field__label">Band</span>
          <input list="band-options" value={draft.band} onChange={setField('band')} placeholder="Your band (optional)" />
        </label>
        <label className="field">
          <span className="field__label">Venue</span>
          <input list="venue-options" value={draft.venue} onChange={setField('venue')} placeholder="A venue you run (optional)" />
        </label>

        <p className="form-card__section">Your Big Two</p>
        <label className="field">
          <span className="field__label">Favorite local venue</span>
          <input list="venue-options" value={draft.favVenue} onChange={setField('favVenue')} />
        </label>
        <label className="field">
          <span className="field__label">Favorite local band</span>
          <input list="band-options" value={draft.favBand} onChange={setField('favBand')} />
        </label>

        {/* The suggestion lists: one <option> per existing band / venue name. */}
        <datalist id="band-options">{bands.map((b) => <option key={b.id} value={b.name} />)}</datalist>
        <datalist id="venue-options">{venues.map((v) => <option key={v.id} value={v.name} />)}</datalist>

        <button type="submit" className="button button--primary form-card__submit">Save</button>
      </form>
    </div>
  )
}

export default EditProfileModal
