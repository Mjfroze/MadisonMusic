// ---------------------------------------------------------------------------
// ProfilePhotoPicker: the big profile picture on the Profile page. Clicking it opens a small
// popup that asks how to change it:
//   - "Take a photo"  opens the device camera (front camera on phones, webcam on laptops),
//                     shows a live preview, and snaps a picture.
//   - "Upload a photo" opens the normal file picker.
// The chosen picture is shrunk and saved as text (see smallPhotoDataUrl) so it survives a refresh.
// Props: `photo` (current image URL or null), `size` (px), `onChange(newPhoto)`.
// ---------------------------------------------------------------------------

import { useEffect, useId, useRef, useState } from 'react'
import Avatar from './Avatar'
import { useOverlay } from '../hooks/useOverlay'
import { smallPhotoDataUrl } from '../utils/photos'

function ProfilePhotoPicker({ photo, size = 240, onChange }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className="profile-photo"
        onClick={() => setOpen(true)}
        aria-label="Change profile picture"
      >
        <Avatar src={photo} size={size} />
        {/* The small camera badge in the corner hints that the picture can be changed. */}
        <span className="profile-photo__badge" aria-hidden="true">
          <CameraIcon />
        </span>
      </button>

      {open && (
        <PhotoDialog
          onClose={() => setOpen(false)}
          onPicked={(newPhoto) => {
            onChange(newPhoto)
            setOpen(false)
          }}
        />
      )}
    </>
  )
}

// The popup. It has two screens: the choice ("Take" / "Upload"), and the live camera.
function PhotoDialog({ onClose, onPicked }) {
  const titleId = useId()
  const [mode, setMode] = useState('choose') // 'choose' or 'camera'
  const [saving, setSaving] = useState(false)
  const dialogRef = useRef(null)
  useOverlay(true, onClose, dialogRef) // Escape closes it, the page behind can't scroll, focus stays inside

  // Shrink a picked or captured file and hand it back.
  const savePhoto = async (file) => {
    setSaving(true)
    const saved = await smallPhotoDataUrl(file)
    onPicked(saved ?? URL.createObjectURL(file))
  }

  return (
    <div className="modal-backdrop modal-backdrop--center" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} className="modal form-card photo-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="form-card__header">
          <h2 id={titleId}>{mode === 'camera' ? 'Take a photo' : 'Change profile picture'}</h2>
          <button type="button" className="close-x" onClick={onClose} aria-label="Close">×</button>
        </div>

        {saving ? (
          <p className="photo-dialog__note" role="status">Saving…</p>
        ) : mode === 'choose' ? (
          <div className="photo-dialog__choices">
            <button type="button" className="button button--light photo-dialog__choice" onClick={() => setMode('camera')}>
              <CameraIcon /> Take a photo
            </button>
            {/* The real file input is hidden; this styled <label> acts as the button. */}
            <label className="button button--light photo-dialog__choice">
              <UploadIcon /> Upload a photo
              <input
                type="file"
                accept="image/*"
                className="visually-hidden"
                onChange={(e) => e.target.files?.[0] && savePhoto(e.target.files[0])}
              />
            </label>
          </div>
        ) : (
          <CameraView onCapture={savePhoto} onBack={() => setMode('choose')} />
        )}
      </div>
    </div>
  )
}

// The live camera preview with a "Snap photo" button.
function CameraView({ onCapture, onBack }) {
  const videoRef = useRef(null)
  // If the browser has no camera support at all, start with that message.
  const [error, setError] = useState(() =>
    navigator.mediaDevices?.getUserMedia ? null : 'This browser can’t open the camera. Try uploading a photo instead.',
  )
  const [ready, setReady] = useState(false)

  // Turn the camera on when this screen opens, and off again when it closes.
  useEffect(() => {
    let stream
    let cancelled = false
    if (!navigator.mediaDevices?.getUserMedia) return undefined
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop())
          return
        }
        stream = s
        videoRef.current.srcObject = s
      })
      .catch(() => setError('Couldn’t open the camera. Check that camera access is allowed, or upload a photo instead.'))
    return () => {
      cancelled = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  // Copy the current video frame onto a square canvas and turn it into an image file.
  const snap = () => {
    const video = videoRef.current
    const side = Math.min(video.videoWidth, video.videoHeight)
    const canvas = document.createElement('canvas')
    canvas.width = side
    canvas.height = side
    const ctx = canvas.getContext('2d')
    // Mirror it so the saved photo matches the mirrored preview the user saw.
    ctx.translate(side, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, side, side)
    canvas.toBlob((blob) => blob && onCapture(new File([blob], 'profile.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.9)
  }

  return (
    <div className="photo-dialog__camera">
      {error ? (
        <p className="photo-dialog__note" role="alert">{error}</p>
      ) : (
        <video ref={videoRef} className="photo-dialog__video" autoPlay playsInline muted onLoadedMetadata={() => setReady(true)} />
      )}
      <div className="photo-dialog__actions">
        <button type="button" className="link-button" onClick={onBack}>Back</button>
        {!error && (
          <button type="button" className="button button--primary" onClick={snap} disabled={!ready}>Snap photo</button>
        )}
      </div>
    </div>
  )
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
      <path d="M9 4 7.2 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.2L15 4H9Zm3 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z" />
    </svg>
  )
}

function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
      <path d="M11 16V7.8l-3.3 3.3-1.4-1.4L12 4l5.7 5.7-1.4 1.4L13 7.8V16h-2Zm-7 4v-4h2v2h12v-2h2v4H4Z" />
    </svg>
  )
}

export default ProfilePhotoPicker
