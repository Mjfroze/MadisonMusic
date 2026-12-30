// AddVenuePage: the form for requesting a new venue. It sends a request that an admin approves on
// the Admin page; the venue appears on the site after approval. The fields themselves are
// shared with the Add Show form's "+ Add" section (see NewItemFields.jsx).

import { useState } from 'react'
import FormShell from '../components/FormShell'
import SectionedForm from '../components/SectionedForm'
import { newItemSections } from '../components/newItemSections'
import { emptyItem, itemProblem, itemRequestData } from '../utils/newItem'
import { showToast } from '../utils/toast'
import { errorMessage, sentMessage, submitRequest } from '../lib/requests'
import { useGoBack } from '../hooks/useGoBack'

function AddVenuePage() {
  // After submitting, go back to the screen this form was opened from (see useGoBack.js).
  const goBack = useGoBack()
  const [item, setItem] = useState(emptyItem)
  const [submitting, setSubmitting] = useState(false)
  // A problem to show in red in the form (instead of a browser alert), or '' for none.
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const problem = itemProblem(item)
    if (problem) {
      setError(problem)
      return
    }
    setSubmitting(true)
    try {
      const result = await submitRequest({ kind: 'venue', action: 'new', data: await itemRequestData('venue', item) })
      showToast(sentMessage(result, 'venue'), 'success')
      goBack()
    } catch (err) {
      console.error(err)
      setError(`Sorry, that didn’t go through. ${errorMessage(err)}`)
      setSubmitting(false)
    }
  }

  return (
    <FormShell error={error} kind="venue" title="Add Venue" onSubmit={handleSubmit} submitLabel="Request New Venue"
      className="settings add-show" submitDisabled={submitting || !item.name.trim()}>
      {/* A left column of links to each section, like the Add Show form. */}
      <SectionedForm ariaLabel="Add Venue sections" sections={newItemSections('venue', item, setItem)} />
    </FormShell>
  )
}

export default AddVenuePage
