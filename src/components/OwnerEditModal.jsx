import { useState } from 'react'
import ModalCard from './ModalCard'
import ContactField from './ContactField'
import CityPicker from './CityPicker'
import PhotoManager from './PhotoManager'
import HideCountsField from './HideCountsField'
import { errorMessage, submitRequest, uploadPhotos } from '../lib/requests'
import { photosOf } from '../utils/photos'
import { EMPTY_CONTACT, cleanContacts, contactProblem, contactsOf } from '../utils/contact'
import { showToast } from '../utils/toast'

// The band's / venue's own "Edit" popup, for the account that runs it (DetailPage.jsx).
// It changes the name, bio (description), genre (bands) or tags (venues), city, socials and
// photos (add, remove, replace, reorder, pick the cover) straight away, with no waiting for review. It still goes through a request (approved on the spot), so
// the change is listed in the history on the Admin and My Requests pages.
// Props: `kind` ('band' or 'venue'), `item` (the band / venue), `onClose`.
function OwnerEditModal({ kind, item, onClose }) {
  const isBand = kind === 'band'
  const [form, setForm] = useState({
    name: item.name ?? '',
    description: item.description ?? '',
    genre: item.genre ?? '',
    tags: (item.tags ?? []).join(', '),
    city: item.city ?? null,
    contacts: contactsOf(item).length ? contactsOf(item) : [EMPTY_CONTACT],
    hide_saves: Boolean(item.hide_saves), // "Hide Save Count"
  })
  // The photos being edited: each is { url, file } (file = a newly picked photo, still to upload).
  const original = photosOf(item)
  const [photos, setPhotos] = useState(() => original.map((url) => ({ url, file: null })))
  const photosChanged = photos.some((p) => p.file)
    || photos.length !== original.length || photos.some((p, i) => p.url !== original[i])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  // Only what actually changed is sent.
  const changes = () => {
    const next = {
      name: form.name.trim(),
      description: form.description.trim(),
      ...(isBand
        ? { genre: form.genre.trim() }
        : { tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) }),
      city: form.city,
    }
    const contacts = cleanContacts(form.contacts)
    next.contact = contacts.length ? contacts : null
    next.hide_saves = form.hide_saves
    const before = { ...item, hide_saves: Boolean(item.hide_saves), contact: cleanContacts(contactsOf(item)).length ? cleanContacts(contactsOf(item)) : null }
    return Object.fromEntries(Object.entries(next)
      .filter(([field, value]) => JSON.stringify(value) !== JSON.stringify(before[field] ?? (field === 'tags' ? [] : field === 'city' ? null : ''))))
  }

  const save = async () => {
    if (!form.name.trim()) return setError(`Your ${kind} needs a name.`)
    const problem = contactProblem(form.contacts)
    if (problem) return setError(problem)
    const data = changes()
    if (Object.keys(data).length === 0 && !photosChanged) return onClose()
    setBusy(true)
    setError('')
    try {
      // Info and photos are two separate requests (each shows in the request history).
      let autoApproved = true
      if (Object.keys(data).length > 0) {
        autoApproved = (await submitRequest({ kind, action: 'update', targetId: item.id, data })).autoApproved && autoApproved
      }
      if (photosChanged) {
        const urls = await uploadPhotos(photos)
        // `image` (the cover) is kept in step with `images` for anything that still reads it.
        autoApproved = (await submitRequest({
          kind, action: 'photo', targetId: item.id, data: { images: urls, image: urls[0] ?? null },
        })).autoApproved && autoApproved
      }
      showToast(autoApproved ? 'Saved' : 'Sent to the team for review', 'success')
      onClose()
    } catch (err) {
      setError(`Sorry, that didn’t save. ${errorMessage(err)}`)
      setBusy(false)
    }
  }

  return (
    <ModalCard title={`Edit ${item.name}`} kind={kind} onClose={onClose} onSubmit={save} busy={busy} error={error}>
      <label className="field">
        <span className="field__label">Name</span>
        <input value={form.name} onChange={setField('name')} />
      </label>
      <label className="field">
        <span className="field__label">Bio</span>
        <textarea value={form.description} onChange={setField('description')} />
      </label>
      {isBand ? (
        <label className="field">
          <span className="field__label">Genre</span>
          <input value={form.genre} onChange={setField('genre')} placeholder="Punk, Indie…" />
        </label>
      ) : (
        <label className="field">
          <span className="field__label">Tags</span>
          <input value={form.tags} onChange={setField('tags')} placeholder="Cozy, Food available (separate with commas)" />
        </label>
      )}
      <CityPicker value={form.city} onChange={(city) => setForm((f) => ({ ...f, city }))} />
      <ContactField value={form.contacts} onChange={(contacts) => setForm((f) => ({ ...f, contacts }))} />
      {/* The same photo grid as Add Photos: add, replace, remove, or make one the cover. */}
      <PhotoManager label={`Photos (${photos.length})`} photos={photos} onChange={setPhotos} />
      <HideCountsField kind={kind} value={form} onChange={(next) => setForm((f) => ({ ...f, hide_saves: next.hide_saves }))} />
    </ModalCard>
  )
}

export default OwnerEditModal
