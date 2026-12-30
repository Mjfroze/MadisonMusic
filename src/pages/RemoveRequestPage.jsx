// ==================================================
// RemoveRequestPage: the form for asking the team to take a show, band or venue off the site.
// Like the other forms, it only sends a REQUEST: nothing is removed until an admin
// approves it on the Admin page. A reason is required so the admin knows why.
// App.jsx draws it with kind="show", kind="band" or kind="venue".
// The item can be chosen in advance with ?id=<id> in the URL (the "Request removal" links do this).
// ==================================================

import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import FormShell from '../components/FormShell'
import { showToast } from '../utils/toast'
import ItemSelect from '../components/ItemSelect'
import SectionedForm from '../components/SectionedForm'
import { useEditableItems } from '../hooks/useEditableItems'
import { errorMessage, sentMessage, submitRequest } from '../lib/requests'
import { useGoBack } from '../hooks/useGoBack'

function RemoveRequestPage({ kind }) {
  // After submitting, go back to the screen this form was opened from (see useGoBack.js).
  const goBack = useGoBack()
  const [searchParams] = useSearchParams()
  const { label, items, nameOf } = useEditableItems(kind)
  const [id, setId] = useState(searchParams.get('id') ?? '')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  // A problem to show in red in the form (instead of a browser alert), or '' for none.
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const result = await submitRequest({ kind, action: 'delete', targetId: id, data: { reason: reason.trim() } })
      showToast(sentMessage(result, 'removal request', 'Done! It’s been removed.'), 'success')
      goBack()
    } catch (err) {
      console.error(err)
      setError(`Sorry, that didn’t go through. ${errorMessage(err)}`)
      setSubmitting(false)
    }
  }

  return (
    <FormShell error={error} kind={kind} title={`Remove a ${label}`} onSubmit={handleSubmit} submitLabel="Request Removal"
      className="settings add-show" submitDisabled={!id || !reason.trim() || submitting}>
      {/* A left column of links to each section, like the Add forms. */}
      <SectionedForm ariaLabel={`Remove a ${label} sections`} sections={[
        { id: 'item', label, single: true, content: (
          <ItemSelect label={label} items={items} nameOf={nameOf} value={id}
            onChange={(e) => setId(e.target.value)} />
        ) },
        { id: 'reason', label: 'Reason', content: (
          <>
            <label className="field">
              <span className="field__label">Why should it be removed? (required)</span>
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} required
                placeholder={kind === 'show'
                  ? 'e.g. The show was cancelled, or it’s listed twice'
                  : `e.g. The ${kind} closed, broke up, or is listed twice`} />
            </label>
            <p className="photo-summary">An admin will review this before anything is removed.</p>
          </>
        ) },
      ]} />
    </FormShell>
  )
}

export default RemoveRequestPage
