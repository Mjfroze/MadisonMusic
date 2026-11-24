import { useState } from 'react'
import { useData } from '../context/DataContext'
import { useAdmin } from '../hooks/useAdmin'
import { deleteItem } from '../lib/admin'
import { errorMessage } from '../lib/requests'

// A red "Delete" button that ONLY admins see (everyone else gets nothing). It asks for
// confirmation, deletes the item right away (no request needed), and reloads the lists.
// Props: `kind` ('show', 'band' or 'venue'), `id`, `name` (shown in the confirmation),
// `onDeleted` (optional: what to do afterwards, e.g. leave the page).
function AdminDeleteButton({ kind, id, name, onDeleted }) {
  const { isAdmin } = useAdmin()
  const { shows, refresh } = useData()
  const [busy, setBusy] = useState(false)

  if (!isAdmin) return null

  const handleClick = async () => {
    // Deleting a band also deletes its shows (see lib/admin.js), so say how many.
    const bandShows = kind === 'band' ? shows.filter((s) => s.bandId === id).length : 0
    const extra = bandShows > 0 ? ` This also deletes its ${bandShows} show${bandShows === 1 ? '' : 's'}.` : ''
    if (!window.confirm(`Delete “${name}”?${extra} This can’t be undone.`)) return

    setBusy(true)
    try {
      await deleteItem(kind, id)
      await refresh()
      onDeleted?.()
    } catch (err) {
      console.error(err)
      alert(`Couldn’t delete. ${errorMessage(err)}`)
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
