// ==================================================
// AddPhotosPage: the "Add / remove photos" form for a show, band or venue.
// Pick an item and its CURRENT photos appear. You can add new ones, replace or remove
// existing ones, and choose the cover. Submitting sends the whole new list as a request;
// the item's photos only change after an admin approves it.
// The item can be chosen in advance with ?id=<id> in the URL (the "Manage photos" links do this).
// ==================================================

import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import FormShell from '../components/FormShell'
import { showToast } from '../utils/toast'
import ItemSelect from '../components/ItemSelect'
import SectionedForm from '../components/SectionedForm'
import PhotoManager from '../components/PhotoManager'
import { useEditableItems } from '../hooks/useEditableItems'
import { errorMessage, sentMessage, submitRequest, uploadPhotos } from '../lib/requests'
import { photosOf } from '../utils/photos'
import { useGoBack } from '../hooks/useGoBack'

function AddPhotosPage({ kind }) {
  // After submitting, go back to the screen this form was opened from (see useGoBack.js).
  const goBack = useGoBack()
  const [searchParams] = useSearchParams()
  const { label, items, nameOf } = useEditableItems(kind)
  const [id, setId] = useState(searchParams.get('id') ?? '')
  // The user's edits, remembered together with the item they belong to.
  const [edits, setEdits] = useState({ id: null, photos: [] })
  // Optional: why they're adding / removing photos (shown to whoever reviews the request).
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  // A problem to show in red in the form (instead of a browser alert), or '' for none.
  const [error, setError] = useState('')

  const item = items.find((x) => x.id === id)
  const original = photosOf(item) // the photos the item has right now
  // Until the user changes something for THIS item, the list is simply its current photos.
  // Picking a different item therefore starts fresh from that item's photos.
  const photos = edits.id === id ? edits.photos : original.map((url) => ({ url, file: null }))
  const setPhotos = (next) => setEdits({ id, photos: next })

  // A short summary of the changes, and whether there are any.
  const added = photos.filter((p) => p.file).length
  const removed = original.filter((url) => !photos.some((p) => p.url === url)).length
  const changed = photos.length !== original.length || photos.some((p, i) => p.url !== original[i])
  let summary = 'No changes yet.'
  if (added || removed) {
    summary = [added && `${added} new`, removed && `${removed} removed`].filter(Boolean).join(' · ')
  } else if (changed) {
    summary = 'New cover / order'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const urls = await uploadPhotos(photos)
      // `image` (the cover) is kept in step with `images` for anything that still reads it.
      const result = await submitRequest({
        kind, action: 'photo', targetId: id,
        data: { images: urls, image: urls[0] ?? null, ...(reason.trim() && { reason: reason.trim() }) },
      })
      showToast(sentMessage(result, 'photo changes'), 'success')
      goBack()
    } catch (err) {
      console.error(err)
      setError(`Sorry, that didn’t go through. ${errorMessage(err)}`)
      setSubmitting(false)
    }
  }

  return (
    <FormShell error={error} kind={kind} title={`${label} Photos`} onSubmit={handleSubmit}
      submitLabel="Request Photo Changes" className="settings add-show" submitDisabled={!item || !changed || submitting}>
      {/* A left column of links to each section, like the Add forms. */}
      <SectionedForm ariaLabel={`${label} Photos sections`} sections={[
        { id: 'item', label, single: true, content: (
          <ItemSelect label={label} items={items} nameOf={nameOf} value={id}
            onChange={(e) => setId(e.target.value)} />
        ) },
        { id: 'photos', label: 'Pictures', content: item ? (
          <>
            <PhotoManager label={`Photos (${photos.length})`} photos={photos} onChange={setPhotos} />
            <p className="photo-summary" aria-live="polite">{summary}</p>
          </>
        ) : (
          <p className="photo-summary">Choose a {label.toLowerCase()} to see its current photos.</p>
        ) },
        { id: 'reason', label: 'Reason (Optional)', navLabel: 'Reason', single: true, content: (
          <label className="field">
            <span className="field__label">Reason (Optional)</span>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for photo addition/removal" />
          </label>
        ) },
      ]} />
    </FormShell>
  )
}

export default AddPhotosPage
