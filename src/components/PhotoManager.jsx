// A grid for editing a list of photos: add new ones, replace one, remove one, or pick
// which photo is the cover (the first one, shown on cards and thumbnails).
// Used by the Add Photos page and by the New Show / Band / Venue forms.
//
// Props:
//   label    - text above the grid
//   photos   - the list being edited. Each photo is { url, file }:
//                url  - an address the browser can show
//                file - the picked File for a NEW photo (still to be uploaded), or null for a
//                       photo that is already saved on the site
//   onChange - called with the new list after every change
//
// Note: URL.createObjectURL makes a temporary preview address for a picked file. The real
// upload happens when the form is submitted (uploadPhotos in src/lib/requests.js).
function PhotoManager({ label = 'Photos', photos, onChange }) {
  const fromFile = (file) => ({ url: URL.createObjectURL(file), file })

  // Adds every picked file to the end of the list.
  const addFiles = (e) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length) onChange([...photos, ...files.map(fromFile)])
    e.target.value = '' // lets you pick the same file again later
  }

  const replaceAt = (index, e) => {
    const file = e.target.files?.[0]
    if (file) onChange(photos.map((p, i) => (i === index ? fromFile(file) : p)))
    e.target.value = ''
  }

  const removeAt = (index) => onChange(photos.filter((_, i) => i !== index))

  // Moves a photo to the front of the list so it becomes the cover.
  const makeCover = (index) => onChange([photos[index], ...photos.filter((_, i) => i !== index)])

  return (
    <div className="field">
      <span className="field__label">{label}</span>
      <ul className="photo-manager">
        {photos.map((photo, i) => (
          <li key={`${photo.url}-${i}`} className="photo-tile">
            <img src={photo.url} alt={`Photo ${i + 1}`} className="photo-tile__img" />
            {i === 0 && <span className="photo-tile__badge">Cover</span>}
            {photo.file && <span className="photo-tile__badge photo-tile__badge--new">New</span>}
            <div className="photo-tile__actions">
              {/* The hidden file input sits inside the label, so clicking "Replace" opens the picker. */}
              <label className="photo-tile__btn">
                Replace
                <input type="file" accept="image/*" className="visually-hidden"
                  aria-label={`Replace photo ${i + 1}`} onChange={(e) => replaceAt(i, e)} />
              </label>
              {i > 0 && (
                <button type="button" className="photo-tile__btn" onClick={() => makeCover(i)}>
                  Make cover
                </button>
              )}
              <button type="button" className="photo-tile__btn photo-tile__btn--danger"
                onClick={() => removeAt(i)} aria-label={`Remove photo ${i + 1}`}>
                Remove
              </button>
            </div>
          </li>
        ))}

        {/* The last tile is always the "add" button. `multiple` lets you pick several at once. */}
        <li>
          <label className="photo-tile photo-tile--add">
            <span aria-hidden="true" className="photo-tile__plus">+</span>
            <span>Add photos</span>
            <input type="file" accept="image/*" multiple className="visually-hidden" onChange={addFiles} />
          </label>
        </li>
      </ul>
    </div>
  )
}

export default PhotoManager
