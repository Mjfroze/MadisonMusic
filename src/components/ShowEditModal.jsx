import { useState } from 'react'
import ModalCard from './ModalCard'
import PhotoManager from './PhotoManager'
import PriceInput from './PriceInput'
import DateTimeField from './DateTimeField'
import HideCountsField from './HideCountsField'
import { errorMessage, submitRequest, uploadPhotos } from '../lib/requests'
import { formatPrice } from '../utils/price'
import { joinDateTime } from '../utils/dates'
import { photosOf } from '../utils/photos'
import { showToast } from '../utils/toast'

// The venue's "Edit show" popup, for the account that runs the show's venue (ShowDetailPage).
// Changes the date and time, price, description and photos straight away.
// Like the band/venue Edit popup, it goes through a request that's approved on the spot, so the
// change appears in the request history.
// Props: `show`, `onClose`.
function ShowEditModal({ show, onClose }) {
  const [form, setForm] = useState({
    date: show.date ?? '',
    time: show.time ?? null,
    // The box takes just the number ('$15' -> '15'); "Free" starts as 0.
    price: show.price === 'Free' ? '0' : (show.price ?? '').replace(/^\$/, ''),
    description: show.description ?? '',
    // "Hide Save Count" / "Hide RSVP Count"
    hide_saves: Boolean(show.hide_saves),
    hide_rsvps: Boolean(show.hide_rsvps),
  })
  const original = photosOf(show)
  const [photos, setPhotos] = useState(original.map((url) => ({ url, file: null })))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const save = async () => {
    if (!form.date) return setError('Pick the show’s date.')
    setBusy(true)
    setError('')
    try {
      const data = {}
      // The time is saved inside the date ("2026-12-20T19:30").
      const dateTime = joinDateTime(form.date, form.time)
      if (dateTime !== show.dateTime) data.date = dateTime
      const price = form.price.trim() ? formatPrice(form.price) : null
      if ((price ?? '') !== (show.price ?? '')) data.price = price
      if (form.description.trim() !== (show.description ?? '').trim()) data.description = form.description.trim()
      if (form.hide_saves !== Boolean(show.hide_saves)) data.hide_saves = form.hide_saves
      if (form.hide_rsvps !== Boolean(show.hide_rsvps)) data.hide_rsvps = form.hide_rsvps
      const photosChanged = photos.length !== original.length || photos.some((p, i) => p.file || p.url !== original[i])
      if (photosChanged) {
        const urls = await uploadPhotos(photos)
        data.images = urls
        data.image = urls[0] ?? null // the cover, for anything that still reads `image`
      }
      if (Object.keys(data).length === 0) return onClose()
      const { autoApproved } = await submitRequest({ kind: 'show', action: 'update', targetId: show.id, data })
      showToast(autoApproved ? 'Show updated' : 'Sent to the team for review', 'success')
      onClose()
    } catch (err) {
      setError(`Sorry, that didn’t save. ${errorMessage(err)}`)
      setBusy(false)
    }
  }

  return (
    <ModalCard title="Edit show" kind="show" onClose={onClose} onSubmit={save} busy={busy} error={error}>
      <DateTimeField date={form.date} time={form.time}
        onChange={({ date, time }) => setForm((f) => ({ ...f, date, time }))} />
      <label className="field">
        <span className="field__label">Price</span>
        <PriceInput value={form.price} onChange={(price) => setForm((f) => ({ ...f, price }))} />
      </label>
      <label className="field">
        <span className="field__label">Description</span>
        <textarea value={form.description} onChange={setField('description')} />
      </label>
      <PhotoManager label="Photos" photos={photos} onChange={setPhotos} />
      <HideCountsField kind="show" value={form}
        onChange={(next) => setForm((f) => ({ ...f, hide_saves: next.hide_saves, hide_rsvps: next.hide_rsvps }))} />
    </ModalCard>
  )
}

export default ShowEditModal
