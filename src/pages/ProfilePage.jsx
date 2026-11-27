// ---------------------------------------------------------------------------
// ProfilePage: the Profile screen. It shows the user's photo, username, bio, the band
// they're in, the venue they run, and their "Big Two" favorites. The pencil "Edit" button
// in the top-right opens a popup on top of this page for changing them.
// ---------------------------------------------------------------------------

import { useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../components/Avatar'
import EntityLink from '../components/EntityLink'
import EditProfileModal from '../components/EditProfileModal'
import { useData } from '../context/DataContext'

function ProfilePage() {
  // `updateProfile` is the function (from DataProvider) that saves profile changes.
  const { profile, bands, venues, updateProfile } = useData()

  // Is the edit popup open? useState remembers this between redraws. It starts as false (closed).
  // Calling setEditing(true) opens the popup; setEditing(false) closes it.
  const [editing, setEditing] = useState(false)

  // Whether the user filled in at least one "Big Two" favorite. (`a || b` is truthy if either has text.)
  const hasBigTwo = profile.favVenue || profile.favBand

  return (
    <div className="page profile">
      {/* The Edit button: a pencil icon (an SVG drawing) with the word "Edit" under it.
          The CSS places it under the MM logo in the top-right corner. Clicking it opens the popup. */}
      <button type="button" className="edit-button" onClick={() => setEditing(true)}>
        <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
          <path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25Zm17.7-10.2a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z" />
        </svg>
        <span>Edit</span>
      </button>

      {/* Photo on the left, username and bio on the right. */}
      <div className="profile__top">
        {/* Avatar draws the round photo, or a gray circle with a person icon if photo is null. */}
        <Avatar src={profile.photo} size={150} />
        <div className="profile__text">
          {/* Empty fields say so instead of showing nothing. */}
          <p><strong>User:</strong> {profile.username || 'No username'}</p>
          <p><strong>Bio:</strong> {profile.bio || 'No bio'}</p>
        </div>
      </div>

      {/* The band/venue block only appears if at least one is filled in.
          EntityLink makes the name a link when it matches an existing band/venue. */}
      {(profile.band || profile.venue) && (
        <div className="profile__block">
          {profile.band && (
            <p><strong>Band:</strong> <EntityLink name={profile.band} items={bands} basePath="/bands" /></p>
          )}
          {profile.venue && (
            <p><strong>Venue:</strong> <EntityLink name={profile.venue} items={venues} basePath="/venues" /></p>
          )}
        </div>
      )}

      {/* "Big Two": the user's favorite local band and venue, or a note that there are none. */}
      {!hasBigTwo ? (
        <div className="profile__block">
          <p><strong>User has no Big Two</strong></p>
        </div>
      ) : (
        <div className="profile__block">
          <p><strong>{profile.username ? `${profile.username}’s Big Two:` : 'Big Two:'}</strong></p>
          {profile.favBand && (
            <p>Favorite local band – <em><EntityLink name={profile.favBand} items={bands} basePath="/bands" /></em></p>
          )}
          {profile.favVenue && (
            <p>Favorite local venue – <em><EntityLink name={profile.favVenue} items={venues} basePath="/venues" /></em></p>
          )}
        </div>
      )}

      {/* A link that looks like a peach button. */}
      <Link to="/my-music" className="button button--peach profile__music">My Music</Link>

      {/* The popup is drawn ONLY while `editing` is true. We pass it the current profile to edit,
          the band/venue lists (for autocomplete), what to do on Save, and what to do on close. */}
      {editing && (
        <EditProfileModal
          profile={profile}
          bands={bands}
          venues={venues}
          onSave={updateProfile}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  )
}

export default ProfilePage
