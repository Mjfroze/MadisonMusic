// ---------------------------------------------------------------------------
// AddVenuePage: the form for adding a venue. It follows the same recipe as AddShowPage
// (see the comments there). The one new idea is TAGS: the user types them as ONE piece of
// text separated by commas, and we turn that into a list when the form is submitted.
// ---------------------------------------------------------------------------

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import ImageUpload from '../components/ImageUpload'
import ContactField from '../components/ContactField'
import { useData } from '../context/DataContext'

function AddVenuePage() {
  const navigate = useNavigate()
  const { addVenue } = useData()

  // `tags` starts as empty text here; it becomes a list only on submit.
  const [form, setForm] = useState({
    name: '', tags: '', description: '', image: null, contact: { type: 'Instagram', handle: '' },
  })

  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    // Turn "Cozy, Food available" into the list ['Cozy', 'Food available']:
    //   .split(',')          cut the text at every comma
    //   .map(t => t.trim())  remove spaces around each piece
    //   .filter(Boolean)     throw away empty pieces (for example from a trailing comma)
    const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean)
    // TODO: send as a request for review instead of adding straight away
    // `tags` after ...form replaces the text version with the finished list.
    addVenue({ ...form, name: form.name.trim(), tags })
    navigate('/venues') // go to the Venues page
  }

  return (
    <FormShell title="Add Venue" onSubmit={handleSubmit} submitLabel="Request New Venue">
      <label className="field">
        <span className="field__label">Name</span>
        <input value={form.name} onChange={setField('name')} placeholder="Add name… (required)" required />
      </label>
      <label className="field">
        <span className="field__label">Tags</span>
        <input value={form.tags} onChange={setField('tags')} placeholder="e.g. Cozy, Food available (optional)" />
      </label>
      <label className="field">
        <span className="field__label">Description</span>
        <textarea value={form.description} onChange={setField('description')} placeholder="Add description…" />
      </label>
      <ImageUpload label="Venue image (optional)" value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} />
      <ContactField value={form.contact} onChange={(contact) => setForm((f) => ({ ...f, contact }))} />
    </FormShell>
  )
}

export default AddVenuePage