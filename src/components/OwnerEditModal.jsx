import { useState } from 'react'
import ModalCard from './ModalCard'
import ContactField from './ContactField'
import CityPicker from './CityPicker'
import { errorMessage, submitRequest } from '../lib/requests'
import { EMPTY_CONTACT, cleanContacts, contactProblem, contactsOf } from '../utils/contact'
import { showToast } from '../utils/toast'

// The band's / venue's own "Edit" popup, for the account that runs it (DetailPage.jsx).
// It changes the name, bio (description), genre (bands) or tags (venues), city, and socials straight
// away, with no waiting for review. It still goes through a request (approved on the spot), so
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
  })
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
    const before = { ...item, contact: cleanContacts(contactsOf(item)).length ? cleanContacts(contactsOf(item)) : null }
    return Object.fromEntries(Object.entries(next)
      .filter(([field, value]) => JSON.stringify(value) !== JSON.stringify(before[field] ?? (field === 'tags' ? [] : field === 'city' ? null : ''))))
  }

  const save = async () => {
    if (!form.name.trim()) return setError(`Your ${kind} needs a name.`)
    const problem = contactProblem(form.contacts)
    if (problem) return setError(problem)
    const data = changes()
    if (Object.keys(data).length === 0) return onClose()
    setBusy(true)
    setError('')
    try {
      const { autoApproved } = await submitRequest({ kind, action: 'update', targetId: item.id, data })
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
    </ModalCard>
  )
}

export default OwnerEditModal
