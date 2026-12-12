import { useState } from 'react'
import { Link } from 'react-router-dom'
import ModalCard from './ModalCard'
import ConfirmDialog from './ConfirmDialog'
import { useData } from '../context/DataContext'
import { errorMessage, submitRequest } from '../lib/requests'
import { bandsOf } from '../utils/shows'
import { showToast } from '../utils/toast'

// The venue's "Edit bill" popup (ShowDetailPage): every band playing the show, each linking to
// its page, with a red "Remove from show" button. Removing asks "Are you sure…?" first.
// The removal is a request approved on the spot, so it shows in the request history, where it
// can be undone.
// Props: `show`, `onClose`.
function EditBillModal({ show, onClose }) {
  const { bands } = useData()
  const lineup = bandsOf(show, bands)
  // The band waiting on the "Are you sure?" popup.
  const [removing, setRemoving] = useState(null)

  const remove = async (band) => {
    try {
      const { autoApproved } = await submitRequest({
        kind: 'show', action: 'remove_band', targetId: show.id, data: { band_id: band.id },
      })
      showToast(autoApproved ? `${band.name} was removed from this show` : 'Sent to the team for review', 'success')
      setRemoving(null)
    } catch (err) {
      showToast(`Couldn’t remove ${band.name}. ${errorMessage(err)}`, 'error')
    }
  }

  return (
    <>
      {/* Hidden while the "Are you sure?" popup is up, so Escape only closes that one. */}
      {!removing && (
      <ModalCard title="Edit bill" kind="show" onClose={onClose}>
        {lineup.length === 0 ? (
          <p className="empty-note">No bands currently announced</p>
        ) : (
          <ul className="bill">
            {lineup.map((band) => (
              <li key={band.id} className="bill__row">
                <Link to={`/bands/${band.id}`} className="bill__name" onClick={onClose}>{band.name}</Link>
                <button type="button" className="button button--danger bill__remove" onClick={() => setRemoving(band)}>
                  Remove from show <span aria-hidden="true">✕</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </ModalCard>
      )}
      {removing && (
        <ConfirmDialog danger
          message={`Are you sure you want to remove ${removing.name} from this show?`}
          onConfirm={() => remove(removing)}
          onCancel={() => setRemoving(null)} />
      )}
    </>
  )
}

export default EditBillModal
