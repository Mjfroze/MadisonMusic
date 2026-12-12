import { useState } from 'react'
import { useAdmin } from '../hooks/useAdmin'
import { errorMessage, submitRequest } from '../lib/requests'
import { showToast } from '../utils/toast'

// A red "Delete" button that ONLY admins see (everyone else gets nothing). It asks for
// confirmation, then deletes the item right away. It does this by sending a removal request
// that's approved on the spot (admins' requests always are), so the delete is listed in the
// request history like any other.
// Props: `kind` ('show', 'band' or 'venue'), `id`, `name` (shown in the confirmation),
// `onDeleted` (optional: what to do afterwards, e.g. leave the page).
function AdminDeleteButton({ kind, id, name, onDeleted }) {
  const { isAdmin } = useAdmin()
  const [busy, setBusy] = useState(false)

  if (!isAdmin) return null

  const handleClick = async () => {
    // Deleting a band keeps its shows; the band is just taken off them (see lib/admin.js).
    const extra = kind === 'band' ? ' Its shows stay on the site without this band.' : ''
    if (!window.confirm(`Delete “${name}”?${extra} This can’t be undone.`)) return

    setBusy(true)
    try {
      // submitRequest approves it at once (the deleting happens in lib/reviews.js) and reloads the lists.
      const { autoApproved } = await submitRequest({
        kind, action: 'delete', targetId: id, data: { reason: 'Deleted by an admin' },
      })
      if (!autoApproved) throw new Error('The removal was saved as a request but not approved.')
      onDeleted?.()
    } catch (err) {
      console.error(err)
      showToast(`Couldn’t delete. ${errorMessage(err)}`, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button type="button" className="button button--danger" onClick={handleClick} disabled={busy}>
      {busy ? 'Deleting…' : 'Delete'}
    </button>
  )
}

export default AdminDeleteButton
