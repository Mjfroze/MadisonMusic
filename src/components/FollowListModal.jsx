import { useId, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useOverlay } from '../hooks/useOverlay'
import Avatar from './Avatar'

// The popup behind "Following: X" / "Followers: X" on the profile: one row per account, its
// picture on the left and username on the right (each opens that account's profile). It closes
// with the X, Escape or a click outside.
// Props:
//   which      - 'following' or 'followers'
//   people     - the accounts: [{ id, username, photo }]
//   onClose
//   onUnfollow - (your own Following list) called with an account's id from its Unfollow button
//   showSearch - true on your own profile: an empty Following list offers "search here"
function FollowListModal({ which, people, onClose, onUnfollow = null, showSearch = true }) {
  const navigate = useNavigate()
  const titleId = useId()
  const ref = useRef(null)
  useOverlay(true, onClose, ref)
  // Which row's Unfollow is in progress (its button is disabled meanwhile).
  const [busyId, setBusyId] = useState(null)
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

        {people.length === 0 ? (
          <div className="follow-list__empty">
            {emptyIcon}
            <p>
              {isFollowing && showSearch ? (
                // "search here" opens the Community page's search, to find accounts to follow.
                <>Following no accounts,{' '}
                  <button type="button" className="follow-list__link"
                    onClick={() => { onClose(); navigate('/community') }}>search here</button>
                </>
              ) : isFollowing ? 'Not following anyone yet' : 'No followers'}
            </p>
          </div>
        ) : (
          <ul className="follow-list__list">
            {people.map((p) => (
              <li key={p.id} className="follow-list__row">
                <Link to={`/u/${p.id}`} className="follow-list__person" onClick={onClose}>
                  <Avatar src={p.photo} size={44} />
                  <span className="follow-list__name">{p.username}</span>
                </Link>
                {onUnfollow && (
                  <button type="button" className="follow-list__unfollow" disabled={busyId === p.id}
                    onClick={async () => { setBusyId(p.id); await onUnfollow(p.id); setBusyId(null) }}>
                    Unfollow
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default FollowListModal
