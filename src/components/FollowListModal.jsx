import { useId, useRef, useState } from 'react'
import { useOverlay } from '../hooks/useOverlay'
import Avatar from './Avatar'

// The popup behind "Following: X" / "Followers: X" on the profile: one row per account, its
// picture on the left and username on the right. It closes with the X, Escape or a click outside.
// Props:
//   which    - 'following' or 'followers'
//   people   - the accounts: [{ id, username, photo }]
//   onClose
function FollowListModal({ which, people, onClose }) {
  const titleId = useId()
  const ref = useRef(null)
  useOverlay(true, onClose, ref)
  // "Search here" will find accounts to follow later; for now it shows a placeholder.
  const [searching, setSearching] = useState(false)
  const isFollowing = which === 'following'

  const emptyIcon = (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="follow-list__icon">
      <circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M12 12.2a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Zm-5.6 6.4c.6-2.6 2.9-4.3 5.6-4.3s5 1.7 5.6 4.3"
        fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )

  // Laid out like Instagram's follower list: a centered title with a thin line under it, then
  // compact rows (small round picture, username beside it).
  return (
    <div className="modal-backdrop modal-backdrop--center" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="follow-list" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="follow-list__header">
          <h2 id={titleId} className="follow-list__title">{isFollowing ? 'Following' : 'Followers'}</h2>
          <button type="button" className="follow-list__close" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {searching ? (
          <div className="follow-list__empty">{emptyIcon}<p>Placeholder</p></div>
        ) : people.length === 0 ? (
          <div className="follow-list__empty">
            {emptyIcon}
            <p>
              {isFollowing ? (
                <>Following no accounts,{' '}
                  <button type="button" className="follow-list__link" onClick={() => setSearching(true)}>search here</button>
                </>
              ) : 'No followers'}
            </p>
          </div>
        ) : (
          <ul className="follow-list__list">
            {people.map((p) => (
              <li key={p.id} className="follow-list__row">
                <Avatar src={p.photo} size={44} />
                <span className="follow-list__name">{p.username}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default FollowListModal
