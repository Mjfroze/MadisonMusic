// ==================================================
// UpdateInfoPage: the "Update Info" form for an existing show, band or venue.
// App.jsx draws it with kind="show", kind="band" or kind="venue".
// It has everything the matching Add form has, laid out the same way (a left column of section
// links, see SectionedForm.jsx):
//   band / venue: name, genre or tags, city, description, pictures, contacts, privacy
//   show:         bands, venue, date & time, price, description, pictures, privacy
// Picking the item fills every field with what it has now, so they can be edited. Only the
// fields that were changed are sent. Changed pictures go as their own photo request (like the
// Add / remove photos form), so the Admin page shows them the way it always has.
// The item can be chosen in advance with ?id=<id> in the URL.
// ==================================================

import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AddBubble from '../components/AddBubble'
import FormShell from '../components/FormShell'
import SectionedForm from '../components/SectionedForm'
import { newItemSections } from '../components/newItemSections'
import { showToast } from '../utils/toast'
import ItemSelect from '../components/ItemSelect'
import PriceInput from '../components/PriceInput'
import DateTimeField from '../components/DateTimeField'
import PhotoManager from '../components/PhotoManager'
import HideCountsField from '../components/HideCountsField'
import { EMPTY_CONTACT, contactProblem, contactsOf } from '../utils/contact'
import { itemFieldsData } from '../utils/newItem'
import { useData } from '../context/DataContext'
import { useEditableItems } from '../hooks/useEditableItems'
import { errorMessage, sentMessage, submitRequest, uploadPhotos } from '../lib/requests'
import { formatPrice } from '../utils/price'
import { joinDateTime } from '../utils/dates'
import { bandsOf } from '../utils/shows'
import { photosOf } from '../utils/photos'
import { useGoBack } from '../hooks/useGoBack'

// A saved price as the price box shows it: "$10" -> "10", "Free" -> "0", none -> "".
const priceToInput = (price) => {
  if (!price) return ''
  if (/^free$/i.test(price.trim())) return '0'
  return price.replace(/[^\d.]/g, '')
}

// The form's starting values for an item: what it has now.
function startingValues(kind, item, bands) {
  const photos = photosOf(item).map((url) => ({ url, file: null }))
  if (kind === 'show') {
    return {
      bandIds: bandsOf(item, bands).map((b) => b.id),
      venue: item.venue ?? '',
      date: item.date ?? '',
      time: item.time ?? null,
      price: priceToInput(item.price),
      description: item.description ?? '',
      photos,
      hide_saves: Boolean(item.hide_saves),
      hide_rsvps: Boolean(item.hide_rsvps),
    }
  }
  const contacts = contactsOf(item)
  return {
    name: item.name ?? '',
    genre: item.genre ?? '',
    tags: (item.tags ?? []).join(', '),
    description: item.description ?? '',
    city: item.city ?? null,
    contacts: contacts.length ? contacts : [EMPTY_CONTACT],
    photos,
    hide_saves: Boolean(item.hide_saves),
  }
}

// The fields (in database column names) that differ between `before` and `after`.
function changedFields(kind, before, after, item) {
  const changes = {}
  const differs = (a, b) => JSON.stringify(a ?? null) !== JSON.stringify(b ?? null)
  if (kind === 'show') {
    const ids = after.bandIds.filter(Boolean)
    if (differs(ids, before.bandIds)) {
      changes.band_ids = ids
      if (ids[0] !== item.bandId) changes.band_id = ids[0] ?? null
    }
    if (after.venue !== before.venue) changes.venue = after.venue
    if (after.date && joinDateTime(after.date, after.time) !== item.dateTime) changes.date = joinDateTime(after.date, after.time)
    if (after.price.trim() !== before.price.trim()) changes.price = after.price.trim() ? formatPrice(after.price) : null
    if (after.description.trim() !== before.description.trim()) changes.description = after.description.trim()
    if (after.hide_saves !== before.hide_saves) changes.hide_saves = after.hide_saves
    if (after.hide_rsvps !== before.hide_rsvps) changes.hide_rsvps = after.hide_rsvps
    return changes
  }
  const now = itemFieldsData(kind, after)
  const was = itemFieldsData(kind, before)
  for (const key of Object.keys(now)) if (differs(now[key], was[key])) changes[key] = now[key]
  if (after.hide_saves !== before.hide_saves) changes.hide_saves = after.hide_saves
  return changes
}

function UpdateInfoPage({ kind }) {
  // After submitting, go back to the screen this form was opened from (see useGoBack.js).
  const goBack = useGoBack()
  const [searchParams] = useSearchParams()
  const { label, items, nameOf } = useEditableItems(kind)
  const isShow = kind === 'show'
  const { bands, venues } = useData()

  const [id, setId] = useState(searchParams.get('id') ?? '')
  // The user's edits, remembered together with the item they belong to. Until something is
  // changed for THIS item, the form shows its current values (so picking another starts fresh).
  const [edits, setEdits] = useState({ id: null, value: null })
  const [submitting, setSubmitting] = useState(false)
  // A problem to show in red in the form (instead of a browser alert), or '' for none.
  const [error, setError] = useState('')

  const item = items.find((x) => x.id === id)
  const before = item ? startingValues(kind, item, bands) : null
  const value = edits.id === id && edits.value ? edits.value : before
  const setValue = (next) => setEdits({ id, value: next })
  const set = (field) => (e) => setValue({ ...value, [field]: e.target.value })

  const changes = item ? changedFields(kind, before, value, item) : {}
  const photosChanged = item
    ? JSON.stringify(value.photos.map((p) => p.url)) !== JSON.stringify(before.photos.map((p) => p.url))
    : false
  // A show needs a venue and a band in every dropdown; a band / venue needs its name.
  const showDone = !value || (isShow ? value.bandIds.every(Boolean) && value.venue : value.name.trim() !== '')
  const ready = Boolean(item) && showDone && (Object.keys(changes).length > 0 || photosChanged)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!isShow && contactProblem(value.contacts)) {
      setError(contactProblem(value.contacts))
      return
    }
    setSubmitting(true)
    try {
      let result = { autoApproved: true }
      if (Object.keys(changes).length > 0) {
        result = await submitRequest({ kind, action: 'update', targetId: id, data: changes })
      }
      if (photosChanged) {
        const urls = await uploadPhotos(value.photos)
        // `image` (the cover) is kept in step with `images` for anything that still reads it.
        const photoResult = await submitRequest({ kind, action: 'photo', targetId: id, data: { images: urls, image: urls[0] ?? null } })
        result = { autoApproved: result.autoApproved && photoResult.autoApproved }
      }
      showToast(sentMessage(result, 'update'), 'success')
      goBack()
    } catch (err) {
      console.error(err)
      setError(`Sorry, that didn’t go through. ${errorMessage(err)}`)
      setSubmitting(false)
    }
  }

  // The first section: which show / band / venue to update.
  const chooser = {
    id: 'item', label, single: true,
    content: (
      <ItemSelect label={label} items={items} nameOf={nameOf} value={id}
        onChange={(e) => setId(e.target.value)} />
    ),
  }

  let sections = [chooser]
  if (item && !isShow) {
    // The same sections as Add Band / Add Venue, filled in with what it has now.
    sections = [chooser, ...newItemSections(kind, value, setValue)]
  } else if (item) {
    // A band can be in only one dropdown at a time.
    const isFree = (bandId, row) => !value.bandIds.some((x, i) => i !== row && x === bandId)
    const setBandAt = (row, bandId) => setValue({ ...value, bandIds: value.bandIds.map((x, i) => (i === row ? bandId : x)) })
    const removeBandAt = (row) => setValue({ ...value, bandIds: value.bandIds.filter((_, i) => i !== row) })
    // Like Add Show: "Add another band" only once every dropdown has a band.
    const canAddBand = value.bandIds.every(Boolean) && bands.some((b) => isFree(b.id, -1))
    sections = [
      chooser,
      { id: 'bands', label: 'Bands', content: (
        <div className="field">
          {value.bandIds.length === 0 && <p className="field__note">No bands yet.</p>}
          {value.bandIds.map((bandId, i) => (
            <div key={i} className="band-row">
              <select value={bandId} onChange={(e) => setBandAt(i, e.target.value)} required
                aria-label={`Band ${i + 1}`}>
                <option value="" disabled>Select a band…</option>
                {bands.filter((b) => isFree(b.id, i)).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <button type="button" className="band-row__remove" onClick={() => removeBandAt(i)}
                aria-label={`Take band ${i + 1} off the show`}>×</button>
            </div>
          ))}
          {canAddBand && (
            <AddBubble onClick={() => setValue({ ...value, bandIds: [...value.bandIds, ''] })}>
              {value.bandIds.length ? 'Add another band' : 'Add a band'}
            </AddBubble>
          )}
        </div>
      ) },
      { id: 'venue', label: 'Venue', single: true, content: (
        <label className="field">
          <span className="field__label">Venue</span>
          <select value={value.venue} onChange={set('venue')} required>
            <option value="" disabled>Select a venue…</option>
            {/* Keeps the show's current venue choosable even if it isn't in the list. */}
            {before.venue && !venues.some((v) => v.name === before.venue) && <option value={before.venue}>{before.venue}</option>}
            {venues.map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
          </select>
        </label>
      ) },
      { id: 'date', label: 'Date & Time', single: true, content: (
        <DateTimeField key={id} date={value.date} time={value.time}
          onChange={({ date, time }) => setValue({ ...value, date, time })} />
      ) },
      { id: 'price', label: 'Price', single: true, content: (
        <PriceInput value={value.price} onChange={(price) => setValue({ ...value, price })} />
      ) },
      { id: 'description', label: 'Description', single: true, content: (
        <label className="field">
          <span className="field__label">Description</span>
          <textarea value={value.description} onChange={set('description')} placeholder="Add description…" />
        </label>
      ) },
      { id: 'photos', label: 'Pictures', content: (
        <PhotoManager label={`Show photos (${value.photos.length})`} photos={value.photos}
          onChange={(photos) => setValue({ ...value, photos })} />
      ) },
      { id: 'counts', label: 'Privacy', content: (
        <HideCountsField kind="show" value={value}
          onChange={(next) => setValue({ ...value, hide_saves: next.hide_saves, hide_rsvps: next.hide_rsvps })} />
      ) },
    ]
  }

  return (
    <FormShell error={error}
      kind={kind}
      title={`Update ${label} Info`}
      onSubmit={handleSubmit}
      submitLabel="Request Update"
      className="settings add-show"
      submitDisabled={!ready || submitting}
    >
      <SectionedForm ariaLabel={`Update ${label} Info sections`} sections={sections} />
    </FormShell>
  )
}

export default UpdateInfoPage
