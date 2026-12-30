// ==================================================
// AddShowPage: the form for requesting a new show. It sends a request that an admin approves on
// the Admin page; the show appears on the site after approval.
//
// The band or venue isn't on the site yet? Its "+ Add" button opens the Add Band / Add Venue
// fields right inside this form. On submit, each new band / venue is sent as its OWN request
// (so the team can approve or deny it separately), and the show request lists them as
// "waiting". The database fills each one into the show once it's approved, whichever is
// approved first (see part 4 of supabase/pending_changes.sql).
//
// The form is long, so a left column of links jumps between its sections, like Settings.
// ==================================================

import { useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import AddBubble from '../components/AddBubble'
import FormShell from '../components/FormShell'
import NewItemFields from '../components/NewItemFields'
import SectionedForm from '../components/SectionedForm'
import { showToast } from '../utils/toast'
import PhotoManager from '../components/PhotoManager'
import PriceInput from '../components/PriceInput'
import DateTimeField from '../components/DateTimeField'
import HideCountsField from '../components/HideCountsField'
import { useData } from '../context/DataContext'
import { errorMessage, sentMessage, submitRequest, uploadPhotos } from '../lib/requests'
import { emptyItem, itemProblem, itemRequestData } from '../utils/newItem'
import { formatPrice } from '../utils/price'
import { joinDateTime } from '../utils/dates'
import { useGoBack } from '../hooks/useGoBack'


// The plus-in-a-circle "+ Add" button beside a dropdown.
function PlusAdd({ onClick, label }) {
  return (
    <button type="button" className="plus-add" onClick={onClick} aria-label={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="plus-add__icon">
        <circle cx="12" cy="12" r="11" fill="currentColor" />
        <path d="M12 7v10M7 12h10" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      Add
    </button>
  )
}

// One brand-new band / venue being added inside the show form: a tinted box with its fields.
// `onBack` puts the dropdown back ("Pick from the list instead").
function NewItemBox({ kind, value, onChange, onBack, title }) {
  return (
    <div className={`new-item new-item--${kind}`}>
      <div className="new-item__header">
        <strong>{title}</strong>
        <button type="button" className="new-item__back" onClick={onBack}>Pick from the list instead</button>
      </div>
      <p className="new-item__note">
        This sends a separate request to add this {kind} to Madison Music. It shows on the show once the team approves it.
      </p>
      <NewItemFields kind={kind} value={value} onChange={onChange} autoFocusName />
    </div>
  )
}

function AddShowPage() {
  // After submitting, go back to the screen this form was opened from (see useGoBack.js).
  const goBack = useGoBack()
  // bands and venues fill the dropdown menus.
  const { bands, venues } = useData()

  // Opened from a calendar day's "+ Add show?" button: that day is filled in.
  const location = useLocation()
  const [form, setForm] = useState({ venue: '', date: location.state?.date ?? '', time: null, price: '', description: '', hide_saves: false, hide_rsvps: false })
  // The bands, in order (the first is the headliner). Each is either picked from the list
  // (id) or brand new (item, from emptyItem()). `key` only keeps React's rows apart.
  const nextKey = useRef(1)
  const [lineup, setLineup] = useState([{ key: 0, id: '', item: null }])
  // A brand-new venue (from emptyItem()), or null when it's picked from the list.
  const [newVenue, setNewVenue] = useState(null)
  // The photos picked so far: { url (preview), file } for each. The first one is the cover.
  const [photos, setPhotos] = useState([])
  const [submitting, setSubmitting] = useState(false)
  // A problem to show in red in the form (instead of a browser alert), or '' for none.
  const [error, setError] = useState('')
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const updateRow = (key, change) => setLineup((rows) => rows.map((r) => (r.key === key ? { ...r, ...change } : r)))
  const removeRow = (key) => setLineup((rows) => rows.filter((r) => r.key !== key))
  const addRow = () => setLineup((rows) => [...rows, { key: nextKey.current++, id: '', item: null }])

  // A row is done once a band is picked, or a new band has its name.
  const rowDone = (r) => (r.item ? r.item.name.trim() !== '' : r.id !== '')
  // "Add another band" only shows once every band so far is done, so there's never more than
  // one empty dropdown at a time.
  const canAddBand = lineup.every(rowDone)
  const venueDone = newVenue ? newVenue.name.trim() !== '' : form.venue !== ''

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    // Each new band / venue's contacts need their type picked.
    const problem = [...lineup.filter((r) => r.item).map((r) => r.item), ...(newVenue ? [newVenue] : [])]
      .map(itemProblem).find(Boolean)
    if (problem) {
      setError(problem)
      return
    }
    setSubmitting(true)
    try {
      // 1. Each new band / venue goes in first as its own request, with a random "link" code
      //    that ties it to this show. (If it's approved on the spot, e.g. for an admin, it's
      //    already on the site when the show arrives, and the show picks it up straight away.)
      const sendNew = async (kind, item) => {
        const link = crypto.randomUUID()
        const result = await submitRequest({ kind, action: 'new', data: { ...(await itemRequestData(kind, item)), request_link: link } })
        return { link, name: item.name.trim(), result }
      }
      const entries = []
      for (const row of lineup) {
        if (row.item) entries.push(await sendNew('band', row.item))
        else if (row.id) entries.push({ id: row.id })
      }
      const venueEntry = newVenue ? await sendNew('venue', newVenue) : null

      // 2. The show. Without anything new it's a plain request, exactly as before.
      const existing = [...new Set(entries.filter((x) => x.id).map((x) => x.id))]
      const waiting = venueEntry || entries.some((x) => x.link)
        ? {
            lineup: entries.map((x) => (x.id ? { id: x.id } : { link: x.link, name: x.name })),
            venue: venueEntry ? { link: venueEntry.link, name: venueEntry.name } : null,
          }
        : null
      const images = await uploadPhotos(photos)
      const result = await submitRequest({
        kind: 'show',
        action: 'new',
        // DATABASE column names, so approving can copy this straight into the table.
        data: {
          band_id: existing[0] ?? null,
          // Only shows with several bands use band_ids (see src/utils/shows.js).
          ...(existing.length > 1 && { band_ids: existing }),
          venue: venueEntry ? null : form.venue,
          ...(waiting && { waiting }),
          date: joinDateTime(form.date, form.time), // the time rides along: "2026-12-20T19:30"
          price: formatPrice(form.price) || 'Price unknown',
          description: form.description.trim(),
          images,
          image: images[0] ?? null, // the cover, for anything that still reads `image`
          // "Hide Save Count" / "Hide RSVP Count": only sent when switched on.
          ...(form.hide_saves && { hide_saves: true }),
          ...(form.hide_rsvps && { hide_rsvps: true }),
        },
      })

      // The thank-you message: what was sent, and whether it's live yet.
      const newBands = entries.filter((x) => x.link).length
      const newParts = [
        newBands === 1 ? 'new band' : newBands > 1 ? `${newBands} new bands` : null,
        venueEntry ? 'new venue' : null,
      ].filter(Boolean)
      const newLive = entries.concat(venueEntry ?? []).every((x) => !x.link || x.result.autoApproved)
      const list = (parts) => (parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`)
      let message
      if (newParts.length === 0) message = sentMessage(result, 'show')
      else if (result.autoApproved && newLive) message = `Done! Your show and ${list(newParts)} are live.`
      else if (result.autoApproved) message = `Done! Your show is live. The ${list(newParts)} ${newBands + (venueEntry ? 1 : 0) > 1 ? 'were' : 'was'} sent to the team for review, and will show on it once approved.`
      else message = `Thanks! Your show and ${list(newParts)} were sent to the team for review.`
      showToast(message, 'success')
      goBack()
    } catch (err) {
      console.error(err)
      setError(`Sorry, that didn’t go through. ${errorMessage(err)}`)
      setSubmitting(false)
    }
  }

  return (
    <FormShell error={error} kind="show" title="Add Show" onSubmit={handleSubmit} submitLabel="Request New Show"
      className="settings add-show"
      submitDisabled={submitting || !venueDone || !form.date || !lineup.every(rowDone)}>
      {/* A left column of links to each section (see SectionedForm.jsx). */}
      <SectionedForm ariaLabel="Add Show sections" sections={[
          { id: 'bands', label: lineup.length > 1 ? 'Bands' : 'Band', navLabel: 'Bands', content: (
            <div className="field">
              {lineup.map((row, i) => {
                const label = i === 0 ? 'Headliner' : `Band ${i + 1}`
                const removeButton = lineup.length > 1 && (
                  <button type="button" className="band-row__remove" onClick={() => removeRow(row.key)}
                    aria-label={`Remove ${label.toLowerCase()}`}>×</button>
                )
                if (row.item) {
                  return (
                    <div key={row.key} className="band-row band-row--new">
                      <NewItemBox kind="band" title={`New band${lineup.length > 1 ? ` (${label.toLowerCase()})` : ''}`}
                        value={row.item} onChange={(item) => updateRow(row.key, { item })}
                        onBack={() => updateRow(row.key, { item: null })} />
                      {removeButton}
                    </div>
                  )
                }
                const pickedElsewhere = lineup.filter((r) => r.key !== row.key).map((r) => r.id)
                return (
                  <div key={row.key} className="band-row">
                    {/* A band already picked in another row isn't offered again. */}
                    <select value={row.id} onChange={(e) => updateRow(row.key, { id: e.target.value })} required
                      aria-label={label}>
                      <option value="" disabled>Select a band…</option>
                      {bands.filter((b) => !pickedElsewhere.includes(b.id))
                        .map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                    <PlusAdd label="Add a band that isn't listed" onClick={() => updateRow(row.key, { id: '', item: emptyItem() })} />
                    {removeButton}
                  </div>
                )
              })}
              {canAddBand && <AddBubble onClick={addRow}>Add another band</AddBubble>}
            </div>
          ) },

          { id: 'venue', label: 'Venue', content: newVenue ? (
            <NewItemBox kind="venue" title="New venue" value={newVenue} onChange={setNewVenue}
              onBack={() => setNewVenue(null)} />
          ) : (
            <div className="field band-row">
              <select value={form.venue} onChange={setField('venue')} required aria-label="Venue">
                <option value="" disabled>Select a venue…</option>
                {venues.map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
              </select>
              <PlusAdd label="Add a venue that isn't listed" onClick={() => { setForm((f) => ({ ...f, venue: '' })); setNewVenue(emptyItem()) }} />
            </div>
          ) },

          { id: 'date', label: 'Date & Time', content: (
            <DateTimeField date={form.date} time={form.time}
              onChange={({ date, time }) => setForm((f) => ({ ...f, date, time }))} />
          ), single: true },

          { id: 'price', label: 'Price', content: (
            <PriceInput value={form.price} onChange={(price) => setForm((f) => ({ ...f, price }))} />
          ), single: true },

          { id: 'description', label: 'Description', content: (
            <label className="field">
              <span className="visually-hidden">Description</span>
              <textarea value={form.description} onChange={setField('description')}
                placeholder="Add description… (optional)" />
            </label>
          ) },

          { id: 'photos', label: 'Pictures', content: (
            <PhotoManager label="Show photos (optional)" photos={photos} onChange={setPhotos} />
          ) },

          { id: 'counts', label: 'Privacy', content: (
            <HideCountsField kind="show" value={form} onChange={(next) => setForm((f) => ({ ...f, hide_saves: next.hide_saves, hide_rsvps: next.hide_rsvps }))} />
          ) },
      ]} />
    </FormShell>
  )
}

export default AddShowPage
