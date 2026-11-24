// AddBandPage: the form for requesting a new band. Same pattern as AddShowPage.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import PhotoManager from '../components/PhotoManager'
import ContactField from '../components/ContactField'
import { errorMessage, submitRequest, uploadPhotos } from '../lib/requests'

function AddBandPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '', genre: '', description: '',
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
      await submitRequest({
        kind: 'band',
        action: 'new',
        data: {
          name: form.name.trim(),
          genre: form.genre.trim(),
          description: form.description.trim(),
          images,
          image: images[0] ?? null, // the cover, for anything that still reads `image`
          contact: form.contact,
        },
      })
      alert('Thanks! Your band was sent to the Madison Music team for review.')
      navigate('/bands')
    } catch (err) {
      console.error(err)
      alert(`Sorry, that didn’t go through. ${errorMessage(err)}`)
      setSubmitting(false)
    }
  }

  return (
    <FormShell title="Add Band" onSubmit={handleSubmit} submitLabel="Request New Band"
      submitDisabled={submitting}>
      <label className="field">
        <span className="field__label">Name</span>
        <input value={form.name} onChange={setField('name')}
          placeholder="Add name… (required)" required />
      </label>
      <label className="field">
        <span className="field__label">Genre</span>
        <input value={form.genre} onChange={setField('genre')} placeholder="e.g. Punk (optional)" />
      </label>
      <label className="field">
        <span className="field__label">Description</span>
        <textarea value={form.description} onChange={setField('description')}
          placeholder="Add description…" />
      </label>
      <PhotoManager label="Band photos (optional)" photos={photos} onChange={setPhotos} />
      <ContactField value={form.contact}
        onChange={(contact) => setForm((f) => ({ ...f, contact }))} />
    </FormShell>
  )
}

export default AddBandPage
