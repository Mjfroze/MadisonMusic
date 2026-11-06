import { Link } from 'react-router-dom'

// The gray form card used by the three "Add" pages: a title, a red X that goes back
// to Add Music, the form fields (`children`), and a green submit button.
// Props: `title`, `onSubmit` (function run when the form is submitted), `submitLabel` (button text).
function FormShell({ title, onSubmit, submitLabel, submitDisabled = false, children }) {
  return (
    <div className="page">
      <form className="form-card" onSubmit={onSubmit}>
        <div className="form-card__header">
          <h2>{title}</h2>
          <Link to="/add-music" className="close-x" aria-label="Cancel and go back">×</Link>
        </div>
        {children}
        <button
          type="submit"
          className="button button--primary form-card__submit"
          disabled={submitDisabled}
        >
          {submitLabel}
        </button>
      </form>
    </div>
  )
}

export default FormShell
