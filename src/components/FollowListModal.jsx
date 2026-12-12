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

  return (
    <div className="modal-backdrop modal-backdrop--center" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="contact-modal follow-list" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <button type="button" className="contact-modal__close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
        <h2 id={titleId} className="help-modal__title">{isFollowing ? 'Following' : 'Followers'}</h2>

        {searching ? (
          <p className="follow-list__empty">Placeholder</p>
        ) : people.length === 0 ? (
          <p className="follow-list__empty">
            {isFollowing ? (
              <>Following no accounts,{' '}
                <button type="button" className="contact-modal__email" onClick={() => setSearching(true)}>search here</button>
              </>
            ) : 'No followers'}
          </p>
        ) : (
          <ul className="follow-list__list">
            {people.map((p) => (
              <li key={p.id} className="follow-list__row">
                <Avatar src={p.photo} size={32} />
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
