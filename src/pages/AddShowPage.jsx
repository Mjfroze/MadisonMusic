// ==================================================
// AddShowPage: the form for requesting a new show. It sends a request that an
// admin approves on the Admin page; the show appears on the site after approval.
// ==================================================

import { useState } from 'react'
import AddBubble from '../components/AddBubble'
import FormShell from '../components/FormShell'
import { showToast } from '../utils/toast'
import PhotoManager from '../components/PhotoManager'
import PriceInput from '../components/PriceInput'
import DateTimeField from '../components/DateTimeField'
import { useData } from '../context/DataContext'
import { errorMessage, sentMessage, submitRequest, uploadPhotos } from '../lib/requests'
import { formatPrice } from '../utils/price'
import { joinDateTime } from '../utils/dates'
import { useGoBack } from '../hooks/useGoBack'

function AddShowPage() {
  // After submitting, go back to the screen this form was opened from (see useGoBack.js).
  const goBack = useGoBack()
  // bands and venues fill the dropdown menus.
  const { bands, venues } = useData()

  const [form, setForm] = useState({
    venue: '', date: '', time: null, price: '', description: '',
  })
  // One entry per band dropdown. The first band is the headliner. '' means "not picked yet".
  const [bandIds, setBandIds] = useState([''])
  // The photos picked so far: { url (preview), file } for each. The first one is the cover.
  const [photos, setPhotos] = useState([])
  const [submitting, setSubmitting] = useState(false)
  // A problem to show in red in the form (instead of a browser alert), or '' for none.
  const [error, setError] = useState('')
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const setBandAt = (index, id) => setBandIds((ids) => ids.map((x, i) => (i === index ? id : x)))
  const addBand = () => setBandIds((ids) => [...ids, ''])
  const removeBandAt = (index) => setBandIds((ids) => ids.filter((_, i) => i !== index))
  // Only offer "add another" while there are bands left that haven't been picked.
  const canAddBand = bandIds.length < bands.length

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    // The picked bands, in order, without blanks or repeats.
    const chosenBands = [...new Set(bandIds.filter(Boolean))]
    setSubmitting(true)
    try {
      // Upload the photos first so the request can store their addresses.
      const images = await uploadPhotos(photos)
      const result = await submitRequest({
        kind: 'show',
        action: 'new',
        // DATABASE column names, so approving can copy this straight into the table.
        data: {
          band_id: chosenBands[0],
          // Only shows with several bands use band_ids (see src/utils/shows.js).
          ...(chosenBands.length > 1 && { band_ids: chosenBands }),
          venue: form.venue,
          date: joinDateTime(form.date, form.time), // the time rides along: "2026-12-20T19:30"
          price: formatPrice(form.price) || 'Price unknown',
          description: form.description.trim(),
          images,
          image: images[0] ?? null, // the cover, for anything that still reads `image`
        },
      })
      showToast(sentMessage(result, 'show'), 'success')
      goBack()
    } catch (err) {
      console.error(err)
      setError(`Sorry, that didn’t go through. ${errorMessage(err)}`)
      setSubmitting(false)
    }
  }

  return (
    <FormShell error={error} kind="show" title="Add Show" onSubmit={handleSubmit} submitLabel="Request New Show"
      submitDisabled={submitting || !form.venue || !form.date || bandIds.some((id) => !id)}>
      <div className="field">
        <span className="field__label">
          {bandIds.length > 1 ? 'Bands' : 'Band'}
        </span>
        {bandIds.map((bandId, i) => (
          <div key={i} className="band-row">
            {/* A band already picked in another dropdown isn't offered again. */}
            <select value={bandId} onChange={(e) => setBandAt(i, e.target.value)} required
              aria-label={i === 0 ? 'Band' : `Band ${i + 1}`}>
              <option value="" disabled>Select a band…</option>
              {bands
                .filter((b) => b.id === bandId || !bandIds.includes(b.id))
                .map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            {i > 0 && (
              <button type="button" className="band-row__remove" onClick={() => removeBandAt(i)}
                aria-label={`Remove band ${i + 1}`}>×</button>
            )}
          </div>
        ))}
        {canAddBand && (
          <AddBubble onClick={addBand}>Add another band</AddBubble>
        )}
      </div>
      <label className="field">
        <span className="field__label">Venue</span>
        <select value={form.venue} onChange={setField('venue')} required>
          <option value="" disabled>Select a venue…</option>
          {venues.map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
        </select>
      </label>
      <DateTimeField date={form.date} time={form.time}
        onChange={({ date, time }) => setForm((f) => ({ ...f, date, time }))} />
      <PriceInput value={form.price} onChange={(price) => setForm((f) => ({ ...f, price }))} />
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
