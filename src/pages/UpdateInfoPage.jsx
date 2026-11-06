// ==================================================
// UpdateInfoPage: the form for requesting changes to an existing show, band or venue.
// App.jsx draws it with kind="show", kind="band" or kind="venue".
// Fields start empty; only the ones the user fills in are changed.
// ==================================================

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import ItemSelect from '../components/ItemSelect'
import ContactField from '../components/ContactField'
import { useEditableItems } from '../hooks/useEditableItems'

function UpdateInfoPage({ kind }) {
  const navigate = useNavigate()
  
  const { label, items, nameOf, update } = useEditableItems(kind)
  const isShow = kind === 'show'

  const [form, setForm] = useState({
    id: '', description: '', price: '', contact: { type: 'Instagram', handle: '' },
  })
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    // Collect only the fields that were filled in.
    const changes = {}
    if (form.description.trim()) changes.description = form.description.trim()
    if (isShow && form.price.trim()) changes.price = form.price.trim()
    if (!isShow && form.contact.handle.trim()) {
      changes.contact = { ...form.contact, handle: form.contact.handle.trim() }
    }
    // TODO: send as a request for review instead of changing straight away
    update(form.id, changes)
    navigate(`/${kind}s/${form.id}`) // e.g. /venues/v6, that item's own page
  }

  return (
    <FormShell
      title={isShow ? 'Update Show Info' : 'Update Info/Contacts'}
      onSubmit={handleSubmit}
      submitLabel="Request Update"
    >
      <ItemSelect label={label} items={items} nameOf={nameOf} value={form.id}
        onChange={setField('id')} />
      <label className="field">
        <span className="field__label">Description</span>
        <textarea value={form.description} onChange={setField('description')}
          placeholder="Change description… (optional)" />
      </label>
      {/* Shows get a price field; bands and venues get a contact field. */}
      {isShow ? (
        <label className="field">
          <span className="field__label">Ticket price</span>
          <input value={form.price} onChange={setField('price')}
            placeholder="Change price… (optional)" />
        </label>
      ) : (
        <ContactField value={form.contact}
          onChange={(contact) => setForm((f) => ({ ...f, contact }))} />
      )}
    </FormShell>
  )
}

export default UpdateInfoPage
