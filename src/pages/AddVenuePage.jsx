// AddVenuePage: the form for requesting a new venue. Same pattern as AddShowPage.
// Tags are typed as one piece of text ("Cozy, Drinks") and turned into a list on submit.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import PhotoManager from '../components/PhotoManager'
import ContactField from '../components/ContactField'
import { errorMessage, submitRequest, uploadPhotos } from '../lib/requests'

function AddVenuePage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '', tags: '', description: '',
    contact: { type: 'Instagram', handle: '' },
  })
  // The photos picked so far: { url (preview), file } for each. The first one is the cover.
  const [photos, setPhotos] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const images = await uploadPhotos(photos)
      // "Cozy, Food available" -> ['Cozy', 'Food available']
      const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean)
      await submitRequest({
        kind: 'venue',
        action: 'new',
        data: {
          name: form.name.trim(),
          tags,
          description: form.description.trim(),
          images,
          image: images[0] ?? null, // the cover, for anything that still reads `image`
          contact: form.contact,
        },
      })
      alert('Thanks! Your venue was sent to the Madison Music team for review.')
      navigate('/venues')
    } catch (err) {
      console.error(err)
      alert(`Sorry, that didn’t go through. ${errorMessage(err)}`)
      setSubmitting(false)
    }
  }

  return (
    <FormShell title="Add Venue" onSubmit={handleSubmit} submitLabel="Request New Venue"
      submitDisabled={submitting}>
      <label className="field">
        <span className="field__label">Name</span>
        <input value={form.name} onChange={setField('name')}
          placeholder="Add name… (required)" required />
      </label>
      <label className="field">
        <span className="field__label">Tags</span>
        <input value={form.tags} onChange={setField('tags')}
          placeholder="e.g. Cozy, Food available (optional)" />
      </label>
      <label className="field">
        <span className="field__label">Description</span>
        <textarea value={form.description} onChange={setField('description')}
          placeholder="Add description…" />
      </label>
      <PhotoManager label="Venue photos (optional)" photos={photos} onChange={setPhotos} />
      <ContactField value={form.contact}
        onChange={(contact) => setForm((f) => ({ ...f, contact }))} />
    </FormShell>
  )
}

export default AddVenuePage
