// ==================================================
// AddShowPage: the form for requesting a new show. It sends a request that an
// admin approves on the Admin page; the show appears on the site after approval.
// ==================================================

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import PhotoManager from '../components/PhotoManager'
import { useData } from '../context/DataContext'
import { submitRequest, uploadPhotos } from '../lib/requests'
import { formatPrice } from '../utils/price'

function AddShowPage() {
  const navigate = useNavigate()
  // bands and venues fill the dropdown menus.
  const { bands, venues } = useData()

  const [form, setForm] = useState({
    bandId: '', venue: '', date: '', price: '', description: '',
  })
  // The photos picked so far: { url (preview), file } for each. The first one is the cover.
  const [photos, setPhotos] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      // Upload the photos first so the request can store their addresses.
      const images = await uploadPhotos(photos)
      await submitRequest({
        kind: 'show',
        action: 'new',
        // DATABASE column names, so approving can copy this straight into the table.
        data: {
          band_id: form.bandId,
          venue: form.venue,
          date: form.date,
          price: formatPrice(form.price) || 'Price unknown',
          description: form.description.trim(),
          images,
          image: images[0] ?? null, // the cover, for anything that still reads `image`
        },
      })
      alert('Thanks! Your show was sent to the Madison Music team for review.')
      navigate('/shows')
    } catch (err) {
      console.error(err)
      alert('Sorry, something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <FormShell title="Add Show" onSubmit={handleSubmit} submitLabel="Request New Show"
      submitDisabled={submitting}>
      <label className="field">
        <span className="field__label">Band</span>
        <select value={form.bandId} onChange={setField('bandId')} required>
          <option value="" disabled>Select a band…</option>
          {bands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </label>
      <label className="field">
        <span className="field__label">Venue</span>
        <select value={form.venue} onChange={setField('venue')} required>
          <option value="" disabled>Select a venue…</option>
          {venues.map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
        </select>
      </label>
      <label className="field">
        <span className="field__label">Date</span>
        <input type="date" value={form.date} onChange={setField('date')} required />
      </label>
      <label className="field">
        <span className="field__label">Ticket price</span>
        <input value={form.price} onChange={setField('price')}
          placeholder="e.g. $10 or Free (optional)" />
      </label>
      <label className="field">
        <span className="field__label">Description</span>
        <textarea value={form.description} onChange={setField('description')}
          placeholder="Add description… (optional)" />
      </label>
      <PhotoManager label="Show photos (optional)" photos={photos} onChange={setPhotos} />
    </FormShell>
  )
}

export default AddShowPage
