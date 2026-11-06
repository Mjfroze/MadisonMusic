// ---------------------------------------------------------------------------
// AddBandPage: the form for adding a band. It follows the same recipe as AddShowPage
// (see the comments there for the fuller explanation).
// ---------------------------------------------------------------------------

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import ImageUpload from '../components/ImageUpload'
import ContactField from '../components/ContactField'
import { useData } from '../context/DataContext'

function AddBandPage() {
  const navigate = useNavigate()
  const { addBand } = useData()

  // All the form's values live together in one object. `contact` is itself a small object
  // holding which type of contact (Instagram, etc.) and the handle.
  const [form, setForm] = useState({
    name: '', genre: '', description: '', image: null, contact: { type: 'Instagram', handle: '' },
  })

  // Returns a handler that updates just ONE field of the form as the user types.
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault() // stop the browser's default page reload
    // TODO: send as a request for review instead of adding straight away
    // Remove stray spaces from the typed text before saving.
    addBand({ ...form, name: form.name.trim(), genre: form.genre.trim() })
    navigate('/bands') // go to the Bands page
  }

  return (
    <FormShell title="Add Band" onSubmit={handleSubmit} submitLabel="Request New Band">
      <label className="field">
        <span className="field__label">Name</span>
        {/* Only the name is required; everything else is optional. */}
        <input value={form.name} onChange={setField('name')} placeholder="Add name… (required)" required />
      </label>
      <label className="field">
        <span className="field__label">Genre</span>
        <input value={form.genre} onChange={setField('genre')} placeholder="e.g. Punk (optional)" />
      </label>
      <label className="field">
        <span className="field__label">Description</span>
        <textarea value={form.description} onChange={setField('description')} placeholder="Add description…" />
      </label>
      <ImageUpload label="Band image (optional)" value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} />
      {/* ContactField reports the whole updated { type, handle } object through onChange. */}
      <ContactField value={form.contact} onChange={(contact) => setForm((f) => ({ ...f, contact }))} />
    </FormShell>
  )
}

export default AddBandPage