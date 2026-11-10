// AddVenuePage: the form for requesting a new venue. Same pattern as AddShowPage.
// Tags are typed as one piece of text ("Cozy, Drinks") and turned into a list on submit.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import ImageUpload from '../components/ImageUpload'
import ContactField from '../components/ContactField'
import { submitRequest, uploadPhoto } from '../lib/requests'

function AddVenuePage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '', tags: '', description: '', image: null, imageFile: null,
    contact: { type: 'Instagram', handle: '' },
  })
  const [submitting, setSubmitting] = useState(false)
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const image = form.imageFile ? await uploadPhoto(form.imageFile) : null
      // "Cozy, Food available" -> ['Cozy', 'Food available']
      const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean)
      await submitRequest({
        kind: 'venue',
        action: 'new',
        data: {
          name: form.name.trim(),
          tags,
          description: form.description.trim(),
          image,
          contact: form.contact,
        },
      })
      alert('Thanks! Your venue was sent to the Madison Music team for review.')
      navigate('/venues')
    } catch (err) {
      console.error(err)
      alert('Sorry, something went wrong. Please try again.')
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
      <ImageUpload label="Venue image (optional)" value={form.image}
        onChange={(image, imageFile) => setForm((f) => ({ ...f, image, imageFile }))} />
      <ContactField value={form.contact}
        onChange={(contact) => setForm((f) => ({ ...f, contact }))} />
    </FormShell>
  )
}

export default AddVenuePage
