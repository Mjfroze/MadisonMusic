// ==================================================
// UpdateInfoPage: the form for requesting changes to an existing show, band or venue.
// App.jsx draws it with kind="show", kind="band" or kind="venue".
// Fields start empty; only the ones the user fills in are sent.
// ==================================================

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormShell from '../components/FormShell'
import ItemSelect from '../components/ItemSelect'
import ContactField from '../components/ContactField'
import { useEditableItems } from '../hooks/useEditableItems'
import { submitRequest } from '../lib/requests'
import { formatPrice } from '../utils/price'

function UpdateInfoPage({ kind }) {
  const navigate = useNavigate()
  const { label, items, nameOf } = useEditableItems(kind)
  const isShow = kind === 'show'

  const [form, setForm] = useState({
    id: '', description: '', price: '', contact: { type: 'Instagram', handle: '' },
  })
  const [submitting, setSubmitting] = useState(false)
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    // Collect only the fields that were filled in.
    const changes = {}
    if (form.description.trim()) changes.description = form.description.trim()
    if (isShow && form.price.trim()) changes.price = formatPrice(form.price)
    if (!isShow && form.contact.handle.trim()) {
      changes.contact = { ...form.contact, handle: form.contact.handle.trim() }
    }
    if (Object.keys(changes).length === 0) {
      alert('Fill in at least one field to change.')
      return
    }
    setSubmitting(true)
    try {
      await submitRequest({ kind, action: 'update', targetId: form.id, data: changes })
      alert('Thanks! Your update was sent to the Madison Music team for review.')
      navigate(`/${kind}s/${form.id}`)
    } catch (err) {
      console.error(err)
      alert('Sorry, something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <FormShell
      title={isShow ? 'Update Show Info' : 'Update Info/Contacts'}
      onSubmit={handleSubmit}
      submitLabel="Request Update"
      submitDisabled={submitting}
    >
      <ItemSelect label={label} items={items} nameOf={nameOf} value={form.id}
        onChange={setField('id')} />
      <label className="field">
        <span className="field__label">Description</span>
        <textarea value={form.description} onChange={setField('description')}
          placeholder="Change description… (optional)" />
      </label>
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
