// ==================================================
// AddShowPage: the form for requesting a new show. It sends a request that an
// admin approves on the Admin page; the show appears on the site after approval.
// ==================================================

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import ImageUpload from '../components/ImageUpload'
import { useData } from '../context/DataContext'
import { submitRequest, uploadPhoto } from '../lib/requests'
import { formatPrice } from '../utils/price'

function AddShowPage() {
  const navigate = useNavigate()
  // bands and venues fill the dropdown menus.
  const { bands, venues } = useData()

  // image = the preview address; imageFile = the actual file to upload.
  const [form, setForm] = useState({
    bandId: '', venue: '', date: '', price: '', description: '', image: null, imageFile: null,
  })
  const [submitting, setSubmitting] = useState(false)
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      // Upload the photo first (if there is one) so the request can store its address.
      const image = form.imageFile ? await uploadPhoto(form.imageFile) : null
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
          image,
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
      <ImageUpload label="Show image (optional)" value={form.image}
        onChange={(image, imageFile) => setForm((f) => ({ ...f, image, imageFile }))} />
    </FormShell>
  )
}

export default AddShowPage
