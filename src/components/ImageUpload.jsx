import Avatar from './Avatar'
import ImageBox from './ImageBox'

// A file picker with a live preview of the chosen image.
// Props:
//   label    - text above the picker
//   value    - the current image URL (or null)
//   onChange - function called with the new image URL (or null when removed)
//   variant  - 'box' (square preview) or 'avatar' (round preview)
// Note: URL.createObjectURL only lasts for this browser session (until refresh). A real
// version should upload the file to a server and save the URL the server returns.
function ImageUpload({ label, value, onChange, variant = 'box' }) {
  // Runs when the user picks a file.
  const handleChange = (e) => {
    const file = e.target.files?.[0] // the first chosen file (if any)
    // createObjectURL makes a temporary web address the browser can use to display the file.
    if (file) onChange(URL.createObjectURL(file), file)
  }

  return (
    <div className="field">
      <span className="field__label">{label}</span>
      <div className="image-upload">
        {variant === 'avatar' ? (
          <Avatar src={value} size={96} />
        ) : (
          <ImageBox src={value} className="image-upload__preview" />
        )}
        <div className="image-upload__actions">
          {/* The real file input is hidden; this styled <label> acts as the button.
              Clicking a label triggers the input inside it. */}
          <label className="button button--light">
            {value ? 'Change image' : 'Upload image'}
            <input type="file" accept="image/*" className="visually-hidden" onChange={handleChange} />
          </label>
          {/* Only show "Remove" when there is an image to remove. */}
          {value && (
            <button type="button" className="link-button" onClick={() => onChange(null, null)}>
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default ImageUpload
