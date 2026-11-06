// ---------------------------------------------------------------------------
// AddShowPage: the form for adding a show. The Add Band and Add Venue pages follow the
// same recipe:
//   1. keep every field's value together in ONE state object (`form`),
//   2. update that object as the user types,
//   3. when the form is submitted, save the data and go to the matching list page.
// ---------------------------------------------------------------------------

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import ImageUpload from '../components/ImageUpload'
import { useData } from '../context/DataContext'

function AddShowPage() {
  const navigate = useNavigate()

  // bands and venues fill the dropdown menus; addShow saves the new show.
  const { bands, venues, addShow } = useData()

  // The form's current values. Empty text ('') means "not filled in yet"; image: null means "no picture".
  const [form, setForm] = useState({ bandId: '', venue: '', date: '', price: '', description: '', image: null })

  // setField('price') returns a function that handles typing in the price box.
  // When the user types, that function copies the whole form ({ ...f }) and replaces only the one
  // field we named ([field]: e.target.value). `e.target.value` is what's currently in the box.
  // This saves us from writing a separate handler for each input.
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  // Runs when the user presses the submit button.
  const handleSubmit = (e) => {
    // Browsers normally reload the page when a form is submitted. preventDefault() stops that.
    e.preventDefault()
    // TODO: send as a request for review instead of adding straight away
    // .trim() removes extra spaces. If the price is empty we store 'Price unknown' instead.
    addShow({ ...form, price: form.price.trim() || 'Price unknown' })
    // Jump to the Shows page so the user can see the new show.
    navigate('/shows')
  }

  return (
    // FormShell draws the gray card, title, red X, and the green submit button.
    <FormShell title="Add Show" onSubmit={handleSubmit} submitLabel="Request New Show">
      {/* Everything below goes inside the card. "value" + "onChange" together make a CONTROLLED
          input: React holds the value, and every keystroke updates it.
          `required` makes the browser refuse to submit while the field is empty. */}
      <label className="field">
        <span className="field__label">Band</span>
        <select value={form.bandId} onChange={setField('bandId')} required>
          {/* A disabled first option acts as a hint that can't be chosen. */}
          <option value="" disabled>Select a band…</option>
          {/* One option per band. `value` is what gets stored; the text between the tags is what people see. */}
          {bands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </label>
      <label className="field">
        <span className="field__label">Venue</span>
        <select value={form.venue} onChange={setField('venue')} required>
          <option value="" disabled>Select a venue…</option>
          {/* Shows store the venue's NAME, so the name is used as the value here. */}
          {venues.map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
        </select>
      </label>
      <label className="field">
        <span className="field__label">Date</span>
        {/* type="date" gives a date picker that produces "YYYY-MM-DD", the format the app uses. */}
        <input type="date" value={form.date} onChange={setField('date')} required />
      </label>
      <label className="field">
        <span className="field__label">Ticket price</span>
        <input value={form.price} onChange={setField('price')} placeholder="e.g. $10 or Free (optional)" />
      </label>
      <label className="field">
        <span className="field__label">Description</span>
        <textarea value={form.description} onChange={setField('description')} placeholder="Add description… (optional)" />
      </label>
      {/* The image picker reports a new image URL (or null) through onChange. */}
      <ImageUpload label="Show image (optional)" value={form.image} onChange={(image) => setForm((f) => ({ ...f, image }))} />
    </FormShell>
  )
}

export default AddShowPage