// AddBandPage: the form for requesting a new band. Same pattern as AddShowPage.

import { useState } from 'react'
import FormShell from '../components/FormShell'
import { showToast } from '../utils/toast'
import PhotoManager from '../components/PhotoManager'
import ContactField from '../components/ContactField'
import CityPicker from '../components/CityPicker'
import { EMPTY_CONTACT, cleanContacts, contactProblem } from '../utils/contact'
import { errorMessage, sentMessage, submitRequest, uploadPhotos } from '../lib/requests'
import { useGoBack } from '../hooks/useGoBack'

function AddBandPage() {
  // After submitting, go back to the screen this form was opened from (see useGoBack.js).
  const goBack = useGoBack()
  const [form, setForm] = useState({
    name: '', genre: '', description: '',
    city: null, // picked from the city search (see utils/city.js)
    contacts: [EMPTY_CONTACT], // one blank row, on "Select social media"
  })
  // The photos picked so far: { url (preview), file } for each. The first one is the cover.
  const [photos, setPhotos] = useState([])
  const [submitting, setSubmitting] = useState(false)
  // A problem to show in red in the form (instead of a browser alert), or '' for none.
  const [error, setError] = useState('')
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    // Each contact handle needs its contact type picked too.
    const problem = contactProblem(form.contacts)
    if (problem) {
      setError(problem)
      return
    }
    setSubmitting(true)
    try {
      const images = await uploadPhotos(photos)
      const result = await submitRequest({
        kind: 'band',
        action: 'new',
        data: {
          name: form.name.trim(),
          genre: form.genre.trim(),
          description: form.description.trim(),
          city: form.city,
          images,
          image: images[0] ?? null, // the cover, for anything that still reads `image`
          // Every filled-in contact, as a list (null when there are none).
          contact: cleanContacts(form.contacts).length ? cleanContacts(form.contacts) : null,
        },
      })
      showToast(sentMessage(result, 'band'), 'success')
      goBack()
    } catch (err) {
      console.error(err)
      setError(`Sorry, that didn’t go through. ${errorMessage(err)}`)
      setSubmitting(false)
    }
  }

  return (
    <FormShell error={error} kind="band" title="Add Band" onSubmit={handleSubmit} submitLabel="Request New Band"
      submitDisabled={submitting || !form.name.trim()}>
      <label className="field">
        <span className="field__label">Name</span>
        <input value={form.name} onChange={setField('name')}
          placeholder="Add name… (required)" required />
      </label>
      <label className="field">
        <span className="field__label">Genre</span>
        <input value={form.genre} onChange={setField('genre')} placeholder="e.g. Punk (optional)" />
      </label>
      <CityPicker value={form.city} onChange={(city) => setForm((f) => ({ ...f, city }))} />
      <label className="field">
        <span className="field__label">Description</span>
        <textarea value={form.description} onChange={setField('description')}
          placeholder="Add description…" />
      </label>
      <PhotoManager label="Band photos (optional)" photos={photos} onChange={setPhotos} />
      <ContactField value={form.contacts}
        onChange={(contacts) => setForm((f) => ({ ...f, contacts }))} />
    </FormShell>
  )
}

export default AddBandPage
