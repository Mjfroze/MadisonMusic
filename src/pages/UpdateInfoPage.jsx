// ==================================================
// UpdateInfoPage: the form for requesting changes to an existing show, band or venue.
// App.jsx draws it with kind="show", kind="band" or kind="venue".
// Fields start empty; only the ones the user fills in are sent.
// For a show, "+ Add band" adds band dropdowns; the request then carries the show's full new
// band list (band_ids), so approving it on the Admin page puts the bands on the show.
// ==================================================

import { useState } from 'react'
import AddBubble from '../components/AddBubble'
import FormShell from '../components/FormShell'
import { showToast } from '../utils/toast'
import ItemSelect from '../components/ItemSelect'
import PriceInput from '../components/PriceInput'
import ContactField from '../components/ContactField'
import CityPicker from '../components/CityPicker'
import DateTimeField from '../components/DateTimeField'
import { EMPTY_CONTACT, cleanContacts, contactProblem, contactsOf } from '../utils/contact'
import { useData } from '../context/DataContext'
import { useEditableItems } from '../hooks/useEditableItems'
import { errorMessage, sentMessage, submitRequest } from '../lib/requests'
import { formatPrice } from '../utils/price'
import { joinDateTime } from '../utils/dates'
import { bandNamesOf, bandsOf } from '../utils/shows'
import { useGoBack } from '../hooks/useGoBack'
import HideCountsField from '../components/HideCountsField'

function UpdateInfoPage({ kind }) {
  // After submitting, go back to the screen this form was opened from (see useGoBack.js).
  const goBack = useGoBack()
  const { label, items, nameOf } = useEditableItems(kind)
  const isShow = kind === 'show'
  const { bands } = useData()

  const [form, setForm] = useState({
    id: '', description: '', price: '', contacts: [EMPTY_CONTACT], city: null,
    date: '', time: null, // shows only: starts as the show's current date and time
    hide_saves: false, hide_rsvps: false, // "Hide Save Count" / "Hide RSVP Count", as they are now
  })
  // Bands to add to the chosen show, one entry per dropdown ('' = not picked yet).
  const [addedBands, setAddedBands] = useState([])
  const [submitting, setSubmitting] = useState(false)
  // A problem to show in red in the form (instead of a browser alert), or '' for none.
  const [error, setError] = useState('')
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  // The show picked in the first dropdown, and the bands it already has.
  const selectedShow = isShow ? items.find((s) => s.id === form.id) : undefined
  // (bandsOf skips any band that no longer exists, so a deleted band isn't sent back.)
  const currentBandIds = bandsOf(selectedShow, bands).map((b) => b.id)
  // Bands that could still be added: not on the show and not picked in another dropdown.
  const isAvailable = (id) => !currentBandIds.includes(id) && !addedBands.includes(id)
  const canAddBand = bands.some((b) => isAvailable(b.id))

  // Picking a different item starts the added bands over (they were chosen for the old show),
  // and fills Description and Contacts with what that item has now, so they can be edited.
  const chooseItem = (e) => {
    const item = items.find((x) => x.id === e.target.value)
    const current = contactsOf(item)
    setForm((f) => ({
      ...f,
      id: e.target.value,
      description: item?.description ?? '',
      contacts: current.length ? current : [EMPTY_CONTACT],
      city: item?.city ?? null,
      date: item?.date ?? '',
      time: item?.time ?? null,
      hide_saves: Boolean(item?.hide_saves),
      hide_rsvps: Boolean(item?.hide_rsvps),
    }))
    setAddedBands([])
  }
  const setAddedAt = (index, id) => setAddedBands((ids) => ids.map((x, i) => (i === index ? id : x)))
  const removeAddedAt = (index) => setAddedBands((ids) => ids.filter((_, i) => i !== index))

  // Collects only the fields that were actually changed. Used to grey out the submit button
  // until there's something to send, and to build the request itself.
  const collectChanges = () => {
    const changes = {}
    // Description: send it only if it was changed from the current one (and isn't blank).
    const currentItem = items.find((x) => x.id === form.id)
    const newDescription = form.description.trim()
    if (newDescription && newDescription !== (currentItem?.description ?? '').trim()) {
      changes.description = newDescription
    }
    if (isShow && form.price.trim()) changes.price = formatPrice(form.price)
    // Date & time: the time is saved inside the date ("2026-12-20T19:30"); only if it changed.
    if (isShow && currentItem && form.date && joinDateTime(form.date, form.time) !== currentItem.dateTime) {
      changes.date = joinDateTime(form.date, form.time)
    }
    // New bands: send the show's WHOLE band list (current bands first, then the new ones), so
    // approving the request can copy it straight onto the show.
    const newBands = [...new Set(addedBands.filter(Boolean))]
    if (isShow && newBands.length > 0) {
      const allBands = [...currentBandIds, ...newBands]
      changes.band_ids = allBands
      // A show with no band yet (its bands were deleted) gets the first new band as headliner.
      if (selectedShow?.bandId !== allBands[0]) changes.band_id = allBands[0]
    }
    // Hide Save Count / Hide RSVP Count: only if switched.
    if (currentItem && form.hide_saves !== Boolean(currentItem.hide_saves)) changes.hide_saves = form.hide_saves
    if (isShow && currentItem && form.hide_rsvps !== Boolean(currentItem.hide_rsvps)) changes.hide_rsvps = form.hide_rsvps
    // City: only if a different one was picked.
    if (!isShow && form.id && JSON.stringify(form.city ?? null) !== JSON.stringify(currentItem?.city ?? null)) {
      changes.city = form.city
    }
    // Contacts: send the whole new list, but only if it differs from what the item has now.
    if (!isShow) {
      const newContacts = cleanContacts(form.contacts)
      const before = contactsOf(items.find((x) => x.id === form.id))
      if (JSON.stringify(newContacts) !== JSON.stringify(cleanContacts(before))) {
        changes.contact = newContacts.length ? newContacts : null
      }
    }
    return changes
  }
  const changes = collectChanges()
  // Ready to send once an item is picked, every added-band dropdown has a band, and at least
  // one thing was changed.
  const ready = Boolean(form.id) && !addedBands.some((id) => !id) && Object.keys(changes).length > 0

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!isShow && contactProblem(form.contacts)) {
      setError(contactProblem(form.contacts))
      return
    }
    setSubmitting(true)
    try {
      const result = await submitRequest({ kind, action: 'update', targetId: form.id, data: changes })
      showToast(sentMessage(result, 'update'), 'success')
      goBack()
    } catch (err) {
      console.error(err)
      setError(`Sorry, that didn’t go through. ${errorMessage(err)}`)
      setSubmitting(false)
    }
  }

  return (
    <FormShell error={error}
      kind={kind}
      title={isShow ? 'Update Show Info' : 'Update Info/Contacts'}
      onSubmit={handleSubmit}
      submitLabel="Request Update"
      submitDisabled={!ready || submitting}
    >
      <ItemSelect label={label} items={items} nameOf={nameOf} value={form.id}
        onChange={chooseItem} />
      {isShow && selectedShow && (
        <div className="field">
          <span className="field__label">Bands</span>
          <p className="field__note">Currently: {bandNamesOf(selectedShow, bands)}</p>
          {addedBands.map((bandId, i) => (
            <div key={i} className="band-row">
              <select value={bandId} onChange={(e) => setAddedAt(i, e.target.value)} required
                aria-label={`New band ${i + 1}`}>
                <option value="" disabled>Select a band to add…</option>
                {bands
                  .filter((b) => b.id === bandId || isAvailable(b.id))
                  .map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <button type="button" className="band-row__remove" onClick={() => removeAddedAt(i)}
                aria-label={`Don’t add band ${i + 1}`}>×</button>
            </div>
          ))}
          {canAddBand && (
            <AddBubble onClick={() => setAddedBands((ids) => [...ids, ''])}>Add band</AddBubble>
          )}
        </div>
      )}
      <label className="field">
        <span className="field__label">Description</span>
        <textarea value={form.description} onChange={setField('description')}
          placeholder="Change description… (optional)" />
      </label>
      {isShow && form.id && (
        <DateTimeField key={form.id} date={form.date} time={form.time}
          onChange={({ date, time }) => setForm((f) => ({ ...f, date, time }))} />
      )}
      {isShow ? (
        <PriceInput value={form.price} placeholder="New price… (optional)"
          onChange={(price) => setForm((f) => ({ ...f, price }))} />
      ) : (
        <>
          {form.id && <CityPicker value={form.city} onChange={(city) => setForm((f) => ({ ...f, city }))} />}
          <ContactField value={form.contacts}
            onChange={(contacts) => setForm((f) => ({ ...f, contacts }))} />
        </>
      )}
      {form.id && (
        <HideCountsField kind={kind} value={form}
          onChange={(next) => setForm((f) => ({ ...f, hide_saves: next.hide_saves, hide_rsvps: next.hide_rsvps }))} />
      )}
    </FormShell>
  )
}

export default UpdateInfoPage
